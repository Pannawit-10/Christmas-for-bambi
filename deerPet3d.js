/* ==========================================================================
   3D Virtual Christmas Deer Sanctuary (Three.js WebGL)
   --------------------------------------------------------------------------
   - เลี้ยงลูกกวางน้อยจากตัวเล็กจนโตเต็มวัย (4 ขั้นการเติบโต + บันทึกอัตโนมัติ)
   - 4 ท่าทางพร้อมพร็อพ 3 มิติ อนิเมชันเฉพาะตัว พาร์ติเคิล และเสียง Web Audio API:
       1) ให้อาหาร (feed)  : แครอท/คุกกี้ดาว + ก้มเคี้ยวงั่มๆ 3 คำ + เศษขนมกระเด็น
       2) หวีขน (brush)    : แปรงทองหวีลูบหลังเป็นจังหวะ + ตาหยีฟิน + ประกายดาวฟุ้ง
       3) ลูบตัว (pet)      : มือถุงมือแดงลูบหัว + แก้มแดง + นัวเนีย + หัวใจลอยขึ้น
       4) เต้นโชว์ (dance)  : เต้นสลับขาซ้ายขวา + กระโดดหมุนตัว 360° + โค้งคำนับ + ไฟสปอตไลต์
   - ลากนิ้วซ้าย-ขวาหมุนดูน้องรอบตัวได้ และแตะตัวน้องเพื่อลูบหัวได้โดยตรง!
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "bam_christmas_deer_pet_v1";

  const GROWTH_STAGES = [
    {
      idx: 0,
      minXp: 0,
      nextXp: 35,
      scale: 0.72,
      badge: "ขั้น 1/4: ลูกกวางน้อย 🤎",
      label: "ดูแลลูกกวางตัวน้อยให้โตขึ้นนะ!",
      greet: "งื๊อ~ น้องเป็นลูกกวางตัวน้อยของแบมแล้วนะ ลองให้อาหารหรือลูบหัวน้องสิ! 🤎",
    },
    {
      idx: 1,
      minXp: 35,
      nextXp: 85,
      scale: 0.87,
      badge: "ขั้น 2/4: กวางวัยซน ✨",
      label: "เขากวางน้อยเริ่มงอกแล้ว! เลี้ยงต่อเลย",
      greet: "ว้าว! เขากวางจิ๋วงอกแล้ว แถมมีใบฮอลลี่ด้วย ซนขึ้นเยอะเลย~ 🌿",
    },
    {
      idx: 2,
      minXp: 85,
      nextXp: 150,
      scale: 1.0,
      badge: "ขั้น 3/4: กวางหนุ่มสาว 🧣",
      label: "อีกนิดเดียวจะโตเต็มวัยแล้วนะ!",
      greet: "โตขึ้นจนใส่ผ้าพันคอคริสต์มาสได้แล้ว! ลองชวนน้องเต้นโชว์ดูสิ 💃✨",
    },
    {
      idx: 3,
      minXp: 150,
      nextXp: 150,
      scale: 1.14,
      badge: "ขั้น 4/4: โตเต็มวัย 👑",
      label: "น้องกวางโตเต็มวัยสุดสง่าแล้ว! ✨",
      greet: "น้องโตเต็มวัยพร้อมไฟประดับบนเขาแล้ว! ขอบคุณแบมที่เลี้ยงดูอย่างดีนะ 💖👑",
    },
  ];

  const ACTION_MSGS = {
    feed: [
      "งั่มๆ แครอทกรอบอร่อยจังเลยยย 🥕✨",
      "หม่ำๆ อิ่มท้องอุ่นใจที่สุดเลยแบม! 😋",
      "ของโปรดน้องเลย ขอบคุณน้า~ 🤎",
    ],
    brush: [
      "ฟินจังเลย~ ขนนุ่มฟูวิบวับแล้ว! ✨",
      "หวีตรงนี้แหละ สบายตัวสุดๆ 🪮💛",
      "ขนนุ่มนิ่มน่ากอดเหมือนตุ๊กตาเลย! 🤎",
    ],
    pet: [
      "งื๊อ~ มือแบมอุ่นจัง ลูบอีกน้า 💖",
      "ขี้อ้อนสุดๆ รักแบมที่สุดเลย! 🤍✨",
      "เขินแก้มแดงหมดแล้ว~ แตะเล่นอีกได้นะ 😊",
    ],
    dance: [
      "แท่นแท้น! ท่าเต้นคริสต์มาสหมุนตัว 360° 💃✨",
      "ตึ้งตึง~ น้องเต้นเก่งไหมแบม! 🎵🎉",
      "โชว์สเต็ปฉลองคริสต์มาสให้แบมโดยเฉพาะเลย! ⭐",
    ],
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

  // ==========================================================================
  // Web Audio SFX สำหรับห้องเลี้ยงกวาง 3D
  // ==========================================================================
  function createPetAudio(isSoundEnabledFn) {
    let ctx = null;
    const nodes = new Set();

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

    function tone(freq, dur, { type = "sine", vol = 0.18, delay = 0, slideTo = null } = {}) {
      const c = getCtx();
      if (!c || !freq) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      track(osc);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    }

    function noise(dur, { vol = 0.12, lp = 1200, hp = 300, delay = 0 } = {}) {
      const c = getCtx();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const hpf = c.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = hp;
      const lpf = c.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = lp;
      const g = c.createGain();
      const t0 = c.currentTime + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(hpf);
      hpf.connect(lpf);
      lpf.connect(g);
      g.connect(c.destination);
      track(src);
      src.start(t0);
      src.stop(t0 + dur + 0.04);
    }

    function playActionSfx(action) {
      if (action === "feed") {
        // เสียงเคี้ยวงั่มๆ 3 คำ + ชื่นใจ
        [0.45, 1.05, 1.65].forEach((d, idx) => {
          noise(0.11, { vol: 0.14, lp: 1500, hp: 450, delay: d });
          tone(280 + idx * 40, 0.09, { type: "triangle", vol: 0.16, delay: d, slideTo: 180 });
        });
        tone(659.25, 0.18, { type: "sine", vol: 0.2, delay: 2.15 });
        tone(987.77, 0.26, { type: "triangle", vol: 0.16, delay: 2.28 });
      } else if (action === "brush") {
        // เสียงหวีขนนุ่มๆ 4 จังหวะ + วิ้งๆ
        [0.25, 0.85, 1.45, 2.05].forEach((d, idx) => {
          noise(0.24, { vol: 0.09, lp: 2200, hp: 900, delay: d });
          tone(880 + idx * 110, 0.22, { type: "sine", vol: 0.1, delay: d + 0.06 });
        });
      } else if (action === "pet") {
        tone(587.33, 0.18, { type: "sine", vol: 0.18, delay: 0.1, slideTo: 783.99 });
        tone(783.99, 0.22, { type: "sine", vol: 0.16, delay: 0.55, slideTo: 987.77 });
        tone(1046.5, 0.34, { type: "triangle", vol: 0.15, delay: 1.1 });
      } else if (action === "dance") {
        // เมโลดี้เต้นคริสต์มาสสนุกๆ
        const notes = [
          [523.25, 0.05], [659.25, 0.25], [783.99, 0.45], [659.25, 0.65],
          [880.0, 0.9], [783.99, 1.15], [1046.5, 1.5], [1174.66, 1.85],
          [1318.5, 2.2], [1046.5, 2.65],
        ];
        notes.forEach(([f, d], i) => {
          tone(f, i === notes.length - 1 ? 0.5 : 0.18, {
            type: i % 2 === 0 ? "sine" : "triangle",
            vol: 0.18,
            delay: d,
          });
        });
      } else if (action === "evolve") {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          tone(f, 0.45, { type: i > 3 ? "triangle" : "sine", vol: 0.2, delay: i * 0.08 });
        });
      }
    }

    function stopAll() {
      nodes.forEach((n) => {
        try { n.stop(0); n.disconnect(); } catch (_e) { /* noop */ }
      });
      nodes.clear();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    }

    return { playActionSfx, stopAll };
  }

  // ==========================================================================
  // สร้างโมเดลน้องกวาง 3D แบบโตได้ 4 ขั้น (พร้อมตาปกติ/ตาหยียิ้ม แก้มแดง เขากวาง 3 ระดับ)
  // ==========================================================================
  function buildGrowableDeer3D(THREE) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const furMat = new THREE.MeshStandardMaterial({ color: 0xc5814b, roughness: 0.7 });
    const furLightMat = new THREE.MeshStandardMaterial({ color: 0xd99964, roughness: 0.72 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff1dc, roughness: 0.82 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.65 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xead4ae, roughness: 0.5 });
    const antlerGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c964,
      metalness: 0.45,
      roughness: 0.3,
      emissive: 0x4d3307,
    });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb62e3d, roughness: 0.5 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2a6943, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf6cd68,
      metalness: 0.55,
      roughness: 0.28,
      emissive: 0x4a3106,
    });

    // ลำตัวปุ๊กลุกน่ารัก
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.41, 1.05, 16), furMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.92, 0);
    bodyGroup.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), furMat);
    chest.position.set(0, 0.95, 0.48);
    bodyGroup.add(chest);

    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 12), furMat);
    rump.position.set(0, 0.94, -0.48);
    bodyGroup.add(rump);

    // หน้าอกขนครีมนุ่ม
    const bellyFluff = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), creamMat);
    bellyFluff.scale.set(0.92, 1.05, 0.78);
    bellyFluff.position.set(0, 0.87, 0.65);
    bodyGroup.add(bellyFluff);

    // จุดแบมบี้สีครีมบนแผ่นหลัง (เห็นเด่นตอนเป็นลูกกวางน้อยขั้น 1–2!)
    const spotsGroup = new THREE.Group();
    [
      [-0.24, 1.24, -0.1], [0.24, 1.24, -0.1],
      [-0.28, 1.18, -0.32], [0.28, 1.18, -0.32],
      [-0.2, 1.28, 0.12], [0.2, 1.28, 0.12],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), creamMat);
      sp.scale.set(1, 0.45, 1.15);
      sp.position.set(sx, sy, sz);
      spotsGroup.add(sp);
    });
    bodyGroup.add(spotsGroup);

    // หางกระดิกได้
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.12, -0.84);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 10), creamMat);
    tail.rotation.x = -0.85;
    tail.position.set(0, 0.08, -0.09);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    // ปลอกคอริบบิ้นแดง + กระดิ่งทอง (มีตั้งแต่ขั้น 1)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.048, 10, 20), redMat);
    collar.position.set(0, 1.14, 0.56);
    collar.rotation.x = -0.58;
    bodyGroup.add(collar);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), goldMat);
    bell.position.set(0, 0.92, 0.84);
    bodyGroup.add(bell);

    // ผ้าพันคอคริสต์มาส (ปลดล็อกขั้น 3–4!)
    const scarfGroup = new THREE.Group();
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.085, 10, 20), redMat);
    scarfRing.position.set(0, 1.17, 0.54);
    scarfRing.rotation.x = -0.55;
    const scarfStripe = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.04, 8, 20), pineMat);
    scarfStripe.position.set(0, 1.16, 0.56);
    scarfStripe.rotation.x = -0.55;
    const scarfEnd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.06), redMat);
    scarfEnd.position.set(0.18, 0.92, 0.78);
    scarfEnd.rotation.z = 0.22;
    scarfGroup.add(scarfRing, scarfStripe, scarfEnd);
    bodyGroup.add(scarfGroup);

    // ขาทั้ง 4 ข้างพร้อมกีบเท้า
    const legs = [];
    [
      { x: -0.22, z: 0.42, front: true },
      { x: 0.22, z: 0.42, front: true },
      { x: -0.22, z: -0.42, front: false },
      { x: 0.22, z: -0.42, front: false },
    ].forEach((lc, idx) => {
      const hip = new THREE.Group();
      hip.position.set(lc.x, 0.76, lc.z);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.064, 0.68, 10), furMat);
      leg.position.y = -0.34;
      hip.add(leg);

      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.078, 0.13, 10), hoofMat);
      hoof.position.y = -0.7;
      hip.add(hoof);

      bodyGroup.add(hip);
      legs.push({ hip, front: lc.front, side: idx % 2 });
    });

    // คอและหัว (หันหน้าไปทาง +Z หาผู้เล่น!)
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.14, 0.54);
    bodyGroup.add(neckPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.56, 14), furLightMat);
    neck.position.set(0, 0.24, 0.08);
    neck.rotation.x = 0.22;
    neckPivot.add(neck);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.54, 0.16);
    neckPivot.add(headPivot);

    // ศีรษะกลมน่ารัก
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), furLightMat);
    skull.scale.set(1.0, 0.96, 1.08);
    headPivot.add(skull);

    // ปากและจมูกสีครีม
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), creamMat);
    muzzle.scale.set(1.05, 0.85, 1.15);
    muzzle.position.set(0, -0.08, 0.26);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hoofMat);
    nose.scale.set(1.18, 0.85, 0.9);
    nose.position.set(0, -0.02, 0.43);
    headPivot.add(nose);

    // ดวงตากลมโตเป็นประกาย (โหมดปกติ)
    const eyeOpenGroup = new THREE.Group();
    const eyeDarkMat = new THREE.MeshBasicMaterial({ color: 0x241309 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeMeshes = [];
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.19, 0.04, 0.23);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), eyeDarkMat);
      const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), whiteMat);
      shine1.position.set(-0.018, 0.026, 0.06);
      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), whiteMat);
      shine2.position.set(0.022, -0.02, 0.064);
      eg.add(ball, shine1, shine2);
      eyeOpenGroup.add(eg);
      eyeMeshes.push(eg);
    });
    headPivot.add(eyeOpenGroup);

    // ดวงตาหยียิ้มมีความสุข ^ ^ (แสดงตอนลูบหัว หวีขน เต้น!)
    const eyeHappyGroup = new THREE.Group();
    eyeHappyGroup.visible = false;
    [-1, 1].forEach((side) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.017, 8, 14, Math.PI), eyeDarkMat);
      arc.position.set(side * 0.19, 0.03, 0.27);
      arc.rotation.y = side * 0.28;
      eyeHappyGroup.add(arc);
    });
    headPivot.add(eyeHappyGroup);

    // แก้มชมพูระเรื่อ (สว่างชัดขึ้นตอนเขิน/โดนลูบ!)
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xf47a86, transparent: true, opacity: 0.42 });
    const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), blushMat);
    blushL.scale.set(1.2, 0.72, 0.5);
    blushL.position.set(-0.25, -0.07, 0.21);
    const blushR = blushL.clone();
    blushR.position.x = 0.25;
    headPivot.add(blushL, blushR);

    // หูซ้าย-ขวา (ด้านในสีชมพูอ่อน)
    const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf4c2ae, roughness: 0.8 });
    function makeEar(side) {
      const ep = new THREE.Group();
      ep.position.set(side * 0.26, 0.2, 0.0);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 10), furMat);
      outer.rotation.z = -side * 0.88;
      outer.position.set(side * 0.12, 0.06, 0);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 8), earInnerMat);
      inner.rotation.z = -side * 0.88;
      inner.position.set(side * 0.12, 0.06, 0.045);
      ep.add(outer, inner);
      headPivot.add(ep);
      return ep;
    }
    const earL = makeEar(-1);
    const earR = makeEar(1);

    // ใบฮอลลี่คริสต์มาสข้างหู (ปลดล็อกขั้น 2+)
    const hollyGroup = new THREE.Group();
    hollyGroup.position.set(0.16, 0.28, 0.12);
    const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pineMat);
    leaf1.scale.set(1.4, 0.4, 0.8);
    leaf1.position.set(-0.06, 0, 0);
    const leaf2 = leaf1.clone();
    leaf2.position.set(0.06, 0, 0);
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), redMat);
    berry.position.set(0, 0.02, 0.04);
    hollyGroup.add(leaf1, leaf2, berry);
    headPivot.add(hollyGroup);

    // เขากวาง 3 ระดับตามวัย!
    // ขั้น 2: เขาจิ๋วงอกใหม่
    const antlersS1 = new THREE.Group();
    [-1, 1].forEach((side) => {
      const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.2, 8), antlerMat);
      nub.position.set(side * 0.13, 0.33, 0.02);
      nub.rotation.z = -side * 0.28;
      antlersS1.add(nub);
    });
    headPivot.add(antlersS1);

    // ขั้น 3: เขาแตกกิ่ง 2 แฉก
    const antlersS2 = new THREE.Group();
    [-1, 1].forEach((side) => {
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.038, 0.46, 8), antlerMat);
      main.position.set(side * 0.18, 0.44, -0.02);
      main.rotation.z = -side * 0.38;
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.22, 7), antlerMat);
      branch.position.set(side * 0.16, 0.45, 0.08);
      branch.rotation.x = 0.65;
      branch.rotation.z = -side * 0.2;
      antlersS2.add(main, branch);
    });
    headPivot.add(antlersS2);

    // ขั้น 4: เขาใหญ่สีทองสุดสง่าพร้อมหลอดไฟคริสต์มาสกะพริบ!
    const antlersS3 = new THREE.Group();
    const antlerBulbs = [];
    const bulbCols = [0xff4b5c, 0xffe066, 0x4be885, 0x5bc8ff];
    [-1, 1].forEach((side, sIdx) => {
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.044, 0.72, 8), antlerGoldMat);
      main.position.set(side * 0.24, 0.56, -0.03);
      main.rotation.z = -side * 0.42;
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.28, 7), antlerGoldMat);
      t1.position.set(side * 0.18, 0.48, 0.1);
      t1.rotation.x = 0.68;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.025, 0.3, 7), antlerGoldMat);
      t2.position.set(side * 0.36, 0.68, 0.02);
      t2.rotation.z = -side * 0.85;
      const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.24, 7), antlerGoldMat);
      t3.position.set(side * 0.26, 0.78, -0.08);
      t3.rotation.x = -0.45;
      antlersS3.add(main, t1, t2, t3);

      // หลอดไฟจิ๋วประดับเขากวาง
      [
        [side * 0.2, 0.58, 0.16],
        [side * 0.42, 0.74, 0.04],
      ].forEach(([bx, by, bz], bIdx) => {
        const col = bulbCols[(sIdx * 2 + bIdx) % bulbCols.length];
        const bMat = new THREE.MeshBasicMaterial({ color: col });
        const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bMat);
        bMesh.position.set(bx, by, bz);
        antlersS3.add(bMesh);
        antlerBulbs.push({ mesh: bMesh, phase: sIdx * 2 + bIdx });
      });
    });
    headPivot.add(antlersS3);

    // วงแหวนแสงทองสำหรับขั้นโตเต็มวัย
    const royalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.024, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf7d67e, transparent: true, opacity: 0.65 })
    );
    royalRing.rotation.x = Math.PI / 2;
    royalRing.position.y = 0.08;
    root.add(royalRing);

    function applyGrowthStage(stageIdx) {
      spotsGroup.visible = stageIdx <= 1;
      hollyGroup.visible = stageIdx >= 1;
      antlersS1.visible = stageIdx === 1;
      antlersS2.visible = stageIdx === 2;
      antlersS3.visible = stageIdx >= 3;
      scarfGroup.visible = stageIdx >= 2;
      royalRing.visible = stageIdx >= 3;
    }

    function setHappyFace(isHappy, blushOpacity = 0.42) {
      eyeOpenGroup.visible = !isHappy;
      eyeHappyGroup.visible = isHappy;
      blushMat.opacity = blushOpacity;
    }

    return {
      root,
      bodyGroup,
      neckPivot,
      headPivot,
      earL,
      earR,
      tailPivot,
      legs,
      eyeMeshes,
      antlerBulbs,
      royalRing,
      applyGrowthStage,
      setHappyFace,
    };
  }

  // ==========================================================================
  // สร้างพร็อพ 3D สำหรับทั้ง 4 ท่าทาง (แครอท, แปรงหวีขนทอง, มือลูบหัว, สปอตไลต์เต้น)
  // ==========================================================================
  function buildActionProps(THREE) {
    // 1) แครอท 3D สำหรับให้อาหาร
    const carrot = new THREE.Group();
    carrot.visible = false;
    const cBody = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.44, 12),
      new THREE.MeshStandardMaterial({ color: 0xf07a24, roughness: 0.55 })
    );
    cBody.rotation.z = Math.PI / 2;
    const cLeafMat = new THREE.MeshStandardMaterial({ color: 0x358c4d, roughness: 0.65 });
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), cLeafMat);
      leaf.position.set(0.26, (i - 1) * 0.05, (i === 1 ? 0.04 : -0.02));
      leaf.rotation.z = -Math.PI / 2 + (i - 1) * 0.35;
      carrot.add(leaf);
    }
    carrot.add(cBody);

    // 2) แปรงหวีขนสีทอง 3D
    const brush = new THREE.Group();
    brush.visible = false;
    const brushBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14),
      new THREE.MeshStandardMaterial({ color: 0xebb952, metalness: 0.45, roughness: 0.3 })
    );
    brushBack.scale.set(1.35, 1, 0.85);
    const brushPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.055, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.9 })
    );
    brushPad.scale.set(1.25, 1, 0.78);
    brushPad.position.y = -0.045;
    const brushHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0x8f4e2a, roughness: 0.65 })
    );
    brushHandle.rotation.z = Math.PI / 2;
    brushHandle.position.set(0.28, 0.01, 0);
    brush.add(brushBack, brushPad, brushHandle);

    // 3) มือถุงมือแดงขอบขนขาว 3D สำหรับลูบหัว
    const petHand = new THREE.Group();
    petHand.visible = false;
    const mMat = new THREE.MeshStandardMaterial({ color: 0xb82e3e, roughness: 0.75 });
    const fMat = new THREE.MeshStandardMaterial({ color: 0xfffcf5, roughness: 0.9 });
    const hPalm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), mMat);
    hPalm.scale.set(1.05, 0.58, 1.35);
    const hThumb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mMat);
    hThumb.position.set(-0.14, -0.01, 0.04);
    const hCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 16), fMat);
    hCuff.position.set(0, 0.01, 0.19);
    petHand.add(hPalm, hThumb, hCuff);

    // 4) แสงสปอตไลต์ทรงกรวยสำหรับท่าเต้นโชว์
    const danceCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 4.2, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe48f,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    danceCone.position.set(0, 2.1, 0);

    return { carrot, brush, petHand, danceCone };
  }

  // ==========================================================================
  // Public Controller: window.DeerPet3D
  // ==========================================================================
  window.DeerPet3D = (() => {
    let renderer = null;
    let scene = null;
    let camera = null;
    let rafId = null;
    let active = false;
    let resizeFn = null;
    let petAudio = null;
    let onEvolveEffectFn = null;

    // สถานะน้องกวาง (บันทึกลง localStorage)
    let state = { xp: 0, hunger: 70, clean: 70, happy: 75 };
    let currentScale = 0.72;
    let activeAction = null; // { type, t, dur, bites }
    let orbitYaw = 0.18;
    let targetOrbitYaw = 0.18;

    // พาร์ติเคิล 3D (หัวใจ ดาว เศษแครอท)
    let bursts = [];

    function loadState() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          state = {
            xp: clamp(Number(parsed.xp) || 0, 0, 999),
            hunger: clamp(Number(parsed.hunger) || 70, 10, 100),
            clean: clamp(Number(parsed.clean) || 70, 10, 100),
            happy: clamp(Number(parsed.happy) || 75, 10, 100),
          };
          return;
        }
      } catch (_e) { /* ignore storage errors */ }
      state = { xp: 0, hunger: 70, clean: 70, happy: 75 };
    }

    function saveState() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_e) { /* ignore storage errors */ }
    }

    function getStageInfo() {
      let info = GROWTH_STAGES[0];
      for (const s of GROWTH_STAGES) {
        if (state.xp >= s.minXp) info = s;
      }
      return info;
    }

    function setBubble(text) {
      const el = document.getElementById("pet-bubble");
      if (!el) return;
      el.textContent = text;
      el.classList.remove("is-pop");
      void el.offsetWidth;
      el.classList.add("is-pop");
    }

    function updateHud() {
      const st = getStageInfo();
      const badge = document.getElementById("pet-stage-badge");
      const growthLbl = document.getElementById("pet-growth-label");
      const xpText = document.getElementById("pet-xp-text");
      const xpFill = document.getElementById("pet-xp-fill");
      const hBar = document.getElementById("pet-stat-hunger");
      const cBar = document.getElementById("pet-stat-clean");
      const pBar = document.getElementById("pet-stat-happy");

      if (badge) badge.textContent = st.badge;
      if (growthLbl) growthLbl.textContent = st.label;

      if (st.idx === GROWTH_STAGES.length - 1) {
        if (xpText) xpText.textContent = "MAX 👑";
        if (xpFill) xpFill.style.width = "100%";
      } else {
        const span = Math.max(1, st.nextXp - st.minXp);
        const pct = clamp(((state.xp - st.minXp) / span) * 100, 0, 100);
        if (xpText) xpText.textContent = `${state.xp} / ${st.nextXp} XP`;
        if (xpFill) xpFill.style.width = `${pct.toFixed(0)}%`;
      }

      if (hBar) hBar.style.width = `${state.hunger}%`;
      if (cBar) cBar.style.width = `${state.clean}%`;
      if (pBar) pBar.style.width = `${state.happy}%`;
    }

    function setButtonsBusy(busyType) {
      ["feed", "brush", "pet", "dance"].forEach((k) => {
        const b = document.getElementById(`pet-btn-${k}`);
        if (b) b.classList.toggle("is-busy", busyType === k);
      });
    }

    function spawn3DBurst(THREE, origin, colorHex, count = 12, shape = "star") {
      if (!scene) return;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      for (let i = 0; i < count; i++) {
        let geo;
        if (shape === "heart") geo = new THREE.SphereGeometry(0.062, 8, 8);
        else if (shape === "crumb") geo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
        else geo = new THREE.OctahedronGeometry(0.068, 0);

        const m = new THREE.Mesh(geo, mat.clone());
        m.position.set(
          origin.x + (Math.random() - 0.5) * 0.4,
          origin.y + (Math.random() - 0.5) * 0.3,
          origin.z + (Math.random() - 0.5) * 0.4
        );
        scene.add(m);
        bursts.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 0.9 + Math.random() * 1.4,
          vz: (Math.random() - 0.5) * 1.4,
          life: 1.0,
          decay: 0.72 + Math.random() * 0.4,
        });
      }
    }

    function clearBursts() {
      bursts.forEach((b) => {
        if (scene) scene.remove(b.mesh);
        b.mesh.geometry?.dispose?.();
        b.mesh.material?.dispose?.();
      });
      bursts = [];
    }

    let deerObj = null;
    let propsObj = null;
    let boundControls = false;

    function triggerAction(type) {
      if (!active || !deerObj || !window.THREE) return;
      const THREE = window.THREE;
      const prevStage = getStageInfo().idx;

      const durations = { feed: 2.8, brush: 2.8, pet: 2.5, dance: 3.5 };
      activeAction = { type, t: 0, dur: durations[type] || 2.6, biteMark: 0 };
      setButtonsBusy(type);
      petAudio?.playActionSfx(type);

      if (type === "feed") {
        state.hunger = clamp(state.hunger + 24, 0, 100);
        state.happy = clamp(state.happy + 10, 0, 100);
        state.xp += 15;
      } else if (type === "brush") {
        state.clean = clamp(state.clean + 25, 0, 100);
        state.happy = clamp(state.happy + 12, 0, 100);
        state.xp += 15;
        spawn3DBurst(THREE, { x: 0, y: 1.35, z: 0 }, 0xffe488, 12, "star");
      } else if (type === "pet") {
        state.happy = clamp(state.happy + 22, 0, 100);
        state.xp += 12;
        spawn3DBurst(THREE, { x: 0, y: 1.65, z: 0.45 }, 0xff6e84, 10, "heart");
      } else if (type === "dance") {
        state.happy = clamp(state.happy + 25, 0, 100);
        state.hunger = clamp(state.hunger - 4, 15, 100);
        state.xp += 18;
        spawn3DBurst(THREE, { x: 0, y: 1.5, z: 0 }, 0xf7d56e, 16, "star");
      }

      saveState();
      const newStageInfo = getStageInfo();
      updateHud();

      if (newStageInfo.idx > prevStage) {
        deerObj.applyGrowthStage(newStageInfo.idx);
        petAudio?.playActionSfx("evolve");
        spawn3DBurst(THREE, { x: 0, y: 1.3, z: 0 }, 0xffe078, 24, "star");
        setBubble(`🎉 ว้าว!! น้องโตเป็น "${newStageInfo.badge}" แล้ว!! ✨`);
        if (typeof onEvolveEffectFn === "function") onEvolveEffectFn();
      } else {
        const pool = ACTION_MSGS[type] || [];
        setBubble(pool[Math.floor(Math.random() * pool.length)] || "น้องมีความสุขมากเลย! 🤎");
      }
    }

    function bindUiOnce() {
      if (boundControls) return;
      boundControls = true;

      ["feed", "brush", "pet", "dance"].forEach((act) => {
        const btn = document.getElementById(`pet-btn-${act}`);
        if (btn) btn.addEventListener("click", () => triggerAction(act));
      });

      const resetBtn = document.getElementById("pet-reset-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state = { xp: 0, hunger: 70, clean: 70, happy: 75 };
          saveState();
          const st = getStageInfo();
          if (deerObj) deerObj.applyGrowthStage(st.idx);
          activeAction = null;
          setButtonsBusy(null);
          updateHud();
          setBubble("เริ่มเลี้ยงลูกกวางตัวน้อยใหม่อีกครั้งแล้วนะ! 🤎✨");
        });
      }

      // ลากซ้าย-ขวาหมุนกล้องรอบตัวน้อง และแตะสั้นๆ เพื่อลูบหัวน้องได้เลย!
      const frame = document.getElementById("pet-3d-frame");
      if (frame) {
        let dragging = false;
        let startX = 0;
        let moved = 0;

        frame.addEventListener("pointerdown", (e) => {
          if (!active) return;
          dragging = true;
          startX = e.clientX;
          moved = 0;
          frame.setPointerCapture?.(e.pointerId);
        });
        frame.addEventListener("pointermove", (e) => {
          if (!dragging || !active) return;
          const dx = e.clientX - startX;
          startX = e.clientX;
          moved += Math.abs(dx);
          targetOrbitYaw = clamp(targetOrbitYaw + dx * 0.011, -1.25, 1.25);
        });
        frame.addEventListener("pointerup", () => {
          if (!dragging) return;
          dragging = false;
          if (moved < 9) triggerAction("pet");
        });
        frame.addEventListener("pointercancel", () => { dragging = false; });
      }
    }

    function start({ isSoundEnabled, onEvolve } = {}) {
      const THREE = window.THREE;
      const host = document.getElementById("pet-3d-host");
      if (!THREE || !host) return;

      stop();
      loadState();
      bindUiOnce();
      onEvolveEffectFn = onEvolve || null;
      active = true;
      activeAction = null;
      orbitYaw = 0.18;
      targetOrbitYaw = 0.18;

      const stageInfo = getStageInfo();
      currentScale = stageInfo.scale;
      updateHud();
      setBubble(stageInfo.greet);
      setButtonsBusy(null);

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      } catch (_err) {
        active = false;
        return;
      }

      const rect = host.getBoundingClientRect();
      const w0 = Math.max(260, Math.floor(rect.width || 340));
      const h0 = Math.max(220, Math.floor(rect.height || 290));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w0, h0);
      host.innerHTML = "";
      host.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0c1d34);
      scene.fog = new THREE.FogExp2(0x10243f, 0.048);

      camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.1, 80);

      // แสงอบอุ่นสไตล์คืนคริสต์มาส
      const hemi = new THREE.HemisphereLight(0xbcd9ff, 0x4b3222, 0.92);
      scene.add(hemi);
      const warmKey = new THREE.DirectionalLight(0xffe7bd, 0.95);
      warmKey.position.set(3.2, 5.5, 4.2);
      scene.add(warmKey);
      const lanternLight = new THREE.PointLight(0xffbe66, 1.15, 9);
      lanternLight.position.set(-2.1, 1.8, 0.8);
      scene.add(lanternLight);

      // ลานหิมะวงกลมนุ่มๆ + ต้นคริสต์มาสจิ๋ว + โคมไฟไม้ข้างบ้าน
      const meadow = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.8, 0.5, 32),
        new THREE.MeshStandardMaterial({ color: 0xe6eff9, roughness: 0.88 })
      );
      meadow.position.y = -0.25;
      scene.add(meadow);

      const miniTree = new THREE.Group();
      const tConeMat = new THREE.MeshStandardMaterial({ color: 0x1e5738, roughness: 0.8 });
      const tc1 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 10), tConeMat);
      tc1.position.y = 0.82;
      const tc2 = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.0, 10), tConeMat);
      tc2.position.y = 1.45;
      const tStar = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe078 })
      );
      tStar.position.y = 2.02;
      miniTree.add(tc1, tc2, tStar);
      miniTree.position.set(1.85, 0, -1.45);
      scene.add(miniTree);

      // เสาโคมไฟไม้สีทองอบอุ่นด้านซ้าย
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.07, 1.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c3923, roughness: 0.8 })
      );
      post.position.set(-1.95, 0.95, -0.95);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe194 })
      );
      bulb.position.set(-1.95, 1.95, -0.95);
      scene.add(post, bulb);

      // หิมะตกเบาๆ ในฉากเลี้ยงกวาง
      const snowArr = new Float32Array(110 * 3);
      for (let i = 0; i < 110; i++) {
        snowArr[i * 3] = (Math.random() - 0.5) * 9;
        snowArr[i * 3 + 1] = Math.random() * 5;
        snowArr[i * 3 + 2] = (Math.random() - 0.5) * 8;
      }
      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute("position", new THREE.Float32BufferAttribute(snowArr, 3));
      const snowPoints = new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.82 })
      );
      scene.add(snowPoints);

      // สร้างน้องกวาง 3D และพร็อพท่าทางทั้ง 4
      deerObj = buildGrowableDeer3D(THREE);
      deerObj.applyGrowthStage(stageInfo.idx);
      deerObj.root.scale.setScalar(currentScale);
      scene.add(deerObj.root);

      propsObj = buildActionProps(THREE);
      scene.add(propsObj.carrot, propsObj.brush, propsObj.petHand, propsObj.danceCone);

      petAudio = createPetAudio(isSoundEnabled);

      resizeFn = () => {
        if (!renderer || !camera || !active) return;
        const r = host.getBoundingClientRect();
        const nw = Math.max(260, Math.floor(r.width || 340));
        const nh = Math.max(220, Math.floor(r.height || 290));
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener("resize", resizeFn);

      let lastMs = null;
      let elapsed = 0;

      function tick(nowMs) {
        if (!active || !renderer || !scene || !camera) return;
        if (lastMs === null) lastMs = nowMs;
        const dt = clamp((nowMs - lastMs) / 1000, 0.001, 0.05);
        lastMs = nowMs;
        elapsed += dt;

        // ขยายขนาดน้องกวางนุ่มนวลเวลาอัปขั้นเติบโต!
        const targetScale = getStageInfo().scale;
        currentScale += (targetScale - currentScale) * Math.min(1, dt * 4.5);
        deerObj.root.scale.setScalar(currentScale);

        // กล้องหมุนรอบตัวน้องอย่างนุ่มนวล
        orbitYaw += (targetOrbitYaw - orbitYaw) * Math.min(1, dt * 7);
        const camDist = lerp(3.45, 4.15, (currentScale - 0.72) / 0.42);
        camera.position.set(
          Math.sin(orbitYaw) * camDist,
          1.45 + (currentScale - 0.72) * 0.45,
          Math.cos(orbitYaw) * camDist
        );
        camera.lookAt(0, 0.92 * currentScale, 0.1);

        // อัปเดตหิมะในฉาก
        const sp = snowPoints.geometry.attributes.position;
        for (let i = 0; i < sp.count; i++) {
          let sy = sp.getY(i) - 0.65 * dt;
          const sx = sp.getX(i) + Math.sin(elapsed + i) * 0.14 * dt;
          if (sy < 0) sy = 4.8;
          sp.setXYZ(i, sx, sy, sp.getZ(i));
        }
        sp.needsUpdate = true;

        // ไฟกะพริบบนเขากวางขั้นโตเต็มวัย
        deerObj.antlerBulbs.forEach((b) => {
          const s = 0.82 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 5 + b.phase));
          b.mesh.scale.setScalar(s);
        });
        deerObj.royalRing.rotation.z = elapsed * 0.65;

        // รีเซ็ตท่าเริ่มต้นทุกเฟรมก่อนผสมอนิเมชัน
        propsObj.carrot.visible = false;
        propsObj.brush.visible = false;
        propsObj.petHand.visible = false;
        propsObj.danceCone.material.opacity = 0;

        deerObj.bodyGroup.position.set(0, Math.sin(elapsed * 2.4) * 0.025, 0);
        deerObj.bodyGroup.rotation.set(0, 0, 0);
        deerObj.neckPivot.rotation.set(0, 0, 0);
        deerObj.headPivot.rotation.set(Math.sin(elapsed * 1.4) * 0.04, Math.sin(elapsed * 0.9) * 0.08, Math.sin(elapsed * 1.1) * 0.05);
        deerObj.earL.rotation.z = Math.sin(elapsed * 3.1) * 0.06;
        deerObj.earR.rotation.z = -Math.sin(elapsed * 3.4) * 0.06;
        deerObj.tailPivot.rotation.z = Math.sin(elapsed * 4.5) * 0.2;
        deerObj.legs.forEach((l) => { l.hip.rotation.x = 0; l.hip.rotation.z = 0; });
        deerObj.setHappyFace(false, 0.36);

        // กะพริบตาธรรมชาติตอน Idle
        const blinkCycle = elapsed % 4.2;
        const blinkScale = blinkCycle > 4.02 && blinkCycle < 4.16 ? 0.1 : 1;
        deerObj.eyeMeshes.forEach((em) => { em.scale.y = blinkScale; });

        // -------------------------------------------------------------------
        // เล่นอนิเมชันเฉพาะของแต่ละท่าทาง (feed / brush / pet / dance)
        // -------------------------------------------------------------------
        if (activeAction) {
          activeAction.t += dt;
          const at = activeAction.t;
          const p = clamp(at / activeAction.dur, 0, 1);

          if (activeAction.type === "feed") {
            // 1) ท่าให้อาหาร: ก้มคอยื่นปากเคี้ยวแครอทงั่มๆ 3 คำ + กระโดดดีใจ!
            const s = currentScale;
            propsObj.carrot.visible = p < 0.78;
            const biteStep = p < 0.25 ? 1.0 : p < 0.5 ? 0.7 : 0.38;
            propsObj.carrot.scale.setScalar(biteStep * s);
            propsObj.carrot.position.set(0, 1.38 * s + Math.sin(at * 10) * 0.03, 1.32 * s);
            propsObj.carrot.rotation.set(0, -0.3, 0.2 + Math.sin(at * 12) * 0.08);

            if (p < 0.76) {
              deerObj.neckPivot.rotation.x = 0.34;
              deerObj.headPivot.rotation.x = Math.sin(at * 19) * 0.16;
              deerObj.earL.rotation.z = 0.14 + Math.sin(at * 19) * 0.12;
              deerObj.earR.rotation.z = -0.14 - Math.sin(at * 19) * 0.12;
              deerObj.tailPivot.rotation.z = Math.sin(at * 15) * 0.42;

              // เศษแครอทกระเด็นทุกคำที่เคี้ยว!
              if ((p > 0.22 && activeAction.biteMark < 1) || (p > 0.48 && activeAction.biteMark < 2) || (p > 0.72 && activeAction.biteMark < 3)) {
                activeAction.biteMark += 1;
                spawn3DBurst(THREE, { x: 0, y: 1.42 * s, z: 1.15 * s }, 0xf58a2e, 6, "crumb");
              }
            } else {
              // เคี้ยวหมดแล้วกระโดดดึ๋งดีใจ!
              const hop = Math.sin(((p - 0.76) / 0.24) * Math.PI);
              deerObj.bodyGroup.position.y = hop * 0.26;
              deerObj.setHappyFace(true, 0.72);
            }
          } else if (activeAction.type === "brush") {
            // 2) ท่าหวีขน: แปรงสีทองปัดลูบตามคอและแผ่นหลังเป็นจังหวะ + ตาหยีฟิน!
            const s = currentScale;
            propsObj.brush.visible = true;
            const stroke = Math.sin(at * 5.2);
            propsObj.brush.position.set(
              0.24 * s,
              (1.32 + Math.abs(stroke) * 0.06) * s,
              (0.05 + stroke * 0.45) * s
            );
            propsObj.brush.rotation.set(0.25, 0.4, -0.35 + stroke * 0.14);

            deerObj.setHappyFace(true, 0.62);
            deerObj.neckPivot.rotation.z = -0.14;
            deerObj.headPivot.rotation.set(-0.08, 0.12, -0.18 + stroke * 0.08);
            deerObj.earL.rotation.z = -0.22;
            deerObj.earR.rotation.z = 0.22;
            deerObj.tailPivot.rotation.z = Math.sin(at * 16) * 0.45;
          } else if (activeAction.type === "pet") {
            // 3) ท่าลูบตัว: มือถุงมือแดงลูบหัวไปมา + นัวเนีย + แก้มแดงแจ๋!
            const s = currentScale;
            propsObj.petHand.visible = true;
            const rub = Math.sin(at * 7.5);
            propsObj.petHand.position.set(rub * 0.14 * s, (2.06 + Math.abs(rub) * 0.04) * s, 0.74 * s);
            propsObj.petHand.rotation.set(0.25, 0, -rub * 0.18);

            deerObj.setHappyFace(true, 0.85);
            deerObj.neckPivot.rotation.x = -0.14;
            deerObj.headPivot.rotation.set(-0.18 + rub * 0.06, rub * 0.1, rub * 0.14);
            deerObj.earL.rotation.z = -0.34;
            deerObj.earR.rotation.z = 0.34;
            deerObj.bodyGroup.position.y = Math.abs(rub) * 0.05;
            deerObj.tailPivot.rotation.z = Math.sin(at * 22) * 0.55;
          } else if (activeAction.type === "dance") {
            // 4) ท่าเต้นโชว์: เต้นสลับขา -> กระโดดหมุนตัว 360° -> โค้งคำนับสุดน่ารัก!
            deerObj.setHappyFace(true, 0.78);
            propsObj.danceCone.material.opacity = 0.22 + Math.sin(at * 10) * 0.06;
            propsObj.danceCone.rotation.y = at * 2.2;

            if (p < 0.44) {
              // ช่วงที่ 1: เต้นย่ำเท้าสลับซ้ายขวา
              const beat = at * 11;
              deerObj.bodyGroup.position.y = Math.abs(Math.sin(beat)) * 0.2;
              deerObj.bodyGroup.rotation.z = Math.sin(beat * 0.5) * 0.16;
              deerObj.headPivot.rotation.z = -Math.sin(beat * 0.5) * 0.25;
              deerObj.legs.forEach((l) => {
                l.hip.rotation.x = Math.sin(beat + (l.front ? 0 : Math.PI) + l.side * Math.PI) * 0.58;
              });
            } else if (p < 0.74) {
              // ช่วงที่ 2: กระโดดหมุนตัว 360° กลางอากาศ!
              const spP = (p - 0.44) / 0.3;
              deerObj.bodyGroup.position.y = Math.sin(spP * Math.PI) * 0.56;
              deerObj.bodyGroup.rotation.y = spP * Math.PI * 2;
              deerObj.legs.forEach((l) => { l.hip.rotation.x = l.front ? -0.45 : 0.45; });
            } else {
              // ช่วงที่ 3: โค้งคำนับขอบคุณแบมอย่างน่ารัก!
              const bowP = Math.sin(((p - 0.74) / 0.26) * Math.PI);
              deerObj.bodyGroup.rotation.x = bowP * 0.22;
              deerObj.neckPivot.rotation.x = bowP * 0.42;
              deerObj.headPivot.rotation.x = bowP * 0.26;
              deerObj.legs.forEach((l) => { if (l.front) l.hip.rotation.x = -bowP * 0.48; });
            }
            deerObj.tailPivot.rotation.z = Math.sin(at * 20) * 0.55;
          }

          if (p >= 1) {
            activeAction = null;
            setButtonsBusy(null);
          }
        }

        // อัปเดตพาร์ติเคิล 3D (หัวใจ ดาว เศษแครอท)
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.life -= b.decay * dt;
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.vy -= 1.2 * dt;
          b.mesh.rotation.y += 4.5 * dt;
          b.mesh.material.opacity = clamp(b.life, 0, 1);
          if (b.life <= 0) {
            scene.remove(b.mesh);
            b.mesh.geometry?.dispose?.();
            b.mesh.material?.dispose?.();
            bursts.splice(i, 1);
          }
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      active = false;
      activeAction = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (resizeFn) {
        window.removeEventListener("resize", resizeFn);
        resizeFn = null;
      }
      if (petAudio) {
        petAudio.stopAll();
        petAudio = null;
      }
      clearBursts();
      if (scene) {
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose?.();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m.dispose?.());
          }
        });
        scene = null;
      }
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss?.();
        renderer.domElement?.remove();
        renderer = null;
      }
      deerObj = null;
      propsObj = null;
    }

    return { start, stop, triggerAction };
  })();
})();
