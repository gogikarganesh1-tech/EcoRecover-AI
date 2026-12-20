"use strict";
const guestKey = "ecorecover-workspace-v1",
  bytes = (a) => new Uint8Array(a),
  random = (n) => crypto.getRandomValues(bytes(n)),
  encode = (s) => new TextEncoder().encode(s);
const num = (n) => (Number.isFinite(n) && n >= 0 && n <= 1e6 ? n : null);
const txt = (v, n = 240) => (typeof v === "string" ? v.slice(0, n) : "");
function cleanEntry(x) {
  if (
    !x ||
    !Number.isSafeInteger(x.grams) ||
    x.grams < 1 ||
    x.grams > 1e8 ||
    !Number.isSafeInteger(x.time) ||
    x.time < 1 ||
    x.time > Date.now() + 86400000
  )
    throw Error("Invalid entry");
  const rule = classify(x.material, x.condition);
  return {
    ...rule,
    id: /^[a-f0-9-]{36}$/i.test(x.id) ? x.id : crypto.randomUUID(),
    material: x.material,
    condition: x.condition,
    grams: x.grams,
    time: x.time,
    method: x.method === "image" ? "image" : "manual",
    favorite: !!x.favorite,
    note: txt(x.note),
    confirmed:
      rule.recoverable &&
      Number.isSafeInteger(x.confirmed) &&
      x.confirmed >= x.time &&
      x.confirmed <= Date.now() + 86400000
        ? x.confirmed
        : 0,
    rate: num(x.rate),
    water: num(x.water),
    energy: num(x.energy),
    source: txt(x.source, 80),
    quoteDay: isDate(x.quoteDay) ? x.quoteDay : "",
    hash: txt(x.hash, 64),
    ai: txt(x.ai, 120),
  };
}
function sanitize(raw) {
  if (!Array.isArray(raw.entries)) throw Error("Invalid backup");
  const entries = raw.entries.map(cleanEntry);
  if (new Set(entries.map((x) => x.id)).size !== entries.length)
    throw Error("Duplicate IDs");
  let rates = {};
  for (const k of materials) {
    const r = raw.rates?.[k];
    if (r)
      rates[k] = {
        rate: num(r.rate),
        energy: num(r.energy),
        water: num(r.water),
        source: txt(r.source, 80),
        quoteDay: isDate(r.quoteDay) ? r.quoteDay : "",
      };
  }
  return {
    entries,
    rates,
    name: txt(raw.name, 32),
    goal: num(raw.goal) || 0,
    location: txt(raw.location, 70),
    saved: (Array.isArray(raw.saved) ? raw.saved : [])
      .filter(
        (x) =>
          x &&
          Number.isFinite(x.lat) &&
          Number.isFinite(x.lon) &&
          Math.abs(x.lat) <= 90 &&
          Math.abs(x.lon) <= 180,
      )
      .map((x) => ({ lat: x.lat, lon: x.lon, name: txt(x.name, 100) })),
    reminder: isDate(raw.reminder) ? raw.reminder : "",
  };
}
let key = guestKey,
  secret = null,
  salt,
  revision = null,
  state = sanitize({ entries: [] }),
  locked = false,
  busy = false;
try {
  revision = localStorage.getItem(key);
  if (revision !== null) state = sanitize(JSON.parse(revision));
} catch {
  locked = true;
}
async function derive(pass, s) {
  const base = await crypto.subtle.importKey(
    "raw",
    encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: s, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(data, sec = secret, s = salt) {
  if (!sec) return JSON.stringify(data);
  const iv = random(12);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    sec,
    encode(JSON.stringify(data)),
  );
  return JSON.stringify({
    salt: [...s],
    iv: [...iv],
    data: [...bytes(encrypted)],
  });
}
async function unseal(raw, pass) {
  const blob = JSON.parse(raw),
    s = bytes(blob.salt),
    sec = await derive(pass, s);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(blob.iv) },
    sec,
    bytes(blob.data),
  );
  return {
    data: sanitize(JSON.parse(new TextDecoder().decode(plain))),
    sec,
    s,
  };
}
async function unlock(name, pass, create) {
  const id = "eco-profile-" + name.toLowerCase(),
    raw = localStorage.getItem(id);
  if (create === !!raw) throw Error("Profile");
  let opened;
  if (create) {
    const s = random(16);
    opened = {
      data: sanitize({ entries: [], name }),
      sec: await derive(pass, s),
      s,
    };
  } else opened = await unseal(raw, pass);
  const version = create ? await seal(opened.data, opened.sec, opened.s) : raw;
  if (localStorage.getItem(id) !== raw) throw Error("Conflict");
  if (create) localStorage.setItem(id, version);
  key = id;
  secret = opened.sec;
  salt = opened.s;
  revision = version;
  state = opened.data;
  locked = false;
}
async function update(fn) {
  if (locked || busy) {
    notify("Changes paused. Reload to protect saved data.");
    return false;
  }
  busy = true;
  try {
    const draft = structuredClone(state);
    fn(draft);
    const next = sanitize(draft),
      payload = await seal(next);
    if (localStorage.getItem(key) !== revision) {
      locked = true;
      throw Error("Conflict");
    }
    localStorage.setItem(key, payload);
    state = next;
    revision = payload;
    return true;
  } catch {
    notify("Could not save. Check storage or reload.");
    return false;
  } finally {
    busy = false;
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) {
    locked = true;
    notify("Changes paused. Reload to protect saved data.");
  }
});
