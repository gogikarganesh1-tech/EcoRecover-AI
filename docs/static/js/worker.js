"use strict";
let network, head;
async function start() {
  importScripts("model.js?v=3");
  self.window = self;
  self.ecoParts = [];
  try {
    for (let i = 0; i < 10; i++) {
      importScripts("weights-" + i + ".js");
      postMessage({ progress: (i + 1) * 9 });
    }
  } finally {
    delete self.window;
  }
  head = await (await fetch("classifier.json")).json();
  try {
    importScripts("../vendor/tf-backend-wasm.min.js");
    tf.wasm.setWasmPaths(new URL("../vendor/", self.location.href).href);
    if (!(await tf.setBackend("wasm"))) throw Error();
  } catch {
    await tf.setBackend("cpu");
  }
  postMessage({ progress: 98 });
  return self.ecoNetwork();
}
onmessage = async ({ data }) => {
  try {
    network ||= start();
    const { embedding, object, probability } = (await network).classify(
      data.pixels,
    );
    const norm = Math.hypot(...embedding) || 1;
    const logits = head.coef.map((row, i) =>
      row.reduce((v, w, j) => v + (w * embedding[j]) / norm, head.bias[i]),
    );
    const exp = logits.map((v) => Math.exp(v - Math.max(...logits))),
      total = exp.reduce((a, b) => a + b);
    const ranks = head.classes
      .map((name, i) => ({ name, p: exp[i] / total }))
      .sort((a, b) => b.p - a.p);
    postMessage({ ranks, object, probability, id: data.id });
  } catch (e) {
    postMessage({ error: true, id: data.id });
  }
};
