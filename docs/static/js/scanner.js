"use strict";
let cameraStream,
  cameraSide = "environment",
  scanId = 0,
  photo = null,
  worker,
  turn = 0,
  cropped = false,
  batch = [],
  prediction = "",
  hash = "",
  inferenceTimer,
  queued = false;
function scanView() {
  const x = state.entries.find((x) => x.id === editId);
  const manual = location.hash.includes("/manual") || x;
  return (
    '<div class="grid scanGrid">' +
    (manual
      ? ""
      : '<section class="panel scanner"><div id="viewport"><video id="live" playsinline muted autoplay hidden></video><canvas id="preview" hidden></canvas><div id="aim">' +
        icon("scan-line", 62) +
        "<h2>" +
        t("One item at a time") +
        "</h2><small>" +
        t("Use good light and a plain background.") +
        '</small></div><div id="corners"></div></div><div class="row wrap" id="cameraBar">' +
        btn("camera", "camera", "Camera", "primary") +
        btn("gallery", "image-up", "Gallery") +
        btn("manual", "pencil", "Manual entry", "link") +
        '</div><input type="file" id="photo" multiple accept="image/png,image/jpeg,image/webp,image/heic,image/heif" hidden><input type="file" id="fallback" accept="image/*" capture="environment" hidden><div id="prediction" role="status"></div><small>' +
        t(
          "Photos stay here. First scan downloads a 24 MB model. Up to 10 images, 10 MB each.",
        ) +
        "</small></section>") +
    panel(
      x ? "Edit" : "Item details",
      '<form class="stack" id="entry">' +
        field(
          "Material",
          choose(
            "material",
            materials,
            x?.material,
            "Choose material",
            "required",
          ),
        ) +
        '<div class="pair">' +
        field(
          "Weight",
          '<input id="weight" type="number" required min=".001" max="100000" step=".001" inputmode="decimal" placeholder="0.00" value="' +
            (x ? x.grams / 1000 : "") +
            '">',
        ) +
        field("Unit", choose("unit", ["kg", "g"], "kg")) +
        "</div>" +
        field(
          "Condition",
          '<select id="condition" required><option value="">' +
            t("Choose condition") +
            "</option>" +
            Object.entries(conditions)
              .map(
                ([k, v]) =>
                  '<option value="' +
                  k +
                  '" ' +
                  (x?.condition === k ? "selected" : "") +
                  ">" +
                  t(v) +
                  "</option>",
              )
              .join("") +
            "</select>",
        ) +
        field(
          "Notes",
          '<textarea id="note" maxlength="240" rows="2">' +
            esc(x?.note) +
            "</textarea>",
        ) +
        '<div id="advice" role="status"></div><button class="primary" type="submit">' +
        icon("check") +
        t("Review entry") +
        "</button>" +
        (manual && !x ? btn("photo", "scan-line", "Scan item", "link") : "") +
        (window.SpeechRecognition || window.webkitSpeechRecognition
          ? btn("voice", "mic", "Dictate notes", "link")
          : "") +
        "</form>",
    ) +
    "</div>"
  );
}
function initScan() {
  if ($("#photo")) {
    for (const id of ["#photo", "#fallback"])
      $(id).onchange = (e) => {
        const files = Array.from(e.target.files);
        e.target.value = "";
        if (files.length > 10) return notify("Choose up to 10 photos.");
        if (files.length) {
          batch = files;
          nextPhoto();
        }
      };
  }
  $("#entry").oninput = () => {
    const m = $("#material").value,
      c = $("#condition").value;
    $("#advice").textContent = m && c ? t(classify(m, c).next) : "";
  };
  let oldUnit = "kg";
  $("#unit").onchange = () => {
    const grams = $("#unit").value === "g";
    const n = $("#weight");
    if (n.value && oldUnit !== $("#unit").value) {
      n.value = String(
        Number((n.valueAsNumber * (grams ? 1000 : 0.001)).toPrecision(12)),
      );
    }
    oldUnit = $("#unit").value;
    n.min = n.step = grams ? "1" : ".001";
    n.max = grams ? "100000000" : "100000";
  };
  $("#entry").onsubmit = (e) => {
    e.preventDefault();
    if (cameraStream) {
      statusText("Capture");
      return;
    }
    const old = state.entries.find((x) => x.id === editId),
      material = $("#material").value,
      condition = $("#condition").value;
    const grams = Math.round(
      $("#weight").valueAsNumber * ($("#unit").value === "kg" ? 1000 : 1),
    );
    if (!Number.isSafeInteger(grams) || grams < 1 || grams > 1e8)
      return notify("Invalid weight");
    const same = old && old.material === material;
    const record = cleanEntry({
      ...old,
      ...(same
        ? {}
        : state.rates[material] || {
            rate: null,
            water: null,
            energy: null,
            source: "",
            quoteDay: "",
          }),
      id: old?.id || crypto.randomUUID(),
      material,
      condition,
      grams,
      note: $("#note").value.trim(),
      time: old?.time || Date.now(),
      method: old?.method || (photo ? "image" : "manual"),
      ai: old?.ai || prediction,
      hash: old?.hash || hash,
      confirmed:
        same && old.condition === condition && old.grams === grams
          ? old.confirmed
          : 0,
    });
    const dup = state.entries.some(
      (x) =>
        x.id !== record.id &&
        ((record.hash && x.hash === record.hash) ||
          (x.material === material &&
            x.grams === grams &&
            x.condition === condition &&
            Math.abs(record.time - x.time) < 300000)),
    );
    modal(
      "Review entry",
      (dup
        ? '<p class="warn">' +
          t("Possible duplicate. Save only if this is a different item.") +
          "</p>"
        : "") +
        resultHTML(record) +
        '<div class="row wrap">' +
        btn("saveEntry", "check", "Save entry", "primary") +
        btn("close", "pencil", "Edit") +
        "</div>",
    );
    $("[data-a=saveEntry]").onclick = async (e) => {
      e.currentTarget.disabled = true;
      if (
        !(await update((d) => {
          if (old)
            d.entries[d.entries.findIndex((x) => x.id === record.id)] = record;
          else d.entries.unshift(record);
        }))
      ) {
        closeSheet();
        return;
      }
      editId = null;
      Experience.pulse();
      if (batch.length) {
        closeSheet();
        $("#entry").reset();
        $("#unit").onchange();
        $("#advice").textContent = "";
        nextPhoto();
        notify("Saved");
        return;
      }
      leaveScan();
      modal(
        "Saved",
        resultHTML(record) +
          '<div class="stack">' +
          btn("photo", "scan-line", "Scan another", "primary") +
          btn("showHistory", "history", "History") +
          "</div>",
      );
      $("#entry").reset();
      $("#advice").textContent = "";
      sheet.addEventListener(
        "close",
        () => {
          if (page === "scan" && location.hash.startsWith("#scan")) render();
        },
        { once: true },
      );
    };
  };
}
let speech;
function dictate() {
  if (
    !confirm(t("Your browser may send speech to its voice service. Continue?"))
  )
    return;
  speech = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  speech.lang = lang + "-IN";
  speech.onresult = (e) => {
    if ($("#note")) $("#note").value = e.results[0][0].transcript.slice(0, 240);
  };
  speech.onerror = () => notify("Voice unavailable");
  speech.start();
}
function stopCamera() {
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = null;
  if ($("#live")) {
    $("#live").srcObject = null;
    $("#live").hidden = true;
  }
}
function leaveScan() {
  scanId++;
  stopCamera();
  speech?.abort();
  clearTimeout(inferenceTimer);
  photo = null;
  batch = [];
  prediction = hash = "";
  editId = null;
  worker?.terminate();
  worker = null;
}
window.addEventListener("pagehide", leaveScan);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && cameraStream) {
    ++scanId;
    stopCamera();
    if (page === "scan") {
      $("#aim").hidden = false;
      $("#cameraBar").innerHTML =
        btn("camera", "camera", "Camera", "primary") +
        btn("gallery", "image-up", "Gallery") +
        (batch.length ? btn("skip", "arrow-right", "Next", "link") : "");
    }
  }
});
function statusText(s) {
  $("#viewport")?.classList.toggle(
    "scanning",
    s === "Checking image…" || s.startsWith(t("Loading model")),
  );
  if ($("#prediction")) $("#prediction").textContent = t(s);
}
async function startCamera() {
  const ticket = ++scanId;
  $("#cameraBar").innerHTML = btn("cancelCamera", "x", "Close", "only");
  stopCamera();
  photo = null;
  hash = prediction = "";
  statusText("");
  $("#preview").hidden = true;
  $("#aim").hidden = false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: cameraSide }, width: { ideal: 1280 } },
      audio: false,
    });
    if (ticket !== scanId || document.hidden) {
      stream.getTracks().forEach((x) => x.stop());
      if (ticket === scanId) throw Error();
      return;
    }
    cameraStream = stream;
    $("#live").srcObject = stream;
    $("#live").hidden = false;
    $("#aim").hidden = true;
    const caps = stream.getVideoTracks()[0].getCapabilities?.() || {};
    $("#cameraBar").innerHTML =
      btn("flip", "switch-camera", "Switch", "only") +
      btn("capture", "camera", "Capture", "primary") +
      (caps.torch ? btn("torch", "flashlight", "Flash", "only") : "") +
      btn("cancelCamera", "x", "Close", "only");
    statusText("");
  } catch {
    if (ticket !== scanId) return;
    stopCamera();
    statusText("Camera unavailable. Check permissions or choose a file.");
    $("#cameraBar").innerHTML =
      btn("fallback", "camera", "Take photo") +
      btn("gallery", "image-up", "Gallery") +
      btn("manual", "pencil", "Manual entry", "link");
  }
}
async function nextPhoto() {
  const file = batch.shift(),
    ticket = ++scanId;
  if (!file) return;
  $("#cameraBar").innerHTML = "";
  stopCamera();
  photo = null;
  hash = prediction = "";
  statusText("");
  $("#preview").hidden = true;
  $("#aim").hidden = false;
  try {
    if (
      !file ||
      file.size > 10485760 ||
      !/^image\/(jpeg|png|webp|hei[cf])$/.test(file.type)
    )
      throw Error();
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const sig = String.fromCharCode(...header);
    if (
      !(
        (header[0] === 255 && header[1] === 216 && header[2] === 255) ||
        sig.startsWith("\x89PNG\r\n\x1a\n") ||
        (sig.startsWith("RIFF") && sig.slice(8, 12) === "WEBP") ||
        (sig.slice(4, 8) === "ftyp" && /hei[cfx]|mif1/.test(sig))
      )
    )
      throw Error();
    const img = await createImageBitmap(file);
    try {
      if (ticket === scanId) acceptImage(img, img.width, img.height);
    } finally {
      img.close();
    }
  } catch {
    if (ticket !== scanId) return;
    statusText("Cannot open photo. Use JPG, PNG or WebP under 10 MB.");
    $("#cameraBar").innerHTML =
      btn("gallery", "image-up", "Gallery") +
      btn("camera", "camera", "Camera") +
      (batch.length ? btn("skip", "arrow-right", "Next") : "");
  }
}
function acceptImage(img, w, h) {
  if (!w || !h || w * h > 50000000) throw Error();
  const scale = Math.min(1, 1200 / Math.max(w, h));
  photo = document.createElement("canvas");
  photo.width = Math.max(1, Math.round(w * scale));
  photo.height = Math.max(1, Math.round(h * scale));
  photo.getContext("2d").drawImage(img, 0, 0, photo.width, photo.height);
  stopCamera();
  turn = 0;
  cropped = false;
  $("#aim").hidden = true;
  $("#cameraBar").innerHTML =
    (window.BarcodeDetector
      ? btn("barcode", "scan-barcode", "Barcode", "only")
      : "") +
    btn("rotate", "rotate-cw", "Rotate", "only") +
    btn("crop", "crop", "Center crop", "only") +
    btn("camera", "camera", "Retake", "only") +
    btn("gallery", "image-up", "Gallery", "only") +
    (batch.length
      ? btn("skip", "arrow-right", "Next", "link") + " +" + batch.length
      : "");
  analyzePhoto();
}
async function analyzePhoto() {
  const id = ++scanId;
  hash = prediction = "";
  const out = $("#preview"),
    w = photo.width,
    h = photo.height,
    size = Math.round(Math.min(w, h) * 0.75);
  out.hidden = false;
  out.width = cropped ? size : turn % 2 ? h : w;
  out.height = cropped ? size : turn % 2 ? w : h;
  const ctx = out.getContext("2d");
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((turn * Math.PI) / 2);
  ctx.drawImage(photo, -w / 2, -h / 2);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 224;
  const c = canvas.getContext("2d");
  c.drawImage(out, 0, 0, 224, 224);
  const pix = c.getImageData(0, 0, 224, 224).data,
    rgb = new Uint8Array(224 * 224 * 3);
  let light = 0,
    edge = 0;
  for (let i = 0, j = 0; i < pix.length; i += 4) {
    rgb[j++] = pix[i];
    rgb[j++] = pix[i + 1];
    rgb[j++] = pix[i + 2];
    light += pix[i + 1];
    if (i > 896)
      edge += Math.abs(
        4 * pix[i - 3] -
          pix[i - 7] -
          pix[i + 1] -
          pix[i - 899] -
          (pix[i + 893] || 0),
      );
  }
  crypto.subtle?.digest("SHA-256", rgb).then((buf) => {
    if (id === scanId)
      hash = [...new Uint8Array(buf)]
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("");
  });
  if (light / 50176 < 42 || edge / 50176 < 3 || Math.min(w, h) < 50) {
    statusText("Too dark or blurry. Retake or select manually.");
    return;
  }
  statusText("Checking image…");
  clearTimeout(inferenceTimer);
  function fail() {
    if (id === scanId) {
      worker?.terminate();
      worker = null;
      statusText("AI unavailable. Select a material manually.");
    }
  }
  inferenceTimer = setTimeout(fail, 90000);
  try {
    worker ||= new Worker("./static/js/worker.js");
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (id !== scanId) return;
      if (data.progress) {
        statusText(t("Loading model") + " · " + data.progress + "%");
        return;
      }
      if (data.id !== id) return;
      clearTimeout(inferenceTimer);
      if (data.error) return fail();
      statusText("");
      const { object, probability, ranks } = data;
      const names = {
        paper: "Paper",
        cardboard: "Cardboard",
        metal: "Metal",
        glass: "Glass",
        plastic: "Plastic",
        trash: "Mixed waste",
      };
      const organic =
        /banana|broccoli|orange,|lemon|pineapple|strawberry|granny smith/i.test(
          object,
        ) && probability > 0.65;
      const unrelated =
        probability > 0.45 &&
        /dog|cat,|retriever|terrier|poodle|puppy|laptop|monitor|notebook computer|cellular telephone|car,|screen|web site|person|television|mouse,|revolver|keyboard|book jacket|suit,|jersey|sweatshirt/i.test(
          object,
        );
      const safe =
        !unrelated &&
        (organic || (ranks[0].p >= 0.7 && ranks[0].name !== "trash"));
      const best = organic ? "Organic" : names[ranks[0].name];
      prediction = safe
        ? best +
          " " +
          Math.round((organic ? probability : ranks[0].p) * 100) +
          "%"
        : "";
      $("#prediction").innerHTML =
        "<b>" +
        t(
          safe
            ? "Check this suggestion"
            : "No reliable match. Select manually.",
        ) +
        "</b>" +
        (organic
          ? "<small>" +
            esc(object.split(",")[0]) +
            " · " +
            fmt(probability * 100, 1) +
            "%</small>"
          : "") +
        (!organic && !unrelated
          ? ranks
              .slice(0, 3)
              .map(
                (x) =>
                  '<div class="between score" style="--score:' +
                  Math.min(100, Math.max(0, x.p * 100)) +
                  '%"><span>' +
                  t(names[x.name]) +
                  "</span><b>" +
                  fmt(x.p * 100, 1) +
                  "%</b></div>",
              )
              .join("")
          : "") +
        (safe ? btn("use", "check", best, "primary", best) : "") +
        "<small>" +
        t("Scores compare six categories only. Verify before saving.") +
        "</small>";
    };
    worker.postMessage({ pixels: rgb, id }, [rgb.buffer]);
  } catch {
    fail();
  }
}
async function scanAction(a, v) {
  switch (a) {
    case "gallery":
      $("#photo").click();
      break;
    case "fallback":
      $("#fallback").click();
      break;
    case "camera":
      await startCamera();
      break;
    case "flip":
      cameraSide = cameraSide === "user" ? "environment" : "user";
      await startCamera();
      break;
    case "cancelCamera":
      leaveScan();
      render();
      break;
    case "torch": {
      const track = cameraStream.getVideoTracks()[0];
      await track.applyConstraints({
        advanced: [{ torch: !track.getSettings().torch }],
      });
      break;
    }
    case "capture":
      if ($("#live").videoWidth)
        acceptImage($("#live"), $("#live").videoWidth, $("#live").videoHeight);
      break;
    case "crop":
      cropped = !cropped;
      analyzePhoto();
      break;
    case "rotate":
      turn = (turn + 1) % 4;
      analyzePhoto();
      break;
    case "skip":
      nextPhoto();
      break;
    case "barcode": {
      const [hit] = await new BarcodeDetector().detect($("#preview"));
      if (hit && /^\d{8,14}$/.test(hit.rawValue))
        $("#note").value = ($("#note").value + " " + hit.rawValue)
          .trim()
          .slice(0, 240);
      else notify("No match");
      break;
    }
    case "voice":
      dictate();
      break;
    case "use":
      $("#material").value = v;
      $("#entry").oninput();
      $("#weight").focus();
      break;
  }
}
