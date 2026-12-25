/* ==========================================================================
   30-Second First-Person POV 3D Cutscene (Three.js WebGL)
   --------------------------------------------------------------------------
   ลำดับเนื้อเรื่อง (30 วินาที):
     0.0 -  3.5s : แสงทองสว่างวาบจากกล่องของขวัญ -> ลืมตาขึ้นบนเลื่อนหิมะลอยฟ้า
     3.5 - 10.5s : ชมวิวหมู่บ้านหิมะใต้เลื่อน -> กวางรูดอล์ฟจมูกแดงชะลอและหันมาพยักหน้าชวน
    10.5 - 20.5s : กระโดดจากเลื่อนขึ้นขี่หลังรูดอล์ฟ (มุมมอง POV เห็นมือจับแผงคอ/ปลอกคอ) บินฝ่าแสงเหนือ
    20.5 - 25.2s : ลมหิมะพัดหมุน เสียจังหวะพุ่งดิ่งลงกองหิมะฟูนุ่มด้านล่าง!
    25.2 - 30.0s : เฮือก! สะดุ้งตื่นในห้องอุ่นๆ ก้มมองมือเห็น "ตั๋วแลกของขวัญสีทอง" เรืองแสงอยู่ในมือ
                   ก่อนซูมเชื่อมเข้าสู่หน้า Mystery Gift Voucher จริงแบบไร้รอยต่อ
   ========================================================================== */

(() => {
  "use strict";

  const DURATION = 30.0;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const rangeT = (t, t0, t1) => smooth((t - t0) / Math.max(0.0001, t1 - t0));

  // ซับไตเติลบรรยายตามจังหวะเวลา
  const CAPTIONS = [
    { start: 0.9, end: 4.5, text: "เอ๊ะ... แสงจากกล่องของขวัญ พาเรามาอยู่บนเลื่อนหิมะลอยฟ้าได้ยังไงเนี่ย?! ✨" },
    { start: 4.8, end: 7.3, text: "หมู่บ้านหิมะข้างล่างสวยจัง... แล้วนั่นฝูงกวางกำลังพาเลื่อนลอยอยู่กลางอากาศเลย! 🎄" },
    { start: 7.5, end: 10.4, text: "รูดอล์ฟจมูกแดงหันมามองด้วย! เหมือนกำลังพยักหน้าชวนให้ขึ้นไปขี่หลังเลย 🔴✨" },
    { start: 10.6, end: 15.3, text: "ฮึบ!! กระโดดขึ้นขี่หลังรูดอล์ฟแล้ววว เกาะแน่นๆ นะ บินทะยานขึ้นฟ้ากันเลย! 🌟" },
    { start: 15.6, end: 20.3, text: "ว้าววว บินทะลุเมฆผ่านแสงเหนือสีมรกต สวยเหมือนอยู่ในความฝันเลย~ 🌌❄️" },
    { start: 20.6, end: 25.0, text: "เดี๋ยวก่อนนะ ลมหิมะพัดแรงไปแล้ว— เหวอออ พุ่งดิ่งลงกองหิมะแล้ว!! 🌨️💨" },
    { start: 25.4, end: 29.6, text: "เฮือก! สะดุ้งตื่นเลย... เอ๊ะ! ในมือมีตั๋วสีทองติดกลับมาจริงๆ ด้วย!! 🎟️✨" },
  ];

  // เสียงประกอบฉากคัตซีนด้วย Web Audio API (ทำงานเฉพาะเมื่อผู้ใช้เปิดเสียงไว้)
  function createCutsceneAudio(isSoundEnabledFn) {
    let ctx = null;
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

    function note(freq, dur, { type = "sine", vol = 0.16, delay = 0, slideTo = null } = {}) {
      const c = getCtx();
      if (!c) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    }

    function noiseBurst(dur, { vol = 0.14, lpFreq = 900, delay = 0 } = {}) {
      const c = getCtx();
      if (!c) return;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = lpFreq;
      const g = c.createGain();
      const t0 = c.currentTime + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.08, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    }

    function triggerOnce(key, fn) {
      if (fired.has(key)) return;
      fired.add(key);
      fn();
    }

    function updateCues(t) {
      if (t >= 0.05) {
        triggerOnce("flash", () => {
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
            note(f, 0.55, { type: "sine", vol: 0.14, delay: i * 0.07 });
          });
        });
      }
      if (t >= 3.6) {
        triggerOnce("bells1", () => {
          [1567.98, 1760, 1567.98, 2093].forEach((f, i) => {
            note(f, 0.18, { type: "triangle", vol: 0.07, delay: i * 0.18 });
          });
        });
      }
      if (t >= 8.0) {
        triggerOnce("rudolphPing", () => {
          note(880, 0.18, { type: "sine", vol: 0.18, slideTo: 1174.66 });
          note(1318.5, 0.32, { type: "triangle", vol: 0.14, delay: 0.14 });
        });
      }
      if (t >= 10.6) {
        triggerOnce("jump", () => {
          noiseBurst(0.45, { vol: 0.11, lpFreq: 1200 });
          note(330, 0.38, { type: "sine", vol: 0.16, slideTo: 784 });
          note(1046.5, 0.4, { type: "triangle", vol: 0.14, delay: 0.28 });
        });
      }
      if (t >= 15.2) {
        triggerOnce("soarChord", () => {
          [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, i) => {
            note(f, 0.9, { type: "sine", vol: 0.1, delay: i * 0.11 });
          });
        });
      }
      if (t >= 20.7) {
        triggerOnce("dive", () => {
          noiseBurst(1.6, { vol: 0.14, lpFreq: 1500 });
          note(880, 1.4, { type: "sine", vol: 0.12, slideTo: 240 });
        });
      }
      if (t >= 24.65) {
        triggerOnce("snowPoof", () => {
          noiseBurst(0.55, { vol: 0.24, lpFreq: 480 });
          note(150, 0.28, { type: "sine", vol: 0.2, slideTo: 65 });
        });
      }
      if (t >= 25.3) {
        triggerOnce("wakeGasp", () => {
          note(440, 0.16, { type: "triangle", vol: 0.15, slideTo: 587.33 });
        });
      }
      if (t >= 26.8) {
        triggerOnce("ticketGlow", () => {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            note(f, 0.85, { type: "sine", vol: 0.14, delay: i * 0.12 });
          });
        });
      }
    }

    function reset() {
      fired.clear();
    }

    function close() {
      fired.clear();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    }

    return { updateCues, reset, close };
  }

  // สร้าง Texture ตั๋วแลกของขวัญสีทองสำหรับถือในมือตอนตื่น
  function createVoucherTexture(THREE, voucherCfg) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0, "#FFFDF7");
    bg.addColorStop(0.55, "#F9E9C8");
    bg.addColorStop(1, "#EDD09A");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);

    // แถบหัวตั๋วสีแดงเบอร์กันดี
    const hg = ctx.createLinearGradient(0, 0, 512, 86);
    hg.addColorStop(0, "#8E2634");
    hg.addColorStop(1, "#5E1620");
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, 512, 86);

    ctx.fillStyle = "#E2B15B";
    ctx.fillRect(0, 84, 512, 5);

    ctx.strokeStyle = "#C9963E";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 310);

    ctx.fillStyle = "#FFE5A3";
    ctx.font = "bold 24px Mali, Prompt, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CHRISTMAS MYSTERY VOUCHER", 256, 42);
    ctx.font = "600 15px Prompt, sans-serif";
    ctx.fillStyle = "#FFF4D8";
    ctx.fillText("★ SPECIAL PASS FOR BAM ★", 256, 68);

    ctx.textAlign = "left";
    ctx.fillStyle = "#7D2330";
    ctx.font = "bold 26px Mali, Prompt, sans-serif";
    ctx.fillText(`สำหรับ: ${(voucherCfg && voucherCfg.recipient) || "แบม (Bam)"}`, 34, 136);

    ctx.fillStyle = "rgba(218, 165, 74, 0.25)";
    ctx.fillRect(30, 154, 452, 56);
    ctx.strokeStyle = "#C48E37";
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 154, 452, 56);

    ctx.fillStyle = "#6B3D12";
    ctx.font = "bold 22px Mali, Prompt, sans-serif";
    ctx.fillText("ของรางวัล: ??? (รอเฉลยวันจันทร์!)", 46, 190);

    ctx.fillStyle = "#26573A";
    ctx.font = "bold 20px Prompt, sans-serif";
    ctx.fillText("วันแลกรับ: วันจันทร์ที่ 28 ธันวาคม 2026", 34, 246);

    // บาร์โค้ดจำลองด้านล่าง
    ctx.fillStyle = "#3B2618";
    for (let x = 44; x < 468; x += 11) {
      const w = (x % 3 === 0) ? 6 : 3;
      ctx.fillRect(x, 266, w, 32);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // สร้าง Sprite แสงฟุ้งกลมๆ (สำหรับจมูกแดงรูดอล์ฟ โคมไฟ และหิ่งห้อยดาว)
  function createGlowTexture(THREE, innerColor, outerColor) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.38, outerColor);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // สร้างโมเดลกวาง 3D (สำหรับทั้งรูดอล์ฟและกวางคู่หน้า)
  function buildReindeerMesh(THREE, { isRudolph = false, redGlowTex = null } = {}) {
    const root = new THREE.Group();

    const furMat = new THREE.MeshStandardMaterial({
      color: isRudolph ? 0xb87642 : 0x9e6336,
      roughness: 0.72,
    });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf6e6cf, roughness: 0.8 });
    const darkHoofMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.6 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xead4b0, roughness: 0.55 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xb92e3d, roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c85c,
      metalness: 0.55,
      roughness: 0.28,
      emissive: 0x5c3e08,
    });

    // ลำตัว (ทอดยาวตามแกน Z)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.41, 1.38, 14), furMat);
    torso.rotation.x = Math.PI / 2;
    root.add(torso);

    const chestSphere = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), furMat);
    chestSphere.position.set(0, 0.03, -0.62);
    root.add(chestSphere);

    const rumpSphere = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), furMat);
    rumpSphere.position.set(0, 0.02, 0.64);
    root.add(rumpSphere);

    // ขนหน้าอกสีครีมนุ่มๆ
    const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), creamMat);
    chestFluff.scale.set(0.95, 1.15, 0.8);
    chestFluff.position.set(0, -0.06, -0.78);
    root.add(chestFluff);

    // หางน้อยๆ กระดิกได้
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), creamMat);
    tail.position.set(0, 0.24, 0.96);
    tail.rotation.x = 0.85;
    root.add(tail);

    // ปลอกคอคริสต์มาสและกระดิ่งทอง
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 10, 20), collarMat);
    collar.position.set(0, 0.2, -0.72);
    collar.rotation.x = 0.55;
    root.add(collar);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), goldMat);
    bell.position.set(0, -0.1, -0.96);
    root.add(bell);

    // จุดหมุนคอและหัว (ใช้หันกลับมามองแบม!)
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.24, -0.68);
    root.add(neckPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.68, 12), furMat);
    neck.position.set(0, 0.3, -0.12);
    neck.rotation.x = -0.32;
    neckPivot.add(neck);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.62, -0.22);
    neckPivot.add(headPivot);

    // กะโหลกและจมูก
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), furMat);
    skull.scale.set(0.95, 0.95, 1.12);
    headPivot.add(skull);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.38, 12), creamMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, -0.28);
    headPivot.add(snout);

    // ดวงตากลมโตเป็นประกาย
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e110a });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), eyeMat);
      eye.position.set(side * 0.19, 0.05, -0.14);
      headPivot.add(eye);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), shineMat);
      shine.position.set(side * 0.21, 0.07, -0.18);
      headPivot.add(shine);
    });

    // หูซ้าย-ขวากระดิกได้
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), furMat);
    earL.position.set(-0.24, 0.17, 0.02);
    earL.rotation.z = 0.85;
    earL.rotation.x = -0.2;
    headPivot.add(earL);

    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), furMat);
    earR.position.set(0.24, 0.17, 0.02);
    earR.rotation.z = -0.85;
    earR.rotation.x = -0.2;
    headPivot.add(earR);

    // เขากวางแตกกิ่งสง่างาม
    [-1, 1].forEach((side) => {
      const antlerGroup = new THREE.Group();
      antlerGroup.position.set(side * 0.12, 0.22, -0.02);

      const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.62, 7), antlerMat);
      mainBeam.position.set(side * 0.12, 0.28, 0.08);
      mainBeam.rotation.z = -side * 0.36;
      mainBeam.rotation.x = -0.26;
      antlerGroup.add(mainBeam);

      const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.28, 6), antlerMat);
      tine1.position.set(side * 0.1, 0.22, -0.05);
      tine1.rotation.x = 0.55;
      tine1.rotation.z = -side * 0.25;
      antlerGroup.add(tine1);

      const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.26, 6), antlerMat);
      tine2.position.set(side * 0.23, 0.44, 0.08);
      tine2.rotation.z = -side * 0.85;
      antlerGroup.add(tine2);

      const tine3 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.22, 6), antlerMat);
      tine3.position.set(side * 0.16, 0.5, 0.16);
      tine3.rotation.x = -0.45;
      antlerGroup.add(tine3);

      headPivot.add(antlerGroup);
    });

    // จมูก (รูดอล์ฟจมูกสีแดงเรืองแสง!)
    let noseLight = null;
    let noseSprite = null;
    let noseMesh = null;
    if (isRudolph) {
      const redNoseMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
      noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), redNoseMat);
      noseMesh.position.set(0, -0.02, -0.49);
      headPivot.add(noseMesh);

      noseLight = new THREE.PointLight(0xff3b4e, 1.8, 5.5);
      noseLight.position.set(0, -0.02, -0.56);
      headPivot.add(noseLight);

      if (redGlowTex) {
        const spMat = new THREE.SpriteMaterial({
          map: redGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        });
        noseSprite = new THREE.Sprite(spMat);
        noseSprite.scale.set(0.62, 0.62, 1);
        noseSprite.position.set(0, -0.02, -0.5);
        headPivot.add(noseSprite);
      }
    } else {
      noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), darkHoofMat);
      noseMesh.position.set(0, -0.03, -0.48);
      headPivot.add(noseMesh);
    }

    // ขาทั้ง 4 ข้างสำหรับอนิเมชันควบทะยานกลางอากาศ
    const legs = [];
    const legCoords = [
      { x: -0.22, z: -0.52, front: true },
      { x: 0.22, z: -0.52, front: true },
      { x: -0.22, z: 0.54, front: false },
      { x: 0.22, z: 0.54, front: false },
    ];
    legCoords.forEach((lc, idx) => {
      const hip = new THREE.Group();
      hip.position.set(lc.x, -0.2, lc.z);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.56, 8), furMat);
      upper.position.y = -0.26;
      hip.add(upper);

      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.48, 8), furMat);
      lower.position.y = -0.72;
      hip.add(lower);

      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.12, 8), darkHoofMat);
      hoof.position.y = -0.98;
      hip.add(hoof);

      root.add(hip);
      legs.push({ hip, front: lc.front, sideIdx: idx % 2 });
    });

    return { root, neckPivot, headPivot, earL, earR, tail, legs, noseLight, noseSprite };
  }

  // สร้างเลื่อนหิมะไม้สีแดงเบอร์กันดี-ทองพร้อมโคมไฟอบอุ่น
  function buildSleighMesh(THREE, warmGlowTex) {
    const g = new THREE.Group();

    const woodRed = new THREE.MeshStandardMaterial({ color: 0x8d2432, roughness: 0.45 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x4d2818, roughness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b455,
      metalness: 0.55,
      roughness: 0.3,
      emissive: 0x3b2605,
    });
    const furBlanketMat = new THREE.MeshStandardMaterial({ color: 0xf7ead6, roughness: 0.9 });

    // พื้นเลื่อนและพนักด้านหน้า
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 2.9), woodDark);
    floor.position.set(0, 0.08, -0.1);
    g.add(floor);

    // ผนังซ้าย-ขวาและด้านหน้าโค้งมน
    [-1, 1].forEach((side) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 2.7), woodRed);
      wall.position.set(side * 1.02, 0.5, -0.1);
      g.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 2.74), goldMat);
      trim.position.set(side * 1.02, 0.9, -0.1);
      g.add(trim);

      // ขาสกีสีทองด้านล่าง
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 3.6), goldMat);
      runner.position.set(side * 0.92, -0.28, -0.25);
      g.add(runner);

      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16, Math.PI * 1.15), goldMat);
      curl.rotation.y = Math.PI / 2;
      curl.position.set(side * 0.92, 0.04, -2.02);
      g.add(curl);
    });

    // แผงหน้าเลื่อนโค้งรับสายลม
    const prow = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 2.18, 16, 1, false, 0, Math.PI * 0.55), woodRed);
    prow.rotation.z = Math.PI / 2;
    prow.rotation.x = -0.35;
    prow.position.set(0, 0.35, -1.15);
    g.add(prow);

    const frontBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.16, 12), goldMat);
    frontBar.rotation.z = Math.PI / 2;
    frontBar.position.set(0, 0.96, -1.46);
    g.add(frontBar);

    // ผ้าห่มขนแกะอุ่นๆ คลุมตัก
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.24, 1.05), furBlanketMat);
    blanket.position.set(0, 0.48, -0.22);
    blanket.rotation.x = 0.16;
    g.add(blanket);

    // โคมไฟทองเหลืองซ้าย-ขวาหน้าเลื่อน
    [-1, 1].forEach((side) => {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe49c })
      );
      lamp.position.set(side * 0.98, 1.1, -1.42);
      g.add(lamp);

      if (warmGlowTex) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: warmGlowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.78,
            depthWrite: false,
          })
        );
        sp.scale.set(0.75, 0.75, 1);
        sp.position.copy(lamp.position);
        g.add(sp);
      }
    });

    const sleighLight = new THREE.PointLight(0xffcb78, 1.15, 9);
    sleighLight.position.set(0, 1.35, -1.1);
    g.add(sleighLight);

    return g;
  }

  // สร้างมือ POV ของแบม (สลับโหมดถุงมือไหมพรมตอนขี่กวาง กับมือเปล่าในห้องนอนตอนถือตั๋ว)
  function buildPovHands(THREE, voucherTex) {
    const group = new THREE.Group();

    const mittenMat = new THREE.MeshStandardMaterial({ color: 0xa62c3b, roughness: 0.8 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xfff4e2, roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6cfb2, roughness: 0.65 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x8e2836, roughness: 0.85 });

    const leftHand = new THREE.Group();
    const rightHand = new THREE.Group();

    [
      { hand: leftHand, side: -1 },
      { hand: rightHand, side: 1 },
    ].forEach(({ hand, side }) => {
      // แขนเสื้อกันหนาวสีแดงอบอุ่น
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.34, 12), sleeveMat);
      sleeve.rotation.x = 1.15;
      sleeve.rotation.z = -side * 0.18;
      sleeve.position.set(side * 0.03, -0.11, 0.16);
      hand.add(sleeve);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.022, 8, 16), cuffMat);
      cuff.rotation.x = 1.15 - Math.PI / 2;
      cuff.position.set(0, -0.02, 0.02);
      hand.add(cuff);

      // ถุงมือไหมพรมตอนอยู่กลางหิมะ
      const mittenGroup = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mittenMat);
      palm.scale.set(0.92, 0.72, 1.26);
      palm.position.set(0, 0.01, -0.05);
      mittenGroup.add(palm);

      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mittenMat);
      thumb.scale.set(0.9, 0.85, 1.3);
      thumb.position.set(-side * 0.058, 0.015, -0.03);
      thumb.rotation.y = side * 0.45;
      mittenGroup.add(thumb);
      hand.add(mittenGroup);

      // มือเปล่าอบอุ่นตอนสะดุ้งตื่นในห้องนอน
      const bareGroup = new THREE.Group();
      bareGroup.visible = false;
      const barePalm = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
      barePalm.scale.set(0.95, 0.62, 1.22);
      barePalm.position.set(0, 0.01, -0.05);
      bareGroup.add(barePalm);

      const bareThumb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinMat);
      bareThumb.scale.set(0.85, 0.8, 1.35);
      bareThumb.position.set(-side * 0.055, 0.02, -0.04);
      bareThumb.rotation.y = side * 0.5;
      bareGroup.add(bareThumb);
      hand.add(bareGroup);

      hand.userData = { mittenGroup, bareGroup };
      group.add(hand);
    });

    // ตั๋วสีทอง 3 มิติที่ปรากฏอยู่ในมือตอนตื่น
    const ticketGroup = new THREE.Group();
    ticketGroup.visible = false;

    const ticketFrontMat = new THREE.MeshStandardMaterial({
      map: voucherTex,
      roughness: 0.32,
      metalness: 0.18,
      emissive: 0x573b0c,
      emissiveIntensity: 0.38,
    });
    const ticketEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xf4cb72,
      metalness: 0.5,
      roughness: 0.3,
    });

    const ticketMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.22, 0.008),
      [ticketEdgeMat, ticketEdgeMat, ticketEdgeMat, ticketEdgeMat, ticketFrontMat, ticketEdgeMat]
    );
    ticketGroup.add(ticketMesh);

    const ticketGlow = new THREE.PointLight(0xffd478, 0.9, 1.6);
    ticketGlow.position.set(0, 0.04, 0.14);
    ticketGroup.add(ticketGlow);

    group.add(ticketGroup);

    return { group, leftHand, rightHand, ticketGroup };
  }

  // สร้างฉากหมู่บ้านหิมะ ป่าสน แม่น้ำน้ำแข็ง และเมฆที่ไหลผ่านใต้เลื่อน
  function buildDreamEnvironment(THREE, warmGlowTex) {
    const world = new THREE.Group();

    // ดวงจันทร์สีครีมนวลและแสงเหนือ Aurora Borealis บนฟ้า
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(7.5, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff6d8 })
    );
    moon.position.set(-34, 62, -135);
    world.add(moon);

    if (warmGlowTex) {
      const moonHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        })
      );
      moonHalo.scale.set(42, 42, 1);
      moonHalo.position.copy(moon.position);
      world.add(moonHalo);
    }

    // ผ้าม่านแสงเหนือ Aurora 3 ชั้นพลิ้วไหว
    const auroraRibbons = [];
    const auroraColors = [0x3bf0a8, 0x4bc8ff, 0xf5b86e];
    auroraColors.forEach((col, idx) => {
      const geo = new THREE.PlaneGeometry(160, 22, 36, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: idx === 0 ? 0.24 : 0.15,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((idx - 1) * 18, 52 + idx * 5, -110 - idx * 14);
      mesh.rotation.x = 0.22;
      mesh.rotation.y = (idx - 1) * 0.18;
      world.add(mesh);
      auroraRibbons.push({ mesh, basePos: geo.attributes.position.array.slice(), phase: idx * 1.7 });
    });

    // ดวงดาวบนท้องฟ้า
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 260;
      starPositions[i * 3 + 1] = 22 + Math.random() * 95;
      starPositions[i * 3 + 2] = -25 - Math.random() * 190;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfff6dc, size: 0.85, transparent: true, opacity: 0.88 })
    );
    world.add(stars);

    // พื้นหุบเขาหิมะขนาดใหญ่
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xdbe7f4, roughness: 0.88 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 320, 28, 28), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -80);
    const gPos = ground.geometry.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i);
      const gy = gPos.getY(i);
      // เว้นร่องแม่น้ำตรงกลางและยกเนินหิมะด้านข้าง
      const hill = Math.sin(gx * 0.045) * 2.6 + Math.cos(gy * 0.04) * 1.8 + (Math.abs(gx) > 22 ? (Math.abs(gx) - 22) * 0.14 : 0);
      gPos.setZ(i, Math.max(0, hill));
    }
    ground.geometry.computeVertexNormals();
    world.add(ground);

    // แม่น้ำน้ำแข็งสะท้อนแสงจันทร์
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 320),
      new THREE.MeshStandardMaterial({ color: 0x6ea8d6, roughness: 0.2, metalness: 0.45 })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.set(-2, 0.12, -80);
    world.add(river);

    // วัตถุที่ไหลผ่านต่อเนื่อง (ต้นสน บ้านคริสต์มาส ก้อนเมฆ และวงแหวนละอองดาว)
    const scrollingProps = [];
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e4d35, roughness: 0.85 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf0f6fc, roughness: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.9 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x8f4139, roughness: 0.75 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd97d });
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      roughness: 0.95,
      transparent: true,
      opacity: 0.62,
    });

    // ป่าสนหิมะ 46 ต้น
    for (let i = 0; i < 46; i++) {
      const tree = new THREE.Group();
      const s = 0.85 + Math.random() * 0.9;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.3 * s, 1.2 * s, 6), trunkMat);
      trunk.position.y = 0.6 * s;
      tree.add(trunk);

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45 * s, 3.2 * s, 7), pineMat);
      c1.position.y = 2.1 * s;
      tree.add(c1);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.02 * s, 1.7 * s, 7), snowCapMat);
      cap.position.y = 3.2 * s;
      tree.add(cap);

      const side = Math.random() > 0.5 ? 1 : -1;
      const x = side * (9 + Math.random() * 56);
      const z = 45 - Math.random() * 255;
      tree.position.set(x, 0.2, z);
      world.add(tree);
      scrollingProps.push({ obj: tree, speedMul: 1, minZ: -210, maxZ: 48 });
    }

    // บ้านกระท่อมไฟอบอุ่นในหมู่บ้าน 16 หลัง
    for (let i = 0; i < 16; i++) {
      const house = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 2.4), wallMat);
      body.position.y = 0.95;
      house.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.45, 4), snowCapMat);
      roof.position.y = 2.55;
      roof.rotation.y = Math.PI / 4;
      house.add(roof);

      [-0.6, 0.6].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), winMat);
        win.position.set(wx, 1.05, 1.22);
        house.add(win);
      });

      const side = i % 2 === 0 ? 1 : -1;
      house.position.set(side * (11 + (i % 4) * 8.5), 0.25, 35 - i * 15.5);
      house.rotation.y = (Math.random() - 0.5) * 0.5;
      world.add(house);
      scrollingProps.push({ obj: house, speedMul: 1, minZ: -210, maxZ: 48 });
    }

    // ก้อนเมฆปุยนุ่มลอยระดับสายตาตอนขี่รูดอล์ฟ
    for (let i = 0; i < 14; i++) {
      const cloud = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + Math.random() * 1.3, 10, 8), cloudMat);
        puff.scale.set(1.4, 0.62, 1.0);
        puff.position.set((p - 1) * 2.1, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.8);
        cloud.add(puff);
      }
      const side = i % 2 === 0 ? 1 : -1;
      cloud.position.set(side * (7 + Math.random() * 24), 19 + Math.random() * 19, 30 - i * 16);
      world.add(cloud);
      scrollingProps.push({ obj: cloud, speedMul: 1.15, minZ: -195, maxZ: 42 });
    }

    // วงแหวนประกายดาวสีทองกลางเวหา (ตอนขี่รูดอล์ฟบินลอด!)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf9d978,
      transparent: true,
      opacity: 0.55,
    });
    const skyRings = [];
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.055, 8, 28), ringMat);
      ring.position.set(Math.sin(i * 1.3) * 1.8, 33 + Math.cos(i) * 1.4, -22 - i * 32);
      world.add(ring);
      skyRings.push(ring);
      scrollingProps.push({ obj: ring, speedMul: 1.22, minZ: -165, maxZ: 18 });
    }

    // หิมะและละอองดาว 3 มิติวิ่งสวนหน้ากล้อง
    const snowCount = 520;
    const snowArr = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowArr[i * 3] = (Math.random() - 0.5) * 44;
      snowArr[i * 3 + 1] = Math.random() * 46;
      snowArr[i * 3 + 2] = 16 - Math.random() * 76;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.Float32BufferAttribute(snowArr, 3));
    const snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, transparent: true, opacity: 0.85 })
    );
    world.add(snowPoints);

    return { world, auroraRibbons, scrollingProps, snowPoints, skyRings };
  }

  // สร้างห้องนอนอบอุ่นตอนสะดุ้งตื่นใน 5 วินาทีสุดท้าย
  function buildBedroomEnvironment(THREE, warmGlowTex) {
    const room = new THREE.Group();
    room.visible = false;

    // ผนังห้องโทนอบอุ่น
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b2624, roughness: 0.9, side: THREE.BackSide });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 7.2), wallMat);
    shell.position.set(0, 1.9, -1.2);
    room.add(shell);

    // ผ้าห่มนวมสีครีม-เบอร์กันดีคลุมเตียง
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.55, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x8e2b38, roughness: 0.88 })
    );
    bed.position.set(0, 0.42, -0.55);
    room.add(bed);

    const quiltFold = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 2.35, 14),
      new THREE.MeshStandardMaterial({ color: 0xf6e7d0, roughness: 0.9 })
    );
    quiltFold.rotation.z = Math.PI / 2;
    quiltFold.position.set(0, 0.72, -0.18);
    room.add(quiltFold);

    // หน้าต่างไม้มองออกไปเห็นท้องฟ้าคืนคริสต์มาสสีน้ำเงินเข้มด้านนอก
    const winFrame = new THREE.Group();
    winFrame.position.set(0, 2.05, -4.55);
    const nightGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.8),
      new THREE.MeshBasicMaterial({ color: 0x0d2240 })
    );
    winFrame.add(nightGlass);

    const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.7 });
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.86, 0.08), frameWoodMat);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.09, 0.08), frameWoodMat);
    winFrame.add(barV, barH);
    room.add(winFrame);

    // ต้นคริสต์มาสประดับไฟอยู่มุมห้องนอน
    const miniTree = new THREE.Group();
    miniTree.position.set(-2.05, 0.3, -3.5);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 2.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x24583a, roughness: 0.8 })
    );
    cone.position.y = 1.15;
    miniTree.add(cone);
    room.add(miniTree);

    // สายไฟแฟรี่ไลท์สีทองอบอุ่นประดับผนังหัวเตียง/หน้าต่าง
    const bulbColors = [0xffe394, 0xff8593, 0x8ef0b2, 0xfff3cc];
    for (let i = 0; i < 11; i++) {
      const bx = -2.2 + i * 0.44;
      const by = 3.05 - Math.sin((i / 10) * Math.PI) * 0.28;
      const col = bulbColors[i % bulbColors.length];
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
      b.position.set(bx, by, -4.4);
      room.add(b);

      if (warmGlowTex) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: warmGlowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          })
        );
        sp.scale.set(0.46, 0.46, 1);
        sp.position.copy(b.position);
        room.add(sp);
      }
    }

    const warmLamp = new THREE.PointLight(0xffb86b, 1.45, 11);
    warmLamp.position.set(1.9, 2.2, -1.5);
    room.add(warmLamp);

    return room;
  }

  // ==========================================================================
  // Public Cutscene Controller
  // ==========================================================================
  window.ChristmasCutscene3D = (() => {
    let rafId = null;
    let playing = false;
    let renderer = null;
    let onFinishCb = null;
    let soundController = null;
    let resizeHandler = null;

    function stopAndCleanup() {
      playing = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (resizeHandler) {
        window.removeEventListener("resize", resizeHandler);
        resizeHandler = null;
      }
      if (soundController) {
        soundController.close();
        soundController = null;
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
      const cb = onFinishCb;
      onFinishCb = null;

      const overlay = document.getElementById("cutscene-overlay");
      const flash = document.getElementById("cutscene-flash");
      const captionEl = document.getElementById("cutscene-caption");
      const eyelids = document.getElementById("cutscene-eyelids");

      stopAndCleanup();

      if (captionEl) captionEl.classList.remove("is-visible");
      if (eyelids) eyelids.style.setProperty("--lid-close", "0%");

      // เรียกแสดงหน้าตั๋วจริงข้างใต้ แล้วค่อยๆ เฟดฉากคัตซีนออกอย่างนุ่มนวล
      if (typeof cb === "function") cb();

      window.setTimeout(() => {
        if (overlay) {
          overlay.classList.remove("is-active");
          overlay.setAttribute("aria-hidden", "true");
        }
        if (flash) flash.style.opacity = "0";
      }, 120);
    }

    function play({ voucherConfig, isSoundEnabled, onComplete } = {}) {
      const THREE = window.THREE;
      const overlay = document.getElementById("cutscene-overlay");
      const host = document.getElementById("cutscene-canvas-host");
      const flash = document.getElementById("cutscene-flash");
      const eyelids = document.getElementById("cutscene-eyelids");
      const timeFill = document.getElementById("cutscene-time-fill");
      const captionEl = document.getElementById("cutscene-caption");
      const skipBtn = document.getElementById("cutscene-skip-btn");

      // Fallback กรณีเปิดแบบออฟไลน์สนิทและโหลด Three.js ไม่ได้ จะได้ไม่ค้างก่อนรับตั๋ว
      if (!THREE || !overlay || !host) {
        if (typeof onComplete === "function") onComplete();
        return;
      }

      stopAndCleanup();
      onFinishCb = onComplete;
      playing = true;
      host.innerHTML = "";

      // เปิดหน้าจอคัตซีนพร้อมแสงวาบสีทองเริ่มต้นทันที!
      flash.style.background = "radial-gradient(circle at 50% 50%, #ffffff 0%, #fff1c2 48%, #f3c464 100%)";
      flash.style.opacity = "1";
      eyelids.style.setProperty("--lid-close", "48%");
      timeFill.style.width = "0%";
      captionEl.textContent = "";
      captionEl.classList.remove("is-visible");
      overlay.classList.add("is-active");
      overlay.setAttribute("aria-hidden", "false");

      skipBtn.onclick = () => finish();

      // ตั้งค่า WebGLRenderer (จำกัด DPR ไม่เกิน 2 เพื่อความลื่น 60fps บนมือถือ)
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      } catch (_err) {
        stopAndCleanup();
        if (typeof onComplete === "function") onComplete();
        return;
      }

      const initW = window.innerWidth || 390;
      const initH = window.innerHeight || 844;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initW, initH);
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const skyBgColor = new THREE.Color(0x071326);
      const roomBgColor = new THREE.Color(0x1a1012);
      scene.background = skyBgColor;
      scene.fog = new THREE.FogExp2(0x0b1d36, 0.0068);

      const getFov = (w, h) => (w / Math.max(1, h) < 0.85 ? 74 : 60);
      const camera = new THREE.PerspectiveCamera(getFov(initW, initH), initW / Math.max(1, initH), 0.08, 340);
      camera.rotation.order = "YXZ";
      scene.add(camera);

      // แสงสว่างหลัก
      const hemi = new THREE.HemisphereLight(0x9ec6ff, 0x3b2a22, 0.78);
      scene.add(hemi);
      const moonDir = new THREE.DirectionalLight(0xdbe9ff, 0.75);
      moonDir.position.set(-30, 55, -40);
      scene.add(moonDir);

      // Textures เสริม
      const redGlowTex = createGlowTexture(THREE, "rgba(255,95,110,1)", "rgba(255,35,55,0.45)");
      const warmGlowTex = createGlowTexture(THREE, "rgba(255,244,196,1)", "rgba(245,186,84,0.42)");
      const voucherTex = createVoucherTexture(THREE, voucherConfig);

      // สร้างฉากความฝันและฉากห้องนอน
      const dream = buildDreamEnvironment(THREE, warmGlowTex);
      scene.add(dream.world);

      const bedroom = buildBedroomEnvironment(THREE, warmGlowTex);
      scene.add(bedroom);

      // กลุ่มขบวนเลื่อนลอยฟ้า (flightRig)
      const flightRig = new THREE.Group();
      flightRig.position.set(0, 26, 0);
      dream.world.add(flightRig);

      const sleigh = buildSleighMesh(THREE, warmGlowTex);
      flightRig.add(sleigh);

      const deerLeft = buildReindeerMesh(THREE, { isRudolph: false });
      deerLeft.root.position.set(-1.12, 0.22, -4.5);
      flightRig.add(deerLeft.root);

      const deerRight = buildReindeerMesh(THREE, { isRudolph: false });
      deerRight.root.position.set(1.12, 0.22, -4.5);
      flightRig.add(deerRight.root);

      const rudolph = buildReindeerMesh(THREE, { isRudolph: true, redGlowTex });
      rudolph.root.position.set(0, 0.42, -7.8);
      flightRig.add(rudolph.root);

      // สายบังเหียนแสงสีทองเชื่อมเลื่อนกับกวาง
      const reinMat = new THREE.LineBasicMaterial({ color: 0xf7d788, transparent: true, opacity: 0.72 });
      const reinGeoL = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.78, 0.94, -1.45),
        new THREE.Vector3(-1.05, 0.48, -4.3),
        new THREE.Vector3(-0.18, 0.62, -7.5),
      ]);
      const reinGeoR = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0.78, 0.94, -1.45),
        new THREE.Vector3(1.05, 0.48, -4.3),
        new THREE.Vector3(0.18, 0.62, -7.5),
      ]);
      const reinLineL = new THREE.Line(reinGeoL, reinMat);
      const reinLineR = new THREE.Line(reinGeoR, reinMat);
      flightRig.add(reinLineL, reinLineR);

      // มือ POV ของแบม + ตั๋วสีทอง (ติดกับกล้องเพื่อให้เห็นชัดทุกสัดส่วนหน้าจอมือถือ!)
      const pov = buildPovHands(THREE, voucherTex);
      camera.add(pov.group);

      soundController = createCutsceneAudio(isSoundEnabled);
      soundController.reset();

      resizeHandler = () => {
        if (!renderer) return;
        const w = window.innerWidth || 390;
        const h = window.innerHeight || 844;
        camera.aspect = w / Math.max(1, h);
        camera.fov = getFov(w, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", resizeHandler);

      let startMs = null;
      let lastT = 0;
      const lookTarget = new THREE.Vector3();

      function animateReindeerGallop(deer, t, speedFactor, phaseOffset = 0) {
        const cyc = t * 7.2 * speedFactor + phaseOffset;
        deer.legs.forEach((leg) => {
          const ph = leg.front ? cyc + leg.sideIdx * 0.45 : cyc + Math.PI * 0.85 + leg.sideIdx * 0.45;
          leg.hip.rotation.x = Math.sin(ph) * 0.62;
        });
        deer.tail.rotation.z = Math.sin(t * 9 + phaseOffset) * 0.25;
        deer.earL.rotation.z = 0.85 + Math.sin(t * 5.5 + phaseOffset) * 0.14;
        deer.earR.rotation.z = -0.85 - Math.sin(t * 5.8 + phaseOffset) * 0.14;
      }

      function updateSubtitle(t) {
        const active = CAPTIONS.find((c) => t >= c.start && t <= c.end);
        if (active) {
          if (captionEl.textContent !== active.text) captionEl.textContent = active.text;
          captionEl.classList.add("is-visible");
        } else {
          captionEl.classList.remove("is-visible");
        }
      }

      function frame(nowMs) {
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
        updateSubtitle(t);
        soundController?.updateCues(t);

        const isPortrait = camera.aspect < 0.85;
        const handSpread = isPortrait ? 0.165 : 0.21;

        // =====================================================================
        // ช่วงที่ 1–4: โลกความฝันบนเลื่อนหิมะลอยฟ้า & ขี่หลังกวางรูดอล์ฟ (0.0 - 25.2s)
        // =====================================================================
        if (t < 25.2) {
          dream.world.visible = true;
          bedroom.visible = false;
          scene.background = skyBgColor;
          scene.fog.color.setHex(0x0b1d36);
          scene.fog.density = 0.0065;
          hemi.intensity = 0.8;

          // โหมดถุงมือไหมพรมสีเบอร์กันดี
          pov.leftHand.userData.mittenGroup.visible = true;
          pov.rightHand.userData.mittenGroup.visible = true;
          pov.leftHand.userData.bareGroup.visible = false;
          pov.rightHand.userData.bareGroup.visible = false;
          pov.ticketGroup.visible = false;

          // ความเร็วฉากไหลผ่านใต้เลื่อน
          let worldSpeed = 19;
          if (t >= 6.8 && t < 10.6) worldSpeed = lerp(19, 10.5, rangeT(t, 6.8, 8.2));
          else if (t >= 12.6 && t < 20.5) worldSpeed = lerp(14, 34, rangeT(t, 12.6, 15.0));
          else if (t >= 20.5) worldSpeed = 38;

          // เลื่อนฉากต้นสน บ้าน และเมฆ
          for (const sp of dream.scrollingProps) {
            sp.obj.position.z += worldSpeed * sp.speedMul * dt;
            if (sp.obj.position.z > sp.maxZ) {
              sp.obj.position.z = sp.minZ + Math.random() * 8;
            }
          }
          for (const ring of dream.skyRings) {
            ring.rotation.z += dt * 0.9;
          }

          // พลิ้วผ้าม่านแสงเหนือ Aurora
          for (const ar of dream.auroraRibbons) {
            const posAttr = ar.mesh.geometry.attributes.position;
            const base = ar.basePos;
            for (let i = 0; i < posAttr.count; i++) {
              const bx = base[i * 3];
              const by = base[i * 3 + 1];
              posAttr.setZ(i, Math.sin(bx * 0.06 + t * 1.4 + ar.phase) * 3.8 + Math.cos(by * 0.15 + t) * 1.2);
            }
            posAttr.needsUpdate = true;
          }

          // อัปเดตหิมะ 3 มิติพุ่งสวนหน้ากล้อง
          const sPos = dream.snowPoints.geometry.attributes.position;
          const windSwirl = t >= 20.5 ? rangeT(t, 20.5, 22.0) * 18 : 0;
          for (let i = 0; i < sPos.count; i++) {
            let sx = sPos.getX(i) + Math.sin(t * 3 + i) * 0.03 + windSwirl * dt;
            let sy = sPos.getY(i) - (t >= 21.4 ? -16 : 2.6) * dt;
            let sz = sPos.getZ(i) + worldSpeed * 0.85 * dt;
            if (sx > 22) sx = -22;
            if (sy < 0) sy = 44;
            if (sy > 46) sy = 2;
            if (sz > 16) sz = -60;
            sPos.setXYZ(i, sx, sy, sz);
          }
          sPos.needsUpdate = true;

          // อนิเมชันกวางควบและจมูกรูดอล์ฟกะพริบเรืองแสง
          const gallopRate = t >= 12.6 ? 1.35 : t >= 7.0 && t < 10.5 ? 0.65 : 1.0;
          animateReindeerGallop(deerLeft, t, gallopRate, 0.4);
          animateReindeerGallop(deerRight, t, gallopRate, 1.9);
          animateReindeerGallop(rudolph, t, gallopRate, 0);

          const nosePulse = 1.5 + Math.sin(t * (t >= 7.5 && t < 10.5 ? 9 : 4.5)) * 0.55;
          if (rudolph.noseLight) rudolph.noseLight.intensity = nosePulse;
          if (rudolph.noseSprite) {
            const sc = 0.56 + nosePulse * 0.12;
            rudolph.noseSprite.scale.set(sc, sc, 1);
          }

          // แสงวาบเปิดฉาก (0 - 1.6s) และเปลือกตาเปิด (0 - 2.1s)
          if (t < 1.8) {
            flash.style.opacity = String((1 - rangeT(t, 0.15, 1.65)).toFixed(3));
          } else if (t < 24.4) {
            flash.style.opacity = "0";
          }
          if (t < 2.2) {
            const lid = lerp(48, 0, rangeT(t, 0.25, 1.9));
            eyelids.style.setProperty("--lid-close", `${lid.toFixed(1)}%`);
          } else if (t < 24.7) {
            eyelids.style.setProperty("--lid-close", "0%");
          }

          // พิกัดพื้นฐานของเลื่อนที่ต่อเนื่องสมูทตลอดช่วง 0 - 25.2s
          const idleRigX = Math.sin(t * 0.7) * 0.35;
          const idleRigY = 25.5 + Math.sin(t * 1.3) * 0.32;

          // -----------------------------------------------------------------
          // Act 1 & 2 (0.0 - 10.5s): นั่งบนเลื่อนหิมะ -> รูดอล์ฟชะลอและหันมาชวน!
          // -----------------------------------------------------------------
          if (t < 10.5) {
            flightRig.position.set(idleRigX, idleRigY, 0);
            sleigh.position.set(0, 0, 0);
            deerLeft.root.position.set(-1.12, 0.22 + Math.sin(t * 5) * 0.08, -4.5);
            deerRight.root.position.set(1.12, 0.22 + Math.cos(t * 5) * 0.08, -4.5);
            reinLineL.visible = true;
            reinLineR.visible = true;

            // รูดอล์ฟถอยเข้ามาใกล้หน้าเลื่อนและหันคอ+ลำตัว 143 องศามาสบตาแบม!
            const approach = rangeT(t, 6.6, 8.3);
            rudolph.root.position.set(
              lerp(0, 0.34, approach),
              0.42 + Math.sin(t * 4.2) * 0.08 + approach * 0.14,
              lerp(-7.8, -3.45, approach)
            );
            rudolph.root.rotation.set(0, lerp(0, 0.56, approach), 0);
            rudolph.neckPivot.rotation.y = lerp(0, 1.92, approach);

            // รูดอล์ฟพยักหน้าชวน 2 ครั้งที่ t = 8.3..9.8s
            let nod = 0;
            if (t >= 8.2 && t <= 9.9) {
              nod = Math.sin((t - 8.2) * Math.PI * 2.4) * 0.26;
            }
            rudolph.headPivot.rotation.x = nod;
            rudolph.headPivot.rotation.z = approach * 0.14;

            // กล้อง POV บนเบาะเลื่อนหิมะ
            camera.position.set(
              flightRig.position.x,
              flightRig.position.y + 1.48 + Math.sin(t * 2.2) * 0.03,
              0.38
            );

            // กวาดสายตาชมวิวซ้าย-ขวาก่อนจับจ้องไปที่รูดอล์ฟ
            let panX = 0;
            let panY = -1.6;
            if (t >= 3.2 && t < 6.8) {
              panX = Math.sin(((t - 3.2) / 3.6) * Math.PI * 2) * 3.8;
              panY = -2.4 + Math.cos(((t - 3.2) / 3.6) * Math.PI) * 0.8;
            }
            const focusRudolph = rangeT(t, 6.7, 7.9);
            lookTarget.set(
              lerp(panX, flightRig.position.x + 0.18, focusRudolph),
              lerp(flightRig.position.y + panY, flightRig.position.y + 1.32, focusRudolph),
              lerp(-12, -3.45, focusRudolph)
            );
            camera.lookAt(lookTarget);
            camera.rotation.z = Math.sin(t * 0.9) * 0.025;

            // มือใส่ถุงมือค่อยๆ ยกขึ้นเตรียมกระโดดตอนรูดอล์ฟชวน
            const handLift = rangeT(t, 7.6, 9.6);
            pov.leftHand.position.set(-handSpread, lerp(-0.46, -0.27, handLift), -0.56);
            pov.rightHand.position.set(handSpread, lerp(-0.46, -0.27, handLift), -0.56);
            pov.leftHand.rotation.set(0.25, 0.15, 0.1);
            pov.rightHand.rotation.set(0.25, -0.15, -0.1);
          }
          // -----------------------------------------------------------------
          // Act 3 & 4 (10.5 - 25.2s): กระโดดขี่หลังรูดอล์ฟ บินฝ่าแสงเหนือ -> พุ่งดิ่งลงกองหิมะ!
          // (คำนวณต่อเนื่องเป็นสมการเดียวเพื่อไม่ให้กล้องกระตุกแม้แต่เฟรมเดียว)
          // -----------------------------------------------------------------
          else {
            const turnFwd = rangeT(t, 10.5, 11.4);
            rudolph.root.rotation.y = lerp(0.56, 0, turnFwd);
            rudolph.neckPivot.rotation.y = lerp(1.92, 0, turnFwd);
            rudolph.headPivot.rotation.set(lerp(0, -0.08, turnFwd), 0, lerp(0.14, 0, turnFwd));

            const jumpP = clamp((t - 10.65) / 1.95, 0, 1);
            const jumpSmooth = smooth(jumpP);
            const jumpArc = Math.sin(jumpP * Math.PI) * 1.95;

            // การไต่เพดานบินช่วงขี่รูดอล์ฟ และการพุ่งดิ่งลงหิมะช่วง 20.5 - 25.1s
            const climb = rangeT(t, 12.6, 17.5);
            const weaveBlend = rangeT(t, 12.6, 14.2);
            const diveBlend = rangeT(t, 20.5, 21.5);
            const diveDrop = rangeT(t, 21.35, 25.05);

            const soarX = lerp(idleRigX, Math.sin((t - 12.6) * 0.85) * 3.4, weaveBlend);
            const diveSwirlX = Math.sin(t * 4.5) * (1.1 + diveDrop * 1.5);
            const soarY = lerp(idleRigY, 33.8, climb);

            flightRig.position.set(
              lerp(soarX, diveSwirlX, diveBlend),
              lerp(soarY, 1.4, diveDrop * diveDrop),
              0
            );

            // เลื่อนและกวางคู่อื่นค่อยๆ ลอยห่างลงไปด้านหลังเมื่อรูดอล์ฟทะยานขึ้น
            const dropBack = rangeT(t, 12.5, 16.5);
            sleigh.visible = t < 20.5;
            deerLeft.root.visible = t < 20.5;
            deerRight.root.visible = t < 20.5;
            sleigh.position.set(0, -dropBack * 9.5, dropBack * 18);
            deerLeft.root.position.set(-1.3 - dropBack * 1.5, 0.22 - dropBack * 8.5, -4.5 + dropBack * 17);
            deerRight.root.position.set(1.3 + dropBack * 1.5, 0.22 - dropBack * 8.5, -4.5 + dropBack * 17);
            reinLineL.visible = t < 12.3;
            reinLineR.visible = t < 12.3;

            const strideBob = Math.sin(t * 7.2 * 1.35) * 0.11 * (1 - diveDrop * 0.6);
            const rPosX = lerp(0.34, 0, turnFwd);
            const rPosY = 0.42 + Math.sin(t * 4.2) * 0.08 * (1 - jumpSmooth) + 0.14 + strideBob * jumpSmooth;
            const rPosZ = -3.45;

            const rearUp = rangeT(t, 20.5, 21.35) * (1 - diveDrop);
            const normalPitch = Math.cos(t * 7.2 * 1.35) * 0.065 * jumpSmooth;
            const divePitch = lerp(0.3 * rearUp, -0.78, diveDrop);
            const pitch = lerp(normalPitch, divePitch, diveBlend);

            rudolph.root.position.set(rPosX, rPosY, rPosZ);
            rudolph.root.rotation.x = pitch;
            rudolph.root.rotation.y = lerp(rudolph.root.rotation.y, Math.sin(t * 6) * 0.12, diveBlend);

            // กล้องกระโดดจากเบาะเลื่อน -> นั่งบนหลังรูดอล์ฟอย่างต่อเนื่องสมูท
            const startCamY = flightRig.position.y + 1.48 + Math.sin(t * 2.2) * 0.03;
            const saddleX = flightRig.position.x + rPosX;
            const saddleY = flightRig.position.y + rPosY + 0.96;
            const saddleZ = rPosZ + 0.17;

            camera.position.set(
              lerp(flightRig.position.x, saddleX, jumpSmooth),
              lerp(startCamY, saddleY, jumpSmooth) + jumpArc,
              lerp(0.38, saddleZ, jumpSmooth)
            );

            // เป้าสายตาเปลี่ยนจากมองหน้ารูดอล์ฟ -> มองผ่านเขากวางไปข้างหน้า -> พุ่งดิ่งลงพื้นหิมะ
            const horizonLookX = saddleX + Math.cos((t - 12.6) * 0.85) * 2.4 * weaveBlend;
            const horizonLookY = saddleY - 0.18 + Math.sin(t * 1.1) * 0.32 * weaveBlend;
            const horizonLookZ = rPosZ - 8.5;

            const diveLookX = saddleX + Math.sin(t * 5) * 1.1;
            const diveLookY = camera.position.y + Math.sin(pitch) * 8.0;
            const diveLookZ = camera.position.z - Math.cos(pitch) * 8.0;

            lookTarget.set(
              lerp(lerp(flightRig.position.x + 0.18, horizonLookX, jumpSmooth), diveLookX, diveBlend),
              lerp(lerp(flightRig.position.y + 1.32, horizonLookY, jumpSmooth), diveLookY, diveBlend),
              lerp(lerp(-3.45, horizonLookZ, jumpSmooth), diveLookZ, diveBlend)
            );
            camera.lookAt(lookTarget);

            const soarRoll = lerp(Math.sin(t * 0.9) * 0.025, -Math.cos((t - 12.6) * 0.85) * 0.15 * weaveBlend, jumpSmooth);
            const diveRoll = Math.sin(t * 6.5) * 0.24 * (0.3 + diveDrop);
            camera.rotation.z = lerp(soarRoll, diveRoll, diveBlend);

            // มือ POV: เกาะปลอกคอรูดอล์ฟช่วงบิน -> ยกมือขึ้นตกใจช่วงพุ่งดิ่งลงหิมะ!
            const gripBob = strideBob * 0.25;
            pov.leftHand.position.set(
              lerp(-handSpread * lerp(1, 0.88, jumpSmooth), -handSpread * 1.05, diveBlend),
              lerp(lerp(-0.27, -0.25 + gripBob, jumpSmooth), -0.16 + Math.sin(t * 14) * 0.025, diveBlend),
              lerp(lerp(-0.56, -0.54, jumpSmooth), -0.52, diveBlend)
            );
            pov.rightHand.position.set(
              lerp(handSpread * lerp(1, 0.88, jumpSmooth), handSpread * 1.05, diveBlend),
              lerp(lerp(-0.27, -0.25 + gripBob, jumpSmooth), -0.16 + Math.cos(t * 14) * 0.025, diveBlend),
              lerp(lerp(-0.56, -0.54, jumpSmooth), -0.52, diveBlend)
            );
            pov.leftHand.rotation.set(
              lerp(lerp(0.25, 0.42, jumpSmooth), -0.25, diveBlend),
              lerp(0.18, 0.1, diveBlend),
              lerp(0.15, 0.32, diveBlend)
            );
            pov.rightHand.rotation.set(
              lerp(lerp(0.25, 0.42, jumpSmooth), -0.25, diveBlend),
              lerp(-0.18, -0.1, diveBlend),
              lerp(-0.15, -0.32, diveBlend)
            );

            // จังหวะปะทะกองหิมะขาวโพลน + หลับตาปี๋!
            if (t >= 24.45) {
              const snowImpact = rangeT(t, 24.45, 25.05);
              flash.style.background = "#ffffff";
              flash.style.opacity = String(snowImpact.toFixed(3));
              eyelids.style.setProperty("--lid-close", `${(snowImpact * 52).toFixed(1)}%`);
            }
          }
        }
        // =====================================================================
        // ช่วงที่ 5 (25.2 - 30.0s): สะดุ้งตื่นในห้องอุ่นๆ พร้อมตั๋วสีทองในมือ!
        // =====================================================================
        else {
          dream.world.visible = false;
          bedroom.visible = true;
          scene.background = roomBgColor;
          scene.fog.color.setHex(0x1a1012);
          scene.fog.density = 0.025;
          hemi.intensity = 0.45;

          // เปลี่ยนเป็นมือเปล่าในห้องนอน + ถือตั๋วสีทองเรืองแสง!
          pov.leftHand.userData.mittenGroup.visible = false;
          pov.rightHand.userData.mittenGroup.visible = false;
          pov.leftHand.userData.bareGroup.visible = true;
          pov.rightHand.userData.bareGroup.visible = true;
          pov.ticketGroup.visible = true;

          const wt = t - 25.2;

          // กะพริบตาสะดุ้งตื่น
          let lid = 0;
          if (wt < 0.35) lid = lerp(52, 4, wt / 0.35);
          else if (wt < 0.52) lid = lerp(4, 28, (wt - 0.35) / 0.17);
          else if (wt < 0.78) lid = lerp(28, 0, (wt - 0.52) / 0.26);
          eyelids.style.setProperty("--lid-close", `${lid.toFixed(1)}%`);

          // เคลียร์แสงหิมะตอนตื่น แล้วค่อยๆ สว่างเป็นแสงสีทองเชื่อมเข้าหน้าตั๋วจริงช่วง 29.1 - 30.0s
          if (t < 29.05) {
            flash.style.opacity = String((1 - rangeT(t, 25.2, 25.55)).toFixed(3));
          } else {
            const outroGlow = rangeT(t, 29.05, 29.92);
            flash.style.background = "radial-gradient(circle at 50% 50%, #fffdf5 0%, #fce39c 55%, #e5b254 100%)";
            flash.style.opacity = String(outroGlow.toFixed(3));
          }

          // กล้องเด้งลุกขึ้นจากหมอน แล้วค่อยๆ ก้มลงมองมือตัวเอง
          const sitUp = rangeT(t, 25.2, 25.95);
          const lookDown = rangeT(t, 26.15, 27.5);
          const zoomTicket = rangeT(t, 28.0, 29.85);

          const gaspJolt = Math.exp(-wt * 5.5) * Math.sin(wt * 26) * 0.045;
          camera.position.set(0, lerp(1.05, 1.44, sitUp) + gaspJolt, 0.22);

          lookTarget.set(
            0,
            lerp(1.65, 0.92, lookDown),
            -2.4
          );
          camera.lookAt(lookTarget);
          camera.rotation.z = gaspJolt * 0.8;

          // มือทั้งสองประคองตั๋วสีทองขึ้นมาใกล้สายตา
          const liftTicket = rangeT(t, 26.1, 27.6);
          const handZ = lerp(-0.56, -0.35, zoomTicket);
          const handY = lerp(-0.34, -0.15, liftTicket) + lerp(0, 0.13, zoomTicket);

          pov.leftHand.position.set(-0.165, handY - 0.03, handZ);
          pov.rightHand.position.set(0.165, handY - 0.03, handZ);
          pov.leftHand.rotation.set(-0.35, 0.25, -0.22);
          pov.rightHand.rotation.set(-0.35, -0.25, 0.22);

          pov.ticketGroup.position.set(
            0,
            handY + 0.025 + Math.sin(wt * 3.5) * 0.006,
            handZ - 0.02
          );
          pov.ticketGroup.rotation.set(
            lerp(-0.48, -0.06, zoomTicket),
            Math.sin(wt * 2.2) * 0.08 * (1 - zoomTicket),
            0
          );
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(frame);
      }

      rafId = window.requestAnimationFrame(frame);
    }

    return { play, stop: stopAndCleanup };
  })();
})();
