"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function pref(k, v) {
  try {
    if (v !== undefined) localStorage.setItem("eco-ui-" + k, v);
    return localStorage.getItem("eco-ui-" + k);
  } catch {
    return null;
  }
}
let lang = pref("lang") || "en",
  theme = pref("theme") || "auto",
  page = "",
  period = "All time",
  from = ago(29),
  to = ago(0),
  lastUndo = null,
  selection = new Set(),
  filters = {},
  toastTimer,
  editId = null;
const t = (s) => words[s]?.[lang === "te" ? 0 : lang === "hi" ? 1 : 2] || s;
const fmt = (n, max = 3) =>
  n == null ? "—" : n.toLocaleString("en-IN", { maximumFractionDigits: max });
const kg = (g) => fmt(g / 1000) + " kg",
  money = (n) => (n == null ? "—" : "₹" + fmt(n, 2));
const date = (d, year = false) =>
  new Date(d).toLocaleDateString(lang + "-IN", {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
  });
const icon = (s, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  (art[s] || art.leaf) +
  "</svg>";
const btn = (a, ic, label, cl = "soft", v = "") =>
  '<button type="button" data-a="' +
  a +
  '" data-v="' +
  esc(v) +
  '" class="' +
  cl +
  '" aria-label="' +
  esc(t(label)) +
  '" title="' +
  esc(t(label)) +
  '">' +
  (ic ? icon(ic) : "") +
  (cl.includes("only") ? "" : "<span>" + esc(t(label)) + "</span>") +
  "</button>";
const opts = (items, current, empty) =>
  (empty ? '<option value="">' + t(empty) + "</option>" : "") +
  items
    .map(
      (x) =>
        '<option value="' +
        esc(x) +
        '" ' +
        (x === current ? "selected" : "") +
        ">" +
        esc(t(x)) +
        "</option>",
    )
    .join("");
const field = (s, html) =>
  "<label><span>" + t(s) + "</span>" + html + "</label>";
const choose = (id, items, v, empty, attrs = "") =>
  '<select id="' +
  id +
  '" ' +
  attrs +
  ">" +
  opts(items, v, empty) +
  "</select>";
const panel = (name, inside, action = "", cl = "") =>
  '<section class="panel ' +
  cl +
  '"><div class="between"><h2>' +
  t(name) +
  "</h2>" +
  action +
  "</div>" +
  inside +
  "</section>";
const badge = (ic, n = 0) =>
  '<i class="badge c' + (n % 6) + '">' + icon(ic, 22) + "</i>";
const empty = (ic, title, body) =>
  '<div class="empty">' +
  badge(ic) +
  "<b>" +
  t(title) +
  "</b><small>" +
  t(body) +
  "</small></div>";
const languages = () =>
  '<select id="lang" aria-label="Language">' +
  Object.entries({ en: "English", te: "తెలుగు", hi: "हिन्दी" })
    .map(
      ([k, v]) =>
        '<option value="' +
        k +
        '" ' +
        (k === lang ? "selected" : "") +
        ">" +
        v +
        "</option>",
    )
    .join("") +
  "</select>";
function notify(msg, undo = false) {
  clearTimeout(toastTimer);
  $("#toast").innerHTML =
    esc(t(msg)) + (undo ? btn("undo", "undo-2", "Undo", "link") : "");
  $("#toast").hidden = false;
  toastTimer = setTimeout(
    () => {
      $("#toast").hidden = true;
    },
    undo ? 9000 : 4200,
  );
}
const sheet = $("#sheet");
function modal(title, html) {
  sheet.innerHTML =
    '<div class="between"><h2>' +
    esc(t(title)) +
    "</h2>" +
    btn("close", "x", "Close", "only") +
    "</div>" +
    html;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  Experience.sync();
}
sheet.addEventListener("close", () => {
  if (!sheet.open) {
    sheet.innerHTML = "";
    Experience.sync();
  }
});
function closeSheet() {
  if (sheet.open) sheet.close();
}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = lang;
  for (const a of ["contrast", "solid", "motion", "compact"])
    document.body.classList.toggle(a, pref(a) === "yes");
}
const navs = {
  home: ["house", "Home"],
  insights: ["chart-no-axes-combined", "Insights"],
  scan: ["scan-line", "Scan"],
  history: ["history", "History"],
  profile: ["user-round", "Profile"],
  centres: ["map-pin", "Recycling centres"],
  guide: ["book-open", "Sorting guide"],
  rates: ["indian-rupee", "Scrap calculator"],
  explore: ["globe", "Explore the journey"],
  garden: ["sprout", "Eco garden"],
};
function navLink(k) {
  const [ic, s] = navs[k];
  return (
    '<a href="#' +
    k +
    '" ' +
    (page === k ? 'aria-current="page"' : "") +
    ' class="nav ' +
    k +
    '" aria-label="' +
    t(s) +
    '" title="' +
    t(s) +
    '">' +
    icon(ic, 22) +
    "<span>" +
    t(s) +
    "</span></a>"
  );
}
function go(dest) {
  if (location.hash === "#" + dest) {
    render();
    scrollTo(0, 0);
  } else location.hash = dest;
}
function route() {
  if (page === "scan") leaveScan();
  if (page === "centres") removeMap();
  if (page === "history") selection.clear();
  closeSheet();
  $("#toast").hidden = true;
  const k = location.hash.slice(1).split("/")[0];
  page = Object.hasOwn(navs, k) ? k : "home";
  render();
  scrollTo(0, 0);
}
function render() {
  applyTheme();
  const brand =
    '<a class="brand" href="#home"><img width="36" height="36" src="./static/assets/mark.svg" alt=""><span>EcoRecover <em>AI</em></span></a>';
  const name = state.name || (secret ? key.slice(12) : t("Guest"));
  const avatar =
    '<a class="avatar" href="#profile" aria-label="' +
    t("Profile") +
    '">' +
    (state.name
      ? esc(Array.from(state.name)[0].toUpperCase())
      : icon("user-round")) +
    "</a>";
  const hour = new Date().getHours(),
    greet = t(
      hour < 12
        ? "Good morning"
        : hour < 17
          ? "Good afternoon"
          : "Good evening",
    );
  const h =
    page === "home"
      ? greet + (state.name ? ", " + esc(state.name) : "")
      : t(navs[page][1]);
  const layout = {
    home: homeView,
    scan: scanView,
    insights: insightsView,
    history: historyView,
    profile: profileView,
    guide: () => Experience.library() + guideView(),
    explore: Experience.exploreView,
    garden: Experience.gardenView,
    centres: centresView,
    rates: ratesView,
  };
  $("#app").innerHTML =
    '<aside id="rail">' +
    brand +
    "<nav>" +
    Object.keys(navs).slice(0, 5).map(navLink).join("") +
    '</nav><small class="eyebrow">' +
    t("Tools") +
    "</small>" +
    Object.keys(navs).slice(5).map(navLink).join("") +
    '<div class="push"></div>' +
    btn(
      "collapse",
      pref("compact") === "yes" ? "panel-left-open" : "panel-left-close",
      "Sidebar",
      "link",
    ) +
    '<div class="account">' +
    avatar +
    "<div><b>" +
    esc(name) +
    "</b><small>" +
    t(secret ? "Local profile" : "On this device") +
    "</small></div></div></aside>" +
    '<main><header><div class="topline">' +
    brand +
    '<div class="row actions">' +
    languages() +
    btn("theme", theme === "dark" ? "sun" : "moon", "Theme", "only") +
    btn("more", "menu", "Tools", "only") +
    avatar +
    '</div></div><div class="headline"><div><small>' +
    new Date().toLocaleDateString(lang + "-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }) +
    "</small><h1>" +
    h +
    "</h1></div></div></header>" +
    (locked
      ? '<p class="warn">' +
        t("Changes paused. Reload to protect saved data.") +
        "</p>"
      : "") +
    (state.reminder && state.reminder <= ago(0)
      ? '<a class="notice" href="#profile">' +
        icon("bell") +
        t("Collection reminder") +
        " · " +
        state.reminder +
        "</a>"
      : "") +
    layout[page]() +
    "<footer>EcoRecover AI <span>•</span> " +
    t(secret ? "Local profile" : "On this device") +
    "</footer></main>";
  if (page === "scan") initScan();
  if (page === "history") renderList();
  if (page === "insights") drawInsights();
  if (page === "guide") guideResults();
  if (page === "rates") quote();
  document.title = "EcoRecover AI · " + t(navs[page][1]);
  Experience.afterRender();
}
function metric(ic, title, value, unit, n) {
  return (
    '<div class="metric">' +
    badge(ic, n) +
    "<div><small>" +
    t(title) +
    "</small><strong>" +
    value +
    " <small>" +
    unit +
    "</small></strong></div></div>"
  );
}
function totals(rows) {
  const x = summarize(rows);
  return (
    '<div class="metrics">' +
    metric("scale", "Analyzed", fmt(x.totalGrams / 1000), "kg", 0) +
    metric("recycle", "Recoverable", fmt(x.recoveredGrams / 1000), "kg", 1) +
    metric("chart-pie", "Recovery rate", fmt(x.rate, 1), "%", 2) +
    metric("wallet", "Potential value", money(impacts(rows)[0]), "", 3) +
    "</div>"
  );
}
function one(x, selectable = false) {
  return (
    '<div class="item">' +
    (selectable
      ? '<input type="checkbox" aria-label="' +
        t("Select") +
        '" data-pick="' +
        x.id +
        '" ' +
        (selection.has(x.id) ? "checked" : "") +
        ">"
      : "") +
    '<button class="line" data-a="detail" data-v="' +
    x.id +
    '">' +
    badge(
      symbols[materials.indexOf(x.material)],
      materials.indexOf(x.material),
    ) +
    "<span><b>" +
    t(x.material) +
    (x.favorite ? " ★" : "") +
    "</b><small>" +
    date(x.time, true) +
    " · " +
    t(x.outcome) +
    '</small></span><span class="end">' +
    (x.confirmed ? icon("circle-check", 16) : "") +
    kg(x.grams) +
    "</span>" +
    icon("chevron-right", 16) +
    "</button></div>"
  );
}
function homeView() {
  const list = state.entries,
    score = stats(list),
    weekly =
      sum(
        score.recovered.filter((x) => day(x.confirmed) >= ago(6)),
        (x) => x.grams,
      ) / 1000;
  const pct = state.goal
    ? Math.min(100, Math.floor((weekly / state.goal) * 100))
    : 0;
  return (
    Experience.hero() +
    '<div class="between section"><h2>' +
    t("Your impact") +
    '</h2><a class="link" href="#insights">' +
    t("Insights") +
    icon("arrow-up-right", 16) +
    "</a></div>" +
    totals(list) +
    '<div class="grid">' +
    panel(
      "Recent activity",
      list.length
        ? list
            .slice(0, 4)
            .map((x) => one(x))
            .join("")
        : empty(
            "history",
            "No entries yet",
            "Scan an item or add it manually.",
          ),
      '<a class="link" href="#history">' +
        t("View all") +
        icon("chevron-right", 15) +
        "</a>",
    ) +
    panel(
      "Weekly goal",
      '<div class="goal"><div class="ring" style="--p:' +
        pct +
        '%"><b>' +
        (state.goal ? pct + "%" : icon("target", 32)) +
        "</b></div><div><strong>" +
        fmt(weekly) +
        (state.goal ? " / " + fmt(state.goal) : "") +
        " kg</strong><small>" +
        t("Confirmed in 7 days") +
        "</small>" +
        btn("goal", "", state.goal ? "Edit goal" : "Set a goal", "link") +
        "</div></div>",
      icon("goal"),
    ) +
    "</div>" +
    Experience.gardenLink() +
    '<div class="tools">' +
    ["centres", "rates", "guide"]
      .map(
        (k) =>
          '<a href="#' +
          k +
          '">' +
          icon(navs[k][0]) +
          t(navs[k][1]) +
          icon("arrow-right", 17) +
          "</a>",
      )
      .join("") +
    "</div>" +
    '<p class="hint">' +
    t(
      list.some((x) => x.material === "Mixed waste")
        ? "Separate mixed waste for a more useful estimate."
        : "Recovery is potential until you confirm it in History.",
    ) +
    "</p>"
  );
}
function periodRows() {
  const start =
    {
      Today: ago(0),
      "7 days": ago(6),
      "30 days": ago(29),
      "This month": ago(0).slice(0, 7) + "-01",
      "This year": ago(0).slice(0, 4) + "-01",
      Custom: from,
    }[period] || "";
  return state.entries.filter(
    (x) =>
      day(x.time) >= start &&
      day(x.time) <= (period === "Custom" ? to : ago(0)),
  );
}
function periodUI() {
  return (
    '<div class="row filters">' +
    choose(
      "period",
      [
        "All time",
        "Today",
        "7 days",
        "30 days",
        "This month",
        "This year",
        "Custom",
      ],
      period,
      "",
      'aria-label="' + t("Date range") + '"',
    ) +
    (period === "Custom"
      ? field(
          "From",
          '<input id="from" type="date" value="' + from + '" max="' + to + '">',
        ) +
        field(
          "To",
          '<input id="to" type="date" min="' + from + '" value="' + to + '">',
        )
      : "") +
    "</div>"
  );
}
function impactHTML(rows) {
  const a = impacts(rows);
  return (
    '<div class="impact">' +
    ["Scrap value", "CO₂e", "Water", "Energy"]
      .map(
        (s, i) =>
          "<div><small>" +
          t(s) +
          "</small><b>" +
          (i === 0
            ? money(a[i])
            : a[i] == null
              ? "—"
              : fmt(a[i]) + ["", " kg", " L", " kWh"][i]) +
          "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
function assumptions() {
  return (
    "<details><summary>" +
    t("Sources and limits") +
    "</summary><p>" +
    t(
      "Estimates cover recyclable entries with factors only. A dash means no factor. Rates, water and energy come from your saved inputs.",
    ) +
    "</p><p>" +
    t("US landfill versus recycling estimates, not local measurements.") +
    ' <a class="link" target="_blank" rel="noopener" href="https://archive.epa.gov/epawaste/conserve/tools/warm/Warm_Form.html">EPA WARM v13 ↗</a></p><small>kg CO₂e / kg · ' +
    Object.entries(warm)
      .map(([k, v]) => t(k) + " " + fmt(v / 0.90718474))
      .join(" · ") +
    "</small></details>"
  );
}
function bars(groups) {
  const max = Math.max(...groups.map((x) => x[1]), 1);
  return groups
    .map(
      ([k, v], i) =>
        '<div class="bar"><small>' +
        esc(k) +
        '</small><span><i class="c' +
        (i % 6) +
        '" style="width:' +
        (100 * v) / max +
        '%"></i></span><b>' +
        kg(v) +
        "</b></div>",
    )
    .join("");
}
function insightsView() {
  return (
    '<div class="between wrap">' +
    periodUI() +
    btn("export", "download", "Export", "primary") +
    '</div><div id="insights"></div>'
  );
}
function drawInsights() {
  const list = periodRows(),
    s = summarize(list),
    confirmed = list.filter((x) => x.confirmed);
  const group = (fn, items) =>
    items
      .map((k) => [
        t(k),
        sum(
          list.filter((x) => fn(x) === k),
          (x) => x.grams,
        ),
      ])
      .filter((x) => x[1]);
  const byMonth = group(
    (x) => day(x.time).slice(0, 7),
    [...new Set(list.map((x) => day(x.time).slice(0, 7)))].sort(),
  );
  const last = byMonth.slice(-12),
    max = Math.max(1, ...last.map((x) => x[1]));
  const trend =
    last.length > 1
      ? '<svg class="trend" viewBox="0 0 340 72" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="3" points="' +
        last
          .map(
            (x, i) =>
              5 +
              (330 * i) / (last.length - 1) +
              "," +
              (68 - (x[1] * 62) / max),
          )
          .join(" ") +
        '"/></svg>'
      : "";
  const pie = group((x) => x.outcome, outcomes);
  let pos = 0;
  const colors = pie
    .map((x, i) => {
      let start = pos;
      pos += (100 * x[1]) / s.totalGrams;
      return "var(--c" + i + ") " + start + "% " + pos + "%";
    })
    .join(",");
  $("#insights").innerHTML =
    totals(list) +
    (list.length
      ? '<div class="grid equal">' +
        panel("By material", bars(group((x) => x.material, materials))) +
        panel(
          "Recovery routes",
          '<div class="ring donut" style="background:conic-gradient(' +
            colors +
            ')"><b>' +
            fmt(s.rate, 1) +
            "%</b></div>" +
            bars(pie),
        ) +
        panel("Projected impact", impactHTML(list) + assumptions()) +
        panel(
          "Confirmed recovery",
          "<strong>" +
            kg(summarize(confirmed).totalGrams) +
            "</strong>" +
            impactHTML(confirmed) +
            "<small>" +
            t("Based on your confirmations for entries in this period.") +
            "</small>",
        ) +
        "</div>" +
        panel("Monthly weight", trend + bars(byMonth))
      : empty("chart-column", "No entries yet", "Try a different date range."));
}
function historyView() {
  return (
    '<div class="panel">' +
    periodUI() +
    '<div class="row filters"><input type="search" id="query" aria-label="' +
    t("Search") +
    '" placeholder="' +
    t("Search") +
    '" value="' +
    esc(filters.q) +
    '">' +
    choose(
      "filter",
      materials,
      filters.material,
      "All materials",
      'aria-label="' + t("Material") + '"',
    ) +
    choose(
      "sort",
      ["Newest", "Oldest", "Heaviest", "Material"],
      filters.sort,
      "",
      'aria-label="' + t("Sort") + '"',
    ) +
    choose(
      "status",
      ["Favorites", "Confirmed", "Pending"],
      filters.status,
      "All entries",
      'aria-label="' + t("Status") + '"',
    ) +
    '</div><div class="between wrap">' +
    btn("bulk", "trash-2", "Delete selected", "link danger") +
    btn("calendar", "calendar-days", "Calendar", "link") +
    btn("export", "download", "Export", "link") +
    '</div><div id="list"></div></div>'
  );
}
function filtered() {
  return periodRows()
    .filter(
      (x) =>
        (!filters.material || x.material === filters.material) &&
        (!filters.status ||
          (filters.status === "Favorites"
            ? x.favorite
            : filters.status === "Pending"
              ? !x.confirmed
              : x.confirmed)) &&
        [x.note, x.material, t(x.material), t(x.outcome), day(x.time)]
          .join(" ")
          .toLowerCase()
          .includes((filters.q || "").toLowerCase()),
    )
    .sort((a, b) =>
      filters.sort === "Heaviest"
        ? b.grams - a.grams
        : filters.sort === "Oldest"
          ? a.time - b.time
          : filters.sort === "Material"
            ? a.material.localeCompare(b.material)
            : b.time - a.time,
    );
}
function renderList() {
  const rows = filtered();
  $("#list").innerHTML = rows.length
    ? rows.map((x) => one(x, true)).join("")
    : empty("history", "No entries yet", "Try a different date range.");
  $("[data-a=bulk]").disabled = selection.size === 0;
}
function resultHTML(x) {
  return (
    Experience.result(x) +
    '<div class="result">' +
    badge(symbols[materials.indexOf(x.material)]) +
    "<h2>" +
    t(x.material) +
    " · " +
    kg(x.grams) +
    "</h2><small>" +
    t(conditions[x.condition]) +
    " · " +
    date(x.time, true) +
    "</small><h3>" +
    t(x.outcome) +
    "</h3><p>" +
    t(x.next) +
    "</p>" +
    (x.ai ? "<small>AI · " + esc(x.ai) + "</small>" : "") +
    "<p>" +
    esc(x.note) +
    "</p></div>" +
    impactHTML([x]) +
    (x.source
      ? "<small>" + esc(x.source) + " · " + esc(x.quoteDay) + "</small>"
      : "") +
    assumptions()
  );
}
function detail(x) {
  modal(
    "Entry details",
    resultHTML(x) +
      '<div class="stack">' +
      (x.recoverable
        ? btn(
            "confirm",
            "circle-check",
            x.confirmed ? "Undo confirmation" : "Confirm recovery",
            "primary",
            x.id,
          )
        : "") +
      '<div class="row wrap">' +
      [
        ["edit", "pencil", "Edit"],
        ["fav", "heart", x.favorite ? "Unfavorite" : "Favorite"],
        ["share", "share-2", "Share"],
        ["individual", "printer", "PDF"],
        ["delete", "trash-2", "Delete"],
      ]
        .map((a) => btn(...a, "soft", x.id))
        .join("") +
      "</div>" +
      (x.confirmed
        ? '<a href="#garden" class="link">' +
          icon("sprout") +
          t("Eco garden") +
          "</a>"
        : "") +
      '<a class="link" href="#centres">' +
      t("Recycling centres") +
      " ↗</a></div>",
  );
}
async function remove(ids) {
  if (
    !ids.size ||
    !confirm(t("Delete selected entries?") + " (" + ids.size + ")")
  )
    return;
  const before = state.entries;
  if (
    await update((d) => (d.entries = d.entries.filter((x) => !ids.has(x.id))))
  ) {
    lastUndo = { before, revision };
    selection.clear();
    closeSheet();
    render();
    notify("Deleted", true);
  }
}
function profileView() {
  const s = stats(state.entries);
  return (
    '<div class="grid equal">' +
    panel(
      secret ? "Local profile" : "Guest",
      '<form class="stack" id="prefs">' +
        field(
          "Display name",
          '<input id="name" maxlength="32" value="' + esc(state.name) + '">',
        ) +
        field(
          "Weekly goal (kg)",
          '<input id="goal" min="0" max="1000000" step=".001" type="number" value="' +
            (state.goal || "") +
            '">',
        ) +
        field(
          "Collection reminder",
          '<input type="date" id="reminder" value="' + state.reminder + '">',
        ) +
        "<small>" +
        t("Reminders appear when you open the app.") +
        '</small><button class="primary">' +
        t("Save") +
        "</button></form>" +
        (state.reminder
          ? btn("ical", "calendar-days", "Calendar", "link")
          : ""),
      btn(
        secret ? "logout" : "auth",
        secret ? "log-out" : "lock-keyhole",
        secret ? "Sign out" : "Sign in",
        "link",
      ),
    ) +
    panel(
      "Achievements",
      '<div class="award">' +
        badge("trophy", 3) +
        "<div><h3>" +
        t(s.level) +
        "</h3><b>" +
        s.points +
        " " +
        t("points") +
        " · " +
        s.streak +
        " " +
        t("day streak") +
        "</b></div></div><p>" +
        t(
          "Earn 10 points per day with at least one confirmed recovery. No cash value.",
        ) +
        "</p>" +
        ["First recovery", "Three-day streak", "Weekly goal"]
          .map(
            (x, i) =>
              '<div class="line">' +
              icon(
                [
                  s.points > 0,
                  s.streak >= 3,
                  state.goal > 0 &&
                    sum(
                      s.recovered.filter((x) => day(x.confirmed) >= ago(6)),
                      (x) => x.grams,
                    ) >=
                      state.goal * 1000,
                ][i]
                  ? "circle-check"
                  : "lock-keyhole",
              ) +
              t(x) +
              "</div>",
          )
          .join(""),
    ) +
    panel(
      "Appearance",
      '<div class="stack">' +
        field("Language", languages().replace('id="lang"', 'id="language"')) +
        field(
          "Theme",
          '<select id="appearance">' +
            ["auto", "light", "dark"]
              .map(
                (k, i) =>
                  '<option value="' +
                  k +
                  '" ' +
                  (theme === k ? "selected" : "") +
                  ">" +
                  t(["System", "Light", "Dark"][i]) +
                  "</option>",
              )
              .join("") +
            "</select>",
        ) +
        Experience.preferences() +
        Object.entries({
          solid: "Reduce transparency",
          motion: "Reduce motion",
          contrast: "High contrast",
        })
          .map(
            ([k, s]) =>
              '<label class="line"><input type="checkbox" data-pref="' +
              k +
              '" ' +
              (pref(k) === "yes" ? "checked" : "") +
              ">" +
              t(s) +
              "</label>",
          )
          .join("") +
        "</div>",
    ) +
    panel(
      "Data and privacy",
      '<div class="stack"><small>' +
        t("Saved in this browser. Export a backup before clearing site data.") +
        "</small>" +
        btn("backup", "download", "Save backup") +
        btn("restore", "upload", "Restore backup") +
        '<input type="file" id="backup" accept=".json" hidden>' +
        btn("cloud", "cloud", "Cloud sync") +
        btn("install", "smartphone", "Install app") +
        btn(
          "erase",
          "trash-2",
          secret ? "Delete local profile" : "Clear guest data",
          "link danger",
        ) +
        "</div>",
    ) +
    "</div>"
  );
}
function authView() {
  modal(
    "Local profile",
    '<form class="stack" id="unlock"><p>' +
      t("Profiles stay in this browser. There is no password reset.") +
      "</p>" +
      field(
        "Username",
        '<input required id="username" pattern="[A-Za-z0-9_]{2,30}" autocomplete="username" placeholder="2–30 · A–Z, 0–9, _">',
      ) +
      field(
        "Password (10+ characters)",
        '<input type="password" required minlength="10" id="password" autocomplete="current-password">',
      ) +
      '<p role="alert" id="error"></p><button class="primary">' +
      t("Sign in") +
      '</button><button class="soft" value="create">' +
      t("Create profile") +
      "</button>" +
      btn("close", "", "Continue as guest", "link") +
      "</form>",
  );
}
function resetView() {
  filters = {};
  selection.clear();
  lastUndo = null;
  period = "All time";
  closeSheet();
  render();
}
function installView() {
  modal(
    "Install app",
    '<div class="stack"><p>' +
      t(
        "On iPhone, open in Safari, then Share → Add to Home Screen. On Android, open Chrome → Install app.",
      ) +
      "</p><small>" +
      t("Open online once. Scan a photo online to cache the AI model.") +
      "</small>" +
      (promptInstall
        ? btn("prompt", "download", "Install app", "primary")
        : "") +
      "</div>",
  );
}
let promptInstall;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptInstall = e;
});
async function click(a, v) {
  if (Experience.action(a, v)) return;
  const x = state.entries.find((x) => x.id === v);
  switch (a) {
    case "close":
      closeSheet();
      return;
    case "collapse":
      pref("compact", pref("compact") === "yes" ? "no" : "yes");
      applyTheme();
      $("#rail [data-a=collapse]").innerHTML =
        icon(
          pref("compact") === "yes" ? "panel-left-open" : "panel-left-close",
        ) +
        "<span>" +
        t("Sidebar") +
        "</span>";
      return;
    case "theme":
      theme =
        theme === "dark" ||
        (theme === "auto" && matchMedia("(prefers-color-scheme:dark)").matches)
          ? "light"
          : "dark";
      pref("theme", theme);
      applyTheme();
      $("[data-a=theme]").innerHTML = icon(theme === "dark" ? "sun" : "moon");
      if ($("#appearance")) $("#appearance").value = theme;
      Experience.sync();
      return;
    case "more":
      modal(
        "Tools",
        '<div class="stack">' +
          Object.keys(navs).slice(5).map(navLink).join("") +
          btn("install", "smartphone", "Install app") +
          "</div>",
      );
      return;
    case "photo":
    case "manual":
      closeSheet();
      if (page === "scan") leaveScan();
      go(a === "photo" ? "scan" : "scan/manual");
      return;
    case "showHistory":
      closeSheet();
      filters = {};
      period = "All time";
      go("history");
      return;
    case "goal":
      modal(
        "Weekly goal",
        '<form class="stack" id="target">' +
          field(
            "Weekly goal (kg)",
            '<input type="number" id="targetKg" min=".001" step=".001" max="1000000" required value="' +
              (state.goal || "") +
              '">',
          ) +
          '<button class="primary">' +
          t("Save") +
          "</button></form>",
      );
      return;
    case "detail":
      detail(x);
      return;
    case "delete":
      return remove(new Set([v]));
    case "bulk":
      return remove(selection);
    case "undo":
      if (
        lastUndo &&
        revision === lastUndo.revision &&
        (await update((d) => (d.entries = lastUndo.before)))
      ) {
        lastUndo = null;
        render();
        notify("Restored");
      }
      return;
    case "fav":
    case "confirm":
      if (
        await update((d) => {
          const r = d.entries.find((i) => i.id === v);
          if (a === "fav") r.favorite = !r.favorite;
          else r.confirmed = r.confirmed ? 0 : Date.now();
        })
      ) {
        render();
        const saved = state.entries.find((i) => i.id === v);
        detail(saved);
        if (a === "confirm" && saved.confirmed) Experience.celebrate();
      }
      return;
    case "edit":
      editId = v;
      closeSheet();
      go("scan/manual");
      return;
    case "share": {
      const text =
        "EcoRecover AI · " +
        t(x.material) +
        " · " +
        kg(x.grams) +
        " · " +
        t(x.outcome) +
        "\n" +
        t(x.next);
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        closeSheet();
        notify("Copied");
      }
      return;
    }
    case "auth":
      authView();
      return;
    case "logout":
      location.reload();
      return;
    case "install":
      installView();
      return;
    case "prompt":
      await promptInstall.prompt();
      promptInstall = null;
      closeSheet();
      return;
    case "calendar":
      showCalendar(ago(0).slice(0, 7));
      return;
    case "prevMonth":
    case "nextMonth":
      showCalendar(v);
      return;
    case "selectDate":
      from = to = v;
      period = "Custom";
      filters = {};
      selection.clear();
      closeSheet();
      render();
      return;
    case "erase":
      if (
        confirm(t("Permanently delete this workspace on this device?")) &&
        confirm(t("This cannot be undone. Continue?")) &&
        localStorage.getItem(key) === revision
      ) {
        localStorage.removeItem(key);
        location.reload();
      }
      return;
    case "backup":
      if (
        !locked &&
        confirm(t("Backup includes personal notes in plain text. Continue?"))
      )
        download(JSON.stringify(state), "json", "application/json");
      return;
    case "restore":
      $("#backup").click();
      return;
    case "cloud":
      return cloudView();
    case "reload":
      location.reload();
      return;
    case "updateApp":
      pendingWorker?.postMessage("activate");
      return;
  }
  if (page === "scan" && a !== "individual") return scanAction(a, v);
  return toolsAction(a, v, x);
}
function showCalendar(month) {
  const start = new Date(month + "-01T12:00"),
    y = start.getFullYear(),
    m = start.getMonth();
  const monthKey = (i) => day(new Date(y, m + i, 1)).slice(0, 7);
  const days = new Date(y, m + 1, 0).getDate();
  const counts = {};
  for (const x of state.entries) {
    const d = day(x.time);
    counts[d] = (counts[d] || 0) + 1;
  }
  let cells = "";
  for (let i = 0; i < start.getDay(); i++) cells += "<span></span>";
  for (let i = 1; i <= days; i++) {
    const d = day(new Date(y, m, i));
    cells +=
      '<button type="button" class="' +
      (counts[d] ? "primary" : "") +
      '" data-a="selectDate" data-v="' +
      d +
      '" ' +
      (counts[d] ? "" : "disabled") +
      ">" +
      i +
      "</button>";
  }
  modal(
    "Calendar",
    '<div class="between">' +
      btn("prevMonth", "chevron-left", "Previous", "only", monthKey(-1)) +
      "<b>" +
      start.toLocaleDateString(lang + "-IN", {
        month: "long",
        year: "numeric",
      }) +
      "</b>" +
      btn("nextMonth", "chevron-right", "Next", "only", monthKey(1)) +
      '</div><div class="cal">' +
      cells +
      "</div>",
  );
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-a]");
  if (e.target.closest('#sheet a[href^="#"]')) closeSheet();
  if (!el || busy) return;
  click(el.dataset.a, el.dataset.v).catch((err) => {
    if (err.name !== "AbortError")
      notify("Action unavailable. Please try again.");
  });
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!["unlock", "prefs", "target", "quoteForm", "placeForm"].includes(f.id))
    return;
  e.preventDefault();
  if (busy) return;
  switch (f.id) {
    case "unlock":
      busy = true;
      try {
        await unlock(
          $("#username").value,
          $("#password").value,
          e.submitter.value === "create",
        );
        resetView();
      } catch {
        if ($("#error"))
          $("#error").textContent = t(
            "Check your credentials or choose a different username.",
          );
      } finally {
        busy = false;
      }
      break;
    case "prefs":
      if (
        await update((d) => {
          d.name = $("#name").value.trim();
          d.goal = Number($("#goal").value);
          d.reminder = $("#reminder").value;
        })
      ) {
        render();
        notify("Saved");
      }
      break;
    case "target":
      if (await update((d) => (d.goal = +$("#targetKg").value))) {
        closeSheet();
        render();
        notify("Saved");
      }
      break;
    case "quoteForm":
      await saveQuote();
      break;
    case "placeForm":
      findPlaces(false);
      break;
  }
});
document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "query") {
    filters.q = e.target.value;
    selection.clear();
    renderList();
  }
  if (id === "guideQuery") guideResults();
  if (e.target.closest("#quoteForm") && id !== "quoteMaterial") quote();
});
document.addEventListener("change", async (e) => {
  const el = e.target,
    { id, value } = el;
  if (id === "lang" || id === "language") {
    lang = value;
    pref("lang", lang);
    if (page === "scan") {
      const id = editId;
      leaveScan();
      editId = id;
    }
    if (page === "centres") removeMap();
    render();
  }
  if (id === "appearance") {
    theme = value;
    pref("theme", theme);
    applyTheme();
    render();
  }
  if (el.dataset.pref) {
    pref(el.dataset.pref, el.checked ? "yes" : "no");
    applyTheme();
  }
  if (["period", "from", "to"].includes(id)) {
    if (id === "period") period = value;
    else if (isDate(value)) {
      if (id === "from" && value <= to) from = value;
      else if (id === "to" && value >= from) to = value;
    }
    selection.clear();
    render();
  }
  if (["filter", "sort", "status"].includes(id)) {
    filters[id === "filter" ? "material" : id] = value;
    selection.clear();
    renderList();
  }
  if (el.dataset.pick) {
    if (el.checked) selection.add(el.dataset.pick);
    else selection.delete(el.dataset.pick);
    $("[data-a=bulk]").disabled = !selection.size;
  }
  if (id === "quoteMaterial") fillQuote();
  if (id === "backup") {
    try {
      const file = el.files[0];
      if (file.size > 6e6) throw Error();
      const saved = sanitize(JSON.parse(await file.text()));
      if (
        confirm(t("Replace current data with this backup?")) &&
        (await update((d) => Object.assign(d, saved)))
      ) {
        resetView();
        notify("Restored");
      }
    } catch {
      notify("Invalid backup");
    }
    el.value = "";
  }
});
let pendingWorker;
window.addEventListener("hashchange", route);
route();
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker
    .register("./sw.js")
    .then((reg) => {
      function offer(w) {
        pendingWorker = w;
        $("#toast").innerHTML = btn(
          "updateApp",
          "refresh-cw",
          "Update app",
          "soft",
        );
        $("#toast").hidden = false;
      }
      if (reg.waiting) offer(reg.waiting);
      reg.onupdatefound = () => {
        const w = reg.installing;
        w.onstatechange = () => {
          if (w.state === "installed" && navigator.serviceWorker.controller)
            offer(w);
        };
      };
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (pendingWorker) location.reload();
      });
    })
    .catch(() => notify("Offline cache unavailable"));
}
