(function () {
  'use strict';

  /* =========================================================================
   * SoloGames: 3つの本格インタラクティブ知育アトラクション（4歳／7歳対応）
   * - P0 #1: 4歳なぞり迷路 全マップ可解化 ＋ カギ取得状態保持＆チェックポイント再訪許可
   * - P0 #2: 7歳プログラミング 回数修飾ループ(×2〜×4)圧縮 ＋ 上限12 ＋ 残りブロック表示
   * - P1 #3: sessionId による全タイマー・非同期コールバックの厳密な世代分離
   * - P1 #4: ほめ言葉再生完了（Promise）を待ってから次ウェーブへ進む順序制御
   * - P2 #9/#10/#11/#14/#15: レベル別難易度帯・PointerCapture・clientWidth/ResizeObserver・
   *   トレイ0.58倍縮小・下パネル実測高さ計算（iPhone SE 375x667完全対応）
   * ========================================================================= */
  const TOTAL_WAVES = 5;
  const MAX_PROG_SLOTS = 12;

  const SoloGames = {
    active: false,
    sessionId: 0,
    gameType: 'math',
    age: '4',
    wave: 0,
    starsEarned: 0,
    questionStartMs: 0,
    currentPromptSpeech: '',
    canvas: null,
    ctx: null,
    overlay: null,
    resizeObs: null,
    w: 360,
    h: 480,
    dpr: 1,
    rafId: null,
    lastTime: 0,
    particles: null,
    roboAnim: { pose: 'idle', timer: 0 },
    beamShot: null,
    clearFlash: 0,
    comboCount: 0,
    modeState: null,
    onFinishCallback: null,

    initElements() {
      this.canvas = document.getElementById('playCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.overlay = document.getElementById('playOverlayUI');
      this.particles = new window.RoboRenderer.ParticleSystem();
      this.bindPointerEvents();

      const onResize = () => {
        if (this.active) this.resizeCanvas();
      };
      window.addEventListener('resize', onResize);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', onResize);
      }
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObs = new ResizeObserver(onResize);
        this.resizeObs.observe(this.canvas.parentElement);
      }
    },

    /* P2 #11: CSS transform(scale)の影響を受けない clientWidth/clientHeight で取得し盤面再配置 */
    resizeCanvas(forceRelayout) {
      if (!this.canvas) return;
      const wrap = this.canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = wrap.clientWidth || wrap.getBoundingClientRect().width || 300;
      const ch = wrap.clientHeight || wrap.getBoundingClientRect().height || 180;
      const newW = Math.max(120, cw);
      const newH = Math.max(100, ch);
      const prevW = this.w;
      const prevH = this.h;
      this.dpr = dpr;
      this.w = newW;
      this.h = newH;
      const targetW = Math.round(this.w * dpr);
      const targetH = Math.round(this.h * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.modeState && (forceRelayout || Math.abs(newW - prevW) > 0.5 || Math.abs(newH - prevH) > 0.5)) {
        this.relayoutOnResize(prevW, prevH);
      }
    },

    relayoutOnResize(prevW, prevH) {
      const st = this.modeState;
      if (!st) return;
      const rx = prevW > 0 ? this.w / prevW : 1;
      const ry = prevH > 0 ? this.h / prevH : 1;

      if (st.kind === 'math_meteor') {
        const count = st.meteors.length;
        const isTab = this.w >= 640;
        const spanW = isTab ? Math.min(this.w - 60, 720) : (this.w - 40);
        const laneW = spanW / count;
        const startX = (this.w - spanW) * 0.5;
        st.meteors.forEach((m, idx) => {
          m.x = startX + laneW * (idx + 0.5);
          m.baseY = (st.q.type === 'visual_add' || st.q.type === 'calc_shoot')
            ? this.h * 0.44 + (idx % 2) * 26
            : this.h * 0.30 + (idx % 2) * 38;
          m.y = m.baseY;
          m.r = isTab
            ? (count <= 3 ? Math.min(68, laneW * 0.40) : Math.min(54, laneW * 0.40))
            : (count <= 3 ? Math.min(52, laneW * 0.42) : Math.min(39, laneW * 0.43));
        });
      } else if (st.kind === 'math_seq') {
        st.nodes.forEach((nd) => {
          nd.r = this.w >= 640 ? 42 : 31;
          nd.x = Math.max(nd.r + 12, Math.min(this.w - nd.r - 12, nd.x * rx));
          nd.y = Math.max(nd.r + 24, Math.min(this.h * 0.68 - nd.r, nd.y * ry));
        });
      } else if (st.kind === 'math_chain') {
        st.orbs.forEach((o) => {
          o.r = this.w >= 640 ? 40 : 29;
          o.x = Math.max(o.r + 12, Math.min(this.w - o.r - 12, o.x * rx));
          o.y = Math.max(o.r + 54, Math.min(this.h * 0.70 - o.r, o.y * ry));
        });
      } else if (st.kind === 'shape_4') {
        const cx = this.w * 0.5;
        const cy = this.h * 0.33;
        const trayY = this.h * 0.80;
        const s4 = (this.w >= 640 && this.h >= 500) ? Math.min(1.38, (this.w - 80) / 360, (this.h - 160) / 420) : 1;
        st.shapeScale = s4;
        const spanW = Math.min(this.w - 36, 680);
        const startX = (this.w - spanW) * 0.5;
        const spacing = spanW / st.pieces.length;
        st.slots.forEach((sl, i) => {
          sl.targetX = cx + st.bp.parts[i].ox * s4;
          sl.targetY = cy + st.bp.parts[i].oy * s4;
          sl.w = st.bp.parts[i].w * s4;
          sl.h = st.bp.parts[i].h * s4;
        });
        st.pieces.forEach((p, i) => {
          p.w = st.bp.parts[i].w * s4;
          p.h = st.bp.parts[i].h * s4;
          p.homeX = startX + spacing * (i + 0.5);
          p.homeY = trayY + (i % 2 === 0 ? -8 : 10);
          if (p.placed) {
            const sl = st.slots.find((s) => s.id === p.slotId);
            if (sl) { p.x = sl.targetX; p.y = sl.targetY; }
          } else if (!p.dragging) {
            p.x = p.homeX; p.y = p.homeY;
          }
        });
      } else if (st.kind === 'shape_gear' && !st.locked) {
        const rebuilt = buildGearPuzzle(this.w, this.h, st.stageIdx);
        st.gearScale = rebuilt.gearScale;
        st.trayH = rebuilt.trayH;
        st.motorGear.x = rebuilt.motorGear.x;
        st.motorGear.y = rebuilt.motorGear.y;
        st.motorGear.r = rebuilt.motorGear.r;
        st.goalGear.x = rebuilt.goalGear.x;
        st.goalGear.y = rebuilt.goalGear.y;
        st.goalGear.r = rebuilt.goalGear.r;
        st.pins = rebuilt.pins;
        st.walls = rebuilt.walls;
        const mov = st.gears.filter((g) => !g.fixed);
        mov.forEach((g, idx) => {
          g.r = rebuilt.movable[idx].r;
          g.homeX = rebuilt.movable[idx].homeX;
          g.homeY = rebuilt.movable[idx].homeY;
          if (g.pinId) {
            const pin = st.pins.find((p) => p.id === g.pinId);
            if (pin) { g.x = pin.x; g.y = pin.y; }
          } else if (!g.dragging) {
            g.x = g.homeX; g.y = g.homeY;
          }
        });
        recomputeGearNetwork(st);
      } else if (st.kind === 'word_choice' || st.kind === 'word_spell') {
        layoutWordItems(st.orbs || st.tiles, this.w, this.h);
      } else if (st.kind === 'clock_choice' || st.kind === 'clock_set') {
        if (st.kind === 'clock_set') {
          this.syncClockSetLayout();
        } else {
          const cm = getClockMetrics(this.w, this.h, false);
          st.clockX = cm.cx;
          st.clockY = cm.cy;
          st.clockR = cm.r;
          if (st.orbs) layoutClockOrbs(st.orbs, this.w, this.h, cm);
        }
      } else if (st.kind === 'money_choice' || st.kind === 'money_change' || st.kind === 'money_pay') {
        if (st.kind === 'money_pay') {
          this.syncMoneyPayLayout();
        } else {
          const mm = getMoneyMetrics(this.w, this.h, false);
          st.cardBox = mm.cardBox;
          st.roboSpot = mm.roboSpot;
          st.isShortLand = mm.isShortLand;
          if (st.orbs) layoutMoneyOrbs(st.orbs, this.w, this.h, mm);
        }
      }
    },

    start(gameType, age, onFinish) {
      if (!this.canvas) this.initElements();
      this.sessionId++;
      const mySession = this.sessionId;
      this.active = true;
      this.gameType = gameType;
      this.age = age === '7' ? '7' : '4';
      this.wave = 0;
      this.starsEarned = 0;
      this.comboCount = 0;
      this.usedWordKeys = new Set();
      this.usedClockKeys = new Set();
      this.usedMoneyKeys = new Set();
      const comboBadge = document.getElementById('comboBadge');
      if (comboBadge) comboBadge.classList.add('hidden');
      this.onFinishCallback = onFinish;
      this.overlay.innerHTML = '';
      this.particles = new window.RoboRenderer.ParticleSystem();

      this.resizeCanvas();
      const bgmKey = (gameType === 'math' || gameType === 'word' || gameType === 'money') ? 'meteor' : (gameType === 'shape' || gameType === 'clock') ? 'mecha' : 'logic';
      window.RoboAudio.playBgm(bgmKey);

      this.nextWave();
      this.lastTime = performance.now();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        if (!this.active || this.sessionId !== mySession) return;
        if (!document.hidden) {
          const wrap = this.canvas ? this.canvas.parentElement : null;
          if (wrap) {
            const dprNow = Math.min(window.devicePixelRatio || 1, 2);
            const cwNow = wrap.clientWidth;
            const chNow = wrap.clientHeight;
            if (
              cwNow > 0 &&
              chNow > 0 &&
              (Math.abs(cwNow - this.w) > 0.5 || Math.abs(chNow - this.h) > 0.5 || dprNow !== this.dpr)
            ) {
              this.resizeCanvas(true);
            }
          }
          if (this.modeState && this.modeState.kind === 'money_pay') {
            const panel = document.getElementById('moneyCtrlPanel');
            const ph = panel ? panel.offsetHeight : 0;
            let pt = this.h;
            if (panel && this.canvas) {
              pt = Math.max(0, panel.getBoundingClientRect().top - this.canvas.getBoundingClientRect().top);
            }
            if (
              Math.abs(ph - (this.modeState.panelH || 0)) > 0.5 ||
              Math.abs(pt - (this.modeState.panelTop || 0)) > 0.5
            ) {
              this.syncMoneyPayLayout();
            }
          }
          const dt = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
          this.lastTime = now;
          this.update(dt, now * 0.001);
          this.draw(now * 0.001);
        } else {
          this.lastTime = now;
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    },

    stop() {
      this.sessionId++;
      this.active = false;
      if (this.modeState && this.modeState.resetTimer) {
        clearTimeout(this.modeState.resetTimer);
        this.modeState.resetTimer = null;
      }
      this.modeState = null;
      const comboBadge = document.getElementById('comboBadge');
      if (comboBadge) comboBadge.classList.add('hidden');
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.overlay) this.overlay.innerHTML = '';
      window.RoboVoice.stop();
    },

    updateHud() {
      const sk = window.AdaptiveAI.getSkill(this.age, this.gameType);
      const chip = document.getElementById('playModeChip');
      if (chip) {
        chip.textContent = `${this.age === '4' ? '🐣 4さい' : '🚀 7さい'} Lv.${sk.level}`;
      }
      const starsEl = document.getElementById('playStarsEarned');
      if (starsEl) starsEl.textContent = String(this.starsEarned);

      const dotsWrap = document.getElementById('playProgressDots');
      if (dotsWrap) {
        dotsWrap.innerHTML = '';
        for (let i = 0; i < TOTAL_WAVES; i++) {
          const d = document.createElement('span');
          d.className = 'p-dot' + (i < this.wave ? ' done' : i === this.wave ? ' current' : '');
          dotsWrap.appendChild(d);
        }
      }
    },

    setPrompt(text, speechText) {
      const qEl = document.getElementById('questionText');
      if (qEl) qEl.textContent = text;
      this.resizeCanvas();
      this.currentPromptSpeech = speechText || text;
      window.RoboVoice.speak(this.currentPromptSpeech, { priority: 'prompt', interrupt: false });
    },

    speakCurrentPrompt() {
      if (this.currentPromptSpeech) {
        window.RoboVoice.speak(this.currentPromptSpeech, { priority: 'ui', interrupt: true, force: true });
      }
    },

    nextWave() {
      if (!this.active) return;
      if (this.modeState && this.modeState.resetTimer) {
        clearTimeout(this.modeState.resetTimer);
        this.modeState.resetTimer = null;
      }
      if (this.wave >= TOTAL_WAVES) {
        this.finishSet();
        return;
      }
      this.overlay.innerHTML = '';
      this.resizeCanvas(true);
      this.questionStartMs = performance.now();
      this.updateHud();

      const sk = window.AdaptiveAI.getSkill(this.age, this.gameType);
      if (this.gameType === 'math') {
        this.setupMathWave(sk.level);
      } else if (this.gameType === 'shape') {
        this.setupShapeWave(sk.level);
      } else if (this.gameType === 'word') {
        this.setupWordWave(sk.level);
      } else if (this.gameType === 'clock') {
        this.setupClockWave(sk.level);
      } else if (this.gameType === 'money') {
        this.setupMoneyWave(sk.level);
      } else {
        this.setupLogicWave(sk.level);
      }
    },

    /* P1 #3 & #4: sessionId で世代保護しつつ、ほめ言葉再生完了（最大2.4秒キャップ）を待ってから次問題へ */
    completeWave(bx, by, praiseText = 'やったね！大せいかい！') {
      const sid = this.sessionId;
      if (!this.active) return;

      const elapsed = performance.now() - this.questionStartMs;
      const res = window.AdaptiveAI.recordAttempt(this.age, this.gameType, true, elapsed);
      this.comboCount += 1;
      this.starsEarned += 1;
      window.AdaptiveAI.addStars(1, this.age);

      const comboBadge = document.getElementById('comboBadge');
      if (comboBadge) {
        if (this.comboCount >= 2) {
          comboBadge.textContent = `🔥 ${this.comboCount}れんぞく！`;
          comboBadge.classList.remove('hidden');
        } else {
          comboBadge.classList.add('hidden');
        }
      }

      window.RoboAudio.correct();
      this.clearFlash = 0.68;
      this.particles.burst(bx || this.w / 2, by || this.h * 0.4, '#ffd600', this.comboCount >= 2 ? 38 : 28, 280);
      this.particles.burst(bx || this.w / 2, by || this.h * 0.4, '#00e5ff', 18, 220);
      this.particles.confetti(this.w, this.h, this.comboCount >= 2 ? 36 : 20);
      if ((res.leveledUp || this.wave === TOTAL_WAVES - 1) && typeof this.particles.firework === 'function') {
        this.particles.firework(this.w * 0.34, this.h * 0.30, 32);
        this.particles.firework(this.w * 0.66, this.h * 0.34, 32);
      }
      if (this.modeState && (this.modeState.kind === 'clock_set' || this.modeState.kind === 'clock_choice')) {
        this.modeState.rocketLaunchAt = performance.now();
      }
      this.particles.popText(bx || this.w / 2, (by || this.h * 0.4) - 20, res.leveledUp ? 'LEVEL UP!! ⭐' : (this.comboCount >= 2 ? `${this.comboCount}れんぞく！ ⭐+1` : 'ナイス！ ⭐+1'), '#ffd600');
      this.roboAnim = { pose: 'happy', timer: 0.9 };

      let spokenMsg = praiseText;
      if (res.leveledUp) {
        spokenMsg = 'すごい！レベルアップしたよ！';
      } else if (this.wave === TOTAL_WAVES - 1) {
        spokenMsg = 'ぜんぶ クリア！すごすぎる！';
      }
      const voicePromise = Promise.resolve(
        window.RoboVoice.speak(spokenMsg, { priority: 'praise', interrupt: true })
      ).catch(() => false);

      this.wave++;
      this.updateHud();
      if (this.modeState) this.modeState.locked = true;

      const minDelay = new Promise((r) => setTimeout(r, 850));
      const maxCap   = new Promise((r) => setTimeout(r, 2400));

      Promise.all([minDelay, Promise.race([voicePromise, maxCap])]).then(() => {
        if (!this.active || this.sessionId !== sid) return;
        this.nextWave();
      });
    },

    registerMistake(x, y, hintMsg) {
      window.AdaptiveAI.recordAttempt(this.age, this.gameType, false, 5000);
      this.comboCount = 0;
      const comboBadge = document.getElementById('comboBadge');
      if (comboBadge) comboBadge.classList.add('hidden');
      this.roboAnim = { pose: 'surprised', timer: 0.65 };
      const stageWrap = document.getElementById('playStageWrap');
      if (stageWrap) {
        stageWrap.classList.remove('shake-screen');
        void stageWrap.offsetWidth;
        stageWrap.classList.add('shake-screen');
      }
      window.RoboAudio.gentleHint();
      this.particles.popText(x || this.w / 2, y || this.h * 0.45, 'もういちど！', '#80f0ff');
      if (hintMsg) {
        window.RoboVoice.speak(hintMsg, { priority: 'ui', interrupt: true });
      }
      this.updateHud();
    },

    finishSet() {
      this.active = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.starsEarned += 2;
      window.AdaptiveAI.addStars(2, this.age);
      window.RoboAudio.stageClear();
      if (typeof this.onFinishCallback === 'function') {
        this.onFinishCallback({
          gameType: this.gameType,
          age: this.age,
          starsEarned: this.starsEarned
        });
      }
    },

    /* =======================================================================
     * 1. メテオ・ナンバーズ (MATH)
     * ======================================================================= */
    setupMathWave(level) {
      const q = this.age === '4'
        ? window.AdaptiveAI.generateMathQuestion4(level, this.wave)
        : window.AdaptiveAI.generateMathQuestion7(level, this.wave);

      this.setPrompt(q.prompt, q.speech);

      if (q.type === 'sequence') {
        const nodes = [];
        const nodeR = this.w >= 640 ? 42 : 31;
        for (let n = 1; n <= q.maxN; n++) {
          nodes.push({
            num: n,
            x: 52 + ((n * 73) % Math.max(80, this.w - 104)),
            y: 65 + Math.floor((n - 1) / 3) * 82 + (n % 2) * 16,
            vx: (Math.random() - 0.5) * 32,
            vy: (Math.random() - 0.5) * 32,
            r: nodeR,
            done: false
          });
        }
        relaxCircles(nodes, this.w, this.h * 0.68, this.w >= 640 ? 58 : 44);
        this.modeState = { kind: 'math_seq', q, nextNum: 1, nodes, locked: false };
      } else if (q.type === 'number_chain') {
        const orbs = createNumberChainOrbs(q.target, this.w, this.h * 0.72);
        this.modeState = {
          kind: 'math_chain',
          q,
          orbs,
          selected: [],
          dragging: false,
          pointerPos: null,
          locked: false
        };
      } else {
        const count = q.choices.length;
        const isTab = this.w >= 640;
        const spanW = isTab ? Math.min(this.w - 60, 720) : (this.w - 40);
        const laneW = spanW / count;
        const startX = (this.w - spanW) * 0.5;
        const meteors = q.choices.map((val, idx) => {
          const baseY = q.type === 'visual_add' || q.type === 'calc_shoot'
            ? this.h * 0.44 + (idx % 2) * 26
            : this.h * 0.30 + (idx % 2) * 38;
          return {
            val,
            x: startX + laneW * (idx + 0.5),
            y: baseY,
            baseY,
            r: isTab
              ? (count <= 3 ? Math.min(68, laneW * 0.40) : Math.min(54, laneW * 0.40))
              : (count <= 3 ? Math.min(52, laneW * 0.42) : Math.min(39, laneW * 0.43)),
            phase: idx * 1.4,
            shake: 0,
            showDots: q.type === 'count_dots' || q.type === 'compare'
          };
        });
        this.modeState = { kind: 'math_meteor', q, meteors, showHint: false, locked: false };
      }
    },

    /* =======================================================================
     * 2. メカ・クラフト (SHAPE: P2 #9 レベル別難易度 ＋ P2 #14 トレイ縮小配置)
     * ======================================================================= */
    setupShapeWave(level) {
      if (this.age === '4') {
        const bp = pickBlueprintByLevel4(level, this.wave);
        this.setPrompt(
          `パーツを うごかして【${bp.name}】を つくろう！`,
          bp.speech || `パーツを うごかして、${bp.name} を かんせいさせよう！`
        );

        const cx = this.w * 0.5;
        const cy = this.h * 0.33;
        const s4 = (this.w >= 640 && this.h >= 500) ? Math.min(1.38, (this.w - 80) / 360, (this.h - 160) / 420) : 1;
        const slots = bp.parts.map((p, i) => ({
          id: i,
          shape: p.shape,
          w: p.w * s4,
          h: p.h * s4,
          color: p.color,
          targetX: cx + p.ox * s4,
          targetY: cy + p.oy * s4,
          filled: false
        }));

        const trayY = this.h * 0.80;
        const spanW = Math.min(this.w - 36, 680);
        const startX = (this.w - spanW) * 0.5;
        const spacing = spanW / bp.parts.length;
        const pieces = bp.parts.map((p, i) => ({
          slotId: i,
          shape: p.shape,
          w: p.w * s4,
          h: p.h * s4,
          color: p.color,
          x: startX + spacing * (i + 0.5),
          y: trayY + (i % 2 === 0 ? -8 : 10),
          homeX: startX + spacing * (i + 0.5),
          homeY: trayY + (i % 2 === 0 ? -8 : 10),
          trayScale: 0.58,
          placed: false,
          dragging: false
        }));

        this.modeState = {
          kind: 'shape_4',
          bp,
          shapeScale: s4,
          slots,
          pieces,
          activePiece: null,
          driveAnim: 0,
          locked: false
        };
      } else {
        const stageIdx = pickGearStageIndex(level, this.wave);
        const puzzle = buildGearPuzzle(this.w, this.h, stageIdx);
        this.setPrompt(
          'はぐるまを ピンに はめて モーターから コアまで まわそう！',
          'はぐるまを ピンにはめて、ひだりうえの モーターから みぎしたの コアまで かいてんを つなごう！'
        );
        this.modeState = Object.assign({ kind: 'shape_gear', stageIdx, locked: false, activeGear: null }, puzzle);
        recomputeGearNetwork(this.modeState);
      }
    },

    /* =======================================================================
     * 3. ロジック・ローバー (LOGIC: P0 #1 全可解迷路 / P0 #2 本物の反復ループ)
     * ======================================================================= */
    setupLogicWave(level) {
      if (this.age === '4') {
        const stageIdx = pickMaze4Index(level, this.wave);
        const map = buildMazeMap4(stageIdx);
        const msg = map.hasKey
          ? '🔑\u2060カギを とってから 🚪\u2060トビラを ひらいて 🏁\u2060ゴールへ！'
          : 'ゆびで みちを なぞって 🤖\u2060ロボを 🏁\u2060ゴールへ！';
        const speech = map.hasKey
          ? 'カギを とってから トビラを ひらいて、ゴールまで なぞろう！'
          : 'ゆびで みちを なぞって、ローバーを ゴールへ つれていこう！';
        this.setPrompt(msg, speech);

        this.modeState = {
          kind: 'logic_trace',
          stageIdx,
          map,
          path: [{ r: map.start.r, c: map.start.c }],
          drawing: false,
          running: false,
          roverPos: { r: map.start.r, c: map.start.c },
          keyCollected: !map.hasKey,
          keyStepIdx: -1,
          locked: false
        };
      } else {
        const stageIdx = pickProg7Index(level, this.wave);
        const map = buildProgMap7(stageIdx);
        this.setPrompt(
          'コマンドで ▶️\u2060スタート！ 🏁\u2060ゴールを めざそう！',
          'コマンドブロックを ならべて スタートをおそう！ゴールをめざそう！'
        );
        this.modeState = {
          kind: 'logic_prog',
          stageIdx,
          map,
          rover: { r: map.start.r, c: map.start.c, dir: map.start.dir },
          brokenRocks: new Set(),
          // P0 #2: 各ブロックは { cmd: 'F'|'L'|'R'|'D', count: 1..4 } として保持し、1スロットで複数回反復可能！
          program: [],
          executing: false,
          activeCmdIdx: -1,
          locked: false
        };
        this.renderProgrammingUI();
      }
    },

    /* =======================================================================
     * 4. ことば・ブラスター (WORD: 4さい ひらがな30語 / 7さい かんじ48字＋熟語16問)
     * ======================================================================= */
    setupWordWave(level) {
      if (!this.usedWordKeys) this.usedWordKeys = new Set();

      if (this.age === '4') {
        const pool = HIRAGANA_WORDS_4.filter((item) => !this.usedWordKeys.has(item.word));
        const pickFrom = pool.length > 0 ? pool : HIRAGANA_WORDS_4;
        const item = pickFrom[Math.floor(Math.random() * pickFrom.length)];
        this.usedWordKeys.add(item.word);
        const chars = Array.from(item.word);

        if (level >= 6 && this.wave % 2 === 1) {
          // チャレンジ：えをみて ひと文字ずつ じゅんばんに タッチ！
          const distractorPool = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'.split('')
            .filter((c) => !chars.includes(c));
          const extraCh = distractorPool[Math.floor(Math.random() * distractorPool.length)];
          const rawChars = shuffleArray(chars.concat([extraCh]));
          const tiles = rawChars.map((ch, idx) => ({
            ch, x: 0, y: 0, baseY: 0, r: 34, done: false, shake: 0, phase: idx * 1.1
          }));
          layoutWordItems(tiles, this.w, this.h);

          this.setPrompt(
            'えを みて ひともじずつ じゅんばんに タッチしよう！',
            `${item.word}！ ひともじずつ じゅんばんに タッチしよう！`
          );
          this.modeState = {
            kind: 'word_spell',
            item,
            targetChars: chars,
            filledSlots: new Array(chars.length).fill(''),
            stepIdx: 0,
            tiles,
            showHint: false,
            locked: false
          };
          return;
        }

        // ひらがな穴埋めクイズ（Lv1-2は最初1文字・3択 / Lv3-8は前後・4択）
        const choiceCount = level <= 2 ? 3 : 4;
        const blankIdx = level <= 2 ? 0 : (this.wave % chars.length);
        const ans = chars[blankIdx];
        const choices = makeWordChoices(ans, HIRAGANA_CONFUSABLES[ans], HIRAGANA_FALLBACK_POOL, choiceCount);
        const orbs = choices.map((val, idx) => ({
          val, x: 0, y: 0, baseY: 0, r: 36, shake: 0, phase: idx * 1.2
        }));
        layoutWordItems(orbs, this.w, this.h);

        this.setPrompt(
          'えを みて【 ？ 】に はいる ひらがなを タッチ！',
          `${item.word}！ ${blankIdx + 1}ばんめの もじは どれかな？`
        );
        this.modeState = {
          kind: 'word_choice',
          subMode: 'hiragana_blank',
          emoji: item.emoji,
          displayChars: chars,
          blankIdx,
          answer: ans,
          hintLabel: item.word,
          orbs,
          showHint: false,
          locked: false
        };
      } else {
        // 7さい：かんじクエスト（読み方・漢字えらび・反対語＆熟語）
        if (level >= 4 && this.wave % 3 === 2) {
          const pPool = KANJI_PAIRS_7.filter((p) => !this.usedWordKeys.has(p.id));
          const pList = pPool.length > 0 ? pPool : KANJI_PAIRS_7;
          const pair = pList[Math.floor(Math.random() * pList.length)];
          this.usedWordKeys.add(pair.id);

          const choices = shuffleArray([pair.ans].concat(pair.wrongs.slice(0, 3)));
          const orbs = choices.map((val, idx) => ({
            val, x: 0, y: 0, baseY: 0, r: 36, shake: 0, phase: idx * 1.2
          }));
          layoutWordItems(orbs, this.w, this.h);

          this.setPrompt(pair.prompt, pair.speech);
          this.modeState = {
            kind: 'word_choice',
            subMode: 'kanji_pair',
            emoji: pair.emoji,
            bigText: pair.bigText,
            subLabel: pair.subLabel,
            answer: pair.ans,
            hintLabel: pair.hint,
            orbs,
            showHint: false,
            locked: false
          };
          return;
        }

        const maxTier = level <= 2 ? 1 : level <= 5 ? 2 : 3;
        const pool = KANJI_BANK_7.filter((k) => k.tier <= maxTier && !this.usedWordKeys.has(k.k));
        const pickFrom = pool.length > 0 ? pool : KANJI_BANK_7.filter((k) => k.tier <= maxTier);
        const entry = pickFrom[Math.floor(Math.random() * pickFrom.length)];
        this.usedWordKeys.add(entry.k);

        const isRead = this.wave % 2 === 0;
        if (isRead) {
          const choices = makeWordChoices(entry.yomi, entry.wrongYomi, KANJI_YOMI_POOL, 4);
          const orbs = choices.map((val, idx) => ({
            val, x: 0, y: 0, baseY: 0, r: 36, shake: 0, phase: idx * 1.2
          }));
          layoutWordItems(orbs, this.w, this.h);
          this.setPrompt(
            'この かんじの よみかたは どれかな？',
            `この かんじの よみかたは どれかな？`
          );
          this.modeState = {
            kind: 'word_choice',
            subMode: 'kanji_read',
            emoji: entry.emoji,
            bigText: entry.k,
            subLabel: 'この かんじ、なんて よむ？',
            answer: entry.yomi,
            hintLabel: entry.yomi,
            orbs,
            showHint: false,
            locked: false
          };
        } else {
          const choices = makeWordChoices(entry.k, entry.wrongKanji, KANJI_CHAR_POOL, 4);
          const orbs = choices.map((val, idx) => ({
            val, x: 0, y: 0, baseY: 0, r: 36, shake: 0, phase: idx * 1.2
          }));
          layoutWordItems(orbs, this.w, this.h);
          this.setPrompt(
            `「${entry.yomi}」に あう かんじを えらぼう！`,
            `${entry.yomi} に あう かんじを えらぼう！`
          );
          this.modeState = {
            kind: 'word_choice',
            subMode: 'kanji_pick',
            emoji: entry.emoji,
            bigText: entry.yomi,
            subLabel: entry.clue || 'かんじに すると どれ？',
            answer: entry.k,
            hintLabel: entry.k,
            orbs,
            showHint: false,
            locked: false
          };
        }
      }
    },

    /* =======================================================================
     * 5. タイム・ランチャー (CLOCK: 4さい ぴったし＆はん / 7さい 5ふんきざみ＆けいさん)
     * ======================================================================= */
    setupClockWave(level) {
      if (!this.usedClockKeys) this.usedClockKeys = new Set();

      if (this.age === '4') {
        if (level >= 5 && this.wave % 2 === 1) {
          const targetH = 1 + ((this.wave * 3 + level) % 12);
          const targetM = ((Math.floor(this.wave / 2) + level) % 2 === 0) ? 0 : 30;
          const totalTarget = (targetH % 12) * 60 + targetM;
          const offsetMin = ((this.wave % 3) + 2) * 60;
          const initTotal = (totalTarget + offsetMin) % 720;
          const label = formatClockLabel(targetH, targetM, true);
          this.setPrompt(
            `はりを【 ${label} 】に あわせて はっしゃ！`,
            `とけいの はりを ${label} に あわせて、はっしゃボタンを おそう！`
          );
          const cm = getClockMetrics(this.w, this.h, true);
          this.modeState = {
            kind: 'clock_set',
            targetTotalMin: totalTarget,
            curTotalMin: initTotal,
            targetLabel: label,
            stepMin: 30,
            clockX: cm.cx,
            clockY: cm.cy,
            clockR: cm.r,
            locked: false
          };
          this.renderClockControlUI();
          return;
        }

        const allowHalf = level >= 3;
        let candH = 1 + Math.floor(Math.random() * 12);
        let candM = (allowHalf && (this.wave % 2 === 1 || Math.random() < 0.5)) ? 30 : 0;
        for (let g = 0; g < 16; g++) {
          const key = `${candH}:${candM}`;
          if (!this.usedClockKeys.has(key)) break;
          candH = 1 + Math.floor(Math.random() * 12);
          candM = (allowHalf && g % 2 === 1) ? 30 : 0;
        }
        this.usedClockKeys.add(`${candH}:${candM}`);

        const ansLabel = formatClockLabel(candH, candM, true);
        const set = new Set([ansLabel]);
        if (allowHalf) {
          set.add(formatClockLabel(candH, candM === 0 ? 30 : 0, true));
        }
        while (set.size < 3) {
          const wh = 1 + Math.floor(Math.random() * 12);
          const wm = allowHalf && Math.random() < 0.5 ? 30 : 0;
          set.add(formatClockLabel(wh, wm, true));
        }
        const choices = shuffleArray(Array.from(set));
        this.setPrompt(
          'とけいは なんじかな？ ただしいものを タッチ！',
          'とけいの はりを みて、いま なんじか タッチしてね！'
        );
        const cm = getClockMetrics(this.w, this.h, false);
        const orbs = choices.map((val, idx) => ({ val, x: 0, y: 0, baseY: 0, r: 40, shake: 0, phase: idx * 1.1 }));
        layoutClockOrbs(orbs, this.w, this.h, cm);
        this.modeState = {
          kind: 'clock_choice',
          subMode: 'read_4',
          dispH: candH,
          dispM: candM,
          ansH: candH,
          ansM: candM,
          deltaMin: 0,
          answer: ansLabel,
          orbs,
          clockX: cm.cx,
          clockY: cm.cy,
          clockR: cm.r,
          showHint: false,
          locked: false
        };
      } else {
        if (level >= 5 && this.wave % 2 === 1) {
          const targetH = 1 + ((this.wave * 5 + level) % 12);
          const minOpts = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
          const targetM = minOpts[(this.wave + level) % minOpts.length];
          const totalTarget = (targetH % 12) * 60 + targetM;
          const offsetMin = 65 + (this.wave % 3) * 15;
          const initTotal = (totalTarget - offsetMin + 720) % 720;
          const label = formatClockLabel(targetH, targetM, false);
          this.setPrompt(
            `はりを【 ${label} 】に あわせて はっしゃ！`,
            `とけいの はりを ${label} に あわせて、はっしゃボタンを おそう！`
          );
          const cm = getClockMetrics(this.w, this.h, true);
          this.modeState = {
            kind: 'clock_set',
            targetTotalMin: totalTarget,
            curTotalMin: initTotal,
            targetLabel: label,
            stepMin: 5,
            clockX: cm.cx,
            clockY: cm.cy,
            clockR: cm.r,
            locked: false
          };
          this.renderClockControlUI();
          return;
        }

        const isCalc = level >= 3 && (level <= 4 || this.wave % 2 === 0);
        const minStep = 5;
        let baseM = Math.floor(Math.random() * 12) * minStep;
        let baseH = 1 + Math.floor(Math.random() * 12);
        let deltaMin = isCalc ? [10, 15, 20, 30][Math.floor(Math.random() * 4)] : 0;
        for (let g = 0; g < 16; g++) {
          const key = `7:${baseH}:${baseM}:${deltaMin}`;
          if (!this.usedClockKeys.has(key)) break;
          baseM = Math.floor(Math.random() * 12) * minStep;
          baseH = 1 + Math.floor(Math.random() * 12);
          deltaMin = isCalc ? [10, 15, 20, 30][Math.floor(Math.random() * 4)] : 0;
        }
        this.usedClockKeys.add(`7:${baseH}:${baseM}:${deltaMin}`);
        const endTotal = ((baseH % 12) * 60 + baseM + deltaMin) % 720;
        const ansH = Math.floor(endTotal / 60) === 0 ? 12 : Math.floor(endTotal / 60);
        const ansM = endTotal % 60;

        const ansLabel = formatClockLabel(ansH, ansM, false);
        const set = new Set([ansLabel]);
        const offsets = [-10, -5, 5, 10, 15, 30, 60, -60];
        let guard = 0;
        while (set.size < 4 && guard < 60) {
          guard++;
          const df = offsets[Math.floor(Math.random() * offsets.length)];
          const candT = (endTotal + df + 720) % 720;
          const ch = Math.floor(candT / 60) === 0 ? 12 : Math.floor(candT / 60);
          const cmVal = candT % 60;
          set.add(formatClockLabel(ch, cmVal, false));
        }
        const choices = shuffleArray(Array.from(set));
        if (isCalc) {
          const baseLbl = formatClockLabel(baseH, baseM, false);
          const deltaStr = formatMinuteJp(deltaMin);
          this.setPrompt(
            `いま ${baseLbl}。あと ${deltaStr} たつと なんじ？`,
            `いま ${baseLbl} です。あと ${deltaStr} たつと なんじに なるかな？`
          );
        } else {
          this.setPrompt(
            'とけいは なんじ なんぷん？ ただしいものを タッチ！',
            'ながいはりと みじかいはりを みて、いま なんじなんぷんか タッチしよう！'
          );
        }
        const cm = getClockMetrics(this.w, this.h, false);
        const orbs = choices.map((val, idx) => ({ val, x: 0, y: 0, baseY: 0, r: 40, shake: 0, phase: idx * 1.1 }));
        layoutClockOrbs(orbs, this.w, this.h, cm);
        this.modeState = {
          kind: 'clock_choice',
          subMode: isCalc ? 'calc_7' : 'read_7',
          dispH: baseH,
          dispM: baseM,
          ansH,
          ansM,
          deltaMin,
          answer: ansLabel,
          orbs,
          clockX: cm.cx,
          clockY: cm.cy,
          clockR: cm.r,
          showHint: false,
          locked: false
        };
      }
    },

    syncClockSetLayout() {
      const st = this.modeState;
      if (!st || st.kind !== 'clock_set') return;
      const panel = document.getElementById('clockCtrlPanel');
      const panelH = panel ? panel.offsetHeight : 0;
      const cm = getClockMetrics(this.w, this.h, true, panelH);
      st.clockX = cm.cx;
      st.clockY = cm.cy;
      st.clockR = cm.r;
    },

    renderClockControlUI() {
      const st = this.modeState;
      if (!st || st.kind !== 'clock_set') return;
      const is7 = st.stepMin === 5;
      const stepLbl = formatMinuteJp(st.stepMin);
      this.overlay.innerHTML = `
        <div class="interactive-panel" id="clockCtrlPanel">
          <div style="font-size:0.78rem;color:#b3e5fc;font-weight:800;margin-bottom:6px;">
            ⏰ はりを うごかして【 <span style="color:#ffd600;">${st.targetLabel}</span> 】に あわせよう！
          </div>
          <div class="clock-btn-row">
            ${is7 ? '<button class="clock-step-btn" data-d="-60">⏪ -1じかん</button>' : ''}
            <button class="clock-step-btn" data-d="-${st.stepMin}">◀ -${stepLbl}</button>
            <button class="clock-step-btn" data-d="${st.stepMin}">+${stepLbl} ▶</button>
            ${is7 ? '<button class="clock-step-btn" data-d="60">+1じかん ⏩</button>' : ''}
            <button class="clock-fire-btn" id="btnClockLaunch">🚀 はっしゃ！</button>
          </div>
        </div>
      `;

      this.overlay.querySelectorAll('.clock-step-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (st.locked) return;
          const d = Number(btn.getAttribute('data-d')) || 0;
          st.curTotalMin = (st.curTotalMin + d + 720) % 720;
          window.RoboAudio.gearTick();
        });
      });

      const fireBtn = document.getElementById('btnClockLaunch');
      if (fireBtn) {
        fireBtn.addEventListener('click', () => {
          if (st.locked) return;
          if (st.curTotalMin === st.targetTotalMin) {
            window.RoboAudio.laser();
            this.particles.burst(st.clockX, st.clockY, '#ffd600', 28, 240);
            this.roboAnim = { pose: 'beam', timer: 0.55 };
            this.completeWave(st.clockX, st.clockY, 'じかん ピッタリ！ロケット はっしゃ！');
          } else {
            this.registerMistake(st.clockX, st.clockY - st.clockR * 0.5, `もうすこし！もくひょうは ${st.targetLabel} だよ！`);
          }
        });
      }
      this.syncClockSetLayout();
    },

    drawClockScene(ctx, st, t) {
      const roboCfg = window.AdaptiveAI.getCurrentRobot(this.age);
      const isTab = this.w >= 640 && this.h >= 500;
      const isSet = st.kind === 'clock_set';
      const isShortLand = !isSet && this.w >= 480 && this.h < 340;

      const rx = isSet ? (isTab ? this.w * 0.16 : this.w * 0.14) : isShortLand ? 34 : this.w * 0.5;
      const ry = isSet ? st.clockY + st.clockR * 0.24 : isShortLand ? this.h - 32 : (isTab ? this.h - 74 : this.h - 54);
      const roboSc = isTab ? 0.72 : (isSet ? Math.min(0.45, Math.max(0.28, st.clockR / 155)) : (isShortLand ? 0.34 : 0.52));
      window.RoboRenderer.drawRobot(ctx, rx, ry, roboSc, roboCfg, { time: t, pose: this.roboAnim.pose });

      if (this.beamShot) {
        ctx.save();
        ctx.strokeStyle = '#ffd600';
        ctx.lineWidth = 12;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(rx, ry - 22);
        ctx.lineTo(this.beamShot.tx, this.beamShot.ty);
        ctx.stroke();
        ctx.restore();
      }

      const dispTotal = isSet ? st.curTotalMin : ((st.dispH % 12) * 60 + st.dispM);
      const dispH = Math.floor(dispTotal / 60) === 0 ? 12 : Math.floor(dispTotal / 60);
      const dispM = dispTotal % 60;
      drawAnalogClockFace(ctx, st.clockX, st.clockY, st.clockR, dispH, dispM, {
        is7: this.age === '7',
        showHint: Boolean(st.showHint),
        deltaMin: st.deltaMin || 0
      });

      if (!isSet && st.orbs) {
        for (const o of st.orbs) {
          const sx = o.shake > 0 ? Math.sin(t * 55) * 7 : 0;
          const isAnsHint = st.showHint && o.val === st.answer;
          ctx.save();
          ctx.translate(o.x + sx, o.y);
          const og = ctx.createRadialGradient(-o.r * 0.25, -o.r * 0.25, 4, 0, 0, o.r);
          if (isAnsHint) {
            og.addColorStop(0, '#ff80ab');
            og.addColorStop(1, '#ad1457');
          } else {
            og.addColorStop(0, '#1e88e5');
            og.addColorStop(1, '#10285a');
          }
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = isAnsHint ? 4 : 3;
          ctx.strokeStyle = isAnsHint ? '#ffd600' : '#80f0ff';
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          const str = String(o.val);
          const baseFs = str.length >= 8 ? 12.5 : str.length >= 6 ? 14 : 16;
          const fs = Math.round(baseFs * Math.max(0.95, Math.min(1.4, o.r / 42)));
          ctx.font = `900 ${fs}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(str, 0, 1);
          ctx.restore();
        }
      }

      // クリア時のミニロケット飛翔演出
      if (st.rocketLaunchAt) {
        const dtL = Math.max(0, (performance.now() - st.rocketLaunchAt) / 1000);
        if (dtL < 2.2) {
          const p = Math.min(1, dtL / 0.85);
          const ease = p * p * (3 - 2 * p);
          const rkx = st.clockX + st.clockR * 0.72 + ease * 36;
          const rky = (st.clockY + st.clockR * 0.45) - ease * (this.h * 0.82);
          ctx.save();
          ctx.translate(rkx, rky);
          ctx.rotate(0.28);
          const flH = 18 + Math.sin(t * 45) * 6;
          const fg = ctx.createLinearGradient(0, 14, 0, 14 + flH);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.45, '#ffd600');
          fg.addColorStop(1, 'rgba(255, 61, 87, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(-7, 14);
          ctx.lineTo(0, 14 + flH);
          ctx.lineTo(7, 14);
          ctx.closePath();
          ctx.fill();
          // ロケット本体
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, 0, 10, 17, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff3d57';
          ctx.beginPath();
          ctx.moveTo(-8, -7);
          ctx.lineTo(0, -24);
          ctx.lineTo(8, -7);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#00e5ff';
          ctx.beginPath();
          ctx.arc(0, -2, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    },

    /* =======================================================================
     * 6. おかいもの・ステーション (MONEY: 4さい コイン・ぴったり / 7さい ぴったり・おつり)
     * ======================================================================= */
    setupMoneyWave(level) {
      if (!this.usedMoneyKeys) this.usedMoneyKeys = new Set();

      if (this.age === '4') {
        if (level >= 3 && (level <= 4 || this.wave % 2 === 1)) {
          let coinsAvail = [10];
          let pricePool = [20, 30, 40, 50];
          if (level === 4) {
            coinsAvail = [100, 10];
            pricePool = [110, 120, 130, 140];
          } else if (level >= 5) {
            coinsAvail = [100, 50, 10];
            pricePool = [60, 70, 80, 90, 120, 130, 140, 160, 170, 180];
          }
          const unusedPrices = pricePool.filter((p) => !this.usedMoneyKeys.has(`4p:${p}`));
          const pList = unusedPrices.length > 0 ? unusedPrices : pricePool;
          const targetPrice = pList[Math.floor(Math.random() * pList.length)];
          this.usedMoneyKeys.add(`4p:${targetPrice}`);
          const item = SHOP_ITEMS[(targetPrice / 10 + this.wave) % SHOP_ITEMS.length];
          this.setPrompt(
            `${item.name}（${targetPrice}えん）を ぴったり はらおう！`,
            `${item.name} は ${targetPrice}えん だよ！おかねを えらんで はらうボタンを おそう！`
          );
          const mm = getMoneyMetrics(this.w, this.h, true);
          this.modeState = {
            kind: 'money_pay',
            items: [{ emoji: item.emoji, name: item.name, price: targetPrice }],
            targetPrice,
            coinsAvail,
            paidCoins: [],
            cardBox: mm.cardBox,
            trayBox: mm.trayBox,
            roboSpot: mm.roboSpot,
            isShortLand: mm.isShortLand,
            panelH: 0,
            panelTop: 0,
            locked: false
          };
          this.renderMoneyControlUI();
          return;
        }

        // 4さい コインかぞえ (money_choice)
        let dispCoins = [];
        let ansSum = 0;
        if (level <= 4) {
          const candidates = [1, 2, 3, 4, 5].filter((c) => !this.usedMoneyKeys.has(`4c:${c * 10}`));
          const cPool = candidates.length > 0 ? candidates : [1, 2, 3, 4, 5];
          const cnt = cPool[Math.floor(Math.random() * cPool.length)];
          dispCoins = Array.from({ length: cnt }, () => 10);
          ansSum = cnt * 10;
        } else {
          const combos = [
            [100, 10],
            [50, 10, 10],
            [100, 50],
            [100, 10, 10],
            [50, 10, 10, 10],
            [100, 50, 10]
          ];
          const avail = combos.filter((cb) => !this.usedMoneyKeys.has(`4m:${cb.reduce((a, b) => a + b, 0)}`));
          const pick = (avail.length > 0 ? avail : combos)[Math.floor(Math.random() * (avail.length > 0 ? avail.length : combos.length))];
          dispCoins = pick.slice();
          ansSum = dispCoins.reduce((a, b) => a + b, 0);
        }
        this.usedMoneyKeys.add(`4c:${ansSum}`);
        this.usedMoneyKeys.add(`4m:${ansSum}`);

        const set = new Set([`${ansSum}えん`]);
        const offsets = level <= 4 ? [-20, -10, 10, 20, 30] : [-50, -20, -10, 10, 20, 50];
        let guard = 0;
        while (set.size < 3 && guard < 60) {
          guard++;
          const df = offsets[Math.floor(Math.random() * offsets.length)];
          const cand = ansSum + df;
          if (cand >= 10 && cand <= 250) set.add(`${cand}えん`);
        }
        const choices = shuffleArray(Array.from(set));
        this.setPrompt(
          'コインは ぜんぶで いくらかな？ ただしいものを タッチ！',
          'ならんでいる コインを あわせて いくらになるか タッチしてね！'
        );
        const mm = getMoneyMetrics(this.w, this.h, false);
        const orbs = choices.map((val, idx) => ({ val, x: 0, y: 0, baseY: 0, r: 40, shake: 0, phase: idx * 1.1 }));
        layoutMoneyOrbs(orbs, this.w, this.h, mm);

        this.modeState = {
          kind: 'money_choice',
          dispCoins,
          ansSum,
          answer: `${ansSum}えん`,
          orbs,
          cardBox: mm.cardBox,
          roboSpot: mm.roboSpot,
          isShortLand: mm.isShortLand,
          showHint: false,
          locked: false
        };
        return;
      }

      // 7さいモード: Lv1-2ぴったり支払い / Lv3-4 おつり・支払い / Lv5-8 2品合計・500円おつり
      const isChange = level >= 3 && this.wave % 2 === 0;
      if (isChange) {
        const useTwo = level >= 5 && this.wave === 4;
        let items = [];
        let targetPrice = 0;
        let paidVal = 100;
        if (useTwo) {
          const pool = SHOP_ITEMS.filter((it) => it.price7 <= 200);
          const a = pool[Math.floor(Math.random() * pool.length)];
          const bCandidates = pool.filter((it) => it.id !== a.id && a.price7 + it.price7 <= 450);
          const b = bCandidates[Math.floor(Math.random() * bCandidates.length)] || pool[0];
          items = [{ emoji: a.emoji, name: a.name, price: a.price7 }, { emoji: b.emoji, name: b.name, price: b.price7 }];
          targetPrice = a.price7 + b.price7;
          paidVal = 500;
        } else {
          const candItems = SHOP_ITEMS.filter((it) => !this.usedMoneyKeys.has(`7chg:${it.id}`));
          const pick = (candItems.length > 0 ? candItems : SHOP_ITEMS)[Math.floor(Math.random() * (candItems.length > 0 ? candItems.length : SHOP_ITEMS.length))];
          this.usedMoneyKeys.add(`7chg:${pick.id}`);
          targetPrice = pick.price7;
          items = [{ emoji: pick.emoji, name: pick.name, price: targetPrice }];
          paidVal = level >= 5 ? 500 : (targetPrice < 100 ? 100 : targetPrice < 200 ? 200 : 500);
        }
        const changeAns = paidVal - targetPrice;
        const paidCoins = paidVal === 200 ? [100, 100] : [paidVal];
        const set = new Set([`${changeAns}えん`]);
        const offsets = [-50, -20, -10, -5, 5, 10, 20, 50, 100];
        let guard = 0;
        while (set.size < 4 && guard < 80) {
          guard++;
          const df = offsets[Math.floor(Math.random() * offsets.length)];
          const c = changeAns + df;
          if (c >= 5 && c < paidVal) set.add(`${c}えん`);
        }
        const choices = shuffleArray(Array.from(set));
        const promptText = useTwo
          ? `2つで ${targetPrice}えん！${paidVal}えん だすと おつりは いくら？`
          : `${items[0].name}（${targetPrice}えん）に ${paidVal}えん だすと おつりは いくら？`;
        this.setPrompt(
          promptText,
          `${targetPrice}えんの ものに ${paidVal}えん だしたときの おつりは いくらかな？`
        );
        const mm = getMoneyMetrics(this.w, this.h, false);
        const orbs = choices.map((val, idx) => ({ val, x: 0, y: 0, baseY: 0, r: 40, shake: 0, phase: idx * 1.1 }));
        layoutMoneyOrbs(orbs, this.w, this.h, mm);

        this.modeState = {
          kind: 'money_change',
          items,
          targetPrice,
          paidVal,
          paidCoins,
          changeAns,
          answer: `${changeAns}えん`,
          orbs,
          cardBox: mm.cardBox,
          roboSpot: mm.roboSpot,
          isShortLand: mm.isShortLand,
          showHint: false,
          locked: false
        };
        return;
      }

      // 7さい ぴったり支払い (money_pay)
      const useTwoPay = level >= 5 && this.wave === 3;
      let payItems = [];
      let targetPrice = 0;
      if (useTwoPay) {
        const pPool = SHOP_ITEMS.filter((it) => it.price7 <= 170);
        const a = pPool[Math.floor(Math.random() * pPool.length)];
        const bList = pPool.filter((it) => it.id !== a.id && a.price7 + it.price7 <= 290);
        const b = bList[Math.floor(Math.random() * bList.length)] || pPool[0];
        payItems = [{ emoji: a.emoji, name: a.name, price: a.price7 }, { emoji: b.emoji, name: b.name, price: b.price7 }];
        targetPrice = a.price7 + b.price7;
      } else {
        const payPrices = [45, 55, 62, 75, 85, 95, 112, 120, 135, 165, 180, 210];
        const unused = SHOP_ITEMS.filter((it) => !this.usedMoneyKeys.has(`7pay:${it.id}`));
        const pick = (unused.length > 0 ? unused : SHOP_ITEMS)[Math.floor(Math.random() * (unused.length > 0 ? unused.length : SHOP_ITEMS.length))];
        this.usedMoneyKeys.add(`7pay:${pick.id}`);
        targetPrice = pick.price7 || payPrices[this.wave % payPrices.length];
        payItems = [{ emoji: pick.emoji, name: pick.name, price: targetPrice }];
      }
      const pTitle = useTwoPay
        ? `2つ あわせて（${targetPrice}えん）を ぴったり はらおう！`
        : `${payItems[0].name}（${targetPrice}えん）を ぴったり はらおう！`;
      this.setPrompt(
        pTitle,
        `ぜんぶで ${targetPrice}えん に なるように コインを いれて はらおう！`
      );
      const mm = getMoneyMetrics(this.w, this.h, true);
      this.modeState = {
        kind: 'money_pay',
        items: payItems,
        targetPrice,
        coinsAvail: [100, 50, 10, 5, 1],
        paidCoins: [],
        cardBox: mm.cardBox,
        trayBox: mm.trayBox,
        roboSpot: mm.roboSpot,
        isShortLand: mm.isShortLand,
        panelH: 0,
        panelTop: 0,
        locked: false
      };
      this.renderMoneyControlUI();
    },

    syncMoneyPayLayout() {
      const st = this.modeState;
      if (!st || st.kind !== 'money_pay') return;
      const panel = document.getElementById('moneyCtrlPanel');
      st.panelH = panel ? panel.offsetHeight : 0;
      st.panelTop = (panel && this.canvas)
        ? Math.max(0, panel.getBoundingClientRect().top - this.canvas.getBoundingClientRect().top)
        : Math.max(0, this.h - (st.panelH ? st.panelH + 10 : 124));
      const mm = getMoneyMetrics(this.w, this.h, true, st.panelH, st.panelTop);
      st.cardBox = mm.cardBox;
      st.trayBox = mm.trayBox;
      st.roboSpot = mm.roboSpot;
      st.isShortLand = mm.isShortLand;
    },

    renderMoneyControlUI() {
      const st = this.modeState;
      if (!st || st.kind !== 'money_pay') return;
      this.overlay.innerHTML = `
        <div class="interactive-panel money-ctrl-panel" id="moneyCtrlPanel">
          <div class="money-ctrl-hint">
            🪙 コインを タッチして【 <span style="color:#ffd600;">${st.targetPrice}えん</span> 】に しよう！
          </div>
          <div class="money-btn-row money-coins-row">
            ${st.coinsAvail.map((c) => `<button class="money-coin-btn coin-${c}" data-coin="${c}">+${c}えん</button>`).join('')}
          </div>
          <div class="money-btn-row money-actions-row">
            <button class="money-undo-btn" id="btnMoneyUndo">↩️ もどす</button>
            <button class="money-pay-btn" id="btnMoneyPay">💰 はらう！</button>
          </div>
        </div>
      `;

      this.overlay.querySelectorAll('.money-coin-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (st.locked) return;
          const val = Number(btn.getAttribute('data-coin')) || 0;
          if (st.paidCoins.length >= 14) {
            window.RoboAudio.gentleHint();
            window.RoboVoice.speak('コインが いっぱいだよ！おおきい コインと かえてみよう！', { priority: 'ui', interrupt: true });
            return;
          }
          st.paidCoins.push(val);
          if (!st.coinAnims) st.coinAnims = [];
          st.coinAnims.push({ bornAt: performance.now() });
          window.RoboAudio.pop(Math.min(10, st.paidCoins.length));
        });
      });

      const undoBtn = document.getElementById('btnMoneyUndo');
      if (undoBtn) {
        undoBtn.addEventListener('click', () => {
          if (st.locked) return;
          if (st.paidCoins.length > 0) {
            st.paidCoins.pop();
            if (st.coinAnims) st.coinAnims.pop();
            window.RoboAudio.tap();
          }
        });
      }

      const payBtn = document.getElementById('btnMoneyPay');
      if (payBtn) {
        payBtn.addEventListener('click', () => {
          if (st.locked) return;
          const total = st.paidCoins.reduce((a, b) => a + b, 0);
          if (total === st.targetPrice) {
            window.RoboAudio.laser();
            this.particles.burst(this.w * 0.5, this.h * 0.35, '#ffd600', 28, 240);
            this.roboAnim = { pose: 'happy', timer: 0.65 };
            this.completeWave(this.w * 0.5, this.h * 0.35, 'ぴったり！おかいもの だいせいこう！');
          } else if (total < st.targetPrice) {
            this.registerMistake(this.w * 0.5, this.h * 0.38, `あと ${st.targetPrice - total}えん たりないよ！`);
          } else {
            this.registerMistake(this.w * 0.5, this.h * 0.38, `${total - st.targetPrice}えん おおいよ！もどすで へらそう！`);
          }
        });
      }
      this.syncMoneyPayLayout();
    },

    drawMoneyScene(ctx, st, t) {
      const roboCfg = window.AdaptiveAI.getCurrentRobot(this.age);
      const isTab = this.w >= 640 && this.h >= 500;
      const isPay = st.kind === 'money_pay';
      const mmNow = getMoneyMetrics(this.w, this.h, isPay, st.panelH, st.panelTop);
      const isShortLand = (st.isShortLand !== undefined) ? st.isShortLand : mmNow.isShortLand;
      const roboSpot = st.roboSpot !== undefined ? st.roboSpot : mmNow.roboSpot;

      if (roboSpot) {
        window.RoboRenderer.drawRobot(ctx, roboSpot.x, roboSpot.y, roboSpot.sc, roboCfg, { time: t, pose: this.roboAnim.pose });
      }

      if (this.beamShot && !isPay && roboSpot) {
        ctx.save();
        ctx.strokeStyle = '#ffd600';
        ctx.lineWidth = 12;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(roboSpot.x, roboSpot.y - 22 * roboSpot.sc);
        ctx.lineTo(this.beamShot.tx, this.beamShot.ty);
        ctx.stroke();
        ctx.restore();
      }

      const cb = st.cardBox || mmNow.cardBox;
      ctx.save();
      window.RoboRenderer.roundRectPath(ctx, cb.x, cb.y, cb.w, cb.h, 18);
      const cg = ctx.createLinearGradient(cb.x, cb.y, cb.x, cb.y + cb.h);
      cg.addColorStop(0, 'rgba(20, 48, 96, 0.94)');
      cg.addColorStop(1, 'rgba(10, 24, 56, 0.96)');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffd54f';
      ctx.stroke();

      if (st.kind === 'money_choice') {
        const cnt = st.dispCoins.length;
        const cr = Math.min(isTab ? 30 : 23, (cb.w - 30) / Math.max(1, cnt) * 0.42, cb.h * 0.32);
        const span = Math.min(cb.w - 28, cnt * (cr * 2.45));
        const sx = cb.x + (cb.w - span) * 0.5 + span / (cnt * 2);
        const step = span / cnt;
        let runSum = 0;
        st.dispCoins.forEach((denom, idx) => {
          const cxp = sx + idx * step;
          const cyp = cb.y + cb.h * (st.showHint ? 0.44 : 0.5);
          drawYenCoin(ctx, cxp, cyp, cr, denom);
          runSum += denom;
          if (st.showHint) {
            ctx.fillStyle = '#fff59d';
            ctx.font = '900 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(runSum), cxp, cyp + cr + 14);
          }
        });
      } else if (st.kind === 'money_change') {
        const emTxt = st.items.map((it) => it.emoji).join(' ');
        const topRow = st.showHint ? 0.30 : 0.38;
        const lblRow = st.showHint ? 0.62 : 0.76;
        ctx.font = isTab ? '38px sans-serif' : '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emTxt, cb.x + cb.w * 0.24, cb.y + cb.h * topRow);

        ctx.fillStyle = '#ffd600';
        ctx.font = isTab ? '900 20px sans-serif' : '900 15px sans-serif';
        ctx.fillText(`${st.targetPrice}えん`, cb.x + cb.w * 0.24, cb.y + cb.h * lblRow);

        ctx.fillStyle = '#80f0ff';
        ctx.font = isTab ? '900 22px sans-serif' : '900 16px sans-serif';
        ctx.fillText('→', cb.x + cb.w * 0.50, cb.y + cb.h * (st.showHint ? 0.44 : 0.5));

        const coinR = Math.min(isTab ? 26 : 19, cb.h * 0.24);
        const coinY = cb.y + cb.h * (st.showHint ? 0.32 : 0.42);
        if (st.paidCoins.length === 2) {
          drawYenCoin(ctx, cb.x + cb.w * 0.70, coinY, coinR * 0.85, st.paidCoins[0]);
          drawYenCoin(ctx, cb.x + cb.w * 0.84, coinY, coinR * 0.85, st.paidCoins[1]);
        } else {
          drawYenCoin(ctx, cb.x + cb.w * 0.76, coinY, coinR, st.paidCoins[0]);
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = isTab ? '900 16px sans-serif' : '900 12px sans-serif';
        ctx.fillText(`${st.paidVal}えん だす`, cb.x + cb.w * 0.77, cb.y + cb.h * lblRow);

        if (st.showHint) {
          ctx.fillStyle = '#69f0ae';
          ctx.font = '900 12.5px sans-serif';
          ctx.fillText(`ヒント: ${st.paidVal} - ${st.targetPrice} = ?`, cb.x + cb.w * 0.5, cb.y + cb.h - 11);
        }
      } else if (isPay) {
        if (isShortLand) {
          const emTxt = st.items.map((it) => it.emoji).join(' ');
          const nmTxt = st.items.length > 1
            ? `${st.items[0].name} ＋ ${st.items[1].name}`
            : st.items[0].name;
          ctx.font = '28px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(emTxt, cb.x + cb.w * 0.5, cb.y + cb.h * 0.28, cb.w - 16);

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 13px sans-serif';
          ctx.fillText(nmTxt, cb.x + cb.w * 0.5, cb.y + cb.h * 0.56, cb.w - 16);

          ctx.fillStyle = '#ffd600';
          ctx.font = '900 18px sans-serif';
          ctx.fillText(`ねだん：${st.targetPrice}えん`, cb.x + cb.w * 0.5, cb.y + cb.h * 0.80, cb.w - 16);
        } else {
          const emTxt = st.items.map((it) => it.emoji).join(' ');
          const nmTxt = st.items.length > 1
            ? `${st.items[0].name} ＋ ${st.items[1].name}`
            : st.items[0].name;
          ctx.font = isTab ? '38px sans-serif' : '28px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(emTxt, cb.x + (isTab ? 56 : 42), cb.y + cb.h * 0.5, isTab ? 88 : 62);

          ctx.fillStyle = '#ffffff';
          ctx.font = isTab ? '900 18px sans-serif' : '900 13px sans-serif';
          ctx.fillText(nmTxt, cb.x + cb.w * 0.61, cb.y + cb.h * 0.34, cb.w * 0.66);

          ctx.fillStyle = '#ffd600';
          ctx.font = isTab ? '900 25px sans-serif' : '900 19px sans-serif';
          ctx.fillText(`ねだん：${st.targetPrice}えん`, cb.x + cb.w * 0.61, cb.y + cb.h * 0.72, cb.w * 0.66);
        }
      }
      ctx.restore();

      if (isPay) {
        const tb = st.trayBox || mmNow.trayBox;
        const trayX = tb.x;
        const trayTop = tb.y;
        const trayH = tb.h;
        const trayW = tb.w;

        ctx.save();
        const totalPaid = st.paidCoins.reduce((a, b) => a + b, 0);
        const matchOk = totalPaid === st.targetPrice;

        window.RoboRenderer.roundRectPath(ctx, trayX, trayTop, trayW, trayH, 16);
        const tg = ctx.createLinearGradient(trayX, trayTop, trayX, trayTop + trayH);
        tg.addColorStop(0, matchOk ? 'rgba(12, 58, 46, 0.92)' : 'rgba(14, 28, 66, 0.90)');
        tg.addColorStop(1, 'rgba(6, 13, 34, 0.94)');
        ctx.fillStyle = tg;
        ctx.fill();
        ctx.lineWidth = matchOk ? 3 : 2.2;
        ctx.strokeStyle = matchOk ? '#00e676' : '#4dd0e1';
        ctx.stroke();

        // レジカウンター上部ハイライトライン
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        window.RoboRenderer.roundRectPath(ctx, trayX + 8, trayTop + 3, trayW - 16, 4, 2);
        ctx.fill();

        ctx.fillStyle = matchOk ? '#69f0ae' : (totalPaid > st.targetPrice ? '#ff80ab' : '#ffd600');
        ctx.font = isTab ? '900 18px sans-serif' : '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`いれた おかね：${totalPaid}えん`, trayX + trayW * 0.5, trayTop + 17);

        if (st.paidCoins.length === 0) {
          ctx.fillStyle = '#90caf9';
          ctx.font = '800 12px sans-serif';
          ctx.fillText('したの ボタンで コインを いれてね！', trayX + trayW * 0.5, trayTop + Math.max(36, trayH * 0.62));
        } else {
          const perRow = Math.min(7, st.paidCoins.length);
          const rows = Math.ceil(st.paidCoins.length / 7);
          const maxR = rows > 1 ? Math.min(18, (trayH - 34) / 4.4) : Math.min(24, (trayH - 34) * 0.44);
          const cr = Math.max(11, Math.min(maxR, (trayW - 24) / (perRow * 2.3)));
          const nowMs = performance.now();
          st.paidCoins.forEach((denom, idx) => {
            const rowIdx = Math.floor(idx / 7);
            const colIdx = idx % 7;
            const rowLen = Math.min(7, st.paidCoins.length - rowIdx * 7);
            const startX = trayX + (trayW - (rowLen - 1) * (cr * 2.2)) * 0.5;
            const cxp = startX + colIdx * (cr * 2.2);
            const bodyH = Math.max(24, trayH - 30);
            const targetY = trayTop + 28 + (rowIdx + 0.5) * (bodyH / rows);
            const anim = st.coinAnims && st.coinAnims[idx];
            let cyp = targetY;
            let drawR = cr;
            if (anim) {
              const p = Math.min(1, Math.max(0, (nowMs - anim.bornAt) / 320));
              if (p < 1) {
                const bounce = p < 0.7 ? Math.pow(1 - p / 0.7, 2) : Math.sin(((p - 0.7) / 0.3) * Math.PI) * 0.22;
                cyp = targetY - bounce * 22;
                drawR = cr * (1 + Math.sin(p * Math.PI) * 0.14);
              }
            }
            drawYenCoin(ctx, cxp, cyp, drawR, denom);
          });
        }
        ctx.restore();
      } else if (st.orbs) {
        for (const o of st.orbs) {
          const sx = o.shake > 0 ? Math.sin(t * 55) * 7 : 0;
          const isAnsHint = st.showHint && o.val === st.answer;
          ctx.save();
          ctx.translate(o.x + sx, o.y);
          const og = ctx.createRadialGradient(-o.r * 0.25, -o.r * 0.25, 4, 0, 0, o.r);
          if (isAnsHint) {
            og.addColorStop(0, '#ff80ab');
            og.addColorStop(1, '#ad1457');
          } else {
            og.addColorStop(0, '#00897b');
            og.addColorStop(1, '#0d3b3e');
          }
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = isAnsHint ? 4 : 3;
          ctx.strokeStyle = isAnsHint ? '#ffd600' : '#ffd54f';
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          const str = String(o.val);
          const baseFs = str.length >= 6 ? 14 : (str.length >= 5 ? 16 : 18);
          const fs = Math.round(baseFs * Math.max(0.68, Math.min(1.4, o.r / 40)));
          ctx.font = `900 ${fs}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(str, 0, 1, o.r * 1.66);
          ctx.restore();
        }
      }
    },

    renderProgrammingUI() {
      const st = this.modeState;
      if (!st || st.kind !== 'logic_prog') return;

      this.overlay.innerHTML = `
        <div class="interactive-panel" id="progBottomPanel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;font-size:0.73rem;color:#b3e5fc;font-weight:800;">
            <span>📋 プログラム（🔁で かいすうを ふやす）</span>
            <span id="progRemainLabel" style="white-space:nowrap;color:#ffd600;">のこり ${MAX_PROG_SLOTS}こ</span>
          </div>
          <div class="prog-slots-row" id="progSlotsRow"></div>
          <div class="prog-palette-row">
            <button class="cmd-block-btn" data-cmd="F">⬆️ すすむ</button>
            <button class="cmd-block-btn" data-cmd="L">↩️ ひだり</button>
            <button class="cmd-block-btn" data-cmd="R">↪️ みぎ</button>
            <button class="cmd-block-btn" data-cmd="D">🔨 ドリル</button>
            <button class="cmd-block-btn loop-btn" data-cmd="X2">🔁 くりかえす</button>
            <button class="cmd-block-btn clear-btn" data-cmd="BACK">⌫ けす</button>
            <button class="cmd-block-btn run-btn" data-cmd="RUN">▶️ スタート！</button>
          </div>
        </div>
      `;

      const refreshSlots = () => {
        const row = document.getElementById('progSlotsRow');
        const rem = document.getElementById('progRemainLabel');
        if (rem) rem.textContent = `のこり ${Math.max(0, MAX_PROG_SLOTS - st.program.length)}こ`;
        if (!row) return;
        if (st.program.length === 0) {
          row.innerHTML = '<span style="font-size:0.78rem;color:#90caf9;">ブロックをタップして ならべよう！</span>';
          return;
        }
        const icons = { F: '⬆️', L: '↩️', R: '↪️', D: '🔨' };
        row.innerHTML = st.program.map((blk, idx) => {
          const isLoop = blk.count > 1;
          const badge = isLoop ? `×${blk.count}` : '';
          return `<span class="prog-slot-item ${isLoop ? 'loop' : ''} ${idx === st.activeCmdIdx ? 'active-step' : ''}">${icons[blk.cmd] || blk.cmd}${badge}</span>`;
        }).join('');
      };
      st.refreshSlots = refreshSlots;
      refreshSlots();

      this.overlay.querySelectorAll('.cmd-block-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (st.locked || st.executing) return;
          const cmd = btn.getAttribute('data-cmd');
          window.RoboAudio.tap();

          if (cmd === 'BACK') {
            if (st.program.length > 0) {
              const last = st.program[st.program.length - 1];
              if (last.count > 1) last.count--;
              else st.program.pop();
            }
            refreshSlots();
          } else if (cmd === 'RUN') {
            this.executeProgram();
          } else if (cmd === 'X2') {
            if (st.program.length === 0) {
              window.RoboVoice.speak('さきに すすむ などの ブロックを おいてね！', { priority: 'ui', interrupt: true });
              return;
            }
            const last = st.program[st.program.length - 1];
            last.count = last.count >= 4 ? 2 : last.count + 1;
            window.RoboAudio.pop(last.count + 2);
            refreshSlots();
          } else {
            if (st.program.length < MAX_PROG_SLOTS) {
              st.program.push({ cmd, count: 1 });
              refreshSlots();
            } else {
              window.RoboAudio.gentleHint();
              window.RoboVoice.speak('くりかえしボタンを つかうと ブロックを へらせるよ！', { priority: 'ui', interrupt: true });
            }
          }
        });
      });
    },

    executeProgram() {
      const sid = this.sessionId;
      const st = this.modeState;
      if (!st || st.program.length === 0) {
        window.RoboVoice.speak('ブロックを えらんでから スタートしてね！', { priority: 'ui', interrupt: true });
        return;
      }

      if (st.resetTimer) {
        clearTimeout(st.resetTimer);
        st.resetTimer = null;
      }

      st.rover = { r: st.map.start.r, c: st.map.start.c, dir: st.map.start.dir };
      st.brokenRocks = new Set();
      st.executing = true;

      const expanded = [];
      st.program.forEach((blk, idx) => {
        for (let k = 0; k < blk.count; k++) {
          expanded.push({ cmd: blk.cmd, srcIdx: idx });
        }
      });

      const dirs = [
        { dr: -1, dc: 0 },
        { dr: 0, dc: 1 },
        { dr: 1, dc: 0 },
        { dr: 0, dc: -1 }
      ];

      let step = 0;
      const runNext = () => {
        if (!this.active || this.sessionId !== sid || this.modeState !== st) return;
        if (step >= expanded.length) {
          st.executing = false;
          st.activeCmdIdx = -1;
          if (st.refreshSlots) st.refreshSlots();

          if (st.rover.r === st.map.goal.r && st.rover.c === st.map.goal.c) {
            const cell = this.getGridCellCenter(st.map.rows, st.map.cols, st.rover.r, st.rover.c, true);
            this.completeWave(cell.x, cell.y, 'プログラム大せいこう！すごいひらめき！');
          } else {
            this.registerMistake(this.w / 2, this.h * 0.32, 'おしい！あとすこしで ゴールだよ！ブロックを たしてみよう！');
            st.resetTimer = setTimeout(() => {
              st.resetTimer = null;
              if (this.active && this.sessionId === sid && this.modeState === st && !st.locked && !st.executing) {
                st.rover = { r: st.map.start.r, c: st.map.start.c, dir: st.map.start.dir };
                st.brokenRocks = new Set();
              }
            }, 650);
          }
          return;
        }

        const item = expanded[step++];
        st.activeCmdIdx = item.srcIdx;
        if (st.refreshSlots) st.refreshSlots();

        const d = dirs[st.rover.dir];
        if (item.cmd === 'L') {
          st.rover.dir = (st.rover.dir + 3) % 4;
          window.RoboAudio.pop(2);
        } else if (item.cmd === 'R') {
          st.rover.dir = (st.rover.dir + 1) % 4;
          window.RoboAudio.pop(4);
        } else if (item.cmd === 'D') {
          const nr = st.rover.r + d.dr;
          const nc = st.rover.c + d.dc;
          const key = `${nr},${nc}`;
          if (nr >= 0 && nr < st.map.rows && nc >= 0 && nc < st.map.cols && st.map.grid[nr][nc] === 2) {
            st.brokenRocks.add(key);
            const pt = this.getGridCellCenter(st.map.rows, st.map.cols, nr, nc, true);
            this.particles.burst(pt.x, pt.y, '#ff9100', 18, 180);
            window.RoboAudio.explosion();
          } else {
            window.RoboAudio.gearTick();
          }
        } else if (item.cmd === 'F') {
          const nr = st.rover.r + d.dr;
          const nc = st.rover.c + d.dc;
          const rockKey = `${nr},${nc}`;
          const blocked =
            nr < 0 || nr >= st.map.rows || nc < 0 || nc >= st.map.cols ||
            st.map.grid[nr][nc] === 1 ||
            (st.map.grid[nr][nc] === 2 && !st.brokenRocks.has(rockKey));

          if (blocked) {
            st.executing = false;
            st.activeCmdIdx = -1;
            if (st.refreshSlots) st.refreshSlots();
            const pt = this.getGridCellCenter(st.map.rows, st.map.cols, st.rover.r, st.rover.c, true);
            this.registerMistake(pt.x, pt.y, 'かべや いわに ぶつかっちゃった！むきや ドリルを かくにんしよう！');
            st.resetTimer = setTimeout(() => {
              st.resetTimer = null;
              if (this.active && this.sessionId === sid && this.modeState === st && !st.locked && !st.executing) {
                st.rover = { r: st.map.start.r, c: st.map.start.c, dir: st.map.start.dir };
                st.brokenRocks = new Set();
              }
            }, 750);
            return;
          }
          st.rover.r = nr;
          st.rover.c = nc;
          window.RoboAudio.pop(Math.min(9, step));
          if (st.rover.r === st.map.goal.r && st.rover.c === st.map.goal.c) {
            step = expanded.length;
          }
        }

        setTimeout(runNext, 360);
      };
      runNext();
    },

    /* =======================================================================
     * ポインター操作（P2 #10: setPointerCapture & lostpointercapture 完全対応）
     * ======================================================================= */
    bindPointerEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const sx = rect.width > 0 ? this.w / rect.width : 1;
        const sy = rect.height > 0 ? this.h / rect.height : 1;
        return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.active || !this.modeState || this.modeState.locked) return;
        e.preventDefault();
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
        this.onPointerDown(getPos(e));
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.active || !this.modeState || this.modeState.locked) return;
        e.preventDefault();
        this.onPointerMove(getPos(e));
      });

      const endHandler = (e) => {
        if (this.canvas && typeof e.pointerId === 'number') {
          try {
            if (this.canvas.hasPointerCapture(e.pointerId)) {
              this.canvas.releasePointerCapture(e.pointerId);
            }
          } catch (_) {}
        }
        if (!this.active || !this.modeState || this.modeState.locked) return;
        this.onPointerUp(getPos(e));
      };
      this.canvas.addEventListener('pointerup', endHandler);
      this.canvas.addEventListener('pointercancel', endHandler);
      this.canvas.addEventListener('lostpointercapture', () => {
        if (!this.active || !this.modeState || this.modeState.locked) return;
        this.onPointerUp({ x: 0, y: 0 });
      });
    },

    onPointerDown(pos) {
      const st = this.modeState;

      if (st.kind === 'math_meteor') {
        for (const m of st.meteors) {
          if (Math.hypot(pos.x - m.x, pos.y - m.y) <= m.r + 12) {
            if (m.val === st.q.answer) {
              window.RoboAudio.laser();
              this.beamShot = { tx: m.x, ty: m.y, timer: 0.3 };
              this.roboAnim = { pose: 'beam', timer: 0.45 };
              this.completeWave(m.x, m.y, 'めいちゅう！すごーい！');
            } else {
              m.shake = 0.4;
              st.showHint = true;
              this.registerMistake(m.x, m.y - m.r, 'よく かぞえて もういちど タッチしてみよう！');
            }
            return;
          }
        }
      } else if (st.kind === 'math_seq') {
        const hits = [];
        for (const nd of st.nodes) {
          if (!nd.done) {
            const d = Math.hypot(pos.x - nd.x, pos.y - nd.y);
            if (d <= nd.r + 10) hits.push({ nd, d });
          }
        }
        if (hits.length > 0) {
          hits.sort((a, b) => a.d - b.d);
          const nextHit = hits.find((h) => h.nd.num === st.nextNum);
          const picked = nextHit ? nextHit.nd : hits[0].nd;
          if (picked.num === st.nextNum) {
            picked.done = true;
            window.RoboAudio.pop(picked.num - 1);
            this.particles.burst(picked.x, picked.y, '#00e5ff', 14, 170);
            st.nextNum++;
            if (st.nextNum > st.q.maxN) {
              window.RoboAudio.laser();
              this.completeWave(picked.x, picked.y, 'かんぺきな じゅんばんだね！');
            } else {
              window.RoboVoice.speak(String(picked.num), { priority: 'ui', interrupt: true });
            }
          } else {
            this.registerMistake(picked.x, picked.y, `つぎは ${st.nextNum} を さがしてね！`);
          }
          return;
        }
      } else if (st.kind === 'word_choice') {
        for (const o of st.orbs) {
          if (Math.hypot(pos.x - o.x, pos.y - o.y) <= o.r + 12) {
            if (o.val === st.answer) {
              window.RoboAudio.laser();
              this.beamShot = { tx: o.x, ty: o.y, timer: 0.3 };
              this.roboAnim = { pose: 'beam', timer: 0.45 };
              this.completeWave(o.x, o.y, 'めいちゅう！すごーい！');
            } else {
              o.shake = 0.45;
              st.showHint = true;
              this.registerMistake(o.x, o.y - o.r);
            }
            return;
          }
        }
      } else if (st.kind === 'clock_choice') {
        for (const o of st.orbs) {
          if (Math.hypot(pos.x - o.x, pos.y - o.y) <= o.r + 12) {
            if (o.val === st.answer) {
              window.RoboAudio.laser();
              this.beamShot = { tx: o.x, ty: o.y, timer: 0.3 };
              this.roboAnim = { pose: 'beam', timer: 0.45 };
              this.completeWave(o.x, o.y, 'じかん ピッタリ！すごーい！');
            } else {
              o.shake = 0.45;
              st.showHint = true;
              this.registerMistake(o.x, o.y - o.r, 'みじかい はりと ながい はりを よく みてね！');
            }
            return;
          }
        }
      } else if (st.kind === 'money_choice' || st.kind === 'money_change') {
        for (const o of st.orbs) {
          if (Math.hypot(pos.x - o.x, pos.y - o.y) <= o.r + 12) {
            if (o.val === st.answer) {
              window.RoboAudio.laser();
              this.beamShot = { tx: o.x, ty: o.y, timer: 0.3 };
              this.roboAnim = { pose: 'beam', timer: 0.45 };
              this.completeWave(o.x, o.y, 'せいかい！おかねの めいじんだね！');
            } else {
              o.shake = 0.45;
              st.showHint = true;
              const hintVoice = st.kind === 'money_change'
                ? `${st.paidVal} から ${st.targetPrice} を ひいてみよう！`
                : 'コインの すうじを ひとつずつ たしてみよう！';
              this.registerMistake(o.x, o.y - o.r, hintVoice);
            }
            return;
          }
        }
      } else if (st.kind === 'word_spell') {
        for (const tl of st.tiles) {
          if (!tl.done && Math.hypot(pos.x - tl.x, pos.y - tl.y) <= tl.r + 12) {
            const expected = st.targetChars[st.stepIdx];
            if (tl.ch === expected) {
              tl.done = true;
              st.filledSlots[st.stepIdx] = tl.ch;
              window.RoboAudio.pop(st.stepIdx);
              this.particles.burst(tl.x, tl.y, '#00e5ff', 14, 170);
              st.stepIdx++;
              if (st.stepIdx >= st.targetChars.length) {
                window.RoboAudio.laser();
                this.beamShot = { tx: tl.x, ty: tl.y, timer: 0.3 };
                this.roboAnim = { pose: 'beam', timer: 0.45 };
                this.completeWave(tl.x, tl.y, 'やったね！大せいかい！');
              }
            } else {
              tl.shake = 0.45;
              st.showHint = true;
              this.registerMistake(tl.x, tl.y - tl.r);
            }
            return;
          }
        }
      } else if (st.kind === 'math_chain') {
        st.dragging = true;
        st.pointerPos = pos;
        for (const orb of st.orbs) {
          if (Math.hypot(pos.x - orb.x, pos.y - orb.y) <= orb.r + 10) {
            const existingIdx = st.selected.indexOf(orb);
            if (existingIdx === -1) {
              st.selected.push(orb);
              window.RoboAudio.pop(st.selected.length);
              this.checkNumberChainSum();
            } else if (existingIdx === st.selected.length - 1) {
              st.selected.pop();
              window.RoboAudio.tap();
            }
            break;
          }
        }
      } else if (st.kind === 'shape_4') {
        // P2 #14: トレイ内0.58倍表示サイズに合わせた正確な当たり判定＋最近接の1個のみ選択
        let bestPiece = null;
        let bestDist = Infinity;
        for (const p of st.pieces) {
          if (p.placed) continue;
          const sc = p.trayScale || 0.58;
          const hw = (p.w * sc) * 0.5 + 14;
          const hh = (p.h * sc) * 0.5 + 14;
          if (Math.abs(pos.x - p.x) <= hw && Math.abs(pos.y - p.y) <= hh) {
            const d = Math.hypot(pos.x - p.x, pos.y - p.y);
            if (d < bestDist) {
              bestDist = d;
              bestPiece = p;
            }
          }
        }
        if (bestPiece) {
          bestPiece.dragging = true;
          st.activePiece = bestPiece;
          bestPiece.x = pos.x;
          bestPiece.y = pos.y - 16;
          window.RoboAudio.tap();
        }
      } else if (st.kind === 'shape_gear') {
        for (let i = st.gears.length - 1; i >= 0; i--) {
          const g = st.gears[i];
          if (g.fixed) continue;
          if (Math.hypot(pos.x - g.x, pos.y - g.y) <= g.r + 12) {
            g.pinId = null;
            g.dragging = true;
            st.activeGear = g;
            g.x = pos.x;
            g.y = pos.y;
            window.RoboAudio.tap();
            recomputeGearNetwork(st);
            break;
          }
        }
      } else if (st.kind === 'logic_trace') {
        if (st.running) return;
        const cell = this.hitGridCell(st.map.rows, st.map.cols, pos.x, pos.y, false);
        if (!cell) return;
        const last = st.path[st.path.length - 1];
        if (cell.r === last.r && cell.c === last.c) {
          st.drawing = true;
        } else if (cell.r === st.map.start.r && cell.c === st.map.start.c) {
          st.path = [{ r: cell.r, c: cell.c }];
          st.keyCollected = !st.map.hasKey;
          st.keyStepIdx = -1;
          st.drawing = true;
        } else if (Math.abs(cell.r - last.r) + Math.abs(cell.c - last.c) === 1) {
          st.drawing = true;
          this.tryExtendTrace(cell.r, cell.c);
        }
      }
    },

    onPointerMove(pos) {
      const st = this.modeState;

      if (st.kind === 'math_chain' && st.dragging) {
        st.pointerPos = pos;
        for (const orb of st.orbs) {
          if (!st.selected.includes(orb) && Math.hypot(pos.x - orb.x, pos.y - orb.y) <= orb.r + 6) {
            st.selected.push(orb);
            window.RoboAudio.pop(st.selected.length);
            this.checkNumberChainSum();
            break;
          }
        }
      } else if (st.kind === 'shape_4' && st.activePiece) {
        st.activePiece.x = pos.x;
        st.activePiece.y = pos.y - 16;
      } else if (st.kind === 'shape_gear' && st.activeGear) {
        st.activeGear.x = pos.x;
        st.activeGear.y = pos.y;
      } else if (st.kind === 'logic_trace' && st.drawing && !st.running) {
        const cell = this.hitGridCell(st.map.rows, st.map.cols, pos.x, pos.y, false);
        if (cell) this.tryExtendTrace(cell.r, cell.c);
      }
    },

    onPointerUp() {
      const sid = this.sessionId;
      const st = this.modeState;

      if (st.kind === 'math_chain') {
        st.dragging = false;
        st.pointerPos = null;
        const sum = st.selected.reduce((s, o) => s + o.val, 0);
        if (sum > st.q.target) {
          st.selected = [];
          this.registerMistake(this.w / 2, this.h * 0.4, 'かずが おおきすぎたよ！もういちど つなごう！');
        }
      } else if (st.kind === 'shape_4' && st.activePiece) {
        const p = st.activePiece;
        p.dragging = false;
        st.activePiece = null;

        let matched = null;
        let bestD = 56 * (st.shapeScale || 1);
        for (const sl of st.slots) {
          if (!sl.filled && sl.shape === p.shape) {
            const d = Math.hypot(p.x - sl.targetX, p.y - sl.targetY);
            if (d <= bestD) {
              bestD = d;
              matched = sl;
            }
          }
        }
        if (matched) {
          matched.filled = true;
          p.placed = true;
          p.x = matched.targetX;
          p.y = matched.targetY;
          window.RoboAudio.snap();
          this.particles.burst(p.x, p.y, p.color, 18, 180);

          if (st.slots.every((s) => s.filled)) {
            st.locked = true;
            st.driveAnim = 0.01;
            window.RoboAudio.combo(3);
            setTimeout(() => {
              if (this.active && this.sessionId === sid && this.modeState === st) {
                this.completeWave(this.w / 2, this.h * 0.35, 'かんせい！かっこいい！');
              }
            }, 650);
          }
        } else {
          p.x = p.homeX;
          p.y = p.homeY;
          window.RoboAudio.gentleHint();
        }
      } else if (st.kind === 'shape_gear' && st.activeGear) {
        const g = st.activeGear;
        g.dragging = false;
        st.activeGear = null;

        const gs = st.gearScale || 1;
        let bestPin = null;
        let bestDist = 48 * gs;
        for (const pin of st.pins) {
          const occupied = st.gears.some((other) => other !== g && other.pinId === pin.id);
          if (occupied) continue;
          const d = Math.hypot(g.x - pin.x, g.y - pin.y);
          if (d < bestDist) {
            const hitsWall = st.walls.some((w) => circleIntersectsRect(pin.x, pin.y, g.r - 2, w));
            const overlapsGear = st.gears.some((other) =>
              other !== g && (other.fixed || other.pinId !== null) &&
              Math.hypot(pin.x - other.x, pin.y - other.y) < (g.r + other.r - 12 * gs)
            );
            if (!hitsWall && !overlapsGear) {
              bestDist = d;
              bestPin = pin;
            }
          }
        }

        if (bestPin) {
          g.pinId = bestPin.id;
          g.x = bestPin.x;
          g.y = bestPin.y;
          window.RoboAudio.snap();
          recomputeGearNetwork(st);
          if (st.goalGear.omega !== 0) {
            st.locked = true;
            window.RoboAudio.combo(4);
            this.particles.burst(st.goalGear.x, st.goalGear.y, '#00e676', 28, 240);
            setTimeout(() => {
              if (this.active && this.sessionId === sid && this.modeState === st) {
                this.completeWave(st.goalGear.x, st.goalGear.y, 'はぐるま せつぞく かんりょう！すごいエンジンのちからだ！');
              }
            }, 750);
          }
        } else {
          g.pinId = null;
          g.x = g.homeX;
          g.y = g.homeY;
          window.RoboAudio.gentleHint();
          recomputeGearNetwork(st);
        }
      } else if (st.kind === 'logic_trace') {
        st.drawing = false;
      }
    },

    checkNumberChainSum() {
      const st = this.modeState;
      const sum = st.selected.reduce((s, o) => s + o.val, 0);
      if (sum === st.q.target && st.selected.length >= 2) {
        st.locked = true;
        const last = st.selected[st.selected.length - 1];
        window.RoboAudio.laser();
        this.beamShot = { tx: last.x, ty: last.y, timer: 0.35 };
        this.roboAnim = { pose: 'beam', timer: 0.5 };
        const bonusMsg = st.selected.length >= 3 ? 'れんさコンボ！天才だ！' : 'ピッタリ せいかい！';
        this.completeWave(last.x, last.y, bonusMsg);
      } else if (sum > st.q.target) {
        st.dragging = false;
        st.selected = [];
        this.registerMistake(this.w / 2, this.h * 0.4, 'かずが おおきすぎたよ！もういちど つなごう！');
      }
    },

    /* P0 #1: カギ取得状態を保持し、カギ取得前のルートを引き返して再訪できる柔軟なトレース */
    tryExtendTrace(r, c) {
      const sid = this.sessionId;
      const st = this.modeState;
      const last = st.path[st.path.length - 1];
      if (r === last.r && c === last.c) return;

      // 1つ前のマスに戻ったら常に Undo し、カギマスを取り消した場合は取得フラグも同期リセット
      if (st.path.length >= 2) {
        const prev = st.path[st.path.length - 2];
        if (r === prev.r && c === prev.c) {
          st.path.pop();
          if (st.keyStepIdx >= 0 && st.path.length <= st.keyStepIdx) {
            st.keyCollected = false;
            st.keyStepIdx = -1;
          }
          window.RoboAudio.tap();
          return;
        }
      }

      if (Math.abs(r - last.r) + Math.abs(c - last.c) !== 1) return;
      const tile = st.map.grid[r][c];
      if (tile === 1) return;

      if (tile === 3 && !st.keyCollected) {
        const pt = this.getGridCellCenter(st.map.rows, st.map.cols, r, c, false);
        this.registerMistake(pt.x, pt.y, 'さきに カギを とってから トビラへ いこう！');
        st.drawing = false;
        return;
      }

      // 既訪問マスの重複進入を防止
      for (let i = 0; i < st.path.length; i++) {
        if (st.path[i].r === r && st.path[i].c === c) return;
      }

      st.path.push({ r, c });
      window.RoboAudio.pop(Math.min(10, st.path.length));

      if (st.map.key && !st.keyCollected && r === st.map.key.r && c === st.map.key.c) {
        st.keyCollected = true;
        st.keyStepIdx = st.path.length - 1;
        const pt = this.getGridCellCenter(st.map.rows, st.map.cols, r, c, false);
        this.particles.burst(pt.x, pt.y, '#ffd600', 16, 160);
        window.RoboAudio.snap();
      }

      if (r === st.map.goal.r && c === st.map.goal.c) {
        st.drawing = false;
        st.running = true;
        st.locked = true;
        let idx = 0;
        const drive = () => {
          if (!this.active || this.sessionId !== sid || this.modeState !== st) return;
          st.roverPos = st.path[idx];
          idx++;
          if (idx < st.path.length) {
            window.RoboAudio.pop(Math.min(10, idx));
            setTimeout(drive, 110);
          } else {
            const pt = this.getGridCellCenter(st.map.rows, st.map.cols, r, c, false);
            this.completeWave(pt.x, pt.y, 'ゴールとうちゃく！すごーい！');
          }
        };
        drive();
      }
    },

    /* =======================================================================
     * フレーム更新＆高精細Canvas描画
     * ======================================================================= */
    update(dt, t) {
      this.particles.update(dt);
      if (this.roboAnim.timer > 0) {
        this.roboAnim.timer -= dt;
        if (this.roboAnim.timer <= 0) this.roboAnim.pose = 'idle';
      }
      if (this.beamShot) {
        this.beamShot.timer -= dt;
        if (this.beamShot.timer <= 0) this.beamShot = null;
      }
      if (this.clearFlash > 0) {
        this.clearFlash = Math.max(0, this.clearFlash - dt);
      }

      const st = this.modeState;
      if (!st) return;

      if (st.kind === 'math_meteor') {
        for (const m of st.meteors) {
          m.y = m.baseY + Math.sin(t * 2.2 + m.phase) * 7;
          if (m.shake > 0) m.shake = Math.max(0, m.shake - dt);
        }
      } else if (st.kind === 'math_seq') {
        const minTop = 16;
        const maxBot = this.h * 0.68;
        for (const nd of st.nodes) {
          if (nd.done) continue;
          nd.x += nd.vx * dt;
          nd.y += nd.vy * dt;
          const minX = nd.r + 12;
          const maxX = Math.max(minX, this.w - nd.r - 12);
          const minY = nd.r + minTop;
          const maxY = Math.max(minY, maxBot - nd.r);
          if (nd.x < minX) { nd.x = minX; nd.vx = Math.abs(nd.vx); }
          if (nd.x > maxX) { nd.x = maxX; nd.vx = -Math.abs(nd.vx); }
          if (nd.y < minY) { nd.y = minY; nd.vy = Math.abs(nd.vy); }
          if (nd.y > maxY) { nd.y = maxY; nd.vy = -Math.abs(nd.vy); }
        }
        for (let i = 0; i < st.nodes.length; i++) {
          const a = st.nodes[i];
          if (a.done) continue;
          for (let j = i + 1; j < st.nodes.length; j++) {
            const b = st.nodes[j];
            if (b.done) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 1;
            const minD = a.r + b.r + 6;
            if (d < minD) {
              const nx = dx / d;
              const ny = dy / d;
              const overlap = (minD - d) * 0.5;
              a.x -= nx * overlap; a.y -= ny * overlap;
              b.x += nx * overlap; b.y += ny * overlap;
              a.vx -= nx * 12; a.vy -= ny * 12;
              b.vx += nx * 12; b.vy += ny * 12;
            }
          }
        }
        for (const nd of st.nodes) {
          if (nd.done) continue;
          const spd = Math.hypot(nd.vx, nd.vy);
          if (spd > 38) {
            nd.vx = (nd.vx / spd) * 38;
            nd.vy = (nd.vy / spd) * 38;
          }
          const minX = nd.r + 12;
          const maxX = Math.max(minX, this.w - nd.r - 12);
          const minY = nd.r + minTop;
          const maxY = Math.max(minY, maxBot - nd.r);
          nd.x = Math.max(minX, Math.min(maxX, nd.x));
          nd.y = Math.max(minY, Math.min(maxY, nd.y));
        }
      } else if (st.kind === 'math_chain') {
        updateFloatingOrbs(st.orbs, this.w, this.h * 0.70, dt);
      } else if (st.kind === 'shape_4' && st.driveAnim > 0) {
        st.driveAnim += dt * 220;
      } else if (st.kind === 'shape_gear') {
        for (const g of st.gears) {
          if (g.omega !== 0) g.angle += g.omega * dt;
        }
      } else if (st.kind === 'word_choice' || st.kind === 'clock_choice' || st.kind === 'money_choice' || st.kind === 'money_change') {
        for (const o of st.orbs) {
          o.y = o.baseY + Math.sin(t * 2.4 + o.phase) * 5;
          if (o.shake > 0) o.shake = Math.max(0, o.shake - dt);
        }
      } else if (st.kind === 'word_spell') {
        for (const tl of st.tiles) {
          tl.y = tl.baseY + Math.sin(t * 2.4 + tl.phase) * 4;
          if (tl.shake > 0) tl.shake = Math.max(0, tl.shake - dt);
        }
      }
    },

    draw(t) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      const st = this.modeState;
      if (!st) return;

      if (st.kind === 'math_meteor' || st.kind === 'math_seq' || st.kind === 'math_chain') {
        this.drawMathScene(ctx, st, t);
      } else if (st.kind === 'word_choice' || st.kind === 'word_spell') {
        this.drawWordScene(ctx, st, t);
      } else if (st.kind === 'clock_choice' || st.kind === 'clock_set') {
        this.drawClockScene(ctx, st, t);
      } else if (st.kind === 'money_choice' || st.kind === 'money_change' || st.kind === 'money_pay') {
        this.drawMoneyScene(ctx, st, t);
      } else if (st.kind === 'shape_4') {
        this.drawShape4Scene(ctx, st, t);
      } else if (st.kind === 'shape_gear') {
        this.drawGearScene(ctx, st, t);
      } else if (st.kind === 'logic_trace') {
        this.drawMazeScene(ctx, st, false, t);
      } else if (st.kind === 'logic_prog') {
        this.drawMazeScene(ctx, st, true, t);
      }

      if (this.clearFlash > 0) {
        const a = (this.clearFlash / 0.68) * 0.42;
        ctx.save();
        const g = ctx.createRadialGradient(this.w * 0.5, this.h * 0.42, 12, this.w * 0.5, this.h * 0.42, Math.max(this.w, this.h) * 0.65);
        g.addColorStop(0, `rgba(255, 245, 157, ${a.toFixed(2)})`);
        g.addColorStop(0.55, `rgba(0, 229, 255, ${(a * 0.45).toFixed(2)})`);
        g.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.w, this.h);
        ctx.restore();
      }
      this.particles.draw(ctx);
    },

    drawMathScene(ctx, st, t) {
      const roboCfg = window.AdaptiveAI.getCurrentRobot(this.age);
      const isTab = this.w >= 640;
      const rx = this.w * 0.5;
      const ry = isTab ? this.h - 82 : this.h - 62;
      window.RoboRenderer.drawRobot(ctx, rx, ry, isTab ? 0.80 : 0.58, roboCfg, { time: t, pose: this.roboAnim.pose });

      if (this.beamShot) {
        ctx.save();
        ctx.strokeStyle = '#ffd600';
        ctx.lineWidth = 12;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(rx, ry - 25);
        ctx.lineTo(this.beamShot.tx, this.beamShot.ty);
        ctx.stroke();
        ctx.restore();
      }

      if (st.kind === 'math_meteor') {
        if (st.q.type === 'visual_add') {
          this.drawVisualAddBox(ctx, st.q.a, st.q.b);
        } else if (st.q.type === 'calc_shoot') {
          this.drawCalcBannerCard(ctx, st.q, st.showHint || window.AdaptiveAI.needsHint(this.age, 'math'));
        }

        for (const m of st.meteors) {
          const sx = m.shake > 0 ? Math.sin(t * 55) * 7 : 0;
          ctx.save();
          ctx.translate(m.x + sx, m.y);

          const grad = ctx.createRadialGradient(-m.r * 0.25, -m.r * 0.25, 4, 0, 0, m.r);
          grad.addColorStop(0, '#5c6bc0');
          grad.addColorStop(1, '#1a237e');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#80d8ff';
          ctx.stroke();

          if (m.showDots) {
            drawSubitizingStars(ctx, m.val, m.r);
            if (st.showHint || st.q.type === 'compare') {
              ctx.fillStyle = '#ffffff';
              ctx.font = '900 18px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(String(m.val), 0, m.r + 20);
            }
          } else {
            ctx.fillStyle = '#ffd600';
            ctx.font = `900 ${Math.round(m.r * 0.78)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(m.val), 0, 2);
          }
          ctx.restore();
        }
      } else if (st.kind === 'math_seq') {
        const orderedNodes = [...st.nodes].sort((a, b) =>
          (a.done === b.done ? (a.num === st.nextNum ? 1 : b.num === st.nextNum ? -1 : a.num - b.num) : (a.done ? -1 : 1))
        );
        for (const nd of orderedNodes) {
          ctx.save();
          ctx.translate(nd.x, nd.y);
          ctx.globalAlpha = nd.done ? 0.26 : 1;
          ctx.beginPath();
          ctx.arc(0, 0, nd.r, 0, Math.PI * 2);
          ctx.fillStyle = nd.num === st.nextNum && window.AdaptiveAI.needsHint('4', 'math') ? '#ff4081' : '#00b0ff';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.round(nd.r * 0.84)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(nd.num), 0, 2);
          ctx.restore();
        }
      } else if (st.kind === 'math_chain') {
        if (st.selected.length > 0) {
          ctx.save();
          ctx.strokeStyle = '#ffd600';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          st.selected.forEach((o, i) => {
            if (i === 0) ctx.moveTo(o.x, o.y);
            else ctx.lineTo(o.x, o.y);
          });
          if (st.dragging && st.pointerPos) {
            ctx.lineTo(st.pointerPos.x, st.pointerPos.y);
          }
          ctx.stroke();
          ctx.restore();

          const sum = st.selected.reduce((s, o) => s + o.val, 0);
          const formula = st.selected.map((o) => o.val).join(' + ') + ` = ${sum} / もくひょう ${st.q.target}`;
          ctx.save();
          ctx.fillStyle = 'rgba(8, 16, 38, 0.88)';
          window.RoboRenderer.roundRectPath(ctx, this.w * 0.10, 8, this.w * 0.80, 32, 16);
          ctx.fill();
          ctx.strokeStyle = '#ffd600';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#ffd600';
          ctx.font = '900 15px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(formula, this.w * 0.5, 24);
          ctx.restore();
        }

        for (const orb of st.orbs) {
          const picked = st.selected.includes(orb);
          ctx.save();
          ctx.translate(orb.x, orb.y);
          ctx.beginPath();
          ctx.arc(0, 0, picked ? orb.r * 1.12 : orb.r, 0, Math.PI * 2);
          ctx.fillStyle = picked ? '#ff4081' : '#1e88e5';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = picked ? '#ffd600' : '#80d8ff';
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.round(orb.r * 0.78)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(orb.val), 0, 2);
          ctx.restore();
        }
      }
    },

    drawWordScene(ctx, st, t) {
      const roboCfg = window.AdaptiveAI.getCurrentRobot(this.age);
      const isTab = this.w >= 640;
      const rx = this.w * 0.5;
      const ry = isTab ? this.h - 78 : this.h - 58;
      window.RoboRenderer.drawRobot(ctx, rx, ry, isTab ? 0.78 : 0.54, roboCfg, { time: t, pose: this.roboAnim.pose });

      if (this.beamShot) {
        ctx.save();
        ctx.strokeStyle = '#ffd600';
        ctx.lineWidth = 12;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(rx, ry - 24);
        ctx.lineTo(this.beamShot.tx, this.beamShot.ty);
        ctx.stroke();
        ctx.restore();
      }

      // 上部問題カード
      const bw = isTab ? Math.min(540, this.w - 48) : Math.min(340, this.w - 24);
      const bx = (this.w - bw) / 2;
      const by = isTab ? 16 : 10;
      const bh = isTab ? 148 : 114;
      ctx.save();
      window.RoboRenderer.roundRectPath(ctx, bx, by, bw, bh, 20);
      const cardGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      cardGrad.addColorStop(0, 'rgba(22, 42, 92, 0.94)');
      cardGrad.addColorStop(1, 'rgba(12, 24, 58, 0.96)');
      ctx.fillStyle = cardGrad;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = this.age === '4' ? '#ffd54f' : '#4dd0e1';
      ctx.stroke();

      if (st.kind === 'word_choice' && st.subMode === 'hiragana_blank') {
        // 絵文字＋ひらがなスロット表示
        ctx.font = isTab ? '60px sans-serif' : '46px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.emoji, bx + (isTab ? 72 : 54), by + bh * 0.5);

        const chars = st.displayChars;
        const slotW = isTab ? Math.min(62, (bw - 150) / chars.length - 8) : Math.min(44, (bw - 120) / chars.length - 6);
        const slotH = isTab ? 62 : 48;
        const gap = isTab ? 8 : 6;
        const totalW = chars.length * slotW + (chars.length - 1) * gap;
        const sx = bx + (isTab ? 124 : 98) + ((bw - (isTab ? 136 : 108)) - totalW) * 0.5;
        const sy = by + (bh - slotH) * 0.5;

        chars.forEach((ch, i) => {
          const x = sx + i * (slotW + gap);
          const isBlank = i === st.blankIdx;
          window.RoboRenderer.roundRectPath(ctx, x, sy, slotW, slotH, 10);
          ctx.fillStyle = isBlank ? 'rgba(255, 214, 0, 0.22)' : 'rgba(255, 255, 255, 0.12)';
          ctx.fill();
          ctx.lineWidth = isBlank ? 2.8 : 1.5;
          ctx.strokeStyle = isBlank ? '#ffd600' : 'rgba(255, 255, 255, 0.35)';
          ctx.stroke();

          ctx.fillStyle = isBlank ? '#ffd600' : '#ffffff';
          ctx.font = isTab ? '900 32px sans-serif' : '900 24px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isBlank ? '？' : ch, x + slotW * 0.5, sy + slotH * 0.5 + 1);
        });
      } else if (st.kind === 'word_spell') {
        // 順番ならべ：絵文字＋順番スロット
        ctx.font = isTab ? '58px sans-serif' : '44px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.item.emoji, bx + (isTab ? 68 : 50), by + bh * 0.5);

        const chars = st.targetChars;
        const slotW = isTab ? Math.min(60, (bw - 144) / chars.length - 8) : Math.min(42, (bw - 114) / chars.length - 6);
        const slotH = isTab ? 62 : 48;
        const gap = isTab ? 8 : 6;
        const totalW = chars.length * slotW + (chars.length - 1) * gap;
        const sx = bx + (isTab ? 118 : 92) + ((bw - (isTab ? 130 : 102)) - totalW) * 0.5;
        const sy = by + (bh - slotH) * 0.5;

        chars.forEach((ch, i) => {
          const x = sx + i * (slotW + gap);
          const filled = st.filledSlots[i];
          const isCur = i === st.stepIdx;
          window.RoboRenderer.roundRectPath(ctx, x, sy, slotW, slotH, 10);
          ctx.fillStyle = filled ? 'rgba(0, 230, 118, 0.28)' : isCur ? 'rgba(255, 214, 0, 0.22)' : 'rgba(255,255,255,0.08)';
          ctx.fill();
          ctx.lineWidth = isCur ? 2.8 : 1.6;
          ctx.strokeStyle = filled ? '#00e676' : isCur ? '#ffd600' : 'rgba(255,255,255,0.32)';
          ctx.stroke();

          ctx.fillStyle = filled ? '#ffffff' : '#ffd600';
          ctx.font = isTab ? '900 30px sans-serif' : '900 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(filled || (isCur ? '？' : ''), x + slotW * 0.5, sy + slotH * 0.5 + 1);
        });
      } else {
        // 7さい かんじカード（大型テキスト＋絵文字＋サブ説明）
        ctx.font = isTab ? '56px sans-serif' : '40px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.emoji, bx + (isTab ? 72 : 48), by + bh * 0.5);

        ctx.fillStyle = '#ffd600';
        const fontPx = isTab
          ? (st.bigText.length >= 4 ? 36 : st.bigText.length >= 3 ? 44 : 60)
          : (st.bigText.length >= 4 ? 26 : st.bigText.length >= 3 ? 32 : 44);
        ctx.font = `900 ${fontPx}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.bigText, bx + bw * 0.58, isTab ? by + 56 : by + 44);

        ctx.fillStyle = '#b3e5fc';
        ctx.font = isTab ? '800 19px sans-serif' : '800 14px sans-serif';
        ctx.fillText(st.subLabel || '', bx + bw * 0.58, isTab ? by + 114 : by + 88);
      }
      ctx.restore();

      // 中央選択肢オーブ
      const items = st.orbs || st.tiles || [];
      for (const it of items) {
        if (it.done) continue;
        const label = it.val !== undefined ? it.val : it.ch;
        const sx = it.shake > 0 ? Math.sin(t * 55) * 7 : 0;
        const isAnswerHint = st.showHint && (
          (st.kind === 'word_choice' && label === st.answer) ||
          (st.kind === 'word_spell' && label === st.targetChars[st.stepIdx])
        );

        ctx.save();
        ctx.translate(it.x + sx, it.y);
        const og = ctx.createRadialGradient(-it.r * 0.25, -it.r * 0.25, 4, 0, 0, it.r);
        if (isAnswerHint) {
          og.addColorStop(0, '#ff80ab');
          og.addColorStop(1, '#ad1457');
        } else {
          og.addColorStop(0, '#3949ab');
          og.addColorStop(1, '#1a237e');
        }
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(0, 0, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = isAnswerHint ? 4 : 3;
        ctx.strokeStyle = isAnswerHint ? '#ffd600' : '#80d8ff';
        ctx.stroke();

        const rScale = Math.max(1, it.r / 36);
        const baseFs = label.length >= 4 ? 14 : label.length === 3 ? 17 : label.length === 2 ? 21 : 27;
        const fs = Math.round(baseFs * Math.min(1.45, rScale));
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${fs}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 2);
        ctx.restore();
      }
    },

    drawVisualAddBox(ctx, a, b) {
      const bw = Math.min(310, this.w - 30);
      const bx = (this.w - bw) / 2;
      ctx.save();
      window.RoboRenderer.roundRectPath(ctx, bx, 12, bw, 70, 16);
      ctx.fillStyle = 'rgba(12, 25, 58, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 2;
      ctx.stroke();

      let x = bx + 26;
      for (let i = 0; i < a; i++) {
        window.RoboRenderer.drawStarShape(ctx, x + i * 24, 47, 5, 10, 5, '#ffd600');
      }
      x += a * 24 + 14;
      ctx.fillStyle = '#00e5ff';
      ctx.font = '900 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', x, 55);
      x += 22;
      for (let i = 0; i < b; i++) {
        window.RoboRenderer.drawStarShape(ctx, x + i * 24, 47, 5, 10, 5, '#ff80ab');
      }
      ctx.restore();
    },

    drawCalcBannerCard(ctx, q, showHint) {
      const bw = Math.min(290, this.w - 40);
      const bx = (this.w - bw) / 2;
      ctx.save();
      window.RoboRenderer.roundRectPath(ctx, bx, 12, bw, showHint ? 80 : 58, 16);
      ctx.fillStyle = 'rgba(20, 32, 74, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#ff80ab';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffd600';
      ctx.font = '900 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(q.expr, this.w / 2, 48);

      if (showHint && q.answer <= 20) {
        const startX = this.w / 2 - (Math.min(10, q.answer) * 12) / 2;
        for (let i = 0; i < q.answer; i++) {
          const row = Math.floor(i / 10);
          const col = i % 10;
          ctx.fillStyle = col < 5 ? '#00e5ff' : '#ffd600';
          ctx.beginPath();
          ctx.arc(startX + col * 12 + (col >= 5 ? 4 : 0), 70 + row * 12, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },

    drawShape4Scene(ctx, st, t = 0) {
      ctx.save();
      let animX = 0;
      let animY = 0;
      const bpName = st.bp ? st.bp.name : '';
      if (st.driveAnim > 0) {
        if (bpName.includes('ロケット') || bpName.includes('ユーフォー')) {
          animY = -st.driveAnim * 1.15;
          animX = Math.sin(t * 24) * 3;
        } else if (bpName.includes('ティラノ')) {
          animX = st.driveAnim * 0.72;
          animY = -Math.abs(Math.sin(t * 14)) * 18;
        } else {
          animX = st.driveAnim * 1.2;
          animY = Math.sin(t * 28) * 1.5;
        }
      }
      ctx.translate(animX, animY);

      window.RoboRenderer.roundRectPath(ctx, 20, 12, this.w - 40, this.h * 0.52, 20);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = 'rgba(128, 240, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      for (const sl of st.slots) {
        drawPrimitivePiece(ctx, sl.targetX, sl.targetY, sl.w, sl.h, sl.shape, 'rgba(255,255,255,0.14)', sl.color, true);
      }

      if (st.driveAnim > 0 && (bpName.includes('ロケット') || bpName.includes('ユーフォー'))) {
        // 発射炎エフェクト
        const fy = this.h * 0.33 + 72;
        const fl = 28 + Math.sin(t * 36) * 10;
        const fg = ctx.createLinearGradient(0, fy, 0, fy + fl);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.4, '#ffd600');
        fg.addColorStop(1, 'rgba(255,64,129,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(this.w * 0.5 - 18, fy);
        ctx.lineTo(this.w * 0.5, fy + fl);
        ctx.lineTo(this.w * 0.5 + 18, fy);
        ctx.closePath();
        ctx.fill();
      }

      for (const p of st.pieces) {
        if (p.placed) {
          drawPrimitivePiece(ctx, p.x, p.y, p.w, p.h, p.shape, p.color, '#ffffff', false);
        }
      }
      ctx.restore();

      window.RoboRenderer.roundRectPath(ctx, 12, this.h * 0.64, this.w - 24, this.h * 0.32, 18);
      ctx.fillStyle = 'rgba(9, 18, 42, 0.78)';
      ctx.fill();

      // P2 #14: トレイ内の未選択ピースは 0.58 倍で重ならず表示し、ドラッグ中は 1.0 倍の原寸に拡大！
      for (const p of st.pieces) {
        if (!p.placed && !p.dragging) {
          const sc = p.trayScale || 0.58;
          drawPrimitivePiece(ctx, p.x, p.y, p.w * sc, p.h * sc, p.shape, p.color, '#ffffff', false);
        }
      }
      if (st.activePiece && !st.activePiece.placed) {
        const ap = st.activePiece;
        drawPrimitivePiece(ctx, ap.x, ap.y, ap.w, ap.h, ap.shape, ap.color, '#ffd600', false);
      }
    },

    drawGearScene(ctx, st) {
      for (const w of st.walls) {
        window.RoboRenderer.roundRectPath(ctx, w.x, w.y, w.w, w.h, 8);
        ctx.fillStyle = '#37474f';
        ctx.fill();
        ctx.strokeStyle = '#ff5252';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      for (const pin of st.pins) {
        ctx.beginPath();
        ctx.arc(pin.x, pin.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#80d8ff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      const trayH = st.trayH || 92;
      const trayYTop = this.h - trayH - 10;
      window.RoboRenderer.roundRectPath(ctx, 12, trayYTop, this.w - 24, trayH, 16);
      ctx.fillStyle = 'rgba(8, 16, 38, 0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.stroke();

      const labelFs = Math.round(12 * Math.min(1.3, st.gearScale || 1));
      for (const g of st.gears) {
        const fill = g.isMotor ? '#00e676' : g.isGoal ? (g.omega !== 0 ? '#ffd600' : '#ff4081') : (g.omega !== 0 ? '#00c8ff' : '#7e57c2');
        const stroke = g.omega !== 0 ? '#ffffff' : '#cfd8dc';
        window.RoboRenderer.drawGearShape(ctx, g.x, g.y, g.r, g.teeth, g.angle, fill, stroke);

        if (g.isMotor || g.isGoal) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${labelFs}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(g.isMotor ? '⚡モーター' : '🌟コア', g.x, g.y + g.r + 18);
        }
      }
    },

    /* P2 #15: 下部プログラミングパネルの実測 offsetHeight を使って盤面領域を計算（iPhone SE 375x667でも重なりゼロ！） */
    getGridMetrics(rows, cols, hasBottomPanel) {
      let bottomReserve = 20;
      if (hasBottomPanel && this.overlay) {
        const panel = this.overlay.querySelector('.interactive-panel');
        bottomReserve = panel ? (panel.offsetHeight + 22) : 185;
      }
      const availH = Math.max(120, this.h - bottomReserve - 8);
      const availW = this.w - 24;
      const cell = Math.max(24, Math.min(Math.floor(availW / cols), Math.floor(availH / rows), 108));
      const gridW = cell * cols;
      const gridH = cell * rows;
      const ox = (this.w - gridW) / 2;
      const oy = hasBottomPanel ? Math.max(6, (availH - gridH) / 2 + 4) : (this.h - gridH) / 2;
      return { cell, ox, oy, gridW, gridH, availH };
    },

    getGridCellCenter(rows, cols, r, c, hasBottomPanel) {
      const m = this.getGridMetrics(rows, cols, hasBottomPanel);
      return { x: m.ox + (c + 0.5) * m.cell, y: m.oy + (r + 0.5) * m.cell, cell: m.cell };
    },

    hitGridCell(rows, cols, x, y, hasBottomPanel) {
      const m = this.getGridMetrics(rows, cols, hasBottomPanel);
      const c = Math.floor((x - m.ox) / m.cell);
      const r = Math.floor((y - m.oy) / m.cell);
      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
      return { r, c };
    },

    drawMazeScene(ctx, st, isProg, t) {
      const map = st.map;
      const m = this.getGridMetrics(map.rows, map.cols, isProg);

      for (let r = 0; r < map.rows; r++) {
        for (let c = 0; c < map.cols; c++) {
          const x = m.ox + c * m.cell;
          const y = m.oy + r * m.cell;
          const tile = map.grid[r][c];
          const rockBroken = isProg && st.brokenRocks && st.brokenRocks.has(`${r},${c}`);

          window.RoboRenderer.roundRectPath(ctx, x + 2, y + 2, m.cell - 4, m.cell - 4, 9);
          ctx.fillStyle = tile === 1 ? '#263238' : 'rgba(25, 52, 104, 0.85)';
          ctx.fill();
          ctx.strokeStyle = tile === 1 ? '#455a64' : 'rgba(128, 216, 255, 0.3)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.font = `${Math.round(m.cell * 0.50)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const cx = x + m.cell / 2;
          const cy = y + m.cell / 2;

          if (tile === 1) {
            ctx.fillText('🧱', cx, cy);
          } else if (tile === 2 && !rockBroken) {
            ctx.fillText('🪨', cx, cy);
          } else if (tile === 3) {
            ctx.fillText(st.keyCollected ? '🔓' : '🚪', cx, cy);
          }
        }
      }

      ctx.font = `${Math.round(m.cell * 0.54)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (map.key && !st.keyCollected) {
        const kp = this.getGridCellCenter(map.rows, map.cols, map.key.r, map.key.c, isProg);
        ctx.fillText('🔑', kp.x, kp.y + Math.sin(t * 4) * 3);
      }
      const gp = this.getGridCellCenter(map.rows, map.cols, map.goal.r, map.goal.c, isProg);
      ctx.fillText('🏁', gp.x, gp.y);

      if (!isProg && st.path.length > 1) {
        ctx.save();
        ctx.strokeStyle = '#ffd600';
        ctx.lineWidth = Math.max(6, m.cell * 0.19);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        st.path.forEach((p, idx) => {
          const pt = this.getGridCellCenter(map.rows, map.cols, p.r, p.c, false);
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      const rPos = isProg ? st.rover : st.roverPos;
      const rp = this.getGridCellCenter(map.rows, map.cols, rPos.r, rPos.c, isProg);
      const roboCfg = window.AdaptiveAI.getCurrentRobot(this.age);
      const roboScale = Math.max(0.18, Math.min(0.40, (m.cell * 0.80) / 185));
      const isMoving = Boolean(isProg ? st.executing : st.running);

      ctx.save();
      ctx.translate(rp.x, rp.y);
      // 選択中のカスタムロボをそのまま操作アイコンとして描画！
      window.RoboRenderer.drawRobot(ctx, 0, 0, roboScale, roboCfg, {
        time: t,
        pose: isMoving ? 'happy' : 'idle',
        jumping: isMoving
      });

      if (isProg) {
        const rotAngles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
        ctx.save();
        ctx.rotate(rotAngles[st.rover.dir]);
        // ロボが向いている進行方向が一目で分かる発光矢印シェブロン
        const tipR = m.cell * 0.46;
        const baseR = m.cell * 0.27;
        const wingW = m.cell * 0.16;
        ctx.fillStyle = '#ffd600';
        ctx.strokeStyle = '#091326';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tipR, 0);
        ctx.lineTo(baseR, -wingW);
        ctx.lineTo(baseR + m.cell * 0.05, 0);
        ctx.lineTo(baseR, wingW);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  };

  /* =========================================================================
   * 物理・図形・迷路ステージ定義（すべてレベル帯別に段階設計＆全マップ可解保証）
   * ========================================================================= */
  function drawSubitizingStars(ctx, count, radius) {
    const cols = Math.min(5, count);
    const rows = Math.ceil(count / 5);
    const gap = Math.min(18, (radius * 1.35) / Math.max(2, cols));
    let drawn = 0;
    for (let r = 0; r < rows; r++) {
      const inRow = Math.min(5, count - drawn);
      const startX = -((inRow - 1) * gap) / 2;
      const y = (r - (rows - 1) / 2) * (gap * 1.05);
      for (let c = 0; c < inRow; c++) {
        window.RoboRenderer.drawStarShape(ctx, startX + c * gap, y, 5, gap * 0.44, gap * 0.21, r === 0 ? '#ffd600' : '#69f0ae');
        drawn++;
      }
    }
  }

  function relaxCircles(nodes, w, h, topPad) {
    for (let iter = 0; iter < 30; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const minD = a.r + b.r + 12;
          if (dist < minD) {
            const push = (minD - dist) * 0.5;
            a.x -= (dx / dist) * push;
            a.y -= (dy / dist) * push;
            b.x += (dx / dist) * push;
            b.y += (dy / dist) * push;
          }
        }
        nodes[i].x = Math.max(nodes[i].r + 12, Math.min(w - nodes[i].r - 12, nodes[i].x));
        nodes[i].y = Math.max(nodes[i].r + topPad, Math.min(h - nodes[i].r - 10, nodes[i].y));
      }
    }
  }

  function createNumberChainOrbs(target, w, areaH) {
    const p1 = 2 + Math.floor(Math.random() * (Math.floor(target / 2) - 1));
    const p2 = target - p1;
    const t1 = 2;
    const t2 = 3;
    const t3 = Math.max(1, target - t1 - t2);
    const extra1 = 1 + Math.floor(Math.random() * (target - 3));
    const extra2 = target - extra1;
    const vals = [p1, p2, t1, t2, t3, extra1, extra2];

    const orbR = w >= 640 ? 40 : 29;
    const orbs = vals.map((v, i) => ({
      val: v,
      x: 48 + ((i * 89) % Math.max(80, w - 96)),
      y: 72 + Math.floor(i / 3) * 68,
      vx: (Math.random() - 0.5) * 42,
      vy: (Math.random() - 0.5) * 42,
      r: orbR
    }));
    relaxCircles(orbs, w, areaH, w >= 640 ? 64 : 52);
    return orbs;
  }

  function updateFloatingOrbs(orbs, w, areaH, dt) {
    for (const o of orbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.x < o.r + 12) { o.x = o.r + 12; o.vx = Math.abs(o.vx); }
      if (o.x > w - o.r - 12) { o.x = w - o.r - 12; o.vx = -Math.abs(o.vx); }
      if (o.y < o.r + 50) { o.y = o.r + 50; o.vy = Math.abs(o.vy); }
      if (o.y > areaH - o.r) { o.y = areaH - o.r; o.vy = -Math.abs(o.vy); }
    }
    for (let i = 0; i < orbs.length; i++) {
      for (let j = i + 1; j < orbs.length; j++) {
        const a = orbs[i], b = orbs[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const minD = a.r + b.r + 6;
        if (d < minD) {
          const nx = dx / d, ny = dy / d;
          const overlap = (minD - d) * 0.5;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          a.vx -= nx * 18; a.vy -= ny * 18;
          b.vx += nx * 18; b.vy += ny * 18;
        }
      }
    }
    for (const o of orbs) {
      const spd = Math.hypot(o.vx, o.vy);
      if (spd > 52) {
        o.vx = (o.vx / spd) * 52;
        o.vy = (o.vy / spd) * 52;
      }
      o.x = Math.max(o.r + 12, Math.min(Math.max(o.r + 12, w - o.r - 12), o.x));
      o.y = Math.max(o.r + 50, Math.min(Math.max(o.r + 50, areaH - o.r), o.y));
    }
  }

  function getBlueprints4() {
    return [
      // Lv1〜2向け（3パーツのやさしい構成・3問）
      {
        name: 'スペースロケット',
        speech: 'パーツを うごかして、スペースロケット を かんせいさせよう！',
        tier: 1,
        parts: [
          { shape: 'tri',    w: 64, h: 52, ox: 0, oy: -54, color: '#ff4081' },
          { shape: 'rect',   w: 62, h: 70, ox: 0, oy: 6,   color: '#eceff1' },
          { shape: 'trap',   w: 84, h: 32, ox: 0, oy: 56,  color: '#ffd600' }
        ]
      },
      {
        name: 'ユーフォー',
        speech: 'パーツを うごかして、ユーフォー を かんせいさせよう！',
        tier: 1,
        parts: [
          { shape: 'semi',   w: 68, h: 42, ox: 0, oy: -24, color: '#80d8ff' },
          { shape: 'oval',   w: 118, h: 40, ox: 0, oy: 12, color: '#b388ff' },
          { shape: 'circle', w: 30, h: 30, ox: 0, oy: 42,  color: '#ffd600' }
        ]
      },
      {
        name: 'はやぶさ シンカンセン',
        speech: 'パーツを うごかして、シンカンセン を かんせいさせよう！',
        tier: 1,
        parts: [
          { shape: 'semi',   w: 76, h: 46, ox: 44,  oy: 4,  color: '#00e676' },
          { shape: 'rect',   w: 94, h: 46, ox: -38, oy: 4,  color: '#eceff1' },
          { shape: 'oval',   w: 110, h: 20, ox: -2, oy: 36, color: '#ff4081' }
        ]
      },
      // Lv3〜5向け（4パーツ構成・4問）
      {
        name: 'しょうぼうしゃ',
        speech: 'パーツを うごかして、しょうぼうしゃ を かんせいさせよう！',
        tier: 2,
        parts: [
          { shape: 'rect',   w: 106, h: 52, ox: -16, oy: 6,  color: '#ff1744' },
          { shape: 'semi',   w: 48,  h: 44, ox: 54,  oy: 10, color: '#ff5252' },
          { shape: 'circle', w: 36,  h: 36, ox: -36, oy: 44, color: '#ffd600' },
          { shape: 'circle', w: 36,  h: 36, ox: 42,  oy: 44, color: '#ffd600' }
        ]
      },
      {
        name: 'ティラノ・メカ',
        speech: 'パーツを うごかして、ティラノ・メカ を かんせいさせよう！',
        tier: 2,
        parts: [
          { shape: 'rect', w: 66, h: 44, ox: 34,  oy: -40, color: '#00e676' },
          { shape: 'oval', w: 86, h: 54, ox: -12, oy: 6,   color: '#00c853' },
          { shape: 'tri',  w: 52, h: 34, ox: -66, oy: 6,   color: '#ffd600' },
          { shape: 'trap', w: 42, h: 40, ox: 4,   oy: 48,  color: '#69f0ae' }
        ]
      },
      {
        name: 'おおがた スペースロケット',
        speech: 'パーツを うごかして、スペースロケット を かんせいさせよう！',
        tier: 2,
        parts: [
          { shape: 'tri',    w: 56, h: 44, ox: 0,  oy: -56, color: '#00e5ff' },
          { shape: 'rect',   w: 56, h: 66, ox: 0,  oy: -2,  color: '#eceff1' },
          { shape: 'trap',   w: 98, h: 28, ox: 0,  oy: 42,  color: '#ff4081' },
          { shape: 'circle', w: 28, h: 28, ox: 0,  oy: -6,  color: '#ffd600' }
        ]
      },
      {
        name: 'ツイン・ユーフォー',
        speech: 'パーツを うごかして、ユーフォー を かんせいさせよう！',
        tier: 2,
        parts: [
          { shape: 'semi',   w: 50,  h: 36, ox: -28, oy: -24, color: '#00e5ff' },
          { shape: 'semi',   w: 50,  h: 36, ox: 28,  oy: -24, color: '#ff80ab' },
          { shape: 'oval',   w: 132, h: 38, ox: 0,   oy: 12,  color: '#7c4dff' },
          { shape: 'trap',   w: 64,  h: 24, ox: 0,   oy: 42,  color: '#ffd600' }
        ]
      },
      // Lv6〜8向け（5パーツ構成・3問）
      {
        name: 'シンカンセン',
        speech: 'パーツを うごかして、シンカンセン を かんせいさせよう！',
        tier: 3,
        parts: [
          { shape: 'semi',   w: 70,  h: 46, ox: 54,  oy: 8,   color: '#00e5ff' },
          { shape: 'rect',   w: 102, h: 46, ox: -28, oy: 8,   color: '#eceff1' },
          { shape: 'trap',   w: 44,  h: 22, ox: -24, oy: -26, color: '#ff4081' },
          { shape: 'circle', w: 34,  h: 34, ox: -48, oy: 42,  color: '#ffd600' },
          { shape: 'circle', w: 34,  h: 34, ox: 36,  oy: 42,  color: '#ffd600' }
        ]
      },
      {
        name: 'はしご しょうぼうしゃ',
        speech: 'パーツを うごかして、しょうぼうしゃ を かんせいさせよう！',
        tier: 3,
        parts: [
          { shape: 'trap',   w: 88,  h: 24, ox: -8,  oy: -30, color: '#cfd8dc' },
          { shape: 'rect',   w: 102, h: 46, ox: -18, oy: 8,   color: '#ff1744' },
          { shape: 'semi',   w: 46,  h: 42, ox: 52,  oy: 10,  color: '#ff5252' },
          { shape: 'circle', w: 34,  h: 34, ox: -40, oy: 44,  color: '#ffd600' },
          { shape: 'circle', w: 34,  h: 34, ox: 40,  oy: 44,  color: '#ffd600' }
        ]
      },
      {
        name: 'スーパー ティラノ・メカ',
        speech: 'パーツを うごかして、ティラノ・メカ を かんせいさせよう！',
        tier: 3,
        parts: [
          { shape: 'tri',  w: 38, h: 30, ox: 34,  oy: -62, color: '#ffd600' },
          { shape: 'rect', w: 62, h: 40, ox: 34,  oy: -30, color: '#00e676' },
          { shape: 'oval', w: 86, h: 52, ox: -10, oy: 10,  color: '#00c853' },
          { shape: 'tri',  w: 48, h: 32, ox: -64, oy: 10,  color: '#ff9100' },
          { shape: 'trap', w: 46, h: 36, ox: 4,   oy: 48,  color: '#69f0ae' }
        ]
      }
    ];
  }

  let _lastBpName4 = '';
  function pickBlueprintByLevel4(level, wave) {
    const all = getBlueprints4();
    const maxTier = level <= 2 ? 2 : 3;
    const pool = all.filter((b) => (level <= 2 ? b.tier <= 2 : level <= 5 ? b.tier >= 1 && b.tier <= maxTier : true));
    // 毎回固定順にならないようレベル＋waveでオフセットし、直前問題と連続しないよう調整
    const startIdx = (wave + level * 2 + Math.floor(Math.random() * pool.length)) % pool.length;
    let picked = pool[startIdx];
    if (pool.length > 1 && picked.name === _lastBpName4) {
      picked = pool[(startIdx + 1) % pool.length];
    }
    _lastBpName4 = picked.name;
    return picked;
  }

  function drawPrimitivePiece(ctx, cx, cy, w, h, shape, fill, stroke, dashed) {
    ctx.save();
    ctx.translate(cx, cy);
    if (dashed) ctx.setLineDash([6, 4]);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;

    ctx.beginPath();
    if (shape === 'circle' || shape === 'oval') {
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === 'tri') {
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
    } else if (shape === 'trap') {
      ctx.moveTo(-w * 0.32, -h / 2);
      ctx.lineTo(w * 0.32, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
    } else if (shape === 'semi') {
      ctx.moveTo(-w / 2, -h / 2);
      ctx.quadraticCurveTo(w * 0.65, -h / 2, w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
    } else {
      window.RoboRenderer.roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function pickGearStageIndex(level, wave) {
    if (level <= 2) return (wave + level - 1) % 4;       // 入門〜初級4面 (0,1,2,3)
    if (level <= 5) return 2 + ((wave + level) % 6);     // 中級6面 (2..7)
    return (wave + level * 2) % 10;                      // 全10面フル活用 (0..9)
  }

  function buildGearPuzzle(w, h, variant) {
    const cx = w * 0.5;
    const gearScale = (w >= 640 && h >= 480) ? Math.min(1.42, (w - 80) / 360, (h - 140) / 380) : 1;
    const trayScale = gearScale > 1 ? Math.min(1.25, gearScale) : 1;
    const trayH = Math.round(92 * trayScale);
    const trayY = h - Math.round(55 * trayScale);
    const cy = gearScale > 1 ? (h - trayH - 16) * 0.5 : (h - 108) * 0.5;

    const layouts = [
      {
        // Stage 0 (入門): 中ギア(32)×2個を繋ぐシンプル回路
        motor: { x: cx - 65, y: cy - 32, r: 34, teeth: 10 },
        goal:  { x: cx + 67, y: cy + 32, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx + 1,  y: cy - 32 },
          { id: 'p2', x: cx + 1,  y: cy + 32 },
          { id: 'p3', x: cx - 65, y: cy + 38 }
        ],
        walls: [],
        trayGears: [
          { r: 32, teeth: 9 },
          { r: 32, teeth: 9 }
        ]
      },
      {
        // Stage 1: 上ルートは壁で行き止まり！下ルートに中ギア(32)×3個を繋ぐ回路
        motor: { x: cx - 98, y: cy - 32, r: 34, teeth: 10 },
        goal:  { x: cx + 98, y: cy + 32, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 32, y: cy - 32 },
          { id: 'p2', x: cx + 32, y: cy - 32 },
          { id: 'p3', x: cx - 32, y: cy + 32 },
          { id: 'p4', x: cx + 32, y: cy + 32 }
        ],
        walls: [{ x: cx + 12, y: cy - 52, w: 40, h: 40 }],
        trayGears: [
          { r: 32, teeth: 9 },
          { r: 32, teeth: 9 },
          { r: 32, teeth: 9 }
        ]
      },
      {
        // Stage 2: 広い隙間は大ギア(42)、次は中ギア(32)を使い分ける回路
        motor: { x: cx - 76, y: cy - 42, r: 34, teeth: 10 },
        goal:  { x: cx + 66, y: cy + 32, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx,      y: cy - 42 },
          { id: 'p2', x: cx,      y: cy + 32 },
          { id: 'p3', x: cx - 72, y: cy + 36 }
        ],
        walls: [{ x: cx - 98, y: cy + 12, w: 46, h: 44 }],
        trayGears: [
          { r: 42, teeth: 12 },
          { r: 32, teeth: 9 },
          { r: 24, teeth: 7 }
        ]
      },
      {
        // Stage 3: 狭い壁の下を小ギア(24)でくぐり抜け、中大ギア(38)へ繋ぐ精密回路
        motor: { x: cx - 94, y: cy - 20, r: 34, teeth: 10 },
        goal:  { x: cx + 26, y: cy + 52, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 36, y: cy - 20 },
          { id: 'p2', x: cx + 26, y: cy - 20 },
          { id: 'p3', x: cx - 36, y: cy + 52 }
        ],
        walls: [{ x: cx - 64, y: cy - 76, w: 56, h: 28 }],
        trayGears: [
          { r: 24, teeth: 7 },
          { r: 38, teeth: 11 },
          { r: 42, teeth: 12 }
        ]
      },
      {
        // Stage 4 (上級 Z字回路): 大(42)→小(24)→中(32)の3段変速回路
        motor: { x: cx - 104, y: cy - 38, r: 34, teeth: 10 },
        goal:  { x: cx + 104, y: cy + 18, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 28, y: cy - 38 },
          { id: 'p2', x: cx + 38, y: cy - 38 },
          { id: 'p3', x: cx + 38, y: cy + 18 }
        ],
        walls: [{ x: cx - 80, y: cy + 12, w: 52, h: 34 }],
        trayGears: [
          { r: 42, teeth: 12 },
          { r: 24, teeth: 7 },
          { r: 32, teeth: 9 }
        ]
      },
      {
        // Stage 5 (中級・逆L字壁迂回): 下の壁を避けて中ギア(32)×3個を上ルートへ繋ぐ
        motor: { x: cx - 98, y: cy + 32, r: 34, teeth: 10 },
        goal:  { x: cx + 98, y: cy - 32, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 32, y: cy + 32 },
          { id: 'p2', x: cx - 32, y: cy - 32 },
          { id: 'p3', x: cx + 32, y: cy - 32 },
          { id: 'p4', x: cx + 32, y: cy + 32 }
        ],
        walls: [{ x: cx + 12, y: cy + 12, w: 40, h: 40 }],
        trayGears: [
          { r: 32, teeth: 9 },
          { r: 32, teeth: 9 },
          { r: 32, teeth: 9 }
        ]
      },
      {
        // Stage 6 (中級・天井制限ストレート): 大ギア(42)→小ギア(24)で天井壁をくぐる2枚回路
        motor: { x: cx - 102, y: cy, r: 34, teeth: 10 },
        goal:  { x: cx + 98,  y: cy, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 26, y: cy },
          { id: 'p2', x: cx + 40, y: cy },
          { id: 'p3', x: cx - 26, y: cy - 68 }
        ],
        walls: [{ x: cx + 22, y: cy - 58, w: 36, h: 28 }],
        trayGears: [
          { r: 42, teeth: 12 },
          { r: 24, teeth: 7 },
          { r: 32, teeth: 9 }
        ]
      },
      {
        // Stage 7 (中級・縦S字大中小): 小(24)→大(42)→小(24)の3枚変速回路
        motor: { x: cx - 94, y: cy - 42, r: 34, teeth: 10 },
        goal:  { x: cx + 88, y: cy + 24, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 36, y: cy - 42 },
          { id: 'p2', x: cx - 36, y: cy + 24 },
          { id: 'p3', x: cx + 30, y: cy + 24 },
          { id: 'p4', x: cx + 30, y: cy - 42 }
        ],
        walls: [{ x: cx + 10, y: cy - 62, w: 40, h: 40 }],
        trayGears: [
          { r: 24, teeth: 7 },
          { r: 42, teeth: 12 },
          { r: 24, teeth: 7 }
        ]
      },
      {
        // Stage 8 (上級・斜めブリッジ): 中大(38)×2枚で斜めギャップを繋ぐ精密回路
        motor: { x: cx - 92, y: cy - 40, r: 34, teeth: 10 },
        goal:  { x: cx + 92, y: cy + 24, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 20, y: cy - 40 },
          { id: 'p2', x: cx + 20, y: cy + 24 },
          { id: 'p3', x: cx - 88, y: cy + 32 }
        ],
        walls: [{ x: cx - 108, y: cy + 14, w: 40, h: 36 }],
        trayGears: [
          { r: 38, teeth: 11 },
          { r: 38, teeth: 11 },
          { r: 24, teeth: 7 }
        ]
      },
      {
        // Stage 9 (マスター・斜め3段変速): 中(32)→中大(38)→小(24)の3枚マスター回路（ダミー大42付）
        motor: { x: cx - 106, y: cy + 32, r: 34, teeth: 10 },
        goal:  { x: cx + 108, y: cy - 32, r: 34, teeth: 10 },
        pins: [
          { id: 'p1', x: cx - 40, y: cy + 32 },
          { id: 'p2', x: cx - 12, y: cy - 32 },
          { id: 'p3', x: cx + 50, y: cy - 32 },
          { id: 'p4', x: cx + 30, y: cy + 32 }
        ],
        walls: [{ x: cx + 10, y: cy + 14, w: 42, h: 36 }],
        trayGears: [
          { r: 32, teeth: 9 },
          { r: 38, teeth: 11 },
          { r: 24, teeth: 7 },
          { r: 42, teeth: 12 }
        ]
      }
    ];

    const spec = layouts[variant % layouts.length];
    const sx = (x) => cx + (x - cx) * gearScale;
    const sy = (y) => cy + (y - cy) * gearScale;
    const motorGear = { id: 'motor', x: sx(spec.motor.x), y: sy(spec.motor.y), r: Math.round(spec.motor.r * gearScale), teeth: spec.motor.teeth, fixed: true, isMotor: true, angle: 0, omega: 2.2 };
    const goalGear  = { id: 'goal',  x: sx(spec.goal.x),  y: sy(spec.goal.y),  r: Math.round(spec.goal.r * gearScale),  teeth: spec.goal.teeth,  fixed: true, isGoal: true,  angle: 0, omega: 0 };
    const scaledPins = spec.pins.map((p) => ({ id: p.id, x: sx(p.x), y: sy(p.y) }));
    const scaledWalls = spec.walls.map((wl) => ({
      x: sx(wl.x), y: sy(wl.y), w: wl.w * gearScale, h: wl.h * gearScale
    }));

    const spanW = gearScale > 1 ? Math.min(w - 60, 560) : (w - 60);
    const startX = (w - spanW) * 0.5;
    const spacing = spanW / spec.trayGears.length;
    const movable = spec.trayGears.map((tg, i) => {
      const gx = startX + spacing * (i + 0.5);
      return {
        id: `g${i}`,
        x: gx, y: trayY,
        homeX: gx, homeY: trayY,
        r: Math.round(tg.r * gearScale), teeth: tg.teeth,
        fixed: false,
        pinId: null,
        angle: 0,
        omega: 0
      };
    });

    return {
      gears: [motorGear, goalGear, ...movable],
      movable,
      motorGear,
      goalGear,
      pins: scaledPins,
      walls: scaledWalls,
      gearScale,
      trayH
    };
  }

  function recomputeGearNetwork(st) {
    for (const g of st.gears) {
      if (!g.isMotor) g.omega = 0;
    }
    const active = st.gears.filter((g) => g.fixed || g.pinId !== null);
    const queue = [st.motorGear];
    const visited = new Set([st.motorGear]);
    const tol = 6 * (st.gearScale || 1);

    while (queue.length > 0) {
      const cur = queue.shift();
      for (const other of active) {
        if (visited.has(other)) continue;
        const dist = Math.hypot(other.x - cur.x, other.y - cur.y);
        const ideal = cur.r + other.r;
        if (Math.abs(dist - ideal) <= tol) {
          other.omega = -cur.omega * (cur.r / other.r);
          visited.add(other);
          queue.push(other);
        }
      }
    }
  }

  function circleIntersectsRect(cx, cy, r, rect) {
    const nearX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const nearY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    return Math.hypot(cx - nearX, cy - nearY) < r;
  }

  function pickMaze4Index(level, wave) {
    if (level <= 2) {
      const easy = [0, 1, 2, 6, 7];
      return easy[(wave + level - 1) % easy.length];
    }
    if (level <= 5) return 2 + ((wave + level) % 8);
    return (wave + level * 2) % 12;
  }

  /* P0 #1: 全12マップが「一筆書き単純経路」でも確実にクリア可能な設計！ */
  function buildMazeMap4(variant) {
    const maps = [
      {
        // 0: 4x4 カギなし入門
        rows: 4, cols: 4, hasKey: false,
        start: { r: 0, c: 0 }, goal: { r: 3, c: 3 },
        grid: [
          [0, 0, 1, 0],
          [1, 0, 0, 0],
          [0, 1, 1, 0],
          [0, 0, 0, 0]
        ]
      },
      {
        // 1: 4x4 カギあり
        rows: 4, cols: 4, hasKey: true,
        start: { r: 0, c: 0 }, key: { r: 0, c: 2 }, goal: { r: 3, c: 3 },
        grid: [
          [0, 0, 0, 0],
          [1, 1, 0, 1],
          [0, 0, 0, 3],
          [0, 1, 1, 0]
        ]
      },
      {
        // 2: 4x4 カギなし大回り
        rows: 4, cols: 4, hasKey: false,
        start: { r: 0, c: 0 }, goal: { r: 3, c: 0 },
        grid: [
          [0, 0, 0, 0],
          [1, 1, 1, 0],
          [0, 0, 0, 0],
          [0, 1, 1, 1]
        ]
      },
      {
        // 3: 5x5 カギあり
        rows: 5, cols: 5, hasKey: true,
        start: { r: 0, c: 0 }, key: { r: 2, c: 1 }, goal: { r: 4, c: 4 },
        grid: [
          [0, 0, 1, 0, 0],
          [0, 1, 1, 0, 1],
          [0, 0, 0, 0, 3],
          [0, 1, 1, 1, 0],
          [0, 0, 0, 1, 0]
        ]
      },
      {
        // 4: 5x5 カギなし迷路
        rows: 5, cols: 5, hasKey: false,
        start: { r: 2, c: 0 }, goal: { r: 2, c: 4 },
        grid: [
          [0, 0, 0, 0, 0],
          [0, 1, 1, 1, 0],
          [0, 1, 0, 0, 0],
          [0, 1, 0, 1, 1],
          [0, 0, 0, 0, 0]
        ]
      },
      {
        // 5: 5x5 カギあり応用
        rows: 5, cols: 5, hasKey: true,
        start: { r: 0, c: 2 }, key: { r: 2, c: 0 }, goal: { r: 4, c: 2 },
        grid: [
          [0, 0, 0, 1, 0],
          [0, 1, 1, 1, 0],
          [0, 0, 0, 0, 0],
          [1, 1, 3, 1, 1],
          [0, 0, 0, 0, 0]
        ]
      },
      {
        // 6: 4x4 カギなし ジグザグ登り
        rows: 4, cols: 4, hasKey: false,
        start: { r: 3, c: 0 }, goal: { r: 0, c: 3 },
        grid: [
          [0, 0, 0, 0],
          [0, 1, 1, 1],
          [0, 0, 0, 0],
          [0, 1, 1, 0]
        ]
      },
      {
        // 7: 4x4 カギあり 右下スタート
        rows: 4, cols: 4, hasKey: true,
        start: { r: 3, c: 3 }, key: { r: 1, c: 3 }, goal: { r: 0, c: 0 },
        grid: [
          [0, 1, 0, 0],
          [3, 0, 0, 0],
          [1, 1, 1, 0],
          [0, 0, 0, 0]
        ]
      },
      {
        // 8: 5x5 カギなし うずまき迷路
        rows: 5, cols: 5, hasKey: false,
        start: { r: 0, c: 0 }, goal: { r: 2, c: 2 },
        grid: [
          [0, 0, 0, 0, 0],
          [1, 1, 1, 1, 0],
          [0, 0, 0, 1, 0],
          [0, 1, 1, 1, 0],
          [0, 0, 0, 0, 0]
        ]
      },
      {
        // 9: 5x5 カギあり 下回りルート
        rows: 5, cols: 5, hasKey: true,
        start: { r: 0, c: 4 }, key: { r: 4, c: 4 }, goal: { r: 2, c: 0 },
        grid: [
          [0, 0, 0, 0, 0],
          [1, 1, 1, 1, 0],
          [0, 1, 0, 0, 0],
          [0, 1, 0, 1, 0],
          [0, 3, 0, 0, 0]
        ]
      },
      {
        // 10: 5x5 カギあり 中央トビラ突破
        rows: 5, cols: 5, hasKey: true,
        start: { r: 4, c: 0 }, key: { r: 0, c: 0 }, goal: { r: 4, c: 4 },
        grid: [
          [0, 0, 0, 1, 0],
          [0, 1, 0, 1, 0],
          [0, 1, 3, 0, 0],
          [0, 1, 1, 1, 0],
          [0, 0, 0, 1, 0]
        ]
      },
      {
        // 11: 5x5 カギあり S字大冒険
        rows: 5, cols: 5, hasKey: true,
        start: { r: 0, c: 0 }, key: { r: 0, c: 4 }, goal: { r: 4, c: 4 },
        grid: [
          [0, 0, 0, 0, 0],
          [1, 1, 1, 1, 0],
          [0, 0, 3, 0, 0],
          [0, 1, 1, 1, 1],
          [0, 0, 0, 0, 0]
        ]
      }
    ];
    return maps[variant % maps.length];
  }

  function pickProg7Index(level, wave) {
    if (level <= 2) {
      const easy = [0, 1, 2, 6, 7];
      return easy[(wave + level - 1) % easy.length];
    }
    if (level <= 5) return 2 + ((wave + level) % 8);
    return (wave + level * 2) % 12;
  }

  /* P0 #2: 全12マップが回数修飾ループ(×2〜×4)でスマートに上限12以内（1〜9スロット）で解ける！ */
  function buildProgMap7(variant) {
    // 0: 通路, 1: 壁🧱, 2: ドリルで壊せる岩🪨, dir: 0上 1右 2下 3左
    const maps = [
      {
        // 0: 直進3マス
        rows: 4, cols: 4,
        start: { r: 2, c: 0, dir: 1 }, goal: { r: 2, c: 3 },
        grid: [
          [1, 1, 1, 1],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [1, 1, 1, 1]
        ]
      },
      {
        // 1: L字カーブ
        rows: 4, cols: 4,
        start: { r: 0, c: 0, dir: 1 }, goal: { r: 2, c: 2 },
        grid: [
          [0, 0, 0, 1],
          [1, 1, 0, 1],
          [1, 0, 0, 0],
          [1, 1, 1, 1]
        ]
      },
      {
        // 2: ドリル入門
        rows: 4, cols: 4,
        start: { r: 1, c: 0, dir: 1 }, goal: { r: 1, c: 3 },
        grid: [
          [1, 1, 1, 1],
          [0, 2, 0, 0],
          [1, 1, 1, 1],
          [1, 1, 1, 1]
        ]
      },
      {
        // 3: 階段ルート
        rows: 5, cols: 5,
        start: { r: 4, c: 0, dir: 0 }, goal: { r: 1, c: 3 },
        grid: [
          [1, 1, 1, 1, 1],
          [1, 0, 0, 0, 1],
          [0, 0, 1, 1, 1],
          [0, 1, 1, 1, 1],
          [0, 1, 1, 1, 1]
        ]
      },
      {
        // 4: ドリル＋S字ルート
        rows: 5, cols: 5,
        start: { r: 0, c: 0, dir: 2 }, goal: { r: 3, c: 4 },
        grid: [
          [0, 1, 0, 0, 0],
          [0, 1, 0, 1, 0],
          [0, 2, 0, 1, 0],
          [1, 1, 0, 0, 0],
          [1, 1, 1, 1, 1]
        ]
      },
      {
        // 5: 上級ドリル突破
        rows: 5, cols: 5,
        start: { r: 2, c: 0, dir: 1 }, goal: { r: 0, c: 4 },
        grid: [
          [1, 1, 0, 2, 0],
          [1, 1, 0, 1, 1],
          [0, 0, 0, 1, 1],
          [1, 1, 1, 1, 1],
          [1, 1, 1, 1, 1]
        ]
      },
      {
        // 6: 逆L字カーブ（右折練習）
        rows: 4, cols: 4,
        start: { r: 3, c: 3, dir: 3 }, goal: { r: 0, c: 1 },
        grid: [
          [1, 0, 1, 1],
          [1, 0, 1, 1],
          [1, 0, 1, 1],
          [1, 0, 0, 0]
        ]
      },
      {
        // 7: 2連ドリル突破
        rows: 4, cols: 4,
        start: { r: 2, c: 0, dir: 1 }, goal: { r: 2, c: 3 },
        grid: [
          [1, 1, 1, 1],
          [1, 1, 1, 1],
          [0, 2, 2, 0],
          [1, 1, 1, 1]
        ]
      },
      {
        // 8: コの字ループ圧縮大回り（F×3 -> R -> F×3 -> R -> F×3 = 5スロット）
        rows: 5, cols: 5,
        start: { r: 3, c: 0, dir: 0 }, goal: { r: 3, c: 3 },
        grid: [
          [0, 0, 0, 0, 1],
          [0, 1, 1, 0, 1],
          [0, 1, 1, 0, 1],
          [0, 1, 1, 0, 1],
          [1, 1, 1, 1, 1]
        ]
      },
      {
        // 9: ドリル＋コの字ターン（6スロット）
        rows: 5, cols: 5,
        start: { r: 0, c: 0, dir: 1 }, goal: { r: 3, c: 0 },
        grid: [
          [0, 2, 0, 0, 1],
          [1, 1, 1, 0, 1],
          [1, 1, 1, 0, 1],
          [0, 0, 0, 0, 1],
          [1, 1, 1, 1, 1]
        ]
      },
      {
        // 10: ジグザグ岩くだき（8スロット）
        rows: 5, cols: 5,
        start: { r: 4, c: 0, dir: 0 }, goal: { r: 0, c: 4 },
        grid: [
          [1, 1, 0, 0, 0],
          [1, 1, 0, 1, 1],
          [0, 2, 0, 1, 1],
          [0, 1, 1, 1, 1],
          [0, 1, 1, 1, 1]
        ]
      },
      {
        // 11: 2連岩マスター迷宮（9スロット）
        rows: 5, cols: 5,
        start: { r: 4, c: 4, dir: 0 }, goal: { r: 0, c: 0 },
        grid: [
          [0, 0, 0, 1, 1],
          [1, 1, 2, 1, 1],
          [1, 1, 0, 2, 0],
          [1, 1, 1, 1, 0],
          [1, 1, 1, 1, 0]
        ]
      }
    ];
    return maps[variant % maps.length];
  }

  /* =========================================================================
   * 4. ことば・ブラスター 問題バンク＆配置ヘルパー
   * ========================================================================= */
  const HIRAGANA_WORDS_4 = [
    { word: 'りんご',   emoji: '🍎' }, { word: 'いぬ',     emoji: '🐶' }, { word: 'ねこ',     emoji: '🐱' },
    { word: 'くま',     emoji: '🐻' }, { word: 'とり',     emoji: '🐦' }, { word: 'さかな',   emoji: '🐟' },
    { word: 'くるま',   emoji: '🚗' }, { word: 'でんしゃ', emoji: '🚃' }, { word: 'ほし',     emoji: '⭐' },
    { word: 'たいよう', emoji: '☀️' }, { word: 'いちご',   emoji: '🍓' }, { word: 'すいか',   emoji: '🍉' },
    { word: 'めろん',   emoji: '🍈' }, { word: 'ばなな',   emoji: '🍌' }, { word: 'ぞう',     emoji: '🐘' },
    { word: 'かえる',   emoji: '🐸' }, { word: 'うさぎ',   emoji: '🐰' }, { word: 'かめ',     emoji: '🐢' },
    { word: 'きつね',   emoji: '🦊' }, { word: 'くじら',   emoji: '🐳' }, { word: 'はち',     emoji: '🐝' },
    { word: 'ちょう',   emoji: '🦋' }, { word: 'ひまわり', emoji: '🌻' }, { word: 'かさ',     emoji: '☂️' },
    { word: 'ふうせん', emoji: '🎈' }, { word: 'おにぎり', emoji: '🍙' }, { word: 'あひる',   emoji: '🦆' },
    { word: 'とら',     emoji: '🐯' }, { word: 'たこ',     emoji: '🐙' }, { word: 'きのこ',   emoji: '🍄' }
  ];

  const HIRAGANA_CONFUSABLES = {
    'あ': ['お', 'ぬ', 'め'], 'い': ['り', 'こ', 'し'], 'う': ['つ', 'ら', 'え'],
    'か': ['が', 'や', 'た'], 'き': ['さ', 'ち', 'ぎ'], 'く': ['へ', 'し', 'て'],
    'け': ['は', 'に', 'た'], 'こ': ['い', 'に', 'た'], 'さ': ['き', 'ち', 'ら'],
    'し': ['つ', 'ん', 'い'], 'す': ['む', 'ま', 'あ'], 'せ': ['さ', 'そ', 'も'],
    'そ': ['ろ', 'る', 'て'], 'た': ['な', 'に', 'だ'], 'ち': ['ら', 'さ', 'ろ'],
    'つ': ['し', 'う', 'て'], 'て': ['そ', 'と', 'で'], 'と': ['そ', 'こ', 'ど'],
    'な': ['た', 'は', 'ま'], 'に': ['こ', 'た', 'は'], 'ぬ': ['め', 'ね', 'あ'],
    'ね': ['れ', 'わ', 'ぬ'], 'の': ['め', 'あ', 'お'], 'は': ['ほ', 'ば', 'ま'],
    'ひ': ['ぴ', 'び', 'し'], 'ふ': ['ぷ', 'ぶ', 'ら'], 'ほ': ['は', 'ま', 'ぼ'],
    'ま': ['ほ', 'は', 'よ'], 'み': ['す', 'む', 'あ'], 'む': ['す', 'み', 'ま'],
    'め': ['ぬ', 'の', 'あ'], 'も': ['ま', 'し', 'て'], 'や': ['ゆ', 'か', 'ら'],
    'ゆ': ['や', 'よ', 'ぬ'], 'よ': ['ま', 'は', 'な'], 'ら': ['ち', 'ろ', 'る'],
    'り': ['い', 'け', 'ん'], 'る': ['ろ', 'そ', 'ら'], 'れ': ['ね', 'わ', 'ん'],
    'ろ': ['る', 'そ', 'ち'], 'わ': ['ね', 'れ', 'は'], 'ん': ['そ', 'え', 'り']
  };
  const HIRAGANA_FALLBACK_POOL = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん'.split('');

  const KANJI_BANK_7 = [
    // Tier 1: 小学1年 きほん (18)
    { tier: 1, k: '山', yomi: 'やま', emoji: '⛰️', clue: 'たかい やまのぼり', wrongYomi: ['かわ', 'うみ', 'もり'], wrongKanji: ['川', '岩', '出'] },
    { tier: 1, k: '川', yomi: 'かわ', emoji: '🏞️', clue: 'みずが ながれる', wrongYomi: ['やま', 'いけ', 'うみ'], wrongKanji: ['山', '水', '三'] },
    { tier: 1, k: '火', yomi: 'ひ', emoji: '🔥', clue: 'あつく もえる', wrongYomi: ['みず', 'き', 'つち'], wrongKanji: ['水', '木', '大'] },
    { tier: 1, k: '水', yomi: 'みず', emoji: '💧', clue: 'つめたくて おいしい', wrongYomi: ['ひ', 'き', 'かぜ'], wrongKanji: ['火', '木', '氷'] },
    { tier: 1, k: '木', yomi: 'き', emoji: '🌳', clue: 'もりにある おおきな', wrongYomi: ['もり', 'はやし', 'はな'], wrongKanji: ['本', '林', '大'] },
    { tier: 1, k: '日', yomi: 'ひ', emoji: '☀️', clue: 'おひさまの ひかり', wrongYomi: ['つき', 'ほし', 'そら'], wrongKanji: ['月', '目', '白'] },
    { tier: 1, k: '月', yomi: 'つき', emoji: '🌙', clue: 'よぞらに うかぶ', wrongYomi: ['ほし', 'ひ', 'かぜ'], wrongKanji: ['日', '明', '青'] },
    { tier: 1, k: '大', yomi: 'おおきい', emoji: '🐘', clue: 'ちいさいの はんたい', wrongYomi: ['ちいさい', 'ながい', 'たかい'], wrongKanji: ['小', '犬', '太'] },
    { tier: 1, k: '小', yomi: 'ちいさい', emoji: '🐭', clue: 'おおきいの はんたい', wrongYomi: ['おおきい', 'みじかい', 'ひくい'], wrongKanji: ['大', '少', '川'] },
    { tier: 1, k: '人', yomi: 'ひと', emoji: '🧑', clue: 'みんな なかよし', wrongYomi: ['いぬ', 'ねこ', 'とり'], wrongKanji: ['入', '八', '大'] },
    { tier: 1, k: '口', yomi: 'くち', emoji: '👄', clue: 'ごはんを たべる', wrongYomi: ['め', 'みみ', 'て'], wrongKanji: ['目', '日', '田'] },
    { tier: 1, k: '目', yomi: 'め', emoji: '👀', clue: 'よく みえるよ', wrongYomi: ['くち', 'みみ', 'はな'], wrongKanji: ['日', '口', '見'] },
    { tier: 1, k: '耳', yomi: 'みみ', emoji: '👂', clue: 'おとを きくよ', wrongYomi: ['め', 'て', 'くち'], wrongKanji: ['目', '手', '足'] },
    { tier: 1, k: '手', yomi: 'て', emoji: '✋', clue: 'ボールを つかむ', wrongYomi: ['あし', 'みみ', 'あたま'], wrongKanji: ['足', '毛', '気'] },
    { tier: 1, k: '足', yomi: 'あし', emoji: '🦶', clue: 'はやく はしる', wrongYomi: ['て', 'め', 'くち'], wrongKanji: ['手', '走', '立'] },
    { tier: 1, k: '犬', yomi: 'いぬ', emoji: '🐶', clue: 'わんわん ほえる', wrongYomi: ['ねこ', 'とり', 'くま'], wrongKanji: ['大', '太', '虫'] },
    { tier: 1, k: '虫', yomi: 'むし', emoji: '🐞', clue: 'かぶとむし や てんとう', wrongYomi: ['とり', 'さかな', 'かえる'], wrongKanji: ['中', '風', '蛇'] },
    { tier: 1, k: '花', yomi: 'はな', emoji: '🌸', clue: 'きれいに さいた', wrongYomi: ['くさ', 'き', 'もり'], wrongKanji: ['草', '茶', '林'] },

    // Tier 2: 小学1年 おうよう (15)
    { tier: 2, k: '空', yomi: 'そら', emoji: '🌤️', clue: 'あおい うちゅうへ', wrongYomi: ['くも', 'うみ', 'かぜ'], wrongKanji: ['天', '星', '雲'] },
    { tier: 2, k: '雨', yomi: 'あめ', emoji: '🌧️', clue: 'かさを さす ひ', wrongYomi: ['ゆき', 'かぜ', 'くも'], wrongKanji: ['雪', '電', '雲'] },
    { tier: 2, k: '天', yomi: 'てん', emoji: '☁️', clue: 'てんき が いい', wrongYomi: ['そら', 'ち', 'ほし'], wrongKanji: ['大', '夫', '空'] },
    { tier: 2, k: '気', yomi: 'き', emoji: '⚡', clue: 'げんき・でんき', wrongYomi: ['ちから', 'こころ', 'かぜ'], wrongKanji: ['汽', '風', '空'] },
    { tier: 2, k: '森', yomi: 'もり', emoji: '🌲', clue: 'きが たくさん', wrongYomi: ['はやし', 'やま', 'はな'], wrongKanji: ['林', '木', '本'] },
    { tier: 2, k: '林', yomi: 'はやし', emoji: '🌴', clue: 'きが 2つ ならぶ', wrongYomi: ['もり', 'き', 'くさ'], wrongKanji: ['森', '木', '村'] },
    { tier: 2, k: '石', yomi: 'いし', emoji: '🪨', clue: 'かたい ころころ', wrongYomi: ['いわ', 'つち', 'すな'], wrongKanji: ['右', '岩', '名'] },
    { tier: 2, k: '竹', yomi: 'たけ', emoji: '🎋', clue: 'たけうま・たなばた', wrongYomi: ['くさ', 'まつ', 'き'], wrongKanji: ['林', '草', '行'] },
    { tier: 2, k: '田', yomi: 'た', emoji: '🌾', clue: 'おこめの たんぼ', wrongYomi: ['はたけ', 'やま', 'かわ'], wrongKanji: ['日', '目', '由'] },
    { tier: 2, k: '土', yomi: 'つち', emoji: '🌱', clue: 'どようび の かんじ', wrongYomi: ['いし', 'みず', 'ひ'], wrongKanji: ['士', '工', '上'] },
    { tier: 2, k: '金', yomi: 'きん', emoji: '🥇', clue: 'ピカピカ きんメダル', wrongYomi: ['ぎん', 'どう', 'てつ'], wrongKanji: ['全', '玉', '王'] },
    { tier: 2, k: '車', yomi: 'くるま', emoji: '🚗', clue: 'タイヤで はしる', wrongYomi: ['でんしゃ', 'ふね', 'ひこうき'], wrongKanji: ['東', '重', '輪'] },
    { tier: 2, k: '音', yomi: 'おと', emoji: '🎵', clue: 'おんがく を きく', wrongYomi: ['こえ', 'うた', 'ひかり'], wrongKanji: ['立', '暗', '日'] },
    { tier: 2, k: '赤', yomi: 'あか', emoji: '🍓', clue: 'トマトの いろ', wrongYomi: ['あお', 'しろ', 'きいろ'], wrongKanji: ['青', '黒', '走'] },
    { tier: 2, k: '青', yomi: 'あお', emoji: '🐳', clue: 'うみの いろ', wrongYomi: ['あか', 'みどり', 'しろ'], wrongKanji: ['赤', '春', '星'] },

    // Tier 3: 小学2年 チャレンジ (15)
    { tier: 3, k: '星', yomi: 'ほし', emoji: '⭐', clue: 'よぞらに キラキラ', wrongYomi: ['つき', 'ひ', 'そら'], wrongKanji: ['日', '生', '青'] },
    { tier: 3, k: '海', yomi: 'うみ', emoji: '🌊', clue: 'ひろい あおい', wrongYomi: ['かわ', 'いけ', 'やま'], wrongKanji: ['毎', '水', '池'] },
    { tier: 3, k: '風', yomi: 'かぜ', emoji: '🍃', clue: 'ビューッと ふく', wrongYomi: ['あめ', 'くも', 'かみなり'], wrongKanji: ['嵐', '虫', '気'] },
    { tier: 3, k: '電', yomi: 'でん', emoji: '🔋', clue: 'でんしゃ・でんき', wrongYomi: ['かみなり', 'ひかり', 'ほし'], wrongKanji: ['雷', '雨', '雲'] },
    { tier: 3, k: '雪', yomi: 'ゆき', emoji: '⛄', clue: 'しろくて つめたい', wrongYomi: ['あめ', 'こおり', 'くも'], wrongKanji: ['雨', '雲', '電'] },
    { tier: 3, k: '光', yomi: 'ひかり', emoji: '✨', clue: 'ピカッと まぶしい', wrongYomi: ['かげ', 'おと', 'ほし'], wrongKanji: ['先', '星', '日'] },
    { tier: 3, k: '鳥', yomi: 'とり', emoji: '🦅', clue: 'そらを とぶ', wrongYomi: ['むし', 'さかな', 'いぬ'], wrongKanji: ['鳴', '島', '馬'] },
    { tier: 3, k: '魚', yomi: 'さかな', emoji: '🐟', clue: 'うみを およぐ', wrongYomi: ['とり', 'かい', 'かめ'], wrongKanji: ['角', '羊', '虫'] },
    { tier: 3, k: '春', yomi: 'はる', emoji: '🌷', clue: 'さくらが さく', wrongYomi: ['なつ', 'あき', 'ふゆ'], wrongKanji: ['青', '夏', '秋'] },
    { tier: 3, k: '夏', yomi: 'なつ', emoji: '🌻', clue: 'あつい きせつ', wrongYomi: ['はる', 'あき', 'ふゆ'], wrongKanji: ['春', '冬', '秋'] },
    { tier: 3, k: '秋', yomi: 'あき', emoji: '🍁', clue: 'もみじが きれい', wrongYomi: ['はる', 'なつ', 'ふゆ'], wrongKanji: ['春', '冬', '夏'] },
    { tier: 3, k: '冬', yomi: 'ふゆ', emoji: '❄️', clue: 'ゆきが ふる', wrongYomi: ['なつ', 'はる', 'あき'], wrongKanji: ['夏', '秋', '寒'] },
    { tier: 3, k: '心', yomi: 'こころ', emoji: '💖', clue: 'やさしい きもち', wrongYomi: ['あたま', 'からだ', 'ちから'], wrongKanji: ['必', '思', '火'] },
    { tier: 3, k: '力', yomi: 'ちから', emoji: '💪', clue: 'つよい パワー', wrongYomi: ['はやさ', 'おもさ', 'こころ'], wrongKanji: ['刀', '九', '男'] },
    { tier: 3, k: '友', yomi: 'とも', emoji: '🤝', clue: 'なかよし ともだち', wrongYomi: ['かぞく', 'せんせい', 'ひとり'], wrongKanji: ['反', '右', '左'] }
  ];

  const KANJI_YOMI_POOL = KANJI_BANK_7.map((x) => x.yomi);
  const KANJI_CHAR_POOL = KANJI_BANK_7.map((x) => x.k);

  const KANJI_PAIRS_7 = [
    // はんたいご (8)
    { id: 'opp_dai',   emoji: '🐘', bigText: '大 ↔ ？', subLabel: 'はんたいの かんじは？', prompt: '【大】の はんたいの かんじを タッチ！', speech: 'おおきいの はんたいの かんじを タッチ！', ans: '小', wrongs: ['中', '太', '少'] },
    { id: 'opp_ue',    emoji: '⬆️', bigText: '上 ↔ ？', subLabel: 'はんたいの かんじは？', prompt: '【上】の はんたいの かんじを タッチ！', speech: 'うえの はんたいの かんじを タッチ！', ans: '下', wrongs: ['中', '右', '左'] },
    { id: 'opp_migi',  emoji: '➡️', bigText: '右 ↔ ？', subLabel: 'はんたいの かんじは？', prompt: '【右】の はんたいの かんじを タッチ！', speech: 'みぎの はんたいの かんじを タッチ！', ans: '左', wrongs: ['上', '下', '石'] },
    { id: 'opp_otoko', emoji: '👦', bigText: '男 ↔ ？', subLabel: 'はんたいの かんじは？', prompt: '【男】の はんたいの かんじを タッチ！', speech: 'おとこの はんたいの かんじを タッチ！', ans: '女', wrongs: ['子', '母', '人'] },
    { id: 'opp_haru',  emoji: '🌸', bigText: '春 ↔ ？', subLabel: 'はるの はんたいの きせつは？', prompt: '【春】の はんたいの きせつは？', speech: 'はるの はんたいの きせつを タッチ！', ans: '秋', wrongs: ['冬', '夏', '朝'] },
    { id: 'opp_natsu', emoji: '🌻', bigText: '夏 ↔ ？', subLabel: 'あついの はんたいは？', prompt: '【夏】の はんたいの きせつは？', speech: 'なつの はんたいの きせつを タッチ！', ans: '冬', wrongs: ['秋', '春', '夜'] },
    { id: 'opp_shiro', emoji: '⬜', bigText: '白 ↔ ？', subLabel: 'はんたいの いろは？', prompt: '【白】の はんたいの いろを タッチ！', speech: 'しろの はんたいの かんじを タッチ！', ans: '黒', wrongs: ['赤', '青', '黄'] },
    { id: 'opp_hiru',  emoji: '☀️', bigText: '昼 ↔ ？', subLabel: 'はんたいの じかんは？', prompt: '【昼】の はんたいの かんじは？', speech: 'ひるの はんたいの かんじを タッチ！', ans: '夜', wrongs: ['朝', '夕', '月'] },
    // じゅくご穴埋め (8)
    { id: 'juku_den',  emoji: '🚃', bigText: '電 ＋ ？', subLabel: '「でんしゃ」になる かんじは？', prompt: '「でんしゃ」の ？ の かんじを タッチ！', speech: 'でんしゃ に なる かんじを タッチ！', ans: '車', wrongs: ['輪', '道', '駅'] },
    { id: 'juku_kaz',  emoji: '🌋', bigText: '火 ＋ ？', subLabel: '「かざん」になる かんじは？', prompt: '「かざん」の ？ の かんじを タッチ！', speech: 'かざん に なる かんじを タッチ！', ans: '山', wrongs: ['川', '岩', '石'] },
    { id: 'juku_han',  emoji: '🎆', bigText: '花 ＋ ？', subLabel: '「はなび」になる かんじは？', prompt: '「はなび」の ？ の かんじを タッチ！', speech: 'はなび に なる かんじを タッチ！', ans: '火', wrongs: ['光', '木', '水'] },
    { id: 'juku_aoz',  emoji: '🌤️', bigText: '青 ＋ ？', subLabel: '「あおぞら」になる かんじは？', prompt: '「あおぞら」の ？ の かんじを タッチ！', speech: 'あおぞら に なる かんじを タッチ！', ans: '空', wrongs: ['海', '天', '雲'] },
    { id: 'juku_hos',  emoji: '🌌', bigText: '星 ＋ ？', subLabel: '「ほしぞら」になる かんじは？', prompt: '「ほしぞら」の ？ の かんじを タッチ！', speech: 'ほしぞら に なる かんじを タッチ！', ans: '空', wrongs: ['夜', '光', '月'] },
    { id: 'juku_sin',  emoji: '🌲', bigText: '森 ＋ ？', subLabel: '「しんりん」になる かんじは？', prompt: '「しんりん」の ？ の かんじを タッチ！', speech: 'しんりん に なる かんじを タッチ！', ans: '林', wrongs: ['木', '山', '竹'] },
    { id: 'juku_oam',  emoji: '🌧️', bigText: '大 ＋ ？', subLabel: '「おおあめ」になる かんじは？', prompt: '「おおあめ」の ？ の かんじを タッチ！', speech: 'おおあめ に なる かんじを タッチ！', ans: '雨', wrongs: ['雪', '風', '雲'] },
    { id: 'juku_sui',  emoji: '💧', bigText: '水 ＋ ？', subLabel: '「すいしゃ」になる かんじは？', prompt: '「すいしゃ」の ？ の かんじを タッチ！', speech: 'すいしゃ に なる かんじを タッチ！', ans: '車', wrongs: ['川', '輪', '海'] }
  ];

  function shuffleArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function makeWordChoices(correct, preferredWrongs, fallbackPool, count) {
    const set = new Set([correct]);
    if (Array.isArray(preferredWrongs)) {
      for (const w of preferredWrongs) {
        if (set.size >= count) break;
        if (w && w !== correct) set.add(w);
      }
    }
    let guard = 0;
    while (set.size < count && guard < 80) {
      guard++;
      const cand = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
      if (cand && cand !== correct) set.add(cand);
    }
    return shuffleArray(Array.from(set));
  }

  function layoutWordItems(items, w, h) {
    if (!items || items.length === 0) return;
    const isTab = w >= 640;
    const midTop = isTab ? 184 : 142;
    const midBot = isTab ? Math.max(midTop + 140, h - 156) : Math.max(midTop + 115, h - 118);
    const n = items.length;
    if (n === 4 && w < 440) {
      const dx = Math.min(78, w * 0.21);
      const y1 = midTop + (midBot - midTop) * 0.30;
      const y2 = midTop + (midBot - midTop) * 0.72;
      const pos = [[-dx, y1], [dx, y1], [-dx, y2], [dx, y2]];
      items.forEach((it, i) => {
        it.x = w * 0.5 + pos[i][0];
        it.baseY = pos[i][1];
        it.y = it.baseY;
        it.r = Math.min(36, (midBot - midTop) * 0.17);
      });
    } else if (n === 5 && w < 440) {
      const r = Math.min(34, (midBot - midTop) * 0.16);
      const y1 = midTop + (midBot - midTop) * 0.30;
      const y2 = midTop + (midBot - midTop) * 0.72;
      const dxTop = Math.min(96, Math.max(r * 2 + 12, w * 0.28));
      const dxBot = Math.min(64, Math.max(r * 1.4, w * 0.18));
      const pos = [
        [-dxTop, y1], [0, y1], [dxTop, y1],
        [-dxBot, y2], [dxBot, y2]
      ];
      items.forEach((it, i) => {
        it.x = w * 0.5 + pos[i][0];
        it.baseY = pos[i][1];
        it.y = it.baseY;
        it.r = r;
      });
    } else {
      const spanW = isTab ? Math.min(w - 64, 700) : (w - 32);
      const startX = (w - spanW) * 0.5;
      const laneW = spanW / n;
      const yMid = midTop + (midBot - midTop) * 0.48;
      items.forEach((it, i) => {
        it.x = startX + laneW * (i + 0.5);
        it.baseY = yMid + (i % 2 === 0 ? -8 : 12);
        it.y = it.baseY;
        it.r = isTab ? Math.min(58, laneW * 0.39, (midBot - midTop) * 0.24) : Math.min(42, laneW * 0.41);
      });
    }
  }

  function formatMinuteJp(m) {
    if (!m) return '';
    if (m % 10 === 0) return `${m}ぷん`;
    return `${m}ふん`;
  }

  function formatClockLabel(h, m, useHan) {
    if (m === 0) return `${h}じ`;
    if (useHan && m === 30) return `${h}じ はん`;
    return `${h}じ ${formatMinuteJp(m)}`;
  }

  function getClockMetrics(w, h, isSet, panelH) {
    const isTab = w >= 640 && h >= 500;
    if (isSet) {
      const panelReserve = (panelH && panelH > 0) ? (panelH + 16) : (isTab ? 140 : 120);
      const availH = Math.max(88, h - panelReserve);
      const r = Math.max(30, Math.min(isTab ? 116 : 88, availH * 0.43, w * 0.26));
      const cx = isTab ? w * 0.54 : w * 0.56;
      const cy = availH * 0.50;
      return { cx, cy, r };
    }
    if (w >= 480 && h < 340) {
      const r = Math.max(36, Math.min(72, h * 0.41, w * 0.16));
      return { cx: Math.max(r + 16, w * 0.25), cy: h * 0.50, r };
    }
    const r = isTab
      ? Math.min(104, h * 0.19, w * 0.20)
      : Math.min(72, w * 0.20, h * 0.165);
    const cx = w * 0.5;
    const cy = isTab ? (r + 18) : (r + 10);
    return { cx, cy, r };
  }

  function layoutClockOrbs(orbs, w, h, cm) {
    if (!orbs || orbs.length === 0) return;
    const isTab = w >= 640 && h >= 500;
    const n = orbs.length;

    if (w >= 480 && h < 340) {
      const leftX = cm.cx + cm.r + 22;
      const rightX = w - 14;
      const areaW = Math.max(180, rightX - leftX);
      if (n === 4) {
        const r = Math.max(24, Math.min(42, (h - 24) * 0.20, areaW * 0.21));
        const dx = Math.max(r + 12, areaW * 0.25);
        const midX = leftX + areaW * 0.5;
        const y1 = h * 0.25;
        const y2 = h * 0.75;
        const pos = [[-dx, y1], [dx, y1], [-dx, y2], [dx, y2]];
        orbs.forEach((o, i) => {
          o.x = midX + pos[i][0];
          o.baseY = pos[i][1];
          o.y = o.baseY;
          o.r = r;
        });
      } else {
        const laneW = areaW / n;
        const r = Math.max(28, Math.min(46, laneW * 0.43, h * 0.34));
        const yMid = h * 0.5;
        orbs.forEach((o, i) => {
          o.x = leftX + laneW * (i + 0.5);
          o.baseY = yMid + (i % 2 === 0 ? -4 : 6);
          o.y = o.baseY;
          o.r = r;
        });
      }
      return;
    }

    const topY = cm.cy + cm.r + (isTab ? 20 : 12);
    const botY = h - (isTab ? 132 : 102);
    const areaH = Math.max(110, botY - topY);

    if (n === 4 && w < 540) {
      const r = Math.min(42, areaH * 0.20, w * 0.13);
      const dx = Math.min(92, Math.max(r * 2 + 16, w * 0.24));
      const y1 = topY + areaH * 0.24;
      const y2 = topY + areaH * 0.76;
      const pos = [[-dx, y1], [dx, y1], [-dx, y2], [dx, y2]];
      orbs.forEach((o, i) => {
        o.x = w * 0.5 + pos[i][0];
        o.baseY = pos[i][1];
        o.y = o.baseY;
        o.r = r;
      });
    } else {
      const spanW = isTab ? Math.min(w - 60, 740) : (w - 22);
      const startX = (w - spanW) * 0.5;
      const laneW = spanW / n;
      const r = Math.min(isTab ? 58 : 44, laneW * 0.44, areaH * 0.42);
      const yMid = topY + areaH * 0.5;
      orbs.forEach((o, i) => {
        o.x = startX + laneW * (i + 0.5);
        o.baseY = yMid + (i % 2 === 0 ? -4 : 6);
        o.y = o.baseY;
        o.r = r;
      });
    }
  }

  function drawAnalogClockFace(ctx, cx, cy, r, hour, minute, opts) {
    const is7 = Boolean(opts && opts.is7);
    const showHint = Boolean(opts && opts.showHint);
    const deltaMin = (opts && opts.deltaMin) || 0;

    ctx.save();
    ctx.translate(cx, cy);

    const rimG = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.3, 0, 0, r * 1.08);
    rimG.addColorStop(0, '#4dd0e1');
    rimG.addColorStop(0.65, '#1976d2');
    rimG.addColorStop(1, '#0b1838');
    ctx.fillStyle = rimG;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffd600';
    ctx.stroke();

    ctx.fillStyle = '#f8fbff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#142854';
    ctx.stroke();

    if (showHint && deltaMin > 0) {
      const a0 = (minute / 60) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((minute + deltaMin) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = 'rgba(0, 230, 118, 0.26)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.88, a0, a1);
      ctx.closePath();
      ctx.fill();
    }

    for (let m = 0; m < 60; m++) {
      const ang = (m / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = m % 5 === 0;
      const r0 = r * (isHour ? 0.81 : 0.87);
      const r1 = r * 0.92;
      ctx.strokeStyle = isHour ? '#102454' : '#90a4ae';
      ctx.lineWidth = isHour ? 2.6 : 1.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }

    ctx.fillStyle = '#102454';
    ctx.font = `900 ${Math.max(11, Math.round(r * 0.19))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let h = 1; h <= 12; h++) {
      const ang = (h / 12) * Math.PI * 2 - Math.PI / 2;
      const nr = r * 0.67;
      ctx.fillText(String(h), Math.cos(ang) * nr, Math.sin(ang) * nr + 1);
    }

    if (is7 || showHint) {
      ctx.fillStyle = '#fff59d';
      ctx.font = `800 ${Math.max(8, Math.round(r * 0.11))}px sans-serif`;
      for (let m = 5; m < 60; m += 5) {
        const ang = (m / 60) * Math.PI * 2 - Math.PI / 2;
        const mr = r * 1.005;
        ctx.fillText(String(m), Math.cos(ang) * mr, Math.sin(ang) * mr);
      }
    }

    const minAng = (minute / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.rotate(minAng);
    ctx.strokeStyle = '#0288d1';
    ctx.lineWidth = Math.max(3.2, r * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, 0);
    ctx.lineTo(r * 0.78, 0);
    ctx.stroke();
    ctx.restore();

    const hrAng = ((hour % 12) + minute / 60) * (Math.PI / 6) - Math.PI / 2;
    ctx.save();
    ctx.rotate(hrAng);
    ctx.strokeStyle = '#ff1744';
    ctx.lineWidth = Math.max(5.2, r * 0.088);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, 0);
    ctx.lineTo(r * 0.50, 0);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(5, r * 0.08), 0, Math.PI * 2);
    ctx.fillStyle = '#ffd600';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#102454';
    ctx.stroke();

    ctx.restore();
  }

  /* =========================================================================
   * 6. スペースショップ商品・硬貨描画・レイアウトヘルパー
   * ========================================================================= */
  const SHOP_ITEMS = [
    { id: 'cookie',  emoji: '🍪', name: 'うちゅうクッキー',   price7: 45 },
    { id: 'juice',   emoji: '🧃', name: 'ほしぞらジュース',   price7: 65 },
    { id: 'onigiri', emoji: '🍙', name: 'ロケットおにぎり',   price7: 120 },
    { id: 'apple',   emoji: '🍎', name: 'ぎんがりんご',       price7: 85 },
    { id: 'melon',   emoji: '🍈', name: 'ミラクルメロン',     price7: 180 },
    { id: 'ice',     emoji: '🍦', name: 'スターアイス',       price7: 115 },
    { id: 'burger',  emoji: '🍔', name: 'スペースバーガー',   price7: 165 },
    { id: 'cake',    emoji: '🍰', name: 'ギャラクシーケーキ', price7: 210 },
    { id: 'donut',   emoji: '🍩', name: 'わっかドーナツ',     price7: 75 },
    { id: 'pudding', emoji: '🍮', name: 'つきみプリン',       price7: 95 },
    { id: 'pencil',  emoji: '✏️', name: 'ロボえんぴつ',       price7: 62 },
    { id: 'sticker', emoji: '🌟', name: 'きらきらシール',     price7: 135 }
  ];

  function drawYenCoin(ctx, x, y, r, denom) {
    const styles = {
      1:   { fill: '#cfd8dc', rim: '#eceff1', text: '#263238', hole: false },
      5:   { fill: '#ffd54f', rim: '#fff8e1', text: '#4a3200', hole: true },
      10:  { fill: '#d87a4a', rim: '#ffab91', text: '#ffffff', hole: false },
      50:  { fill: '#b0bec5', rim: '#ffffff', text: '#102027', hole: true },
      100: { fill: '#e0e7ef', rim: '#80f0ff', text: '#0d1b3e', hole: false },
      500: { fill: '#fbc02d', rim: '#fff59d', text: '#2b1900', hole: false }
    };
    const st = styles[denom] || styles[10];
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = st.fill;
    ctx.fill();
    ctx.lineWidth = Math.max(1.8, r * 0.11);
    ctx.strokeStyle = st.rim;
    ctx.stroke();

    if (st.hole) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#0e1b3d';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = st.rim;
      ctx.stroke();
    }

    ctx.fillStyle = st.text;
    const len = String(denom).length;
    const fs = Math.max(9, Math.round(r * (len >= 3 ? 0.62 : 0.78)));
    ctx.font = `900 ${fs}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(denom), 0, st.hole ? r * 0.56 : 1);
    ctx.restore();
  }

  function getMoneyMetrics(w, h, isPay, panelH, panelTop) {
    const isTab = w >= 640 && h >= 500;
    const isShortLand = w >= 480 && h < 360;
    if (isPay) {
      const fallbackReserve = (panelH && panelH > 0) ? (panelH + 14) : (isTab ? 138 : 124);
      const panelLimitY = (panelTop && panelTop > 40)
        ? Math.min(panelTop - 6, h - (panelH || 0) - 8)
        : (h - fallbackReserve);
      if (isShortLand) {
        const availH = Math.max(72, panelLimitY - 8);
        const cardW = Math.min(260, Math.round((w - 28) * 0.42));
        const cardX = 12;
        const cardY = 6;
        const cardH = Math.min(136, availH);
        const trayX = cardX + cardW + 10;
        const trayW = Math.max(160, w - trayX - 12);
        const trayY = 6;
        const trayH = Math.min(168, availH);
        return {
          cardBox: { x: cardX, y: cardY, w: cardW, h: cardH },
          trayBox: { x: trayX, y: trayY, w: trayW, h: trayH },
          roboSpot: null,
          isShortLand: true
        };
      }
      const bw = isTab ? Math.min(540, w - 48) : Math.min(344, w - 22);
      const bx = (w - bw) * 0.5;
      const by = isTab ? 10 : 6;
      const availFromTop = Math.max(96, panelLimitY - by);
      const bh = Math.min(isTab ? 96 : 70, Math.max(46, Math.round(availFromTop * 0.36)));
      const trayGap = isTab ? 10 : 8;
      const trayY = by + bh + trayGap;
      const rem = Math.max(54, panelLimitY - trayY);
      const minTrayH = isTab ? 118 : 88;
      const maxTrayH = isTab ? 210 : 168;
      const roboNeed = isTab ? 148 : 96;
      let trayH = Math.min(maxTrayH, rem);
      let roboSpot = null;
      if (rem >= minTrayH + roboNeed) {
        trayH = Math.min(maxTrayH, Math.max(minTrayH, rem - roboNeed));
        const afterTrayY = trayY + trayH + 8;
        const roboSpace = Math.max(0, panelLimitY - afterTrayY);
        const rSc = isTab
          ? Math.min(0.86, Math.max(0.55, (roboSpace - 18) / 180))
          : Math.min(0.62, Math.max(0.38, (roboSpace - 12) / 170));
        const minRY = afterTrayY + 106 * rSc;
        const maxRY = panelLimitY - 88 * rSc;
        const roboY = maxRY >= minRY
          ? Math.round((minRY + maxRY) * 0.5)
          : Math.round(afterTrayY + roboSpace * 0.55);
        roboSpot = { x: w * 0.5, y: roboY, sc: rSc };
      }
      trayH = Math.min(trayH, Math.max(48, panelLimitY - trayY));
      return {
        cardBox: { x: bx, y: by, w: bw, h: bh },
        trayBox: { x: bx, y: trayY, w: bw, h: trayH },
        roboSpot,
        isShortLand: false
      };
    }
    if (isShortLand) {
      const bw = Math.min(260, w * 0.40);
      const bh = Math.max(84, Math.min(150, h - 76));
      return {
        cardBox: { x: 14, y: 10, w: bw, h: bh },
        roboSpot: { x: 14 + Math.min(44, bw * 0.25), y: h - 30, sc: 0.30 },
        isShortLand: true,
        botY: h - 12
      };
    }
    const bw = isTab ? Math.min(540, w - 48) : Math.min(340, w - 24);
    const bx = (w - bw) * 0.5;
    const by = isTab ? 14 : 8;
    const bh = isTab ? 142 : Math.min(108, Math.max(80, Math.round(h * 0.27)));
    const rSc = isTab ? 0.70 : (h < 420 ? 0.42 : 0.50);
    const roboY = h - Math.round(90 * rSc) - 8;
    const roboHeadTop = roboY - Math.ceil(112 * rSc);
    const botY = roboHeadTop - 10;
    return {
      cardBox: { x: bx, y: by, w: bw, h: bh },
      roboSpot: { x: w * 0.5, y: roboY, sc: rSc },
      isShortLand: false,
      botY
    };
  }

  function layoutMoneyOrbs(orbs, w, h, mm) {
    if (!orbs || orbs.length === 0) return;
    const isTab = w >= 640 && h >= 500;
    const n = orbs.length;
    const cb = mm.cardBox;

    if (mm.isShortLand) {
      const leftX = cb.x + cb.w + 18;
      const rightX = w - 14;
      const areaW = Math.max(180, rightX - leftX);
      if (n === 4) {
        const r = Math.max(24, Math.min(42, (h - 24) * 0.20, areaW * 0.21));
        const dx = Math.max(r + 12, areaW * 0.25);
        const midX = leftX + areaW * 0.5;
        const y1 = h * 0.25;
        const y2 = h * 0.75;
        const pos = [[-dx, y1], [dx, y1], [-dx, y2], [dx, y2]];
        orbs.forEach((o, i) => {
          o.x = midX + pos[i][0];
          o.baseY = pos[i][1];
          o.y = o.baseY;
          o.r = r;
        });
      } else {
        const laneW = areaW / n;
        const r = Math.max(28, Math.min(46, laneW * 0.43, h * 0.34));
        const yMid = h * 0.5;
        orbs.forEach((o, i) => {
          o.x = leftX + laneW * (i + 0.5);
          o.baseY = yMid + (i % 2 === 0 ? -4 : 6);
          o.y = o.baseY;
          o.r = r;
        });
      }
      return;
    }

    const topY = cb.y + cb.h + (isTab ? 16 : 10);
    const botY = (mm.botY && mm.botY > topY + 70) ? mm.botY : Math.max(topY + 80, h - (isTab ? 156 : 118));
    const areaH = Math.max(76, botY - topY);

    if (n === 4 && w < 540) {
      const r = Math.max(20, Math.min(42, (areaH - 12) * 0.22, w * 0.13));
      const dx = Math.min(92, Math.max(r * 2 + 12, w * 0.24));
      const gap = Math.max(4, (areaH - r * 4) / 3);
      const y1 = topY + gap * 0.85 + r;
      const y2 = botY - gap * 0.85 - r;
      const pos = [[-dx, y1], [dx, y1], [-dx, y2], [dx, y2]];
      orbs.forEach((o, i) => {
        o.x = w * 0.5 + pos[i][0];
        o.baseY = pos[i][1];
        o.y = o.baseY;
        o.r = r;
      });
    } else {
      const spanW = isTab ? Math.min(w - 60, 740) : (w - 22);
      const startX = (w - spanW) * 0.5;
      const laneW = spanW / n;
      const r = Math.max(22, Math.min(isTab ? 58 : 44, laneW * 0.44, (areaH - 12) * 0.44));
      const yMid = topY + areaH * 0.5;
      const stagger = Math.min(5, Math.max(0, (areaH - r * 2 - 8) * 0.4));
      orbs.forEach((o, i) => {
        o.x = startX + laneW * (i + 0.5);
        o.baseY = yMid + (i % 2 === 0 ? -stagger : stagger);
        o.y = o.baseY;
        o.r = r;
      });
    }
  }

  window.SoloGames = SoloGames;
})();
