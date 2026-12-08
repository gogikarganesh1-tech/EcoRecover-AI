(()=>{
  "use strict";
  const $ = (query, parent = document) => parent.querySelector(query);
  const $$ = (query, parent = document) => [...parent.querySelectorAll(query)];
  const paths = {
    recycle:'<path d="m8 7 2.4-4a1.9 1.9 0 0 1 3.2 0l3.5 6M17 4.9l.2 4.2-4.1-.7M18.8 12.4l2.8 4.7a1.8 1.8 0 0 1-1.6 2.7h-7.1m3 2.5-3.2-2.5 3.2-2.7M8.5 19.8H3.9A1.8 1.8 0 0 1 2.3 17L6 10.7m-3.8 1.8L6 10.7l.9 4.2"/>',
    layout:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
    wrench:'<path d="M14.3 6.1a5.3 5.3 0 0 1 6.1-3.6l-3.5 3.6 1 2.5 2.4.6 3-3a5.6 5.6 0 0 1-7.1 6.8L7 21.7a2.3 2.3 0 0 1-3.3-3.3L13 9.6a6 6 0 0 1 1.3-3.5Z" transform="translate(-1 0)"/>',
    notebook:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18M3 7h4m-4 5h4m-4 5h4m5-10h5"/>',
    sprout:'<path d="M12 21v-8M12 15C6 16 3 12 3 8c5 0 9 1 9 7ZM12 12c0-6 3-9 10-9-1 6-4 9-10 9Z"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    scale:'<path d="M7 7h10l3.2 12.8a1 1 0 0 1-1 1.2H4.8a1 1 0 0 1-1-1.2L7 7Z"/><circle cx="12" cy="5" r="3"/><path d="M9.5 13h5"/>',
    pie:'<path d="M21 12a9 9 0 1 1-9-9v9h9Z"/><path d="M15 2.8a8.5 8.5 0 0 1 6.2 6.3H15Z"/>',
    flask:'<path d="M9 3h6m-5 0v6.5L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9.5V3M7.5 14h9"/>',
    pencil:'<path d="m14.5 5.5 4 4M3.5 20.5l4.9-1.1L20.6 7.2a2.8 2.8 0 0 0-4-4L4.4 15.5Z"/>',
    image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.2" cy="8" r="1.3"/><path d="m3 17 5-5 3.5 3 4-5 5.5 6.5"/>',
    upload:'<path d="M12 15V3m-4 4 4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    scan:'<path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3M3 12h18"/>',
    'list-check':'<path d="m3 6 1.5 1.5L7 4.7M10 6h11M3 12l1.5 1.5L7 10.7m3 1.3h11M3 18l1.5 1.5L7 16.7m3 1.3h11"/>',
    book:'<path d="M12 5.5C8 3.4 5 3.5 2 4v15.5c3.3-.5 6.3-.5 10 1.5 3.7-2 6.7-2 10-1.5V4c-3-.5-6-.6-10 1.5Zm0 0V21"/>',
    history:'<path d="M3 11a9 9 0 1 1 1.6 6M3 4v7h7m2-4v5l3 2"/>',
    'folder-code':'<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6 5-3 3 3 3m6-6 3 3-3 3"/>',
    download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    save:'<path d="M4 3h13l4 4v14H3V3h1ZM7 3v6h9V3M7 21v-8h10v8"/>',
    chevron:'<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
    trash:'<path d="M3 6h18M6 6l1 15h10l1-15m-9 0V3h6v3m-5 4v7m4-7v7"/>'
  };
  const icon = name => `<svg aria-hidden="true" focusable="false" class="icon" viewBox="0 0 24 24">${paths[name] || ""}</svg>`;
  $$("[data-icon]").forEach(node => { node.innerHTML = icon(node.dataset.icon); });
  const esc = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const key = "ecorecover-workspace-v1";
  const blank = () => ({entries: []});
  function readState() {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    const state = blank();
    for (const field of Object.keys(state)) if (Array.isArray(value[field])) state[field] = value[field];
    return state;
  }
  let state;
  const warning = $("#storage-warning");
  try { state = readState(); }
  catch { state = blank(); warning.hidden = false; warning.textContent = "Saved work could not be loaded. This session starts with an empty workspace."; }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); warning.hidden = true; }
    catch { warning.hidden = false; warning.textContent = "Browser storage is unavailable or full. Your changes are available only in this tab until you close it."; }
  }
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);
    $("#toast").textContent = message;
    $("#toast").hidden = false;
    toastTimer = setTimeout(() => { $("#toast").hidden = true; }, 2800);
  }

  function startAnalysis() {
    $("#analyzer").scrollIntoView({block:"start"});
    const target = mode === "image" && !file ? $("#photo") : $("#material");
    target.focus({preventScroll:true});
  }
  $("#new-analysis").addEventListener("click",startAnalysis);

  let mode = "manual";
  let file = null;
  let objectUrl = "";
  let imageTicket = 0;
  const photoError = $("#photo-error");
  function clearPhoto() {
    imageTicket++;
    file = null;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = "";
    $("#photo").value = "";
    $("#preview-img").removeAttribute("src");
    $("#photo-preview").hidden = true;
    $("#drop-zone").hidden = false;
    photoError.hidden = true;
  }
  function photoProblem(message) { photoError.textContent = message; photoError.hidden = false; }
  async function selectPhoto(candidate) {
    clearPhoto();
    if (!candidate) return;
    if (!["image/jpeg","image/png","image/webp"].includes(candidate.type)) return photoProblem("Choose a JPG, PNG, or WebP image.");
    if (candidate.size > 5 * 1024 * 1024) return photoProblem("Choose an image of 5 MB or less.");
    const ticket = imageTicket;
    const url = URL.createObjectURL(candidate);
    const probe = new Image();
    probe.src = url;
    try { await probe.decode(); }
    catch { URL.revokeObjectURL(url); if (ticket === imageTicket) photoProblem("This image could not be opened. Try another file."); return; }
    if (ticket !== imageTicket) { URL.revokeObjectURL(url); return; }
    file = candidate;
    objectUrl = url;
    $("#preview-img").src = url;
    $("#photo-name").textContent = file.name;
    $("#photo-preview").hidden = false;
    $("#drop-zone").hidden = true;
  }
  $("#photo").addEventListener("change", event => selectPhoto(event.target.files[0]));
  $("#remove-photo").addEventListener("click", () => {clearPhoto(); $("#photo").focus();});
  const drop = $("#drop-zone");
  for (const type of ["dragover","dragleave","drop"]) {
    drop.addEventListener(type,event => {
      event.preventDefault();
      drop.classList.toggle("drag",type === "dragover");
      if (type === "drop") selectPhoto(event.dataTransfer.files[0]);
    });
  }
  for (const tab of $$("[data-mode]")) {
    tab.addEventListener("click", () => {
      mode = tab.dataset.mode;
      for (const button of $$("[data-mode]")) {
        const active = button.dataset.mode === mode;
        button.classList.toggle("selected",active);
        button.setAttribute("aria-pressed",String(active));
      }
      $("#photo-section").hidden = mode === "manual";
      $("#result").hidden = true;
    });
  }
  const kg = grams => (grams / 1000).toLocaleString(undefined,{maximumFractionDigits:3});
  const date = timestamp => new Date(timestamp).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
  const badge = outcome => `<span class="badge ${esc(outcome.toLowerCase())}">${esc(outcome)}</span>`;
  const result = $("#result");
  function displayResult(entry) {
    const conditionLabel = EcoRules.conditions[entry.condition];
    result.innerHTML = `<div class="result-header"><h3>Analysis result</h3>${badge(entry.outcome)}</div>
      <p><strong>${esc(entry.material)} · ${kg(entry.grams)} kg</strong><br>${esc(conditionLabel)} · ${entry.method === "image" ? "Image entry" : "Manual entry"}</p>
      <p><strong>Rule applied.</strong> ${esc(entry.reason)}</p>
      <p><strong>Next step.</strong> ${esc(entry.next)}</p>
      <small>Estimated recoverable weight · ${entry.recoverable ? kg(entry.grams) : "0"} kg</small>`;
    result.hidden = false;
    result.focus({preventScroll:true});
    result.scrollIntoView({block:"nearest"});
  }
  function analyzeWaste(event) {
    event.preventDefault();
    if (mode === "image" && !file) {
      photoProblem("Choose an image before analyzing this entry.");
      $("#photo").focus();
      return;
    }
    const material = $("#material").value;
    const condition = $("#condition").value;
    const grams = Math.round($("#weight").valueAsNumber * 1000);
    if (!Number.isSafeInteger(grams) || grams <= 0) return;
    const entry = {id: crypto.randomUUID(), time: Date.now(), material, condition, grams, method: mode, ...EcoRules.classify(material,condition)};
    state.entries.unshift(entry);
    save();
    renderDashboard();
    $("#waste-form").reset();
    clearPhoto();
    displayResult(entry);
    notify("Analysis added to your dashboard");
  }
  $("#waste-form").addEventListener("submit",analyzeWaste);
  function renderDashboard() {
    const {totalGrams, recoveredGrams, rate} = EcoRules.summarize(state.entries);
    $("#total-weight").textContent = kg(totalGrams);
    $("#recovery-weight").textContent = kg(recoveredGrams);
    $("#recovery-rate").textContent = rate.toLocaleString(undefined,{maximumFractionDigits:1});
    $("#entry-count").textContent = `Across ${state.entries.length} ${state.entries.length === 1 ? "entry" : "entries"}`;
    const history = $("#history-content");
    if (!state.entries.length) {
      history.innerHTML = '<p class="empty">Your analyzed items will appear here after your first test.</p>';
      return;
    }
    history.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Material</th><th>Weight</th><th>Result</th><th>Entry method</th><th>Date</th><th><span class="sr-label">Details</span></th></tr></thead><tbody>${state.entries.map(item =>
      `<tr><td>${esc(item.material)}</td><td>${kg(item.grams)} kg</td><td>${badge(item.outcome)}</td><td>${item.method === "image" ? "Image upload" : "Manual entry"}</td><td>${esc(date(item.time))}</td><td><button class="text-btn history-detail" data-result="${esc(item.id)}" aria-label="View result for ${esc(item.material)}">View result</button></td></tr>`).join("")}</tbody></table></div>`;
  }
  $("#history-content").addEventListener("click",event => {
    const button = event.target.closest("[data-result]");
    if (button) displayResult(state.entries.find(item => item.id === button.dataset.result));
  });

  renderDashboard();
  window.addEventListener("storage",event => {
    if (event.key !== key && event.key !== null) return;
    try { state = readState(); } catch { return; }
    renderDashboard();
  });
})();
