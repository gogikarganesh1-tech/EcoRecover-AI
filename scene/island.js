import * as T from "three";
import {
  kit,
  group,
  seed,
  PI,
  TAU,
  color,
  hypot,
  sin,
  cos,
  surface,
  mesh,
} from "./kit.js";
const granite = [
  "#364854",
  "#576059",
  "#444f4c",
  "#374c46",
  "#424c45",
  "#646659",
];
const green = [
  "#588926",
  "#b2ce43",
  "#82b537",
  "#478533",
  "#72ab40",
  "#aec231",
];
const spruce = ["#336d46", "#1d6750", "#0c6348", "#1c7256", "#3d813b"];
const rim = (a) => 3.18 + 0.11 * sin(5 * a) + 0.077 * cos(8 * a);
const stream = (z) => -0.22 + 0.4 * sin(z * 1.85 + 0.72);
const land = (x, z) =>
  0.08 +
  0.067 * sin(x * 2 + z) * cos(z * 1.65) +
  0.63 * Math.exp(-0.53 * ((x - 1.55) ** 2 + (z + 1.6) ** 2)) +
  0.48 * Math.exp(-0.56 * ((x + 2.2) ** 2 + (z + 0.1) ** 2));
function waterEdge(z) {
  return 0.335 + 0.04 * cos(z * 2.8);
}
function ground(x, z) {
  let d = Math.abs(x - stream(z)) - waterEdge(z);
  return z < -1.65
    ? land(x, z)
    : Math.min(land(x, z), -0.147 + (d + 0.1) * 1.32);
}
function tree(k, r, x, y, z, h, pine, detail) {
  const p = k.place,
    tw = TAU * r();
  p("rod", "#70492b", x, y + 0.34 * h, z, h * 0.047, h * 0.75, h * 0.047);
  if (pine) {
    let c = color(spruce[Math.floor(r() * spruce.length)]);
    for (let j = 0; j < 4; j++) {
      const w = (0.241 - 0.038 * j) * h;
      p(
        "cone",
        c.clone().multiplyScalar(0.75 + j * 0.2),
        x,
        y + h * (0.44 + j * 0.141),
        z,
        w,
        0.48 * h,
        w,
        0,
        j * 0.6 + tw,
      );
    }
  } else {
    const c = color(green[Math.floor(r() * green.length)]);
    for (let i = 0; i < (detail ? 10 : 4); i++) {
      const a = tw + i * 2.4,
        dy = i === 0 ? 0.92 : 0.64 + r() * 0.28,
        dx = i === 0 ? 0 : (1.075 - dy) * 0.66;
      const w = h * (i === 0 ? 0.231 : 0.123 + r() * 0.106);
      p(
        "pearl",
        c.clone().multiplyScalar(dy * 1.46 - 0.18 + r() * 0.23),
        x + cos(a) * h * dx,
        y + h * dy,
        z + sin(a) * h * dx,
        w,
        w * 1.16,
        w,
        0,
        a,
        0.3,
      );
    }
  }
}
function mill(root, k, x, y, z, h, angle, level, ticks) {
  const p = k.place,
    head = group(root, x, y + h, z);
  head.rotation.y = angle;
  p(
    "rod",
    "#f3f5ed",
    x,
    y + h * 0.49,
    z,
    h * 0.043,
    h,
    h * 0.043,
    0,
    0,
    0,
    "gloss",
  );
  p("tube", "#29816d", x, y + 0.07, z, h * 0.048, 0.15, h * 0.048);
  const wheel = group(head, 0, 0, 0.092 * h),
    blades = kit(wheel, level);
  blades.place(
    "sphere",
    "#f4f5ee",
    0,
    0,
    -0.082 * h,
    h * 0.067,
    h * 0.067,
    h * 0.16,
  );
  blades.place(
    "sphere",
    "#fffef8",
    0,
    0,
    0,
    h * 0.063,
    h * 0.063,
    h * 0.07,
    0,
    0,
    0,
    "gloss",
  );
  for (let i = 0; i < 3; i++)
    blades.place(
      "blade",
      "#fffff9",
      0,
      0,
      0,
      h * 0.45,
      h * 0.543,
      h * 0.5,
      0,
      0,
      (TAU * i) / 3,
    );
  blades.finish();
  ticks.push((t) => (wheel.rotation.z = angle * 4 + 0.21 - t * 0.64));
}
function cabin(root, x, y, z, level, night) {
  const house = group(root, x, y, z);
  house.rotation.y = -0.43;
  const k = kit(house, level),
    p = k.place;
  p("box", "#72503a", 0, -0.08, 0.06, 1.55, 0.26, 1.28);
  p("box", "#deb282", 0, 0.014, 0.08, 1.62, 0.08, 1.32);
  p("box", "#f3dfb8", 0, 0.39, 0, 1.18, 0.68, 0.83);
  p(
    "box",
    night ? "#ffcf6c" : "#235061",
    0,
    0.38,
    0.431,
    1.09,
    0.57,
    0.045,
    0,
    0,
    0,
    night ? "lamp" : "gloss",
  );
  for (let i = -2; i <= 2; i++)
    p("box", "#6a3d23", i * 0.26, 0.39, 0.462, 0.038, 0.6, 0.036);
  for (const side of [-1, 1]) {
    p(
      "box",
      night ? "#ffe1a2" : "#254d52",
      0.596 * side,
      0.42,
      0.03,
      0.024,
      0.43,
      0.47,
      0,
      0,
      0,
      night ? "lamp" : "gloss",
    );
    p(
      "box",
      "#264a44",
      0,
      0.86,
      side * 0.28,
      1.42,
      0.096,
      0.72,
      side * 0.51,
      0,
      0,
    );
    for (let i = 0; i < 5; i++)
      p(
        "box",
        "#d4a269",
        0,
        0.699 + i * 0.074,
        0,
        1.185,
        0.08,
        0.81 - 0.158 * i,
      );
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const dz = (j - 1.5) * 0.146;
      p(
        "box",
        i % 2 ? "#195582" : "#144773",
        (i - 2.5) * 0.21,
        0.915 - 0.49 * dz,
        0.317 + 0.873 * dz,
        0.199,
        0.025,
        0.136,
        0.51,
        0,
        0,
        "gloss",
      );
    }
  p("box", "#b9633a", 0.46, 1.01, -0.22, 0.185, 0.56, 0.183);
  p("box", "#633b31", 0.46, 1.31, -0.22, 0.223, 0.05, 0.223);
  for (let a = -1; a <= 1; a += 2)
    p("box", "#795033", a * 0.706, 0.21, 0.675, 0.04, 0.35, 0.05);
  p("box", "#986942", 0, 0.395, 0.68, 1.48, 0.048, 0.04);
  k.finish();
}
function peak(parent, x, y, z, w, h, r, level) {
  const slices = level > 0 ? 34 : 19,
    rings = level > 0 ? 14 : 9;
  const p = surface(
    parent,
    rings,
    slices,
    (u, v, i, j) => {
      const a = u * TAU,
        s =
          sin(a * 5 + v * 1.2) * 0.091 +
          0.16 * cos(3 * a) +
          0.078 * sin(11 * a + 0.54);
      const radius = w * (1 - v) ** 0.83 * (1 + s);
      const e = i === 0 || i === slices || j === rings ? 0 : (r() - 0.5) * 0.12;
      const snowy = v > 0.74 + 0.075 * cos(6 * a) - 0.024 * sin(13 * a);
      const c = color(
        snowy
          ? v > 0.92
            ? "#fffdf0"
            : "#d4e5e4"
          : v < 0.33
            ? "#487648"
            : v < 0.48
              ? "#5d7860"
              : "#758787",
      ).multiplyScalar(1 + e * 3 + s * 0.42);
      return [
        x + radius * cos(a) + v * w * 0.19,
        y + h * v + e,
        z + radius * 0.82 * sin(a),
        c,
      ];
    },
    { flatShading: true },
  );
  p.castShadow = true;
}
function cloudsAndBirds(root, level, ticks, r) {
  for (const [x, y, z, s] of [
    [-3.31, 0.88, 0.42, 0.7],
    [3, 1.66, -1.89, 0.65],
    [3.4, -0.73, 0.88, 0.58],
    [-2.05, 2.04, -1.91, 0.48],
  ]) {
    const base = group(root, x, y, z),
      cloud = kit(base, level);
    for (let i = 0; i < 7; i++) {
      const w = (0.25 + 0.12 * r()) * s;
      cloud.place(
        "pearl",
        "#f6ffff",
        s * (i - 3) * 0.24,
        0.02 + s * r() * 0.2,
        0,
        w,
        w * (1.16 - Math.abs(i - 3) * 0.17),
        w,
      );
    }
    cloud.finish();
    ticks.push((t) => {
      base.position.x = x + 0.2 * sin(0.18 * t + y);
      base.position.y = y + 0.07 * cos(t * 0.29 + x);
    });
  }
  const birds = group(root, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const b = group(
      birds,
      -2.85 + i * 0.31,
      2.08 + 0.13 * sin(i * 4),
      -0.3 + i * 0.28,
    );
    for (const d of [-1, 1]) {
      const wing = group(b),
        k = kit(wing, level);
      k.place(
        "frond",
        "#183d38",
        d * 0.09,
        0.024,
        0,
        0.113,
        0.015,
        0.049,
        0,
        0,
        d * 0.32,
      );
      k.finish();
      ticks.push((t) => (wing.rotation.z = d * 0.42 * sin(t * 4.7 + i)));
    }
  }
  ticks.push((t) => (birds.position.x = 0.48 * sin(t * 0.29)));
}
function cascade(root, k, r, level, ticks) {
  const edge = 3.17,
    x0 = stream(edge);
  const drop = (t) => edge + 0.71 * t - 0.22 * t * t;
  const falls = (t) => 0.064 - 1.83 * t * t;
  const o = surface(
    root,
    26,
    21,
    (u, v) => {
      const color =
        sin(u * 69) > 0.4
          ? "#92fbff"
          : sin(u * 80) > 0.15
            ? "#51dde8"
            : "#0fadc3";
      return [
        x0 + (u - 0.5) * (0.684 - 0.13 * v),
        falls(v),
        drop(v) + 0.025 * sin(u * 51),
        v > 0.9 ? "#cff8fb" : color,
      ];
    },
    { roughness: 0.13, metalness: 0.06 },
  );
  o.castShadow = false;
  for (let i = 0; i < 19; i++) {
    k.place(
      "pearl",
      i % 2 ? "#f5fbfb" : "#b2f4f4",
      x0 + (r() - 0.5) * 0.82,
      -1.72 + r() * 0.1,
      3.56 + r() * 0.22,
      0.13,
      0.085,
      0.16,
    );
  }
  const glints = Array.from({ length: level === 0 ? 15 : 44 }, () => [
    r(),
    r() - 0.5,
    r(),
  ]);
  const droplets = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({ color: "#daffff" }),
    glints.length,
  );
  droplets.frustumCulled = false;
  root.add(droplets);
  const d = new T.Object3D();
  ticks.push((t) => {
    glints.forEach(([p, x, s], i) => {
      let v = (t * 0.82 + p) % 1;
      d.position.set(
        x0 + x * (0.68 - 0.12 * v),
        falls(v) + 0.009,
        drop(v) + 0.035 + s * 0.018,
      );
      d.scale.set(0.006 + s * 0.009, 0.027 + v * 0.062, 0.013);
      d.rotation.x = -Math.atan2(0.32 + 0.32 * v, 3.66 * v);
      d.updateMatrix();
      droplets.setMatrixAt(i, d.matrix);
    });
    droplets.instanceMatrix.needsUpdate = true;
  });
}
function streamBed(root, k, r, level, ticks) {
  const pool = surface(
    root,
    76,
    14,
    (u, v) => {
      const z = v * 4.96 - 1.76,
        c = Math.abs(u - 0.5);
      return [
        stream(z) + (u - 0.5) * waterEdge(z) * 2.08,
        0.047 + 0.004 * sin(v * 55 + u * 2),
        z,
        color(
          c > 0.42 ? "#72eddf" : c > 0.26 ? "#13ccc5" : "#0aa2bc",
        ).multiplyScalar(1 + 0.096 * sin(u * 22 + v * 189)),
      ];
    },
    { roughness: 0.18, metalness: 0.14 },
  );
  pool.castShadow = false;
  for (let j = 0; j < 52; j++) {
    const z = r() * 4.4 - 1.35,
      side = r() < 0.5 ? 1 : -1,
      w = 0.025 + r() * 0.09;
    k.place(
      "rock",
      j % 2 ? "#759e87" : "#92a99a",
      stream(z) + side * (waterEdge(z) + 0.034),
      0.046,
      z,
      w,
      w * 0.83,
      w * 1.12,
    );
  }
  for (let j = 0; j < 35; j++) {
    const z = r() * 4.4 - 1.35;
    k.place(
      "box",
      "#c9f9ed",
      stream(z) + (r() - 0.5) * 0.53,
      0.058,
      z,
      0.019 + r() * 0.095,
      0.003,
      0.014,
      0,
      0.1,
      0,
      "lamp",
    );
  }
  const x0 = stream(0.94);
  for (let i = -6; i <= 6; i++) {
    let y = 0.36 - 0.003 * i * i,
      x = x0 + i * 0.105;
    k.place("box", "#ac6f43", x, y, 0.94, 0.099, 0.06, 0.42, 0, 0, -i * 0.057);
    if (i % 3 === 0)
      for (const z of [0.75, 1.13]) {
        k.place("tube", "#714022", x, y + 0.063, z, 0.022, 0.38, 0.022);
        if (i < 6)
          k.stem(
            "#d99954",
            [x, y + 0.22, z],
            [x + 0.315, 0.58 - 0.003 * (i + 3) ** 2, z],
            0.018,
            "tube",
          );
      }
  }
  cascade(root, k, r, level, ticks);
}
export function island(root, level, night, ticks, pollution = false) {
  const r = seed(791),
    k = kit(root, level),
    p = k.place;
  const n = level === 0 ? 58 : 104;
  // An eroded, tapered stone base. Its rim meets the irregular turf edge.
  surface(
    root,
    11,
    n,
    (u, v, i, j) => {
      const a = u * TAU,
        crag =
          0.07 * sin(18 * a + v * 3) +
          0.09 * sin(a * 7) +
          0.065 * sin(11 * a + v);
      const d = rim(a) * (1 - 0.055 * v - 0.92 * v ** 2.36) + crag * (1 - v);
      const x = cos(a) * d,
        z = sin(a) * d;
      const notch = z > 2.6 && Math.abs(x - stream(3.17)) < 0.54 ? 0.34 : 0;
      return [
        x,
        0.04 - 1.93 * v + crag * 0.65 - notch,
        z - notch,
        color(
          j < 2 ? "#507643" : j < 4 ? "#665440" : j < 8 ? "#4a4741" : "#3c423d",
        ).multiplyScalar(0.85 + crag + 0.24 * r()),
      ];
    },
    { flatShading: true },
  );
  const groundMesh = surface(root, level === 0 ? 28 : 54, n, (u, v) => {
    const a = -TAU * u,
      d = v * rim(a),
      x = d * cos(a),
      z = d * sin(a);
    let c = color("#75aa2a").lerp(
      color("#c2da5a"),
      0.38 + 0.22 * sin(x * 3.8 + z) + r() * 0.21,
    );
    if (pollution) c.lerp(color("#806339"), 0.66);
    return [
      x,
      ground(x, z),
      z,
      c.multiplyScalar(1 + 0.15 * sin(2.6 * x - 3 * z) + r() * 0.072),
    ];
  });
  groundMesh.castShadow = false;
  for (let i = 0; i < 128; i++) {
    const a = i * 2.399,
      d = rim(a) - 0.17 - r() * 0.27,
      z = d * sin(a),
      x = d * cos(a);
    if (z > 2.46 && Math.abs(x - stream(z)) < 0.72) continue;
    const w = 0.18 + r() * 0.33,
      dy = r() * 0.53;
    p(
      "rock",
      granite[i % 6],
      x,
      -dy - 0.255,
      z,
      w,
      w + 0.217,
      w,
      0.24,
      a,
      0.22,
    );
    if (i % 2 === 1)
      p(
        "pearl",
        green[i % 6],
        x,
        ground(x, z) - 0.054,
        z,
        w * 0.92,
        w * 0.5,
        w * 0.92,
      );
    if (i % 3 === 1) {
      const count = 2 + Math.floor(r() * 6);
      for (let j = 0; j < count; j++)
        p(
          "rock",
          "#4f922c",
          x + cos(a) * w,
          -0.088 * j,
          z + sin(a) * w,
          0.08,
          0.087,
          0.089,
        );
    }
  }
  peak(root, -1.08, -0.12, -1.63, 1.17, 2.55, r, level);
  peak(root, 0.01, -0.12, -1.93, 1.01, 1.88, r, level);
  peak(root, -1.97, -0.02, -1.26, 0.8, 1.46, r, level);
  streamBed(root, k, r, level, ticks);
  cabin(root, 1.48, 0.14, 0.42, level, night);
  mill(root, k, 1.21, 0.54, -1.39, 1.77, -0.56, level, ticks);
  mill(root, k, 2.24, 0.42, -0.77, 1.48, -0.18, level, ticks);
  const spots = [];
  for (let i = 0; i < 400; i++) {
    const a = r() * TAU,
      d = 0.57 + Math.sqrt(r()) * 2.42,
      x = cos(a) * d,
      z = sin(a) * d;
    if (
      Math.abs(x - stream(z)) < 0.53 ||
      (x > 0.3 && x < 2.47 && z > -0.48 && z < 1.69) ||
      (x > 1 && z < -0.68 && x < 2.46) ||
      hypot(x + 1.11, z + 1.57) < 1.11 ||
      hypot(x - stream(0.9), z - 0.9) < 0.88 ||
      spots.some(([xx, zz]) => hypot(xx - x, zz - z) < 0.38)
    )
      continue;
    spots.push([x, z]);
    const h = (0.4 + r() * 0.63) * Math.min(1.32, 1 - z * 0.176);
    tree(
      k,
      r,
      x,
      ground(x, z) - 0.08,
      z,
      h,
      r() < 0.56 || z < -0.6,
      level >= 1,
    );
    if (spots.length > 68) break;
  }
  for (let j = 0; j < 8; j++) {
    const z = 1.18 + j * 0.18,
      x = 1.61 + 0.3 * sin(z * 3);
    p(
      "rock",
      "#e4cc95",
      x,
      ground(x, z) + 0.033,
      z,
      0.144,
      0.04,
      0.119,
      0,
      r() * TAU,
    );
  }
  if (level > 0)
    for (let j = 0; j < 560; j++) {
      const x = r() * 6 - 3,
        z = r() * 6 - 3;
      if (
        hypot(x, z) > 3.08 ||
        Math.abs(x - stream(z)) < 0.45 ||
        (x > 1.1 && x < 2.4 && z < 1.6 && z > -0.3)
      )
        continue;
      const y = ground(x, z),
        h = 0.032 + r() * 0.084;
      p(
        "frond",
        green[j % 6],
        x,
        y + h * 0.47,
        z,
        0.022,
        h,
        0.019,
        0,
        r() * TAU,
        0.3 + r() * 0.44,
      );
      if (j % 4 === 0)
        p(
          "rock",
          j % 8 ? "#ffbc26" : "#ffffef",
          x,
          y + h * 1.46,
          z,
          0.034,
          0.031,
          0.033,
        );
    }
  if (pollution)
    for (let j = 0; j < 17; j++) {
      const z = 0.32 + r() * 2.41,
        x = stream(z) + (r() - 0.5) * 1.42;
      p(
        j % 2 ? "tube" : "box",
        ["#dc4924", "#c5c4b9", "#2163bf", "#ffce28"][j % 4],
        x,
        0.16,
        z,
        0.09,
        0.26,
        0.097,
        0.32 + j,
        0.23,
        j * 0.38,
      );
    }
  // Bake contact shading into the grass once, including the low-power tier.
  const { position: pos, color: shade } = groundMesh.geometry.attributes;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    let openness = 1;
    for (const [a, b] of spots) {
      const d = (a - x) ** 2 + (b - z) ** 2;
      if (d < 0.31) openness = Math.min(openness, 0.54 + 1.53 * d);
    }
    if (z < -0.5) openness *= Math.max(0.63, 1 + 0.15 * z);
    if (x > 0.68 && x < 2.27 && z > -0.23 && z < 1.21) openness *= 0.76;
    shade.setXYZ(
      i,
      shade.getX(i) * openness ** 1.55,
      shade.getY(i) * openness,
      shade.getZ(i) * openness ** 0.48,
    );
  }
  k.finish();
  cloudsAndBirds(root, level, ticks, r);
}
export function garden(root, stage, level, night, ticks) {
  const k = kit(root, level),
    p = k.place,
    r = seed(565);
  p("sphere", "#8e6141", 0, -0.28, 0, 2, 0.51, 1.44);
  p("sphere", "#8cbd44", 0, -0.077, 0, 2.03, 0.376, 1.46);
  p("sphere", "#815237", 0, 0.22, 0, 1, 0.128, 0.83);
  for (let i = 0; i < 64; i++) {
    const a = i * 2.399;
    p(
      "pearl",
      green[i % 6],
      cos(a) * 1.63,
      0.094 + 0.1 * r(),
      sin(a) * 1.14,
      0.185,
      0.11 + r() * 0.23,
      0.165,
    );
  }
  if (stage === 0)
    p("sphere", "#d4a563", 0, 0.414, 0, 0.27, 0.14, 0.156, 0, -0.27, -0.27);
  else if (stage === 1) {
    k.stem("#338345", [0, 0.28, 0], [0.03, 1.08, 0], 0.049);
    for (let j of [-1, 1])
      p(
        "sphere",
        j > 0 ? "#6ab534" : "#359353",
        j * 0.27,
        1.05 + 0.11 * j,
        0,
        0.39,
        0.087,
        0.176,
        0.2,
        0,
        j * 0.58,
      );
  } else {
    tree(k, r, 0, 0.23, 0, stage === 2 ? 1.4 : 2.21, false, true);
    if (stage >= 4)
      for (let i = 0; i < (stage === 5 ? 12 : 5); i++) {
        const a = i * 2.4;
        tree(
          k,
          r,
          1.24 * cos(a),
          0.22,
          0.87 * sin(a),
          0.67 + r() * 0.72,
          true,
          false,
        );
      }
  }
  if (stage === 5) cloudsAndBirds(root, level, ticks, r);
  k.finish();
}
