(function () {
  'use strict';

  const STORAGE_KEY = 'robo_labo_kids_save_v2';
  const ALL_DOMAINS = ['math', 'shape', 'logic', 'word', 'clock', 'money'];
  const PLANET_STOPS = [
    { id: 'earth',   emoji: '🌍', name: 'ちきゅう きち',       desc: 'たんけんの スタート！',            bonus: 0,  game: 'math' },
    { id: 'moon',    emoji: '🌕', name: 'つき の ステージ',    desc: 'クレーターを とびこえよう！',      bonus: 3,  game: 'math' },
    { id: 'mars',    emoji: '🔴', name: 'あかい ほし かせい',  desc: 'ローバーで だいぼうけん！',        bonus: 4,  game: 'logic' },
    { id: 'jupiter', emoji: '🟠', name: 'きょだい もくせい',   desc: 'おおあらしを ぬけよう！',          bonus: 5,  game: 'shape' },
    { id: 'saturn',  emoji: '🪐', name: 'わっかの どせい',     desc: 'リングの うえを ジャンプ！',       bonus: 5,  game: 'word' },
    { id: 'uranus',  emoji: '🩵', name: 'こおりの てんのうせい', desc: 'とけいの パワーで すすもう！',   bonus: 6,  game: 'clock' },
    { id: 'neptune', emoji: '🔵', name: 'あおい かいおうせい', desc: 'スペースショップで おかいもの！',  bonus: 6,  game: 'money' },
    { id: 'galaxy',  emoji: '🌌', name: 'ぎんが ステーション', desc: 'たからばこ だいゴール！！',        bonus: 10, game: 'coop' }
  ];

  function makeSkillEntry() {
    return { level: 1, exp: 0, streak: 0, missStreak: 0, solved: 0, attempts: 0, recent: [] };
  }

  const PART_CATS = ['head', 'body', 'arm', 'leg', 'color'];

  function createStarterUnlocked() {
    const unlocked = { head: [], body: [], arm: [], leg: [], color: [] };
    if (window.RoboParts) {
      PART_CATS.forEach((cat) => {
        unlocked[cat] = window.RoboParts[cat].filter((p) => p.starter).map((p) => p.id);
      });
    }
    return unlocked;
  }

  function normalizeUnlockedObj(rawObj, starterObj) {
    const out = { head: [], body: [], arm: [], leg: [], color: [] };
    PART_CATS.forEach((cat) => {
      const base = Array.isArray(starterObj[cat]) ? starterObj[cat] : [];
      const cur = (rawObj && typeof rawObj === 'object' && Array.isArray(rawObj[cat])) ? rawObj[cat] : [];
      out[cat] = Array.from(new Set([...base, ...cur.filter((id) => typeof id === 'string')]));
    });
    return out;
  }

  function attachSlotMirrors(st) {
    delete st.stars;
    delete st.unlocked;
    Object.defineProperty(st, 'stars', {
      enumerable: true,
      configurable: true,
      get() {
        const idx = st.activeRobotSlot === 1 ? 1 : 0;
        return (Array.isArray(st.starsBySlot) ? st.starsBySlot[idx] : 0) || 0;
      },
      set(val) {
        if (!Array.isArray(st.starsBySlot) || st.starsBySlot.length < 2) {
          st.starsBySlot = [8, 8];
        }
        const idx = st.activeRobotSlot === 1 ? 1 : 0;
        const n = Number(val);
        st.starsBySlot[idx] = Number.isFinite(n) && n >= 0 ? n : 0;
      }
    });
    Object.defineProperty(st, 'unlocked', {
      enumerable: true,
      configurable: true,
      get() {
        const idx = st.activeRobotSlot === 1 ? 1 : 0;
        return st.unlockedBySlot[idx];
      },
      set(val) {
        if (!Array.isArray(st.unlockedBySlot) || st.unlockedBySlot.length < 2) {
          st.unlockedBySlot = [createStarterUnlocked(), createStarterUnlocked()];
        }
        const idx = st.activeRobotSlot === 1 ? 1 : 0;
        st.unlockedBySlot[idx] = normalizeUnlockedObj(val, createStarterUnlocked());
      }
    });
    return st;
  }

  function createRawDefaultState() {
    return {
      starsBySlot: [8, 8],
      selectedAge: '4',
      coopLayout: 'side',
      soundOn: true,
      voiceOn: true,
      voiceSpeakerId: 3,
      activeRobotSlot: 0,
      robots: [
        // スロット0: 4さい（おとうとロボ）恐竜カスタム
        { head: 'tyranno', body: 'dino', arm: 'claw', leg: 'dino', color: 'red' },
        // スロット1: 7さい（おにいちゃんロボ）アストロカスタム
        { head: 'astro', body: 'core', arm: 'punch', leg: 'jet', color: 'cyan' }
      ],
      unlockedBySlot: [createStarterUnlocked(), createStarterUnlocked()],
      skills: {
        '4': {
          math:  makeSkillEntry(),
          shape: makeSkillEntry(),
          logic: makeSkillEntry(),
          word:  makeSkillEntry(),
          clock: makeSkillEntry(),
          money: makeSkillEntry()
        },
        '7': {
          math:  makeSkillEntry(),
          shape: makeSkillEntry(),
          logic: makeSkillEntry(),
          word:  makeSkillEntry(),
          clock: makeSkillEntry(),
          money: makeSkillEntry()
        }
      },
      // P2 #8: タッグモード専用の統計をソロ習熟度から完全に分離
      coopStats: {
        chargerHits: 0,
        commanderHits: 0,
        commanderAttempts: 0
      },
      coopStage: 1,
      coopClears: 0,
      dailyStamps: [],
      dailyStampsBySlot: [[], []],
      zukanQuizClears: 0,
      badges: [],
      planetSteps: 0,
      claimedPlanetTreasures: [],
      sleepTimerMinutes: 0
    };
  }

  function createDefaultState() {
    return attachSlotMirrors(createRawDefaultState());
  }

  const AdaptiveAI = {
    state: createDefaultState(),

    init() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('robo_labo_kids_save_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          const def = createRawDefaultState();
          const st = Object.assign(def, parsed);
          delete st.stars;
          delete st.unlocked;
          ['4', '7'].forEach((age) => {
            st.skills[age] = Object.assign({}, createRawDefaultState().skills[age], (parsed.skills && parsed.skills[age]) || {});
            ALL_DOMAINS.forEach((dom) => {
              st.skills[age][dom] = Object.assign(makeSkillEntry(), st.skills[age][dom]);
              if (!Array.isArray(st.skills[age][dom].recent)) {
                st.skills[age][dom].recent = [];
              }
            });
          });
          st.coopStats = Object.assign(createRawDefaultState().coopStats, parsed.coopStats || {});

          const legacyStars = (typeof parsed.stars === 'number' && Number.isFinite(parsed.stars) && parsed.stars >= 0)
            ? parsed.stars
            : 8;
          if (Array.isArray(parsed.starsBySlot) && parsed.starsBySlot.length >= 2) {
            st.starsBySlot = [0, 1].map((idx) => {
              const v = parsed.starsBySlot[idx];
              return (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? v : legacyStars;
            });
          } else {
            st.starsBySlot = [legacyStars, legacyStars];
          }

          if (!Array.isArray(st.dailyStamps)) st.dailyStamps = [];
          if (Array.isArray(parsed.dailyStampsBySlot) && parsed.dailyStampsBySlot.length >= 2) {
            st.dailyStampsBySlot = [0, 1].map((idx) =>
              Array.isArray(parsed.dailyStampsBySlot[idx])
                ? parsed.dailyStampsBySlot[idx].filter((d) => typeof d === 'string')
                : []
            );
          } else {
            const baseDays = st.dailyStamps.filter((d) => typeof d === 'string');
            st.dailyStampsBySlot = [baseDays.slice(), baseDays.slice()];
          }
          if (typeof st.zukanQuizClears !== 'number') st.zukanQuizClears = 0;
          if (!Array.isArray(st.badges)) st.badges = [];
          if (typeof st.planetSteps !== 'number' || !Number.isFinite(st.planetSteps) || st.planetSteps < 0) {
            st.planetSteps = 0;
          }
          if (!Array.isArray(st.claimedPlanetTreasures)) st.claimedPlanetTreasures = [];
          if (![0, 10, 15, 30].includes(Number(st.sleepTimerMinutes))) {
            st.sleepTimerMinutes = 0;
          } else {
            st.sleepTimerMinutes = Number(st.sleepTimerMinutes);
          }

          if (parsed.activeRobotSlot === 0 || parsed.activeRobotSlot === 1) {
            st.activeRobotSlot = parsed.activeRobotSlot;
          } else {
            st.activeRobotSlot = st.selectedAge === '7' ? 1 : 0;
          }

          const defRobots = createRawDefaultState().robots;
          if (!Array.isArray(parsed.robots) || parsed.robots.length < 2) {
            st.robots = defRobots;
          } else {
            st.robots = [0, 1].map((idx) => {
              const curR = parsed.robots[idx];
              return (curR && typeof curR === 'object' && !Array.isArray(curR))
                ? Object.assign({}, defRobots[idx], curR)
                : defRobots[idx];
            });
          }

          const starter = createStarterUnlocked();
          if (Array.isArray(parsed.unlockedBySlot) && parsed.unlockedBySlot.length >= 2) {
            st.unlockedBySlot = [0, 1].map((idx) => normalizeUnlockedObj(parsed.unlockedBySlot[idx], starter));
          } else if (parsed.unlocked && typeof parsed.unlocked === 'object') {
            const migrated = normalizeUnlockedObj(parsed.unlocked, starter);
            st.unlockedBySlot = [
              normalizeUnlockedObj(migrated, starter),
              normalizeUnlockedObj(migrated, starter)
            ];
          } else {
            st.unlockedBySlot = [createStarterUnlocked(), createStarterUnlocked()];
          }

          [0, 1].forEach((idx) => {
            PART_CATS.forEach((cat) => {
              const curId = st.robots[idx][cat];
              const ownedList = st.unlockedBySlot[idx][cat] || [];
              const existsInCatalog = !window.RoboParts || !Array.isArray(window.RoboParts[cat]) ||
                window.RoboParts[cat].some((p) => p.id === curId);
              if (typeof curId !== 'string' || !existsInCatalog || !ownedList.includes(curId)) {
                st.robots[idx][cat] = defRobots[idx][cat];
              }
            });
          });

          this.state = attachSlotMirrors(st);
        }
      } catch (_) {
        this.state = createDefaultState();
      }
      return this.state;
    },

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (_) {}
    },

    getSkill(age, domain) {
      const a = age === '7' ? '7' : '4';
      return this.state.skills[a][domain] || this.state.skills[a].math;
    },

    resolveSlot(slotOrAge) {
      if (slotOrAge === 0 || slotOrAge === '0' || slotOrAge === '4') return 0;
      if (slotOrAge === 1 || slotOrAge === '1' || slotOrAge === '7') return 1;
      return this.state.activeRobotSlot === 1 ? 1 : 0;
    },

    getCurrentRobot(ageHint) {
      if (ageHint === '4') return this.state.robots[0];
      if (ageHint === '7') return this.state.robots[1];
      return this.state.robots[this.state.activeRobotSlot] || this.state.robots[0];
    },

    getStars(slotOrAge) {
      if (!Array.isArray(this.state.starsBySlot) || this.state.starsBySlot.length < 2) {
        this.state.starsBySlot = [8, 8];
      }
      const idx = this.resolveSlot(slotOrAge);
      return this.state.starsBySlot[idx] || 0;
    },

    getTotalStars() {
      if (!Array.isArray(this.state.starsBySlot) || this.state.starsBySlot.length < 2) {
        return this.state.stars || 0;
      }
      return (this.state.starsBySlot[0] || 0) + (this.state.starsBySlot[1] || 0);
    },

    addStars(amount, slotOrAge) {
      if (!Array.isArray(this.state.starsBySlot) || this.state.starsBySlot.length < 2) {
        this.state.starsBySlot = [8, 8];
      }
      if (slotOrAge === 'both' || slotOrAge === 'coop') {
        this.state.starsBySlot[0] = Math.max(0, (this.state.starsBySlot[0] || 0) + amount);
        this.state.starsBySlot[1] = Math.max(0, (this.state.starsBySlot[1] || 0) + amount);
        this.save();
        return this.getTotalStars();
      }
      const idx = this.resolveSlot(slotOrAge);
      this.state.starsBySlot[idx] = Math.max(0, (this.state.starsBySlot[idx] || 0) + amount);
      this.save();
      return this.state.starsBySlot[idx];
    },

    /* P2 #8: タッグモード専用の行動記録（ソロ習熟度Lvを汚染しない） */
    recordCoopAction(role, isCorrect) {
      if (!this.state.coopStats) {
        this.state.coopStats = { chargerHits: 0, commanderHits: 0, commanderAttempts: 0 };
      }
      if (role === 'charger') {
        if (isCorrect) this.state.coopStats.chargerHits++;
      } else {
        this.state.coopStats.commanderAttempts++;
        if (isCorrect) this.state.coopStats.commanderHits++;
      }
      this.save();
    },

    /* P2 #9: 昇格だけでなく直近5問の正答率40%未満（1勝以下）で優しくレベルを1下げる双方向適応AI */
    recordAttempt(age, domain, isCorrect, elapsedMs = 4000) {
      const sk = this.getSkill(age, domain);
      sk.attempts++;
      if (!Array.isArray(sk.recent)) sk.recent = [];
      sk.recent.push(isCorrect ? 1 : 0);
      if (sk.recent.length > 5) sk.recent.shift();

      let leveledUp = false;
      let leveledDown = false;

      if (isCorrect) {
        sk.solved++;
        sk.streak++;
        sk.missStreak = 0;
        const speedBonus = elapsedMs < 5500 ? 18 : 12;
        const streakBonus = Math.min(12, sk.streak * 3);
        sk.exp += speedBonus + streakBonus;

        const needed = 35 + sk.level * 15;
        if (sk.exp >= needed && sk.level < 8) {
          sk.exp -= needed;
          sk.level++;
          sk.recent = [];
          leveledUp = true;
        }
      } else {
        sk.streak = 0;
        sk.missStreak++;
        if (sk.recent.length >= 5) {
          const wins = sk.recent.reduce((s, v) => s + v, 0);
          if (wins < 2 && sk.level > 1) {
            sk.level--;
            sk.exp = 0;
            sk.recent = [];
            leveledDown = true;
          }
        }
      }

      this.save();
      return { level: sk.level, streak: sk.streak, missStreak: sk.missStreak, leveledUp, leveledDown };
    },

    needsHint(age, domain) {
      const sk = this.getSkill(age, domain);
      return sk.missStreak >= 1;
    },

    getUnlocked(slotOrAge) {
      if (!Array.isArray(this.state.unlockedBySlot) || this.state.unlockedBySlot.length < 2) {
        this.state.unlockedBySlot = [createStarterUnlocked(), createStarterUnlocked()];
      }
      const idx = this.resolveSlot(slotOrAge);
      if (!this.state.unlockedBySlot[idx] || typeof this.state.unlockedBySlot[idx] !== 'object') {
        this.state.unlockedBySlot[idx] = createStarterUnlocked();
      }
      return this.state.unlockedBySlot[idx];
    },

    getOwnedPartsCount(slotOrAge) {
      const un = this.getUnlocked(slotOrAge);
      return PART_CATS.reduce((acc, c) => acc + (Array.isArray(un[c]) ? un[c].length : 0), 0);
    },

    getLockedPartsPool(slotOrAge) {
      const pool = [];
      if (!window.RoboParts) return pool;
      const un = this.getUnlocked(slotOrAge);
      Object.keys(window.RoboParts).forEach((cat) => {
        const owned = un[cat] || [];
        window.RoboParts[cat].forEach((part) => {
          if (!owned.includes(part.id)) {
            pool.push({ cat, part });
          }
        });
      });
      return pool;
    },

    unlockRandomPart(slotOrAge) {
      const idx = this.resolveSlot(slotOrAge);
      const pool = this.getLockedPartsPool(idx);
      if (pool.length === 0) return null;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const un = this.getUnlocked(idx);
      if (!Array.isArray(un[pick.cat])) un[pick.cat] = [];
      un[pick.cat].push(pick.part.id);
      this.save();
      return pick;
    },

    getTodayKey() {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    },

    recordDailyClear(slotOrAge) {
      if (!Array.isArray(this.state.dailyStamps)) this.state.dailyStamps = [];
      if (!Array.isArray(this.state.dailyStampsBySlot) || this.state.dailyStampsBySlot.length < 2) {
        const base = this.state.dailyStamps.filter((d) => typeof d === 'string');
        this.state.dailyStampsBySlot = [base.slice(), base.slice()];
      }
      const today = this.getTodayKey();
      if (!this.state.dailyStamps.includes(today)) {
        this.state.dailyStamps.push(today);
      }
      let isNewToday = false;
      const awardedSlots = [];
      if (slotOrAge === 'both' || slotOrAge === 'coop') {
        [0, 1].forEach((idx) => {
          if (!Array.isArray(this.state.dailyStampsBySlot[idx])) this.state.dailyStampsBySlot[idx] = [];
          if (!this.state.dailyStampsBySlot[idx].includes(today)) {
            this.state.dailyStampsBySlot[idx].push(today);
            this.addStars(3, idx);
            awardedSlots.push(idx);
            isNewToday = true;
          }
        });
        if (!isNewToday) this.save();
      } else {
        const idx = this.resolveSlot(slotOrAge);
        if (!Array.isArray(this.state.dailyStampsBySlot[idx])) this.state.dailyStampsBySlot[idx] = [];
        if (!this.state.dailyStampsBySlot[idx].includes(today)) {
          this.state.dailyStampsBySlot[idx].push(today);
          this.addStars(3, idx);
          awardedSlots.push(idx);
          isNewToday = true;
        } else {
          this.save();
        }
      }
      return { isNewToday, awardedSlots, totalDays: this.state.dailyStamps.length, today };
    },

    getBadgeDefs() {
      return [
        { id: 'first_clear', emoji: '🌟', title: 'はじめて クリア',           desc: 'どれか 1かい ゲームを クリアしよう' },
        { id: 'clock_hero',  emoji: '⏰', title: 'とけい マスター',           desc: 'タイム・ランチャーを あそんで クリアしよう' },
        { id: 'zukan_dr',    emoji: '📖', title: 'ずかん はかせ',             desc: 'ひらめき ずかんクイズを クリアしよう' },
        { id: 'tag_hero',    emoji: '🤝', title: 'きょうだい ヒーロー',       desc: 'ふたりタッグで かいじゅうを たおそう' },
        { id: 'parts_15',    emoji: '🔧', title: 'メカ ビルダー',             desc: 'ロボパーツを 15こ あつめよう' },
        { id: 'parts_30',    emoji: '⚙️', title: 'ちょうごうきん コレクター', desc: 'ロボパーツを 30こ あつめよう' },
        { id: 'streak_3',    emoji: '📅', title: '3にち たんけんたい',        desc: 'まいにち スタンプを 3にち あつめよう' },
        { id: 'all_games',   emoji: '👑', title: 'ぜんぶの ゲーム せいは',    desc: '6しゅるいの ゲームを ぜんぶ あそぼう' }
      ];
    },

    evaluateBadges() {
      if (!Array.isArray(this.state.badges)) this.state.badges = [];
      const s4 = (this.state.skills && this.state.skills['4']) || {};
      const s7 = (this.state.skills && this.state.skills['7']) || {};
      const totalSolved = ALL_DOMAINS.reduce((acc, d) => acc + (s4[d] ? s4[d].solved : 0) + (s7[d] ? s7[d].solved : 0), 0);
      const clockSolved = (s4.clock ? s4.clock.solved : 0) + (s7.clock ? s7.clock.solved : 0);
      const playedAllGames = ALL_DOMAINS.every((d) => ((s4[d] ? s4[d].solved : 0) + (s7[d] ? s7[d].solved : 0)) >= 1);
      const ownedCount = Math.max(this.getOwnedPartsCount(0), this.getOwnedPartsCount(1));
      const stampsCount = Array.isArray(this.state.dailyStamps) ? this.state.dailyStamps.length : 0;

      const checks = {
        first_clear: totalSolved >= 1 || (this.state.coopClears || 0) >= 1 || (this.state.zukanQuizClears || 0) >= 1,
        clock_hero:  clockSolved >= 5,
        zukan_dr:    (this.state.zukanQuizClears || 0) >= 1,
        tag_hero:    (this.state.coopClears || 0) >= 1,
        parts_15:    ownedCount >= 15,
        parts_30:    ownedCount >= 30,
        streak_3:    stampsCount >= 3,
        all_games:   playedAllGames
      };

      const newlyEarned = [];
      this.getBadgeDefs().forEach((def) => {
        if (checks[def.id] && !this.state.badges.includes(def.id)) {
          this.state.badges.push(def.id);
          newlyEarned.push(def);
        }
      });
      if (newlyEarned.length > 0) this.save();
      return newlyEarned;
    },

    /* =======================================================================
     * 案D: わくせい たんけんマップ API
     * ======================================================================= */
    getPlanetStops() {
      return PLANET_STOPS;
    },

    getUnclaimedTreasures() {
      const steps = Math.max(0, Math.min(2000, Math.floor(this.state.planetSteps || 0)));
      const claimed = Array.isArray(this.state.claimedPlanetTreasures) ? this.state.claimedPlanetTreasures : [];
      const out = [];
      for (let s = 1; s <= steps; s++) {
        const lap = Math.floor(s / PLANET_STOPS.length) + 1;
        const stop = PLANET_STOPS[s % PLANET_STOPS.length];
        const key = `${lap}:${stop.id}`;
        if (stop.bonus > 0 && !claimed.includes(key)) {
          out.push({ key, lap, stop });
        }
      }
      return out;
    },

    getPlanetStatus() {
      const steps = Math.max(0, Math.floor(this.state.planetSteps || 0));
      const lap = Math.floor(steps / PLANET_STOPS.length) + 1;
      const currentIdx = steps % PLANET_STOPS.length;
      const currentStop = PLANET_STOPS[currentIdx];
      const nextStop = PLANET_STOPS[(steps + 1) % PLANET_STOPS.length];
      const unclaimedKeys = this.getUnclaimedTreasures().map((t) => t.key);
      return { steps, lap, currentIdx, currentStop, nextStop, unclaimedKeys };
    },

    advancePlanetProgress() {
      if (typeof this.state.planetSteps !== 'number' || !Number.isFinite(this.state.planetSteps) || this.state.planetSteps < 0) {
        this.state.planetSteps = 0;
      }
      this.state.planetSteps += 1;
      const steps = this.state.planetSteps;
      const lap = Math.floor(steps / PLANET_STOPS.length) + 1;
      const stop = PLANET_STOPS[steps % PLANET_STOPS.length];
      const treasureKey = `${lap}:${stop.id}`;
      const claimed = Array.isArray(this.state.claimedPlanetTreasures) ? this.state.claimedPlanetTreasures : [];
      const hasNewTreasure = stop.bonus > 0 && !claimed.includes(treasureKey);
      this.save();
      return {
        steps,
        lap,
        stop,
        isNewStop: true,
        treasureKey,
        newTreasure: hasNewTreasure ? { key: treasureKey, lap, stop } : null
      };
    },

    claimPlanetTreasure(key, slotOrAge) {
      if (!Array.isArray(this.state.claimedPlanetTreasures)) this.state.claimedPlanetTreasures = [];
      if (this.state.claimedPlanetTreasures.includes(key)) {
        return { ok: false, reason: 'already_claimed' };
      }
      const match = this.getUnclaimedTreasures().find((t) => t.key === key);
      if (!match) {
        return { ok: false, reason: 'not_unlocked' };
      }
      this.state.claimedPlanetTreasures.push(key);
      this.addStars(match.stop.bonus, slotOrAge);
      this.evaluateBadges();
      this.save();
      return { ok: true, bonus: match.stop.bonus, stop: match.stop, isBoth: slotOrAge === 'both' || slotOrAge === 'coop' };
    },

    /* =======================================================================
     * 案E: 保護者設定（レベル手動調整・おやすみタイマー・セーブ引き継ぎ）
     * ======================================================================= */
    setSkillLevel(age, domain, nextLevel) {
      const a = age === '7' ? '7' : '4';
      const dom = ALL_DOMAINS.includes(domain) ? domain : 'math';
      const sk = this.getSkill(a, dom);
      const lv = Math.max(1, Math.min(8, Math.round(Number(nextLevel) || 1)));
      sk.level = lv;
      sk.exp = 0;
      sk.recent = [];
      this.save();
      return sk.level;
    },

    setSleepTimerMinutes(mins) {
      const val = Number(mins);
      const norm = [0, 10, 15, 30].includes(val) ? val : 0;
      this.state.sleepTimerMinutes = norm;
      this.save();
      return norm;
    },

    exportSaveCode() {
      const json = JSON.stringify(this.state);
      return 'RLK1:' + btoa(unescape(encodeURIComponent(json)));
    },

    importSaveCode(code) {
      if (typeof code !== 'string') {
        return { ok: false, error: 'コードが ただしくありません' };
      }
      const trimmed = code.trim();
      if (!trimmed) {
        return { ok: false, error: 'コードが ただしくありません' };
      }
      try {
        let jsonStr = trimmed;
        if (trimmed.startsWith('RLK1:')) {
          const b64 = trimmed.slice(5).trim();
          jsonStr = decodeURIComponent(escape(atob(b64)));
        }
        const parsed = JSON.parse(jsonStr);
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          Array.isArray(parsed) ||
          !parsed.skills ||
          typeof parsed.skills !== 'object' ||
          Array.isArray(parsed.skills) ||
          !Array.isArray(parsed.robots) ||
          parsed.robots.length < 2 ||
          !parsed.robots[0] ||
          typeof parsed.robots[0] !== 'object' ||
          Array.isArray(parsed.robots[0]) ||
          !parsed.robots[1] ||
          typeof parsed.robots[1] !== 'object' ||
          Array.isArray(parsed.robots[1])
        ) {
          return { ok: false, error: 'コードが ただしくありません' };
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        this.init();
        this.save();
        return { ok: true };
      } catch (_) {
        return { ok: false, error: 'コードが ただしくありません' };
      }
    },

    resetAll() {
      this.state = createDefaultState();
      this.save();
      return this.state;
    },

    /* =======================================================================
     * 算数問題の適応型生成（オフラインVOICEVOXボイスパック完全対応フレーズ）
     * ======================================================================= */
    generateMathQuestion4(level, waveIndex) {
      if (level >= 3 && waveIndex % 3 === 2) {
        const maxN = level >= 6 ? 7 : level >= 4 ? 6 : 5;
        return {
          type: 'sequence',
          maxN,
          prompt: `1 から ${maxN} まで じゅんばんに タッチしよう！`,
          speech: `1から ${maxN} まで、じゅんばんに タッチしよう！`
        };
      }

      if (level >= 4 && waveIndex % 2 === 1) {
        if (level >= 5) {
          const a = 1 + Math.floor(Math.random() * 4);
          const b = 1 + Math.floor(Math.random() * (level >= 7 ? 5 : 4));
          const ans = a + b;
          const choices = makeUniqueChoices(ans, 1, 10, 3);
          return {
            type: 'visual_add',
            a, b, answer: ans, choices,
            prompt: `⭐${a}こ と ⭐${b}こ、あわせて いくつ？`,
            speech: `ほしが ${a}こ と ${b}こ、あわせて いくつかな？`
          };
        } else {
          const a = 1 + Math.floor(Math.random() * 8);
          let b = 1 + Math.floor(Math.random() * 8);
          if (b === a) b = a < 8 ? a + 1 : a - 1;
          const ans = Math.max(a, b);
          return {
            type: 'compare',
            answer: ans,
            choices: [a, b],
            prompt: `かずが【おおきい】ほうの いんせきを タッチ！`,
            speech: `かずが おおきい ほうの いんせきを タッチしてね！`
          };
        }
      }

      const maxCount = level <= 1 ? 5 : level <= 3 ? 7 : 10;
      const minCount = level <= 2 ? 1 : 3;
      const ans = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
      const choices = makeUniqueChoices(ans, 1, maxCount, 3);
      return {
        type: 'count_dots',
        answer: ans,
        choices,
        prompt: `ほしが【 ${ans} 】この いんせきを タッチ！`,
        speech: `ほしが ${ans}この いんせきを タッチしてね！`
      };
    },

    generateMathQuestion7(level, waveIndex) {
      if (waveIndex % 2 === 0) {
        const targets = [10, 10, 12, 14, 15, 16, 18, 20];
        const target = targets[Math.min(targets.length - 1, level - 1)];
        return {
          type: 'number_chain',
          target,
          prompt: `ゆびで つないで ごうけい【 ${target} 】をつくろう！`,
          speech: `すうじを つないで、ごうけい ${target} を つくろう！`
        };
      }

      if (level <= 2) {
        if (Math.random() < 0.6) {
          const a = 3 + Math.floor(Math.random() * 7);
          const b = 2 + Math.floor(Math.random() * 7);
          const ans = a + b;
          return {
            type: 'calc_shoot',
            expr: `${a} + ${b} = ?`,
            a, b, op: '+',
            answer: ans,
            choices: makeUniqueChoices(ans, Math.max(2, ans - 4), ans + 5, 4),
            prompt: `けいさんレーザー！  ${a} + ${b} = ?`,
            speech: `${a} + ${b} = ?`
          };
        } else {
          const a = 7 + Math.floor(Math.random() * 6);
          const b = 2 + Math.floor(Math.random() * (a - 2));
          const ans = a - b;
          return {
            type: 'calc_shoot',
            expr: `${a} - ${b} = ?`,
            a, b, op: '-',
            answer: ans,
            choices: makeUniqueChoices(ans, 1, ans + 5, 4),
            prompt: `けいさんレーザー！  ${a} - ${b} = ?`,
            speech: `${a} - ${b} = ?`
          };
        }
      } else if (level <= 5) {
        const mode = waveIndex % 3;
        if (mode === 1) {
          const a = 6 + Math.floor(Math.random() * 4);
          const b = (11 - a) + Math.floor(Math.random() * 5);
          const ans = a + b;
          return {
            type: 'calc_shoot',
            expr: `${a} + ${b} = ?`,
            a, b, op: '+',
            answer: ans,
            choices: makeUniqueChoices(ans, 10, 20, 4),
            prompt: `くりあがりチャージ！  ${a} + ${b} = ?`,
            speech: `${a} + ${b} = ?`
          };
        } else if (mode === 0) {
          const ans = 4 + Math.floor(Math.random() * 6);
          const b = 5 + Math.floor(Math.random() * 5);
          const total = ans + b;
          return {
            type: 'calc_shoot',
            expr: `${total} - ${b} = ?`,
            a: total, b, op: '-',
            answer: ans,
            choices: makeUniqueChoices(ans, 2, 13, 4),
            prompt: `シールドかいじょ！  ${total} - ${b} = ?`,
            speech: `${total} - ${b} = ?`
          };
        } else {
          const ans = 3 + Math.floor(Math.random() * 7);
          const b = 4 + Math.floor(Math.random() * 6);
          const total = ans + b;
          return {
            type: 'calc_shoot',
            expr: `□ + ${b} = ${total}`,
            a: total, b, op: 'missing',
            answer: ans,
            choices: makeUniqueChoices(ans, 1, 12, 4),
            prompt: `□ に はいる かずは？  □ + ${b} = ${total}`,
            speech: `□ + ${b} = ${total}`
          };
        }
      } else {
        if (Math.random() < 0.55) {
          const bases = [2, 3, 4, 5, 6, 7, 8, 9];
          const a = bases[Math.floor(Math.random() * bases.length)];
          const maxMult = Math.min(9, Math.floor(36 / a));
          const b = 2 + Math.floor(Math.random() * Math.max(1, maxMult - 1));
          const ans = a * b;
          return {
            type: 'calc_shoot',
            expr: `${a} × ${b} = ?`,
            a, b, op: 'mul',
            answer: ans,
            choices: makeUniqueChoices(ans, Math.max(4, ans - 6), ans + 8, 4),
            prompt: `ハイパーかけざん！  ${a} × ${b} = ?`,
            speech: `${a} × ${b} = ?`
          };
        } else {
          const a = 12 + Math.floor(Math.random() * 12);
          const b = 5 + Math.floor(Math.random() * 9);
          const ans = a + b;
          return {
            type: 'calc_shoot',
            expr: `${a} + ${b} = ?`,
            a, b, op: '+',
            answer: ans,
            choices: makeUniqueChoices(ans, ans - 5, ans + 6, 4),
            prompt: `マスターけいさん！  ${a} + ${b} = ?`,
            speech: `${a} + ${b} = ?`
          };
        }
      }
    }
  };

  function makeUniqueChoices(correct, minVal, maxVal, count) {
    const set = new Set([correct]);
    let guard = 0;
    while (set.size < count && guard < 80) {
      guard++;
      const cand = minVal + Math.floor(Math.random() * Math.max(count, maxVal - minVal + 1));
      if (cand >= 0) set.add(cand);
    }
    while (set.size < count) {
      set.add(correct + set.size);
    }
    const arr = Array.from(set);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  window.AdaptiveAI = AdaptiveAI;
})();
