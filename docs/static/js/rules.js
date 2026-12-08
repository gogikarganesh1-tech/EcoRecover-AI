(()=>{
  "use strict";
  const materials = ["Plastic", "Paper & cardboard", "Metal", "Glass", "Organic", "Textile", "Mixed waste"];
  const conditions = {clean: "Clean and sorted", intact: "Intact and usable", soiled: "Heavily soiled"};

  // Rules are evaluated in order. Change a matching rule here and test the same item again.
  const rules = [
    { matches: (material) => material === "Mixed waste", outcome: "Disposable", reason: "Mixed material has no single recovery route in this demo.", next: "Separate the materials, then test each one individually." },
    { matches: (material) => material === "Organic", outcome: "Recoverable", reason: "This demo treats the organic category as food scraps or plant matter that can be composted.", next: "Mark the item for a composting collection." },
    { matches: (_, condition) => condition === "soiled", outcome: "Disposable", reason: "The demo excludes heavily soiled dry materials from recovery.", next: "If the item can be cleaned, test it again as clean and sorted." },
    { matches: (_, condition) => condition === "intact", outcome: "Reusable", reason: "An intact, usable item can serve another purpose in its current form.", next: "Record a second use, such as storage, donation, or a craft project." },
    { matches: (material) => material === "Textile", outcome: "Recoverable", reason: "Clean, sorted fabric can be recovered as material for a new use.", next: "Set the fabric aside for a textile collection or repurposing project." },
    { matches: () => true, outcome: "Recyclable", reason: "This demo sends clean, sorted plastic, paper, metal, and glass to recycling.", next: "Check which items your local recycling collection accepts." }
  ];

  function classify(material, condition) {
    if (!materials.includes(material) || !Object.hasOwn(conditions, condition)) throw new Error("Choose a listed material and condition.");
    const {outcome, reason, next} = rules.find(rule => rule.matches(material, condition));
    return {outcome, reason, next, recoverable: outcome !== "Disposable"};
  }

  function summarize(entries) {
    const totalGrams = entries.reduce((sum, item) => sum + item.grams, 0);
    const recoveredGrams = entries.reduce((sum, item) => sum + (item.recoverable ? item.grams : 0), 0);
    return {totalGrams, recoveredGrams, rate: totalGrams ? 100 * recoveredGrams / totalGrams : 0};
  }
  globalThis.EcoRules = {materials, conditions, classify, summarize};
})();
