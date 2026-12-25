/* ==========================================================================
   Opening Story 3D Animation (Three.js WebGL — 12 Seconds, POV)
   --------------------------------------------------------------------------
   เล่นหลังกดปุ่ม "เปิดของขวัญ" จากหน้าแรกใหม่ ก่อนเข้าสู่หน้าเริ่มภารกิจ 10 ด่าน:
     0.0 -  4.0s : เปิดกล่องของขวัญกลางห้องอุ่น -> ตั๋วสีทองเรืองแสงลอยขึ้นแล้วพุ่งออกหน้าต่าง
     4.0 -  8.0s : กล้องลอยตามแสงสีทองผ่านหมู่บ้านคริสต์มาสยามค่ำคืน แสงแตกเป็นลูกแก้ว 10 ดวง
     8.0 - 12.0s : ลูกแก้ว 10 ดวงหมุนวนรอบต้นคริสต์มาสกลางลานหิมะ สว่างวาบเชื่อมเข้าหน้าเริ่มภารกิจ
   ========================================================================== */

(() => {
  "use strict";

  const DURATION = 12.0;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const rangeT = (t, t0, t1) => smooth((t - t0) / Math.max(0.0001, t1 - t0));

  const STORY_CAPTIONS = [
    { start: 0.25, end: 3.9, text: "คืนคริสต์มาสนี้ ถึงเราจะยังไม่ได้เจอกัน... แต่มีของขวัญพิเศษตั้งใจเตรียมไว้ให้แบมนะ ✨" },
    { start: 4.15, end: 7.9, text: "เอ๊ะ! ตั๋วแลกของขวัญวันจันทร์นี้... แตกเป็นแสงปริศนา 10 ดวง ลอยไปซ่อนในหมู่บ้านคริสต์มาสซะแล้ว! ❄️🏘️" },
    { start: 8.15, end: 11.75, text: "มาตะลุยภารกิจทั้ง 10 ด่าน เพื่อปลดล็อกตั๋วแลกของขวัญวันจันทร์ที่ 28 ธันวาคมนี้กันนะแบม! 🎄🎟️" },
  ];

  // เสียงประกอบฉากเล่าเรื่องเปิดกล่อง (หยุดทันที 100% เมื่อจบหรือกดข้าม)
  function createStoryAudio(isSoundEnabledFn) {
    let ctx = null;
    const nodes = new Set();
    const fired = new Set();

    function getCtx() {
      if (typeof isSoundEnabledFn === "function" && !isSoundEnabledFn()) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }

    function track(node) {
      nodes.add(node);
      node.onended = () => nodes.delete(node);
    }

    function tone(freq, dur, { type = "sine", vol = 0.16, delay = 0, slideTo = null } = {}) {
      const c = getCtx();
      if (!c || !freq) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      track(osc);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    }

    function noise(dur, { vol = 0.12, lp = 1100, delay = 0 } = {}) {
      const c = getCtx();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const lpf = c.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = lp;
      const g = c.createGain();
      const t0 = c.currentTime + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.06, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(lpf);
      lpf.connect(g);
      g.connect(c.destination);
      track(src);
      src.start(t0);
      src.stop(t0 + dur + 0.04);
    }

    function once(key, fn) {
      if (fired.has(key)) return;
      fired.add(key);
      fn();
    }

    function updateCues(t) {
      if (t >= 0.7) {
        once("lidPop", () => {
          tone(360, 0.15, { type: "triangle", vol: 0.2, slideTo: 620 });
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            tone(f, 0.55, { type: "sine", vol: 0.13, delay: 0.12 + i * 0.09 });
          });
        });
      }
      if (t >= 3.2) {
        once("zipOut", () => {
          noise(0.65, { vol: 0.11, lp: 1350 });
          tone(660, 0.48, { type: "sine", vol: 0.15, slideTo: 1320 });
        });
      }
      if (t >= 6.0) {
        once("split10", () => {
          [783.99, 880, 987.77, 1046.5, 1174.66, 1318.5].forEach((f, i) => {
            tone(f, 0.36, { type: "triangle", vol: 0.11, delay: i * 0.06 });
          });
        });
      }
      if (t >= 9.6) {
        once("finaleChord", () => {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            tone(f, 1.1, { type: "sine", vol: 0.13, delay: i * 0.08 });
          });
        });
      }
    }

    function stopAll() {
      fired.clear();
      nodes.forEach((n) => {
        try { n.stop(0); n.disconnect(); } catch (_e) { /* noop */ }
      });
      nodes.clear();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    }

    return { updateCues, stopAll };
  }

  function createGlowTex(THREE, c0, c1) {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 96;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(48, 48, 4, 48, 48, 46);
    gr.addColorStop(0, c0);
    gr.addColorStop(0.42, c1);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    return new THREE.CanvasTexture(c);
  }

  function buildGiftBox3D(THREE) {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0x9f2736, roughness: 0.46 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xb93444, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4cc72,
      metalness: 0.45,
      roughness: 0.3,
      emissive: 0x452d05,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.76), redMat);
    body.position.y = 0.29;
    const rv1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.59, 0.78), goldMat);
    rv1.position.y = 0.29;
    const rv2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.59, 0.14), goldMat);
    rv2.position.y = 0.29;
    g.add(body, rv1, rv2);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.58, -0.38);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), lidMat);
    lid.position.set(0, 0.08, 0.38);
    const lr1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.86), goldMat);
    lr1.position.set(0, 0.08, 0.38);
    const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.17, 0.16), goldMat);
    lr2.position.set(0, 0.08, 0.38);
    lidPivot.add(lid, lr1, lr2);

    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16), goldMat);
      loop.position.set(s * 0.1, 0.21, 0.38);
      loop.rotation.z = -s * 0.45;
      lidPivot.add(loop);
    });

    g.add(lidPivot);
    g.userData.lidPivot = lidPivot;
    return g;
  }

  function buildPovHands(THREE) {
    const group = new THREE.Group();
    const mittenMat = new THREE.MeshStandardMaterial({ color: 0xb62c3c, roughness: 0.78 });
    const furMat = new THREE.MeshStandardMaterial({ color: 0xfffcf7, roughness: 0.9 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x7b1f2b, roughness: 0.85 });

    function makeHand(side) {
      const h = new THREE.Group();
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.34, 12), coatMat);
      sleeve.rotation.x = 1.15;
      sleeve.rotation.z = -side * 0.16;
      sleeve.position.set(side * 0.025, -0.11, 0.16);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.024, 10, 16), furMat);
      cuff.rotation.x = 1.15 - Math.PI / 2;
      cuff.position.set(0, -0.02, 0.02);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), mittenMat);
      palm.scale.set(0.92, 0.74, 1.28);
      palm.position.set(0, 0.012, -0.055);
      h.add(sleeve, cuff, palm);
      group.add(h);
      return h;
    }

    return { group, left: makeHand(-1), right: makeHand(1) };
  }

  // ==========================================================================
  // Public Controller: window.OpeningStory3D
  // ==========================================================================
  window.OpeningStory3D = (() => {
    let renderer = null;
    let rafId = null;
    let playing = false;
    let soundEngine = null;
    let resizeFn = null;
    let onDoneCb = null;

    function cleanup() {
      playing = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (resizeFn) {
        window.removeEventListener("resize", resizeFn);
        resizeFn = null;
      }
      if (soundEngine) {
        soundEngine.stopAll();
        soundEngine = null;
      }
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss?.();
        renderer.domElement?.remove();
        renderer = null;
      }
    }

    function finish() {
      if (!playing) return;
      const cb = onDoneCb;
      onDoneCb = null;

      const overlay = document.getElementById("opening-overlay");
      const flash = document.getElementById("opening-flash");
      const captionEl = document.getElementById("opening-caption");

      cleanup();

      if (typeof cb === "function") cb();
      if (captionEl) captionEl.classList.remove("is-visible");
      if (overlay) {
        overlay.classList.remove("is-active");
        overlay.setAttribute("aria-hidden", "true");
      }
      if (flash) flash.style.opacity = "0";
    }

    function stop() {
      onDoneCb = null;
      const overlay = document.getElementById("opening-overlay");
      const flash = document.getElementById("opening-flash");
      cleanup();
      if (overlay) {
        overlay.classList.remove("is-active");
        overlay.setAttribute("aria-hidden", "true");
      }
      if (flash) flash.style.opacity = "0";
    }

    function play({ isSoundEnabled, onComplete } = {}) {
      const THREE = window.THREE;
      const overlay = document.getElementById("opening-overlay");
      const host = document.getElementById("opening-canvas-host");
      const flash = document.getElementById("opening-flash");
      const timeFill = document.getElementById("opening-time-fill");
      const captionEl = document.getElementById("opening-caption");
      const skipBtn = document.getElementById("opening-skip-btn");

      if (!THREE || !overlay || !host) {
        if (typeof onComplete === "function") onComplete();
        return;
      }

      cleanup();
      onDoneCb = onComplete;
      playing = true;
      host.innerHTML = "";

      flash.style.background = "radial-gradient(circle at 50% 50%, #ffffff 0%, #fff1c2 52%, #e8b554 100%)";
      flash.style.opacity = "0";
      timeFill.style.width = "0%";
      captionEl.textContent = "";
      captionEl.classList.remove("is-visible");
      overlay.classList.add("is-active");
      overlay.setAttribute("aria-hidden", "false");

      skipBtn.onclick = (e) => {
        e.preventDefault();
        finish();
      };

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      } catch (_err) {
        cleanup();
        if (typeof onComplete === "function") onComplete();
        return;
      }

      const w0 = window.innerWidth || 390;
      const h0 = window.innerHeight || 844;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w0, h0);
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const cabinBg = new THREE.Color(0x211412);
      const nightBg = new THREE.Color(0x071528);
      scene.background = cabinBg;
      scene.fog = new THREE.FogExp2(0x211412, 0.045);

      const getFov = (w, h) => (w / Math.max(1, h) < 0.85 ? 72 : 58);
      const camera = new THREE.PerspectiveCamera(getFov(w0, h0), w0 / Math.max(1, h0), 0.08, 160);
      camera.rotation.order = "YXZ";
      scene.add(camera);

      const hemi = new THREE.HemisphereLight(0xffe0b2, 0x3b231b, 0.88);
      scene.add(hemi);
      const keyLight = new THREE.DirectionalLight(0xffefc9, 0.78);
      keyLight.position.set(4, 10, 4);
      scene.add(keyLight);

      const warmGlowTex = createGlowTex(THREE, "rgba(255,248,210,1)", "rgba(245,192,84,0.45)");

      // =====================================================================
      // ฉาก 1: กระท่อมไม้คริสต์มาสอบอุ่น & กล่องของขวัญปริศนา (0.0 - 4.0s)
      // =====================================================================
      const cabinGroup = new THREE.Group();
      scene.add(cabinGroup);

      const roomBox = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 5.2, 8.5),
        new THREE.MeshStandardMaterial({ color: 0x3a231c, roughness: 0.9, side: THREE.BackSide })
      );
      roomBox.position.set(0, 2.2, -1.6);
      cabinGroup.add(roomBox);

      const table = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.16, 2.1),
        new THREE.MeshStandardMaterial({ color: 0x6a4027, roughness: 0.72 })
      );
      table.position.set(0, 0.78, -1.5);
      cabinGroup.add(table);

      const windowPane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 1.7),
        new THREE.MeshBasicMaterial({ color: 0x0a1c38 })
      );
      windowPane.position.set(0, 2.1, -5.8);
      cabinGroup.add(windowPane);

      const giftBox = buildGiftBox3D(THREE);
      giftBox.position.set(0, 0.86, -1.45);
      cabinGroup.add(giftBox);

      const boxGlowLight = new THREE.PointLight(0xffd06e, 0, 6);
      boxGlowLight.position.set(0, 1.45, -1.45);
      cabinGroup.add(boxGlowLight);

      const boxGlowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      boxGlowSprite.scale.set(1.6, 1.6, 1);
      boxGlowSprite.position.set(0, 1.4, -1.45);
      cabinGroup.add(boxGlowSprite);

      // ตั๋วสีทองเรืองแสงลอยขึ้นจากกล่องแล้วพุ่งออกหน้าต่าง
      const goldenTicket = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.25, 0.015),
        new THREE.MeshStandardMaterial({
          color: 0xf7d276,
          metalness: 0.5,
          roughness: 0.25,
          emissive: 0x8f5d0a,
          emissiveIntensity: 0.8,
        })
      );
      goldenTicket.position.set(0, 1.1, -1.45);
      cabinGroup.add(goldenTicket);

      const pov = buildPovHands(THREE);
      camera.add(pov.group);

      // =====================================================================
      // ฉาก 2–3: หมู่บ้านคริสต์มาสยามค่ำคืน & ลูกแก้วภารกิจ 10 ดวง (4.0 - 12.0s)
      // =====================================================================
      const villageGroup = new THREE.Group();
      villageGroup.visible = false;
      scene.add(villageGroup);

      // ดวงจันทร์และดาวบนฟ้า
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(3.4, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xfff5d4 })
      );
      moon.position.set(-14, 24, -68);
      villageGroup.add(moon);

      const starArr = new Float32Array(220 * 3);
      for (let i = 0; i < 220; i++) {
        starArr[i * 3] = (Math.random() - 0.5) * 110;
        starArr[i * 3 + 1] = 6 + Math.random() * 38;
        starArr[i * 3 + 2] = -10 - Math.random() * 80;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starArr, 3));
      villageGroup.add(
        new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff4d4, size: 0.26, transparent: true, opacity: 0.9 }))
      );

      // พื้นลานหิมะ
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 140),
        new THREE.MeshStandardMaterial({ color: 0xdce8f6, roughness: 0.88 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, 0, -34);
      villageGroup.add(ground);

      // บ้านคริสต์มาสไฟอบอุ่นและป่าสนเรียงสองข้างทางนำเข้าลานกลางหมู่บ้าน
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x1d4f34, roughness: 0.85 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.85 });
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x8d3a35, roughness: 0.78 });
      const winMat = new THREE.MeshBasicMaterial({ color: 0xffd97d });

      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const z = -6 - i * 3.4;

        const cottage = new THREE.Group();
        const hb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 2.3), wallMat);
        hb.position.y = 0.95;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.4, 4), snowMat);
        roof.position.y = 2.55;
        roof.rotation.y = Math.PI / 4;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.65), winMat);
        win.position.set(0, 1.0, 1.17);
        cottage.add(hb, roof, win);
        cottage.position.set(side * (6.2 + (i % 3) * 2.4), 0, z);
        cottage.rotation.y = -side * 0.45;
        villageGroup.add(cottage);

        const pine = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 8), pineMat);
        pine.position.set(side * (4.2 + (i % 2) * 3.8), 1.6, z - 1.7);
        villageGroup.add(pine);
      }

      // ต้นคริสต์มาสใหญ่กลางลานหมู่บ้าน (z = -38)
      const plazaTree = new THREE.Group();
      plazaTree.position.set(0, 0, -38);
      const trk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.54, 1.3, 10),
        new THREE.MeshStandardMaterial({ color: 0x52321e, roughness: 0.9 })
      );
      trk.position.y = 0.65;
      plazaTree.add(trk);
      [
        { r: 2.7, h: 3.4, y: 2.6 },
        { r: 2.1, h: 2.9, y: 4.4 },
        { r: 1.4, h: 2.4, y: 5.9 },
      ].forEach((tier) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 12), pineMat);
        cone.position.y = tier.y;
        plazaTree.add(cone);
      });
      const topStar = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe27d })
      );
      topStar.position.y = 7.35;
      plazaTree.add(topStar);
      const plazaLight = new THREE.PointLight(0xffd274, 1.6, 18);
      plazaLight.position.set(0, 4.5, 2.5);
      plazaTree.add(plazaLight);
      villageGroup.add(plazaTree);

      // แสงตั๋วสีทองนำทาง + ลูกแก้วภารกิจ 10 ดวง!
      const orbs = [];
      const orbColors = [0xffdf7a, 0xff8b96, 0x7ef0b0, 0x8cd2ff, 0xffe8a3];
      for (let i = 0; i < 10; i++) {
        const col = orbColors[i % orbColors.length];
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: warmGlowTex,
            color: col,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
          })
        );
        sp.scale.set(1.15, 1.15, 1);
        villageGroup.add(sp);
        orbs.push({ sprite: sp, idx: i });
      }

      // หิมะ 3 มิติปลิวในหมู่บ้าน
      const snowArr = new Float32Array(260 * 3);
      for (let i = 0; i < 260; i++) {
        snowArr[i * 3] = (Math.random() - 0.5) * 32;
        snowArr[i * 3 + 1] = Math.random() * 14;
        snowArr[i * 3 + 2] = -Math.random() * 52;
      }
      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute("position", new THREE.Float32BufferAttribute(snowArr, 3));
      const snowPts = new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.85 })
      );
      villageGroup.add(snowPts);

      soundEngine = createStoryAudio(isSoundEnabled);

      resizeFn = () => {
        if (!renderer || !playing) return;
        const w = window.innerWidth || 390;
        const h = window.innerHeight || 844;
        camera.aspect = w / Math.max(1, h);
        camera.fov = getFov(w, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", resizeFn);

      let startMs = null;
      let lastT = 0;
      const look = new THREE.Vector3();

      function updateCaption(t) {
        const item = STORY_CAPTIONS.find((c) => t >= c.start && t <= c.end);
        if (item) {
          if (captionEl.textContent !== item.text) captionEl.textContent = item.text;
          captionEl.classList.add("is-visible");
        } else {
          captionEl.classList.remove("is-visible");
        }
      }

      function tick(nowMs) {
        if (!playing || !renderer) return;
        if (startMs === null) startMs = nowMs;
        const t = (nowMs - startMs) / 1000;
        const dt = clamp(t - lastT, 0.001, 0.05);
        lastT = t;

        if (t >= DURATION) {
          finish();
          return;
        }

        timeFill.style.width = `${clamp((t / DURATION) * 100, 0, 100).toFixed(1)}%`;
        updateCaption(t);
        soundEngine?.updateCues(t);

        const hs = camera.aspect < 0.85 ? 0.165 : 0.21;

        if (t < 4.0) {
          // ฉาก 1: เปิดกล่องของขวัญในกระท่อม -> ตั๋วสีทองลอยขึ้นพุ่งออกหน้าต่าง!
          cabinGroup.visible = true;
          villageGroup.visible = false;
          pov.group.visible = true;
          scene.background = cabinBg;
          scene.fog.color.setHex(0x211412);
          scene.fog.density = 0.045;

          const openLid = rangeT(t, 0.65, 1.55);
          const riseTicket = rangeT(t, 1.15, 2.75);
          const zipWindow = rangeT(t, 2.95, 3.88);

          giftBox.userData.lidPivot.rotation.x = -openLid * 1.95;
          boxGlowLight.intensity = openLid * 2.2;
          boxGlowSprite.material.opacity = openLid * 0.9;
          const gs = 0.8 + openLid * 1.4;
          boxGlowSprite.scale.set(gs, gs, 1);

          goldenTicket.position.set(
            Math.sin(t * 4) * 0.04 * (1 - zipWindow),
            lerp(lerp(1.12, 1.78, riseTicket), 2.15, zipWindow),
            lerp(-1.45, -5.6, zipWindow)
          );
          goldenTicket.rotation.set(0.15, t * 2.2, Math.sin(t * 3) * 0.12);

          camera.position.set(0, 1.66 + Math.sin(t * 2.2) * 0.015, lerp(0.32, 0.05, openLid) - zipWindow * 0.55);
          look.set(0, lerp(1.18, 1.92, rangeT(t, 1.5, 3.6)), lerp(-1.45, -5.2, zipWindow));
          camera.lookAt(look);

          // มือถุงมือแดงยกฝาเปิดแล้วชะงักมองตามแสงตั๋ว
          const handAct = rangeT(t, 0.2, 1.0) * (1 - rangeT(t, 1.5, 2.3) * 0.65);
          pov.left.position.set(-hs * 0.92, lerp(-0.46, -0.2, handAct), lerp(-0.42, -0.58, handAct));
          pov.right.position.set(hs * 0.92, lerp(-0.46, -0.2, handAct), lerp(-0.42, -0.58, handAct));
          pov.left.rotation.set(0.35, 0.22, 0.12);
          pov.right.rotation.set(0.35, -0.22, -0.12);

          flash.style.opacity = String(rangeT(t, 3.68, 3.98).toFixed(3));
        } else {
          // ฉาก 2–3: โผบินผ่านหมู่บ้านคริสต์มาส -> แสงแตกเป็น 10 ดวงหมุนวนรอบต้นคริสต์มาสกลางลาน!
          cabinGroup.visible = false;
          villageGroup.visible = true;
          pov.group.visible = false;
          scene.background = nightBg;
          scene.fog.color.setHex(0x0a1c36);
          scene.fog.density = 0.018;

          const vt = t - 4.0; // 0..8s
          const flyProg = smooth(vt / 7.2);
          const splitProg = rangeT(t, 5.8, 7.8);
          const orbitProg = rangeT(t, 7.6, 11.4);

          // หิมะตกเบาๆ
          const sp = snowPts.geometry.attributes.position;
          for (let i = 0; i < sp.count; i++) {
            let sy = sp.getY(i) - 1.3 * dt;
            if (sy < 0) sy = 13.5;
            sp.setY(i, sy);
          }
          sp.needsUpdate = true;

          // อัปเดตลูกแก้วภารกิจ 10 ดวง (รวมเป็นแสงเดียว -> แตกกระจาย -> หมุนรอบต้นคริสต์มาส)
          const leadZ = lerp(-6, -38, smooth(vt / 5.4));
          orbs.forEach((o) => {
            const ang = (o.idx / 10) * Math.PI * 2 + vt * 1.45;
            const ringR = lerp(0.15, 3.4, splitProg);
            const ox = Math.cos(ang) * ringR;
            const oy = lerp(3.4, 2.2 + (o.idx % 3) * 1.35 + Math.sin(vt * 3 + o.idx) * 0.35, splitProg);
            const oz = lerp(leadZ, -38 + Math.sin(ang) * ringR, orbitProg);
            o.sprite.position.set(ox, oy, oz);
            const pulse = 0.9 + Math.sin(vt * 6 + o.idx) * 0.25;
            o.sprite.scale.set(pulse * 1.1, pulse * 1.1, 1);
          });

          // กล้องลอยผ่านหมู่บ้านเข้ามาหยุดหน้าต้นคริสต์มาสใหญ่กลางลาน
          const camZ = lerp(2, -26.5, flyProg);
          const camY = lerp(5.4, 3.6, flyProg) + Math.sin(vt * 1.6) * 0.16;
          camera.position.set(Math.sin(vt * 0.7) * 0.65, camY, camZ);
          look.set(0, lerp(3.2, 3.6, orbitProg), lerp(camZ - 12, -38, orbitProg));
          camera.lookAt(look);

          // แฟลชเข้าฉาก (4.0-4.4s) และแสงสีทองเชื่อมเข้าหน้าเริ่มภารกิจ (11.15-12.0s)
          if (t < 4.45) {
            flash.style.opacity = String((1 - rangeT(t, 4.0, 4.42)).toFixed(3));
          } else if (t >= 11.15) {
            flash.style.opacity = String(rangeT(t, 11.15, 11.95).toFixed(3));
          } else {
            flash.style.opacity = "0";
          }
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      }

      rafId = window.requestAnimationFrame(tick);
    }

    return { play, stop };
  })();
})();
