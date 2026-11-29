export function initHigoCanvas() {
  (() => {
    const doc = document;
    const root = doc.documentElement;
    const hero = doc.querySelector("[data-hero]");
    const stage = doc.querySelector("[data-stage]");
    const canvas = doc.querySelector("[data-scene]");
    const spine = doc.querySelector("[data-spine]");
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    if (!hero || !stage || !spine || !ctx) return;
    root.classList.add("has-scene");

    const moving = root.classList.contains("motion");
    const nav = doc.querySelector("[data-nav]");
    const stone = stage.querySelector(".hero-stone");
    const plant = stone.querySelector(".plant");
    const heroCopy = stage.querySelector(".hero-copy");
    const actions = stage.querySelector(".hero-actions");
    const forWho = stage.querySelector(".for-who");
    const autoBox = spine.querySelector(".auto");
    const autoArt = spine.querySelector(".auto-art");

    const TAU = Math.PI * 2;
    const NEAR = 0.05;
    const DASH = 0.375;
    const DASH_P = 0.9375;
    const BLOCK = 0.15625;
    const BLOCK_P = 0.3125;

    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, v) => {
      const t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const sine = (t) => (1 - Math.cos(Math.PI * t)) / 2;
    const out3 = (t) => 1 - Math.pow(1 - t, 3);
    const inOut = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
    const mod = (a, n) => ((a % n) + n) % n;
    const num = (el, name) =>
      parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
    const seeded = (start) => {
      let seed = start;
      return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };

    // Palette. Distant things are mixed toward the haze at the horizon.
    const hex = (value) => [
      parseInt(value.slice(1, 3), 16),
      parseInt(value.slice(3, 5), 16),
      parseInt(value.slice(5, 7), 16),
    ];
    const HAZE = hex("#eee6d1");
    const tone = (color, fog) =>
      "rgb(" +
      Math.round(lerp(color[0], HAZE[0], fog)) +
      "," +
      Math.round(lerp(color[1], HAZE[1], fog)) +
      "," +
      Math.round(lerp(color[2], HAZE[2], fog)) +
      ")";
    const INK = "#1b1914";
    const ASPHALT = "#2b2a26";
    const PAINT = "#f4f1e8";
    const YELLOW = "#f5b800";
    const GROUND = "#ece2cc";
    const SHOULDER = "#e3d4b4";
    const LEAF = hex("#97a275");
    const LEAF_DARK = hex("#727e56");
    const TRUNK = hex("#6b5b47");
    const WASH = hex("#f4f1e8");
    const POLE = hex("#a39b8b");
    const STONE_FACE = hex("#fbf9f4");
    const STONE_SIDE = hex("#d9cfbc");
    const STONE_CAP = hex("#f5b800");
    const STONE_CAP_SIDE = hex("#c99700");
    const FIELDS = [
      "#e6d7b6",
      "#ded6b2",
      "#e9dcbe",
      "#d8d3ab",
      "#e3d1ad",
      "#dbd9b7",
    ];

    // Things that do not depend on the viewport.
    const world = seeded(11);
    const fields = [];
    [-1, 1].forEach((side) => {
      let x = 0.66;
      while (x < 36) {
        const width = 1.1 + world() * 3 + x * 0.14;
        let z = -40;
        while (z < 210) {
          const length = 2.4 + world() * 6.5;
          if (world() < 0.55) {
            fields.push({
              x0: side < 0 ? -(x + width) : x,
              x1: side < 0 ? -x : x + width,
              z0: z,
              z1: z + length,
              color: FIELDS[Math.floor(world() * FIELDS.length)],
            });
          }
          z += length;
        }
        x += width;
      }
    });
    const mesas = (count, low, high) => {
      const list = [];
      for (let i = 0; i < count; i += 1) {
        list.push({
          c: -2.2 + world() * 4.4,
          w: 0.05 + world() * 0.26,
          h: low + world() * (high - low),
          s: 0.012 + world() * 0.03,
        });
      }
      return list;
    };
    const farHills = mesas(18, 0.012, 0.036);
    const nearHills = mesas(12, 0.005, 0.017);
    const ridge = (list, a) => {
      let top = 0;
      for (let i = 0; i < list.length; i += 1) {
        const m = list[i];
        const v = m.h * clamp((m.w + m.s - Math.abs(a - m.c)) / m.s, 0, 1);
        if (v > top) top = v;
      }
      return top;
    };
    const clouds = [
      { a: -0.95, el: 0.2, w: 0.2, h: 0.009, v: 0.0016 },
      { a: 0.32, el: 0.27, w: 0.3, h: 0.011, v: 0.0011 },
      { a: 1.05, el: 0.14, w: 0.16, h: 0.008, v: 0.0019 },
      { a: -0.25, el: 0.36, w: 0.12, h: 0.007, v: 0.0013 },
    ];
    const birds = [
      { a: 0.42, el: 0.2, r: 0.028, v: 0.42, phase: 0 },
      { a: 0.47, el: 0.23, r: 0.02, v: -0.36, phase: 2 },
    ];

    // Camera and projection.
    const cam = { c: 1, h: 1, pitch: 0, s: 0, sx0: 0, sy0: 0, x: 0, z: 0 };
    let W = 1;
    let H = 1;
    let f = 1;
    const toCam = (x, y, z) => {
      const dy = y - cam.h;
      const dz = z - cam.z;
      return [x - cam.x, dy * cam.c + dz * cam.s, dz * cam.c - dy * cam.s];
    };
    const proj = (q) => [
      cam.sx0 + (f * q[0]) / q[2],
      cam.sy0 - (f * q[1]) / q[2],
      q[2],
    ];
    const at = (x, y, z) => {
      const q = toCam(x, y, z);
      return q[2] > NEAR ? proj(q) : null;
    };
    const groundZ = (y) => {
      const yc = -(y - cam.sy0) / f;
      const dy = yc * cam.c - cam.s;
      const dz = yc * cam.s + cam.c;
      return dy < -1e-6 ? cam.z + (-cam.h / dy) * dz : 1e4;
    };
    // Build a canvas path for a world polygon, clipped at the near plane.
    const shape = (points) => {
      const cams = points.map((w) => toCam(w[0], w[1], w[2]));
      const kept = [];
      for (let i = 0; i < cams.length; i += 1) {
        const a = cams[i];
        const b = cams[(i + 1) % cams.length];
        const aIn = a[2] >= NEAR;
        if (aIn) kept.push(a);
        if (aIn !== b[2] >= NEAR) {
          const t = (NEAR - a[2]) / (b[2] - a[2]);
          kept.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]);
        }
      }
      if (kept.length < 3) return false;
      ctx.beginPath();
      kept.forEach((q, i) => {
        const p = proj(q);
        if (i) ctx.lineTo(p[0], p[1]);
        else ctx.moveTo(p[0], p[1]);
      });
      ctx.closePath();
      return true;
    };
    const fillShape = (points, color) => {
      if (!shape(points)) return;
      ctx.fillStyle = color;
      ctx.fill();
    };
    const ground = (x0, x1, z0, z1, color) =>
      fillShape(
        [
          [x0, 0, z0],
          [x1, 0, z0],
          [x1, 0, z1],
          [x0, 0, z1],
        ],
        color
      );
    // A box drawn with only the faces the camera can see.
    const face = (points, color) => {
      if (!shape(points)) return;
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.6;
      ctx.fill();
      ctx.stroke();
    };
    const box = (x0, x1, y0, y1, z0, z1, colors) => {
      if (cam.z < z0) {
        face(
          [
            [x0, y0, z0],
            [x1, y0, z0],
            [x1, y1, z0],
            [x0, y1, z0],
          ],
          colors[0]
        );
      }
      if (cam.x < x0 || cam.x > x1) {
        const x = cam.x < x0 ? x0 : x1;
        face(
          [
            [x, y0, z0],
            [x, y0, z1],
            [x, y1, z1],
            [x, y1, z0],
          ],
          colors[1]
        );
      }
      if (cam.h > y1) {
        face(
          [
            [x0, y1, z0],
            [x1, y1, z0],
            [x1, y1, z1],
            [x0, y1, z1],
          ],
          colors[2]
        );
      }
    };
    const line = (a, b) => {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };
    const blob = (x, y, rx, ry) => {
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(rx, 0.3), Math.max(ry, 0.3), 0, 0, TAU);
      ctx.fill();
    };

    // Layout: everything measured from the page so the final frame matches it.
    const L = {};
    let trees = [];
    let poles = [];
    let minis = [];
    let crane = false;
    let craneLen = 1;
    const art = new Image();
    // On phones the stone is pinned to the road from below while the copy grows
    // down from the top, so on short or narrow screens they meet. Sink the
    // stone below the button, keep it clear of the line beside it, and shrink
    // it into whatever room is left above the bottom edge.
    const fitStone = () => {
      stone.style.width = "";
      stone.style.bottom = "";
      stone.classList.remove("is-tight");
      if (!heroCopy || !actions || W >= 760) return;
      const gap = 14;
      const edge = 12;
      const below =
        heroCopy.offsetTop + actions.offsetTop + actions.offsetHeight + gap;
      const forBottom = forWho
        ? heroCopy.offsetTop + forWho.offsetTop + forWho.offsetHeight
        : 0;
      // Where the line's words end, not its box: the box runs a little past.
      let side = 0;
      if (forWho) {
        const words = doc.createRange();
        words.selectNodeContents(forWho);
        side =
          words.getBoundingClientRect().right -
          stage.getBoundingClientRect().left +
          gap;
      }
      // Already clear of the button sideways (wider screens): leave it be.
      const cta = actions.querySelector(".cta") || actions;
      if (
        stone.offsetLeft >=
        heroCopy.offsetLeft + cta.offsetLeft + cta.offsetWidth + gap
      )
        return;
      const right = W - stone.offsetLeft - stone.offsetWidth;
      const sink = (top) => {
        if (stone.offsetTop < top)
          stone.style.bottom =
            Math.max(edge, H - top - stone.offsetHeight) + "px";
      };
      const shrinkTo = (w, min) => {
        if (w < stone.offsetWidth)
          stone.style.width = Math.max(min, Math.floor(w)) + "px";
      };
      // Fit under a given line: drop the hint, then shrink, if it is too tall.
      const fitUnder = (top, min) => {
        const room = H - edge - top;
        if (stone.offsetHeight > room) stone.classList.add("is-tight");
        if (stone.offsetHeight > room)
          shrinkTo((stone.offsetWidth * room) / stone.offsetHeight, min);
        sink(top);
      };
      const besideLine = () =>
        stone.offsetTop < forBottom && stone.offsetLeft < side;
      fitUnder(below, 84);
      // Still level with the line under the button: narrow it to fit beside.
      if (besideLine()) {
        shrinkTo(W - right - side, 84);
        sink(below);
      }
      // Too thin a screen to stand beside it at all: go under that line too,
      // smaller if that is what it takes.
      if (besideLine()) fitUnder(forBottom + gap, 60);
    };

    const layout = () => {
      crane = moving && innerHeight >= 560;
      root.classList.toggle("crane", crane);
      W = stage.clientWidth;
      H = stage.clientHeight;
      fitStone();
      craneLen = Math.max(1, hero.offsetHeight - H);
      let dpr = Math.min(devicePixelRatio || 1, 2);
      if (W * H * dpr * dpr > 5200000) dpr = Math.sqrt(5200000 / (W * H));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      f = Math.max(H, W * 0.62) * 0.95;

      // Opening camera: the road vanishes at (vx, yh) and passes just left of
      // the milestone, which stands on the shoulder in the foreground.
      const yh = H * num(hero, "--horizon");
      const vx = W * num(hero, "--vanish");
      const nearW = W * num(hero, "--road-near");
      const pw = plant.offsetWidth;
      const ph = plant.offsetHeight;
      const left = stone.offsetLeft + plant.offsetLeft;
      const sx = left + pw / 2;
      const sy = stone.offsetTop + plant.offsetTop + ph;
      // The road clears the stone and its hint, with a strip of shoulder.
      const hint = stone.querySelector("[data-hint]");
      const low =
        hint && hint.offsetHeight
          ? stone.offsetTop + hint.offsetTop + hint.offsetHeight
          : sy;
      const ts = clamp((low - yh) / (H - yh), 0.12, 1);
      const clear = left - Math.max(10, pw * 0.05);
      const bx = vx + (clear - vx - (nearW * ts) / 2) / ts;
      L.yh = yh;
      L.vx = vx;
      L.h0 = (H - yh) / nearW;
      L.cx0 = ((vx - bx) * L.h0) / (H - yh);
      const zS = (f * L.h0) / Math.max(sy - yh, 1);
      L.stone = {
        a: (ph * zS) / f,
        bx: sx,
        by: sy,
        ph: ph,
        w: (pw * 0.91 * zS) / f,
        x: L.cx0 + ((sx - vx) * zS) / f,
        z: zS,
      };
      stone.style.transformOrigin =
        plant.offsetLeft + pw / 2 + "px " + (plant.offsetTop + ph) + "px";

      // Closing camera: straight down, the road exactly the spine's width.
      const lane = spine.getBoundingClientRect();
      const road = lane.width;
      const kerb = num(spine, "--kerb");
      const inset = num(spine, "--edge-inset");
      L.road = road;
      L.kerb = kerb / road;
      L.e0 = (kerb + inset - 1) / road;
      L.ew = 2 / road;
      L.cw = 3 / road;
      L.h1 = f / road;
      L.sy1 = H / 2;
      L.cx1 = ((vx - (lane.left + road / 2)) * L.h1) / f;
      // The route overlaps the end of the crane, so the spine's top sits
      // wherever the page puts it once the stage lets go; lock paint there.
      const heroTop = hero.getBoundingClientRect().top;
      const yS = crane ? lane.top - heroTop - craneLen : H;
      const half = (H - L.sy1) / road;
      L.zc1 = zS + half + 0.9;
      L.O = L.zc1 - (yS - L.sy1) / road;

      // The auto lands where the sticky spine auto sits.
      const aw = autoBox.clientWidth;
      const ah = (aw * 132) / 40;
      const css = getComputedStyle(autoBox);
      const ay = parseFloat(css.top) + parseFloat(css.paddingTop);
      L.S = aw / road;
      L.ax = (autoBox.offsetLeft + aw / 2 - road / 2) / road;
      L.ahU = ah / road;
      L.za1 = L.zc1 + (L.sy1 - ay - 0.265 * ah) / road;
      L.zStop = L.za1 + 1.9;
      if (!art.src && autoArt) {
        const copy = autoArt.cloneNode(true);
        copy.setAttribute("width", "160");
        copy.setAttribute("height", "528");
        art.src =
          "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(new XMLSerializer().serializeToString(copy));
      }

      // Roadside: trees, poles and small milestones, kept clear of the stone.
      const rand = seeded(5);
      trees = [];
      const tree = (x, z, r) =>
        trees.push({ flat: rand() < 0.35, r: r, trunk: r * 1.25, x: x, z: z });
      // Trees stay out from behind the headline copy at the horizon.
      const copy = stage.querySelector(".hero-copy");
      const blocks = copy
        ? Array.from(copy.children).map((el) => [
            el.offsetLeft - 12,
            el.offsetTop - 8,
            el.offsetLeft + el.offsetWidth + 12,
            el.offsetTop + el.offsetHeight + 8,
          ])
        : [];
      const behindCopy = (x, z, r) => {
        const sx = vx + (f * (x - L.cx0)) / z;
        const rp = (f * r * 1.4) / z;
        const top = yh - (f * (r * 2.8 - L.h0)) / z;
        const base = yh + (f * L.h0) / z;
        return blocks.some(
          (b) => sx + rp > b[0] && sx - rp < b[2] && top < b[3] && base > b[1]
        );
      };
      for (let z = zS + 5; z < 80; z += 4 + rand() * 7) {
        tree(2.5 + rand() * 4.5, z, 0.3 + rand() * 0.2);
      }
      for (let z = 22; z < 90; z += 6 + rand() * 9) {
        const x = -2.6 - rand() * 4;
        const r = 0.26 + rand() * 0.18;
        if (!behindCopy(x, z, r)) tree(x, z, r);
      }
      for (let i = 0; i < 80; i += 1) {
        const side = rand() < 0.5 ? -1 : 1;
        const x = side * (1.6 + rand() * 26);
        const z = 48 + rand() * 130;
        const r = 0.35 + rand() * 0.4;
        if (!behindCopy(x, z, r)) tree(x, z, r);
      }
      poles = [];
      for (let z = zS + 3.2; z < 170; z += 10) poles.push({ x: 1.95, z: z });
      minis = [];
      for (let z = zS + 3.6; z < 130; z += 6.5) minis.push({ x: 0.72, z: z });
    };

    // Scroll progress through the crane, and pointer lean on desktop.
    const progress = () =>
      crane ? clamp(-hero.getBoundingClientRect().top / craneLen, 0, 1) : 0;

    // The camera follows the scroll with a short ease, so a quick flick
    // swings the crane instead of jumping it. It never trails by more than a
    // fifth of the shot. Past the end of the crane the stage scrolls away and
    // the spine is waiting on the camera to land, so it catches up fast there.
    let camQ = 0;
    let lastNow = 0;
    const follow = (target, now) => {
      const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 1;
      lastNow = now;
      const end = target >= 1;
      camQ += (target - camQ) * (1 - Math.exp(-dt / (end ? 0.05 : 0.16)));
      camQ = clamp(camQ, target - 0.2, target + 0.2);
      if (Math.abs(target - camQ) < (end ? 0.01 : 0.002)) camQ = target;
      return camQ;
    };

    // Stopping part-way through the crane leaves the camera tilted over an
    // empty field. When the scroll comes to rest there, carry it on to the
    // nearer end in the direction the reader was going.
    let lastY = scrollY;
    let heading = 0;
    let idle = 0;
    let touching = false;
    let glide = 0;
    const stopGlide = () => {
      cancelAnimationFrame(glide);
      glide = 0;
    };
    const settle = () => {
      if (!crane || touching || glide) return;
      const p = progress();
      if (p <= 0.01 || p >= 0.99) return;
      const toEnd = heading >= 0 ? p > 0.12 : p > 0.88;
      const from = scrollY;
      const to = from + ((toEnd ? 1 : 0) - p) * craneLen;
      const ms = 380 + Math.abs(to - from) * 0.35;
      let began = 0;
      const step = (now) => {
        if (!began) began = now;
        const k = Math.min(1, (now - began) / ms);
        scrollTo({ top: lerp(from, to, inOut(k)), behavior: "instant" });
        glide = k < 1 ? requestAnimationFrame(step) : 0;
      };
      glide = requestAnimationFrame(step);
    };
    if (moving) {
      addEventListener(
        "scroll",
        () => {
          const y = scrollY;
          if (y !== lastY) heading = y > lastY ? 1 : -1;
          lastY = y;
          clearTimeout(idle);
          if (!glide) idle = setTimeout(settle, 180);
        },
        { passive: true }
      );
      addEventListener(
        "touchstart",
        () => {
          touching = true;
          stopGlide();
        },
        { passive: true }
      );
      const lift = () => {
        touching = false;
        clearTimeout(idle);
        idle = setTimeout(settle, 180);
      };
      addEventListener("touchend", lift, { passive: true });
      addEventListener("touchcancel", lift, { passive: true });
      addEventListener("wheel", stopGlide, { passive: true });
      addEventListener("keydown", stopGlide);
    }
    const lean = { x: 0, y: 0 };
    const aim = { x: 0, y: 0 };
    if (moving && matchMedia("(pointer: fine)").matches) {
      stage.addEventListener("pointermove", (event) => {
        if (event.buttons) return;
        aim.x = event.clientX / W - 0.5;
        aim.y = event.clientY / H - 0.5;
      });
      stage.addEventListener("pointerleave", () => {
        aim.x = 0;
        aim.y = 0;
      });
    }
    const setCam = (q) => {
      const u = sine(q);
      const free = 1 - u;
      cam.pitch = (Math.PI / 2) * sine(clamp(q * 1.1, 0, 1));
      cam.s = Math.sin(cam.pitch);
      cam.c = Math.cos(cam.pitch);
      // Rise first, travel later: the milestone sinks out the bottom of the
      // shot at its own size instead of rushing the lens.
      const rise = 1 - Math.pow(1 - q, 4);
      cam.h = L.h0 * Math.pow(L.h1 / L.h0, rise) * (1 - lean.y * 0.1 * free);
      cam.z = L.zc1 * Math.pow(u, 1.2);
      cam.x = lerp(L.cx0, L.cx1, u) + lean.x * 0.08 * free;
      cam.sx0 = L.vx;
      cam.sy0 = lerp(L.yh, L.sy1, u);
    };
    const skyY = (el) => cam.sy0 - f * Math.tan(Math.min(cam.pitch + el, 1.5));

    // Sky: graded to the horizon, a low sun over the vanishing point, clouds,
    // two kites circling, and flat-topped hills.
    const drawSky = (hy, t) => {
      const sky = ctx.createLinearGradient(0, hy - H, 0, hy);
      sky.addColorStop(0, "#b7ced6");
      sky.addColorStop(0.62, "#d6e3e6");
      sky.addColorStop(1, "#f1e8d2");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hy);
      [
        [farHills, "#cad7d3"],
        [nearHills, "#b9c8c0"],
      ].forEach((layer) => {
        ctx.fillStyle = layer[1];
        ctx.beginPath();
        ctx.moveTo(-4, hy + 2);
        for (let x = -4; x <= W + 4; x += 3) {
          ctx.lineTo(x, skyY(ridge(layer[0], (x - cam.sx0) / f)));
        }
        ctx.lineTo(W + 4, hy + 2);
        ctx.closePath();
        ctx.fill();
      });
      const sunY = skyY(0.03);
      const glow = ctx.createRadialGradient(
        cam.sx0,
        sunY,
        0,
        cam.sx0,
        sunY,
        f * 0.8
      );
      glow.addColorStop(0, "rgba(255,249,230,1)");
      glow.addColorStop(0.035, "rgba(255,246,222,0.95)");
      glow.addColorStop(0.09, "rgba(255,240,206,0.5)");
      glow.addColorStop(0.4, "rgba(255,236,196,0.16)");
      glow.addColorStop(1, "rgba(255,236,196,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, hy);
      clouds.forEach((cloud) => {
        const a = mod(cloud.a + t * cloud.v + 2.4, 4.8) - 2.4;
        const x = cam.sx0 + f * a;
        const y = skyY(cloud.el);
        const w = f * cloud.w;
        const h = f * cloud.h;
        ctx.fillStyle = "rgba(255,253,246,0.42)";
        blob(x, y, w, h);
        blob(x + w * 0.22, y - h * 0.8, w * 0.5, h * 0.9);
        blob(x - w * 0.3, y + h * 0.2, w * 0.45, h * 0.7);
      });
      ctx.strokeStyle = "rgba(43,42,38,0.55)";
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      birds.forEach((bird) => {
        const turn = bird.phase + t * bird.v;
        const x = cam.sx0 + f * (bird.a + Math.cos(turn) * bird.r);
        const y = skyY(bird.el + Math.sin(turn) * bird.r * 0.35);
        const span = Math.max(2.5, f * 0.0055);
        const flap = Math.sin(t * 2.2 + bird.phase) * span * 0.25;
        ctx.beginPath();
        ctx.moveTo(x - span, y - span * 0.3 + flap);
        ctx.quadraticCurveTo(x - span * 0.4, y - span * 0.5, x, y);
        ctx.quadraticCurveTo(
          x + span * 0.4,
          y - span * 0.5,
          x + span,
          y - span * 0.3 + flap
        );
        ctx.stroke();
      });
    };

    // How far the road has been laid during the opening, in world z.
    const laid = (ti, hy) => {
      if (!moving) return 1e4;
      const k = clamp((ti - 0.05) / 1.45, 0, 1);
      if (k >= 1) return 1e4;
      return groundZ(lerp(H + 4, Math.max(hy, -2) + 0.5, inOut(k)));
    };

    // Road, with paint phase-locked to the spine's CSS patterns.
    const stripes = (zA, zB, size, period, minPx, fill) => {
      const near = Math.ceil((L.O - zA) / period);
      const far = Math.floor((L.O - zB) / period);
      for (let k = near; k >= far; k -= 1) {
        const z1 = Math.min(L.O - k * period, zB);
        const z0 = Math.max(z1 - size, zA);
        if (z1 > z0) {
          const a = at(0, 0, z0);
          const b = at(0, 0, z1);
          if (a && b && Math.abs(a[1] - b[1]) < minPx && z0 > cam.z) {
            return z0;
          }
          fill(z0, z1);
        }
      }
      return zB;
    };
    const drawRoad = (zA, zB) => {
      if (zB <= zA) return;
      const k = L.kerb;
      ground(-0.5, 0.5, zA, zB, ASPHALT);
      ground(-0.5, -0.5 + k, zA, zB, INK);
      ground(0.5 - k, 0.5, zA, zB, INK);
      const kerbEnd = stripes(zA, zB, BLOCK, BLOCK_P, 1.8, (z0, z1) => {
        ground(-0.5, -0.5 + k, z0, z1, YELLOW);
        ground(0.5 - k, 0.5, z0, z1, YELLOW);
      });
      if (kerbEnd < zB) {
        ctx.globalAlpha = 0.5;
        ground(-0.5, -0.5 + k, kerbEnd, zB, YELLOW);
        ground(0.5 - k, 0.5, kerbEnd, zB, YELLOW);
        ctx.globalAlpha = 1;
      }
      ground(-0.5 + L.e0, -0.5 + L.e0 + L.ew, zA, zB, PAINT);
      ground(0.5 - L.e0 - L.ew, 0.5 - L.e0, zA, zB, PAINT);
      const c = L.cw / 2;
      const dashEnd = stripes(zA, zB, DASH, DASH_P, 1.2, (z0, z1) =>
        ground(-c, c, z0, z1, PAINT)
      );
      if (dashEnd < zB) {
        ctx.globalAlpha = 0.42;
        ground(-c, c, dashEnd, zB, PAINT);
        ctx.globalAlpha = 1;
      }
    };

    // Ground shadows: the sun sits at the vanishing point, so every shadow
    // runs straight back toward the camera.
    const shadowColor = "rgba(104,82,44,0.13)";
    const treeShadow = (tr, grow) => {
      const len = (tr.trunk + tr.r * 2) * 1.5 * grow;
      const r = tr.r * (tr.flat ? 1.4 : 1) * grow;
      fillShape(
        [
          [tr.x - 0.05, 0, tr.z],
          [tr.x + 0.05, 0, tr.z],
          [tr.x + r, 0, tr.z - len * 0.62],
          [tr.x + r * 0.4, 0, tr.z - len],
          [tr.x - r * 0.4, 0, tr.z - len],
          [tr.x - r, 0, tr.z - len * 0.62],
        ],
        shadowColor
      );
    };
    const stoneShadow = (alpha) => {
      const st = L.stone;
      const h = st.w / 2;
      const len = st.a * 0.5;
      const a = at(st.x, 0, st.z);
      const b = at(st.x, 0, st.z - len);
      if (!a || !b) return;
      if (
        !shape([
          [st.x - h, 0, st.z],
          [st.x + h, 0, st.z],
          [st.x + h * 0.95, 0, st.z - len],
          [st.x - h * 0.55, 0, st.z - len],
        ])
      ) {
        return;
      }
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, "rgba(90,68,32," + 0.2 * alpha + ")");
      g.addColorStop(1, "rgba(90,68,32,0)");
      ctx.fillStyle = g;
      ctx.fill();
    };

    // Sprites, drawn far to near.
    const fogAt = (zc) =>
      clamp((zc - 6) / 150, 0, 0.82) * (1 - smooth(0.15, 0.6, cam.s));
    const drawTree = (tr, grow, fog) => {
      const top = tr.trunk * grow;
      const r = tr.r * grow;
      const b = at(tr.x, 0, tr.z);
      const c = at(tr.x, top + r * 0.55, tr.z);
      const w = at(tr.x, top * 0.42, tr.z);
      if (!b || !c || !w) return;
      const rp = (f * r) / c[2];
      if (rp < 0.35) return;
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(0.7, (f * tr.r * 0.16) / b[2]);
      ctx.strokeStyle = tone(TRUNK, fog);
      line(b, c);
      ctx.strokeStyle = tone(WASH, fog * 0.8);
      line(b, w);
      const rx = tr.flat ? rp * 1.55 : rp;
      const ry = tr.flat ? rx * lerp(0.34, 1, cam.s) : rp;
      ctx.fillStyle = tone(LEAF_DARK, fog);
      blob(c[0], c[1], rx, ry);
      ctx.fillStyle = tone(LEAF, fog);
      blob(c[0] - rx * 0.12, c[1] - ry * 0.24, rx * 0.78, ry * 0.68);
    };
    const drawPole = (pl, grow, fog) => {
      const top = 1.35 * grow;
      const b = at(pl.x, 0, pl.z);
      const t = at(pl.x, top, pl.z);
      if (!b || !t) return;
      ctx.lineCap = "butt";
      ctx.strokeStyle = tone(POLE, fog);
      ctx.lineWidth = Math.max(0.6, (f * 0.03) / b[2]);
      line(b, t);
      const l = at(pl.x - 0.2, top * 0.96, pl.z);
      const r = at(pl.x + 0.2, top * 0.96, pl.z);
      if (!l || !r) return;
      ctx.lineWidth = Math.max(0.5, (f * 0.022) / b[2]);
      line(l, r);
    };
    const drawWires = (reach) => {
      ctx.strokeStyle = "rgba(61,57,47,0.34)";
      ctx.lineWidth = 0.8;
      for (let i = 0; i < poles.length - 1; i += 1) {
        const a = poles[i];
        const b = poles[i + 1];
        if (b.z > reach) break;
        for (let side = -1; side <= 1; side += 2) {
          const dx = side * 0.18;
          const p0 = at(a.x + dx, 1.3, a.z);
          const p1 = at(b.x + dx, 1.3, b.z);
          const m = at(a.x + dx, 1.13, (a.z + b.z) / 2);
          if (p0 && p1 && m) {
            ctx.beginPath();
            ctx.moveTo(p0[0], p0[1]);
            ctx.quadraticCurveTo(
              2 * m[0] - (p0[0] + p1[0]) / 2,
              2 * m[1] - (p0[1] + p1[1]) / 2,
              p1[0],
              p1[1]
            );
            ctx.stroke();
          }
        }
      }
    };
    const drawMini = (m, grow, fog) => {
      const top = 0.1 * grow;
      const x0 = m.x - 0.035;
      const x1 = m.x + 0.035;
      const z0 = m.z - 0.016;
      const z1 = m.z + 0.016;
      const front = tone(STONE_FACE, fog);
      const side = tone(STONE_SIDE, fog);
      const cap = tone(STONE_CAP, fog);
      box(x0, x1, 0, top * 0.7, z0, z1, [front, side, front]);
      box(x0, x1, top * 0.7, top, z0, z1, [
        cap,
        tone(STONE_CAP_SIDE, fog),
        cap,
      ]);
    };

    // The auto: a small box model until the camera looks straight down, then
    // the same drawing the page uses.
    const autoGround = (za, alpha) => {
      const S = L.S;
      const x = L.ax;
      ctx.globalAlpha = alpha * 0.24;
      fillShape(
        [
          [x - 0.48 * S, 0, za - 0.86 * S],
          [x + 0.48 * S, 0, za - 0.86 * S],
          [x + 0.54 * S, 0, za + 0.84 * S],
          [x - 0.54 * S, 0, za + 0.84 * S],
        ],
        INK
      );
      ctx.globalAlpha = alpha;
      const a = at(x, 0, za - 0.72 * S);
      const b = at(x, 0, za - 2.42 * S);
      if (
        a &&
        b &&
        shape([
          [x, 0, za - 0.72 * S],
          [x + 0.4 * S, 0, za - 2.42 * S],
          [x - 0.4 * S, 0, za - 2.42 * S],
        ])
      ) {
        const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
        g.addColorStop(0, "rgba(255,246,214,0.55)");
        g.addColorStop(1, "rgba(255,246,214,0)");
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const drawAuto = (za, lift, model, decal, fog) => {
      const S = L.S;
      const x = L.ax;
      const y = lift;
      if (model > 0.01) {
        ctx.globalAlpha = model;
        const wheel = tone(hex("#171510"), fog);
        const body = [
          tone(hex("#1b1914"), fog),
          tone(hex("#25231d"), fog),
          tone(hex("#33312b"), fog),
        ];
        const canopy = [
          tone(hex("#e8ae00"), fog),
          tone(hex("#d39d00"), fog),
          tone(hex("#f5b800"), fog),
        ];
        const wheels = [0.33, 0.65];
        box(
          x - 0.5 * S,
          x - 0.44 * S,
          0,
          0.3 * S,
          za + wheels[0] * S,
          za + wheels[1] * S,
          [wheel, wheel, wheel]
        );
        box(
          x + 0.44 * S,
          x + 0.5 * S,
          0,
          0.3 * S,
          za + wheels[0] * S,
          za + wheels[1] * S,
          [wheel, wheel, wheel]
        );
        box(
          x - 0.45 * S,
          x + 0.45 * S,
          0.14 * S + y,
          0.6 * S + y,
          za - 0.4 * S,
          za + 0.8 * S,
          body
        );
        box(
          x - 0.07 * S,
          x + 0.07 * S,
          0,
          0.26 * S,
          za - 0.78 * S,
          za - 0.56 * S,
          [wheel, wheel, wheel]
        );
        box(
          x - 0.3 * S,
          x + 0.3 * S,
          0.16 * S + y,
          0.56 * S + y,
          za - 0.82 * S,
          za - 0.4 * S,
          body
        );
        box(
          x - 0.42 * S,
          x + 0.42 * S,
          0.6 * S + y,
          1.18 * S + y,
          za - 0.15 * S,
          za + 0.75 * S,
          canopy
        );
        face(
          [
            [x - 0.36 * S, 0.6 * S + y, za - 0.43 * S],
            [x + 0.36 * S, 0.6 * S + y, za - 0.43 * S],
            [x + 0.38 * S, 1.1 * S + y, za - 0.16 * S],
            [x - 0.38 * S, 1.1 * S + y, za - 0.16 * S],
          ],
          tone(hex("#7c8f95"), fog)
        );
        const lamp = at(x, 0.42 * S + y, za - 0.83 * S);
        if (lamp) {
          const r = Math.max(0.9, (f * 0.07 * S) / lamp[2]);
          const halo = r * 10 * cam.c;
          if (halo > 1) {
            const g = ctx.createRadialGradient(
              lamp[0],
              lamp[1],
              0,
              lamp[0],
              lamp[1],
              halo
            );
            g.addColorStop(0, "rgba(255,248,226,0.95)");
            g.addColorStop(0.16, "rgba(255,232,160,0.42)");
            g.addColorStop(1, "rgba(255,232,160,0)");
            ctx.fillStyle = g;
            blob(lamp[0], lamp[1], halo, halo);
          }
          ctx.fillStyle = "#fff8e1";
          blob(lamp[0], lamp[1], r, r);
        }
      }
      if (decal > 0.01 && art.complete && art.naturalWidth) {
        const top = za + 0.265 * L.ahU;
        const a = at(x - S / 2, 0, top);
        const b = at(x + S / 2, 0, top - L.ahU);
        if (a && b) {
          ctx.globalAlpha = decal;
          ctx.drawImage(art, a[0], a[1], b[0] - a[0], b[1] - a[1]);
        }
      }
      ctx.globalAlpha = 1;
    };

    // The milestone stays a real button; it is moved to its world position.
    const placeStone = () => {
      const st = L.stone;
      const b = toCam(st.x, 0, st.z);
      const t = toCam(st.x, st.a, st.z);
      if (b[2] < NEAR || t[2] < NEAR) {
        stone.style.visibility = "hidden";
        return;
      }
      const B = proj(b);
      const T = proj(t);
      stone.style.visibility = "";
      stone.style.transform =
        "translate(" +
        (B[0] - st.bx).toFixed(2) +
        "px," +
        (B[1] - st.by).toFixed(2) +
        "px) scale(" +
        (st.z / b[2]).toFixed(4) +
        "," +
        ((B[1] - T[1]) / st.ph).toFixed(4) +
        ")";
    };

    const draw = (t, ti, q) => {
      const hy = skyY(0);
      const decor = 1 - smooth(0.42, 0.74, q);
      const lo = groundZ(H + 2);
      const hi = hy > -2 ? 1e4 : groundZ(-2);
      const reach = laid(ti, hy);
      ctx.globalAlpha = 1;
      ctx.fillStyle = GROUND;
      ctx.fillRect(0, 0, W, H);
      if (hy > 0) drawSky(hy, t);

      if (decor > 0.01) {
        const zMax = Math.min(hi, cam.z + 170);
        fields.forEach((field) => {
          if (field.z1 < lo - 2 || field.z0 > zMax) return;
          const depth = toCam((field.x0 + field.x1) / 2, 0, field.z0)[2];
          const a =
            decor *
            smooth(field.z0 - 2, field.z0 + 6, reach) *
            lerp(smooth(3, 14, depth), 1, cam.s);
          if (a <= 0.01) return;
          ctx.globalAlpha = a;
          ground(field.x0, field.x1, field.z0, field.z1, field.color);
        });
        ctx.globalAlpha = decor;
        const end = Math.min(reach, hi);
        ground(-0.64, -0.5, lo - 1, end, SHOULDER);
        ground(0.5, 0.64, lo - 1, end, SHOULDER);
        trees.forEach((tr) => {
          const grow = smooth(tr.z - 1, tr.z + 5, reach);
          if (grow > 0.02 && tr.z < cam.z + 60) treeShadow(tr, grow);
        });
        stoneShadow(decor * (moving ? smooth(0.7, 1.5, ti) : 1));
        ctx.globalAlpha = 1;
      }

      drawRoad(Math.max(lo - 1, cam.z - 40), Math.min(hi + 1, reach));

      const shake = moving ? Math.sin(t * 41) * 0.0022 * L.S : 0;
      const arrive = moving ? clamp((ti - 1.05) / 5.2, 0, 1) : 1;
      const idle = L.zStop + (64 - L.zStop) * (1 - out3(arrive));
      const za = lerp(idle, L.za1, sine(q));
      const decal = smooth(0.84, 0.985, q);
      const showAuto = q < 1 && (!moving || ti > 1.05) && za - 1 < reach;
      const appear = moving ? smooth(1.05, 1.7, ti) : 1;
      if (showAuto) autoGround(za, appear * (1 - decal));

      if (hy + H * 0.14 > 0) {
        const top = hy - f * 0.05;
        const bottom = hy + H * 0.14;
        const haze = ctx.createLinearGradient(0, top, 0, bottom);
        const peak = (hy - top) / (bottom - top);
        haze.addColorStop(0, "rgba(241,233,212,0)");
        haze.addColorStop(peak, "rgba(241,233,212,0.92)");
        haze.addColorStop(1, "rgba(241,233,212,0)");
        ctx.fillStyle = haze;
        ctx.fillRect(0, top, W, bottom - top);
      }

      const items = [];
      if (decor > 0.01) {
        ctx.globalAlpha = decor;
        drawWires(reach);
        trees.forEach((tr) => {
          const grow = smooth(tr.z - 1, tr.z + 5, reach);
          const d = toCam(tr.x, 0, tr.z)[2];
          if (grow > 0.02 && d > NEAR) items.push([d, 0, tr, grow]);
        });
        poles.forEach((pl) => {
          const grow = smooth(pl.z - 1, pl.z + 4, reach);
          const d = toCam(pl.x, 0, pl.z)[2];
          if (grow > 0.02 && d > NEAR) items.push([d, 1, pl, grow]);
        });
        minis.forEach((m) => {
          const grow = smooth(m.z - 0.5, m.z + 3, reach);
          const d = toCam(m.x, 0, m.z)[2];
          if (grow > 0.02 && d > NEAR && d < 70) items.push([d, 2, m, grow]);
        });
      }
      if (showAuto) items.push([toCam(L.ax, 0, za)[2], 3, null, 1]);
      items.sort((a, b) => b[0] - a[0]);
      items.forEach((item) => {
        const fog = fogAt(item[0]);
        ctx.globalAlpha = decor;
        if (item[1] === 0) drawTree(item[2], item[3], fog);
        else if (item[1] === 1) drawPole(item[2], item[3], fog);
        else if (item[1] === 2) drawMini(item[2], item[3], fog);
        else drawAuto(za, shake, appear * (1 - decal), appear * decal, fog);
      });
      ctx.globalAlpha = 1;
    };

    // Frame loop: runs while the hero is on screen.
    let visible = true;
    let frame = 0;
    let intro = 0;
    let settled = false;
    let deep = false;
    let done = false;
    let solid = false;
    const t0 = performance.now();
    const toggle = (name, on) => root.classList.toggle(name, on);
    const tick = (now) => {
      frame = 0;
      const target = progress();
      const q = moving ? follow(target, now) : target;
      // Arriving part-way down the page (restored scroll, a deep link) skips
      // the opening: the road is already laid and the auto already here.
      if (!intro && root.classList.contains("is-ready")) {
        intro = target > 0.02 ? now - 1e5 : now;
      }
      const t = (now - t0) / 1000;
      const ti = moving ? (intro ? (now - intro) / 1000 : 0) : 99;
      lean.x += (aim.x - lean.x) * 0.05;
      lean.y += (aim.y - lean.y) * 0.05;
      setCam(q);
      const still = q >= 1 && settled && ti > 7;
      if (!still) draw(t, ti, q);
      settled = q >= 1;
      placeStone();
      stage.style.setProperty("--crane", q.toFixed(4));
      stage.style.setProperty(
        "--lift",
        Math.min(L.yh - skyY(0), H * 1.5).toFixed(1) + "px"
      );
      if (deep !== q > 0.42) toggle("crane-deep", (deep = q > 0.42));
      if (done !== q >= 1) toggle("crane-done", (done = q >= 1));
      if (nav && solid !== (crane && q > 0.26)) {
        solid = crane && q > 0.26;
        nav.classList.toggle("is-deep", solid);
      }
      if (moving && visible) frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame) return;
      // Coming back after the loop paused: jump straight to where the page is.
      lastNow = 0;
      frame = requestAnimationFrame(tick);
    };

    layout();
    start();
    let resizing = 0;
    addEventListener("resize", () => {
      cancelAnimationFrame(resizing);
      resizing = requestAnimationFrame(() => {
        stone.style.transform = "";
        layout();
        settled = false;
        start();
      });
    });
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(() => {
        layout();
        settled = false;
        start();
      });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) start();
      }).observe(hero);
    }
  })();

}
