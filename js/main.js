(function () {
  'use strict';

  /* =========================================================================
   * ISO/IEC 18004 準拠 軽量QRコードSVG生成器（Byteモード・ECC Level L）
   * PC画面からiPhone標準カメラで読み取れるQRコードをオフラインでも確実に生成
   * ========================================================================= */
  const QRGenerator = (function () {
    // Version 1〜4 (ECC Level L) パラメータ: [size, totalCodewords, ecCodewords]
    const VERSIONS = [
      null,
      { v: 1, size: 21, total: 26,  ec: 7,  align: [] },
      { v: 2, size: 25, total: 44,  ec: 10, align: [6, 18] },
      { v: 3, size: 29, total: 70,  ec: 15, align: [6, 22] },
      { v: 4, size: 33, total: 100, ec: 20, align: [6, 26] }
    ];

    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    (function initGF() {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        GF_EXP[i] = x;
        GF_LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
    })();

    function gfMul(a, b) {
      return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function reedSolomonCompute(data, ecLen) {
      let gen = [1];
      for (let i = 0; i < ecLen; i++) {
        const next = new Array(gen.length + 1).fill(0);
        const factor = GF_EXP[i];
        for (let j = 0; j < gen.length; j++) {
          next[j] ^= gen[j];
          next[j + 1] ^= gfMul(gen[j], factor);
        }
        gen = next;
      }
      const rem = new Uint8Array(ecLen);
      for (let i = 0; i < data.length; i++) {
        const factor = data[i] ^ rem[0];
        for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
        rem[ecLen - 1] = 0;
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
      return rem;
    }

    function encodeBytes(str) {
      const bytes = new TextEncoder().encode(str);
      let ver = VERSIONS.find(( info ) => info && (info.total - info.ec - 2) >= bytes.length);
      if (!ver) return null;

      const dataCap = ver.total - ver.ec;
      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
      };

      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, 8);
      for (const b of bytes) pushBits(b, 8);
      for (let i = 0; i < 4 && bits.length < dataCap * 8; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const dataWords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let w = 0;
        for (let b = 0; b < 8; b++) w = (w << 1) | bits[i + b];
        dataWords.push(w);
      }
      let padIdx = 0;
      while (dataWords.length < dataCap) {
        dataWords.push(padIdx % 2 === 0 ? 0xec : 0x11);
        padIdx++;
      }

      const ecWords = reedSolomonCompute(dataWords, ver.ec);
      const allWords = dataWords.concat(Array.from(ecWords));

      const N = ver.size;
      const mat = Array.from({ length: N }, () => new Array(N).fill(false));
      const isFunc = Array.from({ length: N }, () => new Array(N).fill(false));

      const setFunc = (r, c, dark) => {
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        mat[r][c] = dark;
        isFunc[r][c] = true;
      };

      const drawFinder = (r0, c0) => {
        for (let dy = -1; dy <= 7; dy++) {
          for (let dx = -1; dx <= 7; dx++) {
            const r = r0 + dy, c = c0 + dx;
            const dark = (dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6) &&
              (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
            setFunc(r, c, dark);
          }
        }
      };

      drawFinder(0, 0);
      drawFinder(0, N - 7);
      drawFinder(N - 7, 0);

      for (let i = 8; i < N - 8; i++) {
        setFunc(6, i, i % 2 === 0);
        setFunc(i, 6, i % 2 === 0);
      }

      if (ver.align.length > 0) {
        const c0 = ver.align[1], r0 = ver.align[1];
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            setFunc(r0 + dy, c0 + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }

      // フォーマット情報予約領域 + ダークモジュール
      for (let i = 0; i <= 8; i++) {
        if (!isFunc[8][i]) setFunc(8, i, false);
        if (!isFunc[i][8]) setFunc(i, 8, false);
      }
      for (let i = 0; i < 8; i++) {
        setFunc(8, N - 1 - i, false);
        setFunc(N - 1 - i, 8, false);
      }
      setFunc(N - 8, 8, true);

      // データビット配置（ジグザグ2列スキャン）
      const streamBits = [];
      for (const w of allWords) {
        for (let b = 7; b >= 0; b--) streamBits.push((w >>> b) & 1);
      }

      let bitIdx = 0;
      let upward = true;
      for (let right = N - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < N; vert++) {
          const r = upward ? (N - 1 - vert) : vert;
          for (let j = 0; j < 2; j++) {
            const c = right - j;
            if (!isFunc[r][c]) {
              const bit = bitIdx < streamBits.length ? streamBits[bitIdx++] === 1 : false;
              // Mask 0: (r + c) % 2 === 0
              mat[r][c] = ((r + c) % 2 === 0) ? !bit : bit;
            }
          }
        }
        upward = !upward;
      }

      // Format info for ECC Level L (01) + Mask 0 (000) => BCH encoded + XOR 0x5412 = 0x77c4 (30660)
      const fmtBits = 0x77c4;
      const getFmt = (i) => ((fmtBits >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) mat[8][i] = getFmt(14 - i);
      mat[8][7] = getFmt(8);
      mat[8][8] = getFmt(7);
      mat[7][8] = getFmt(6);
      for (let i = 0; i <= 5; i++) mat[5 - i][8] = getFmt(5 - i);

      for (let i = 0; i < 7; i++) mat[N - 1 - i][8] = getFmt(14 - i);
      for (let i = 0; i < 8; i++) mat[8][N - 8 + i] = getFmt(7 - i);

      return { size: N, mat };
    }

    function toSVG(text) {
      const qr = encodeBytes(text);
      if (!qr) return '<div style="color:#111;font-size:11px;">URLが ながすぎます</div>';
      const pad = 2;
      const dim = qr.size + pad * 2;
      let rects = '';
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (qr.mat[r][c]) {
            rects += `<rect x="${c + pad}" y="${r + pad}" width="1" height="1" fill="#091128"/>`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#ffffff"/>${rects}</svg>`;
    }

    return { toSVG, encodeBytes };
  })();

  /* =========================================================================
   * AppMain: 画面遷移・タイトルロボ演出・保護者レポート・全体統合
   * ========================================================================= */
  const HERO_GREETINGS = [
    'タッチしてくれて ありがとう！きょうは どの ほしへ いく？',
    'ぼくを カッコよく かいぞうするときは ロボガレージを おしてね！',
    'ふたりタッグなら、きょうだいで 合体レーザーが うてるよ！',
    'もんだいが むずかしくても だいじょうぶ！いっしょに ちょうせんしよう！'
  ];

  const PUBLIC_PWA_URL = 'https://miyakawapcd2-spec.github.io/robo-labo-kids/';

  const AppMain = {
    currentScreen: 'screen-title',
    heroPose: 'idle',
    heroPoseTimer: 0,
    heroRafId: null,
    lastGameContext: null,
    sleepDeadlineMs: 0,
    sleepTickerId: null,
    sleepLocked: false,
    parentHoldCancelers: [],

    cancelParentHolds() {
      for (const fn of this.parentHoldCancelers) {
        try { fn(false); } catch (_) {}
      }
    },

    init() {
      window.RoboAudio.init();
      const st = window.AdaptiveAI.init();
      window.RoboVoice.speakerId = typeof st.voiceSpeakerId === 'number' ? st.voiceSpeakerId : 3;
      window.RoboVoice.init();

      window.RoboAudio.setSoundEnabled(st.soundOn);
      window.RoboVoice.enabled = st.voiceOn;

      window.RoboRenderer.startStarfield(document.getElementById('bgCanvas'));
      window.ZukanManager.init();

      this.bindHomeControls();
      this.syncSpeakerBadge();
      this.startHeroRoboLoop();
      this.applySelectedAgeUI(st.selectedAge || '4', true);
      if (st.soundOn) {
        window.RoboAudio.playBgm('title');
        const bbl = document.getElementById('heroSpeechBubble');
        if (bbl && (!window.RoboAudio.ctx || window.RoboAudio.ctx.state !== 'running')) {
          bbl.textContent = '🔊 タッチで おとON！';
        }
      }
      this.refreshHomeBadges();
      this.restoreSleepTimer();
      this.registerPWA();
    },

    restoreSleepTimer() {
      const mins = Number(window.AdaptiveAI.state.sleepTimerMinutes || 0);
      if (mins > 0) {
        this.startSleepTimer(mins);
      } else {
        this.syncSleepTimerUI();
      }
    },

    startSleepTimer(minutes) {
      const mins = Number(minutes) || 0;
      if (mins <= 0) {
        this.startSleepTimerMs(0);
      } else {
        this.startSleepTimerMs(mins * 60 * 1000);
      }
    },

    startSleepTimerMs(ms) {
      if (this.sleepTickerId) {
        clearInterval(this.sleepTickerId);
        this.sleepTickerId = null;
      }
      this.sleepLocked = false;
      const modal = document.getElementById('modal-sleep');
      if (modal) modal.classList.add('hidden');
      if (!ms || ms <= 0) {
        this.sleepDeadlineMs = 0;
        this.syncSleepTimerUI();
        return;
      }
      this.sleepDeadlineMs = Date.now() + ms;
      this.syncSleepTimerUI();
      this.sleepTickerId = setInterval(() => this.checkSleepTimer(), 500);
    },

    checkSleepTimer() {
      if (!this.sleepDeadlineMs) return;
      const rem = this.sleepDeadlineMs - Date.now();
      this.syncSleepTimerUI();
      if (rem <= 0 && !this.sleepLocked) {
        this.triggerSleepLock();
      }
    },

    triggerSleepLock() {
      this.sleepLocked = true;
      this.sleepDeadlineMs = 0;
      if (this.sleepTickerId) {
        clearInterval(this.sleepTickerId);
        this.sleepTickerId = null;
      }
      if (window.SoloGames && window.SoloGames.active) window.SoloGames.stop();
      if (window.CoopGame && window.CoopGame.active) window.CoopGame.stop();
      if (window.GarageManager && window.GarageManager.active) window.GarageManager.close();
      if (window.ZukanManager) {
        if (window.ZukanManager.detailRaf) {
          cancelAnimationFrame(window.ZukanManager.detailRaf);
          window.ZukanManager.detailRaf = null;
        }
        window.ZukanManager.detailItem = null;
        window.ZukanManager.quizState = null;
      }
      this.cancelParentHolds();
      ['modal-result', 'modal-badges', 'modal-planet-map', 'modal-gacha', 'modal-parent', 'modal-zukan-detail', 'modal-zukan-quiz'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      this.showScreen('screen-title');
      this.refreshHomeBadges();
      if (window.RoboAudio && typeof window.RoboAudio.stopBgm === 'function') {
        window.RoboAudio.stopBgm();
      }
      if (window.RoboVoice) {
        window.RoboVoice.speak('きょうの たんけんは おわり！また あした あそぼうね！', { priority: 'praise', interrupt: true });
      }
      this.syncSleepTimerUI();
      const modal = document.getElementById('modal-sleep');
      if (modal) modal.classList.remove('hidden');
    },

    syncSleepTimerUI() {
      const lbl = document.getElementById('sleepRemainLabel');
      const cfgMins = Number(window.AdaptiveAI.state.sleepTimerMinutes || 0);
      if (lbl) {
        if (this.sleepLocked) {
          lbl.textContent = 'おやすみちゅう';
        } else if (this.sleepDeadlineMs > 0) {
          const remMs = Math.max(0, this.sleepDeadlineMs - Date.now());
          const remSec = Math.ceil(remMs / 1000);
          lbl.textContent = remSec >= 60 ? `あと ${Math.ceil(remSec / 60)}ふん` : `あと ${remSec}びょう`;
        } else {
          lbl.textContent = 'OFF';
        }
      }
      document.querySelectorAll('#sleepTimerOpts .sleep-opt-btn').forEach((btn) => {
        const val = Number(btn.getAttribute('data-sleep'));
        btn.classList.toggle('active', val === cfgMins);
      });
    },

    syncSpeakerBadge() {
      const preset = window.RoboVoice.getCurrentPreset();
      const lbl = document.getElementById('currentSpeakerLabel');
      if (lbl && preset) {
        lbl.textContent = preset.credit;
      }
    },

    showScreen(screenId) {
      document.querySelectorAll('.screen').forEach((sec) => {
        sec.classList.toggle('active', sec.id === screenId);
      });
      this.currentScreen = screenId;
      // P2 #17: タイトル画面以外ではヒーローロボCanvasループ自体を停止して省電力化
      if (screenId === 'screen-title') {
        this.startHeroRoboLoop();
      } else if (this.heroRafId) {
        cancelAnimationFrame(this.heroRafId);
        this.heroRafId = null;
      }
    },

    bindHomeControls() {
      // 音・声切替
      const soundBtn = document.getElementById('btnSoundToggle');
      const voiceBtn = document.getElementById('btnVoiceToggle');
      const syncAudioButtons = () => {
        soundBtn.classList.toggle('off', !window.AdaptiveAI.state.soundOn);
        soundBtn.innerHTML = `${window.AdaptiveAI.state.soundOn ? '🔊' : '🔇'} <span>おと</span>`;
        voiceBtn.classList.toggle('off', !window.AdaptiveAI.state.voiceOn);
        voiceBtn.innerHTML = `${window.AdaptiveAI.state.voiceOn ? '🗣️' : '🤫'} <span>こえ</span>`;
      };
      syncAudioButtons();

      soundBtn.addEventListener('click', () => {
        window.AdaptiveAI.state.soundOn = !window.AdaptiveAI.state.soundOn;
        window.RoboAudio.setSoundEnabled(window.AdaptiveAI.state.soundOn);
        window.AdaptiveAI.save();
        if (window.AdaptiveAI.state.soundOn) {
          window.RoboAudio.tap();
          window.RoboAudio.playBgm('title');
        }
        syncAudioButtons();
      });

      voiceBtn.addEventListener('click', () => {
        window.AdaptiveAI.state.voiceOn = !window.AdaptiveAI.state.voiceOn;
        window.RoboVoice.enabled = window.AdaptiveAI.state.voiceOn;
        window.AdaptiveAI.save();
        window.RoboAudio.tap();
        if (window.RoboVoice.enabled) {
          window.RoboVoice.speak('こえで もんだいを よむよ！', true);
        } else {
          window.RoboVoice.stop();
        }
        syncAudioButtons();
      });

      // タイトルロボのタップリアクション
      let greetIdx = 0;
      document.getElementById('heroRoboTapArea').addEventListener('pointerdown', () => {
        window.RoboAudio.jump();
        window.RoboAudio.playBgm('title');
        this.heroPose = 'happy';
        this.heroPoseTimer = 1.0;
        const msg = HERO_GREETINGS[greetIdx++ % HERO_GREETINGS.length];
        document.getElementById('heroSpeechBubble').textContent = 'やったー！✨';
        window.RoboVoice.speak(msg, { priority: 'ui', interrupt: true });
      });

      // タイトル画面のVOICEVOXキャラクターワンタップ切替
      const cycleBtn = document.getElementById('btnCycleSpeaker');
      if (cycleBtn) {
        cycleBtn.addEventListener('click', () => {
          window.RoboAudio.snap();
          const next = window.RoboVoice.cycleSpeaker();
          window.AdaptiveAI.state.voiceSpeakerId = next.id;
          window.AdaptiveAI.save();
          this.syncSpeakerBadge();
          window.RoboVoice.speak(next.sample, true);
        });
      }

      // 年齢・モード切替タブ
      document.querySelectorAll('.age-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          window.RoboAudio.tap();
          window.RoboAudio.playBgm('title');
          const age = tab.getAttribute('data-age');
          this.applySelectedAgeUI(age, false);
        });
      });

      // ソロ知育ミッション起動
      document.querySelectorAll('.mission-card').forEach((card) => {
        card.addEventListener('click', () => {
          window.RoboAudio.snap();
          const gameType = card.getAttribute('data-game');
          const age = window.AdaptiveAI.state.selectedAge === '7' ? '7' : '4';
          this.launchSoloGame(gameType, age);
        });
      });

      // タッグレイアウト切替＆出撃
      const initCoopLayout = window.AdaptiveAI.state.coopLayout || 'side';
      document.querySelectorAll('[data-coop-layout]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-coop-layout') === initCoopLayout);
      });
      document.querySelectorAll('[data-coop-layout]').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.RoboAudio.tap();
          const lay = btn.getAttribute('data-coop-layout');
          window.AdaptiveAI.state.coopLayout = lay;
          window.AdaptiveAI.save();
          document.querySelectorAll('[data-coop-layout]').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      document.getElementById('btnStartCoop').addEventListener('click', () => {
        window.RoboAudio.snap();
        this.launchCoopGame();
      });

      // プレイ中戻る＆読み上げリピート
      document.getElementById('btnPlayBack').addEventListener('click', () => {
        window.RoboAudio.tap();
        window.SoloGames.stop();
        this.returnToHome();
      });
      document.getElementById('btnSpeakQuestion').addEventListener('click', () => {
        window.RoboAudio.tap();
        window.SoloGames.speakCurrentPrompt();
      });

      // タッグ画面戻る＆反転
      document.getElementById('btnCoopBack').addEventListener('click', () => {
        window.RoboAudio.tap();
        window.CoopGame.stop();
        this.returnToHome();
      });
      document.getElementById('btnCoopFlip').addEventListener('click', () => {
        window.CoopGame.toggleFlip();
      });

      // ガレージ＆図鑑
      document.getElementById('btnOpenGarage').addEventListener('click', () => {
        window.RoboAudio.snap();
        const st = window.AdaptiveAI.state;
        let defSlot = 0;
        if (st.selectedAge === '7') {
          defSlot = 1;
        } else if (st.selectedAge === '4') {
          defSlot = 0;
        } else {
          const cur = st.activeRobotSlot === 1 ? 1 : 0;
          const other = cur === 0 ? 1 : 0;
          const curCanGacha = window.AdaptiveAI.getStars(cur) >= 5 && window.AdaptiveAI.getLockedPartsPool(cur).length > 0;
          const otherCanGacha = window.AdaptiveAI.getStars(other) >= 5 && window.AdaptiveAI.getLockedPartsPool(other).length > 0;
          defSlot = (!curCanGacha && otherCanGacha) ? other : cur;
        }
        this.showScreen('screen-garage');
        window.GarageManager.open(defSlot);
      });
      document.getElementById('btnGarageBack').addEventListener('click', () => {
        window.RoboAudio.tap();
        window.GarageManager.close();
        this.returnToHome();
      });

      document.getElementById('btnOpenZukan').addEventListener('click', () => {
        window.RoboAudio.snap();
        this.showScreen('screen-zukan');
        window.ZukanManager.open();
      });
      document.getElementById('btnZukanBack').addEventListener('click', () => {
        window.RoboAudio.tap();
        if (window.ZukanManager && window.ZukanManager.quizState) {
          window.ZukanManager.closeQuiz();
        }
        if (window.ZukanManager && window.ZukanManager.detailItem) {
          window.ZukanManager.closeDetail();
        } else {
          window.RoboVoice.stop();
        }
        this.returnToHome();
      });

      const badgesBtn = document.getElementById('btnOpenBadges');
      if (badgesBtn) {
        badgesBtn.addEventListener('click', () => {
          window.RoboAudio.snap();
          this.openBadgesModal();
        });
      }
      ['btnBadgesClose', 'btnBadgesCloseBottom'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            window.RoboAudio.tap();
            const m = document.getElementById('modal-badges');
            if (m) m.classList.add('hidden');
          });
        }
      });

      // リザルトモーダル
      document.getElementById('btnResultNext').addEventListener('click', () => {
        window.RoboAudio.snap();
        document.getElementById('modal-result').classList.add('hidden');
        if (!this.lastGameContext) return;
        if (this.lastGameContext.gameType === 'coop') {
          this.launchCoopGame();
        } else {
          this.launchSoloGame(this.lastGameContext.gameType, this.lastGameContext.age);
        }
      });

      document.getElementById('btnResultHome').addEventListener('click', () => {
        window.RoboAudio.tap();
        document.getElementById('modal-result').classList.add('hidden');
        this.returnToHome();
      });

      // 保護者モーダル＆QR接続ガイド
      const bindHoldButton = (btn, defaultLabel, progressFmt, doneLabel, onFire) => {
        if (!btn) return () => {};
        let tmr = null;
        let startMs = 0;
        let intv = null;
        let rst = null;
        const cancel = (completed = false) => {
          if (tmr) { clearTimeout(tmr); tmr = null; }
          if (intv) { clearInterval(intv); intv = null; }
          if (rst) { clearTimeout(rst); rst = null; }
          if (!completed) btn.textContent = defaultLabel;
        };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          cancel(false);
          startMs = performance.now();
          intv = setInterval(() => {
            const sec = Math.max(0, 3 - (performance.now() - startMs) / 1000);
            btn.textContent = progressFmt(sec);
          }, 100);
          tmr = setTimeout(() => {
            cancel(true);
            onFire();
            btn.textContent = doneLabel;
            rst = setTimeout(() => {
              rst = null;
              btn.textContent = defaultLabel;
            }, 1400);
          }, 3000);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
          btn.addEventListener(ev, () => {
            if (tmr !== null) cancel(false);
          });
        });
        this.parentHoldCancelers.push(cancel);
        return cancel;
      };

      const bonusBtn = document.getElementById('btnAddBonusStars');
      const cancelHold = bindHoldButton(
        bonusBtn,
        '🔒 3びょう ながおしで ふたりに ⭐+15（おうちのひとよう）',
        (sec) => `⏳ そのまま ながおし… あと ${sec.toFixed(1)}びょう`,
        '✅ ふたりに +15こ プレゼント かんりょう！',
        () => {
          window.AdaptiveAI.addStars(15, 'both');
          window.RoboAudio.correct();
          this.refreshHomeBadges();
          this.renderParentReport();
        }
      );

      const syncAllUIFromState = () => {
        const st = window.AdaptiveAI.state;
        window.RoboAudio.setSoundEnabled(st.soundOn);
        window.RoboVoice.enabled = st.voiceOn;
        window.RoboVoice.setSpeaker(typeof st.voiceSpeakerId === 'number' ? st.voiceSpeakerId : 3);
        syncAudioButtons();
        this.syncSpeakerBadge();
        this.renderParentSpeakerGrid();
        const lay = st.coopLayout || 'side';
        document.querySelectorAll('[data-coop-layout]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-coop-layout') === lay);
        });
        this.applySelectedAgeUI(st.selectedAge || '4', true);
        this.renderParentReport();
        this.restoreSleepTimer();
        this.refreshHomeBadges();
      };

      const resetBtn = document.getElementById('btnResetSave');
      const cancelResetHold = bindHoldButton(
        resetBtn,
        '🗑️ 3びょうながおしで しょきか',
        (sec) => `⏳ しょきか… あと ${sec.toFixed(1)}びょう`,
        '🗑️ しょきか かんりょう！',
        () => {
          window.AdaptiveAI.resetAll();
          window.RoboAudio.tap();
          this.startSleepTimer(0);
          syncAllUIFromState();
          const msg = document.getElementById('saveTransferMsg');
          if (msg) msg.textContent = '🗑️ データを さいしょの じょうたいに もどしました';
          const box = document.getElementById('saveCodeBox');
          if (box) box.value = '';
        }
      );

      const sleepUnlockBtn = document.getElementById('btnSleepParentUnlock');
      bindHoldButton(
        sleepUnlockBtn,
        '🔒 3びょう ながおしで +15ふん えんちょう（おうちのひとよう）',
        (sec) => `⏳ えんちょう… あと ${sec.toFixed(1)}びょう`,
        '✨ +15ふん えんちょうしました！',
        () => {
          window.RoboAudio.correct();
          window.AdaptiveAI.setSleepTimerMinutes(15);
          this.startSleepTimer(15);
          if (window.AdaptiveAI.state.soundOn) window.RoboAudio.playBgm('title');
        }
      );

      document.getElementById('btnParentModal').addEventListener('click', () => {
        window.RoboAudio.tap();
        this.openParentModal();
      });
      document.getElementById('btnParentClose').addEventListener('click', () => {
        cancelHold(false);
        cancelResetHold(false);
        document.getElementById('modal-parent').classList.add('hidden');
      });
      document.getElementById('btnParentCloseBottom').addEventListener('click', () => {
        cancelHold(false);
        cancelResetHold(false);
        document.getElementById('modal-parent').classList.add('hidden');
      });

      // わくせいマップモーダル制御
      const pmOpen = document.getElementById('btnOpenPlanetMap');
      if (pmOpen) {
        pmOpen.addEventListener('click', () => {
          window.RoboAudio.snap();
          this.openPlanetMapModal();
        });
      }
      ['btnPlanetMapClose', 'btnPlanetMapCloseBottom'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            window.RoboAudio.tap();
            const m = document.getElementById('modal-planet-map');
            if (m) m.classList.add('hidden');
          });
        }
      });
      const pmNext = document.getElementById('btnPlanetLaunchNext');
      if (pmNext) {
        pmNext.addEventListener('click', () => {
          window.RoboAudio.snap();
          const m = document.getElementById('modal-planet-map');
          if (m) m.classList.add('hidden');
          const pStatus = window.AdaptiveAI.getPlanetStatus();
          const targetGame = (pStatus.nextStop && pStatus.nextStop.game) || 'math';
          if (targetGame === 'coop') {
            this.launchCoopGame();
          } else {
            const age = window.AdaptiveAI.state.selectedAge === '7' ? '7' : '4';
            this.launchSoloGame(targetGame, age);
          }
        });
      }

      // おやすみタイマー設定ボタン
      document.querySelectorAll('#sleepTimerOpts .sleep-opt-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.RoboAudio.tap();
          const mins = Number(btn.getAttribute('data-sleep')) || 0;
          const norm = window.AdaptiveAI.setSleepTimerMinutes(mins);
          this.startSleepTimer(norm);
        });
      });

      // セーブデータ出力＆復元ボタン
      const expBtn = document.getElementById('btnExportSave');
      const impBtn = document.getElementById('btnImportSave');
      const codeBox = document.getElementById('saveCodeBox');
      const trMsg = document.getElementById('saveTransferMsg');
      if (expBtn && codeBox) {
        expBtn.addEventListener('click', () => {
          window.RoboAudio.tap();
          codeBox.value = window.AdaptiveAI.exportSaveCode();
          codeBox.focus();
          codeBox.select();
          if (trMsg) trMsg.textContent = '✅ ひきつぎコードを つくりました！コピーして ほぞんできます';
        });
      }
      if (impBtn && codeBox) {
        impBtn.addEventListener('click', () => {
          const res = window.AdaptiveAI.importSaveCode(codeBox.value);
          if (res.ok) {
            window.RoboAudio.correct();
            syncAllUIFromState();
            if (trMsg) trMsg.textContent = '✅ データを ふくげんしました！';
          } else {
            window.RoboAudio.gentleHint();
            if (trMsg) trMsg.textContent = `⚠️ ${res.error}`;
          }
        });
      }
    },

    applySelectedAgeUI(age, silent) {
      window.AdaptiveAI.state.selectedAge = age;
      if (age === '4') window.AdaptiveAI.state.activeRobotSlot = 0;
      else if (age === '7') window.AdaptiveAI.state.activeRobotSlot = 1;
      window.AdaptiveAI.save();

      document.querySelectorAll('.age-tab').forEach((t) => {
        t.classList.toggle('active', t.getAttribute('data-age') === age);
      });

      const soloPanel = document.getElementById('soloMissionsPanel');
      const coopPanel = document.getElementById('coopMissionsPanel');

      if (age === 'coop') {
        soloPanel.classList.add('hidden');
        coopPanel.classList.remove('hidden');
        if (!silent) window.RoboVoice.speak('ふたりで きょうりょく！きょうだいタッグモード！', { priority: 'ui', interrupt: true });
        this.refreshHomeBadges();
      } else {
        soloPanel.classList.remove('hidden');
        coopPanel.classList.add('hidden');
        if (age === '4') {
          document.getElementById('tagMath').textContent = 'かず・おおきさ';
          document.getElementById('descMath').textContent = 'ほしを かぞえて いんせきを こわそう！';
          document.getElementById('tagShape').textContent = 'いろ・かたち';
          document.getElementById('descShape').textContent = 'パーツを はめて のりもの・きょうりゅう かんせい！';
          document.getElementById('tagLogic').textContent = 'なぞりめいろ';
          document.getElementById('descLogic').textContent = 'ゆびで みちを かいて カギと ゴールへ！';
          document.getElementById('tagWord').textContent = 'ひらがな・ことば';
          document.getElementById('descWord').textContent = 'えを みて ひらがなを えらんで ビーム！';
          const tc4 = document.getElementById('tagClock');
          const dc4 = document.getElementById('descClock');
          if (tc4) tc4.textContent = 'とけい・なんじ';
          if (dc4) dc4.textContent = 'とけいの はりを よんで ロケット はっしゃ！';
          const tm4 = document.getElementById('tagMoney');
          const dm4 = document.getElementById('descMoney');
          if (tm4) tm4.textContent = 'おかね・コイン';
          if (dm4) dm4.textContent = 'コインを かぞえて ぴったり はらおう！';
          if (!silent) window.RoboVoice.speak('4さい モード！すきな ゲームを えらんでね！', { priority: 'ui', interrupt: true });
        } else {
          document.getElementById('tagMath').textContent = '10づくり・けいさん';
          document.getElementById('descMath').textContent = 'すうじを つないで がったいビームを うとう！';
          document.getElementById('tagShape').textContent = 'はぐるま かいろ';
          document.getElementById('descShape').textContent = 'おおきい・ちいさい ギアで コアを まわそう！';
          document.getElementById('tagLogic').textContent = 'プログラミング';
          document.getElementById('descLogic').textContent = 'コマンドと くりかえしで ローバーを うごかそう！';
          document.getElementById('tagWord').textContent = 'かんじ・よみかた';
          document.getElementById('descWord').textContent = 'かんじの よみかたや かたちを クリアしよう！';
          const tc7 = document.getElementById('tagClock');
          const dc7 = document.getElementById('descClock');
          if (tc7) tc7.textContent = 'とけい・じかんけいさん';
          if (dc7) dc7.textContent = '5ふんきざみや じかんけいさんで はっしゃ！';
          const tm7 = document.getElementById('tagMoney');
          const dm7 = document.getElementById('descMoney');
          if (tm7) tm7.textContent = 'おかね・おつり';
          if (dm7) dm7.textContent = 'くみあわせ しはらい や おつりけいさん！';
          if (!silent) window.RoboVoice.speak('7さい モード！ひらめきミッションに ちょうせんだ！', { priority: 'ui', interrupt: true });
        }
        this.refreshHomeBadges();
      }
    },

    refreshHomeBadges() {
      const st = window.AdaptiveAI.state;
      const isCoop = st.selectedAge === 'coop';
      const slotIdx = st.selectedAge === '7' ? 1 : 0;
      const ownerEl = document.getElementById('starOwnerIcon');
      if (ownerEl) ownerEl.textContent = isCoop ? '🤝' : (slotIdx === 0 ? '🐣' : '🚀');

      const shownStars = isCoop ? window.AdaptiveAI.getTotalStars() : window.AdaptiveAI.getStars(slotIdx);
      document.getElementById('totalStarsCount').textContent = String(shownStars);

      const coopSummaryEl = document.getElementById('coopStarsSummary');
      if (coopSummaryEl) {
        coopSummaryEl.textContent = `🐣 おとうと ⭐${window.AdaptiveAI.getStars(0)} ／ 🚀 おにいちゃん ⭐${window.AdaptiveAI.getStars(1)}`;
      }

      const ageKey = st.selectedAge === '7' ? '7' : '4';
      document.getElementById('lvBadgeMath').textContent  = `Lv.${window.AdaptiveAI.getSkill(ageKey, 'math').level}`;
      document.getElementById('lvBadgeShape').textContent = `Lv.${window.AdaptiveAI.getSkill(ageKey, 'shape').level}`;
      document.getElementById('lvBadgeLogic').textContent = `Lv.${window.AdaptiveAI.getSkill(ageKey, 'logic').level}`;
      const lvWord = document.getElementById('lvBadgeWord');
      if (lvWord) lvWord.textContent = `Lv.${window.AdaptiveAI.getSkill(ageKey, 'word').level}`;
      const lvClock = document.getElementById('lvBadgeClock');
      if (lvClock) lvClock.textContent = `Lv.${window.AdaptiveAI.getSkill(ageKey, 'clock').level}`;
      const lvMoney = document.getElementById('lvBadgeMoney');
      if (lvMoney) lvMoney.textContent = `Lv.${window.AdaptiveAI.getSkill(ageKey, 'money').level}`;

      const canGacha = isCoop
        ? ((window.AdaptiveAI.getStars(0) >= 5 && window.AdaptiveAI.getLockedPartsPool(0).length > 0) ||
           (window.AdaptiveAI.getStars(1) >= 5 && window.AdaptiveAI.getLockedPartsPool(1).length > 0))
        : (window.AdaptiveAI.getStars(slotIdx) >= 5 && window.AdaptiveAI.getLockedPartsPool(slotIdx).length > 0);
      document.getElementById('gachaNotifyBadge').classList.toggle('hidden', !canGacha);
      this.refreshPlanetStrip();
    },

    refreshPlanetStrip() {
      if (!window.AdaptiveAI.getPlanetStatus) return;
      const ps = window.AdaptiveAI.getPlanetStatus();
      const stops = window.AdaptiveAI.getPlanetStops();
      const emEl = document.getElementById('planetStripEmoji');
      const ttlEl = document.getElementById('planetStripTitle');
      const dotsEl = document.getElementById('planetStripDots');
      const trEl = document.getElementById('planetTreasureDot');
      if (emEl) {
        emEl.innerHTML = `<img class="pm-planet-img" src="./img/planet_${ps.currentStop.id}.webp" alt="" width="34" height="34">`;
      }
      if (ttlEl) ttlEl.textContent = `${ps.lap}しゅうめ：${ps.currentStop.name}`;
      if (trEl) trEl.classList.toggle('hidden', ps.unclaimedKeys.length === 0);
      if (dotsEl) {
        dotsEl.innerHTML = stops.map((s, idx) => {
          const cls = idx === ps.currentIdx ? 'pm-dot cur' : idx < ps.currentIdx ? 'pm-dot done' : 'pm-dot';
          return `<span class="${cls}"></span>`;
        }).join('');
      }
    },

    openPlanetMapModal() {
      const st = window.AdaptiveAI.state;
      const target = st.selectedAge === 'coop' ? 'coop' : (st.selectedAge === '7' ? 1 : 0);
      const whoLabel = target === 'coop' ? '🤝 ふたりとも' : (target === 1 ? '🚀 おにいちゃん' : '🐣 おとうと');
      const noteEl = document.querySelector('#modal-planet-map .pm-sub-note');
      if (noteEl) {
        noteEl.textContent = `ゲームを クリアするたびに ロケットが すすむよ！🎁で【${whoLabel}】に スター！`;
      }
      const ps = window.AdaptiveAI.getPlanetStatus();
      const stops = window.AdaptiveAI.getPlanetStops();
      const unclaimed = window.AdaptiveAI.getUnclaimedTreasures();
      const unclaimedByStop = {};
      unclaimed.forEach((u) => {
        if (!unclaimedByStop[u.stop.id]) unclaimedByStop[u.stop.id] = u;
      });

      const titleEl = document.getElementById('planetMapTitle');
      if (titleEl) titleEl.textContent = `🗺️ わくせい マップ（${ps.lap}しゅうめ）`;

      const listEl = document.getElementById('planetMapList');
      if (listEl) {
        listEl.innerHTML = '';
        stops.forEach((stop, idx) => {
          const isCurrent = idx === ps.currentIdx;
          const isReached = idx <= ps.currentIdx;
          const tr = unclaimedByStop[stop.id];
          const row = document.createElement('div');
          row.className = 'planet-node ' + (idx % 2 === 0 ? 'pn-side-l' : 'pn-side-r') + (isCurrent ? ' current' : '') + (isReached ? ' reached' : '');

          let treasureHtml = '';
          if (stop.bonus > 0) {
            if (tr) {
              treasureHtml = `<button class="planet-treasure-btn ready" data-tkey="${tr.key}">🎁 +⭐${stop.bonus}</button>`;
            } else if (isReached) {
              treasureHtml = `<span class="planet-treasure-done">✅ ゲット！</span>`;
            } else {
              treasureHtml = `<span class="planet-treasure-lock">🔒 +⭐${stop.bonus}</span>`;
            }
          }

          row.innerHTML = `
            <div class="pn-icon">
              <img class="pn-planet-img" src="./img/planet_${stop.id}.webp" alt="" width="46" height="46">
              ${isCurrent ? '<span class="pn-rocket-badge">🚀</span>' : ''}
            </div>
            <div class="pn-body">
              <div class="pn-name">${stop.name}</div>
              <div class="pn-desc">${stop.desc}</div>
            </div>
            <div class="pn-right">${treasureHtml}</div>
          `;

          const tBtn = row.querySelector('.planet-treasure-btn');
          if (tBtn) {
            tBtn.addEventListener('click', () => {
              const res = window.AdaptiveAI.claimPlanetTreasure(tr.key, target);
              if (res.ok) {
                window.RoboAudio.stageClear();
                window.RoboVoice.speak(`おめでとう！たからばこから スター ${res.bonus}こ ゲット！`, { priority: 'praise', interrupt: true });
                this.refreshHomeBadges();
                this.openPlanetMapModal();
              }
            });
          }
          listEl.appendChild(row);
          if (idx < stops.length - 1) {
            const conn = document.createElement('div');
            conn.className = 'pn-route-connector' + (idx + 1 <= ps.currentIdx ? ' reached' : '') + (idx % 2 === 0 ? ' slant-r' : ' slant-l');
            conn.innerHTML = '<span class="pn-route-line"></span><span class="pn-route-dot"></span>';
            listEl.appendChild(conn);
          }
        });
      }

      const nextBtn = document.getElementById('btnPlanetLaunchNext');
      if (nextBtn && ps.nextStop) {
        nextBtn.textContent = `🚀 つぎ「${ps.nextStop.name}」へ！`;
      }
      const modal = document.getElementById('modal-planet-map');
      if (modal) modal.classList.remove('hidden');
    },

    launchSoloGame(gameType, age) {
      this.lastGameContext = { gameType, age };
      this.showScreen('screen-play');
      window.SoloGames.start(gameType, age, (summary) => {
        this.showResultModal(summary);
      });
    },

    launchCoopGame() {
      const lay = window.AdaptiveAI.state.coopLayout || 'side';
      this.lastGameContext = { gameType: 'coop', age: 'coop' };
      this.showScreen('screen-coop');
      window.CoopGame.start(lay, (summary) => {
        this.showResultModal(summary);
      });
    },

    returnToHome() {
      const st = window.AdaptiveAI.state;
      if (st.selectedAge !== 'coop') {
        st.activeRobotSlot = st.selectedAge === '7' ? 1 : 0;
        window.AdaptiveAI.save();
      }
      this.showScreen('screen-title');
      this.refreshHomeBadges();
      window.RoboAudio.playBgm('title');
    },

    showResultModal(summary) {
      const target = summary.age === 'coop' ? 'coop' : (summary.age === '7' ? 1 : 0);
      const daily = window.AdaptiveAI.recordDailyClear(target);
      const planet = window.AdaptiveAI.advancePlanetProgress ? window.AdaptiveAI.advancePlanetProgress() : null;
      const newBadges = window.AdaptiveAI.evaluateBadges();
      this.refreshHomeBadges();
      const comments = {
        math:  'かずと けいさんの パワーが ぐんぐん アップしたよ！',
        shape: 'かたちと しくみを みぬく エンジニアの ひらめきだね！',
        logic: 'じゅんばんを かんがえる プログラミングの てんさいだ！',
        word:  'ひらがなと かんじの ことばパワーが グングン アップしたよ！',
        clock: 'とけいと じかんの マスター！ロケットはっしゃ だいせいこう！',
        money: 'おかねの けいさんが バッチリ！おかいもの めいじんだね！',
        coop:  'ふたりの きょうだいパワーで うちゅうの へいわを まもったぞ！'
      };
      document.getElementById('resultTitle').textContent =
        summary.gameType === 'coop' ? '🌟 きょうだい だいしょうり！！ 🌟' : '🎉 ステージ クリア！！ 🎉';
      document.getElementById('resultStarsRow').textContent = '⭐'.repeat(Math.min(5, summary.starsEarned));
      document.getElementById('resultComment').textContent = comments[summary.gameType] || comments.math;
      let extraMsg = '';
      if (daily && daily.isNewToday) {
        if (target === 'coop' && Array.isArray(daily.awardedSlots) && daily.awardedSlots.length === 1) {
          extraMsg += ` / 📅 きょうの スタンプ +⭐3（${daily.awardedSlots[0] === 1 ? '🚀おにいちゃん' : '🐣おとうと'}）！`;
        } else if (target === 'coop') {
          extraMsg += ' / 📅 きょうの スタンプ +⭐3（ふたりとも）！';
        } else {
          extraMsg += ' / 📅 きょうの スタンプ +⭐3！';
        }
      }
      if (planet && planet.stop) {
        extraMsg += ` / 🗺️ ${planet.stop.name}へ とうちゃく！`;
        if (planet.newTreasure) extraMsg += ' 🎁 たからばこを あけよう！';
      }
      if (newBadges && newBadges.length > 0) {
        extraMsg += ` / 🎖️ バッジ: ${newBadges.map((b) => b.emoji + b.title).join(' ')}`;
      }
      const balanceText = target === 'coop'
        ? `ふたりとも +${summary.starsEarned}こ！（🐣⭐${window.AdaptiveAI.getStars(0)} ／ 🚀⭐${window.AdaptiveAI.getStars(1)}）`
        : `+${summary.starsEarned}こ ゲット！（${target === 1 ? '🚀おにいちゃん' : '🐣おとうと'} ⭐${window.AdaptiveAI.getStars(target)}こ）`;
      document.getElementById('resultRewardBox').textContent =
        `ごほうび スター ${balanceText}${extraMsg}`;
      document.getElementById('modal-result').classList.remove('hidden');
    },

    openBadgesModal() {
      const st = window.AdaptiveAI.state;
      const isCoop = st.selectedAge === 'coop';
      const slotIdx = st.selectedAge === '7' ? 1 : 0;
      const bySlot = Array.isArray(st.dailyStampsBySlot) ? st.dailyStampsBySlot : [[], []];
      const stamps0 = Array.isArray(bySlot[0]) ? bySlot[0] : [];
      const stamps1 = Array.isArray(bySlot[1]) ? bySlot[1] : [];
      const stamps = isCoop
        ? (Array.isArray(st.dailyStamps) ? st.dailyStamps : [])
        : (slotIdx === 1 ? stamps1 : stamps0);

      const countEl = document.getElementById('dailyStampCountLabel');
      if (countEl) countEl.textContent = String(stamps.length);

      const today = window.AdaptiveAI.getTodayKey();
      const got0 = stamps0.includes(today);
      const got1 = stamps1.includes(today);
      const subNoteEl = document.querySelector('#modal-badges .stamps-head small');
      if (subNoteEl) {
        if (isCoop) {
          if (got0 && got1) subNoteEl.textContent = 'ふたりとも きょうの ⭐+3 ゲットずみ！';
          else if (got0) subNoteEl.textContent = '🐣ゲットずみ ／ 🚀クリアで ⭐+3！';
          else if (got1) subNoteEl.textContent = '🐣クリアで ⭐+3 ／ 🚀ゲットずみ！';
          else subNoteEl.textContent = 'きょう 1かいめ クリアで ⭐+3！';
        } else {
          const gotCur = slotIdx === 1 ? got1 : got0;
          const who = slotIdx === 1 ? '🚀おにいちゃん' : '🐣おとうと';
          subNoteEl.textContent = gotCur
            ? `${who} きょうの ⭐+3 ゲットずみ！`
            : `${who} きょう 1かいめ クリアで ⭐+3！`;
        }
      }

      const stampsRow = document.getElementById('dailyStampsRow');
      if (stampsRow) {
        stampsRow.innerHTML = '';
        const cardIdx = stamps.length > 0 ? Math.floor((stamps.length - 1) / 7) : 0;
        const filledCount = stamps.length > 0 ? ((stamps.length - 1) % 7) + 1 : 0;
        for (let i = 0; i < 7; i++) {
          const filled = i < filledCount;
          const div = document.createElement('div');
          div.className = 'stamp-slot' + (filled ? ' done' : '');
          div.textContent = filled ? '⭐' : `${cardIdx * 7 + i + 1}`;
          stampsRow.appendChild(div);
        }
      }

      window.AdaptiveAI.evaluateBadges();
      const earnedIds = Array.isArray(st.badges) ? st.badges : [];
      const grid = document.getElementById('badgesCollectionGrid');
      if (grid) {
        grid.innerHTML = '';
        window.AdaptiveAI.getBadgeDefs().forEach((def) => {
          const ok = earnedIds.includes(def.id);
          const card = document.createElement('div');
          card.className = 'badge-tile' + (ok ? ' earned' : '');
          card.innerHTML = `
            <div class="badge-tile-icon">${ok ? def.emoji : '🔒'}</div>
            <div>
              <div class="badge-tile-title">${def.title}</div>
              <div class="badge-tile-desc">${def.desc}</div>
            </div>
          `;
          grid.appendChild(card);
        });
      }
      const modal = document.getElementById('modal-badges');
      if (modal) modal.classList.remove('hidden');
    },

    renderParentReport() {
      const rep = document.getElementById('parentReportContent');
      if (!rep) return;
      const s4 = window.AdaptiveAI.state.skills['4'];
      const s7 = window.AdaptiveAI.state.skills['7'];
      const rows = [
        { age: '4', dom: 'math',  label: '🐣 4さい かず',     sk: s4.math },
        { age: '4', dom: 'shape', label: '🐣 4さい かたち',   sk: s4.shape },
        { age: '4', dom: 'logic', label: '🐣 4さい めいろ',   sk: s4.logic },
        { age: '4', dom: 'word',  label: '🐣 4さい ひらがな', sk: s4.word },
        { age: '4', dom: 'clock', label: '🐣 4さい とけい',   sk: s4.clock },
        { age: '4', dom: 'money', label: '🐣 4さい おかね',   sk: s4.money },
        { age: '7', dom: 'math',  label: '🚀 7さい けいさん', sk: s7.math },
        { age: '7', dom: 'shape', label: '🚀 7さい はぐるま', sk: s7.shape },
        { age: '7', dom: 'logic', label: '🚀 7さい ろんり',   sk: s7.logic },
        { age: '7', dom: 'word',  label: '🚀 7さい かんじ',   sk: s7.word },
        { age: '7', dom: 'clock', label: '🚀 7さい とけい',   sk: s7.clock },
        { age: '7', dom: 'money', label: '🚀 7さい おかね',   sk: s7.money }
      ];
      const totalParts = window.RoboParts
        ? Object.keys(window.RoboParts).reduce((s, c) => s + window.RoboParts[c].length, 0)
        : 48;
      rep.innerHTML = rows.map((r) => {
        const pct = Math.min(100, Math.round((r.sk.level / 8) * 100));
        return `
          <div class="rep-row">
            <span class="rep-label">${r.label} (Lv.${r.sk.level})</span>
            <div class="rep-track"><div class="rep-fill" style="width:${pct}%"></div></div>
            <div class="rep-lv-ctrls">
              <button class="rep-lv-btn" data-lv-age="${r.age}" data-lv-dom="${r.dom}" data-lv-delta="-1" aria-label="レベルさげる">−</button>
              <button class="rep-lv-btn" data-lv-age="${r.age}" data-lv-dom="${r.dom}" data-lv-delta="1" aria-label="レベルあげる">＋</button>
            </div>
            <span class="rep-solved">${r.sk.solved}もん</span>
          </div>
        `;
      }).join('') +
        `<div style="font-size:0.78rem;color:#ffe082;margin-top:4px;">🤝 きょうだい がったいバトル げきはすう: ${window.AdaptiveAI.state.coopClears || 0}かい</div>` +
        `<div style="font-size:0.76rem;color:#80f0ff;margin-top:4px;">🐣 おとうと：⭐${window.AdaptiveAI.getStars(0)}（パーツ ${window.AdaptiveAI.getOwnedPartsCount(0)}/${totalParts}） ／ 🚀 おにいちゃん：⭐${window.AdaptiveAI.getStars(1)}（パーツ ${window.AdaptiveAI.getOwnedPartsCount(1)}/${totalParts}）</div>`;

      rep.querySelectorAll('.rep-lv-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.RoboAudio.tap();
          const a = btn.getAttribute('data-lv-age');
          const d = btn.getAttribute('data-lv-dom');
          const delta = Number(btn.getAttribute('data-lv-delta')) || 0;
          const cur = window.AdaptiveAI.getSkill(a, d).level;
          window.AdaptiveAI.setSkillLevel(a, d, cur + delta);
          this.renderParentReport();
          this.refreshHomeBadges();
        });
      });
    },

    openParentModal() {
      // VOICEVOX スピーカー選択グリッド更新
      window.RoboVoice.checkServerStatus().then(() => {
        const badge = document.getElementById('vvStatusBadge');
        if (badge) {
          badge.textContent = window.RoboVoice.vvAvailable
            ? '🟢 VOICEVOX かどうちゅう'
            : '🟡 サーバー みせつぞく';
        }
        this.renderParentSpeakerGrid();
        this.syncSpeakerBadge();
      });
      this.renderParentSpeakerGrid();
      this.renderParentReport();
      this.syncSleepTimerUI();
      const trMsg = document.getElementById('saveTransferMsg');
      if (trMsg) trMsg.textContent = '';

      // HTTPS公開URLを優先表示しつつ、ローカルserver.py稼働時はLAN URLも取得可能にする
      const updateQr = (url) => {
        document.getElementById('lanUrlDisplay').textContent = url;
        document.getElementById('qrCodeContainer').innerHTML = QRGenerator.toSVG(url);
      };

      const isHttpsHosted = window.location.protocol === 'https:';
      updateQr(isHttpsHosted ? window.location.href : PUBLIC_PWA_URL);
      if (window.location.protocol === 'http:' && window.location.port === '8777') {
        fetch('/api/ip').then((r) => r.ok ? r.json() : null).then((data) => {
          if (data && data.url && window.location.hostname === '127.0.0.1') {
            updateQr(data.url);
          }
        }).catch(() => {});
      }

      document.getElementById('modal-parent').classList.remove('hidden');
    },

    renderParentSpeakerGrid() {
      const grid = document.getElementById('vvSpeakerGrid');
      if (!grid) return;
      grid.innerHTML = '';
      window.RoboVoice.presets.forEach((p) => {
        const btn = document.createElement('button');
        btn.className = 'vv-spk-btn' + (p.id === window.RoboVoice.speakerId ? ' active' : '');
        btn.innerHTML = `<span>${p.emoji}</span><span>${p.name}<br><small style="color:#b9f6ca">${p.style}</small></span>`;
        btn.addEventListener('click', () => {
          window.RoboAudio.tap();
          window.RoboVoice.setSpeaker(p.id);
          window.AdaptiveAI.state.voiceSpeakerId = p.id;
          window.AdaptiveAI.save();
          this.syncSpeakerBadge();
          this.renderParentSpeakerGrid();
          window.RoboVoice.speak(p.sample, true);
        });
        grid.appendChild(btn);
      });
    },

    startHeroRoboLoop() {
      const cv = document.getElementById('heroRoboCanvas');
      if (!cv || this.heroRafId) return;
      const ctx = cv.getContext('2d');
      const logicalW = 320;
      const logicalH = 260;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(logicalW * dpr);
      cv.height = Math.round(logicalH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const drawHoloBase = (x, y, rX, tSec) => {
        ctx.save();
        const g = ctx.createRadialGradient(x, y, 4, x, y, rX);
        g.addColorStop(0, 'rgba(0, 229, 255, 0.36)');
        g.addColorStop(0.65, 'rgba(0, 200, 255, 0.12)');
        g.addColorStop(1, 'rgba(0, 200, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, rX, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.25);
        ctx.rotate(tSec * 1.15);
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.65)';
        ctx.lineWidth = 4;
        ctx.setLineDash([20, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, rX * 0.86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-tSec * 2.2);
        ctx.strokeStyle = 'rgba(255, 214, 0, 0.6)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, rX * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        ctx.restore();
      };

      let last = performance.now();

      const loop = (now) => {
        if (this.currentScreen !== 'screen-title') {
          this.heroRafId = null;
          return;
        }
        if (!document.hidden) {
          const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
          last = now;
          if (this.heroPoseTimer > 0) {
            this.heroPoseTimer -= dt;
            if (this.heroPoseTimer <= 0) this.heroPose = 'idle';
          }
          ctx.clearRect(0, 0, logicalW, logicalH);
          const tSec = now * 0.001;
          const age = window.AdaptiveAI.state.selectedAge;
          if (age === 'coop') {
            drawHoloBase(102, 214, 54, tSec);
            drawHoloBase(218, 214, 54, tSec + 0.9);
            window.RoboRenderer.drawRobot(ctx, 102, 138, 0.85, window.AdaptiveAI.state.robots[0], { time: tSec, pose: this.heroPose });
            window.RoboRenderer.drawRobot(ctx, 218, 138, 0.85, window.AdaptiveAI.state.robots[1], { time: tSec + 0.8, pose: this.heroPose });
          } else {
            drawHoloBase(160, 213, 70, tSec);
            const cfg = window.AdaptiveAI.getCurrentRobot(age);
            window.RoboRenderer.drawRobot(ctx, 160, 125, 0.96, cfg, { time: tSec, pose: this.heroPose });
          }
        } else {
          last = now;
        }
        this.heroRafId = requestAnimationFrame(loop);
      };
      this.heroRafId = requestAnimationFrame(loop);
    },

    registerPWA() {
      if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
        const hadController = Boolean(navigator.serviceWorker.controller);
        let reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (hadController && !reloaded) {
            reloaded = true;
            window.location.reload();
          }
        });
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    }
  };

  window.QRGenerator = QRGenerator;
  window.AppMain = AppMain;

  window.addEventListener('DOMContentLoaded', () => {
    AppMain.init();
  });
})();
