import * as T from "three";
import { kit, group, seed, PI, TAU, color, sin, cos, mesh } from "./kit.js";
export const kinds = [
  "bottle",
  "jar",
  "can",
  "box",
  "paper",
  "apple",
  "device",
  "battery",
  "fabric",
  "glass",
  "bin",
  "wood",
  "tyre",
];
export function item(root, name, level) {
  const k = kit(root, level),
    p = k.place;
  function lathe(arr, c, params = {}) {
    return mesh(
      root,
      new T.LatheGeometry(
        arr.map(([r, y]) => new T.Vector2(r, y)),
        level === 0 ? 28 : 56,
      ),
      new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, ...params }),
    );
  }
  function hoop(r, y, width, c) {
    const ring = mesh(
      root,
      new T.TorusGeometry(r, width, 8, level === 0 ? 26 : 52),
      new T.MeshStandardMaterial({
        color: c,
        metalness: 0.43,
        roughness: 0.23,
      }),
    );
    ring.rotation.x = PI / 2;
    ring.position.y = y;
  }
  const metal = "#ccd9da",
    ink = "#183831",
    mint = "#57dab5";
  if (name === "bottle" || name === "jar") {
    const jar = name === "jar";
    const c = jar ? "#1c926b" : "#4fd4eb";
    lathe(
      jar
        ? [
            [0, -1],
            [0.51, -1.09],
            [0.6, -1.04],
            [0.61, -0.92],
            [0.61, 0.71],
            [0.57, 0.81],
            [0.48, 0.88],
            [0.48, 1.045],
          ]
        : [
            [0, -1.18],
            [0.32, -1.27],
            [0.454, -1.21],
            [0.475, -1.05],
            [0.45, -0.84],
            [0.432, -0.76],
            [0.448, -0.59],
            [0.462, -0.42],
            [0.462, 0.48],
            [0.424, 0.64],
            [0.197, 0.95],
            [0.176, 1.1],
          ],
      c,
      {
        roughness: 0.1,
        metalness: 0.16,
        transparent: true,
        opacity: 0.69,
        depthWrite: false,
      },
    );
    if (jar) {
      p("tube", "#ce9857", 0, 1.04, 0, 0.533, 0.144, 0.533, 0, 0, 0, "metal");
      hoop(0.526, 0.97, 0.024, metal);
      hoop(0.586, -1.01, 0.031, c);
      hoop(0.488, 0.94, 0.024, c);
    } else {
      p("tube", "#0366b2", 0, 1.165, 0, 0.206, 0.21, 0.206, 0, 0, 0, "gloss");
      for (let i = 0; i < 24; i++)
        p(
          "tube",
          "#2288d5",
          0.204 * cos((i * TAU) / 24),
          1.17,
          0.204 * sin((i * TAU) / 24),
          0.007,
          0.166,
          0.007,
        );
      hoop(0.196, 1.016, 0.023, "#1676a1");
      for (const y of [-1.04, -0.91, -0.77, 0.4, 0.51])
        hoop(y > 0.45 ? 0.45 : 0.458, y, 0.02, c);
    }
    const w = jar ? 0.615 : 0.47;
    p(
      "tube",
      jar ? "#ffe5aa" : "#eefef3",
      0,
      -0.116,
      0,
      w,
      0.74,
      w,
      0,
      0,
      0,
      "gloss",
    );
    p(
      "tube",
      jar ? "#ae6232" : "#267d66",
      0,
      -0.411,
      0,
      w + 0.004,
      0.16,
      w + 0.004,
    );
    p("sphere", "#168355", 0.038, -0.025, w, 0.103, 0.189, 0.016, 0, 0, -0.63);
    p("sphere", "#82c942", -0.081, -0.062, w, 0.063, 0.14, 0.016, 0, 0, 0.69);
  } else if (name === "can" || name === "battery") {
    const can = name === "can",
      r = can ? 0.58 : 0.414;
    lathe(
      [
        [0, -1],
        [r * 0.81, -1.08],
        [r, -0.955],
        [r, 0.91],
        [r * 0.85, 1.035],
        [0, 1.035],
      ],
      can ? "#008870" : ink,
      { roughness: 0.27, metalness: 0.62 },
    );
    for (const s of [-1, 1]) hoop(r * 0.848, s * 1.057, 0.033, metal);
    p(
      "tube",
      metal,
      0,
      1.035,
      0,
      r * 0.855,
      0.039,
      r * 0.855,
      0,
      0,
      0,
      "metal",
    );
    if (can) {
      p("sphere", "#405259", 0, 1.056, 0.166, 0.161, 0.018, 0.19);
      p(
        "box",
        "#a8b7b7",
        0,
        1.091,
        -0.035,
        0.161,
        0.044,
        0.316,
        0,
        0,
        0,
        "metal",
      );
      p("tube", "#b4ef9a", 0, -0.41, 0, r + 0.002, 0.093, r + 0.002);
      p("sphere", "#e8fad9", 0, 0.142, r, 0.296, 0.29, 0.042);
      p(
        "sphere",
        "#00836c",
        0,
        0.142,
        r + 0.042,
        0.091,
        0.176,
        0.014,
        0,
        0,
        -0.63,
      );
    } else {
      p(
        "tube",
        "#e88626",
        0,
        0.694,
        0,
        r + 0.002,
        0.455,
        r + 0.002,
        0,
        0,
        0,
        "metal",
      );
      p("tube", metal, 0, 1.11, 0, 0.14, 0.166, 0.14, 0, 0, 0, "metal");
      for (const a of [0, PI / 2])
        p("box", "#fff", 0, 0.694, r, 0.18, 0.034, 0.014, 0, 0, a);
      p("box", "#fff", 0, -0.72, r, 0.16, 0.032, 0.014);
    }
  } else if (name === "box" || name === "paper") {
    if (name === "box") {
      p("box", "#c28b54", 0, 0, 0, 1.92, 1.52, 1.61);
      p("box", "#e5b675", 0, 0, 0, 0.4, 1.535, 1.625);
      p("box", "#8f6439", 0, 0.772, 0, 0.017, 0.003, 1.61);
      p("box", "#fff7db", -0.46, 0.143, 0.811, 0.71, 0.51, 0.01);
      for (let i = 0; i < 16; i++)
        p(
          "box",
          ink,
          -0.711 + i * 0.033,
          0.121,
          0.821,
          i % 2 ? 0.019 : 0.009,
          0.22,
          0.01,
        );
    } else {
      for (let j = 0; j < 8; j++)
        p(
          "box",
          j % 2 ? "#d1c6ac" : "#f4efd4",
          0,
          -0.27 + 0.068 * j,
          0,
          1.99,
          0.065,
          1.46,
          0,
          0.021 * sin(j),
        );
      p("box", ink, 0, 0.244, -0.49, 1.72, 0.012, 0.19);
      p("box", "#5e9781", -0.44, 0.247, 0.155, 0.68, 0.011, 0.68);
      for (let j = 0; j < 9; j++)
        p(
          "box",
          "#a09988",
          0.451,
          0.248,
          -0.172 + j * 0.087,
          0.73,
          0.01,
          0.032,
        );
      p("box", "#ac7543", 0, 0, 0, 0.085, 0.533, 1.498);
      root.rotation.x = 0.43;
    }
  } else if (name === "apple") {
    for (let i = 0; i < 5; i++)
      p(
        "sphere",
        "#e23b31",
        0.235 * cos((i * TAU) / 5),
        -0.14,
        0.235 * sin((i * TAU) / 5),
        0.62,
        0.829,
        0.617,
        0,
        0,
        0,
        "gloss",
      );
    k.stem("#72492c", [0, 0.43, 0], [0.14, 1.038, 0], 0.066);
    p(
      "sphere",
      "#4c992b",
      -0.166,
      0.866,
      0.008,
      0.36,
      0.054,
      0.19,
      0,
      0.26,
      -0.41,
    );
  } else if (name === "device") {
    p("box", ink, 0, 0, 0, 1.27, 2.23, 0.17, 0, 0, 0, "metal");
    p("box", "#174568", 0, 0.01, 0.091, 1.179, 2.079, 0.024, 0, 0, 0, "gloss");
    p("sphere", "#091d24", 0, 0.974, 0.11, 0.15, 0.045, 0.013);
    p("box", "#243b4b", -0.28, 0.75, -0.11, 0.56, 0.54, 0.06);
    for (let i of [-1, 1])
      p(
        "tube",
        "#0b2427",
        -0.27,
        0.756 + i * 0.129,
        -0.156,
        0.094,
        0.04,
        0.094,
        PI / 2,
        0,
        0,
        "gloss",
      );
    for (let i = 0; i < 3; i++)
      p("box", mint, -0.16 + i * 0.164, -0.7, 0.11, 0.101, 0.103, 0.02);
  } else if (name === "fabric") {
    for (let j = 0; j < 4; j++)
      p(
        "box",
        ["#4094b6", "#fff3da", "#ce734a", "#418a7b"][j],
        0,
        -0.489 + j * 0.292,
        0,
        1.96,
        0.284,
        1.37,
        0,
        sin(j) * 0.139,
      );
    p("box", "#c3dad1", 0, 0.57, 0, 0.09, 0.014, 1.39);
  } else if (name === "glass") {
    for (let j = 0; j < 4; j++)
      p(
        "frond",
        "#27bcae",
        sin(3 * j) * 0.42,
        0,
        0.23 * j,
        0.38,
        0.88,
        0.063,
        0.33 * j,
        0,
        0.62 * j,
        "gloss",
      );
  } else if (name === "wood") {
    for (let j = 0; j < 3; j++) {
      let x = j === 2 ? 0 : j - 0.5,
        y = j === 2 ? 0.425 : -0.422;
      p("tube", "#71492b", x, y, 0, 0.475, 1.68, 0.475, PI / 2);
      for (let d of [-1, 1])
        p("tube", "#ce9958", x, y, d * 0.85, 0.392, 0.026, 0.392, PI / 2);
    }
  } else if (name === "tyre") {
    mesh(
      root,
      new T.TorusGeometry(0.75, 0.275, 20, 44),
      new T.MeshStandardMaterial({ color: "#253631" }),
    );
    for (let j = 0; j < 42; j++)
      p(
        "box",
        "#2c3a38",
        cos(j * 0.1496),
        sin(j * 0.1496),
        0,
        0.091,
        0.111,
        0.33,
        0,
        0,
        j * 0.1496,
      );
  } else {
    p("box", "#25886a", 0, -0.02, 0, 1.46, 1.79, 1.2);
    p("box", "#135843", 0, 0.921, 0, 1.614, 0.185, 1.32);
    p("box", mint, 0, 0.98, 0.638, 0.42, 0.095, 0.12);
    for (let i of [-1, 1])
      p(
        "tube",
        ink,
        i * 0.736,
        -0.891,
        -0.441,
        0.192,
        0.124,
        0.193,
        0,
        0,
        PI / 2,
      );
    p("sphere", "#ddeace", 0, 0.08, 0.605, 0.32, 0.32, 0.018);
    p("sphere", "#169349", 0, 0.08, 0.63, 0.105, 0.184, 0.016, 0, 0, -0.68);
  }
  k.finish();
}
export function journey(root, kind, level, ticks) {
  if (kind === "sorting") {
    for (let i = -1; i <= 1; i++) {
      const bin = group(root, i * 1.88, -0.657, 0);
      bin.scale.setScalar(0.75);
      item(bin, "bin", level);
      const obj = group(root, i * 1.88, 0.88, 0);
      obj.scale.setScalar(0.43);
      item(obj, ["box", "bottle", "can"][i + 1], level);
      ticks.push((t) => {
        obj.position.y = 0.86 + 0.27 * cos(t * 2 + i * 0.52);
        obj.rotation.y = t * 0.55;
      });
    }
  } else if (kind === "process") {
    const k = kit(root, level);
    k.place("box", "#236955", 0, -0.67, 0, 4, 0.156, 0.742);
    for (let i = 0; i < 6; i++)
      k.place(
        "tube",
        "#b5d4cd",
        -1.79 + 0.716 * i,
        -0.579,
        0,
        0.183,
        0.88,
        0.183,
        PI / 2,
        0,
        0,
        "metal",
      );
    k.place("box", "#d99336", -0.176, 0.163, 0, 1.179, 1.54, 1.12);
    for (let i = -1; i <= 1; i++)
      k.place(
        "box",
        "#315455",
        -0.176 + i * 0.231,
        0.27,
        0.57,
        0.105,
        0.412,
        0.03,
        0,
        0,
        -0.31,
      );
    k.finish();
    const piece = group(root, -1.55, 0.11, 0);
    item(piece, "bottle", level);
    piece.rotation.z = -PI / 2;
    piece.scale.setScalar(0.355);
    ticks.push((t) => (piece.position.x = -1.75 + 1.731 * ((t * 0.51) % 1)));
    for (let j = 0; j < 18; j++) {
      const frag = mesh(
        root,
        new T.DodecahedronGeometry(0.086),
        new T.MeshStandardMaterial({ color: j % 2 ? "#44bcc1" : "#ecfff7" }),
      );
      ticks.push((t) => {
        const a = (t * 0.51 + j * 0.217) % 1;
        frag.position.set(
          0.321 + a * 1.86,
          -0.306 + 0.08 * sin(a * 24 + j),
          0.2 * sin(j),
        );
        frag.rotation.y = t * 2 + j;
      });
    }
  } else item(root, "bottle", level);
}
