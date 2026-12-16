(() => {
  const hero = document.getElementById("intro");
  const canvas = document.getElementById("liquid-cursor");
  if (!hero || !canvas) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (reduced) {
    canvas.remove();
    return;
  }

  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
  });
  if (!gl) {
    canvas.remove();
    return;
  }

  const COUNT = 6;

  const vert = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const frag = `
    precision highp float;
    uniform vec2 u_res;
    uniform vec2 u_vel;
    uniform vec3 u_b0;
    uniform vec3 u_b1;
    uniform vec3 u_b2;
    uniform vec3 u_b3;
    uniform vec3 u_b4;
    uniform vec3 u_b5;

    float smin(float a, float b, float k) {
      float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
      return mix(b, a, h) - k * h * (1.0 - h);
    }

    float blob(vec2 uv, vec3 b, vec2 dir, float stretch, float applyStretch) {
      vec2 d = uv - b.xy;
      if (applyStretch > 0.5) {
        float para = dot(d, dir);
        float perp = dot(d, vec2(-dir.y, dir.x));
        d = vec2(para / stretch, perp * stretch);
      }
      return length(d) - max(b.z, 0.0);
    }

    void main() {
      vec2 uv = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
      float sp = length(u_vel);
      vec2 dir = sp > 0.8 ? u_vel / sp : vec2(1.0, 0.0);
      float stretch = 1.0 + min(sp * 0.022, 1.45);

      vec2 drag = uv - u_b0.xy;
      float fall = exp(-length(drag) * 0.0055);
      uv -= dir * fall * min(sp, 48.0) * 0.62;

      float field = blob(uv, u_b0, dir, stretch, sp > 0.8 ? 1.0 : 0.0);
      field = smin(field, blob(uv, u_b1, dir, stretch * 0.7, sp > 0.8 ? 1.0 : 0.0), 86.0);
      field = smin(field, blob(uv, u_b2, dir, 1.0, 0.0), 80.0);
      field = smin(field, blob(uv, u_b3, dir, 1.0, 0.0), 72.0);
      field = smin(field, blob(uv, u_b4, dir, 1.0, 0.0), 64.0);
      field = smin(field, blob(uv, u_b5, dir, 1.0, 0.0), 56.0);

      float ripple = sin(uv.x * 0.034) * sin(uv.y * 0.029) * 8.0
        + sin((uv.x + uv.y) * 0.021) * 5.0;
      field += ripple;

      float ink = 1.0 - smoothstep(-2.4, 2.8, field);
      gl_FragColor = vec4(1.0, 1.0, 1.0, clamp(ink, 0.0, 1.0));
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, vert);
  const fs = compile(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) {
    canvas.remove();
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.remove();
    return;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "u_res");
  const uVel = gl.getUniformLocation(program, "u_vel");
  const uBall = [
    gl.getUniformLocation(program, "u_b0"),
    gl.getUniformLocation(program, "u_b1"),
    gl.getUniformLocation(program, "u_b2"),
    gl.getUniformLocation(program, "u_b3"),
    gl.getUniformLocation(program, "u_b4"),
    gl.getUniformLocation(program, "u_b5"),
  ];

  const balls = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, r: 0 }));
  const mouse = { x: 0, y: 0, inside: false, hover: 0, hoverT: 0 };
  let vx = 0;
  let vy = 0;
  let lastMove = 0;
  let seeded = false;
  let visible = true;
  let raf = 0;
  const follow = [0.34, 0.16, 0.1, 0.07, 0.05, 0.035];
  const radii = [1, 0.86, 0.7, 0.54, 0.4, 0.28];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 1.5);
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }

  function localPoint(e) {
    const rect = hero.getBoundingClientRect();
    const dpr = canvas.width / Math.max(rect.width, 1);
    return {
      x: (e.clientX - rect.left) * dpr,
      y: (e.clientY - rect.top) * dpr,
      inside:
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom,
    };
  }

  function targetRadius() {
    if (!mouse.inside) return 0;
    const span = Math.min(canvas.width, canvas.height);
    const base = isTouch ? Math.max(78, span * 0.2) : 132;
    return base + mouse.hover * (isTouch ? 28 : 62);
  }

  function settled() {
    const targetR = targetRadius();
    if (!mouse.inside) return balls.every((b) => b.r < 0.45);
    if (Math.hypot(mouse.x - balls[0].x, mouse.y - balls[0].y) > 1.2) return false;
    if (Math.abs(targetR - balls[0].r) > 0.8) return false;
    for (let i = 1; i < COUNT; i++) {
      if (Math.hypot(balls[i].x - balls[i - 1].x, balls[i].y - balls[i - 1].y) > 2.4) return false;
    }
    return Math.hypot(vx, vy) < 0.35;
  }

  function paint() {
    for (let i = 0; i < COUNT; i++) {
      if (uBall[i]) gl.uniform3f(uBall[i], balls[i].x, balls[i].y, balls[i].r);
    }
    gl.uniform2f(uVel, vx, vy);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function integrate() {
    mouse.hover += ((mouse.inside ? mouse.hoverT : 0) - mouse.hover) * 0.16;
    if (performance.now() - lastMove > 28) {
      vx *= 0.82;
      vy *= 0.82;
    }

    const targetR = targetRadius();
    balls[0].x += (mouse.x - balls[0].x) * follow[0];
    balls[0].y += (mouse.y - balls[0].y) * follow[0];
    balls[0].r += (targetR * radii[0] - balls[0].r) * 0.22;

    for (let i = 1; i < COUNT; i++) {
      balls[i].x += (balls[i - 1].x - balls[i].x) * follow[i];
      balls[i].y += (balls[i - 1].y - balls[i].y) * follow[i];
      balls[i].r += (targetR * radii[i] - balls[i].r) * 0.2;
    }
  }

  function frame() {
    if (!visible) return;
    integrate();
    paint();
    if (settled()) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (raf) return;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function applyPointer(e, forceInside) {
    const p = localPoint(e);
    const inside = forceInside == null ? p.inside : forceInside && p.inside;
    const wasSeeded = seeded;
    if (inside && !seeded) {
      for (let i = 0; i < COUNT; i++) {
        balls[i].x = p.x;
        balls[i].y = p.y;
      }
      seeded = true;
    }
    vx = wasSeeded ? p.x - mouse.x : 0;
    vy = wasSeeded ? p.y - mouse.y : 0;
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = inside;
    lastMove = performance.now();
    document.body.classList.toggle("is-liquid", inside);
    if (inside) {
      visible = true;
      const node = e.target && e.target.nodeType === 1 ? e.target : document.elementFromPoint(e.clientX, e.clientY);
      mouse.hoverT = node && node.closest && node.closest("a, button, input, textarea, [data-open], [data-preview]") ? 1 : 0;
    } else {
      mouse.hoverT = 0;
    }
    integrate();
    paint();
    if (inside || balls.some((b) => b.r > 0.4)) play();
  }

  function releasePointer() {
    mouse.inside = false;
    mouse.hoverT = 0;
    vx = 0;
    vy = 0;
    document.body.classList.remove("is-liquid");
    if (visible) play();
  }

  function isMouseLike(e) {
    return e.pointerType === "mouse" || e.pointerType === "pen";
  }

  function pickTouch(list, id) {
    if (!list || !list.length) return null;
    if (id == null) return list[0];
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  }

  function pointFromTouchList(list, fallback, id) {
    const t = pickTouch(list, id) || fallback;
    if (!t) return null;
    return { clientX: t.clientX, clientY: t.clientY, target: document.elementFromPoint(t.clientX, t.clientY), id: t.identifier };
  }

  let activeTouch = null;

  function onTouchStart(e) {
    const pt = pointFromTouchList(e.changedTouches, e.touches[0], activeTouch);
    if (!pt) return;
    if (activeTouch == null && !localPoint(pt).inside) return;
    if (activeTouch == null) activeTouch = pt.id;
    else if (pt.id !== activeTouch) return;
    applyPointer(pt);
  }

  function onTouchMove(e) {
    if (activeTouch == null) return;
    const pt = pointFromTouchList(e.touches, e.changedTouches && e.changedTouches[0], activeTouch);
    if (!pt) return;
    applyPointer(pt);
    if (e.cancelable) e.preventDefault();
  }

  function onTouchEnd(e) {
    if (activeTouch == null) return;
    if (pickTouch(e.touches, activeTouch)) return;
    activeTouch = null;
    releasePointer();
  }

  window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true, capture: true });
  window.addEventListener("touchcancel", onTouchEnd, { passive: true, capture: true });

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!isMouseLike(e)) return;
      applyPointer(e);
    },
    { passive: true }
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!isMouseLike(e)) return;
      applyPointer(e);
    },
    { passive: true }
  );
  window.addEventListener(
    "pointerup",
    (e) => {
      if (!isMouseLike(e)) return;
      applyPointer(e);
    },
    { passive: true }
  );
  window.addEventListener("pointerleave", (e) => {
    if (!isMouseLike(e)) return;
    releasePointer();
  });

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) play();
      else stop();
    },
    { threshold: 0.05 }
  );
  io.observe(hero);

  window.addEventListener(
    "resize",
    () => {
      resize();
      paint();
    },
    { passive: true }
  );

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (visible) play();
  });

  hero.classList.add("has-liquid");
  resize();
  paint();
})();

