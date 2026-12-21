import * as T from "three";
export const { sin, cos, PI, hypot } = Math,
  TAU = 2 * PI;
export const color = (c) => new T.Color(c);
export function seed(n) {
  return () =>
    ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function mesh(parent, g, m, x = 0, y = 0, z = 0, cast = true) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
// Primitives sharing a shape and surface use a single instanced draw call.
export function kit(parent, level) {
  const sets = new Map(),
    mats = new Map(),
    shapes = new Map();
  const make = {
    rock: () => new T.DodecahedronGeometry(1, 0),
    pearl: () => new T.IcosahedronGeometry(1, level > 0 ? 1 : 0),
    sphere: () =>
      new T.SphereGeometry(1, level > 0 ? 24 : 12, level > 0 ? 14 : 8),
    cone: () => new T.CylinderGeometry(0.035, 1, 1, 10),
    tube: () => new T.CylinderGeometry(1, 1, 1, 14),
    rod: () => new T.CylinderGeometry(0.62, 1, 1, 8),
    box: () => new T.BoxGeometry(),
    frond: () => new T.OctahedronGeometry(1),
    disc: () => new T.CircleGeometry(1, 30),
    blade: () => {
      const outline = new T.Shape();
      outline.moveTo(0, 0);
      outline.lineTo(0.067, 0.22);
      outline.lineTo(-0.01, 1);
      outline.lineTo(-0.033, 1);
      outline.lineTo(-0.074, 0.25);
      outline.lineTo(-0.02, 0);
      return new T.ExtrudeGeometry(outline, {
        depth: 0.022,
        bevelEnabled: false,
      });
    },
  };
  function place(
    type,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    ry = 0,
    rz = 0,
    surface = "matte",
  ) {
    const key = type + "-" + surface;
    if (!sets.has(key)) sets.set(key, { type, surface, items: [] });
    const q = rx?.isQuaternion
      ? rx
      : new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ"));
    sets
      .get(key)
      .items.push([
        new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          q,
          new T.Vector3(w, h, d),
        ),
        color(c),
      ]);
  }
  function stem(c, a, b, r, type = "rod", surf = "matte") {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      dir = v.clone().sub(u);
    const center = u.lerp(v, 0.5),
      q = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.clone().normalize(),
      );
    place(type, c, ...center.toArray(), r, dir.length(), r, q, 0, 0, surf);
  }
  function finish() {
    for (const { type, surface, items } of sets.values()) {
      if (!shapes.has(type)) shapes.set(type, make[type]());
      if (!mats.has(surface))
        mats.set(
          surface,
          surface === "lamp"
            ? new T.MeshBasicMaterial()
            : surface === "shade"
              ? new T.MeshBasicMaterial({
                  transparent: true,
                  opacity: 0.19,
                  depthWrite: false,
                })
              : new T.MeshStandardMaterial({
                  roughness:
                    surface === "metal"
                      ? 0.25
                      : surface === "gloss"
                        ? 0.19
                        : 0.88,
                  metalness:
                    surface === "metal" ? 0.68 : surface === "gloss" ? 0.12 : 0,
                  flatShading: type === "rock" || type === "frond",
                }),
        );
      const o = new T.InstancedMesh(
        shapes.get(type),
        mats.get(surface),
        items.length,
      );
      items.forEach(([mat, c], i) => {
        o.setMatrixAt(i, mat);
        o.setColorAt(i, c);
      });
      o.castShadow =
        surface !== "shade" && surface !== "lamp" && type !== "frond";
      o.receiveShadow = surface !== "lamp";
      parent.add(o);
    }
    sets.clear();
  }
  return { place, stem, finish };
}
export function surface(parent, rows, cols, get, opts = {}) {
  const vertices = [],
    colors = [],
    indices = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, c] = get(i / cols, j / rows, i, j);
      vertices.push(x, y, z);
      colors.push(...color(c).toArray());
      if (j && i) {
        const p = j * (cols + 1) + i;
        indices.push(p - cols - 2, p - 1, p, p - cols - 2, p, p - cols - 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const o = mesh(
    parent,
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      ...opts,
    }),
  );
  return o;
}
export function clean(root) {
  const geo = new Set(),
    mats = new Set();
  root.traverse((o) => {
    if (o.geometry) geo.add(o.geometry);
    if (o.material) mats.add(o.material);
    if (o.isInstancedMesh) o.dispose();
    o.shadow?.dispose();
  });
  for (const g of geo) g.dispose();
  for (const m of mats) {
    m.map?.dispose();
    m.dispose();
  }
  root.clear();
}
