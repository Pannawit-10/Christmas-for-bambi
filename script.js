/* ==========================================================================
   Christmas Mission for Bam — 10 Mini-Games & Mystery Voucher
   Mobile-First, Pure HTML/CSS/JS + Web Audio API
   ========================================================================== */

(() => {
  "use strict";

  const TOTAL_STAGES = 10;
  const CONFIG = window.CHRISTMAS_CONFIG || {};
  const VOUCHER_CONFIG = CONFIG.VOUCHER_CONFIG || {
    headerTitle: "CHRISTMAS MYSTERY VOUCHER",
    recipient: "แบม (Bam)",
    prize: "??? (ความลับ รอเฉลยวันจันทร์!)",
    redeemDate: "วันจันทร์ที่ 28 ธันวาคม 2026",
    wishMessage: "ขอให้คริสต์มาสปีนี้เป็นวันที่อบอุ่นและมีแต่รอยยิ้มนะแบม 🎄✨",
    downloadFilename: "christmas-voucher-bam-2026.png",
  };

  // ข้อความหน้าคั่นแสดงความยินดีหลังผ่านด่าน 1-9
  // (ด่าน 10 ระเบิดกล่องเป็นพลุแล้วเด้งเข้าหน้าตั๋วทันที!)
  const STAGE_CLEAR_COPY = {
    1: {
      emoji: "🧦",
      title: "รับของขวัญเก่งมาก!",
      desc: "เก็บของขวัญครบ 10 ชิ้นแล้ว ไปลองท้าทายความตาไวในด่าน 2 กันต่อนะ!",
      btn: "ไปด่านที่ 2 →",
    },
    2: {
      emoji: "🎟️",
      title: "ตาไวสุดยอดไปเลย!",
      desc: "กล่องเหมือนกันเป๊ะทั้ง 3 ใบยังหาตั๋วทองเจอครบ 3 รอบ เก่งมากๆ!",
      btn: "ไปด่านที่ 3 →",
    },
    3: {
      emoji: "❄️",
      title: "ความจำดีมากเลยแบม!",
      desc: "จับคู่การ์ดคริสต์มาสได้ครบทั้ง 6 คู่แล้ว ไปกระโดดหลบหิมะกันต่อ!",
      btn: "ไปด่านที่ 4 →",
    },
    4: {
      emoji: "☃️",
      title: "กระโดดพริ้วสุดๆ!",
      desc: "รอดครบ 15 วินาทีแบบเท่ๆ ไปเปิดไฟต้นคริสต์มาสในด่าน 5 กัน!",
      btn: "ไปด่านที่ 5 →",
    },
    5: {
      emoji: "🎄",
      title: "ต้นไม้สว่างไสวเลย!",
      desc: "กดตามจังหวะไฟได้แม่นครบทั้ง 3 รอบ ผ่านมาครึ่งทางแล้ว ไปลุยปล่องไฟด่าน 6 ต่อ!",
      btn: "ไปด่านที่ 6 →",
    },
    6: {
      emoji: "⛄",
      title: "มือไวมากๆ เลย!",
      desc: "เคาะตุ๊กตาหิมะครบ 10 ตัวทันเวลาเป๊ะ! ไปวัดสายตาหาตัวป่วนในด่าน 7 กัน!",
      btn: "ไปด่านที่ 7 →",
    },
    7: {
      emoji: "🔍",
      title: "สายตาเฉียบคมสุดๆ!",
      desc: "หาตัวป่วนเจอครบทั้ง 3 ตารางเลย ต่อไปมาปลดล็อกแม่กุญแจทองกันนะ!",
      btn: "ไปด่านที่ 8 →",
    },
    8: {
      emoji: "🔓",
      title: "ปลดล็อกสำเร็จแล้ว!",
      desc: "จังหวะเป๊ะมาก แม่กุญแจทองเปิดออกแล้ว เหลืออีกแค่ 2 ด่านเท่านั้น!",
      btn: "ไปด่านที่ 9 →",
    },
    9: {
      emoji: "🧩",
      title: "ต่อตั๋วสำเร็จแล้ว!",
      desc: "เรียงชิ้นส่วนตั๋วปริศนาครบทุกช่องแล้ว ถึงเวลาแกะกล่องใหญ่ด่านสุดท้าย!!",
      btn: "ไปด่านที่ 10 (แกะกล่อง!) →",
    },
  };

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const screens = {
    cover: document.getElementById("screen-cover"),
    landing: document.getElementById("screen-landing"),
    1: document.getElementById("screen-game-1"),
    2: document.getElementById("screen-game-2"),
    3: document.getElementById("screen-game-3"),
    4: document.getElementById("screen-game-4"),
    5: document.getElementById("screen-game-5"),
    6: document.getElementById("screen-game-6"),
    7: document.getElementById("screen-game-7"),
    8: document.getElementById("screen-game-8"),
    9: document.getElementById("screen-game-9"),
    10: document.getElementById("screen-game-10"),
    clear: document.getElementById("screen-clear"),
    voucher: document.getElementById("screen-voucher"),
    pet: document.getElementById("screen-pet"),
  };

  const progressPill = document.getElementById("progress-pill");
  const progressLabel = document.getElementById("progress-label");
  const progressFill = document.getElementById("progress-fill");
  const stageSkipBtn = document.getElementById("stage-skip-btn");

  const soundToggleBtn = document.getElementById("sound-toggle");
  const soundIcon = document.getElementById("sound-icon");
  const soundText = document.getElementById("sound-text");

  const clearEmoji = document.getElementById("clear-emoji");
  const clearBadge = document.getElementById("clear-badge");
  const clearTitle = document.getElementById("clear-title");
  const clearDesc = document.getElementById("clear-desc");
  const nextStageBtn = document.getElementById("next-stage-btn");
  const nextStageLabel = document.getElementById("next-stage-label");

  let pendingNextStage = null;
  let activeStageNum = 0;
  // เก็บสถานะว่าเคยดูคัตซีนเปิดตัวของด่านนั้นไปแล้วหรือยัง (เล่นเฉพาะครั้งแรกที่เข้าด่าน)
  const seenIntros = new Set();

  // --------------------------------------------------------------------------
  // Web Audio API Engine (Music Box + Game SFX)
  // --------------------------------------------------------------------------
  const audio = (() => {
    let ctx = null;
    let musicGain = null;
    let sfxGain = null;
    let enabled = false;
    let noteTimer = null;
    let noteIdx = 0;

    const MELODY = [
      [392.0, 0.38], [523.25, 0.38], [523.25, 0.2], [587.33, 0.2], [523.25, 0.2], [493.88, 0.2], [440.0, 0.38], [440.0, 0.38],
      [440.0, 0.38], [587.33, 0.38], [587.33, 0.2], [659.25, 0.2], [587.33, 0.2], [523.25, 0.2], [493.88, 0.38], [392.0, 0.38],
      [392.0, 0.38], [659.25, 0.38], [659.25, 0.2], [698.46, 0.2], [659.25, 0.2], [587.33, 0.2], [523.25, 0.38], [440.0, 0.38],
      [392.0, 0.2], [392.0, 0.2], [440.0, 0.38], [587.33, 0.38], [493.88, 0.38], [523.25, 0.85],
      [0, 0.65],
    ];

    function ensureCtx() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        musicGain = ctx.createGain();
        musicGain.gain.value = 0.13;
        musicGain.connect(ctx.destination);
        sfxGain = ctx.createGain();
        sfxGain.gain.value = 0.27;
        sfxGain.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }

    function tone(freq, duration, { type = "sine", vol = 0.4, dest = "sfx", delay = 0, slideTo = null } = {}) {
      if (!enabled || !freq) return;
      const c = ensureCtx();
      if (!c) return;
      const start = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(dest === "music" ? musicGain : sfxGain);
      osc.start(start);
      osc.stop(start + duration + 0.04);
    }

    function playMelodyLoop() {
      if (!enabled) return;
      const [freq, sec] = MELODY[noteIdx];
      if (freq > 0) {
        tone(freq, Math.max(0.75, sec * 2.2), { type: "sine", vol: 0.34, dest: "music" });
        tone(freq * 2, Math.min(0.4, sec * 1.1), { type: "triangle", vol: 0.07, dest: "music" });
      }
      noteIdx = (noteIdx + 1) % MELODY.length;
      noteTimer = window.setTimeout(playMelodyLoop, sec * 1000);
    }

    function updateUI() {
      soundToggleBtn.classList.toggle("is-playing", enabled);
      soundToggleBtn.setAttribute("aria-pressed", String(enabled));
      soundIcon.textContent = enabled ? "🎵" : "🔇";
      soundText.textContent = enabled ? "เปิดอยู่" : "เสียง";
    }

    function enable() {
      if (enabled) return;
      enabled = true;
      ensureCtx();
      updateUI();
      playMelodyLoop();
    }

    function disable() {
      enabled = false;
      updateUI();
      if (noteTimer) {
        window.clearTimeout(noteTimer);
        noteTimer = null;
      }
    }

    function toggle() {
      if (enabled) {
        disable();
      } else {
        enable();
        sfx("tap");
      }
    }

    function playBulbNote(colorIdx) {
      const notes = [523.25, 659.25, 783.99, 987.77]; // C5, E5, G5, B5
      const f = notes[colorIdx] || 523.25;
      tone(f, 0.34, { type: "sine", vol: 0.42 });
      tone(f * 2, 0.18, { type: "triangle", vol: 0.14 });
    }

    function playUnwrapTap(ratio) {
      const f = 320 + ratio * 520;
      tone(f, 0.1, { type: "triangle", vol: 0.32, slideTo: f * 1.25 });
    }

    function sfx(name) {
      if (!enabled) return;
      switch (name) {
        case "tap":
          tone(587.33, 0.12, { type: "triangle", vol: 0.28, slideTo: 698.46 });
          break;
        case "catch":
          tone(659.25, 0.16, { type: "sine", vol: 0.38 });
          tone(987.77, 0.22, { type: "triangle", vol: 0.2, delay: 0.05 });
          break;
        case "bonk":
          tone(480, 0.09, { type: "sine", vol: 0.36, slideTo: 760 });
          tone(987.77, 0.14, { type: "triangle", vol: 0.18, delay: 0.04 });
          break;
        case "hurt":
          tone(220, 0.22, { type: "sawtooth", vol: 0.2, slideTo: 120 });
          break;
        case "shuffle":
          tone(420, 0.07, { type: "triangle", vol: 0.12, slideTo: 520 });
          break;
        case "flip":
          tone(493.88, 0.09, { type: "triangle", vol: 0.18, slideTo: 622 });
          break;
        case "match":
          tone(523.25, 0.18, { type: "sine", vol: 0.36 });
          tone(659.25, 0.2, { type: "sine", vol: 0.32, delay: 0.07 });
          tone(783.99, 0.28, { type: "triangle", vol: 0.24, delay: 0.14 });
          break;
        case "popLayer":
          tone(523.25, 0.16, { type: "sine", vol: 0.38, slideTo: 880 });
          tone(1046.5, 0.26, { type: "triangle", vol: 0.24, delay: 0.08 });
          break;
        case "unlock":
          tone(740, 0.1, { type: "triangle", vol: 0.32, slideTo: 987.77 });
          tone(1174.66, 0.24, { type: "sine", vol: 0.28, delay: 0.06 });
          break;
        case "wrong":
          tone(280, 0.16, { type: "triangle", vol: 0.28, slideTo: 210 });
          tone(220, 0.22, { type: "triangle", vol: 0.24, delay: 0.1 });
          break;
        case "jump":
          tone(340, 0.14, { type: "sine", vol: 0.26, slideTo: 640 });
          break;
        case "lose":
          tone(392, 0.22, { type: "triangle", vol: 0.26 });
          tone(330, 0.22, { type: "triangle", vol: 0.24, delay: 0.16 });
          tone(262, 0.38, { type: "triangle", vol: 0.26, delay: 0.32 });
          break;
        case "win":
          tone(523.25, 0.18, { type: "sine", vol: 0.35 });
          tone(659.25, 0.18, { type: "sine", vol: 0.35, delay: 0.09 });
          tone(783.99, 0.22, { type: "sine", vol: 0.35, delay: 0.18 });
          tone(1046.5, 0.45, { type: "triangle", vol: 0.28, delay: 0.27 });
          break;
        case "fanfare":
          [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
            const d = i < 4 ? i * 0.09 : i === 4 ? 0.42 : 0.54;
            const dur = i === 5 ? 0.72 : 0.22;
            tone(f, dur, { type: i === 5 ? "triangle" : "sine", vol: 0.34, delay: d });
          });
          break;
        default:
          break;
      }
    }

    return { enable, disable, toggle, sfx, playBulbNote, playUnwrapTap, isEnabled: () => enabled };
  })();

  soundToggleBtn.addEventListener("click", audio.toggle);

  // --------------------------------------------------------------------------
  // Snowfall Background Canvas
  // --------------------------------------------------------------------------
  function initSnowfall() {
    const canvas = document.getElementById("snow-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let flakes = [];
    let raf = null;

    function mkFlake(randY = true) {
      return {
        x: Math.random() * w,
        y: randY ? Math.random() * h : -8,
        r: 1.3 + Math.random() * 2.8,
        vy: 0.35 + Math.random() * 0.75,
        drift: (Math.random() - 0.5) * 0.38,
        phase: Math.random() * Math.PI * 2,
        a: 0.3 + Math.random() * 0.5,
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = Array.from({ length: w < 520 ? 34 : 54 }, () => mkFlake(true));
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.012;
        f.y += f.vy;
        f.x += f.drift + Math.sin(f.phase) * 0.25;
        if (f.y > h + 8) {
          flakes[i] = mkFlake(false);
          continue;
        }
        if (f.x < -8) f.x = w + 8;
        if (f.x > w + 8) f.x = -8;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 245, ${f.a})`;
        ctx.fill();
      }
      if (!reduce) raf = window.requestAnimationFrame(tick);
    }

    resize();
    tick();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      } else if (!document.hidden && !raf && !reduce) {
        raf = window.requestAnimationFrame(tick);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Confetti & Fireworks Canvas
  // --------------------------------------------------------------------------
  const confetti = (() => {
    const canvas = document.getElementById("confetti-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const COLORS = ["#D4A359", "#B23A48", "#2D5A3D", "#F4D38E", "#E67E8A", "#FFF8E4", "#5BB4EA"];
    let w = 0;
    let h = 0;
    let pieces = [];
    let raf = null;

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function addBurst(originX, originY, count = 48, power = 1) {
      if (!ctx) return;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (2.6 + Math.random() * 6.2) * power;
        pieces.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.8 * power,
          size: 5 + Math.random() * 6.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.24,
          color: COLORS[i % COLORS.length],
          shape: Math.random() > 0.35 ? "rect" : "circle",
          life: 1,
          decay: 0.0075 + Math.random() * 0.007,
        });
      }
      if (!raf) loop();
    }

    function loop() {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        p.vy += 0.14;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > h + 30) {
          pieces.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (pieces.length > 0) {
        raf = window.requestAnimationFrame(loop);
      } else {
        raf = null;
        ctx.clearRect(0, 0, w, h);
      }
    }

    resize();
    window.addEventListener("resize", resize);

    return {
      miniBurst() {
        addBurst(w * 0.5, h * 0.38, 42, 0.95);
      },
      megaExplosion() {
        addBurst(w * 0.5, h * 0.48, 86, 1.35);
        window.setTimeout(() => addBurst(w * 0.25, h * 0.3, 52, 1.15), 140);
        window.setTimeout(() => addBurst(w * 0.75, h * 0.3, 52, 1.15), 260);
      },
      fireworks() {
        addBurst(w * 0.28, h * 0.28, 48, 1.05);
        window.setTimeout(() => addBurst(w * 0.72, h * 0.24, 50, 1.1), 180);
        window.setTimeout(() => addBurst(w * 0.5, h * 0.2, 58, 1.15), 390);
      },
    };
  })();

  // --------------------------------------------------------------------------
  // Screen & Progress Management
  // --------------------------------------------------------------------------
  function showScreen(key) {
    const num = Number(key);
    activeStageNum = num >= 1 && num <= TOTAL_STAGES ? num : 0;
    if (stageSkipBtn) {
      stageSkipBtn.classList.toggle("is-hidden", activeStageNum === 0);
    }

    Object.entries(screens).forEach(([k, el]) => {
      const active = String(k) === String(key);
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-hidden", String(!active));
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateProgress(stageNum, completed = false) {
    if (stageNum === 0) {
      progressPill.classList.add("is-hidden");
      return;
    }
    progressPill.classList.remove("is-hidden");
    if (completed) {
      progressLabel.textContent = `ครบ ${TOTAL_STAGES} / ${TOTAL_STAGES} ✓`;
      progressFill.style.width = "100%";
    } else {
      progressLabel.textContent = `ด่าน ${stageNum} / ${TOTAL_STAGES}`;
      progressFill.style.width = `${(stageNum / TOTAL_STAGES) * 100}%`;
    }
  }

  function stopAllActiveGames() {
    game1.stop();
    game2.stop();
    game4.stop();
    game5.stop();
    game6.stop();
    game7.stop();
    game8.stop();
    window.OpeningStory3D?.stop();
    window.StageIntroCutscene3D?.stop();
    window.ChristmasCutscene3D?.stop();
    window.DeerPet3D?.stop();
  }

  function enterStageGameplay(stageNum) {
    showScreen(stageNum);
    if (stageNum === 1) game1.prepare();
    if (stageNum === 2) game2.prepare();
    if (stageNum === 3) game3.prepare();
    if (stageNum === 4) game4.prepare();
    if (stageNum === 5) game5.prepare();
    if (stageNum === 6) game6.prepare();
    if (stageNum === 7) game7.prepare();
    if (stageNum === 8) game8.prepare();
    if (stageNum === 9) game9.prepare();
    if (stageNum === 10) game10.prepare();
  }

  function startStage(stageNum) {
    stopAllActiveGames();
    updateProgress(stageNum, false);

    // เล่น Intro Cutscene 3D เฉพาะครั้งแรกที่เข้าสู่ด่านนั้น
    if (
      !seenIntros.has(stageNum) &&
      window.StageIntroCutscene3D &&
      typeof window.StageIntroCutscene3D.play === "function"
    ) {
      seenIntros.add(stageNum);
      window.StageIntroCutscene3D.play(stageNum, {
        isSoundEnabled: audio.isEnabled,
        onComplete: () => enterStageGameplay(stageNum),
      });
      return;
    }

    enterStageGameplay(stageNum);
  }

  function revealVoucherScreen() {
    updateProgress(TOTAL_STAGES, true);
    populateVoucher();
    showScreen("voucher");
    window.requestAnimationFrame(() => scratchCard.initIfNeeded());
    audio.sfx("fanfare");
    window.setTimeout(() => confetti.fireworks(), 220);
  }

  function launchDreamCutscene() {
    updateProgress(TOTAL_STAGES, true);
    // คืน WebGL Context ของคัตซีนเปิดด่านและห้องเลี้ยงสัตว์ก่อนเปิดฉากจบ 30 วินาที
    window.DeerPet3D?.stop?.();
    window.StageIntroCutscene3D?.disposeRenderer?.();
    if (window.ChristmasCutscene3D && typeof window.ChristmasCutscene3D.play === "function") {
      window.ChristmasCutscene3D.play({
        voucherConfig: VOUCHER_CONFIG,
        isSoundEnabled: audio.isEnabled,
        onComplete: revealVoucherScreen,
      });
    } else {
      revealVoucherScreen();
    }
  }

  function completeStage(stageNum) {
    if (stageNum === TOTAL_STAGES) {
      launchDreamCutscene();
      return;
    }

    const copy = STAGE_CLEAR_COPY[stageNum];
    clearEmoji.textContent = copy.emoji;
    clearBadge.textContent = `ผ่านด่านที่ ${stageNum} / ${TOTAL_STAGES} แล้ว!`;
    clearTitle.textContent = copy.title;
    clearDesc.textContent = copy.desc;
    nextStageLabel.textContent = copy.btn;
    pendingNextStage = stageNum + 1;

    audio.sfx("win");
    confetti.miniBurst();
    showScreen("clear");
  }

  if (stageSkipBtn) {
    stageSkipBtn.addEventListener("click", () => {
      if (activeStageNum < 1 || activeStageNum > TOTAL_STAGES) return;
      const skipped = activeStageNum;
      audio.sfx("tap");
      stopAllActiveGames();
      if (skipped < TOTAL_STAGES) {
        startStage(skipped + 1);
      } else {
        launchDreamCutscene();
      }
    });
  }

  nextStageBtn.addEventListener("click", () => {
    audio.sfx("tap");
    if (pendingNextStage) startStage(pendingNextStage);
  });

  function launchOpeningStory() {
    audio.enable();
    audio.sfx("tap");
    stopAllActiveGames();
    if (window.OpeningStory3D && typeof window.OpeningStory3D.play === "function") {
      window.OpeningStory3D.play({
        isSoundEnabled: audio.isEnabled,
        onComplete: () => {
          showScreen("landing");
          confetti.miniBurst();
        },
      });
    } else {
      showScreen("landing");
    }
  }

  document.getElementById("cover-open-btn").addEventListener("click", launchOpeningStory);
  document.getElementById("cover-gift-btn").addEventListener("click", launchOpeningStory);
  document.getElementById("replay-opening-btn").addEventListener("click", launchOpeningStory);

  document.getElementById("start-btn").addEventListener("click", () => {
    audio.enable();
    audio.sfx("tap");
    startStage(1);
  });

  // ==========================================================================
  // ด่านที่ 1: Catch the Gifts (รับของขวัญหล่นจากฟ้า)
  // ==========================================================================
  const game1 = (() => {
    const canvas = document.getElementById("g1-canvas");
    const ctx = canvas.getContext("2d");
    const frame = document.getElementById("g1-frame");
    const scoreEl = document.getElementById("g1-score");
    const heartsEl = document.getElementById("g1-hearts");
    const overlay = document.getElementById("g1-overlay");
    const overlayEmoji = document.getElementById("g1-overlay-emoji");
    const overlayText = document.getElementById("g1-overlay-text");
    const actionBtn = document.getElementById("g1-action-btn");

    const W = 320;
    const H = 370;
    const GOAL = 10;
    const MAX_LIVES = 3;

    let running = false;
    let score = 0;
    let lives = MAX_LIVES;
    let playerX = W / 2;
    let targetX = W / 2;
    let playerVx = 0;
    let items = [];
    let popups = [];
    let spawnTimer = 0;
    let raf = null;
    let lastTs = 0;
    let dragging = false;
    const stars = Array.from({ length: 24 }, () => ({
      x: Math.random() * W,
      y: Math.random() * (H - 95),
      r: 0.8 + Math.random() * 1.4,
      p: Math.random() * Math.PI * 2,
    }));

    function setupDpr() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function updateHud() {
      scoreEl.textContent = `${score} / ${GOAL}`;
      const filled = "♥ ".repeat(Math.max(0, lives)).trim();
      const empty = "♡ ".repeat(Math.max(0, MAX_LIVES - lives)).trim();
      heartsEl.textContent = [filled, empty].filter(Boolean).join(" ");
    }

    function drawBackground(t) {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#1E382B");
      sky.addColorStop(0.68, "#314C3D");
      sky.addColorStop(1, "#4F2E32");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      for (const s of stars) {
        const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + s.p));
        ctx.fillStyle = `rgba(255, 240, 195, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#F5ECE0";
      ctx.beginPath();
      ctx.moveTo(0, H - 30);
      ctx.quadraticCurveTo(W * 0.3, H - 46, W * 0.62, H - 32);
      ctx.quadraticCurveTo(W * 0.85, H - 22, W, H - 36);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
    }

    function drawStocking(x, y, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.max(-0.22, Math.min(0.22, tilt)));

      ctx.fillStyle = "rgba(60, 38, 22, 0.2)";
      ctx.beginPath();
      ctx.ellipse(0, 26, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#B63342";
      ctx.strokeStyle = "#7B1F2B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-24, -18, 48, 34, [6, 6, 18, 18]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#F3CE7E";
      ctx.fillRect(-23, -1, 46, 5);

      ctx.fillStyle = "#9D2735";
      ctx.beginPath();
      ctx.arc(20, 4, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFF8EC";
      ctx.beginPath();
      ctx.roundRect(-29, -27, 58, 14, 7);
      ctx.fill();
      ctx.strokeStyle = "#E6D2B7";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = "#2E6A44";
      ctx.beginPath();
      ctx.ellipse(-10, -20, 6, 3.2, -0.45, 0, Math.PI * 2);
      ctx.ellipse(-2, -20, 6, 3.2, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#C93B4B";
      ctx.beginPath();
      ctx.arc(-6, -19, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawItem(it) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot);

      if (it.type === "gift") {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.roundRect(-14, -12, 28, 25, 4);
        ctx.fill();
        ctx.fillStyle = "#F7D98C";
        ctx.fillRect(-3.5, -13, 7, 27);
        ctx.fillRect(-15, -3, 30, 6);
        ctx.strokeStyle = "#F7D98C";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(-5, -14, 4, 0, Math.PI * 2);
        ctx.arc(5, -14, 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (it.type === "star") {
        ctx.fillStyle = "#F5CA62";
        ctx.strokeStyle = "#C48B29";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? 14 : 6.5;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (it.type === "coal") {
        ctx.fillStyle = "#2E2B2A";
        ctx.strokeStyle = "#615955";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12, -4);
        ctx.lineTo(-6, -12);
        ctx.lineTo(7, -11);
        ctx.lineTo(13, -1);
        ctx.lineTo(8, 11);
        ctx.lineTo(-7, 12);
        ctx.lineTo(-13, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#B8A99A";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-5, -3);
        ctx.lineTo(-2, -1);
        ctx.moveTo(5, -3);
        ctx.lineTo(2, -1);
        ctx.moveTo(-4, 5);
        ctx.quadraticCurveTo(0, 2, 4, 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#E1F1FA";
        ctx.strokeStyle = "#7BA7C2";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(-4, -4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#486B82";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("× ×", 0, 4);
      }

      ctx.restore();
    }

    function spawnItem() {
      const r = Math.random();
      const type = r < 0.42 ? "gift" : r < 0.65 ? "star" : r < 0.83 ? "coal" : "snowball";
      const isGood = type === "gift" || type === "star";
      items.push({
        x: 24 + Math.random() * (W - 48),
        y: -20,
        vy: (isGood ? 105 : 118) + Math.random() * 48 + score * 4,
        rot: Math.random() * 0.4 - 0.2,
        vrot: (Math.random() - 0.5) * 1.4,
        type,
        isGood,
        color: Math.random() > 0.5 ? "#C43B4A" : "#35754C",
      });
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;

      const prevX = playerX;
      playerX += (targetX - playerX) * Math.min(1, dt * 16);
      playerX = Math.max(30, Math.min(W - 30, playerX));
      playerVx = (playerX - prevX) / Math.max(dt, 0.008);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = Math.max(0.56, 0.86 - score * 0.02);
      }

      drawBackground(ts * 0.001);

      const catchY = H - 52;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        it.rot += it.vrot * dt;

        if (Math.abs(it.x - playerX) < 34 && it.y >= catchY - 22 && it.y <= catchY + 20) {
          if (it.isGood) {
            score += 1;
            audio.sfx("catch");
            popups.push({ x: it.x, y: catchY - 28, text: "+1 ✨", color: "#FFE299", life: 1 });
          } else {
            lives -= 1;
            audio.sfx("hurt");
            popups.push({ x: it.x, y: catchY - 28, text: "-1 ♥", color: "#FF9AA2", life: 1 });
            frame.classList.remove("shake");
            void frame.offsetWidth;
            frame.classList.add("shake");
          }
          items.splice(i, 1);
          updateHud();

          if (score >= GOAL) {
            stop();
            window.setTimeout(() => completeStage(1), 220);
            return;
          }
          if (lives <= 0) {
            lose();
            return;
          }
          continue;
        }

        if (it.y > H + 28) {
          items.splice(i, 1);
          continue;
        }
        drawItem(it);
      }

      drawStocking(playerX, catchY, playerVx * 0.0007);

      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.y -= 42 * dt;
        p.life -= 1.45 * dt;
        if (p.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = "700 16px Mali, Prompt, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
    }

    function lose() {
      stop();
      audio.sfx("lose");
      overlayEmoji.textContent = "🙈";
      overlayText.textContent = "ว้า~ โดนถ่านกับหิมะซะแล้ว! ไม่เป็นไรนะแบม ลองรับใหม่อีกที~";
      actionBtn.textContent = "เล่นใหม่อีกครั้ง";
      overlay.classList.remove("is-hidden");
    }

    function start() {
      score = 0;
      lives = MAX_LIVES;
      items = [];
      popups = [];
      playerX = W / 2;
      targetX = W / 2;
      spawnTimer = 0.25;
      lastTs = 0;
      updateHud();
      overlay.classList.add("is-hidden");
      running = true;
      raf = window.requestAnimationFrame(loop);
    }

    function prepare() {
      stop();
      setupDpr();
      score = 0;
      lives = MAX_LIVES;
      items = [];
      popups = [];
      playerX = W / 2;
      targetX = W / 2;
      updateHud();
      drawBackground(0);
      drawStocking(W / 2, H - 52, 0);
      overlayEmoji.textContent = "🧦";
      overlayText.textContent = "ลากนิ้วซ้าย-ขวาบังคับถุงเท้า รับของขวัญและดาวให้ครบ 10 ชิ้น!";
      actionBtn.textContent = "เริ่มเล่นด่าน 1";
      overlay.classList.remove("is-hidden");
    }

    function updateTargetFromPointer(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      targetX = Math.max(28, Math.min(W - 28, ((e.clientX - rect.left) / rect.width) * W));
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (!running) return;
      dragging = true;
      canvas.setPointerCapture?.(e.pointerId);
      updateTargetFromPointer(e);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!running) return;
      if (dragging || e.pointerType === "mouse") updateTargetFromPointer(e);
    });
    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointercancel", () => { dragging = false; });

    window.addEventListener("keydown", (e) => {
      if (!running) return;
      if (e.key === "ArrowLeft") targetX = Math.max(28, targetX - 28);
      if (e.key === "ArrowRight") targetX = Math.min(W - 28, targetX + 28);
    });

    actionBtn.addEventListener("click", () => {
      audio.sfx("tap");
      start();
    });

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 2: Mystery Box Shuffle (ทั้ง 3 กล่องสีและลวดลายเหมือนกันเป๊ะ!)
  // ==========================================================================
  const game2 = (() => {
    const arena = document.getElementById("g2-arena");
    const boxes = Array.from(arena.querySelectorAll(".gift-cup"));
    const roundEl = document.getElementById("g2-round");
    const speedLabel = document.getElementById("g2-speed-label");
    const statusEl = document.getElementById("g2-status");
    const startBtn = document.getElementById("g2-start-btn");

    const ROUND_CONFIG = [
      { swaps: 4, ms: 540, label: "ความเร็ว: ชิลล์ๆ" },
      { swaps: 5, ms: 420, label: "ความเร็ว: กลางๆ" },
      { swaps: 6, ms: 330, label: "ความเร็ว: ลุ้นสุด!" },
    ];

    let round = 0;
    let ticketBoxId = 1;
    let slotOfBox = [0, 1, 2];
    let phase = "idle";
    let runToken = 0;

    function getSlotOffset() {
      const w = arena.clientWidth || 320;
      return Math.min(112, Math.max(88, w * 0.315));
    }

    function applyBoxPositions(durationMs = 450) {
      const offset = getSlotOffset();
      boxes.forEach((box, boxId) => {
        const slot = slotOfBox[boxId];
        const x = (slot - 1) * offset;
        box.style.transitionDuration = `${durationMs}ms`;
        box.style.transform = `translate3d(${x}px, 0, 0)`;
      });
    }

    function updateHud() {
      const cfg = ROUND_CONFIG[round] || ROUND_CONFIG[0];
      roundEl.textContent = `${Math.min(3, round + 1)} / 3`;
      speedLabel.textContent = cfg.label;
    }

    function setPickable(canPick) {
      boxes.forEach((b) => {
        b.disabled = !canPick;
        b.classList.toggle("can-pick", canPick);
      });
    }

    function markTicketBox() {
      boxes.forEach((b, id) => {
        b.classList.toggle("has-ticket", id === ticketBoxId);
      });
    }

    function wait(ms) {
      return new Promise((resolve) => window.setTimeout(resolve, ms));
    }

    async function runRoundShuffle() {
      const myToken = ++runToken;
      phase = "busy";
      setPickable(false);
      startBtn.style.visibility = "hidden";
      boxes.forEach((b) => b.classList.remove("is-open", "is-wrong"));

      const cfg = ROUND_CONFIG[round];
      updateHud();

      ticketBoxId = Math.floor(Math.random() * 3);
      markTicketBox();
      applyBoxPositions(380);
      await wait(240);
      if (myToken !== runToken) return;

      statusEl.textContent = `รอบที่ ${round + 1}: ดูดีๆ นะ! ตั๋วสีทองอยู่ในกล่องนี้ ✨`;
      boxes[ticketBoxId].classList.add("is-open");
      audio.sfx("catch");
      await wait(1150);
      if (myToken !== runToken) return;

      boxes[ticketBoxId].classList.remove("is-open");
      statusEl.textContent = "กำลังปิดฝา... จ้องไว้อย่าให้คลาดสายตานะ! 👀";
      await wait(520);
      if (myToken !== runToken) return;

      let lastPair = "";
      for (let s = 0; s < cfg.swaps; s++) {
        let a = Math.floor(Math.random() * 3);
        let b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
        const pairKey = [a, b].sort().join("-");
        if (pairKey === lastPair) {
          a = (a + 1) % 3;
          b = (b + 1) % 3;
        }
        lastPair = [a, b].sort().join("-");

        const tmp = slotOfBox[a];
        slotOfBox[a] = slotOfBox[b];
        slotOfBox[b] = tmp;

        audio.sfx("shuffle");
        applyBoxPositions(cfg.ms);
        await wait(cfg.ms + 75);
        if (myToken !== runToken) return;
      }

      phase = "pick";
      statusEl.textContent = "แตะเลือกกล่องที่มีตั๋วสีทองเลย! 🎁";
      setPickable(true);
    }

    async function handlePick(boxId) {
      if (phase !== "pick") return;
      const myToken = runToken;
      phase = "busy";
      setPickable(false);

      const chosen = boxes[boxId];
      chosen.classList.add("is-open");

      if (boxId === ticketBoxId) {
        audio.sfx("match");
        statusEl.textContent = round < 2 ? `เจอแล้ว! เก่งมาก ไปรอบที่ ${round + 2} กันเลย 🎉` : "เจอตั๋วทองครบทั้ง 3 รอบแล้ว!! 🏆";
        await wait(1050);
        if (myToken !== runToken) return;

        if (round < 2) {
          round += 1;
          runRoundShuffle();
        } else {
          completeStage(2);
        }
      } else {
        audio.sfx("wrong");
        chosen.classList.add("is-wrong");
        statusEl.textContent = "อุ๊ย กล่องนี้ว่างเปล่า! ตั๋วแอบอยู่นี่เอง เดี๋ยวสลับรอบนี้ใหม่นะ 😜";
        await wait(450);
        if (myToken !== runToken) return;
        boxes[ticketBoxId].classList.add("is-open");
        await wait(1250);
        if (myToken !== runToken) return;
        runRoundShuffle();
      }
    }

    function stop() {
      runToken += 1;
      phase = "idle";
      setPickable(false);
    }

    function prepare() {
      stop();
      round = 0;
      slotOfBox = [0, 1, 2];
      boxes.forEach((b) => b.classList.remove("is-open", "is-wrong", "has-ticket"));
      applyBoxPositions(0);
      updateHud();
      statusEl.textContent = "กดปุ่มด้านล่างเพื่อดูตำแหน่งตั๋วสีทองก่อนเริ่มสลับ!";
      startBtn.textContent = "เริ่มสลับรอบที่ 1";
      startBtn.style.visibility = "visible";
    }

    boxes.forEach((box, id) => {
      box.addEventListener("click", () => handlePick(id));
    });
    startBtn.addEventListener("click", () => {
      audio.sfx("tap");
      runRoundShuffle();
    });
    window.addEventListener("resize", () => {
      if (screens[2].classList.contains("is-active")) applyBoxPositions(0);
    });

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 3: Christmas Memory Match (จับคู่การ์ด 12 ใบ = 6 คู่)
  // ==========================================================================
  const game3 = (() => {
    const grid = document.getElementById("g3-grid");
    const pairsEl = document.getElementById("g3-pairs");
    const movesEl = document.getElementById("g3-moves");
    const resetBtn = document.getElementById("g3-reset-btn");

    const ICONS = [
      {
        id: "tree",
        label: "ต้นคริสต์มาส",
        svg: `<svg viewBox="0 0 64 64"><rect x="27" y="47" width="10" height="11" rx="2" fill="#7A4F2E"/><polygon points="32,20 52,49 12,49" fill="#2A623F"/><polygon points="32,12 46,36 18,36" fill="#3B7B52"/><polygon points="32,5 35,13 43,13 36.5,18 39,25 32,20.5 25,25 27.5,18 21,13 29,13" fill="#F2C65A"/><circle cx="24" cy="41" r="3" fill="#C93B4B"/><circle cx="40" cy="42" r="3" fill="#F8E2A6"/><circle cx="34" cy="30" r="2.6" fill="#C93B4B"/></svg>`,
      },
      {
        id: "candy",
        label: "แคนดี้เคน",
        svg: `<svg viewBox="0 0 64 64"><path d="M 38,54 L 38,24 A 11,11 0 0 0 16,24 L 16,28" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round"/><path d="M 38,54 L 38,24 A 11,11 0 0 0 16,24 L 16,28" fill="none" stroke="#C53344" stroke-width="11" stroke-dasharray="7 7" stroke-linecap="butt"/><path d="M 38,54 L 38,24 A 11,11 0 0 0 16,24 L 16,28" fill="none" stroke="#9B2332" stroke-width="1.4" opacity="0.25"/><rect x="33" y="34" width="11" height="5" rx="2" fill="#326D47"/></svg>`,
      },
      {
        id: "stocking",
        label: "ถุงเท้าคริสต์มาส",
        svg: `<svg viewBox="0 0 64 64"><path d="M 22,14 L 44,14 L 44,39 C 44,49 36,56 26,56 C 17,56 12,50 14,42 C 15,38 20,36 22,35 Z" fill="#BC3343" stroke="#851E2A" stroke-width="2"/><rect x="19" y="9" width="28" height="10" rx="5" fill="#FFF7EC" stroke="#E0CBB0" stroke-width="1.5"/><path d="M 22,28 L 44,28" stroke="#F4D38E" stroke-width="3.5"/><circle cx="20" cy="46" r="5" fill="#E8B95B" opacity="0.85"/></svg>`,
      },
      {
        id: "gift",
        label: "กล่องของขวัญ",
        svg: `<svg viewBox="0 0 64 64"><rect x="12" y="25" width="40" height="30" rx="5" fill="#9E2B39"/><rect x="9" y="19" width="46" height="10" rx="3" fill="#C43B4C"/><rect x="28" y="19" width="8" height="36" fill="#F4CF7F"/><path d="M 32,19 C 22,7 13,12 24,19 Z" fill="#F4CF7F"/><path d="M 32,19 C 42,7 51,12 40,19 Z" fill="#F4CF7F"/></svg>`,
      },
      {
        id: "snow",
        label: "เกล็ดหิมะ",
        svg: `<svg viewBox="0 0 64 64" stroke="#4D8BB5" stroke-width="3.4" stroke-linecap="round" fill="none"><line x1="32" y1="8" x2="32" y2="56"/><line x1="11" y1="20" x2="53" y2="44"/><line x1="53" y1="20" x2="11" y2="44"/><path d="M26,14 L32,20 L38,14 M26,50 L32,44 L38,50 M15,29 L23,27 L21,19 M49,35 L41,37 L43,45 M43,19 L41,27 L49,29 M21,45 L23,37 L15,35"/><circle cx="32" cy="32" r="4.5" fill="#B6DDF5"/></svg>`,
      },
      {
        id: "bell",
        label: "ระฆังทอง",
        svg: `<svg viewBox="0 0 64 64"><path d="M 32,10 C 21,10 17,19 16,32 L 10,45 L 54,45 L 48,32 C 47,19 43,10 32,10 Z" fill="#E8B952" stroke="#AE7A1F" stroke-width="2"/><circle cx="32" cy="50" r="6" fill="#C48D27"/><rect x="28" y="6" width="8" height="6" rx="3" fill="#AE7A1F"/><path d="M 21,40 Q 32,37 43,40" stroke="#FFF2C2" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="32" cy="14" r="3.5" fill="#B83342"/></svg>`,
      },
    ];

    let flipped = [];
    let matchedCount = 0;
    let moves = 0;
    let locked = false;

    function shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function updateHud() {
      pairsEl.textContent = `${matchedCount} / ${ICONS.length}`;
      movesEl.textContent = `${moves} ครั้ง`;
    }

    function prepare() {
      flipped = [];
      matchedCount = 0;
      moves = 0;
      locked = false;
      updateHud();

      const deck = shuffle([...ICONS, ...ICONS]);
      grid.innerHTML = "";

      deck.forEach((item, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mem-card";
        btn.dataset.icon = item.id;
        btn.setAttribute("aria-label", `การ์ดใบที่ ${idx + 1}`);
        btn.innerHTML = `
          <div class="mem-inner">
            <div class="mem-face mem-back" aria-hidden="true">✦</div>
            <div class="mem-face mem-front" aria-label="${item.label}">${item.svg}</div>
          </div>
        `;
        btn.addEventListener("click", () => handleFlip(btn));
        grid.appendChild(btn);
      });
    }

    function handleFlip(card) {
      if (locked || card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;
      audio.sfx("flip");
      card.classList.add("is-flipped");
      flipped.push(card);

      if (flipped.length === 2) {
        moves += 1;
        updateHud();
        const [a, b] = flipped;
        if (a.dataset.icon === b.dataset.icon) {
          a.classList.add("is-matched");
          b.classList.add("is-matched");
          flipped = [];
          matchedCount += 1;
          audio.sfx("match");
          updateHud();

          if (matchedCount === ICONS.length) {
            locked = true;
            window.setTimeout(() => completeStage(3), 520);
          }
        } else {
          locked = true;
          audio.sfx("wrong");
          window.setTimeout(() => {
            a.classList.remove("is-flipped");
            b.classList.remove("is-flipped");
            flipped = [];
            locked = false;
          }, 720);
        }
      }
    }

    resetBtn.addEventListener("click", () => {
      audio.sfx("tap");
      prepare();
    });

    return { prepare };
  })();

  // ==========================================================================
  // ด่านที่ 4: Winter Jump (Side-scroller 15 วินาที)
  // ==========================================================================
  const game4 = (() => {
    const canvas = document.getElementById("g4-canvas");
    const ctx = canvas.getContext("2d");
    const frame = document.getElementById("g4-frame");
    const timerEl = document.getElementById("g4-timer");
    const statusEl = document.getElementById("g4-status");
    const progressEl = document.getElementById("g4-progress");
    const overlay = document.getElementById("g4-overlay");
    const overlayEmoji = document.getElementById("g4-overlay-emoji");
    const overlayText = document.getElementById("g4-overlay-text");
    const actionBtn = document.getElementById("g4-action-btn");

    const W = 360;
    const H = 230;
    const GROUND_Y = 186;
    const DURATION = 15;
    const GRAVITY = 1500;
    const JUMP_VEL = -520;

    let running = false;
    let elapsed = 0;
    let speed = 180;
    let bgOffset = 0;
    let playerY = GROUND_Y;
    let playerVy = 0;
    let obstacles = [];
    let spawnTimer = 1.1;
    let raf = null;
    let lastTs = 0;
    let runPhase = 0;

    function setupDpr() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function updateHud() {
      const rem = Math.max(0, DURATION - elapsed);
      timerEl.textContent = `${rem.toFixed(1)} วิ`;
      progressEl.style.width = `${Math.min(100, (elapsed / DURATION) * 100)}%`;
      if (!running) return;
      statusEl.textContent = rem < 4 ? "อีกนิดเดียว!! 🔥" : rem < 9 ? "เยี่ยมเลย โดดต่อไป!" : "ระวังหิมะนะ!";
    }

    function drawBg() {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#1D362B");
      sky.addColorStop(0.65, "#365445");
      sky.addColorStop(1, "#69453B");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(255, 240, 196, 0.9)";
      ctx.beginPath();
      ctx.arc(296, 42, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 240, 196, 0.16)";
      ctx.beginPath();
      ctx.arc(296, 42, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(240, 232, 220, 0.22)";
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W; x += 40) {
        ctx.lineTo(x, GROUND_Y - 26 - Math.sin((x + bgOffset * 0.2) * 0.025) * 14);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 6; i++) {
        const tx = ((i * 78 - bgOffset * 0.45) % (W + 108) + (W + 108)) % (W + 108) - 36;
        ctx.fillStyle = "rgba(28, 60, 42, 0.65)";
        ctx.beginPath();
        ctx.moveTo(tx, GROUND_Y - 40);
        ctx.lineTo(tx + 16, GROUND_Y);
        ctx.lineTo(tx - 16, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = "#F5ECE0";
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = "#DFD0BC";
      ctx.fillRect(0, GROUND_Y, W, 3);

      ctx.fillStyle = "rgba(180, 158, 134, 0.45)";
      for (let i = 0; i < 10; i++) {
        const gx = ((i * 44 - bgOffset) % (W + 20) + (W + 20)) % (W + 20) - 10;
        ctx.fillRect(gx, GROUND_Y + 12 + (i % 3) * 8, 10, 2.5);
      }
    }

    function drawRunner(x, footY, jumping) {
      ctx.save();
      const bob = jumping ? 0 : Math.sin(runPhase * 12) * 2.5;
      ctx.translate(x, footY - 22 + bob);

      const legSwing = jumping ? 6 : Math.sin(runPhase * 12) * 6;
      ctx.strokeStyle = "#A96D3C";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(-4 - legSwing, 21);
      ctx.moveTo(4, 12);
      ctx.lineTo(4 + legSwing, 21);
      ctx.moveTo(-8, 1);
      ctx.lineTo(-15, jumping ? -9 : -2 + legSwing * 0.5);
      ctx.moveTo(8, 1);
      ctx.lineTo(15, jumping ? -9 : -2 - legSwing * 0.5);
      ctx.stroke();

      ctx.fillStyle = "#C3824A";
      ctx.strokeStyle = "#8A542A";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-10, -4, 20, 18, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#B83342";
      ctx.beginPath();
      ctx.arc(0, 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2E6A44";
      ctx.beginPath();
      ctx.arc(0, 8, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#C98952";
      ctx.beginPath();
      ctx.arc(0, -13, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3D2414";
      ctx.beginPath();
      ctx.arc(-4, -14, 1.7, 0, Math.PI * 2);
      ctx.arc(4, -14, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(235, 110, 116, 0.55)";
      ctx.beginPath();
      ctx.arc(-7, -11, 2.4, 0, Math.PI * 2);
      ctx.arc(7, -11, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3D2414";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -11, 3.8, 0.2, Math.PI - 0.2);
      ctx.stroke();

      ctx.fillStyle = "#B63342";
      ctx.beginPath();
      ctx.moveTo(-11, -20);
      ctx.quadraticCurveTo(-2, -37, 13, -29);
      ctx.lineTo(10, -20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#FFF9F0";
      ctx.beginPath();
      ctx.roundRect(-12, -23, 24, 5.5, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(14, -29, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawObstacle(ob) {
      ctx.save();
      ctx.translate(ob.x, GROUND_Y);

      if (ob.type === "snowman") {
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#A9C0CC";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -11, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -26, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#C2394A";
        ctx.fillRect(-9, -20, 18, 4.5);
        ctx.fillRect(4, -17, 4, 8);
        ctx.fillStyle = "#E67E22";
        ctx.beginPath();
        ctx.moveTo(0, -27);
        ctx.lineTo(10, -25);
        ctx.lineTo(0, -23.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#2E241F";
        ctx.beginPath();
        ctx.arc(-3, -28.5, 1.3, 0, Math.PI * 2);
        ctx.arc(2.5, -28.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3A2C24";
        ctx.fillRect(-10, -35, 20, 3);
        ctx.fillRect(-6, -45, 12, 10);
      } else {
        ctx.fillStyle = "#9C2A37";
        ctx.beginPath();
        ctx.roundRect(-15, -22, 30, 22, 3);
        ctx.fill();
        ctx.fillStyle = "#F4CF7F";
        ctx.fillRect(-3, -22, 6, 22);
        ctx.fillStyle = "#2E6A44";
        ctx.beginPath();
        ctx.roundRect(-11, -37, 22, 16, 3);
        ctx.fill();
        ctx.fillStyle = "#F4CF7F";
        ctx.fillRect(-2.5, -37, 5, 16);
      }

      ctx.restore();
    }

    function jump() {
      if (!running) return;
      if (playerY >= GROUND_Y - 2) {
        playerVy = JUMP_VEL;
        audio.sfx("jump");
      }
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;

      elapsed += dt;
      runPhase += dt;
      speed = 175 + elapsed * 3.8;
      bgOffset += speed * dt;

      playerVy += GRAVITY * dt;
      playerY += playerVy * dt;
      if (playerY >= GROUND_Y) {
        playerY = GROUND_Y;
        playerVy = 0;
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0 && elapsed < DURATION - 1.2) {
        obstacles.push({ x: W + 28, type: Math.random() > 0.48 ? "snowman" : "gifts" });
        spawnTimer = 1.25 + Math.random() * 0.72;
      }

      drawBg();

      const airRatio = Math.max(0.35, 1 - (GROUND_Y - playerY) / 120);
      ctx.fillStyle = "rgba(80, 56, 36, 0.18)";
      ctx.beginPath();
      ctx.ellipse(68, GROUND_Y + 2, 14 * airRatio, 4 * airRatio, 0, 0, Math.PI * 2);
      ctx.fill();

      const pLeft = 68 - 7;
      const pRight = 68 + 7;
      const pBottom = playerY - 3;

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        ob.x -= speed * dt;
        if (ob.x < -34) {
          obstacles.splice(i, 1);
          continue;
        }
        drawObstacle(ob);

        const obLeft = ob.x - 9;
        const obRight = ob.x + 9;
        const obTop = GROUND_Y - (ob.type === "snowman" ? 30 : 28);

        if (pRight > obLeft && pLeft < obRight && pBottom > obTop) {
          lose();
          return;
        }
      }

      drawRunner(68, playerY, playerY < GROUND_Y - 2);
      updateHud();

      if (elapsed >= DURATION) {
        stop();
        progressEl.style.width = "100%";
        timerEl.textContent = "0.0 วิ";
        window.setTimeout(() => completeStage(4), 220);
        return;
      }

      raf = window.requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
    }

    function lose() {
      stop();
      audio.sfx("lose");
      frame.classList.remove("shake");
      void frame.offsetWidth;
      frame.classList.add("shake");
      overlayEmoji.textContent = "⛄";
      overlayText.textContent = "ชนน้องหิมะซะแล้ว! ไม่เป็นไรนะ ลองกระโดดใหม่อีกที~";
      actionBtn.textContent = "วิ่งใหม่อีกครั้ง";
      statusEl.textContent = "ลองอีกทีนะ!";
      overlay.classList.remove("is-hidden");
    }

    function start() {
      elapsed = 0;
      playerY = GROUND_Y;
      playerVy = 0;
      obstacles = [];
      spawnTimer = 0.85;
      lastTs = 0;
      running = true;
      overlay.classList.add("is-hidden");
      updateHud();
      raf = window.requestAnimationFrame(loop);
    }

    function prepare() {
      stop();
      setupDpr();
      elapsed = 0;
      playerY = GROUND_Y;
      playerVy = 0;
      obstacles = [];
      timerEl.textContent = `${DURATION.toFixed(1)} วิ`;
      progressEl.style.width = "0%";
      statusEl.textContent = "พร้อมกระโดด!";
      drawBg();
      drawRunner(68, GROUND_Y, false);
      drawObstacle({ x: 255, type: "snowman" });
      overlayEmoji.textContent = "🍪";
      overlayText.textContent = "แตะหน้าจอเพื่อกระโดดข้ามตุ๊กตาหิมะและกองของขวัญให้ครบ 15 วิ!";
      actionBtn.textContent = "เริ่มวิ่งด่าน 4";
      overlay.classList.remove("is-hidden");
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (!running) return;
      e.preventDefault();
      jump();
    });
    window.addEventListener("keydown", (e) => {
      if (!running) return;
      if (e.code === "Space" || e.key === "ArrowUp") {
        e.preventDefault();
        jump();
      }
    });
    actionBtn.addEventListener("click", () => {
      audio.sfx("tap");
      start();
    });

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 5: Light Up the Tree (Simon Says: 3, 4, 5 จังหวะ)
  // ==========================================================================
  const game5 = (() => {
    const stage = document.getElementById("g5-stage");
    const bulbs = Array.from(stage.querySelectorAll(".tree-bulb"));
    const roundEl = document.getElementById("g5-round");
    const progressEl = document.getElementById("g5-progress");
    const statusEl = document.getElementById("g5-status");
    const startBtn = document.getElementById("g5-start-btn");

    const ROUND_LENGTHS = [3, 4, 5];
    let round = 0;
    let sequence = [];
    let playerIdx = 0;
    let phase = "idle"; // idle | showing | input | celebrating
    let token = 0;

    function wait(ms) {
      return new Promise((resolve) => window.setTimeout(resolve, ms));
    }

    function setBulbsEnabled(enabled) {
      bulbs.forEach((b) => { b.disabled = !enabled; });
    }

    function updateHud() {
      const len = ROUND_LENGTHS[round] || 3;
      roundEl.textContent = `${Math.min(3, round + 1)} / 3`;
      progressEl.textContent = `${playerIdx} / ${len} จังหวะ`;
    }

    function flashBulb(colorIdx, duration = 420) {
      const btn = bulbs[colorIdx];
      if (!btn) return;
      btn.classList.add("is-lit");
      audio.playBulbNote(colorIdx);
      window.setTimeout(() => btn.classList.remove("is-lit"), duration);
    }

    function buildSequence(len) {
      const seq = [];
      for (let i = 0; i < len; i++) {
        let next = Math.floor(Math.random() * 4);
        // ลดการซ้ำติดกันเกินไปให้ดูจังหวะง่ายขึ้น
        if (i > 0 && next === seq[i - 1] && Math.random() < 0.7) {
          next = (next + 1 + Math.floor(Math.random() * 3)) % 4;
        }
        seq.push(next);
      }
      return seq;
    }

    async function playSequence(newSeq = false) {
      const myToken = ++token;
      phase = "showing";
      playerIdx = 0;
      setBulbsEnabled(false);
      startBtn.style.visibility = "hidden";
      stage.classList.remove("is-celebrating");

      if (newSeq || sequence.length === 0) {
        sequence = buildSequence(ROUND_LENGTHS[round]);
      }
      updateHud();

      statusEl.textContent = `รอบที่ ${round + 1}: ดูลำดับไฟให้ดีนะ... 👀`;
      await wait(550);
      if (myToken !== token) return;

      for (let i = 0; i < sequence.length; i++) {
        flashBulb(sequence[i], 430);
        await wait(640);
        if (myToken !== token) return;
      }

      phase = "input";
      setBulbsEnabled(true);
      statusEl.textContent = `ตาแบมแล้ว! แตะตามลำดับให้ครบ ${sequence.length} จังหวะ ✨`;
    }

    async function handleTap(colorIdx) {
      if (phase !== "input") return;
      const myToken = token;
      flashBulb(colorIdx, 260);

      if (colorIdx === sequence[playerIdx]) {
        playerIdx += 1;
        updateHud();

        if (playerIdx >= sequence.length) {
          phase = "showing";
          setBulbsEnabled(false);

          if (round < ROUND_LENGTHS.length - 1) {
            statusEl.textContent = `เก่งมากกก! เตรียมไปรอบที่ ${round + 2} (${ROUND_LENGTHS[round + 1]} จังหวะ) 🎉`;
            await wait(450);
            if (myToken !== token) return;
            audio.sfx("match");
            await wait(900);
            if (myToken !== token) return;
            round += 1;
            playSequence(true);
          } else {
            // ผ่านครบ 3 รอบ -> ต้นคริสต์มาสสว่างวาบทั้งต้น!
            phase = "celebrating";
            statusEl.textContent = "ว้าววว ต้นคริสต์มาสสว่างวาบทั้งต้นเลย!! 🎄✨";
            stage.classList.add("is-celebrating");
            audio.sfx("win");
            await wait(1350);
            if (myToken !== token) return;
            completeStage(5);
          }
        }
      } else {
        phase = "showing";
        setBulbsEnabled(false);
        audio.sfx("wrong");
        stage.classList.remove("shake");
        void stage.offsetWidth;
        stage.classList.add("shake");
        statusEl.textContent = "อุ๊ย กดสลับไปนิดนึง! เดี๋ยวเล่นลำดับรอบนี้ให้ดูใหม่นะ 😜";
        await wait(1250);
        if (myToken !== token) return;
        playSequence(false);
      }
    }

    function stop() {
      token += 1;
      phase = "idle";
      setBulbsEnabled(false);
      bulbs.forEach((b) => b.classList.remove("is-lit"));
      stage.classList.remove("is-celebrating");
    }

    function prepare() {
      stop();
      round = 0;
      sequence = [];
      playerIdx = 0;
      updateHud();
      statusEl.textContent = "กดปุ่มเริ่มเพื่อดูลำดับไฟบนต้นคริสต์มาสนะ ✨";
      startBtn.textContent = "เริ่มดูลำดับไฟ";
      startBtn.style.visibility = "visible";
    }

    bulbs.forEach((b) => {
      b.addEventListener("pointerdown", (e) => {
        if (b.disabled || phase !== "input") return;
        e.preventDefault();
        handleTap(Number(b.dataset.color));
      });
    });

    startBtn.addEventListener("click", () => {
      audio.sfx("tap");
      playSequence(true);
    });

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 6: Whack-a-Snowman (ปล่องไฟ 6 ช่อง — 10 ตัวใน 20 วินาที)
  // ==========================================================================
  const game6 = (() => {
    const wrap = document.getElementById("g6-wrap");
    const grid = document.getElementById("g6-grid");
    const scoreEl = document.getElementById("g6-score");
    const timerEl = document.getElementById("g6-timer");
    const overlay = document.getElementById("g6-overlay");
    const overlayEmoji = document.getElementById("g6-overlay-emoji");
    const overlayText = document.getElementById("g6-overlay-text");
    const actionBtn = document.getElementById("g6-action-btn");

    const GOAL = 10;
    const DURATION = 20;
    const SLOT_COUNT = 6;

    let running = false;
    let score = 0;
    let timeLeft = DURATION;
    let timerInterval = null;
    let spawnTimer = null;
    let slots = []; // { el, targetBtn, kind, active, hideTimeout }

    function buildChimneys() {
      grid.innerHTML = "";
      slots = [];
      for (let i = 0; i < SLOT_COUNT; i++) {
        const slot = document.createElement("div");
        slot.className = "chimney-slot";
        slot.innerHTML = `
          <div class="chimney-popup-mask">
            <button type="button" class="chimney-target" aria-label="แตะเป้าหมาย"></button>
          </div>
          <div class="chimney-pipe">
            <div class="chimney-rim"></div>
          </div>
        `;
        const targetBtn = slot.querySelector(".chimney-target");
        const entry = { el: slot, targetBtn, kind: "snowman", active: false, hideTimeout: null };
        targetBtn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          handleWhack(entry);
        });
        grid.appendChild(slot);
        slots.push(entry);
      }
    }

    function updateHud() {
      scoreEl.textContent = `${score} / ${GOAL}`;
      timerEl.textContent = `${Math.max(0, timeLeft).toFixed(1)} วิ`;
    }

    function showFloat(slotEl, text, cls) {
      const f = document.createElement("span");
      f.className = `whack-float ${cls}`;
      f.textContent = text;
      slotEl.appendChild(f);
      window.setTimeout(() => f.remove(), 680);
    }

    function hideSlot(entry) {
      entry.active = false;
      entry.targetBtn.classList.remove("is-up", "is-hit");
      if (entry.hideTimeout) {
        window.clearTimeout(entry.hideTimeout);
        entry.hideTimeout = null;
      }
    }

    function spawnOne() {
      if (!running) return;
      const idle = slots.filter((s) => !s.active);
      if (idle.length === 0) return;

      const entry = idle[Math.floor(Math.random() * idle.length)];
      const isDecoy = Math.random() < 0.25;
      entry.kind = isDecoy ? "gift" : "snowman";
      entry.targetBtn.textContent = isDecoy ? "🎁" : "⛄";
      entry.targetBtn.setAttribute("aria-label", isDecoy ? "กล่องของขวัญหลอก" : "ตุ๊กตาหิมะ");
      entry.targetBtn.classList.remove("is-hit");
      entry.targetBtn.classList.add("is-up");
      entry.active = true;

      const stayMs = isDecoy ? 1050 : Math.max(820, 1280 - score * 22);
      entry.hideTimeout = window.setTimeout(() => hideSlot(entry), stayMs);
    }

    function scheduleNextSpawn() {
      if (!running) return;
      spawnOne();
      // บางจังหวะให้โผล่พร้อมกัน 2 ช่องจะได้สนุกคึกคัก
      if (Math.random() < 0.32) {
        window.setTimeout(() => { if (running) spawnOne(); }, 220);
      }
      const nextMs = Math.max(460, 740 - score * 14);
      spawnTimer = window.setTimeout(scheduleNextSpawn, nextMs);
    }

    function handleWhack(entry) {
      if (!running || !entry.active) return;
      entry.active = false;
      if (entry.hideTimeout) {
        window.clearTimeout(entry.hideTimeout);
        entry.hideTimeout = null;
      }
      entry.targetBtn.classList.add("is-hit");

      if (entry.kind === "snowman") {
        score += 1;
        audio.sfx("bonk");
        showFloat(entry.el, "+1 ✨", "good");
      } else {
        score = Math.max(0, score - 1);
        audio.sfx("wrong");
        showFloat(entry.el, "-1 กล่อง!", "bad");
        wrap.classList.remove("shake");
        void wrap.offsetWidth;
        wrap.classList.add("shake");
      }

      updateHud();
      window.setTimeout(() => hideSlot(entry), 160);

      if (score >= GOAL) {
        stop();
        window.setTimeout(() => completeStage(6), 240);
      }
    }

    function stop() {
      running = false;
      if (timerInterval) {
        window.clearInterval(timerInterval);
        timerInterval = null;
      }
      if (spawnTimer) {
        window.clearTimeout(spawnTimer);
        spawnTimer = null;
      }
      slots.forEach(hideSlot);
    }

    function lose() {
      stop();
      audio.sfx("lose");
      overlayEmoji.textContent = "⏰";
      overlayText.textContent = `หมดเวลาแล้ว! เคาะได้ ${score} / ${GOAL} ตัว ลองอีกรอบนะแบม~`;
      actionBtn.textContent = "เล่นใหม่อีกครั้ง";
      overlay.classList.remove("is-hidden");
    }

    function start() {
      stop();
      score = 0;
      timeLeft = DURATION;
      updateHud();
      overlay.classList.add("is-hidden");
      running = true;

      timerInterval = window.setInterval(() => {
        if (!running) return;
        timeLeft -= 0.1;
        if (timeLeft <= 0) {
          timeLeft = 0;
          updateHud();
          lose();
          return;
        }
        updateHud();
      }, 100);

      scheduleNextSpawn();
    }

    function prepare() {
      stop();
      if (slots.length === 0) buildChimneys();
      score = 0;
      timeLeft = DURATION;
      updateHud();
      overlayEmoji.textContent = "⛄";
      overlayText.textContent = "รีบแตะตุ๊กตาหิมะ 10 ตัวใน 20 วิ! อย่าแตะโดนกล่องของขวัญนะ";
      actionBtn.textContent = "เริ่มเล่นด่าน 6";
      overlay.classList.remove("is-hidden");
    }

    actionBtn.addEventListener("click", () => {
      audio.sfx("tap");
      start();
    });

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 7: Spot the Odd One Out (หาตัวป่วนคริสต์มาส 3 รอบ: 3x3, 4x4, 5x5)
  // ==========================================================================
  const game7 = (() => {
    const grid = document.getElementById("g7-grid");
    const roundEl = document.getElementById("g7-round");
    const sizeLabel = document.getElementById("g7-size-label");
    const statusEl = document.getElementById("g7-status");

    // ไอคอน SVG กล่องของขวัญสำหรับรอบที่ 3 (5x5): 24 กล่องริบบิ้นทอง vs 1 กล่องริบบิ้นเขียวสน
    const GIFT_NORMAL_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="25" width="44" height="31" rx="5" fill="#A82D3B"/><rect x="7" y="18" width="50" height="10" rx="3" fill="#C93D4E"/><rect x="28" y="18" width="8" height="38" fill="#F4CF7F"/><rect x="10" y="36" width="44" height="7" fill="#F4CF7F"/><path d="M 32,18 C 22,7 14,12 24,18 Z" fill="#F4CF7F"/><path d="M 32,18 C 42,7 50,12 40,18 Z" fill="#F4CF7F"/></svg>`;
    const GIFT_ODD_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="25" width="44" height="31" rx="5" fill="#A82D3B"/><rect x="7" y="18" width="50" height="10" rx="3" fill="#C93D4E"/><rect x="28" y="18" width="8" height="38" fill="#3BA662"/><rect x="10" y="36" width="44" height="7" fill="#3BA662"/><path d="M 32,18 C 22,7 14,12 24,18 Z" fill="#3BA662"/><path d="M 32,18 C 42,7 50,12 40,18 Z" fill="#3BA662"/><circle cx="32" cy="40" r="4" fill="#FFF7D6"/></svg>`;

    const ROUNDS = [
      {
        size: 3,
        normal: "🎄",
        odd: "🌲",
        isSvg: false,
        prompt: "รอบที่ 1: มองหาต้นสนที่แอบเนียนอยู่ในดงต้นคริสต์มาส! 🌲",
        foundMsg: "เจอแล้ววว! ตาไวมาก ไปตาราง 4 × 4 กันต่อ! ✨",
      },
      {
        size: 4,
        normal: "🧦",
        odd: "🧤",
        isSvg: false,
        prompt: "รอบที่ 2: มีถุงมือแอบซ่อนอยู่ในกองถุงเท้าคริสต์มาส! 🧤",
        foundMsg: "เก่งมากเลย! เหลือรอบสุดท้าย 5 × 5 แล้วนะ 🔥",
      },
      {
        size: 5,
        normal: GIFT_NORMAL_SVG,
        odd: GIFT_ODD_SVG,
        isSvg: true,
        prompt: "รอบที่ 3: กล่องของขวัญใบไหนที่ผูกริบบิ้นสีต่างจากเพื่อน? 🎁",
        foundMsg: "ปิ๊งป่อง! สายตาเฉียบคมสุดยอด ผ่านด่าน 7 แล้ว!! 🎉",
      },
    ];

    let roundIdx = 0;
    let oddPos = 0;
    let locked = false;
    let timerId = null;

    function stop() {
      locked = true;
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    }

    function renderRound() {
      const cfg = ROUNDS[roundIdx];
      const total = cfg.size * cfg.size;
      oddPos = Math.floor(Math.random() * total);
      locked = false;

      roundEl.textContent = `${roundIdx + 1} / ${ROUNDS.length}`;
      sizeLabel.textContent = `ตาราง ${cfg.size} × ${cfg.size}`;
      statusEl.textContent = cfg.prompt;

      grid.className = `odd-grid grid-${cfg.size}`;
      grid.innerHTML = "";

      for (let i = 0; i < total; i++) {
        const isOdd = i === oddPos;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "odd-tile";
        btn.setAttribute("aria-label", `ช่องที่ ${i + 1}`);
        if (cfg.isSvg) {
          btn.innerHTML = isOdd ? cfg.odd : cfg.normal;
        } else {
          btn.textContent = isOdd ? cfg.odd : cfg.normal;
        }

        btn.addEventListener("click", () => handlePick(btn, isOdd, cfg));
        grid.appendChild(btn);
      }
    }

    function handlePick(btn, isOdd, cfg) {
      if (locked) return;

      if (isOdd) {
        locked = true;
        btn.classList.add("is-found");
        audio.sfx("match");
        statusEl.textContent = cfg.foundMsg;

        timerId = window.setTimeout(() => {
          timerId = null;
          if (roundIdx < ROUNDS.length - 1) {
            roundIdx += 1;
            renderRound();
          } else {
            completeStage(7);
          }
        }, 880);
      } else {
        audio.sfx("wrong");
        btn.classList.remove("is-wrong");
        void btn.offsetWidth;
        btn.classList.add("is-wrong");
        statusEl.textContent = "ช่องนี้ยังเหมือนเพื่อนอยู่น้า~ ลองมองหาอีกที! 👀";
      }
    }

    function prepare() {
      stop();
      roundIdx = 0;
      renderRound();
    }

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 8: Golden Lock Timing (กดจังหวะปลดล็อกแม่กุญแจทอง 3 ชั้น)
  // ==========================================================================
  const game8 = (() => {
    const arena = document.getElementById("g8-arena");
    const pins = Array.from(document.querySelectorAll("#g8-pins .lock-pin"));
    const padlock = document.getElementById("g8-padlock");
    const zoneEl = document.getElementById("g8-zone");
    const pointerEl = document.getElementById("g8-pointer");
    const locksEl = document.getElementById("g8-locks");
    const speedLabel = document.getElementById("g8-speed-label");
    const statusEl = document.getElementById("g8-status");
    const unlockBtn = document.getElementById("g8-unlock-btn");

    // 3 ชั้นความยาก: โซนแคบลงและวิ่งเร็วขึ้นทีละนิด แต่ยังกดทันสนุกๆ
    const LOCK_LEVELS = [
      { zoneWidth: 32, speed: 0.92, label: "ชั้นที่ 1: สบายๆ" },
      { zoneWidth: 23, speed: 1.24, label: "ชั้นที่ 2: แคบลงนิด" },
      { zoneWidth: 17, speed: 1.54, label: "ชั้นที่ 3: ลุ้นสุด!" },
    ];

    let unlockedCount = 0;
    let pos = 12; // 0..100%
    let dir = 1;  // +1 ขวา, -1 ซ้าย
    let running = false;
    let paused = false;
    let raf = null;
    let lastTs = 0;
    let pauseTimer = null;

    function getLevel() {
      return LOCK_LEVELS[Math.min(unlockedCount, LOCK_LEVELS.length - 1)];
    }

    function applyLevelUI() {
      const lvl = getLevel();
      const leftPct = (100 - lvl.zoneWidth) / 2;
      zoneEl.style.left = `${leftPct}%`;
      zoneEl.style.width = `${lvl.zoneWidth}%`;

      locksEl.textContent = `${unlockedCount} / 3 ชั้น`;
      speedLabel.textContent = unlockedCount >= 3 ? "ปลดล็อกครบแล้ว!" : lvl.label;

      pins.forEach((pin, idx) => {
        const done = idx < unlockedCount;
        pin.classList.toggle("is-unlocked", done);
        pin.textContent = done ? "🔓" : "🔒";
      });
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;

      if (!paused) {
        const lvl = getLevel();
        pos += dir * lvl.speed * 100 * dt;
        if (pos >= 98) {
          pos = 98;
          dir = -1;
        } else if (pos <= 2) {
          pos = 2;
          dir = 1;
        }
        pointerEl.style.left = `${pos}%`;
      }

      raf = window.requestAnimationFrame(loop);
    }

    function attemptUnlock() {
      if (!running || paused) return;

      const lvl = getLevel();
      const zoneStart = (100 - lvl.zoneWidth) / 2;
      const zoneEnd = zoneStart + lvl.zoneWidth;
      // เผื่อขอบทองเล็กน้อย (1.5%) ให้ความรู้สึกกดติดแม่นยำไม่หัวร้อน
      const isHit = pos >= zoneStart - 1.5 && pos <= zoneEnd + 1.5;

      paused = true;
      if (pauseTimer) window.clearTimeout(pauseTimer);

      if (isHit) {
        unlockedCount += 1;
        audio.sfx("unlock");
        padlock.classList.remove("is-hit");
        void padlock.offsetWidth;
        padlock.classList.add("is-hit");
        applyLevelUI();

        if (unlockedCount >= LOCK_LEVELS.length) {
          running = false;
          if (raf) {
            window.cancelAnimationFrame(raf);
            raf = null;
          }
          unlockBtn.disabled = true;
          padlock.classList.add("is-open");
          statusEl.textContent = "กริ๊ก!! แม่กุญแจสีทองเปิดออกแล้ว!! 🔓✨";
          audio.sfx("win");
          pauseTimer = window.setTimeout(() => completeStage(8), 950);
          return;
        }

        statusEl.textContent = `ปลดล็อกชั้นที่ ${unlockedCount} สำเร็จ! เตรียมกดชั้นที่ ${unlockedCount + 1} นะ ✨`;
        pauseTimer = window.setTimeout(() => {
          paused = false;
          lastTs = 0;
        }, 560);
      } else {
        audio.sfx("wrong");
        arena.classList.remove("shake");
        void arena.offsetWidth;
        arena.classList.add("shake");
        statusEl.textContent = "เฉียดไปนิดเดียว! เล็งโซนสีทองตรงกลางแล้วลองใหม่นะ 😜";
        pauseTimer = window.setTimeout(() => {
          paused = false;
          lastTs = 0;
        }, 420);
      }
    }

    function stop() {
      running = false;
      paused = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      if (pauseTimer) {
        window.clearTimeout(pauseTimer);
        pauseTimer = null;
      }
    }

    function prepare() {
      stop();
      unlockedCount = 0;
      pos = 12;
      dir = 1;
      lastTs = 0;
      unlockBtn.disabled = false;
      padlock.classList.remove("is-open", "is-hit");
      arena.classList.remove("shake");
      pointerEl.style.left = `${pos}%`;
      applyLevelUI();
      statusEl.textContent = 'แตะปุ่ม "ปลดล็อก!" หรือแตะบนหน้าจอให้ตรงโซนสีทอง ✨';
      running = true;
      raf = window.requestAnimationFrame(loop);
    }

    screens[8].addEventListener("pointerdown", (e) => {
      if (!running || paused) return;
      e.preventDefault();
      attemptUnlock();
    });
    window.addEventListener("keydown", (e) => {
      if (!running || paused) return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        attemptUnlock();
      }
    });

    return { prepare, stop };
  })();

  // ==========================================================================
  // ด่านที่ 9: Ticket Swap Puzzle (ต่อชิ้นส่วนตั๋ว 3x3)
  // ==========================================================================
  const game9 = (() => {
    const wrap = document.getElementById("g9-wrap");
    const grid = document.getElementById("g9-grid");
    const correctEl = document.getElementById("g9-correct");
    const swapsEl = document.getElementById("g9-swaps");
    const shuffleBtn = document.getElementById("g9-shuffle-btn");

    let tileImages = []; // dataURLs สำหรับชิ้นส่วนที่ 0..8
    let board = [];      // board[pos] = tileId
    let selectedPos = null;
    let swapCount = 0;
    let solved = false;

    // วาดตั๋วปริศนาจำลองขนาดจัตุรัส 450x450 แล้วตัดเป็น 9 ช่อง
    function generateTicketSlices() {
      const S = 450;
      const c = document.createElement("canvas");
      c.width = S;
      c.height = S;
      const ctx = c.getContext("2d");

      // พื้นหลังครีมอบอุ่น
      const bg = ctx.createLinearGradient(0, 0, 0, S);
      bg.addColorStop(0, "#FFFDF7");
      bg.addColorStop(1, "#F3DFC1");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, S, S);

      // แถบหัวตั๋วสีเบอร์กันดี
      const hg = ctx.createLinearGradient(0, 0, S, 118);
      hg.addColorStop(0, "#8C2835");
      hg.addColorStop(1, "#5E1922");
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, S, 118);

      ctx.fillStyle = "#D4A359";
      ctx.fillRect(0, 116, S, 6);

      ctx.fillStyle = "#F8DE9F";
      ctx.textAlign = "center";
      ctx.font = "700 24px Mali, Prompt, sans-serif";
      ctx.fillText("CHRISTMAS VOUCHER", S / 2, 54);
      ctx.fillStyle = "rgba(255,245,220,0.88)";
      ctx.font = "600 18px Prompt, sans-serif";
      ctx.fillText("★ FOR BAM • 28 DEC 2026 ★", S / 2, 92);

      // กรอบกลางสีทองพร้อมรูปกล่องของขวัญปริศนา
      ctx.fillStyle = "rgba(40, 86, 58, 0.12)";
      ctx.strokeStyle = "#C9923D";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(42, 146, S - 84, 178, 22);
      ctx.fill();
      ctx.stroke();

      // กล่องของขวัญตรงกลางตั๋ว (สังเกตมุมบน-ล่าง-ซ้าย-ขวาง่ายมากเวลาต่อ!)
      ctx.fillStyle = "#A42E3C";
      ctx.beginPath();
      ctx.roundRect(S / 2 - 48, 208, 96, 84, 10);
      ctx.fill();
      ctx.fillStyle = "#C94152";
      ctx.beginPath();
      ctx.roundRect(S / 2 - 56, 192, 112, 24, 6);
      ctx.fill();
      ctx.fillStyle = "#F4CF7F";
      ctx.fillRect(S / 2 - 11, 192, 22, 100);
      ctx.fillRect(S / 2 - 48, 244, 96, 16);

      // โบว์สีทอง
      ctx.strokeStyle = "#F4CF7F";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(S / 2 - 22, 182, 20, 13, -0.35, 0, Math.PI * 2);
      ctx.ellipse(S / 2 + 22, 182, 20, 13, 0.35, 0, Math.PI * 2);
      ctx.stroke();

      // ริบบิ้นข้อความซ้าย/ขวาให้ต่อทิศง่ายขึ้น
      ctx.fillStyle = "#28563A";
      ctx.font = "700 22px Mali, Prompt, sans-serif";
      ctx.fillText("TO:", 92, 244);
      ctx.fillText("BAM", 360, 244);

      ctx.fillStyle = "#8C2835";
      ctx.font = "700 22px Mali, Prompt, sans-serif";
      ctx.fillText("SPECIAL", 92, 276);
      ctx.fillText("GIFT!", 360, 276);

      // รอยปรุล่าง + บาร์โค้ด
      ctx.strokeStyle = "rgba(176, 132, 68, 0.7)";
      ctx.setLineDash([12, 9]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(20, 348);
      ctx.lineTo(S - 20, 348);
      ctx.stroke();
      ctx.setLineDash([]);

      // บาร์โค้ดด้านล่าง
      const bars = [8, 4, 12, 5, 8, 14, 4, 10, 6, 12, 5, 8, 14, 4, 10, 6, 12, 4, 8, 10];
      let bx = 78;
      ctx.fillStyle = "#3E281A";
      bars.forEach((bw, idx) => {
        ctx.fillRect(bx, 366, idx % 2 === 0 ? bw : Math.max(3, bw * 0.65), 44);
        bx += bw + 6;
      });

      ctx.fillStyle = "#6E4D33";
      ctx.font = "700 16px monospace";
      ctx.fillText("MYSTERY PASS • 28-12-2026", S / 2, 434);

      // กรอบนอกสีทอง
      ctx.strokeStyle = "#CFA050";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, S - 8, S - 8);

      // ตัดเป็น 9 ชิ้น
      const slices = [];
      const ts = S / 3;
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 3; col++) {
          const tc = document.createElement("canvas");
          tc.width = ts;
          tc.height = ts;
          tc.getContext("2d").drawImage(c, col * ts, r * ts, ts, ts, 0, 0, ts, ts);
          slices.push(tc.toDataURL("image/png"));
        }
      }
      return slices;
    }

    function countCorrect() {
      return board.reduce((acc, tileId, pos) => acc + (tileId === pos ? 1 : 0), 0);
    }

    function shuffleBoard() {
      const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      let tries = 0;
      do {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        tries += 1;
      } while (arr.filter((v, idx) => v === idx).length > 3 && tries < 40);
      // รับประกันว่าไม่เรียงถูกตั้งแต่แรก
      if (arr.every((v, idx) => v === idx)) {
        [arr[0], arr[1]] = [arr[1], arr[0]];
      }
      return arr;
    }

    function updateHud() {
      correctEl.textContent = `${countCorrect()} / 9`;
      swapsEl.textContent = `${swapCount} ครั้ง`;
    }

    function render() {
      grid.innerHTML = "";
      board.forEach((tileId, pos) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "puzzle-tile";
        if (selectedPos === pos) btn.classList.add("is-selected");
        btn.setAttribute("aria-label", `ช่องที่ ${pos + 1}`);
        const img = document.createElement("img");
        img.src = tileImages[tileId];
        img.alt = "";
        btn.appendChild(img);
        btn.addEventListener("click", () => handleTileClick(pos));
        grid.appendChild(btn);
      });
    }

    function handleTileClick(pos) {
      if (solved) return;
      if (selectedPos === null) {
        selectedPos = pos;
        audio.sfx("flip");
        render();
        return;
      }
      if (selectedPos === pos) {
        selectedPos = null;
        audio.sfx("tap");
        render();
        return;
      }

      // สลับ 2 ช่อง
      [board[selectedPos], board[pos]] = [board[pos], board[selectedPos]];
      selectedPos = null;
      swapCount += 1;
      audio.sfx("shuffle");
      updateHud();
      render();

      if (countCorrect() === 9) {
        solved = true;
        grid.classList.add("is-solved");
        wrap.classList.add("is-solved");
        audio.sfx("match");
        window.setTimeout(() => completeStage(9), 950);
      }
    }

    function prepare() {
      if (tileImages.length === 0) tileImages = generateTicketSlices();
      board = shuffleBoard();
      selectedPos = null;
      swapCount = 0;
      solved = false;
      grid.classList.remove("is-solved");
      wrap.classList.remove("is-solved");
      updateHud();
      render();
    }

    shuffleBtn.addEventListener("click", () => {
      audio.sfx("tap");
      prepare();
    });

    return { prepare };
  })();

  // ==========================================================================
  // ด่านที่ 10: Tap to Unwrap (รัวแตะแกะกล่องใหญ่ 28 ครั้ง -> พลุ -> ตั๋วทันที!)
  // ==========================================================================
  const game10 = (() => {
    const arena = document.getElementById("g10-arena");
    const particlesLayer = document.getElementById("g10-particles");
    const giftBtn = document.getElementById("g10-gift-btn");
    const box = document.getElementById("g10-box");
    const layerOuter = document.getElementById("g10-layer-outer");
    const layerBand = document.getElementById("g10-layer-band");
    const layerBow = document.getElementById("g10-layer-bow");
    const fillEl = document.getElementById("g10-fill");
    const pctEl = document.getElementById("g10-pct");
    const layerLabel = document.getElementById("g10-layer-label");
    const tapsEl = document.getElementById("g10-taps");

    const TARGET_TAPS = 28;
    let taps = 0;
    let unwrapped = false;
    let popped = { l1: false, l2: false, l3: false };

    function spawnSparks(count = 7) {
      const syms = ["✨", "⭐", "💫", "💖", "❄️"];
      for (let i = 0; i < count; i++) {
        const s = document.createElement("span");
        s.className = "unwrap-spark";
        s.textContent = syms[Math.floor(Math.random() * syms.length)];
        const angle = Math.random() * Math.PI * 2;
        const dist = 54 + Math.random() * 82;
        s.style.left = "50%";
        s.style.top = "50%";
        s.style.setProperty("--dx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
        s.style.setProperty("--dy", `${(Math.sin(angle) * dist - 22).toFixed(1)}px`);
        s.style.setProperty("--rot", `${((Math.random() - 0.5) * 90).toFixed(0)}deg`);
        s.style.setProperty("--sz", `${(14 + Math.random() * 11).toFixed(0)}px`);
        particlesLayer.appendChild(s);
        window.setTimeout(() => s.remove(), 740);
      }
    }

    function updateUI(pct) {
      fillEl.style.width = `${pct}%`;
      pctEl.textContent = `${pct}%`;
      tapsEl.textContent = `แตะแล้ว ${taps} / ${TARGET_TAPS} ครั้ง — แตะรัวๆ ได้เลย! ✨`;

      if (pct >= 90) {
        layerLabel.textContent = "อีกนิดเดียววว กล่องกำลังจะเปิดแล้ว!! 🔥";
      } else if (pct >= 60) {
        layerLabel.textContent = "ริบบิ้นหลุดแล้ว! แตะแรงๆ ต่อเลย! 💫";
      } else if (pct >= 30) {
        layerLabel.textContent = "ป้ายดาวหลุดออกแล้ว! เก่งมาก! ✨";
      } else {
        layerLabel.textContent = "โบว์ยังแน่นอยู่เลย แตะรัวๆ!";
      }
    }

    function handleUnwrapTap(e) {
      if (unwrapped) return;
      if (e && e.cancelable) e.preventDefault();

      taps = Math.min(TARGET_TAPS, taps + 1);
      const ratio = taps / TARGET_TAPS;
      const pct = Math.round(ratio * 100);

      audio.playUnwrapTap(ratio);
      spawnSparks(pct >= 60 ? 9 : 6);

      // แรงสั่นเพิ่มขึ้นเรื่อยๆ ตามจำนวนครั้ง
      box.classList.remove("shake-hit", "shake-hit-2", "shake-hit-3");
      void box.offsetWidth;
      if (pct >= 75) box.classList.add("shake-hit-3");
      else if (pct >= 40) box.classList.add("shake-hit-2");
      else box.classList.add("shake-hit");

      // โบว์ค่อยๆ หลุดทีละชั้นที่ 30%, 60%, 90%
      if (pct >= 30 && !popped.l1) {
        popped.l1 = true;
        layerOuter.classList.add("is-popped");
        audio.sfx("popLayer");
        spawnSparks(12);
      }
      if (pct >= 60 && !popped.l2) {
        popped.l2 = true;
        layerBand.classList.add("is-popped");
        box.classList.add("glow-lid");
        audio.sfx("popLayer");
        spawnSparks(14);
      }
      if (pct >= 90 && !popped.l3) {
        popped.l3 = true;
        layerBow.classList.add("is-popped");
        arena.classList.add("is-glowing");
        audio.sfx("popLayer");
        spawnSparks(16);
      }

      updateUI(pct);

      if (taps >= TARGET_TAPS) {
        unwrapped = true;
        box.classList.add("is-exploded");
        confetti.megaExplosion();
        audio.sfx("fanfare");
        layerLabel.textContent = "เปิดแล้ววว!! 🎉";
        window.setTimeout(() => completeStage(10), 720);
      }
    }

    function prepare() {
      taps = 0;
      unwrapped = false;
      popped = { l1: false, l2: false, l3: false };
      layerOuter.classList.remove("is-popped");
      layerBand.classList.remove("is-popped");
      layerBow.classList.remove("is-popped");
      box.classList.remove("is-exploded", "glow-lid", "shake-hit", "shake-hit-2", "shake-hit-3");
      arena.classList.remove("is-glowing");
      particlesLayer.innerHTML = "";
      updateUI(0);
    }

    giftBtn.addEventListener("pointerdown", handleUnwrapTap);

    return { prepare };
  })();

  // ==========================================================================
  // หน้าสรุปรางวัล: Mystery Gift Voucher + บันทึกเป็นรูปภาพ PNG
  // ==========================================================================
  function populateVoucher() {
    document.getElementById("t-recipient").textContent = VOUCHER_CONFIG.recipient;
    document.getElementById("t-prize").textContent = VOUCHER_CONFIG.prize;
    document.getElementById("t-date").textContent = VOUCHER_CONFIG.redeemDate;
    document.getElementById("t-wish").textContent = VOUCHER_CONFIG.wishMessage;
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const tokens = text.split(/(\s+)/);
    const lines = [];
    let current = "";
    for (const tok of tokens) {
      const test = current + tok;
      if (ctx.measureText(test).width > maxWidth && current.trim().length > 0) {
        lines.push(current.trim());
        current = tok.trimStart();
      } else {
        current = test;
      }
    }
    if (current.trim()) lines.push(current.trim());
    lines.forEach((line, idx) => ctx.fillText(line, x, y + idx * lineHeight));
  }

  function downloadVoucherAsPng() {
    audio.sfx("tap");
    const c = document.createElement("canvas");
    const cw = 760;
    const ch = 1040;
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, "#FDF7EE");
    bg.addColorStop(1, "#EEDCC5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    const tx = 48;
    const ty = 56;
    const tw = cw - 96;
    const th = ch - 112;

    ctx.save();
    ctx.shadowColor = "rgba(84, 52, 28, 0.18)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#FFFBF4";
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 32);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, 178, [32, 32, 0, 0]);
    ctx.clip();
    const hg = ctx.createLinearGradient(tx, ty, tx + tw, ty + 178);
    hg.addColorStop(0, "#8C2835");
    hg.addColorStop(1, "#661A24");
    ctx.fillStyle = hg;
    ctx.fillRect(tx, ty, tw, 178);
    ctx.restore();

    ctx.strokeStyle = "#CFA050";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 32);
    ctx.stroke();

    ctx.fillStyle = "#D4A359";
    ctx.fillRect(tx, ty + 176, tw, 4);

    ctx.fillStyle = "#F8DE9F";
    ctx.font = "700 32px Mali, Prompt, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(VOUCHER_CONFIG.headerTitle, cw / 2, ty + 82);

    ctx.fillStyle = "rgba(255, 245, 222, 0.9)";
    ctx.font = "500 20px Prompt, sans-serif";
    ctx.fillText("SPECIAL PASS  •  NO. BAM-2812  •  MERRY CHRISTMAS 2026", cw / 2, ty + 130);

    ctx.textAlign = "left";
    ctx.fillStyle = "#8F6B47";
    ctx.font = "600 18px Prompt, sans-serif";
    ctx.fillText("สำหรับ (TO)", tx + 46, ty + 240);
    ctx.fillStyle = "#822834";
    ctx.font = "700 38px Mali, Prompt, sans-serif";
    ctx.fillText(VOUCHER_CONFIG.recipient, tx + 46, ty + 286);

    ctx.textAlign = "right";
    ctx.fillStyle = "#8F6B47";
    ctx.font = "600 18px Prompt, sans-serif";
    ctx.fillText("สถานะ (STATUS)", tx + tw - 46, ty + 240);
    ctx.fillStyle = "#28563A";
    ctx.font = "700 26px Mali, Prompt, sans-serif";
    ctx.fillText("✓ ผ่านครบ 10/10 ด่าน", tx + tw - 46, ty + 284);

    ctx.fillStyle = "rgba(244, 211, 142, 0.28)";
    ctx.strokeStyle = "#C79340";
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(tx + 44, ty + 324, tw - 88, 118, 18);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = "left";
    ctx.fillStyle = "#8F6B47";
    ctx.font = "600 18px Prompt, sans-serif";
    ctx.fillText("ของรางวัล (PRIZE)", tx + 70, ty + 364);
    ctx.fillStyle = "#6B3D12";
    ctx.font = "700 32px Mali, Prompt, sans-serif";
    ctx.fillText(VOUCHER_CONFIG.prize, tx + 70, ty + 412);

    ctx.fillStyle = "#8F6B47";
    ctx.font = "600 18px Prompt, sans-serif";
    ctx.fillText("วันแลกรับ (REDEEM DATE)", tx + 46, ty + 494);
    ctx.fillStyle = "#28563A";
    ctx.font = "700 32px Mali, Prompt, sans-serif";
    ctx.fillText(VOUCHER_CONFIG.redeemDate, tx + 46, ty + 538);

    const perfY = ty + 592;
    ctx.strokeStyle = "rgba(176, 132, 68, 0.65)";
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx + 28, perfY);
    ctx.lineTo(tx + tw - 28, perfY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#F4E5D0";
    ctx.beginPath();
    ctx.arc(tx, perfY, 22, 0, Math.PI * 2);
    ctx.arc(tx + tw, perfY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#CFA050";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(tx, perfY, 22, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tx + tw, perfY, 22, Math.PI / 2, -Math.PI / 2);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#5C4230";
    ctx.font = "500 23px Prompt, sans-serif";
    wrapCanvasText(ctx, VOUCHER_CONFIG.wishMessage, cw / 2, perfY + 68, tw - 110, 36);

    const bcY = ty + th - 166;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "rgba(207, 156, 76, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx + 86, bcY, tw - 172, 118, 14);
    ctx.fill();
    ctx.stroke();

    const widths = [6, 3, 10, 4, 6, 11, 3, 8, 4, 4, 10, 6, 3, 12, 4, 8, 5, 4, 10, 4, 6, 11, 4, 8, 4, 9, 6, 4, 8, 4, 11, 3, 6, 10];
    let bx = cw / 2 - 210;
    ctx.fillStyle = "#3E281A";
    widths.forEach((bw, idx) => {
      ctx.fillRect(bx, bcY + 18, idx % 2 === 0 ? bw * 1.45 : Math.max(2, bw * 0.9), 58);
      bx += bw * 1.85;
    });

    ctx.fillStyle = "#6B4C34";
    ctx.font = "600 18px monospace";
    ctx.fillText("BAM • 28-12-2026 • MYSTERY GIFT", cw / 2, bcY + 99);

    const link = document.createElement("a");
    link.download = VOUCHER_CONFIG.downloadFilename || "christmas-voucher-bam.png";
    link.href = c.toDataURL("image/png");
    link.click();
  }

  // ==========================================================================
  // ตั๋วขูดสีทองบนหน้า Voucher -> เปิดปุ่ม "รู้นะว่าอยากรู้แล้ว" -> หน้าเลี้ยงกวาง 3D
  // ==========================================================================
  const scratchCard = (() => {
    const box = document.getElementById("scratch-box");
    const canvas = document.getElementById("scratch-canvas");
    const secretBtn = document.getElementById("secret-pet-btn");
    const hintEl = document.getElementById("scratch-hint");
    const ctx = canvas ? canvas.getContext("2d", { willReadFrequently: true }) : null;

    let initialized = false;
    let revealed = false;
    let scratching = false;
    let lastPt = null;
    let strokeCount = 0;

    function paintFoil() {
      if (!canvas || !ctx || !box) return;
      const rect = box.getBoundingClientRect();
      const w = Math.max(220, Math.round(rect.width || 300));
      const h = Math.max(60, Math.round(rect.height || 68));
      canvas.width = w;
      canvas.height = h;

      ctx.globalCompositeOperation = "source-over";
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#E5BD67");
      grad.addColorStop(0.28, "#F8E19E");
      grad.addColorStop(0.55, "#CF9C44");
      grad.addColorStop(0.82, "#F5D98E");
      grad.addColorStop(1, "#B8812C");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // ลายฟอยล์ทองเฉียงวิบวับ
      ctx.strokeStyle = "rgba(255, 250, 232, 0.28)";
      ctx.lineWidth = 6;
      for (let x = -h; x < w + h; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }

      // ข้อความเชิญชวนขูด
      ctx.fillStyle = "#5F3A0D";
      ctx.font = "700 14px Mali, Prompt, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✨ ถูขูดตรงนี้สิ มีความลับซ่อนอยู่! ✨", w / 2, h / 2);
      initialized = true;
    }

    function getCanvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
      };
    }

    function eraseTo(pt) {
      if (!ctx || revealed) return;
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 34;

      ctx.beginPath();
      if (lastPt) {
        ctx.moveTo(lastPt.x, lastPt.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      } else {
        ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPt = pt;
    }

    function checkRevealProgress() {
      if (!ctx || !canvas || revealed) return;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let sampled = 0;
      for (let i = 3; i < data.length; i += 16) {
        sampled += 1;
        if (data[i] < 90) cleared += 1;
      }
      if (sampled > 0 && cleared / sampled >= 0.4) {
        revealNow();
      }
    }

    function revealNow() {
      if (revealed) return;
      revealed = true;
      scratching = false;
      canvas.classList.add("is-cleared");
      secretBtn.disabled = false;
      secretBtn.classList.add("is-ready");
      if (hintEl) hintEl.textContent = "เจอปุ่มลับแล้ว! แตะเข้าไปดูเลย ✨";
      audio.sfx("match");
      confetti.miniBurst();
    }

    function initIfNeeded() {
      if (revealed) return;
      if (!initialized || (canvas && canvas.width < 100)) {
        paintFoil();
      }
    }

    function reset() {
      initialized = false;
      revealed = false;
      scratching = false;
      lastPt = null;
      strokeCount = 0;
      if (canvas) canvas.classList.remove("is-cleared");
      if (secretBtn) {
        secretBtn.disabled = true;
        secretBtn.classList.remove("is-ready");
      }
      if (hintEl) hintEl.textContent = "👆 ลองใช้นิ้วถูขูดแถบสีทองด้านบนสิ!";
    }

    if (canvas) {
      canvas.addEventListener("pointerdown", (e) => {
        if (revealed) return;
        e.preventDefault();
        scratching = true;
        lastPt = null;
        canvas.setPointerCapture?.(e.pointerId);
        eraseTo(getCanvasPt(e));
        audio.sfx("flip");
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!scratching || revealed) return;
        e.preventDefault();
        eraseTo(getCanvasPt(e));
        strokeCount += 1;
        if (strokeCount % 6 === 0) checkRevealProgress();
      });
      const endScratch = () => {
        if (!scratching) return;
        scratching = false;
        lastPt = null;
        checkRevealProgress();
      };
      canvas.addEventListener("pointerup", endScratch);
      canvas.addEventListener("pointercancel", endScratch);
    }

    if (secretBtn) {
      secretBtn.addEventListener("click", () => {
        if (!revealed) return;
        audio.sfx("tap");
        openPetSanctuary();
      });
    }

    return { initIfNeeded, reset };
  })();

  function openPetSanctuary() {
    window.StageIntroCutscene3D?.disposeRenderer?.();
    window.ChristmasCutscene3D?.stop?.();
    showScreen("pet");
    window.requestAnimationFrame(() => {
      window.DeerPet3D?.start({
        isSoundEnabled: audio.isEnabled,
        onEvolve: () => confetti.fireworks(),
      });
    });
  }

  document.getElementById("pet-back-btn").addEventListener("click", () => {
    audio.sfx("tap");
    window.DeerPet3D?.stop?.();
    showScreen("voucher");
  });

  document.getElementById("save-ticket-btn").addEventListener("click", downloadVoucherAsPng);
  document.getElementById("replay-cutscene-btn").addEventListener("click", () => {
    audio.sfx("tap");
    launchDreamCutscene();
  });
  document.getElementById("fireworks-btn").addEventListener("click", () => {
    audio.sfx("fanfare");
    confetti.fireworks();
  });
  document.getElementById("replay-all-btn").addEventListener("click", () => {
    audio.sfx("tap");
    stopAllActiveGames();
    seenIntros.clear();
    scratchCard.reset();
    updateProgress(0, false);
    showScreen("cover");
  });

  // Initialize
  initSnowfall();
  populateVoucher();
})();
