"use strict";
Object.assign(art, {
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  minus: '<path d="M5 12h14"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
});
const Experience = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)"),
    dark = matchMedia("(prefers-color-scheme: dark)");
  const still = () => reduce.matches || pref("motion") === "yes";
  const tiers = ["Auto", "Low", "Medium", "High", "Ultra", "2D"];
  function level() {
    const i = tiers.indexOf(pref("graphics"));
    if (i > 0) return i === 5 ? -1 : i - 1;
    if (navigator.connection?.saveData) return -1;
    if (
      (navigator.deviceMemory || 8) < 4 ||
      (navigator.hardwareConcurrency || 8) < 4
    )
      return 0;
    return matchMedia("(max-width:900px), (pointer:coarse)").matches ? 1 : 2;
  }
  function phase() {
    const p = pref("lighting"),
      hour = new Date().getHours();
    if (p === "Local time")
      return hour < 6 || hour >= 19
        ? "night"
        : hour === 6 || hour >= 17
          ? "dusk"
          : "day";
    if (p === "Day" || p === "Night" || p === "Dusk") return p.toLowerCase();
    return theme === "dark" || (theme === "auto" && dark.matches)
      ? "night"
      : "day";
  }
  const thresholds = [0, 1, 3, 7, 14, 30],
    stages = ["Seed", "Sprout", "Sapling", "Young tree", "Grove", "Forest"];
  function progress() {
    const { recovered } = stats(state.entries);
    const days = new Set(recovered.map((x) => day(x.confirmed))).size;
    const stage = thresholds.filter((n) => n <= days).length - 1;
    return {
      stage,
      days,
      next: thresholds[stage + 1],
      mass: sum(recovered, (x) => x.grams),
    };
  }
  const pictures = {
    Plastic: "bottle",
    PET: "bottle",
    Paper: "paper",
    Cardboard: "box",
    "Paper & cardboard": "box",
    Glass: "jar",
    Metal: "can",
    Aluminium: "can",
    "Aluminium cans": "can",
    "Steel cans": "can",
    Organic: "apple",
    "Food waste": "apple",
    Textile: "fabric",
    Rubber: "tyre",
    Wood: "wood",
    "Electronic waste": "device",
    Batteries: "battery",
    "Broken glass": "glass",
  };
  const materialList = [
    "PET",
    "Glass",
    "Aluminium cans",
    "Paper",
    "Cardboard",
    "Food waste",
    "Textile",
    "Rubber",
    "Wood",
    "Electronic waste",
    "Batteries",
    "Broken glass",
  ];
  let index = 0;
  function poster(kind, stage) {
    return (
      "./static/assets/models/" +
      (kind === "garden"
        ? "garden" + stage
        : kind === "island" && phase() === "night"
          ? "night"
          : kind) +
      ".webp"
    );
  }
  function world(kind, label, stage = 0, expand = true) {
    return (
      '<div class="modelFrame"><div class="world" data-world="' +
      kind +
      '" data-stage="' +
      stage +
      '" role="img" aria-label="' +
      esc(t(label)) +
      '"><img src="' +
      poster(kind, stage) +
      '" alt="" draggable="false"></div>' +
      (expand ? btn("enlarge", "expand", "Expand view", "only enlarge") : "") +
      "</div>"
    );
  }
  let lib,
    handle,
    ticket = 0,
    timeout,
    cleanup,
    failed = false,
    capability,
    enabled = false;
  // Probe once. Software renderers can stall input while drawing an idle landscape.
  // Users can still load real geometry explicitly on those devices.
  function graphicsMode() {
    if (capability) return capability;
    const probe = document.createElement("canvas");
    let gl;
    try {
      gl = probe.getContext("webgl2", {
        failIfMajorPerformanceCaveat: true,
        powerPreference: "low-power",
      });
      if (gl) return (capability = "live");
      gl = probe.getContext("webgl2");
      return (capability = gl ? "deferred" : "none");
    } catch {
      return (capability = "none");
    } finally {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }
  function sync() {
    const id = ++ticket;
    clearTimeout(timeout);
    clearTimeout(cleanup);
    const root = document.documentElement,
      lighting = phase(),
      quality = level();
    root.dataset.sky = lighting;
    root.classList.remove("deferred3d");
    document.querySelectorAll(".start3d").forEach((b) => b.remove());
    handle?.dispose();
    handle = null;
    const el = (sheet.open ? sheet : $("#app")).querySelector("[data-world]");
    document.querySelectorAll('[data-world="island"] img').forEach((img) => {
      const url = poster("island");
      if (img.getAttribute("src") !== url) img.src = url;
    });
    const auto = !pref("graphics") || pref("graphics") === "Auto";
    const mode =
      el && quality >= 0 && !failed && auto && !enabled
        ? graphicsMode()
        : "live";
    root.classList.toggle("flat", quality < 0 || failed || mode === "none");
    if (mode === "deferred" && el) {
      root.classList.add("deferred3d");
      el.removeAttribute("tabindex");
      if (!el.closest(".sample"))
        el.parentElement.insertAdjacentHTML(
          "beforeend",
          btn("load3d", "layers", "3D", "start3d soft"),
        );
      return;
    }
    if (!el || quality < 0 || failed || mode === "none") {
      if (el) el.removeAttribute("tabindex");
      cleanup = setTimeout(() => lib?.release(), page === "scan" ? 750 : 22000);
      return;
    }
    timeout = setTimeout(
      async () => {
        try {
          lib = await import("./world.js?v=4");
          if (id !== ticket || !el.isConnected) return;
          handle = lib.mount(el, {
            kind: el.dataset.world,
            stage: Number(el.dataset.stage),
            night: lighting === "night",
            phase: lighting,
            level: quality,
            still: still(),
            auto,
          });
          el.tabIndex = 0;
        } catch (error) {
          if (id !== ticket) return;
          el.querySelector("canvas")?.remove();
          el.classList.remove("ready");
          root.classList.add("flat");
          failed = true;
          lib?.release();
        }
      },
      el.closest(".hero") ? 360 : 90,
    );
  }
  const soundButton = () =>
    btn(
      "sound",
      audio ? "sound" : "mute",
      audio ? "Mute nature sounds" : "Play nature sounds",
      "only sound",
    );
  function hero() {
    return (
      '<section class="hero landscape"><div class="copy"><span class="deviceBadge">' +
      icon("scan-line", 16) +
      t("On-device AI") +
      "</span><h2>" +
      t("Give waste a") +
      "<br><em>" +
      t("second life.") +
      "</em></h2><p>" +
      t("Scan smarter. Recover more. Protect tomorrow.") +
      "</p></div>" +
      '<div class="heroArt">' +
      world("island", "Floating eco island") +
      "</div>" +
      '<div class="buttons"><div class="row">' +
      btn("photo", "scan-line", "Scan item", "primary") +
      btn("manual", "plus", "Manual entry", "frost") +
      '</div><a href="#explore" class="journeyLink">' +
      icon("globe", 17) +
      t("Explore the journey") +
      icon("arrow-right", 16) +
      "</a></div>" +
      soundButton() +
      "</section>"
    );
  }
  function gardenLink() {
    const { stage, days, next } = progress();
    return (
      '<a class="panel gardenLink" href="#garden"><img width="94" height="76" loading="lazy" alt="" src="' +
      poster("garden", stage) +
      '"><div><b>' +
      t("Eco garden") +
      " · " +
      t(stages[stage]) +
      "</b><small>" +
      t("Confirmed days") +
      " · " +
      days +
      (next ? " / " + next : "") +
      "</small></div>" +
      icon("arrow-right") +
      "</a>"
    );
  }
  function gardenView() {
    const { stage, days, next, mass } = progress();
    return (
      '<section class="landscape orchard"><div class="gardenText"><span class="deviceBadge">' +
      icon("sprout", 17) +
      t("Eco garden") +
      "</span><h2>" +
      t(stages[stage]) +
      "</h2><b>" +
      kg(mass) +
      " · " +
      t("Confirmed") +
      "</b><p>" +
      t(
        "Confirm a recovery in History to grow your virtual garden. Each day counts once.",
      ) +
      '</p><a class="primary" href="#history">' +
      t("History") +
      icon("arrow-right", 17) +
      "</a></div>" +
      world("garden", stages[stage], stage) +
      "</section>" +
      '<div class="between section"><h2>' +
      t("Confirmed days") +
      " · " +
      days +
      "</h2>" +
      btn("shareGarden", "share-2", "Share", "soft") +
      "</div>" +
      '<div class="stages">' +
      stages
        .map(
          (s, i) =>
            '<div class="panel milestone ' +
            (stage === i ? "growing" : "") +
            '">' +
            icon(stage >= i ? "circle-check" : "clock-3") +
            "<b>" +
            t(s) +
            "</b><small>" +
            thresholds[i] +
            " " +
            t("days") +
            "</small></div>",
        )
        .join("") +
      "</div>" +
      (next
        ? '<progress class="grow" max="' +
          next +
          '" value="' +
          days +
          '" aria-label="' +
          t("Confirmed days") +
          '"></progress>'
        : "") +
      '<p class="hint">' +
      t(
        "This garden is a visual record of your actions. No physical trees are planted.",
      ) +
      "</p>"
    );
  }
  const steps = [
    [
      "litter",
      "Spot the waste",
      "A bottle left in the open can reach a stream. Follow one empty PET bottle through a possible recycling journey.",
    ],
    [
      "bottle",
      "Identify the material",
      "Scan the bottle, then check its material mark. A photo alone cannot confirm the type of plastic.",
    ],
    [
      "sorting",
      "Sort it locally",
      "Empty the bottle and check which plastics your collector accepts. Bin colours vary by location.",
    ],
    [
      "process",
      "Make a new material",
      "A recycler can sort, wash and shred PET into flakes for new products.",
    ],
    [
      "island",
      "Close the loop",
      "Recovered material can replace some new plastic. Record the weight and confirm recovery after handoff.",
    ],
    [
      "garden",
      "Grow your garden",
      "Your confirmed recovery days grow a virtual garden. Start with one item today.",
    ],
  ];
  let step = 0,
    frame = 0;
  function storyboard() {
    const [kind, title] = steps[step];
    return (
      '<div class="chapterLabel">' +
      t("Example") +
      " · 0" +
      (step + 1) +
      " / 06</div>" +
      world(kind, title, 5) +
      '<div class="row navigator">' +
      btn("backStep", "chevron-left", "Previous", "only") +
      '<progress aria-label="' +
      t("Explore the journey") +
      '" max="6" value="' +
      (step + 1) +
      '"></progress>' +
      btn("nextStep", "chevron-right", "Next", "only") +
      "</div>"
    );
  }
  function exploreView() {
    step = 0;
    return (
      '<div class="story"><section class="landscape stage">' +
      storyboard() +
      '</section><div class="chapters">' +
      steps
        .map(
          ([, title, copy], i) =>
            '<article data-chapter="' +
            i +
            '" class="' +
            (i ? "" : "active") +
            '"><section class="panel"><small>0' +
            (i + 1) +
            " / 06</small><h2>" +
            t(title) +
            "</h2><p>" +
            t(copy) +
            "</p>" +
            (i === 0
              ? '<a class="link" href="#garden">' +
                t("Skip to garden") +
                icon("arrow-right") +
                "</a>"
              : i === 5
                ? btn("photo", "scan-line", "Scan item", "primary")
                : "") +
            "</section></article>",
        )
        .join("") +
      "</div></div>"
    );
  }
  function updateStep() {
    frame = 0;
    if (page !== "explore" || sheet.open) return;
    const mobile = getComputedStyle($(".story")).display === "block";
    const target = innerHeight * (mobile ? 0.61 : 0.49),
      cards = $$("[data-chapter]");
    let active = 0;
    cards.forEach((c, i) => {
      if (c.getBoundingClientRect().top <= target) active = i;
    });
    if (
      window.scrollY + innerHeight >=
      document.documentElement.scrollHeight - 5
    )
      active = cards.length - 1;
    if (active === step) return;
    step = active;
    cards.forEach((c, i) => c.classList.toggle("active", step === i));
    const focus = document.activeElement.closest(".stage button")?.dataset.a;
    $(".stage").innerHTML = storyboard();
    sync();
    if (focus)
      $('.stage [data-a="' + focus + '"]')?.focus({ preventScroll: true });
  }
  function schedule() {
    if (!frame && page === "explore") frame = requestAnimationFrame(updateStep);
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  function library() {
    const material = materialList[index];
    return (
      '<section class="panel library">' +
      world(pictures[material], material) +
      "<div><small>" +
      t("Material library") +
      " · " +
      (index + 1) +
      " / " +
      materialList.length +
      "</small><h2>" +
      t(material) +
      "</h2><p>" +
      t(classify(material, "clean").next) +
      '</p><div class="row">' +
      btn("prevItem", "chevron-left", "Previous", "only") +
      btn("nextItem", "chevron-right", "Next", "only") +
      btn("lookupItem", "search", "Sorting guide", "soft") +
      "</div></div></section>"
    );
  }
  function result(x) {
    if (!pictures[x.material]) return "";
    return (
      '<div class="sample">' +
      world(pictures[x.material], x.material, 0, false) +
      "<small>" +
      t("Illustration") +
      "</small></div>"
    );
  }
  function preferences() {
    return (
      field("Graphics", choose("graphics", tiers, pref("graphics") || "Auto")) +
      field(
        "Scene lighting",
        choose(
          "lighting",
          ["Theme", "Local time", "Day", "Dusk", "Night"],
          pref("lighting") || "Theme",
        ),
      ) +
      (navigator.vibrate
        ? '<label class="line"><input type="checkbox" data-pref="haptics" ' +
          (pref("haptics") === "yes" ? "checked" : "") +
          ">" +
          t("Haptic feedback") +
          "</label>"
        : "")
    );
  }
  document.addEventListener("change", (e) => {
    if (["graphics", "lighting"].includes(e.target.id)) {
      pref(e.target.id, e.target.value);
      failed = false;
      if (e.target.id === "graphics") {
        enabled = false;
        lib?.release();
      }
      sync();
    }
  });
  for (const q of [reduce, dark])
    q.addEventListener?.("change", () => {
      if (page) sync();
    });
  document.addEventListener("visibilitychange", () => {
    if (
      !document.hidden &&
      page &&
      phase() !== document.documentElement.dataset.sky
    )
      sync();
    if (audio) document.hidden ? audio.suspend() : audio.resume();
  });
  let audio = null;
  function toggleSound() {
    if (audio) {
      audio.close();
      audio = null;
    } else {
      try {
        const ctx = (audio = new (window.AudioContext ||
          window.webkitAudioContext)());
        const clip = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate),
          d = clip.getChannelData(0);
        let last = 0;
        for (let i = 0; i < d.length; i++) {
          last = 0.987 * last + 0.013 * (Math.random() * 2 - 1);
          d[i] = last * (0.53 + 0.21 * Math.sin((2 * Math.PI * i) / d.length));
        }
        const src = ctx.createBufferSource();
        src.buffer = clip;
        src.loop = true;
        src.connect(ctx.destination);
        src.start();
        ctx.resume();
      } catch {
        audio = null;
        notify("Audio unavailable");
      }
    }
    $(".sound")?.replaceWith(
      document.createRange().createContextualFragment(soundButton()),
    );
  }
  function pulse() {
    if (pref("haptics") === "yes") navigator.vibrate?.(14);
  }
  function celebrate() {
    pulse();
    if (still()) return;
    const petals = document.createElement("div");
    petals.className = "petals";
    for (let i = 0; i < 14; i++) {
      const leaf = document.createElement("i");
      leaf.style.cssText =
        "left:" + (5 + i * 6.5) + "%;animation-delay:" + (i % 5) * 72 + "ms";
      petals.append(leaf);
    }
    sheet.prepend(petals);
    setTimeout(() => petals.remove(), 1700);
  }
  function afterRender() {
    sync();
    schedule();
    if (page !== "home" && audio) toggleSound();
    if (page === "home" && !pref("intro4") && !still()) {
      pref("intro4", "yes");
      const box = $(".hero");
      box.classList.add("opening");
      box.insertAdjacentHTML(
        "beforeend",
        btn("skipIntro", "", "Skip", "skipIntro"),
      );
      setTimeout(() => {
        box.classList.remove("opening");
        box.querySelector(".skipIntro")?.remove();
      }, 1900);
    }
    if (!still() && page === "home")
      $$(".metric strong").forEach((el) => {
        const node = el.firstChild,
          txt = node.textContent.trim(),
          n = Number(txt.replace(/,/g, ""));
        if (!isFinite(n) || n <= 0) return;
        const begin = performance.now();
        const tick = (now) => {
          if (!el.isConnected) return;
          const f = Math.min(1, (now - begin) / 500);
          node.textContent =
            (f === 1
              ? txt
              : fmt(n * (1 - (1 - f) ** 3), txt.split(".")[1]?.length || 0)) +
            " ";
          if (f < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
  }
  async function share() {
    const { mass, days } = progress(),
      text =
        "EcoRecover AI · " +
        kg(mass) +
        " " +
        t("Confirmed") +
        " · " +
        t("Confirmed days") +
        " " +
        days;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        notify("Copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") modal("Share", "<p>" + esc(text) + "</p>");
    }
  }
  function action(a) {
    switch (a) {
      case "skipIntro":
        $(".opening")?.classList.remove("opening");
        $(".skipIntro")?.remove();
        break;
      case "shareGarden":
        share();
        break;
      case "sound":
        toggleSound();
        break;
      case "nextItem":
      case "prevItem": {
        index =
          (index + (a === "nextItem" ? 1 : -1) + materialList.length) %
          materialList.length;
        $(".library").outerHTML = library();
        sync();
        $('[data-a="' + a + '"]').focus({ preventScroll: true });
        break;
      }
      case "lookupItem":
        $("#guideQuery").value = t(materialList[index]);
        guideResults();
        $("#guideQuery").scrollIntoView({ block: "center" });
        break;
      case "nextStep":
      case "backStep": {
        const n = step + (a === "nextStep" ? 1 : -1);
        if (n >= steps.length) {
          go("garden");
          break;
        }
        if (n < 0) {
          scrollTo(0, 0);
          break;
        }
        const top =
          $('[data-chapter="' + n + '"]').getBoundingClientRect().top +
          scrollY -
          innerHeight *
            (getComputedStyle($(".story")).display === "block" ? 0.44 : 0.12);
        scrollTo({ top, behavior: still() ? "instant" : "smooth" });
        break;
      }
      case "load3d":
        enabled = true;
        sync();
        break;
      case "enlarge": {
        enabled = true;
        const el = $("#app .world");
        if (!el) break;
        modal(
          el.getAttribute("aria-label"),
          '<div class="bigView landscape">' +
            world(
              el.dataset.world,
              el.getAttribute("aria-label"),
              +el.dataset.stage,
              false,
            ) +
            '</div><div class="row controls">' +
            btn("shrink", "minus", "Zoom out", "only") +
            btn("resetView", "rotate-cw", "Reset view", "only") +
            btn("magnify", "plus", "Zoom in", "only") +
            "<small>" +
            t("Drag to rotate") +
            "</small></div>",
        );
        break;
      }
      case "magnify":
      case "shrink":
        handle?.magnify(a === "magnify" ? 1.18 : 0.85);
        break;
      case "resetView":
        handle?.reset();
        break;
      default:
        return false;
    }
    return true;
  }
  return {
    sync,
    hero,
    gardenView,
    gardenLink,
    exploreView,
    library,
    result,
    preferences,
    afterRender,
    celebrate,
    action,
    pulse,
  };
})();
Object.assign(words, {
  "Floating eco island": ["తేలియాడే హరిత ద్వీపం", "हवा में तैरता हरा द्वीप"],
  "Expand view": ["పెద్దగా చూడండి", "बड़ा करके देखें"],
  "Zoom out": ["చిన్నదిగా చేయండి", "छोटा करें"],
  "Zoom in": ["పెద్దదిగా చేయండి", "बड़ा करें"],
  "Reset view": ["మొదటి వీక్షణ", "मूल दृश्य"],
  "Drag to rotate": ["తిప్పడానికి లాగండి", "घुमाने के लिए खींचें"],
  "Play nature sounds": ["ప్రకృతి ధ్వనులు వినండి", "प्रकृति की आवाज़ें सुनें"],
  "Mute nature sounds": [
    "ప్రకృతి ధ్వనులు ఆపండి",
    "प्रकृति की आवाज़ें बंद करें",
  ],
  "Audio unavailable": ["ధ్వని అందుబాటులో లేదు", "आवाज़ उपलब्ध नहीं है"],
  Skip: ["దాటండి", "छोड़ें"],
  "Scan smarter. Recover more. Protect tomorrow.": [
    "స్కాన్ చేయండి. తిరిగి వాడండి. రేపటిని కాపాడండి.",
    "स्कैन करें। फिर से उपयोग करें। कल को बचाएँ।",
  ],
  "Explore the journey": ["రీసైక్లింగ్ ప్రయాణం", "रीसाइक्लिंग की यात्रा"],
  "Eco garden": ["హరిత వనం", "हरा बगीचा"],
  Seed: ["విత్తనం", "बीज"],
  Sprout: ["మొలక", "अंकुर"],
  Sapling: ["చిన్న మొక్క", "पौधा"],
  "Young tree": ["లేత చెట్టు", "छोटा पेड़"],
  Grove: ["తోట", "उपवन"],
  Forest: ["అడవి", "वन"],
  days: ["రోజులు", "दिन"],
  "Confirmed days": ["ధృవీకరించిన రోజులు", "पुष्टि वाले दिन"],
  "Confirm a recovery in History to grow your virtual garden. Each day counts once.":
    [
      "మీ వర్చువల్ వనం పెరగడానికి చరిత్రలో వ్యర్థాల రికవరీని ధృవీకరించండి. రోజుకు ఒక లెక్క మాత్రమే.",
      "अपना वर्चुअल बगीचा बढ़ाने के लिए इतिहास में रिकवरी की पुष्टि करें। हर दिन एक बार गिना जाता है।",
    ],
  "This garden is a visual record of your actions. No physical trees are planted.":
    [
      "ఈ వనం మీ చర్యల దృశ్య రూపం. నిజంగా చెట్లు నాటడం జరగదు.",
      "यह बगीचा आपके काम को दर्शाता है। वास्तविक पेड़ नहीं लगाए जाते।",
    ],
  Example: ["ఉదాహరణ", "उदाहरण"],
  "Spot the waste": ["వ్యర్థాన్ని గుర్తించండి", "कचरा पहचानें"],
  "A bottle left in the open can reach a stream. Follow one empty PET bottle through a possible recycling journey.":
    [
      "బయట పడేసిన సీసా వాగులో చేరవచ్చు. ఒక ఖాళీ PET సీసా రీసైక్లింగ్ ప్రయాణం చూద్దాం.",
      "बाहर फेंकी बोतल नदी में पहुँच सकती है। आइए एक खाली PET बोतल की रीसाइक्लिंग का उदाहरण देखें।",
    ],
  "Identify the material": ["పదార్థాన్ని గుర్తించండి", "सामग्री पहचानें"],
  "Scan the bottle, then check its material mark. A photo alone cannot confirm the type of plastic.":
    [
      "సీసాను స్కాన్ చేసి దాని గుర్తును చూడండి. కేవలం ఫోటోతో ప్లాస్టిక్ రకాన్ని నిర్ధారించలేం.",
      "बोतल स्कैन करें और उस पर बना चिह्न जाँचें। सिर्फ़ फ़ोटो से प्लास्टिक का प्रकार तय नहीं होता।",
    ],
  "Sort it locally": ["స్థానికంగా వేరు చేయండి", "स्थानीय नियमों से छाँटें"],
  "Empty the bottle and check which plastics your collector accepts. Bin colours vary by location.":
    [
      "సీసా ఖాళీ చేసి ఏ ప్లాస్టిక్ తీసుకుంటారో స్థానిక సేకరణ కేంద్రంలో అడగండి. బుట్టల రంగులు ప్రాంతాన్ని బట్టి మారుతాయి.",
      "बोतल खाली करें और पूछें कि स्थानीय केंद्र कौन सा प्लास्टिक लेता है। डिब्बों के रंग जगह के अनुसार बदलते हैं।",
    ],
  "Make a new material": ["కొత్త పదార్థం తయారీ", "नई सामग्री बनाएँ"],
  "A recycler can sort, wash and shred PET into flakes for new products.": [
    "రీసైక్లింగ్ కేంద్రం PETను వేరు చేసి, కడిగి, చిన్న ముక్కలుగా చేసి కొత్త వస్తువులకు ఉపయోగించవచ్చు.",
    "रीसाइक्लिंग केंद्र PET को छाँटकर और धोकर छोटे टुकड़ों में काट सकता है ताकि नए उत्पाद बन सकें।",
  ],
  "Close the loop": ["మళ్లీ వినియోగం", "फिर से उपयोग"],
  "Recovered material can replace some new plastic. Record the weight and confirm recovery after handoff.":
    [
      "సేకరించిన పదార్థంతో కొత్త ప్లాస్టిక్ వాడకాన్ని తగ్గించవచ్చు. బరువు నమోదు చేసి అప్పగించిన తర్వాత రికవరీని ధృవీకరించండి.",
      "पुरानी सामग्री से नए प्लास्टिक का इस्तेमाल घट सकता है। वज़न दर्ज करें और सौंपने के बाद रिकवरी की पुष्टि करें।",
    ],
  "Grow your garden": ["మీ వనం పెంచండి", "बगीचा बढ़ाएँ"],
  "Your confirmed recovery days grow a virtual garden. Start with one item today.":
    [
      "ధృవీకరించిన రోజులతో మీ వర్చువల్ వనం పెరుగుతుంది. ఒక వస్తువుతో ఈరోజే ప్రారంభించండి.",
      "पुष्टि वाले दिनों से आपका वर्चुअल बगीचा बढ़ता है। आज ही एक वस्तु से शुरू करें।",
    ],
  "Skip to garden": ["వనానికి వెళ్లండి", "बगीचे पर जाएँ"],
  "Material library": ["పదార్థాల జాబితా", "सामग्री संग्रह"],
  Illustration: ["నమూనా", "उदाहरण चित्र"],
  Graphics: ["గ్రాఫిక్స్", "ग्राफ़िक्स"],
  Auto: ["స్వయంచాలకం", "स्वचालित"],
  Low: ["తక్కువ", "कम"],
  Medium: ["మధ్యస్థం", "मध्यम"],
  High: ["ఎక్కువ", "उच्च"],
  Ultra: ["అత్యధికం", "सर्वोच्च"],
  "Scene lighting": ["వెలుతురు", "दृश्य की रोशनी"],
  "Local time": ["స్థానిక సమయం", "स्थानीय समय"],
  Day: ["పగలు", "दिन"],
  Dusk: ["సంధ్య", "शाम"],
  Night: ["రాత్రి", "रात"],
  "Haptic feedback": ["స్పర్శ స్పందన", "स्पर्श पर कंपन"],
});
