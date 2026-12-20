"""From repository root, python training/train.py /path/to/dataset-resized."""
import json, sys, re, base64, hashlib
from pathlib import Path
import numpy as np
import onnxruntime as rt
from onnx import helper as h, numpy_helper as nh, TensorProto as T
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import normalize
from sklearn.metrics import classification_report

js=Path("docs/static/js")
source=(js/"model.js").read_text()
m=json.JSONDecoder().raw_decode(source.split("const model=")[-1])[0]
labels=re.findall(r'\d+:"([^"]*)"',source.split("const labels=")[-1].split('const model=')[0])
data=base64.b64decode("".join((js/f"weights-{i}.js").read_text().split('"')[1] for i in range(10)))
w={}
offset=0
for g in m['weightsManifest']:
    for spec in g['weights']:
        a=np.frombuffer(data,dtype='<f4',count=np.prod(spec['shape']),offset=offset).reshape(spec['shape'])
        offset+=a.nbytes
        w[spec['name']]=a
assert offset==len(data) and len(labels)==1000
nodes=[]
initial=[]
def const(name,arr):
    initial.append(nh.from_array(np.asarray(arr,np.float32),name))
    return name
prev='image'
for layer in m['modelTopology']['model_config']['config']['layers'][1:]:
    c=layer['config']
    name=c['name']
    typ=layer['class_name']
    if typ=='GlobalAveragePooling2D': break
    if typ.endswith('Conv2D'):
        dw=typ.startswith('Depthwise')
        kernel=w[name+('/depthwise_kernel' if dw else '/kernel')]
        kernel=kernel.transpose(2,3,0,1) if dw else kernel.transpose(3,2,0,1)
        node=h.make_node('Conv',[prev,const(name+'W',kernel)],[name],strides=c['strides'],auto_pad='SAME_UPPER',group=len(kernel) if dw else 1)
    elif typ=='BatchNormalization':
        node=h.make_node(typ,[prev]+[const(name+k,w[name+'/'+k]) for k in ('gamma','beta','moving_mean','moving_variance')],[name],epsilon=c['epsilon'])
    else:
        assert c['activation']=='relu6'
        node=h.make_node('Clip',[prev,const(name+'min',0),const(name+'max',6)],[name])
    nodes.append(node)
    prev=name
nodes.append(h.make_node('GlobalAveragePool',[prev],['embedding']))
graph=h.make_graph(nodes,'MobileNetV1',[h.make_tensor_value_info('image',T.FLOAT,[None,3,224,224])],[h.make_tensor_value_info('embedding',T.FLOAT,[None,1024,1,1])],initial)
model=h.make_model(graph,opset_imports=[h.make_opsetid('',15)],ir_version=8)
options=rt.SessionOptions()
options.intra_op_num_threads=4
sess=rt.InferenceSession(model.SerializeToString(),options,providers=['CPUExecutionProvider'])
files=sorted(Path(sys.argv[1]).glob('*/*.jpg'),key=lambda f:int(re.search(r'(\d+)\.jpg',f.name)[1]))
classes=['cardboard','glass','metal','paper','plastic','trash']
X=[]; y=[]; test=[]; seen=set()
batch=[]
for f in files:
    im=Image.open(f).convert('RGB')
    digest=hashlib.sha256(im.tobytes()).digest()
    if digest in seen: continue
    seen.add(digest)
    batch.append(np.float32(im.resize((224,224),Image.Resampling.BILINEAR)).transpose(2,0,1)/127.5-1)
    y.append(classes.index(f.parent.name))
    test.append(int(re.search(r'(\d+)\.jpg',f.name)[1])%5==0)
    if len(batch)==16 or f==files[-1]:
        X.extend(sess.run(None,{'image':np.stack(batch)})[0].reshape(-1,1024))
        batch=[]
test=np.array(test)
y=np.array(y)
X=np.array(X)
np.savez('/tmp/data3.npz',X=X,y=y,test=test)
features=normalize(X)
clf=LogisticRegression(C=50,max_iter=500,random_state=42).fit(features[~test],y[~test])
prob=clf.predict_proba(features[test])
scores=X[test]@w['conv_preds/kernel'].reshape(1024,-1)+w['conv_preds/bias']
scores=np.exp(scores-scores.max(1,keepdims=True))
scores/=scores.sum(1,keepdims=True)
def legacy(row):
    label=labels[row.argmax()].lower()
    if row.max()<0.4:return -1
    for pattern,cls in [('water bottle|plastic bag',4),('wine bottle|beer bottle|pop bottle',1),('carton|envelope|paper towel',3),('tin can|can opener|frying pan',2)]:
        if re.search(pattern,label):return cls
    return -1
old=np.array(list(map(legacy,scores)))
target=y[test]
print('Images',len(X),'holdout',len(target),'v2 matches (including shared paper/cardboard)',np.sum((old==target)|((old==3)&(target==0))))
print(classification_report(target,prob.argmax(1),target_names=classes,digits=3))
accepted=prob.max(1)>=.7
print('>=0.70',accepted.sum(),'correct',np.sum((prob.argmax(1)==target)&accepted))
(js/'classifier.json').write_text(json.dumps(dict(classes=classes,coef=clf.coef_.round(6).tolist(),bias=clf.intercept_.round(6).tolist()),separators=(',',':')))
