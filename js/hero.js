(() => {
  const canvas = document.getElementById("hero-canvas");
  const fallback = document.querySelector(".hero-fallback");
  const hero = document.getElementById("intro");
  if (!canvas || !hero) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    canvas.remove();
    return;
  }

  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    powerPreference: "low-power",
  });

  if (!gl) {
    canvas.remove();
    return;
  }

  if (fallback) fallback.style.display = "none";

  const vert = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const frag = `
    precision highp float;
    uniform vec2 u_res;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float smin(float a, float b, float k) {
      float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
      return mix(b, a, h) - k * h * (1.0 - h);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res.xy;
      float aspect = u_res.x / max(u_res.y, 1.0);
      vec2 p = vec2(uv.x * aspect, uv.y);

      float field = 8.0;
      field = smin(field, length(p - vec2(0.18 * aspect, 0.32)) - 0.38, 0.16);
      field = smin(field, length(p - vec2(0.84 * aspect, 0.78)) - 0.46, 0.2);
      field = smin(field, length(p - vec2(0.62 * aspect, 0.14)) - 0.2, 0.12);

      float blob = 1.0 - smoothstep(-0.01, 0.14, field);
      float grain = hash(gl_FragCoord.xy) * 0.04;
      float v = 0.06 + blob * 0.22 + grain + (1.0 - uv.y) * 0.05;

      vec3 c0 = vec3(0.086, 0.071, 0.055);
      vec3 c1 = vec3(0.165, 0.125, 0.090);
      vec3 col = mix(c0, c1, clamp(v, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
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
  if (!vs || !fs) return;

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
  const lowPower = navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4;

  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5);
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    const scale = window.innerWidth < 768 ? 0.75 : 1;
    canvas.width = Math.max(1, Math.floor(w * dpr * scale));
    canvas.height = Math.max(1, Math.floor(h * dpr * scale));
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  window.addEventListener("resize", draw, { passive: true });
  hero.classList.add("has-ink");
  draw();
})();
