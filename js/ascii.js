(() => {
  const RAMP = "@#W$9876543210?!abc;:+=-,._ ";
  const BG = "#080808";
  const FG = "#3DFF6B";
  const FONT = 'ui-monospace, "Cascadia Mono", "SF Mono", Consolas, monospace';
  const FACE = { x: 0.02, y: 0.0, w: 0.96, h: 0.96 };

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function drawFace(ctx, img, w, h) {
    const pad = Math.min(w, h) * 0.02;
    const boxW = w - pad * 2;
    const boxH = h - pad * 2;
    const sx = img.naturalWidth * FACE.x;
    const sy = img.naturalHeight * FACE.y;
    const sw = img.naturalWidth * FACE.w;
    const sh = img.naturalHeight * FACE.h;
    const ir = sw / sh;
    const cr = boxW / boxH;
    let dw;
    let dh;
    let dx;
    let dy;
    if (ir > cr) {
      dh = boxH;
      dw = boxH * ir;
      dx = pad + (boxW - dw) * 0.5;
      dy = pad;
    } else {
      dw = boxW;
      dh = boxW / ir;
      dx = pad;
      dy = pad;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function sampleLuma(img, cols, rows) {
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true }) || off.getContext("2d");
    if (!octx) return new Float32Array(cols * rows);
    octx.imageSmoothingEnabled = true;
    octx.fillStyle = "#f3f1ee";
    octx.fillRect(0, 0, cols, rows);
    drawFace(octx, img, cols, rows);
    const data = octx.getImageData(0, 0, cols, rows).data;
    const n = cols * rows;
    const raw = new Float32Array(n);
    const luma = new Float32Array(n);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      raw[p] = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    }

    for (let p = 0; p < n; p++) {
      let y = clamp((raw[p] - 0.5) * 1.7 + 0.5, 0, 1) * 0.9;
      luma[p] = y;
    }

    const blur = new Float32Array(n);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const y = row + dy;
          if (y < 0 || y >= rows) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const x = col + dx;
            if (x < 0 || x >= cols) continue;
            sum += luma[y * cols + x];
            count += 1;
          }
        }
        blur[row * cols + col] = sum / count;
      }
    }

    for (let p = 0; p < n; p++) {
      if (raw[p] > 0.87) {
        luma[p] = 1;
        continue;
      }
      let y = luma[p] + (luma[p] - blur[p]) * 1.55;
      luma[p] = clamp(y, 0, 1);
    }

    const ranked = [];
    for (let p = 0; p < n; p++) {
      if (luma[p] < 0.97) ranked.push(luma[p]);
    }
    ranked.sort((a, b) => a - b);
    const lo = ranked[Math.floor(ranked.length * 0.02)] ?? 0;
    const hi = ranked[Math.floor(ranked.length * 0.94)] ?? 1;
    const span = Math.max(0.08, hi - lo);

    for (let p = 0; p < n; p++) {
      if (luma[p] >= 0.97) {
        luma[p] = 1;
        continue;
      }
      let y = clamp((luma[p] - lo) / span, 0, 1);
      luma[p] = clamp(Math.pow(y, 1.35), 0, 1);
    }
    return luma;
  }

  function glyph(luma) {
    const i = clamp(Math.round(luma * (RAMP.length - 1)), 0, RAMP.length - 1);
    return RAMP[i];
  }

  function sampleAt(luma, cols, rows, x, y) {
    const x0 = clamp(Math.floor(x), 0, cols - 1);
    const y0 = clamp(Math.floor(y), 0, rows - 1);
    const x1 = clamp(x0 + 1, 0, cols - 1);
    const y1 = clamp(y0 + 1, 0, rows - 1);
    const tx = clamp(x - x0, 0, 1);
    const ty = clamp(y - y0, 0, 1);
    const a = luma[y0 * cols + x0];
    const b = luma[y0 * cols + x1];
    const c = luma[y1 * cols + x0];
    const d = luma[y1 * cols + x1];
    return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
  }

  function createAsciiPortrait(root, options = {}) {
    if (!root) return null;
    const src = options.src || root.getAttribute("data-src");
    const imgEl = root.querySelector("img");
    const canvas = root.querySelector("canvas");
    if (!canvas || !src) return null;

    const isIOS =
      /iP(hone|od|ad)/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isTouch = window.matchMedia("(pointer: coarse)").matches || isIOS;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true }) || canvas.getContext("2d");
    const layer = document.createElement("canvas");
    const lctx = layer.getContext("2d", { alpha: false, willReadFrequently: true }) || layer.getContext("2d");
    if (!ctx || !lctx) return null;

    const state = {
      img: null,
      luma: null,
      cols: 0,
      rows: 0,
      cellW: 0,
      cellH: 0,
      dpr: 1,
      w: 0,
      h: 0,
      reveal: reduced ? 1 : 0,
      pointer: { x: -9999, y: -9999, active: false },
      dirty: true,
      inView: false,
      lastRow: 0,
      raf: 0,
      failed: false,
      particles: null,
      scattering: false,
      scatterT: 0,
      pendingScatter: false,
    };

    function metrics() {
      const rect = root.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 1.75);
      const cell = w < 420 ? (isIOS ? 7.2 : 6.4) : w < 720 ? 7 : 7.4;
      const cellW = cell;
      const cellH = cell * 1.14;
      const cols = Math.max(48, Math.floor(w / cellW));
      const rows = Math.max(48, Math.floor(h / cellH));
      return { w, h, dpr, cols, rows, cellW: w / cols, cellH: h / rows };
    }

    function sizeCanvases(m) {
      const pw = Math.round(m.w * m.dpr);
      const ph = Math.round(m.h * m.dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
        canvas.style.width = m.w + "px";
        canvas.style.height = m.h + "px";
      }
      if (layer.width !== pw || layer.height !== ph) {
        layer.width = pw;
        layer.height = ph;
      }
      ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
      lctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
    }

    function fontFace(cellH) {
      return `${Math.max(7, cellH * 1.08)}px ${FONT}`;
    }

    function bake(fromRow, toRow) {
      const { cols, rows, cellW, cellH, w, h, luma } = state;
      if (!luma) return;
      const start = fromRow == null ? 0 : fromRow;
      const end = toRow == null ? rows : toRow;
      if (start === 0) {
        lctx.fillStyle = BG;
        lctx.fillRect(0, 0, w, h);
      }
      lctx.fillStyle = FG;
      lctx.textBaseline = "middle";
      lctx.textAlign = "center";
      lctx.font = fontFace(cellH);
      for (let row = start; row < end; row++) {
        const y = row * cellH + cellH * 0.52;
        for (let col = 0; col < cols; col++) {
          const ch = glyph(luma[row * cols + col]);
          if (ch === " ") continue;
          lctx.fillText(ch, col * cellW + cellW * 0.5, y);
        }
      }
    }

    function buildParticles() {
      const { cols, rows, cellW, cellH, luma } = state;
      if (!luma) {
        state.particles = null;
        return;
      }
      const list = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const ch = glyph(luma[row * cols + col]);
          if (ch === " ") continue;
          const hx = col * cellW + cellW * 0.5;
          const hy = row * cellH + cellH * 0.52;
          list.push({ ch, hx, hy, x: hx, y: hy, vx: 0, vy: 0 });
        }
      }
      state.particles = list;
      state.scattering = false;
      state.scatterT = 0;
    }

    function burstScatter() {
      if (!state.particles || state.reveal < 1) {
        state.pendingScatter = true;
        return;
      }
      state.pendingScatter = false;
      const parts = state.particles;
      const px = state.pointer.x > -1000 ? state.pointer.x : state.w * 0.5;
      const py = state.pointer.y > -1000 ? state.pointer.y : state.h * 0.42;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x = p.hx;
        p.y = p.hy;
        const dx = p.hx - px;
        const dy = p.hy - py;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const power = 16 + Math.random() * 28;
        const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9;
        const falloff = 0.7 + Math.min(1, d / (state.w * 0.55)) * 0.45;
        p.vx = Math.cos(ang) * power * falloff;
        p.vy = Math.sin(ang) * power * falloff;
      }
      state.scatterT = 0;
      state.scattering = true;
    }

    function stepParticles() {
      const parts = state.particles;
      if (!parts || !parts.length) return false;
      const bursting = state.scattering && state.scatterT < 40;
      const spring = bursting ? 0 : 0.13;
      const damp = bursting ? 0.88 : 0.8;
      let moving = false;

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (spring) {
          p.vx += (p.hx - p.x) * spring;
          p.vy += (p.hy - p.y) * spring;
        }
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx;
        p.y += p.vy;
        const ox = p.x - p.hx;
        const oy = p.y - p.hy;
        if (Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05 || ox * ox + oy * oy > 0.2) {
          moving = true;
        } else if (!bursting) {
          p.x = p.hx;
          p.y = p.hy;
          p.vx = 0;
          p.vy = 0;
        }
      }

      if (state.scattering) {
        state.scatterT += 1;
        if (!bursting && !moving) state.scattering = false;
        return true;
      }
      return moving;
    }

    function drawParticles() {
      const { w, h, cellH, particles } = state;
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = FG;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.font = fontFace(cellH);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.fillText(p.ch, p.x, p.y);
      }
    }

    function composite() {
      const { w, h } = state;
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.drawImage(layer, 0, 0, w, h);
    }

    function frame() {
      state.raf = 0;
      let keep = false;
      if (state.inView && state.reveal < 1) {
        const prev = state.lastRow;
        state.reveal = reduced ? 1 : Math.min(1, state.reveal + 0.06);
        const next = Math.min(state.rows, Math.ceil(state.reveal * state.rows));
        if (next > prev) {
          bake(prev, next);
          state.lastRow = next;
        }
        keep = state.reveal < 1;
        if (!keep) {
          buildParticles();
          if (state.pendingScatter || state.pointer.active) burstScatter();
        }
      }
      if (state.scattering && state.particles) {
        keep = stepParticles() || keep;
        drawParticles();
        state.dirty = false;
      } else if (state.dirty || keep) {
        composite();
        state.dirty = false;
      }
      if (keep || state.scattering) {
        state.raf = requestAnimationFrame(frame);
      }
    }

    function kick() {
      state.dirty = true;
      if (!state.raf) state.raf = requestAnimationFrame(frame);
    }

    function rebuild() {
      if (!state.img) return;
      const m = metrics();
      if (m.w < 32 || m.h < 32) return;
      state.w = m.w;
      state.h = m.h;
      state.dpr = m.dpr;
      state.cols = m.cols;
      state.rows = m.rows;
      state.cellW = m.cellW;
      state.cellH = m.cellH;
      sizeCanvases(m);
      state.luma = sampleLuma(state.img, m.cols, m.rows);
      state.lastRow = 0;
      if (state.reveal >= 1) {
        bake();
        state.lastRow = state.rows;
        buildParticles();
        if (state.pendingScatter || state.pointer.active) burstScatter();
      } else {
        lctx.fillStyle = BG;
        lctx.fillRect(0, 0, state.w, state.h);
        state.particles = null;
      }
      kick();
    }

    function fail() {
      state.failed = true;
      root.classList.add("is-fallback");
      if (imgEl) imgEl.hidden = false;
    }

    function load() {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        state.img = image;
        root.classList.add("is-ready");
        rebuild();
      };
      image.onerror = fail;
      image.src = src;
    }

    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rebuild, 80);
    });
    ro.observe(root);

    function eventClient(e) {
      const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (t) return { x: t.clientX, y: t.clientY };
      if (typeof e.clientX === "number") return { x: e.clientX, y: e.clientY };
      return null;
    }

    let lastBurst = 0;
    function triggerBurst(e) {
      const pt = eventClient(e);
      if (!pt) return;
      const now = performance.now();
      if (now - lastBurst < 420) return;
      lastBurst = now;
      state.inView = true;
      const box = canvas.getBoundingClientRect();
      state.pointer.x = pt.x - box.left;
      state.pointer.y = pt.y - box.top;
      state.pointer.active = true;
      if (state.img && (state.reveal < 1 || !state.particles)) {
        state.reveal = 1;
        rebuild();
      }
      burstScatter();
      if (state.scattering && state.particles) {
        for (let i = 0; i < 8; i++) stepParticles();
        drawParticles();
      }
      kick();
    }

    root.style.cursor = "pointer";
    root.addEventListener("pointerenter", (e) => {
      if (isTouch) return;
      triggerBurst(e);
    });
    root.addEventListener("pointerdown", triggerBurst);
    root.addEventListener("touchstart", triggerBurst, { passive: true });
    root.addEventListener("click", triggerBurst);
    root.addEventListener("pointerleave", () => {
      state.pointer.active = false;
      kick();
    });
    root.addEventListener("pointerup", () => {
      state.pointer.active = false;
    });
    root.addEventListener("pointermove", (e) => {
      const pt = eventClient(e);
      if (!pt) return;
      const box = canvas.getBoundingClientRect();
      state.pointer.x = pt.x - box.left;
      state.pointer.y = pt.y - box.top;
      state.pointer.active = true;
    });

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          state.inView = true;
          kick();
        }
      },
      { threshold: 0, rootMargin: "120px 0px" }
    );
    io.observe(root);

    load();
    const rect = root.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < window.innerHeight) {
      state.inView = true;
    }
    return {
      rebuild,
      destroy: () => {
        ro.disconnect();
        io.disconnect();
      },
    };
  }

  window.AsciiPortrait = { create: createAsciiPortrait };

  const boot = () => {
    document.querySelectorAll("[data-ascii-portrait]").forEach((el) => {
      createAsciiPortrait(el, { src: el.getAttribute("data-src") });
    });
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
