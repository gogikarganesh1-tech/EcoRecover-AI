import * as T from "three";
import { group, clean, seed, PI, TAU, cos, sin } from "./kit.js";
import { island, garden } from "./island.js";
import { item, journey } from "./items.js";

function environment() {
  const el = document.createElement("canvas");
  el.width = 256;
  el.height = 128;
  const ctx = el.getContext("2d"),
    sky = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [at, c] of [
    [0, "#88bcdc"],
    [0.42, "#fff7db"],
    [0.49, "#52736c"],
    [0.62, "#95b9a3"],
    [1, "#294239"],
  ])
    sky.addColorStop(at, c);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(16, 9, 25, 56);
  ctx.fillRect(123, 18, 52, 46);
  const env = new T.CanvasTexture(el);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  return env;
}
function fireflies(parent, ticks, level, night) {
  const count = [10, 23, 35, 54][level],
    list = new Float32Array(3 * count),
    r = seed(478);
  const dots = Array.from({ length: count }, () => [
    TAU * r(),
    1.1 + r() * 2.54,
    r() * 3.71 - 0.48,
  ]);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(list, 3));
  const p = new T.Points(
    geometry,
    new T.PointsMaterial({
      size: night ? 3.3 : 2.25,
      color: night ? "#fafc9c" : "#fffbb5",
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  p.frustumCulled = false;
  parent.add(p);
  ticks.push((t) => {
    dots.forEach(([a, d, y], i) => {
      list[i * 3] = cos(a + t * 0.07) * d;
      list[i * 3 + 1] = y + 0.137 * sin(t * 0.84 + i);
      list[i * 3 + 2] = d * sin(a + t * 0.07);
    });
    geometry.attributes.position.needsUpdate = true;
  });
}
let renderer, environmentMap, screen, refresh;
function graphics(level) {
  if (renderer) return renderer;
  screen = document.createElement("canvas");
  screen.setAttribute("aria-hidden", "true");
  const gl = screen.getContext("webgl2", {
    alpha: true,
    antialias: level > 0,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });
  if (!gl) throw new Error("WebGL2 unavailable");
  renderer = new T.WebGLRenderer({
    canvas: screen,
    context: gl,
    alpha: true,
    antialias: level > 0,
  });
  screen.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    e.currentTarget.parentElement?.classList.remove("ready");
  });
  screen.addEventListener("webglcontextrestored", (e) => {
    if (e.currentTarget === screen) refresh?.();
  });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  return renderer;
}
export function mount(el, opts) {
  const { kind, night, level, stage, phase } = opts,
    r = graphics(level);
  let still = opts.still,
    stalls = 0;
  const sc = new T.Scene(),
    cam = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80),
    ticks = [];
  const world = group(sc),
    model = group(world);
  const globe = kind === "island" || kind === "litter",
    plants = kind === "garden",
    edu = kind === "sorting" || kind === "process";
  const dims = globe
    ? [8.55, 7.19, 0.34]
    : plants
      ? [
          4.9,
          stage < 2 ? 3.4 : 4.1,
          [0.05, 0.28, 0.51, 0.89, 0.92, 1.06][stage],
        ]
      : edu
        ? [5.42, 3.54, 0.04]
        : [3.44, 3.11, 0];
  const baseTilt = globe ? 0.325 : plants ? (stage < 2 ? 0.45 : 0.27) : 0.211;
  const sun = new T.DirectionalLight(
    night ? "#bdcfff" : phase === "dusk" ? "#ffbd84" : "#fff1cb",
    night ? 1.69 : 2.42,
  );
  sun.position.set(4.8, 7.2, 4.9);
  const fill = new T.HemisphereLight(
    night ? "#9cbfff" : "#e0f6ff",
    night ? "#409291" : "#ffdeb5",
    night ? 1.15 : 1.62,
  );
  const rim = new T.DirectionalLight(
    night ? "#71fff3" : "#fff6cb",
    night ? 2.32 : 2.2,
  );
  rim.position.set(-3, 3, -5);
  sc.add(sun, fill, rim);
  const shadows = level >= 1 && (globe || plants);
  r.shadowMap.enabled = shadows;
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar([0, 512, 1024, 1536][level]);
    Object.assign(sun.shadow.camera, {
      left: -4.2,
      right: 4.2,
      top: 4.2,
      bottom: -4.2,
      near: 0.4,
      far: 24,
    });
    sun.shadow.normalBias = 0.027;
    sun.shadow.bias = -0.00053;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
  }
  if ((!globe && !plants) || level >= 2) {
    sc.environment = environmentMap ||= environment();
    sc.environmentIntensity = globe || plants ? 0.14 : 0.77;
  }
  if (globe) island(model, level, night, ticks, kind === "litter");
  else if (plants) garden(model, stage, level, night, ticks);
  else if (edu) journey(model, kind, level, ticks);
  else item(model, kind, level);
  if (globe || (plants && stage > 1)) fireflies(model, ticks, level, night);
  el.append(screen);
  let disposed = false,
    visible = false,
    frame = 0,
    elapsed = 0,
    stamp = 0,
    lastShadow = 0,
    prevAngle = Infinity;
  let target = globe ? -0.081 : plants ? 0 : -0.34,
    angle = target,
    pitch = 0,
    tilt = 0,
    zoom = 1,
    targetZoom = 1,
    hoverX = 0,
    hoverY = 0,
    interaction = 0;
  let width = 1,
    height = 1,
    dpr = 1,
    bad = 0,
    good = 0,
    adaptive = 1;
  const abort = new AbortController(),
    active = new Map();
  const listen = (e, k, f) =>
    e.addEventListener(k, f, { signal: abort.signal });
  function size() {
    if (disposed) return;
    width = Math.max(1, el.clientWidth);
    height = Math.max(1, el.clientHeight);
    dpr =
      Math.min(
        devicePixelRatio || 1,
        [1, 1.25, 1.75, 2][level],
        Math.sqrt([140000, 255000, 460000, 790000][level] / width / height),
      ) * adaptive;
    r.setPixelRatio(Math.max(0.55, dpr));
    r.setSize(width, height, false);
    const h = Math.max(dims[1], (dims[0] * height) / width) * 0.5,
      w = (h * width) / height;
    Object.assign(cam, { left: -w, right: w, top: h, bottom: -h });
    cam.updateProjectionMatrix();
    wake();
  }
  function wake() {
    if (!disposed && visible && !document.hidden && !frame && !glLost())
      frame = requestAnimationFrame(draw);
  }
  const glLost = () => r.getContext().isContextLost();
  function draw(now) {
    frame = 0;
    if (disposed || !visible || document.hidden || glLost()) return;
    const gap = stamp ? now - stamp : 16.66;
    const hz = still ? 60 : [24, 30, 48, 60][level];
    if (gap < 1000 / hz - 1.4 && stamp) {
      wake();
      return;
    }
    // Prefer an interactive still over a permanently saturated GPU.
    if (opts.auto && !still && stamp) {
      stalls = gap > 110 ? stalls + 1 : 0;
      if (stalls >= 3) still = true;
    }
    stamp = now;
    const dt = Math.min(0.065, gap / 1000);
    elapsed += dt;
    const anim = still ? 0 : elapsed,
      blend = still ? 1 : 1 - Math.exp(-dt * 11);
    const idle = now - interaction > 3500 && !active.size;
    if (!still && idle && !globe && !plants && !edu) target += dt * 0.253;
    angle += (target - angle) * blend;
    tilt += (pitch - tilt) * blend;
    zoom += (targetZoom - zoom) * blend;
    const orbit = globe
      ? 0.092 * sin(anim * 0.31)
      : plants
        ? 0.16 * sin(anim * 0.42)
        : 0;
    world.rotation.y = angle + orbit + hoverX * 0.095;
    world.position.y = (globe ? 0.051 : 0.027) * sin(anim * 1.16);
    const elevation = baseTilt + tilt - hoverY * 0.043;
    cam.position.set(0, 14 * sin(elevation) + dims[2], 14 * cos(elevation));
    cam.lookAt(0, dims[2], 0);
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
    if (
      shadows &&
      now - lastShadow > (active.size ? 65 : 320) &&
      Math.abs(prevAngle - world.rotation.y) > 0.004
    ) {
      sun.shadow.needsUpdate = true;
      lastShadow = now;
      prevAngle = world.rotation.y;
    }
    ticks.forEach((fn) => fn(anim));
    r.render(sc, cam);
    el.classList.add("ready");
    if (!still && gap < 700 && elapsed > 1.1) {
      if (gap > (1000 / hz) * 1.67) {
        bad++;
        good = 0;
      } else if (gap < (1000 / hz) * 1.18) {
        good++;
        bad = Math.max(0, bad - 1);
      }
      if (bad > 10 && adaptive > 0.64) {
        adaptive *= 0.82;
        bad = 0;
        size();
      }
      if (good > 210 && adaptive < 1) {
        adaptive = Math.min(1, adaptive + 0.1);
        good = 0;
        size();
      }
    }
    if (!still) wake();
  }
  function dist() {
    const [a, b] = active.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  function magnify(delta) {
    targetZoom = T.MathUtils.clamp(targetZoom * delta, 0.73, 1.65);
    wake();
  }
  listen(el, "pointerdown", (e) => {
    if (e.button !== 0) return;
    active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    interaction = performance.now();
    hoverX = hoverY = 0;
    wake();
  });
  listen(el, "pointermove", (e) => {
    const prev = active.get(e.pointerId);
    if (!prev) {
      if (!still && e.pointerType === "mouse") {
        const box = el.getBoundingClientRect();
        hoverX = (e.clientX - box.left) / box.width - 0.5;
        hoverY = (e.clientY - box.top) / box.height - 0.5;
      }
      return;
    }
    if (active.size === 1) {
      target += ((e.clientX - prev.x) * 5.1) / width;
      pitch = T.MathUtils.clamp(
        pitch + ((e.clientY - prev.y) * 2.3) / height,
        globe ? -0.155 : -0.52,
        0.52,
      );
    }
    const before = active.size === 2 ? dist() : 0;
    prev.x = e.clientX;
    prev.y = e.clientY;
    if (before) magnify(dist() / before);
    interaction = performance.now();
    wake();
  });
  for (const key of ["pointercancel", "pointerup", "lostpointercapture"])
    listen(el, key, (e) => {
      active.delete(e.pointerId);
      interaction = performance.now();
    });
  listen(el, "pointerleave", () => {
    hoverX = hoverY = 0;
  });
  listen(el, "keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "+", "-", "Home"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "Home") {
      target = 0;
      pitch = 0;
      targetZoom = 1;
    } else if (e.key.startsWith("Arrow"))
      target += e.key === "ArrowLeft" ? -0.36 : 0.36;
    else magnify(e.key === "+" ? 1.18 : 0.85);
    interaction = performance.now();
    wake();
  });
  const ro = new ResizeObserver(size);
  ro.observe(el);
  const io = new IntersectionObserver(([v]) => {
    visible = v.isIntersecting;
    stamp = 0;
    wake();
  });
  io.observe(el);
  listen(document, "visibilitychange", () => {
    stamp = 0;
    wake();
  });
  refresh = () => {
    size();
    sun.shadow.needsUpdate = true;
    wake();
  };
  size();
  return {
    magnify,
    reset() {
      pitch = 0;
      target = 0;
      targetZoom = 1;
      wake();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      abort.abort();
      screen.remove();
      el.classList.remove("ready");
      refresh = null;
      clean(sc);
      r.renderLists.dispose();
      r.shadowMap.enabled = false;
    },
  };
}
export function release() {
  if (!renderer) return;
  environmentMap?.dispose();
  environmentMap = null;
  renderer.dispose();
  renderer.forceContextLoss();
  renderer = null;
  screen = null;
}
