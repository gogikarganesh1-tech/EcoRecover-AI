"use strict";
const libs = {};
function lib(path) {
  return (libs[path] ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "./static/vendor/" + path + ".js";
    s.onload = resolve;
    s.onerror = () => {
      delete libs[path];
      reject(Error());
    };
    document.head.append(s);
  }));
}
function download(data, ext, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "EcoRecover-" + ago(0) + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
function reportTable(rows) {
  return [
    [
      "Date",
      "Material",
      "Weight",
      "Condition",
      "Recovery routes",
      "Status",
      "Scrap value",
      "CO₂e",
      "Water",
      "Energy",
      "Source",
      "Notes",
    ].map(
      (x, i) =>
        t(x) +
        ({ 2: " (kg)", 6: " (₹)", 7: " (kg)", 8: " (L)", 9: " (kWh)" }[i] ||
          ""),
    ),
    ...rows.map((x) => [
      day(x.time),
      t(x.material),
      x.grams / 1000,
      t(conditions[x.condition]),
      t(x.outcome),
      x.confirmed ? day(x.confirmed) : t("Pending"),
      ...footprint(x).map((n) => (n == null ? "" : +n.toFixed(4))),
      x.source,
      x.note,
    ]),
  ];
}
function report(rows) {
  const s = summarize(rows);
  $("#print").innerHTML =
    "<h1>EcoRecover AI</h1><p>" +
    esc(state.name) +
    " · " +
    date(Date.now(), true) +
    " · " +
    (rows.length === 1
      ? date(rows[0].time, true)
      : period === "Custom"
        ? from + " – " + to
        : t(period)) +
    "</p><h2>" +
    t("Analyzed") +
    " " +
    kg(s.totalGrams) +
    " · " +
    t("Recovery rate") +
    " " +
    fmt(s.rate, 1) +
    "%</h2>" +
    impactHTML(rows) +
    bars(
      materials
        .map((k) => [
          t(k),
          sum(
            rows.filter((x) => x.material === k),
            (x) => x.grams,
          ),
        ])
        .filter((x) => x[1]),
    ) +
    assumptions() +
    rows
      .map(
        (x) =>
          "<article><b>" +
          date(x.time, true) +
          " · " +
          t(x.material) +
          " · " +
          kg(x.grams) +
          " · " +
          t(x.outcome) +
          "</b> " +
          (x.confirmed ? t("Confirmed") : t("Pending")) +
          "<p>" +
          t(x.next) +
          " " +
          esc(x.note) +
          "</p><small>" +
          esc(x.source) +
          " " +
          esc(x.quoteDay) +
          "</small></article>",
      )
      .join("");
  $("#print details").open = true;
  closeSheet();
  requestAnimationFrame(() => window.print());
}
async function spreadsheet(rows) {
  await lib("fflate");
  const files = {},
    prefix = "http://schemas.openxmlformats.org/",
    rel = prefix + "officeDocument/2006/relationships",
    ns = prefix + "spreadsheetml/2006/main";
  const add = (k, s) =>
    (files[k] = fflate.strToU8('<?xml version="1.0" encoding="UTF-8"?>' + s));
  add(
    "[Content_Types].xml",
    '<Types xmlns="' +
      prefix +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
  );
  const link = (path, type, target) =>
    add(
      path,
      '<Relationships xmlns="' +
        prefix +
        'package/2006/relationships"><Relationship Id="rId1" Type="' +
        rel +
        "/" +
        type +
        '" Target="' +
        target +
        '"/></Relationships>',
    );
  link("_rels/.rels", "officeDocument", "xl/workbook.xml");
  link("xl/_rels/workbook.xml.rels", "worksheet", "worksheets/sheet1.xml");
  add(
    "xl/workbook.xml",
    '<workbook xmlns="' +
      ns +
      '" xmlns:r="' +
      rel +
      '"><sheets><sheet name="EcoRecover AI" sheetId="1" r:id="rId1"/></sheets></workbook>',
  );
  add(
    "xl/worksheets/sheet1.xml",
    '<worksheet xmlns="' +
      ns +
      '"><cols><col min="1" max="12" width="22" customWidth="1"/></cols><sheetData>' +
      reportTable(rows)
        .map(
          (row) =>
            "<row>" +
            row
              .map((v) =>
                typeof v === "number"
                  ? "<c><v>" + v + "</v></c>"
                  : '<c t="inlineStr"><is><t>' +
                    esc(v).replace(/[\x00-\x08\x0B-\x1F]/g, "") +
                    "</t></is></c>",
              )
              .join("") +
            "</row>",
        )
        .join("") +
      "</sheetData></worksheet>",
  );
  download(
    fflate.zipSync(files),
    "xlsx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
}
function ratesView() {
  const items = materials.filter(
    (m) => classify(m, "clean").outcome === "Recyclable",
  );
  const lines = Object.entries(state.rates)
    .map(
      ([m, r]) =>
        '<div class="line"><span>' +
        t(m) +
        "<small>" +
        esc(r.source) +
        " · " +
        esc(r.quoteDay) +
        "</small></span><b>" +
        money(r.rate) +
        "</b></div>",
    )
    .join("");
  return (
    '<div class="grid equal">' +
    panel(
      "Get an estimate",
      '<form class="stack" id="quoteForm">' +
        field(
          "Material",
          choose("quoteMaterial", items, "", "Choose material", "required"),
        ) +
        field(
          "Weight",
          '<input type="number" min=".001" step=".001" max="100000" id="quantity" placeholder="kg" required>',
        ) +
        ["₹ / kg", "L / kg", "kWh / kg"]
          .map((u, i) =>
            field(
              [t("Scrap value"), t("Water"), t("Energy")][i] + " · " + u,
              '<input type="number" min="0" step="any" max="1000000" id="factor' +
                i +
                '" inputmode="decimal">',
            ),
          )
          .join("") +
        field(
          "Source",
          '<input id="source" required maxlength="80" pattern=".*\\S.*">',
        ) +
        '<div id="estimate"></div><button class="primary">' +
        t("Save factors") +
        "</button><small>" +
        t(
          "Applies to new recyclable entries only. Use documented factors and local quotes.",
        ) +
        "</small></form>",
    ) +
    panel("Saved rates", lines + assumptions()) +
    "</div>"
  );
}
function fillQuote() {
  const rate = state.rates[$("#quoteMaterial").value] || {};
  ["rate", "water", "energy"].forEach(
    (k, i) => ($("#factor" + i).value = rate[k] ?? ""),
  );
  $("#source").value = rate.source || "";
  quote();
}
function quoteValues() {
  const [rate, water, energy] = [0, 1, 2].map((i) =>
    num($("#factor" + i).valueAsNumber),
  );
  return {
    rate,
    water,
    energy,
    source: $("#source").value.trim(),
    quoteDay: ago(0),
  };
}
function quote() {
  $("#estimate").innerHTML =
    $("#quantity").valueAsNumber > 0
      ? impactHTML([
          {
            ...quoteValues(),
            material: $("#quoteMaterial").value,
            grams: $("#quantity").valueAsNumber * 1000,
            outcome: "Recyclable",
          },
        ])
      : "";
}
async function saveQuote() {
  const r = quoteValues();
  if ([r.rate, r.water, r.energy].every((x) => x === null))
    return notify("Add a rate or factor.");
  if (await update((d) => (d.rates[$("#quoteMaterial").value] = r))) {
    render();
    notify("Saved");
  }
}
function guideView() {
  return (
    panel(
      "Offline material guide",
      '<div class="stack"><input id="guideQuery" type="search" placeholder="' +
        t("Search") +
        '" aria-label="' +
        t("Search") +
        '"><div class="row wrap">' +
        ["Batteries", "Food waste", "Electronic waste"]
          .map((k) => btn("ask", "", k, "soft", k))
          .join("") +
        '</div><div id="guides"></div></div>',
    ) +
    panel(
      "Quick quiz",
      "<p>" +
        t("Which item needs separate collection?") +
        '</p><div class="row wrap">' +
        ["Cardboard", "Batteries", "Paper"]
          .map((x) => btn("quiz", "", x, "soft", x))
          .join("") +
        '</div><p id="answer"></p>',
    )
  );
}
function guideResults() {
  const raw = $("#guideQuery").value.trim().toLowerCase();
  const vocab = [
    ["Batteries", "battery|cell|బ్యాటరీ|बैटरी"],
    ["Electronic waste", "laptop|mobile|charger|phone|computer|ఫోన్|फ़ोन"],
    ["Organic", "compost|banana|vegetable|కంపోస్ట్|खाद"],
    ["Textile", "shirt|clothes|jeans|cotton|చొక్కా|कपड़े"],
    ["Broken glass", "broken glass|shard"],
    ["Paper", "newspaper|book"],
    ["Cardboard", "carton|cardboard"],
    ["Aluminium cans", "soda can"],
    ["Medical waste", "needle|syringe"],
    ["Hazardous waste", "paint|chemical"],
    ["Food waste", "food|kitchen"],
  ];
  const mapped =
    vocab.find((x) => new RegExp(x[1], "i").test(raw))?.[0] ||
    materials.find(
      (x) => raw.includes(x.toLowerCase()) || raw.includes(t(x).toLowerCase()),
    );
  const q = mapped ? mapped.toLowerCase() : raw;
  $("#guides").innerHTML =
    materials
      .filter((x) =>
        mapped
          ? x === mapped
          : (x + " " + t(x) + " " + t(classify(x, "clean").next))
              .toLowerCase()
              .includes(q),
      )
      .map(
        (x) =>
          "<details " +
          (q ? "open" : "") +
          "><summary>" +
          t(x) +
          "</summary><p>" +
          t(classify(x, "clean").next) +
          '</p><a class="link" href="#centres">' +
          t("Recycling centres") +
          " ↗</a></details>",
      )
      .join("") || t("No match");
}
let mapView,
  results = [],
  requestId = 0,
  lastMapTime = 0;
function removeMap() {
  mapView?.remove();
  mapView = null;
  requestId++;
}
function placeCard(x, i, saved = false) {
  return (
    '<article class="place"><b>' +
    esc(x.name) +
    "</b><small>" +
    esc(x.info || "") +
    '</small><div class="between"><a target="_blank" rel="noopener" class="link" href="https://www.google.com/maps/dir/?api=1&destination=' +
    x.lat +
    "," +
    x.lon +
    '">' +
    t("Directions") +
    " ↗</a>" +
    btn(
      saved ? "forgetPlace" : "savePlace",
      saved ? "trash-2" : "heart",
      saved ? "Remove" : "Save",
      "only",
      i,
    ) +
    "</div></article>"
  );
}
function centresView() {
  return (
    '<div class="grid equal">' +
    panel(
      "Find collectors",
      '<form class="stack" id="placeForm">' +
        field(
          "City or locality",
          '<input id="city" required maxlength="70" value="' +
            esc(state.location) +
            '">',
        ) +
        field(
          "Material",
          choose(
            "kind",
            [
              "Paper",
              "Glass",
              "Plastic",
              "Metal",
              "Textile",
              "Batteries",
              "Electronic waste",
            ],
            "",
            "All materials",
          ),
        ) +
        "<small>" +
        t(
          "Search shares the area with OpenStreetMap and Overpass. Check acceptance directly.",
        ) +
        '</small><div class="row wrap"><button class="primary">' +
        icon("search") +
        t("Search") +
        "</button>" +
        btn("gps", "locate-fixed", "My location") +
        '</div><a class="link" href="https://www.google.com/maps/search/?api=1&query=recycling+centres+near+me" target="_blank" rel="noopener">' +
        t("Open Google Maps") +
        ' ↗</a></form><div id="map"></div><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></small>',
    ) +
    panel(
      "Results",
      '<div id="places" aria-live="polite">' +
        t("Search within 10 km.") +
        "</div><h3>" +
        t("Saved places") +
        '</h3><div id="savedPlaces">' +
        state.saved.map((x, i) => placeCard(x, i, true)).join("") +
        "</div>",
    ) +
    "</div>"
  );
}
async function findPlaces(gps) {
  if (Date.now() - lastMapTime < 3000) return notify("Try again");
  lastMapTime = Date.now();
  removeMap();
  const id = requestId,
    area = $("#city").value.trim(),
    kind = $("#kind").value;
  $("#places").textContent = t("Searching…");
  const fail = () => {
    if (id === requestId)
      $("#places").textContent = t("No results available. Try Google Maps.");
  };
  try {
    let lat, lon;
    if (gps) {
      const pos = await new Promise((ok, no) =>
        navigator.geolocation.getCurrentPosition(ok, no, { timeout: 10000 }),
      );
      lat = +pos.coords.latitude.toFixed(3);
      lon = +pos.coords.longitude.toFixed(3);
    } else {
      const [p] = await (
        await fetch(
          "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" +
            encodeURIComponent(area),
          { signal: AbortSignal.timeout(12000) },
        )
      ).json();
      lat = Number(p.lat);
      lon = Number(p.lon);
    }
    if (id !== requestId || !Number.isFinite(lat + lon)) return;
    const tag = {
      Paper: "paper",
      Glass: "glass",
      Plastic: "plastic",
      Metal: "metal",
      Textile: "clothes",
      Batteries: "batteries",
      "Electronic waste": "electrical_appliances",
    }[kind];
    const query =
      "[out:json][timeout:15];nwr(around:10000," +
      lat +
      "," +
      lon +
      ")[amenity=recycling]" +
      (tag ? '["recycling:' + tag + '"="yes"]' : "") +
      ";out center 60;";
    const data = await (
      await fetch(
        "https://overpass-api.de/api/interpreter?data=" +
          encodeURIComponent(query),
        { signal: AbortSignal.timeout(22000) },
      )
    ).json();
    if (id !== requestId) return;
    results = data.elements
      .map((r) => {
        const p = r.center || r,
          info = r.tags || {},
          km =
            111.2 *
            Math.hypot(
              p.lat - lat,
              (p.lon - lon) * Math.cos((lat * Math.PI) / 180),
            );
        return {
          name: txt(info.name || info.operator, 100) || t("Collection point"),
          info: [fmt(km, 2) + " km", info.opening_hours, info.phone]
            .filter(Boolean)
            .join(" · "),
          lat: p.lat,
          lon: p.lon,
          km,
        };
      })
      .filter((x) => Number.isFinite(x.km))
      .sort((a, b) => a.km - b.km)
      .slice(0, 15);
    if (!results.length) return fail();
    $("#places").innerHTML = results.map((x, i) => placeCard(x, i)).join("");
    if (!$("#mapCSS"))
      document.head.insertAdjacentHTML(
        "beforeend",
        '<link id="mapCSS" rel="stylesheet" href="./static/vendor/leaflet.css">',
      );
    await lib("leaflet");
    if (id !== requestId) return;
    $("#map").style.height = "300px";
    mapView = L.map("map").setView([lat, lon], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(mapView);
    const bounds = [[lat, lon]];
    for (const x of results) {
      const p = [x.lat, x.lon];
      bounds.push(p);
      L.circleMarker(p, { radius: 8, color: "#00684c", fillOpacity: 0.7 })
        .bindTooltip(esc(x.name))
        .addTo(mapView);
    }
    mapView.fitBounds(bounds, { maxZoom: 16, padding: [15, 15] });
  } catch {
    fail();
  }
}
async function toolsAction(a, v, x) {
  const rows = page === "history" ? filtered() : periodRows();
  switch (a) {
    case "export":
      if (!rows.length) return notify("No entries yet");
      modal(
        "Export",
        '<div class="stack">' +
          btn("pdf", "printer", "PDF") +
          btn("csv", "file-text", "CSV") +
          btn("xlsx", "file-spreadsheet", "Excel") +
          "</div>",
      );
      break;
    case "individual":
      report([x]);
      break;
    case "pdf":
      report(rows);
      break;
    case "xlsx":
      await spreadsheet(rows);
      closeSheet();
      break;
    case "csv":
      download(
        "\ufeff" +
          reportTable(rows)
            .map((r) =>
              r
                .map(
                  (v) =>
                    '"' +
                    String(v)
                      .replace(/^([\s]*[=+@-])/, "'$1")
                      .replace(/"/g, '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
        "csv",
        "text/csv;charset=utf-8",
      );
      closeSheet();
      break;
    case "ask":
      $("#guideQuery").value = t(v);
      guideResults();
      break;
    case "quiz":
      $("#answer").textContent =
        t(v === "Batteries" ? "Correct" : "Try again") +
        " · " +
        t(special.Batteries);
      break;
    case "ical": {
      const event = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//EcoRecover AI//Collection//EN",
        "BEGIN:VEVENT",
        "UID:" + crypto.randomUUID() + "@ecorecover",
        "DTSTAMP:" +
          new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
          "Z",
        "DTSTART;VALUE=DATE:" + state.reminder.replaceAll("-", ""),
        "SUMMARY:EcoRecover AI - " + t("Collection reminder"),
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ];
      download(event.join("\r\n"), "ics", "text/calendar");
      break;
    }
    case "gps":
      await findPlaces(true);
      break;
    case "savePlace":
    case "forgetPlace":
      if (
        await update((d) => {
          if (a === "forgetPlace") d.saved.splice(+v, 1);
          else if (
            !d.saved.some(
              (p) => p.lat === results[v].lat && p.lon === results[v].lon,
            )
          )
            d.saved.push(results[v]);
        })
      )
        $("#savedPlaces").innerHTML = state.saved
          .map((r, i) => placeCard(r, i, true))
          .join("");
      break;
  }
}
