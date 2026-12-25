/* ==========================================================================
   First-Person POV 3D Intro Cutscenes for Stages 1–10 (Three.js WebGL)
   --------------------------------------------------------------------------
   - มุมมองบุคคลที่ 1 (POV) ต่อเนื่องในหมู่บ้านคริสต์มาสยามค่ำคืนเดียวกัน
   - ความยาวกระชับ 3.5–3.8 วินาทีต่อด่าน ลื่น 60fps บนมือถือ (100dvh)
   - มือ POV สวมถุงมือไหมพรมสีแดงขอบขนสัตว์สีขาว
   - เคลียร์ requestAnimationFrame, setTimeout และหยุดเสียง Web Audio ทันทีเมื่อจบหรือกดข้าม
   ========================================================================== */

(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const rangeT = (t, t0, t1) => smooth((t - t0) / Math.max(0.0001, t1 - t0));

  const STAGE_META = {
    1: { dur: 3.7, indoor: false, caption: "ถุงของขวัญบนเมฆรั่วแล้ว! รีบยื่นถุงเท้ารอรับเร็ว! 🧦✨" },
    2: { dur: 3.7, indoor: true,  caption: "ซ่อนตั๋วทองลงกล่อง... อ้าว กล่องแฝดเลื่อนมาประกบเฉยเลย! 🎁" },
    3: { dur: 3.6, indoor: true,  caption: "ลมหิมะพัดการ์ดทั้ง 12 ใบปลิวมาเรียงคว่ำหน้าบนโต๊ะแล้ว! ❄️" },
    4: { dur: 3.6, indoor: false, caption: "วิ่งฝ่าถนนหิมะ... ฮึบ! กระโดดข้ามหัวสโนว์แมนเลย! ☃️💨" },
    5: { dur: 3.8, indoor: false, caption: "ต้นคริสต์มาสยักษ์ส่งสัญญาณไฟ 4 สีท้าให้จำจังหวะ! 💡🎄" },
    6: { dur: 3.6, indoor: false, caption: "ชะโงกดูปล่องไฟบนหลังคา... นั่นแน่ สโนว์แมนโผล่มาทักทาย! ⛄" },
    7: { dur: 3.5, indoor: true,  caption: "เอ๊ะ... เมื่อกี้เหมือนมีของชิ้นนึงแอบขยับตาดุ๊กดิ๊กนะ! 👀" },
    8: { dur: 3.6, indoor: false, caption: "แม่กุญแจสีทองหน้าประตูโบราณ... จับจังหวะแสงตรงกลางให้ดี! 🔐" },
    9: { dur: 3.8, indoor: false, caption: "ประตูเปิดออกแล้ว— ว้าย! ลมพัดตั๋วทองแตกเป็น 9 ชิ้นเลย! 🧩" },
    10: { dur: 3.8, indoor: false, caption: "ชิ้นส่วนรวมร่างเป็นกล่องของขวัญยักษ์แล้ว เตรียมรัวแตะแกะเลย!! 🎁✨" },
  };

  // ==========================================================================
  // Web Audio SFX สำหรับคัตซีนเปิดตัว (หยุดเสียงทันที 100% เมื่อกดข้ามหรือจบฉาก)
  // ==========================================================================
  function createIntroAudio(isSoundEnabledFn) {
    let ctx = null;
    const activeNodes = new Set();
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

    function trackNode(node) {
      activeNodes.add(node);
      node.onended = () => activeNodes.delete(node);
    }

    function tone(freq, dur, { type = "sine", vol = 0.18, delay = 0, slideTo = null } = {}) {
      const c = getCtx();
      if (!c || !freq) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      trackNode(osc);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    function noise(dur, { vol = 0.14, lp = 950, hp = 0, delay = 0 } = {}) {
      const c = getCtx();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      const src = c.createBufferSource();
      src.buffer = buf;
      let chain = src;

      if (hp > 0) {
        const hpf = c.createBiquadFilter();
        hpf.type = "highpass";
        hpf.frequency.value = hp;
        chain.connect(hpf);
        chain = hpf;
      }
      const lpf = c.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = lp;
      chain.connect(lpf);

      const g = c.createGain();
      const t0 = c.currentTime + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.06, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      lpf.connect(g);
      g.connect(c.destination);
      trackNode(src);
      src.start(t0);
      src.stop(t0 + dur + 0.04);
    }

    function once(key, fn) {
      if (fired.has(key)) return;
      fired.add(key);
      fn();
    }

    function runStageCues(stage, t) {
      switch (stage) {
        case 1:
          if (t >= 0.05) once("wind1", () => noise(1.3, { vol: 0.1, lp: 650 }));
          if (t >= 0.98) once("drop1", () => {
            tone(740, 0.26, { type: "sine", vol: 0.16, slideTo: 240 });
            tone(190, 0.11, { type: "triangle", vol: 0.22, delay: 0.24 });
          });
          if (t >= 1.55) once("drop2", () => {
            tone(880, 0.22, { type: "sine", vol: 0.14, slideTo: 300 });
            tone(220, 0.1, { type: "triangle", vol: 0.2, delay: 0.2 });
          });
          break;

        case 2:
          if (t >= 0.12) once("spark2", () => {
            [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) =>
              tone(f, 0.28, { type: "sine", vol: 0.12, delay: i * 0.07 })
            );
          });
          if (t >= 1.42) once("pok2", () => {
            tone(240, 0.09, { type: "triangle", vol: 0.26, slideTo: 130 });
            noise(0.06, { vol: 0.12, lp: 500 });
          });
          if (t >= 2.0) once("slide2", () => noise(0.45, { vol: 0.09, lp: 800 }));
          if (t >= 2.98) once("hop2", () => tone(340, 0.14, { type: "sine", vol: 0.18, slideTo: 540 }));
          break;

        case 3:
          if (t >= 0.05) once("wind3", () => noise(1.4, { vol: 0.13, lp: 1200, hp: 240 }));
          for (let i = 0; i < 8; i++) {
            const trig = 1.35 + i * 0.14;
            if (t >= trig) {
              once(`card_${i}`, () => {
                noise(0.055, { vol: 0.13, lp: 1800, hp: 500 });
                tone(320 + i * 32, 0.06, { type: "triangle", vol: 0.12 });
              });
            }
          }
          break;

        case 4:
          [0.14, 0.48, 0.82, 1.16].forEach((st, idx) => {
            if (t >= st) once(`step4_${idx}`, () => noise(0.09, { vol: 0.14, lp: 950, hp: 300 }));
          });
          if (t >= 1.78) once("boing4", () => {
            tone(260, 0.28, { type: "sine", vol: 0.24, slideTo: 680 });
            tone(520, 0.2, { type: "triangle", vol: 0.14, delay: 0.06, slideTo: 880 });
          });
          break;

        case 5:
          [0.18, 0.58].forEach((st, idx) => {
            if (t >= st) once(`step5_${idx}`, () => noise(0.09, { vol: 0.1, lp: 800 }));
          });
          [
            [1.82, 523.25],
            [2.14, 659.25],
            [2.46, 783.99],
            [2.78, 987.77],
          ].forEach(([st, freq], idx) => {
            if (t >= st) once(`bulb5_${idx}`, () => {
              tone(freq, 0.34, { type: "sine", vol: 0.22 });
              tone(freq * 2, 0.18, { type: "triangle", vol: 0.08 });
            });
          });
          break;

        case 6:
          if (t >= 0.98) once("pop6_1", () => tone(340, 0.13, { type: "sine", vol: 0.22, slideTo: 660 }));
          if (t >= 1.92) once("pop6_2", () => tone(440, 0.13, { type: "triangle", vol: 0.2, slideTo: 820 }));
          break;

        case 7:
          [1.05, 1.38, 1.71, 2.02].forEach((st, idx) => {
            if (t >= st) once(`tick7_${idx}`, () =>
              tone(idx % 2 === 0 ? 780 : 620, 0.05, { type: "triangle", vol: 0.15 })
            );
          });
          if (t >= 2.1) once("wink7", () => {
            tone(1046.5, 0.14, { type: "sine", vol: 0.2, slideTo: 1567.98 });
            tone(1975.5, 0.22, { type: "triangle", vol: 0.12, delay: 0.07 });
          });
          break;

        case 8:
          if (t >= 0.92) once("clack8", () => {
            tone(190, 0.08, { type: "sawtooth", vol: 0.14, slideTo: 110 });
            tone(920, 0.06, { type: "triangle", vol: 0.18 });
          });
          if (t >= 1.52) once("charge8", () => {
            tone(280, 1.42, { type: "sine", vol: 0.14, slideTo: 980 });
          });
          if (t >= 2.98) once("ping8", () => {
            tone(1046.5, 0.35, { type: "sine", vol: 0.24 });
            tone(1567.98, 0.3, { type: "triangle", vol: 0.15, delay: 0.04 });
          });
          break;

        case 9:
          if (t >= 0.12) once("dropLock9", () => tone(620, 0.12, { type: "triangle", vol: 0.16, slideTo: 240 }));
          if (t >= 0.56) once("creak9", () => tone(155, 0.68, { type: "sawtooth", vol: 0.08, slideTo: 215 }));
          if (t >= 1.92) once("wind9", () => noise(0.85, { vol: 0.18, lp: 1500, hp: 280 }));
          for (let i = 0; i < 6; i++) {
            const st = 2.82 + i * 0.08;
            if (t >= st) once(`tile9_${i}`, () => tone(680 + i * 75, 0.06, { type: "triangle", vol: 0.15 }));
          }
          break;

        case 10:
          if (t >= 0.08) once("gather10", () => tone(360, 0.92, { type: "sine", vol: 0.16, slideTo: 1174.66 }));
          if (t >= 1.02) once("burst10", () => {
            [783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.28, { type: "sine", vol: 0.16, delay: i * 0.04 }));
          });
          if (t >= 1.72) once("thud10", () => {
            tone(125, 0.26, { type: "sine", vol: 0.3, slideTo: 48 });
            noise(0.2, { vol: 0.2, lp: 340 });
          });
          if (t >= 2.45) once("rumble10", () => {
            tone(523.25, 0.5, { type: "sine", vol: 0.11, slideTo: 659.25 });
          });
          break;

        default:
          break;
      }
    }

    function stopAll() {
      fired.clear();
      activeNodes.forEach((node) => {
        try {
          node.stop(0);
          node.disconnect();
        } catch (_e) {
          /* ignore already stopped */
        }
      });
      activeNodes.clear();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    }

    return { runStageCues, stopAll };
  }

  // ==========================================================================
  // โมเดลและพื้นหลังร่วม (หมู่บ้านคริสต์มาสยามค่ำคืน & มือถุงมือแดงขอบขนขาว)
  // ==========================================================================
  function createGlowTex(THREE, c0, c1) {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 96;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(48, 48, 3, 48, 48, 46);
    gr.addColorStop(0, c0);
    gr.addColorStop(0.42, c1);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    return new THREE.CanvasTexture(c);
  }

  function createMiniTicketTex(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 176;
    const g = c.getContext("2d");
    g.fillStyle = "#FFF7E2";
    g.fillRect(0, 0, 256, 176);
    g.fillStyle = "#8C2634";
    g.fillRect(0, 0, 256, 48);
    g.strokeStyle = "#D4A149";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 248, 168);
    g.fillStyle = "#FFE39E";
    g.font = "bold 18px sans-serif";
    g.textAlign = "center";
    g.fillText("MYSTERY VOUCHER", 128, 30);
    g.fillStyle = "#7D2330";
    g.font = "bold 22px sans-serif";
    g.fillText("FOR BAM ★ 28 DEC", 128, 96);
    g.fillStyle = "#3E281A";
    for (let x = 36; x < 220; x += 10) g.fillRect(x, 126, x % 3 === 0 ? 5 : 3, 26);
    return new THREE.CanvasTexture(c);
  }

  // มือตัวละครสวมถุงมือไหมพรมสีแดงขอบขนสัตว์สีขาว + ชายผ้าพันคอแดง
  function buildPovRig(THREE) {
    const rig = new THREE.Group();
    const mittenMat = new THREE.MeshStandardMaterial({ color: 0xb62c3c, roughness: 0.78 });
    const furCuffMat = new THREE.MeshStandardMaterial({ color: 0xfffcf7, roughness: 0.92 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x7d202c, roughness: 0.85 });

    function makeHand(side) {
      const h = new THREE.Group();
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.34, 12), coatMat);
      sleeve.rotation.x = 1.15;
      sleeve.rotation.z = -side * 0.16;
      sleeve.position.set(side * 0.025, -0.11, 0.16);
      h.add(sleeve);

      // ขอบขนสัตว์สีขาวฟูๆ
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.025, 10, 18), furCuffMat);
      cuff.rotation.x = 1.15 - Math.PI / 2;
      cuff.position.set(0, -0.02, 0.02);
      h.add(cuff);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mittenMat);
      palm.scale.set(0.92, 0.74, 1.28);
      palm.position.set(0, 0.012, -0.055);
      h.add(palm);

      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mittenMat);
      thumb.scale.set(0.9, 0.85, 1.3);
      thumb.position.set(-side * 0.058, 0.016, -0.032);
      thumb.rotation.y = side * 0.46;
      h.add(thumb);

      h.visible = false;
      rig.add(h);
      return h;
    }

    const left = makeHand(-1);
    const right = makeHand(1);

    // ชายผ้าพันคอสีแดงสำหรับด่าน 4 (ปลิวผ่านมุมจอตอนกระโดด)
    const scarf = new THREE.Group();
    scarf.visible = false;
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc93041, roughness: 0.75, side: THREE.DoubleSide });
    const scarfGeo = new THREE.PlaneGeometry(0.15, 0.56, 2, 8);
    const scarfMesh = new THREE.Mesh(scarfGeo, scarfMat);
    scarf.add(scarfMesh);
    const fringe = new THREE.Mesh(
      new THREE.BoxGeometry(0.155, 0.04, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xf6d88b, roughness: 0.6 })
    );
    fringe.position.y = -0.27;
    scarf.add(fringe);
    rig.add(scarf);

    return { rig, left, right, scarf, scarfGeo };
  }

  // สร้างกล่องของขวัญ 3D มาตรฐาน (แดงเบอร์กันดี + ริบบิ้นทอง)
  function makeGiftBox3D(THREE, size = 0.52, bodyHex = 0xa42a39, ribHex = 0xf3cc76) {
    const g = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.5 });
    const lMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42 });
    const rMat = new THREE.MeshStandardMaterial({ color: ribHex, metalness: 0.35, roughness: 0.32 });

    const bodyH = size * 0.78;
    const body = new THREE.Mesh(new THREE.BoxGeometry(size, bodyH, size), bMat);
    body.position.y = bodyH / 2;
    g.add(body);

    const rv1 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.18, bodyH + 0.005, size + 0.012), rMat);
    rv1.position.y = bodyH / 2;
    const rv2 = new THREE.Mesh(new THREE.BoxGeometry(size + 0.012, bodyH + 0.005, size * 0.18), rMat);
    rv2.position.y = bodyH / 2;
    g.add(rv1, rv2);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, bodyH, -size / 2);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.08, size * 0.22, size * 1.08), lMat);
    lid.position.set(0, size * 0.11, size / 2);
    lidPivot.add(lid);

    const lr1 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.2, size * 0.23, size * 1.1), rMat);
    lr1.position.set(0, size * 0.11, size / 2);
    const lr2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.1, size * 0.23, size * 0.2), rMat);
    lr2.position.set(0, size * 0.11, size / 2);
    lidPivot.add(lr1, lr2);

    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(size * 0.14, size * 0.035, 8, 14), rMat);
      loop.position.set(s * size * 0.12, size * 0.27, size / 2);
      loop.rotation.z = -s * 0.45;
      lidPivot.add(loop);
    });

    g.add(lidPivot);
    g.userData.lidPivot = lidPivot;
    return g;
  }

  // สร้างตุ๊กตาหิมะ 3D น่ารักกวนๆ
  function makeSnowman3D(THREE) {
    const g = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf9fcff, roughness: 0.75 });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x241914 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xe97724, roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc23242, roughness: 0.6 });

    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), snowMat);
    b1.position.y = 0.38;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), snowMat);
    b2.position.y = 0.96;
    g.add(b1, b2);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), redMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.74;
    g.add(scarf);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 8), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.97, 0.34);
    g.add(nose);

    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkMat);
      eye.position.set(s * 0.11, 1.05, 0.27);
      g.add(eye);
    });

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14), darkMat);
    brim.position.y = 1.24;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.26, 14), darkMat);
    hat.position.y = 1.38;
    g.add(brim, hat);
    return g;
  }

  // สร้างบรรยากาศพื้นฐานของหมู่บ้านคริสต์มาสยามค่ำคืน + หิมะปลิวมีมิติใกล้-ไกล
  function setupCommonAtmosphere(THREE, scene, indoor) {
    if (indoor) {
      scene.background = new THREE.Color(0x1f1312);
      scene.fog = new THREE.FogExp2(0x1f1312, 0.045);

      const hemi = new THREE.HemisphereLight(0xffe0b2, 0x3b2119, 0.88);
      scene.add(hemi);
      const lamp = new THREE.PointLight(0xffbe6b, 1.4, 12);
      lamp.position.set(1.4, 2.6, 0.8);
      scene.add(lamp);

      // ผนังกระท่อมไม้และโต๊ะไม้อบอุ่น
      const cabinWall = new THREE.Mesh(
        new THREE.BoxGeometry(9, 5.5, 9),
        new THREE.MeshStandardMaterial({ color: 0x3b231d, roughness: 0.9, side: THREE.BackSide })
      );
      cabinWall.position.set(0, 2.2, -1.6);
      scene.add(cabinWall);

      // หน้าต่างกระท่อมเห็นหิมะสีน้ำเงินยามค่ำคืนข้างนอก
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 1.5),
        new THREE.MeshBasicMaterial({ color: 0x0b1f3a })
      );
      win.position.set(0, 2.25, -6.05);
      scene.add(win);

      // สายไฟคริสต์มาสประดับเหนือหน้าต่าง
      const bulbCols = [0xffe394, 0xff7b8b, 0x7ef0a9];
      for (let i = 0; i < 9; i++) {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 8, 8),
          new THREE.MeshBasicMaterial({ color: bulbCols[i % 3] })
        );
        b.position.set(-1.8 + i * 0.45, 3.15 - Math.sin((i / 8) * Math.PI) * 0.22, -5.85);
        scene.add(b);
      }

      const table = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.16, 2.5),
        new THREE.MeshStandardMaterial({ color: 0x6b4128, roughness: 0.72 })
      );
      table.position.set(0, 0.78, -1.55);
      scene.add(table);
    } else {
      scene.background = new THREE.Color(0x071528);
      scene.fog = new THREE.FogExp2(0x0a1c34, 0.032);

      const hemi = new THREE.HemisphereLight(0x9ec5ff, 0x31231e, 0.85);
      scene.add(hemi);
      const dir = new THREE.DirectionalLight(0xfff0d4, 0.8);
      dir.position.set(-6, 12, 5);
      scene.add(dir);

      // พื้นลานหิมะในหมู่บ้าน
      const snowGround = new THREE.Mesh(
        new THREE.PlaneGeometry(70, 70),
        new THREE.MeshStandardMaterial({ color: 0xdce8f5, roughness: 0.88 })
      );
      snowGround.rotation.x = -Math.PI / 2;
      scene.add(snowGround);

      // ดวงดาวบนฟ้า
      const sArr = new Float32Array(160 * 3);
      for (let i = 0; i < 160; i++) {
        sArr[i * 3] = (Math.random() - 0.5) * 56;
        sArr[i * 3 + 1] = 5 + Math.random() * 24;
        sArr[i * 3 + 2] = -8 - Math.random() * 34;
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute("position", new THREE.Float32BufferAttribute(sArr, 3));
      scene.add(
        new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xfff5d6, size: 0.16, transparent: true, opacity: 0.85 }))
      );

      // ต้นสนและหน้าต่างบ้านอบอุ่นไกลๆ ให้เป็นหมู่บ้านเดียวกันทุกด่าน
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x19462f, roughness: 0.88 });
      const winMat = new THREE.MeshBasicMaterial({ color: 0xffd57a });
      const houseMat = new THREE.MeshStandardMaterial({ color: 0x6e332f, roughness: 0.8 });
      for (let i = 0; i < 12; i++) {
        const ang = -Math.PI * 0.12 - (i / 11) * Math.PI * 0.76;
        const dist = 11 + (i % 3) * 3.5;
        const tree = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.1, 7), pineMat);
        tree.position.set(Math.cos(ang) * dist, 1.55, Math.sin(ang) * dist);
        scene.add(tree);

        if (i % 3 === 1) {
          const cottage = new THREE.Group();
          const hBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 1.9), houseMat);
          hBody.position.y = 0.8;
          const hWin = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), winMat);
          hWin.position.set(0, 0.9, 0.97);
          cottage.add(hBody, hWin);
          cottage.position.set(Math.cos(ang) * (dist + 2.5), 0, Math.sin(ang) * (dist + 2.5));
          cottage.lookAt(0, 0.8, 0);
          scene.add(cottage);
        }
      }
    }

    // เกล็ดหิมะ / ละอองแสงวิบวับมีมิติใกล้-ไกล (Depth particles)
    const pCount = indoor ? 70 : 180;
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (Math.random() - 0.5) * 9;
      pArr[i * 3 + 1] = Math.random() * 5.5;
      pArr[i * 3 + 2] = 1.5 - Math.random() * 11;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.Float32BufferAttribute(pArr, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: indoor ? 0xffe49c : 0xffffff,
        size: indoor ? 0.045 : 0.075,
        transparent: true,
        opacity: indoor ? 0.65 : 0.86,
      })
    );
    scene.add(particles);

    return { particles, indoor };
  }

  // ==========================================================================
  // ตัวสร้างฉากเฉพาะของทั้ง 10 ด่าน (Stage 1 – Stage 10)
  // ==========================================================================
  function buildStageDirector(THREE, stage, scene, camera, pov, helpers) {
    const { warmGlowTex, miniTicketTex, setFlash, setVignette, setBeam } = helpers;
    const look = new THREE.Vector3();

    // ------------------------------------------------------------------------
    // ด่าน 1: Catch the Gifts (ถุงของขวัญสั่นบนเมฆ -> ของร่วง -> ยื่นถุงเท้ารอรับ)
    // ------------------------------------------------------------------------
    if (stage === 1) {
      const cloud = new THREE.Group();
      const cMat = new THREE.MeshStandardMaterial({ color: 0xe6f0fb, roughness: 0.9 });
      [-0.7, 0, 0.7].forEach((cx, idx) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.85 : 0.65, 12, 10), cMat);
        p.scale.set(1.2, 0.65, 1);
        p.position.set(cx, 0, 0);
        cloud.add(p);
      });
      // ถุงผ้าสีแดงใหญ่บนก้อนเมฆ
      const sack = new THREE.Group();
      const sackBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xb62939, roughness: 0.68 })
      );
      sackBody.scale.set(1, 1.18, 0.95);
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.055, 8, 14),
        new THREE.MeshStandardMaterial({ color: 0xf4cb6e, roughness: 0.35 })
      );
      tie.rotation.x = Math.PI / 2;
      tie.position.y = 0.66;
      sack.add(sackBody, tie);
      sack.position.y = 0.58;
      cloud.add(sack);
      cloud.position.set(0, 5.8, -3.4);
      scene.add(cloud);

      // ของขวัญ ดาวทอง และก้อนถ่านที่ร่วงเฉียดหน้ากล้อง
      const drops = [];
      const dropSpecs = [
        { kind: "gift", x: -0.36, z: -1.65, delay: 0.95, col: 0xc23546 },
        { kind: "star", x: 0.28, z: -1.35, delay: 1.12 },
        { kind: "coal", x: -0.14, z: -1.15, delay: 1.28 },
        { kind: "gift", x: 0.42, z: -1.85, delay: 1.45, col: 0x2b6e46 },
        { kind: "star", x: -0.05, z: -1.45, delay: 1.66 },
      ];
      dropSpecs.forEach((sp) => {
        let m;
        if (sp.kind === "gift") m = makeGiftBox3D(THREE, 0.34, sp.col);
        else if (sp.kind === "star") {
          m = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.2, 0),
            new THREE.MeshStandardMaterial({ color: 0xf7cf65, emissive: 0x6b4a08, roughness: 0.25 })
          );
        } else {
          m = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.17, 0),
            new THREE.MeshStandardMaterial({ color: 0x2b2726, roughness: 0.92 })
          );
        }
        m.visible = false;
        scene.add(m);
        drops.push({ mesh: m, ...sp });
      });

      // ถุงเท้าคริสต์มาสที่สองมือยื่นออกไปรอรับ
      const stocking = new THREE.Group();
      const stBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.17, 0.36, 14),
        new THREE.MeshStandardMaterial({ color: 0xb92d3d, roughness: 0.65 })
      );
      const stCuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.055, 10, 18),
        new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.9 })
      );
      stCuff.rotation.x = Math.PI / 2;
      stCuff.position.y = 0.18;
      const stToe = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x9c2231, roughness: 0.7 })
      );
      stToe.position.set(0.12, -0.13, -0.04);
      stocking.add(stBody, stCuff, stToe);
      pov.rig.add(stocking);

      pov.left.visible = true;
      pov.right.visible = true;

      return (t, hs) => {
        // ถุงบนเมฆสั่นแรงๆ
        const shakeAmp = t < 1.5 ? 0.16 : 0.04;
        sack.rotation.z = Math.sin(t * 36) * shakeAmp;
        sack.position.x = Math.cos(t * 42) * shakeAmp * 0.45;

        drops.forEach((d) => {
          const lt = t - d.delay;
          if (lt < 0) {
            d.mesh.visible = false;
            return;
          }
          d.mesh.visible = true;
          d.mesh.position.set(d.x, 5.6 - lt * lt * 3.2, d.z + lt * 0.38);
          d.mesh.rotation.set(lt * 3.1, lt * 2.4, lt * 1.8);
        });

        const panDown = rangeT(t, 1.55, 2.75);
        const zoomIn = rangeT(t, 3.05, 3.7);
        const breathe = Math.sin(t * 2.6) * 0.018;

        camera.position.set(0, 1.62 + breathe - zoomIn * 0.14, lerp(0.4, 0.18, zoomIn));
        look.set(0, lerp(5.9, 1.02 - zoomIn * 0.24, panDown), -3.2);
        camera.lookAt(look);

        // สองมือยื่นถุงเท้าคริสต์มาสออกไปด้านหน้าเมื่อก้มลง
        const reach = rangeT(t, 1.75, 2.7);
        const hy = lerp(-0.56, -0.22 + zoomIn * 0.08, reach);
        const hz = lerp(-0.42, -0.62 + zoomIn * 0.18, reach);
        pov.left.position.set(-hs * 0.92, hy, hz);
        pov.right.position.set(hs * 0.92, hy, hz);
        pov.left.rotation.set(0.32, 0.22, 0.12);
        pov.right.rotation.set(0.32, -0.22, -0.12);

        stocking.visible = reach > 0.04;
        stocking.position.set(0, hy + 0.02, hz - 0.1);
        stocking.rotation.set(0.35 + zoomIn * 0.35, 0, 0);

        setFlash(rangeT(t, 3.42, 3.7), "gold");
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 2: Mystery Box Shuffle (วางตั๋วทองลงกล่อง ปิดฝา กล่องแฝดเลื่อนประกบ 3 ใบ)
    // ------------------------------------------------------------------------
    if (stage === 2) {
      const boxCenter = makeGiftBox3D(THREE, 0.52);
      const boxLeft = makeGiftBox3D(THREE, 0.52);
      const boxRight = makeGiftBox3D(THREE, 0.52);

      boxCenter.position.set(0, 0.86, -1.55);
      boxLeft.position.set(-2.5, 0.86, -1.55);
      boxRight.position.set(2.5, 0.86, -1.55);
      scene.add(boxCenter, boxLeft, boxRight);

      const ticket = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.01),
        new THREE.MeshStandardMaterial({
          map: miniTicketTex,
          emissive: 0x6b470c,
          emissiveIntensity: 0.45,
          roughness: 0.3,
        })
      );
      scene.add(ticket);

      const tGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        })
      );
      tGlow.scale.set(0.68, 0.68, 1);
      ticket.add(tGlow);

      pov.left.visible = true;
      pov.right.visible = true;

      return (t, hs) => {
        // วางตั๋วลงกล่อง (0 - 1.25s) -> ปิดฝาดังป๊อก (1.25 - 1.65s)
        const placeT = rangeT(t, 0.08, 1.22);
        const closeLid = rangeT(t, 1.22, 1.56);
        const stepBack = rangeT(t, 1.72, 2.75);
        const slideTwins = rangeT(t, 1.88, 2.85);
        const hopP = clamp((t - 2.95) / 0.42, 0, 1);
        const hopY = Math.sin(hopP * Math.PI) * 0.19;

        ticket.visible = t < 1.48;
        ticket.position.set(0, lerp(1.52, 1.06, placeT), lerp(-0.98, -1.55, placeT));
        ticket.rotation.set(lerp(-0.35, -1.25, placeT), Math.sin(t * 4) * 0.08, 0);

        // เปิดฝาค้างไว้ก่อนแล้วตบปิดป๊อก!
        boxCenter.userData.lidPivot.rotation.x = lerp(-1.85, 0, closeLid);
        boxLeft.userData.lidPivot.rotation.x = 0;
        boxRight.userData.lidPivot.rotation.x = 0;

        boxLeft.position.x = lerp(-2.45, -0.78, slideTwins);
        boxRight.position.x = lerp(2.45, 0.78, slideTwins);

        boxCenter.position.y = 0.86 + hopY;
        boxLeft.position.y = 0.86 + hopY;
        boxRight.position.y = 0.86 + hopY;

        const walkBob = Math.sin(t * 7) * 0.015;
        camera.position.set(0, lerp(1.64, 1.74, stepBack) + walkBob, lerp(0.05, 0.58, stepBack));
        look.set(0, 1.06, -1.55);
        camera.lookAt(look);

        // มือประคองตั๋วแล้วถอยกลับเข้าหาตัว
        const retract = rangeT(t, 1.25, 2.1);
        pov.left.position.set(-hs * lerp(0.75, 1.05, retract), lerp(-0.18, -0.46, retract), lerp(-0.58, -0.42, retract));
        pov.right.position.set(hs * lerp(0.75, 1.05, retract), lerp(-0.18, -0.46, retract), lerp(-0.58, -0.42, retract));
        pov.left.rotation.set(0.25, 0.25, 0.15);
        pov.right.rotation.set(0.25, -0.25, -0.15);

        setFlash(rangeT(t, 3.38, 3.7) * 0.92, "cream");
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 3: Memory Match (การ์ดหลังทอง 12 ใบหมุนวนกลางสายลม -> เรียง 3x4 Top-down)
    // ------------------------------------------------------------------------
    if (stage === 3) {
      const cardBackMat = new THREE.MeshStandardMaterial({ color: 0x8e2432, roughness: 0.4 });
      const cardGoldMat = new THREE.MeshStandardMaterial({
        color: 0xf3cb72,
        metalness: 0.45,
        roughness: 0.3,
        emissive: 0x3d2805,
      });

      const cards = [];
      for (let i = 0; i < 12; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cg = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.014, 0.34), cardGoldMat);
        const inner = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.016, 0.29), cardBackMat);
        const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 6), cardGoldMat);
        cg.add(base, inner, emblem);

        const targetX = (col - 1) * 0.38;
        const targetZ = -1.9 + row * 0.4;
        scene.add(cg);
        cards.push({ mesh: cg, idx: i, targetX, targetZ });
      }

      return (t) => {
        const isPortrait = camera.aspect < 0.85;
        const maxSwirlR = isPortrait ? 0.56 : 0.78;

        cards.forEach((c) => {
          const landStart = 1.15 + c.idx * 0.1;
          const p = rangeT(t, landStart, landStart + 0.56);
          const swirlAngle = t * 4.4 + c.idx * 0.54;
          const swirlR = lerp(maxSwirlR, 0.08, p);
          const airX = Math.cos(swirlAngle) * swirlR;
          const airY = 1.48 + Math.sin(t * 3.4 + c.idx) * 0.26;
          const airZ = -1.32 + Math.sin(swirlAngle) * 0.38;

          c.mesh.position.set(
            lerp(airX, c.targetX, p),
            lerp(airY, 0.87, p),
            lerp(airZ, c.targetZ, p)
          );
          c.mesh.rotation.set(
            lerp(swirlAngle * 0.85, 0, p),
            lerp(swirlAngle, 0, p),
            lerp(0.6, 0, p)
          );
        });

        // กล้องค่อยๆ ยกเชิดขึ้นเป็นมุมก้มตรง Top-down โดยคำนวณระยะให้เห็นครบทั้ง 12 ใบไม่หลุดเฟรมทั้งมือถือและคอม
        const topDown = rangeT(t, 2.05, 3.35);
        const topCamY = isPortrait ? 3.25 : 3.05;
        camera.position.set(
          0,
          lerp(1.75, topCamY, topDown),
          lerp(0.42, -1.24, topDown)
        );
        look.set(0, 0.87, lerp(-1.3, -1.3, topDown));
        camera.lookAt(look);
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 4: Winter Jump (วิ่งส่ายกล้องบนถนนหิมะ -> ย่อแล้วกระโดดเหินข้ามสโนว์แมน!)
    // ------------------------------------------------------------------------
    if (stage === 4) {
      // โคมไฟถนนและกองหิมะสองข้างทาง
      const postMat = new THREE.MeshStandardMaterial({ color: 0x2c2523, roughness: 0.6 });
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffde8a });
      const moundMat = new THREE.MeshStandardMaterial({ color: 0xeaf2fb, roughness: 0.85 });

      for (let i = 0; i < 6; i++) {
        const z = -2.5 - i * 4.2;
        [-1, 1].forEach((s) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8), postMat);
          post.position.set(s * 2.15, 1.2, z);
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat);
          lamp.position.set(s * 2.15, 2.45, z);
          const mound = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), moundMat);
          mound.scale.set(1.3, 0.55, 1.1);
          mound.position.set(s * 2.2, 0.2, z + 1.6);
          scene.add(post, lamp, mound);
        });
      }

      const blockerSnowman = makeSnowman3D(THREE);
      blockerSnowman.position.set(0, 0, -9.2);
      scene.add(blockerSnowman);

      pov.scarf.visible = true;

      return (t, hs) => {
        // วิ่งไปข้างหน้าอย่างไว
        const camZ = 0.6 - t * 4.15;
        const crouch = rangeT(t, 1.48, 1.78) * (1 - rangeT(t, 1.78, 1.98));
        const jumpP = clamp((t - 1.78) / 1.72, 0, 1);
        const jumpArc = Math.sin(jumpP * Math.PI) * 2.15;

        const runBobY = t < 1.78 ? Math.abs(Math.sin(t * 14)) * 0.11 : 0;
        const runBobX = t < 1.78 ? Math.cos(t * 7) * 0.06 : 0;

        camera.position.set(runBobX, 1.54 + runBobY - crouch * 0.34 + jumpArc, camZ);

        // เชิดหน้าขึ้นตอนดีดตัว แล้วก้มมองพื้นตอนลอยข้ามหัวสโนว์แมน
        const pitchOffset = jumpP > 0 ? Math.cos(jumpP * Math.PI) * 1.15 : -crouch * 0.35;
        look.set(0, camera.position.y - 0.18 + pitchOffset, camZ - 5.0);
        camera.lookAt(look);
        camera.rotation.z = t < 1.78 ? Math.sin(t * 7) * 0.035 : 0;

        // สโนว์แมนโผล่ดึ๋งขึ้นมาขวาง
        const popS = rangeT(t, 0.65, 1.15);
        blockerSnowman.scale.setScalar(Math.max(0.01, popS));

        // ชายผ้าพันคอสีแดงปลิวสะบัดผ่านมุมล่างขวาจอตอนเหินฟ้า!
        const scarfShow = rangeT(t, 1.72, 2.05);
        pov.scarf.position.set(hs * 1.08, lerp(-0.62, -0.18, scarfShow), -0.46);
        pov.scarf.rotation.set(0.35, -0.25, -0.58 + Math.sin(t * 18) * 0.22);
        const sPos = pov.scarfGeo.attributes.position;
        for (let i = 0; i < sPos.count; i++) {
          const py = sPos.getY(i);
          sPos.setZ(i, Math.sin(py * 9 + t * 20) * 0.035);
        }
        sPos.needsUpdate = true;

        setFlash(rangeT(t, 3.3, 3.6), "snow");
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 5: Light Up the Tree (เดินมาหยุดหน้าต้นสนมืด -> เงยมองไฟ 4 สีกะพริบท้า)
    // ------------------------------------------------------------------------
    if (stage === 5) {
      const tree = new THREE.Group();
      const darkPineMat = new THREE.MeshStandardMaterial({ color: 0x133222, roughness: 0.88 });
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.36, 0.9, 10),
        new THREE.MeshStandardMaterial({ color: 0x3f2718, roughness: 0.9 })
      );
      trunk.position.y = 0.45;
      tree.add(trunk);

      [
        { r: 1.85, h: 2.3, y: 1.8 },
        { r: 1.45, h: 2.0, y: 3.0 },
        { r: 1.0, h: 1.7, y: 4.05 },
      ].forEach((tier) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 12), darkPineMat);
        cone.position.y = tier.y;
        tree.add(cone);
      });

      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshStandardMaterial({ color: 0x8b6c2c, roughness: 0.4 })
      );
      star.position.y = 5.02;
      tree.add(star);
      tree.position.set(0, 0, -4.3);
      scene.add(tree);

      // หลอดไฟ 4 สี (แดง, ทอง, เขียว, ฟ้า)
      const bulbSpecs = [
        { pos: [0, 3.72, -3.48], hex: 0xff384c, dim: 0x451218, tOn: 1.82 },
        { pos: [-0.72, 2.75, -3.12], hex: 0xffcc44, dim: 0x4a3810, tOn: 2.14 },
        { pos: [0.72, 2.75, -3.12], hex: 0x34eb77, dim: 0x103d20, tOn: 2.46 },
        { pos: [0, 1.85, -2.75], hex: 0x3cb8ff, dim: 0x102f45, tOn: 2.78 },
      ];
      const bulbs = bulbSpecs.map((bs) => {
        const mat = new THREE.MeshStandardMaterial({
          color: bs.dim,
          emissive: bs.hex,
          emissiveIntensity: 0,
          roughness: 0.25,
        });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), mat);
        mesh.position.set(...bs.pos);
        scene.add(mesh);

        const light = new THREE.PointLight(bs.hex, 0, 4.2);
        light.position.set(bs.pos[0], bs.pos[1], bs.pos[2] + 0.2);
        scene.add(light);

        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: warmGlowTex,
            color: bs.hex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        halo.scale.set(0.95, 0.95, 1);
        halo.position.copy(mesh.position);
        scene.add(halo);

        return { mesh, mat, light, halo, ...bs };
      });

      return (t) => {
        const walkP = rangeT(t, 0, 1.15);
        const tiltUp = rangeT(t, 0.85, 1.85);
        const zoomEnd = rangeT(t, 3.25, 3.8);
        const stepBob = (1 - walkP) * Math.abs(Math.sin(t * 10)) * 0.06;

        camera.position.set(0, 1.56 + stepBob, lerp(1.65, 0.35, walkP) - zoomEnd * 0.38);
        look.set(0, lerp(1.1, 2.85, tiltUp), -4.1);
        camera.lookAt(look);

        const allDim = 1 - rangeT(t, 3.16, 3.52);
        bulbs.forEach((b) => {
          const lit = rangeT(t, b.tOn, b.tOn + 0.12) * allDim;
          b.mat.emissiveIntensity = lit * 1.9;
          b.mat.color.setHex(lit > 0.2 ? b.hex : b.dim);
          b.light.intensity = lit * 1.8;
          b.halo.material.opacity = lit * 0.9;
          b.mesh.scale.setScalar(1 + lit * 0.24);
        });
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 6: Whack-a-Snowman (เกาะขอบหลังคาหิมะ ชะโงกดูปล่องไฟ 6 ช่อง สโนว์แมนโผล่ประชิด!)
    // ------------------------------------------------------------------------
    if (stage === 6) {
      // ขอบหลังคาหิมะและพื้นหลังคาเอียง
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(6.5, 0.5, 5.2),
        new THREE.MeshStandardMaterial({ color: 0x5c2d28, roughness: 0.85 })
      );
      roof.position.set(0, 0.55, -2.2);
      const snowRoof = new THREE.Mesh(
        new THREE.BoxGeometry(6.55, 0.16, 5.25),
        new THREE.MeshStandardMaterial({ color: 0xeaf2fb, roughness: 0.88 })
      );
      snowRoof.position.set(0, 0.85, -2.2);
      scene.add(roof, snowRoof);

      // ปล่องไฟอิฐ 6 ช่อง (3x2)
      const brickMat = new THREE.MeshStandardMaterial({ color: 0x993632, roughness: 0.78 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.82 });
      const holeMat = new THREE.MeshBasicMaterial({ color: 0x160d0b });
      const chimneyCoords = [];

      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 3; col++) {
          const cx = (col - 1) * 1.18;
          const cz = -1.55 - r * 1.32;
          chimneyCoords.push([cx, cz]);

          const ch = new THREE.Group();
          const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.68), brickMat);
          pipe.position.y = 1.24;
          const rim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.78), rimMat);
          rim.position.y = 1.62;
          const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54), holeMat);
          hole.rotation.x = -Math.PI / 2;
          hole.position.y = 1.695;
          ch.add(pipe, rim, hole);
          ch.position.set(cx, 0, cz);
          scene.add(ch);
        }
      }

      // สโนว์แมนตัวกวนโผล่ช่องหน้ากลาง (index 1) + กล่องของขวัญหลอกช่องขวาบน (index 5)
      const cheekySnowman = makeSnowman3D(THREE);
      cheekySnowman.scale.setScalar(0.68);
      scene.add(cheekySnowman);

      const decoyGift = makeGiftBox3D(THREE, 0.42);
      scene.add(decoyGift);

      pov.left.visible = true;
      pov.right.visible = true;

      return (t, hs) => {
        const leanIn = rangeT(t, 0, 0.95);
        const pullHigh = rangeT(t, 2.75, 3.55);

        // สโนว์แมนผลุบขึ้นประชิดหน้ากล้อง (0.95 - 1.88s)
        const smUp = Math.sin(clamp((t - 0.95) / 0.92, 0, 1) * Math.PI);
        cheekySnowman.position.set(chimneyCoords[1][0], 0.78 + smUp * 0.78, chimneyCoords[1][1]);
        cheekySnowman.rotation.z = Math.sin(t * 14) * 0.14 * smUp;

        // กล่องของขวัญโผล่มาหลอกแวบหนึ่ง (1.88 - 2.68s)
        const gfUp = Math.sin(clamp((t - 1.88) / 0.78, 0, 1) * Math.PI);
        decoyGift.position.set(chimneyCoords[5][0], 1.12 + gfUp * 0.65, chimneyCoords[5][1]);
        decoyGift.rotation.y = t * 2.5;

        camera.position.set(
          0,
          lerp(lerp(1.75, 2.02, leanIn), 2.95, pullHigh),
          lerp(lerp(0.65, -0.25, leanIn), 0.35, pullHigh)
        );
        look.set(0, lerp(1.55, 1.32, pullHigh), lerp(-1.65, -2.18, pullHigh));
        camera.lookAt(look);

        // มือซ้ายเกาะขอบหลังคา มือขวายกขึ้นเตรียมเคาะ!
        const readyBonk = rangeT(t, 2.2, 2.9);
        pov.left.position.set(-hs * 0.95, -0.32, -0.52);
        pov.left.rotation.set(0.5, 0.15, 0.1);
        pov.right.position.set(hs * 0.95, lerp(-0.32, -0.1, readyBonk), lerp(-0.52, -0.46, readyBonk));
        pov.right.rotation.set(lerp(0.5, -0.25, readyBonk), -0.18, -0.22);
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 7: Spot the Odd One Out (ก้มเพ่งโต๊ะ 3x3 ต้นสน -> 1 ต้นแอบสั่นดุ๊กดิ๊กกะพริบตา!)
    // ------------------------------------------------------------------------
    if (stage === 7) {
      const items = [];
      const greenConeMat = new THREE.MeshStandardMaterial({ color: 0x246b43, roughness: 0.75 });
      const oddConeMat = new THREE.MeshStandardMaterial({ color: 0x2b7a4d, roughness: 0.72 });
      const starTopMat = new THREE.MeshStandardMaterial({ color: 0xf4cb69, roughness: 0.35 });

      const oddIndex = 5; // แถวกลางขวา
      let oddEyes = null;

      for (let i = 0; i < 9; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const item = new THREE.Group();
        const c1 = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.34, 9),
          i === oddIndex ? oddConeMat : greenConeMat
        );
        c1.position.y = 0.19;
        item.add(c1);

        if (i !== oddIndex) {
          const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), starTopMat);
          st.position.y = 0.38;
          item.add(st);
        } else {
          // ตากลมโตซ่อนไว้โผล่กะพริบแวบหนึ่ง!
          oddEyes = new THREE.Group();
          oddEyes.visible = false;
          const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
          const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1e120c });
          [-1, 1].forEach((s) => {
            const ew = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), whiteMat);
            ew.position.set(s * 0.048, 0.21, 0.11);
            const ep = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), pupilMat);
            ep.position.set(s * 0.048, 0.21, 0.138);
            oddEyes.add(ew, ep);
          });
          item.add(oddEyes);
        }

        item.position.set((col - 1) * 0.44, 0.86, -1.92 + row * 0.42);
        scene.add(item);
        items.push(item);
      }

      return (t) => {
        const lean = rangeT(t, 0, 1.35);
        camera.position.set(0, lerp(2.05, 1.72, lean), lerp(0.25, -0.52, lean));
        look.set(0.08 * lean, 0.92, -1.5);
        camera.lookAt(look);

        // เอฟเฟกต์เพ่งสายตา (บีบ Vignette เบาๆ)
        const squint = rangeT(t, 0.9, 2.1);
        setVignette(lerp(62, 37, squint));

        // ตัวป่วนสั่นดุ๊กดิ๊กและกะพริบตาช่วง 1.4 - 2.55s แล้วหยุดนิ่งเนียน!
        const odd = items[oddIndex];
        if (t >= 1.38 && t <= 2.55) {
          odd.rotation.z = Math.sin((t - 1.38) * 28) * 0.18;
          odd.position.y = 0.86 + Math.abs(Math.sin((t - 1.38) * 14)) * 0.045;
          if (oddEyes) {
            oddEyes.visible = true;
            const blink = t >= 2.04 && t <= 2.18 ? 0.12 : 1.0;
            oddEyes.scale.set(1, blink, 1);
          }
        } else {
          odd.rotation.z = 0;
          odd.position.y = 0.86;
          if (oddEyes) oddEyes.visible = false;
        }

        setFlash(rangeT(t, 3.22, 3.5), "gold");
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 8: Golden Lock Timing (เดินเข้าหาประตูไม้โบราณ -> ซูมแม่กุญแจทอง -> แสงวิ่งซ้ายขวา)
    // ------------------------------------------------------------------------
    if (stage === 8) {
      // ประตูไม้โบราณลึกลับ
      const doorFrame = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b2c1c, roughness: 0.82 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x26282c, metalness: 0.6, roughness: 0.45 });
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.22), woodMat);
      doorPanel.position.y = 1.8;
      doorFrame.add(doorPanel);

      [0.75, 2.55].forEach((by) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.16, 0.26), ironMat);
        strap.position.y = by;
        doorFrame.add(strap);
      });
      doorFrame.position.set(0, 0, -2.5);
      scene.add(doorFrame);

      // แม่กุญแจสีทอง 3 ชั้นขนาดเด่นตรงกลาง
      const lockGroup = new THREE.Group();
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xefb94e,
        metalness: 0.62,
        roughness: 0.26,
        emissive: 0x422a04,
      });
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 20, Math.PI), goldMat);
      shackle.position.y = 0.34;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.18), goldMat);
      // ขีดร่องทอง 3 ชั้น
      [-0.16, 0, 0.16].forEach((ry) => {
        const groove = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.03, 0.2),
          new THREE.MeshStandardMaterial({ color: 0x8f5c12, roughness: 0.4 })
        );
        groove.position.y = ry;
        lockGroup.add(groove);
      });
      const keyhole = new THREE.Mesh(
        new THREE.CircleGeometry(0.085, 14),
        new THREE.MeshBasicMaterial({ color: 0x1c0f07 })
      );
      keyhole.position.set(0, 0.02, 0.096);
      lockGroup.add(shackle, body, keyhole);
      lockGroup.position.set(0, 1.48, -2.28);
      scene.add(lockGroup);

      // ประกายแสงสีทองวิ่งซ้าย-ขวาหน้ารูกุญแจ
      const spark = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      spark.scale.set(0.32, 0.32, 1);
      spark.position.set(0, 1.5, -2.12);
      scene.add(spark);

      const sparkLight = new THREE.PointLight(0xffd66b, 0, 3.2);
      sparkLight.position.copy(spark.position);
      scene.add(sparkLight);

      pov.right.visible = true;

      return (t, hs) => {
        const walk = rangeT(t, 0, 1.05);
        const zoomKey = rangeT(t, 1.35, 2.85);
        const stepBob = (1 - walk) * Math.abs(Math.sin(t * 10)) * 0.05;

        camera.position.set(0, 1.54 + stepBob, lerp(0.85, lerp(-0.35, -1.52, zoomKey), walk));
        look.set(0, 1.49, -2.28);
        camera.lookAt(look);

        // มือยื่นไปแตะแม่กุญแจแล้วลดลงตอนซูมเข้ารูกุญแจ
        const reach = rangeT(t, 0.65, 1.35) * (1 - rangeT(t, 1.55, 2.1));
        pov.right.position.set(hs * 0.78, lerp(-0.5, -0.17, reach), lerp(-0.42, -0.58, reach));
        pov.right.rotation.set(0.38, -0.22, -0.15);

        // ประกายแสงทองวิ่งซ้าย-ขวาเร็วขึ้นเรื่อยๆ แล้วหยุดสว่างจ้าตรงกลางที่ t >= 2.98s
        if (t >= 1.48) {
          const activeT = clamp((t - 1.48) / 1.5, 0, 1);
          const sweepX = activeT < 1 ? Math.sin(activeT * activeT * Math.PI * 5.5) * 0.28 : 0;
          const lockFlash = rangeT(t, 2.96, 3.22);
          spark.position.x = sweepX;
          spark.material.opacity = clamp((t - 1.48) * 3, 0, 1);
          const sc = lerp(0.3, 0.95, lockFlash);
          spark.scale.set(sc, sc * lerp(1, 0.45, lockFlash), 1);
          sparkLight.intensity = lerp(1.1, 2.8, lockFlash);
        }

        // ลำแสงสีทองคลี่ออกแนวนอนเชื่อมเป็นแถบเกจด่าน 8!
        setBeam(rangeT(t, 3.08, 3.58));
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 9: Ticket Swap Puzzle (แม่กุญแจหลุด -> ประตูแง้ม -> ลมพัดตั๋วแตกเป็น 9 ชิ้น 3x3!)
    // ------------------------------------------------------------------------
    if (stage === 9) {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b2c1c, roughness: 0.8 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xefb94e, metalness: 0.6, roughness: 0.28 });

      // บานประตูคู่ซ้าย-ขวาเปิดแง้มออก
      const doorL = new THREE.Group();
      const doorR = new THREE.Group();
      doorL.position.set(-1.3, 0, -2.5);
      doorR.position.set(1.3, 0, -2.5);
      const panelL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.6, 0.2), woodMat);
      panelL.position.set(0.65, 1.8, 0);
      const panelR = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.6, 0.2), woodMat);
      panelR.position.set(-0.65, 1.8, 0);
      doorL.add(panelL);
      doorR.add(panelR);
      scene.add(doorL, doorR);

      // แสงสีทองสาดออกจากหลังประตู
      const portalGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      portalGlow.scale.set(3.8, 3.8, 1);
      portalGlow.position.set(0, 1.55, -2.9);
      scene.add(portalGlow);

      // แม่กุญแจที่ปลดล็อกแล้วร่วงหล่นลงพื้นช่วงต้นฉาก
      const fallingLock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.14), goldMat);
      fallingLock.position.set(0, 1.48, -2.25);
      scene.add(fallingLock);

      // ชิ้นส่วนตั๋วทั้ง 9 ชิ้น (เริ่มต้นชิดกันเป็นตั๋ว 1 ใบ -> แตกหมุนคว้าง -> ลงล็อก 3x3)
      const tiles = [];
      const scrambleMap = [4, 7, 1, 8, 0, 5, 2, 6, 3];
      for (let i = 0; i < 9; i++) {
        const srcCol = i % 3;
        const srcRow = Math.floor(i / 3);
        const dstIdx = scrambleMap[i];
        const dstCol = dstIdx % 3;
        const dstRow = Math.floor(dstIdx / 3);

        const uvCanvas = document.createElement("canvas");
        uvCanvas.width = 86;
        uvCanvas.height = 86;
        const ug = uvCanvas.getContext("2d");
        ug.drawImage(
          miniTicketTex.image,
          (srcCol * 256) / 3,
          (srcRow * 176) / 3,
          256 / 3,
          176 / 3,
          0,
          0,
          86,
          86
        );
        ug.strokeStyle = "#F4CF7B";
        ug.lineWidth = 4;
        ug.strokeRect(2, 2, 82, 82);

        const tileMat = new THREE.MeshStandardMaterial({
          map: new THREE.CanvasTexture(uvCanvas),
          emissive: 0x452d06,
          emissiveIntensity: 0.35,
          roughness: 0.3,
        });
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.21, 0.014), tileMat);
        scene.add(tile);

        tiles.push({
          mesh: tile,
          joinedX: (srcCol - 1) * 0.212,
          joinedY: 1.54 - (srcRow - 1) * 0.212,
          burstX: (Math.random() - 0.5) * 1.45,
          burstY: 1.54 + (Math.random() - 0.5) * 1.15,
          gridX: (dstCol - 1) * 0.245,
          gridY: 1.52 - (dstRow - 1) * 0.245,
          spin: (i % 2 === 0 ? 1 : -1) * (3.2 + (i % 3)),
        });
      }

      pov.left.visible = true;
      pov.right.visible = true;

      return (t, hs) => {
        // แม่กุญแจร่วงหายไป (0 - 0.7s)
        fallingLock.visible = t < 0.75;
        fallingLock.position.y = 1.48 - t * t * 3.8;
        fallingLock.rotation.z = t * 4.2;

        // ประตูไม้แง้มเปิดออก (0.45 - 1.55s)
        const openDoor = rangeT(t, 0.45, 1.55);
        doorL.rotation.y = -openDoor * 1.08;
        doorR.rotation.y = openDoor * 1.08;
        portalGlow.material.opacity = lerp(0.15, 0.92, openDoor) * (1 - rangeT(t, 2.4, 3.2) * 0.45);

        // ชิ้นส่วนตั๋ว: รวมเป็นใบเดียว -> ลมพัดแตกกระจายพุ่งหาหน้ากล้อง -> เรียงลงล็อก 3x3!
        const floatFwd = rangeT(t, 0.7, 1.85);
        const shatter = rangeT(t, 1.92, 2.72);
        const snapGrid = rangeT(t, 2.75, 3.45);

        tiles.forEach((tl) => {
          const midX = lerp(tl.joinedX, tl.burstX, shatter);
          const midY = lerp(tl.joinedY, tl.burstY, shatter);
          const midZ = lerp(lerp(-2.65, -1.55, floatFwd), -0.95, shatter);

          tl.mesh.position.set(
            lerp(midX, tl.gridX, snapGrid),
            lerp(midY, tl.gridY, snapGrid),
            lerp(midZ, -0.88, snapGrid)
          );
          const rotAmp = Math.sin(shatter * Math.PI) * (1 - snapGrid);
          tl.mesh.rotation.set(rotAmp * tl.spin, rotAmp * tl.spin * 0.8, rotAmp * 1.4);
        });

        camera.position.set(0, 1.54 + Math.sin(t * 3) * 0.012, 0.2);
        look.set(0, 1.52, -1.5);
        camera.lookAt(look);

        // สองมือเอื้อมจะคว้าตั๋ว แล้วชะงักถอยนิดนึงตอนลมกรรโชกพัดตั๋วแตก
        const reach = rangeT(t, 1.15, 1.9) * (1 - rangeT(t, 1.95, 2.45) * 0.65);
        pov.left.position.set(-hs * 0.88, lerp(-0.48, -0.18, reach), lerp(-0.45, -0.62, reach));
        pov.right.position.set(hs * 0.88, lerp(-0.48, -0.18, reach), lerp(-0.45, -0.62, reach));
        pov.left.rotation.set(0.32, 0.2, 0.14);
        pov.right.rotation.set(0.32, -0.2, -0.14);
      };
    }

    // ------------------------------------------------------------------------
    // ด่าน 10: Tap to Unwrap (9 ชิ้นพุ่งรวมร่างระเบิดแสงทอง -> กล่องของขวัญยักษ์หล่นตุ๊บ!)
    // ------------------------------------------------------------------------
    const tiles10 = [];
    const tileGoldMat = new THREE.MeshStandardMaterial({
      map: miniTicketTex,
      emissive: 0x8f6212,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    for (let i = 0; i < 9; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const tm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.015), tileGoldMat);
      scene.add(tm);
      tiles10.push({ mesh: tm, startX: (col - 1) * 0.34, startY: 1.55 - (row - 1) * 0.34, idx: i });
    }

    // กล่องของขวัญยักษ์ผูกโบว์หลายชั้น
    const giantBox = makeGiftBox3D(THREE, 1.12, 0xa82939, 0xf4cc72);
    // เพิ่มสายคาดสีเขียวสนไขว้ชั้นนอกให้ตรงกับกล่องด่าน 10!
    const greenStrap = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.86, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x2a6b44, roughness: 0.5 })
    );
    greenStrap.position.y = 0.44;
    greenStrap.rotation.y = 0.55;
    giantBox.add(greenStrap);
    giantBox.position.set(0, 4.4, -1.75);
    giantBox.visible = false;
    scene.add(giantBox);

    // แสงสีทองลอดออกจากรอยฝา
    const seamGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    seamGlow.scale.set(2.1, 0.95, 1);
    seamGlow.position.set(0, 0.92, 0.25);
    giantBox.add(seamGlow);

    const coreBurst = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    coreBurst.position.set(0, 1.55, -1.65);
    scene.add(coreBurst);

    pov.left.visible = true;
    pov.right.visible = true;

    return (t, hs) => {
      // ชิ้นส่วนทั้ง 9 พุ่งมารวมตรงกลาง (0 - 1.05s) แล้วระเบิดแสงทอง!
      const converge = rangeT(t, 0.05, 1.02);
      tiles10.forEach((tl) => {
        tl.mesh.visible = t < 1.08;
        const spinA = converge * Math.PI * 2.2 + tl.idx * 0.6;
        const rad = 1 - converge;
        tl.mesh.position.set(
          tl.startX * rad + Math.cos(spinA) * 0.14 * rad,
          1.55 + (tl.startY - 1.55) * rad + Math.sin(spinA) * 0.14 * rad,
          -1.65
        );
        tl.mesh.rotation.z = spinA;
        tl.mesh.scale.setScalar(lerp(1, 0.35, converge));
      });

      const burstBell = Math.sin(clamp((t - 0.92) / 0.55, 0, 1) * Math.PI);
      coreBurst.material.opacity = burstBell;
      coreBurst.scale.set(0.6 + burstBell * 3.4, 0.6 + burstBell * 3.4, 1);

      // กล่องยักษ์หล่นตุ๊บลงตรงหน้า (1.12 - 1.75s) + กล้องสะเทือน!
      if (t >= 1.06) {
        giantBox.visible = true;
        const dropP = clamp((t - 1.08) / 0.66, 0, 1);
        const bounce = dropP >= 1 ? Math.exp(-(t - 1.74) * 9) * Math.abs(Math.sin((t - 1.74) * 20)) * 0.16 : 0;
        giantBox.position.y = lerp(3.6, 0, dropP * dropP) + bounce;

        // กล่องสั่นขยับและมีแสงสีทองลอดรอยฝาออกมาช่วง 2.25 - 3.8s
        if (t >= 2.25) {
          const rumble = rangeT(t, 2.25, 3.5);
          giantBox.rotation.z = Math.sin(t * 34) * 0.045 * rumble;
          giantBox.userData.lidPivot.rotation.x = -0.08 - Math.abs(Math.sin(t * 16)) * 0.07 * rumble;
          seamGlow.material.opacity = rumble * (0.72 + Math.sin(t * 18) * 0.2);
        }
      }

      // แรงสะเทือนกล้องจังหวะกล่องยักษ์กระแทกพื้น
      let camShakeX = 0;
      let camShakeY = 0;
      if (t >= 1.72 && t <= 2.35) {
        const decay = Math.exp(-(t - 1.72) * 8);
        camShakeX = Math.sin((t - 1.72) * 48) * 0.06 * decay;
        camShakeY = Math.cos((t - 1.72) * 54) * 0.075 * decay;
      }

      camera.position.set(camShakeX, 1.42 + camShakeY, 0.35);
      look.set(0, lerp(1.52, 0.72, rangeT(t, 1.15, 1.85)), -1.75);
      camera.lookAt(look);

      // สองมือยกขึ้นประคองข้างกล่องของขวัญยักษ์ เตรียมรัวแตะ!
      const brace = rangeT(t, 2.0, 2.75);
      pov.left.position.set(-hs * 1.04, lerp(-0.52, -0.19, brace), lerp(-0.42, -0.58, brace));
      pov.right.position.set(hs * 1.04, lerp(-0.52, -0.19, brace), lerp(-0.42, -0.58, brace));
      pov.left.rotation.set(0.28, 0.32, 0.18);
      pov.right.rotation.set(0.28, -0.32, -0.18);

      setFlash(rangeT(t, 3.5, 3.8) * 0.88, "gold");
    };
  }

  // ==========================================================================
  // Public Intro Cutscene Controller (Reuses 1 WebGLRenderer, Zero Leaks)
  // ==========================================================================
  window.StageIntroCutscene3D = (() => {
    let sharedRenderer = null;
    let rafId = null;
    let fadeTimeoutId = null;
    let playing = false;
    let currentScene = null;
    let currentDisposables = [];
    let soundEngine = null;
    let onDoneCallback = null;
    let resizeFn = null;

    function disposeSceneObjects() {
      if (currentScene) {
        currentScene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose?.();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (m.map) m.map.dispose?.();
              m.dispose?.();
            });
          }
        });
        currentScene = null;
      }
      currentDisposables.forEach((d) => d?.dispose?.());
      currentDisposables = [];
    }

    function clearTimersAndAudio() {
      playing = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (fadeTimeoutId) {
        window.clearTimeout(fadeTimeoutId);
        fadeTimeoutId = null;
      }
      if (resizeFn) {
        window.removeEventListener("resize", resizeFn);
        resizeFn = null;
      }
      if (soundEngine) {
        soundEngine.stopAll();
        soundEngine = null;
      }
      disposeSceneObjects();
    }

    function resetOverlayDom() {
      const overlay = document.getElementById("intro-cutscene-overlay");
      const flash = document.getElementById("intro-flash");
      const vignette = document.getElementById("intro-vignette");
      const beam = document.getElementById("intro-beam");

      if (overlay) {
        overlay.classList.remove("is-active");
        overlay.setAttribute("aria-hidden", "true");
      }
      if (flash) flash.style.opacity = "0";
      if (vignette) vignette.style.setProperty("--focus-hole", "62%");
      if (beam) {
        beam.style.opacity = "0";
        beam.style.transform = "scaleX(0.05) scaleY(0.35)";
      }
    }

    function stop() {
      onDoneCallback = null;
      clearTimersAndAudio();
      resetOverlayDom();
    }

    // คืน WebGL Context ก่อนเปิดฉากจบ 30 วินาที เพื่อไม่ให้มือถือถือ 2 WebGL พร้อมกัน
    function disposeRenderer() {
      stop();
      if (sharedRenderer) {
        sharedRenderer.dispose();
        sharedRenderer.forceContextLoss?.();
        sharedRenderer.domElement?.remove();
        sharedRenderer = null;
      }
    }

    function finishCutscene() {
      if (!playing) return;
      const cb = onDoneCallback;
      onDoneCallback = null;

      // 1) เคลียร์ RAF, setTimeout และหยุดเสียงคัตซีนทั้งหมดให้เกลี้ยงก่อนเข้าเกม
      clearTimersAndAudio();
      // 2) เตรียมหน้าจอด่านจริงไว้ด้านหลัง แล้วค่อยปิด Overlay เพื่อความเนียนไร้รอยต่อ
      if (typeof cb === "function") cb();
      resetOverlayDom();
    }

    function play(stageNum, { isSoundEnabled, onComplete } = {}) {
      const THREE = window.THREE;
      const meta = STAGE_META[stageNum];
      const overlay = document.getElementById("intro-cutscene-overlay");
      const host = document.getElementById("intro-canvas-host");
      const badgeEl = document.getElementById("intro-stage-badge");
      const captionEl = document.getElementById("intro-caption");
      const timeFill = document.getElementById("intro-time-fill");
      const skipBtn = document.getElementById("intro-skip-btn");
      const flashEl = document.getElementById("intro-flash");
      const vignetteEl = document.getElementById("intro-vignette");
      const beamEl = document.getElementById("intro-beam");

      if (!THREE || !meta || !overlay || !host) {
        if (typeof onComplete === "function") onComplete();
        return;
      }

      clearTimersAndAudio();
      onDoneCallback = onComplete;
      playing = true;

      // เตรียม Shared WebGLRenderer เพียงตัวเดียวตลอดทั้ง 10 ด่าน
      if (!sharedRenderer) {
        try {
          sharedRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
        } catch (_err) {
          playing = false;
          if (typeof onComplete === "function") onComplete();
          return;
        }
      }
      if (!host.contains(sharedRenderer.domElement)) {
        host.innerHTML = "";
        host.appendChild(sharedRenderer.domElement);
      }

      const w0 = window.innerWidth || 390;
      const h0 = window.innerHeight || 844;
      sharedRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      sharedRenderer.setSize(w0, h0);

      // รีเซ็ต UI บน Overlay
      badgeEl.textContent = `ด่านที่ ${stageNum} / 10`;
      captionEl.textContent = meta.caption;
      timeFill.style.width = "0%";
      flashEl.style.opacity = "0";
      vignetteEl.style.setProperty("--focus-hole", "62%");
      beamEl.style.opacity = "0";
      beamEl.style.transform = "scaleX(0.05) scaleY(0.35)";

      overlay.classList.add("is-active");
      overlay.setAttribute("aria-hidden", "false");
      skipBtn.onclick = (e) => {
        e.preventDefault();
        finishCutscene();
      };

      const scene = new THREE.Scene();
      currentScene = scene;

      const getFov = (w, h) => (w / Math.max(1, h) < 0.85 ? 74 : 60);
      const camera = new THREE.PerspectiveCamera(getFov(w0, h0), w0 / Math.max(1, h0), 0.08, 120);
      camera.rotation.order = "YXZ";
      scene.add(camera);

      const atmos = setupCommonAtmosphere(THREE, scene, meta.indoor);
      const pov = buildPovRig(THREE);
      camera.add(pov.rig);

      const warmGlowTex = createGlowTex(THREE, "rgba(255,246,204,1)", "rgba(245,188,82,0.45)");
      const miniTicketTex = createMiniTicketTex(THREE);
      currentDisposables.push(warmGlowTex, miniTicketTex);

      const helpers = {
        warmGlowTex,
        miniTicketTex,
        setFlash(alpha, mode = "gold") {
          if (!flashEl) return;
          if (mode === "snow") {
            flashEl.style.background = "#ffffff";
          } else if (mode === "cream") {
            flashEl.style.background = "radial-gradient(circle, #fffdf8 0%, #f6e7ce 100%)";
          } else {
            flashEl.style.background = "radial-gradient(circle, #ffffff 0%, #fff0c2 52%, #e8b554 100%)";
          }
          flashEl.style.opacity = String(clamp(alpha, 0, 1).toFixed(3));
        },
        setVignette(holePct) {
          vignetteEl?.style.setProperty("--focus-hole", `${holePct.toFixed(1)}%`);
        },
        setBeam(progress) {
          if (!beamEl) return;
          const p = clamp(progress, 0, 1);
          beamEl.style.opacity = String(p.toFixed(3));
          beamEl.style.transform = `scaleX(${(0.06 + p * 1.15).toFixed(3)}) scaleY(${(0.35 + p * 0.85).toFixed(3)})`;
        },
      };

      const updateStage = buildStageDirector(THREE, stageNum, scene, camera, pov, helpers);
      soundEngine = createIntroAudio(isSoundEnabled);

      resizeFn = () => {
        if (!sharedRenderer || !playing) return;
        const w = window.innerWidth || 390;
        const h = window.innerHeight || 844;
        camera.aspect = w / Math.max(1, h);
        camera.fov = getFov(w, h);
        camera.updateProjectionMatrix();
        sharedRenderer.setSize(w, h);
      };
      window.addEventListener("resize", resizeFn);

      let startMs = null;
      let lastT = 0;

      function tick(nowMs) {
        if (!playing || !sharedRenderer || !currentScene) return;
        if (startMs === null) startMs = nowMs;
        const t = (nowMs - startMs) / 1000;
        const dt = clamp(t - lastT, 0.001, 0.05);
        lastT = t;

        if (t >= meta.dur) {
          finishCutscene();
          return;
        }

        timeFill.style.width = `${clamp((t / meta.dur) * 100, 0, 100).toFixed(1)}%`;
        soundEngine?.runStageCues(stageNum, t);

        // อัปเดตเกล็ดหิมะ / ละอองแสงปลิวมีมิติใกล้-ไกล
        const pPos = atmos.particles.geometry.attributes.position;
        const windX = stageNum === 3 || stageNum === 9 ? 2.8 : 0.35;
        for (let i = 0; i < pPos.count; i++) {
          let px = pPos.getX(i) + (Math.sin(t * 2 + i) * 0.25 + windX) * dt;
          let py = pPos.getY(i) - (atmos.indoor ? -0.25 : 1.05) * dt;
          let pz = pPos.getZ(i) + (stageNum === 4 ? 3.8 : 0.45) * dt;
          if (px > 4.5) px = -4.5;
          if (py < 0) py = 5.4;
          if (py > 5.5) py = 0.2;
          if (pz > 1.5) pz = -9.5;
          pPos.setXYZ(i, px, py, pz);
        }
        pPos.needsUpdate = true;

        const handSpread = camera.aspect < 0.85 ? 0.165 : 0.21;
        updateStage(t, handSpread);

        sharedRenderer.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      }

      rafId = window.requestAnimationFrame(tick);
    }

    return { play, stop, disposeRenderer };
  })();
})();
