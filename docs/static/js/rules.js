"use strict";
const materials = [
  "Plastic",
  "PET",
  "Paper",
  "Cardboard",
  "Paper & cardboard",
  "Glass",
  "Metal",
  "Aluminium",
  "Aluminium cans",
  "Steel cans",
  "Organic",
  "Food waste",
  "Textile",
  "Rubber",
  "Wood",
  "Electronic waste",
  "Batteries",
  "Construction",
  "Mixed waste",
  "Broken glass",
  "Hazardous waste",
  "Medical waste",
];
const symbols =
  "milk milk newspaper box box glass-water cpu coins coins coins sprout apple shirt recycle tree-pine cpu battery construction trash-2 triangle-alert biohazard syringe".split(
    " ",
  );
const conditions = {
  clean: "Clean and sorted",
  intact: "Intact and usable",
  soiled: "Heavily soiled",
};
const special = {
  "Electronic waste":
    "Use an authorized e-waste collector. Do not dismantle the device.",
  Batteries:
    "Keep out of household bins. Ask a battery collector for safe handling guidance.",
  Construction:
    "Ask your municipality for a construction waste collection service.",
  "Broken glass":
    "Avoid contact. Ask your local collector how to package sharp glass.",
  "Hazardous waste": "Do not mix or open. Contact a hazardous waste service.",
  "Medical waste":
    "Keep separate. Contact a health facility for biomedical collection.",
};
const outcomes = [
  "Recyclable",
  "Reusable",
  "Recoverable",
  "Disposable",
  "Special collection",
];
function classify(material, condition) {
  if (!materials.includes(material) || !Object.hasOwn(conditions, condition))
    throw Error("Invalid entry");
  let i = 0,
    next = "Keep dry and sorted. Check acceptance with a local recycler.";
  if (special[material]) {
    i = 4;
    next = special[material];
  } else if (material === "Mixed waste") {
    i = 3;
    next = "Separate items first and check each material.";
  } else if (["Organic", "Food waste"].includes(material)) {
    i = 2;
    next = "Separate food scraps for an approved compost collection.";
  } else if (condition === "soiled") {
    i = 3;
    next = "Check local residual waste rules. Reassess only if safely cleaned.";
  } else if (condition === "intact") {
    i = 1;
    next = "Reuse it at home or offer it for donation.";
  } else if (["Textile", "Wood", "Rubber"].includes(material)) {
    i = 2;
    next = "Contact a specialist about material recovery.";
  }
  return { outcome: outcomes[i], next, recoverable: i < 3 };
}
const sum = (rows, f) => rows.reduce((a, x) => a + f(x), 0);
function summarize(rows) {
  const totalGrams = sum(rows, (x) => x.grams),
    recoveredGrams = sum(rows, (x) => (x.recoverable ? x.grams : 0));
  return {
    totalGrams,
    recoveredGrams,
    rate: totalGrams ? (100 * recoveredGrams) / totalGrams : 0,
  };
}
globalThis.EcoRules = { materials, conditions, classify, summarize };
// US EPA WARM v13, national landfill minus recycling, converted from metric tons per short ton.
const warm = {
  "Aluminium cans": 9.15,
  "Steel cans": 1.85,
  Glass: 0.32,
  PET: 1.17,
};
function footprint(x) {
  const kg = x.grams / 1000,
    eligible = x.outcome === "Recyclable";
  return [
    x.rate,
    warm[x.material] ? warm[x.material] / 0.90718474 : null,
    x.water,
    x.energy,
  ].map((n) => (eligible && Number.isFinite(n) ? n * kg : null));
}
function impacts(rows) {
  return [0, 1, 2, 3].map((i) => {
    const values = rows.map((x) => footprint(x)[i]).filter((x) => x !== null);
    return values.length ? sum(values, (x) => x) : null;
  });
}
const day = (time) => {
  let d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const ago = (n) => {
  let d = new Date();
  d.setDate(d.getDate() - n);
  return day(d);
};
const isDate = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  day(new Date(s + "T12:00")) === s;
function stats(entries) {
  const recovered = entries.filter((x) => x.confirmed && x.recoverable);
  const days = new Set(recovered.map((x) => day(x.confirmed)));
  let offset = days.has(ago(0)) ? 0 : 1,
    streak = 0;
  while (days.has(ago(streak + offset))) streak++;
  const points = days.size * 10;
  const levels = [
    "Beginner",
    "Eco Explorer",
    "Green Hero",
    "Planet Guardian",
    "Sustainability Champion",
  ];
  return {
    points,
    streak,
    level:
      levels[[0, 30, 100, 300, 1000].filter((x) => points >= x).length - 1],
    recovered,
  };
}
