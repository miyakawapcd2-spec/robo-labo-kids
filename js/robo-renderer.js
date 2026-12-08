(function () {
  'use strict';

  /* =========================================================================
   * RoboAssets: 3D生成イラスト(WebP)のプリロード＆安全取得
   * ========================================================================= */
  const ASSET_PATHS = {
    bg_space_lab: './img/bg_space_lab.webp',
    boss_0: './img/boss_0.webp',
    boss_1: './img/boss_1.webp',
    boss_2: './img/boss_2.webp',
    boss_3: './img/boss_3.webp',
    boss_4: './img/boss_4.webp',
    zukan_trex: './img/zukan_trex.webp',
    zukan_tricera: './img/zukan_tricera.webp',
    zukan_ptera: './img/zukan_ptera.webp',
    zukan_brachio: './img/zukan_brachio.webp',
    zukan_stego: './img/zukan_stego.webp',
    zukan_spino: './img/zukan_spino.webp',
    zukan_ankylo: './img/zukan_ankylo.webp',
    zukan_mosa: './img/zukan_mosa.webp',
    zukan_rocket: './img/zukan_rocket.webp',
    zukan_blackhole: './img/zukan_blackhole.webp',
    zukan_solar: './img/zukan_solar.webp',
    zukan_shinkansen: './img/zukan_shinkansen.webp',
    zukan_firetruck: './img/zukan_firetruck.webp',
    zukan_iss: './img/zukan_iss.webp',
    zukan_rover: './img/zukan_rover.webp',
    zukan_submarine: './img/zukan_submarine.webp',
    zukan_gear: './img/zukan_gear.webp',
    zukan_magnet: './img/zukan_magnet.webp',
    zukan_elec: './img/zukan_elec.webp',
    zukan_rainbow: './img/zukan_rainbow.webp',
    zukan_airobo: './img/zukan_airobo.webp',
    zukan_volcano: './img/zukan_volcano.webp',
    zukan_aurora: './img/zukan_aurora.webp',
    zukan_solarpower: './img/zukan_solarpower.webp',
    card_math: './img/card_math.webp',
    card_shape: './img/card_shape.webp',
    card_logic: './img/card_logic.webp',
    card_word: './img/card_word.webp',
    card_clock: './img/card_clock.webp',
    card_money: './img/card_money.webp',
    planet_earth: './img/planet_earth.webp',
    planet_moon: './img/planet_moon.webp',
    planet_mars: './img/planet_mars.webp',
    planet_jupiter: './img/planet_jupiter.webp',
    planet_saturn: './img/planet_saturn.webp',
    planet_uranus: './img/planet_uranus.webp',
    planet_neptune: './img/planet_neptune.webp',
    planet_galaxy: './img/planet_galaxy.webp'
  };

  const RoboAssets = {
    cache: {},
    preloaded: false,
    preload() {
      if (this.preloaded) return;
      this.preloaded = true;
      Object.keys(ASSET_PATHS).forEach((key) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = ASSET_PATHS[key];
        this.cache[key] = img;
      });
    },
    getImage(key) {
      if (!this.preloaded) this.preload();
      const img = this.cache[key];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    },
    getPath(key) {
      return ASSET_PATHS[key] || null;
    }
  };

  if (typeof window !== 'undefined') {
    RoboAssets.preload();
  }

  /* =========================================================================
   * RoboParts: カスタム合体ロボの全36パーツ＆12カラー（計48種）定義
   * ========================================================================= */
  const RoboParts = {
    head: [
      { id: 'astro',      name: 'アストロバイザー',     emoji: '🤖', starter: true,  prefix: 'アストロ' },
      { id: 'tyranno',    name: 'ティラノヘッド',       emoji: '🦖', starter: true,  prefix: 'ティラノ' },
      { id: 'tricera',    name: 'トリケラホーン',       emoji: '🛡️', starter: false, prefix: 'トリケラ' },
      { id: 'rescue',     name: 'レスキューサイレン',   emoji: '🚒', starter: false, prefix: 'ファイヤー' },
      { id: 'shinkansen', name: 'はやぶさノーズ',       emoji: '🚄', starter: false, prefix: 'シンカンセン' },
      { id: 'king',       name: 'ギャラクシークラウン', emoji: '👑', starter: false, prefix: 'カイザー' },
      { id: 'samurai',    name: 'サムライカブト',       emoji: '⚔️', starter: false, prefix: 'ムシャ' },
      { id: 'dragon',     name: 'ドラゴンヘッド',       emoji: '🐉', starter: false, prefix: 'ドラゴン' },
      { id: 'cyber',      name: 'サイバーレーダー',     emoji: '📡', starter: false, prefix: 'サイバー' }
    ],
    body: [
      { id: 'core',    name: 'スターコア',         emoji: '⚡', starter: true,  suffix: 'ロボ' },
      { id: 'dino',    name: 'ダイナソーブレスト', emoji: '🔥', starter: true,  suffix: 'レックス' },
      { id: 'rocket',  name: 'アポロブースター',   emoji: '🚀', starter: false, suffix: 'ボイジャー' },
      { id: 'fire',    name: 'レスキューポンプ',   emoji: '🚒', starter: false, suffix: 'セイバー' },
      { id: 'train',   name: 'エクスプレスボディ', emoji: '🚄', starter: false, suffix: 'ライナー' },
      { id: 'cosmic',  name: 'コスモアーマー',     emoji: '🌌', starter: false, suffix: 'オービター' },
      { id: 'dragon',  name: 'ドラゴンウイング',   emoji: '🐉', starter: false, suffix: 'ドラゴン' },
      { id: 'thunder', name: 'サンダーリアクター', emoji: '⚡', starter: false, suffix: 'サンダー' },
      { id: 'sub',     name: 'ディープダイバー',   emoji: '🌊', starter: false, suffix: 'ダイバー' }
    ],
    arm: [
      { id: 'punch',   name: 'ロケットナックル', emoji: '✊', starter: true },
      { id: 'claw',    name: 'ダイナソークロー', emoji: '🦖', starter: true },
      { id: 'drill',   name: 'メガドリル',       emoji: '🌀', starter: false },
      { id: 'laser',   name: 'プラズマキャノン', emoji: '🔫', starter: false },
      { id: 'shield',  name: 'イージスガード',   emoji: '🛡️', starter: false },
      { id: 'crane',   name: 'パワークレーン',   emoji: '🏗️', starter: false },
      { id: 'sword',   name: 'プラズマブレード', emoji: '⚔️', starter: false },
      { id: 'hammer',  name: 'ギガハンマー',     emoji: '🔨', starter: false },
      { id: 'missile', name: 'ミサイルポッド',   emoji: '🚀', starter: false }
    ],
    leg: [
      { id: 'jet',    name: 'ジェットレッグ',     emoji: '🔥', starter: true },
      { id: 'dino',   name: 'ティラノレッグ',     emoji: '🦖', starter: true },
      { id: 'tank',   name: 'パワーキャタピラ',   emoji: '🚜', starter: false },
      { id: 'wheel',  name: 'ターボホイール',     emoji: '🏎️', starter: false },
      { id: 'frog',   name: 'ハイパージャンパー', emoji: '🐸', starter: false },
      { id: 'star',   name: 'メテオグライダー',   emoji: '🌟', starter: false },
      { id: 'hover',  name: 'ホバーボード',       emoji: '🛸', starter: false },
      { id: 'blade',  name: 'ジェットスケート',   emoji: '⛸️', starter: false },
      { id: 'spider', name: 'スパイダーレッグ',   emoji: '🕷️', starter: false }
    ],
    color: [
      { id: 'cyan',    name: 'スカイブルー',         emoji: '💎', starter: true,  main: '#00c8ff', sub: '#1565c0', dark: '#0a2e5c', glow: '#80f0ff' },
      { id: 'red',     name: 'ファイヤーレッド',     emoji: '🔥', starter: true,  main: '#ff3d57', sub: '#c62828', dark: '#5c0a18', glow: '#ff9e80' },
      { id: 'gold',    name: 'サンダーゴールド',     emoji: '⚡', starter: true,  main: '#ffd600', sub: '#ff8f00', dark: '#5c3800', glow: '#ffff8d' },
      { id: 'green',   name: 'ダイノグリーン',       emoji: '🦖', starter: false, main: '#00e676', sub: '#2e7d32', dark: '#0b3d1b', glow: '#b9f6ca' },
      { id: 'purple',  name: 'コスモパープル',       emoji: '🌌', starter: false, main: '#b388ff', sub: '#6a1b9a', dark: '#2c0947', glow: '#ea80fc' },
      { id: 'orange',  name: 'マグマオレンジ',       emoji: '☄️', starter: false, main: '#ff9100', sub: '#e65100', dark: '#541d00', glow: '#ffd180' },
      { id: 'white',   name: 'ホワイトナイト',       emoji: '✨', starter: false, main: '#eceff1', sub: '#607d8b', dark: '#263238', glow: '#84ffff' },
      { id: 'black',   name: 'ステルスブラック',     emoji: '🌑', starter: false, main: '#37474f', sub: '#ff4081', dark: '#10181d', glow: '#ff80ab' },
      { id: 'pink',    name: 'チェリーピンク',       emoji: '🌸', starter: false, main: '#ff5ca8', sub: '#c2185b', dark: '#560027', glow: '#ffb2dd' },
      { id: 'emerald', name: 'エメラルドシアン',     emoji: '💠', starter: false, main: '#1de9b6', sub: '#00897b', dark: '#003d33', glow: '#a7ffeb' },
      { id: 'silver',  name: 'プラチナシルバー',     emoji: '🪩', starter: false, main: '#cfd8dc', sub: '#78909c', dark: '#263238', glow: '#ffffff' },
      { id: 'rainbow', name: 'ギャラクシーオーロラ', emoji: '🌈', starter: false, main: '#ff6ec7', sub: '#536dfe', dark: '#1a1040', glow: '#80f0ff' }
    ]
  };

  function getPalette(colorId) {
    return RoboParts.color.find((c) => c.id === colorId) || RoboParts.color[0];
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#00c8ff').replace('#', '');
    if (clean.length !== 6) return { r: 0, g: 200, b: 255 };
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return { r: 0, g: 200, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function mixColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(a.r + (b.r - a.r) * k);
    const g = Math.round(a.g + (b.g - a.g) * k);
    const bl = Math.round(a.b + (b.b - a.b) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  /* =========================================================================
   * Carbon 2.5D 超合金SDメカ・カラー＆マテリアルエンジン（全12色＋Safari完全互換）
   * ========================================================================= */
  function getCarbonPalette(colorId, dim = false) {
    const base = getPalette(colorId);
    const id = base.id;
    const isStealth = id === 'black';
    const isWhite   = id === 'white';
    const isSilver  = id === 'silver';
    const isRainbow = id === 'rainbow';
    const isGold    = id === 'gold';

    let hi, bright, main, shade, deep, sideHi, sideLo;
    let pearlHi = '#ffffff', pearl = '#eef3fa', pearlShade = '#b8c7dc', pearlSide = '#7d90ab';
    let goldHi = '#fff9c4', gold = '#ffca1c', goldShade = '#cf7600', goldSide = '#7c4000';
    let eye = '#ffe438', eyeGlow = '#ff9d00', core = '#00f0ff', chin = '#e3183b', rim = 'rgba(255, 255, 255, 0.86)';

    if (isStealth) {
      hi = '#7c90ab'; bright = '#4c5e78'; main = '#283345'; shade = '#161e2b'; deep = '#090d16';
      sideHi = '#18202e'; sideLo = '#070a12';
      pearlHi = '#e3ebf5'; pearl = '#aebcd0'; pearlShade = '#73839c'; pearlSide = '#475469';
      eye = '#ff3d7f'; eyeGlow = '#ff0055'; core = '#ff2e74'; chin = '#ff2667';
      rim = 'rgba(255, 110, 168, 0.88)';
    } else if (isWhite) {
      hi = '#ffffff'; bright = '#f7faff'; main = '#e4ecf7'; shade = '#aebed4'; deep = '#697c96';
      sideHi = '#8fa3bf'; sideLo = '#4b5c75';
      pearlHi = '#82b1ff'; pearl = '#2962ff'; pearlShade = '#0d3c9e'; pearlSide = '#082463';
      eye = '#00f0ff'; eyeGlow = '#0091ea'; core = '#00e5ff'; chin = '#eb1e4b';
      rim = '#ffffff';
    } else if (isSilver) {
      hi = '#ffffff'; bright = '#eef3f8'; main = '#c4d0dc'; shade = '#7b8d9e'; deep = '#3d4c5c';
      sideHi = '#6c7e91'; sideLo = '#2c3745';
      pearlHi = '#ffffff'; pearl = '#dce5f0'; pearlShade = '#9fb0c4'; pearlSide = '#64768c';
      eye = '#00f0ff'; eyeGlow = '#00b0ff'; core = '#00f0ff'; chin = '#e3183b';
      rim = '#ffffff';
    } else if (isGold) {
      hi = '#fffbe0'; bright = '#ffe14d'; main = '#f5ad00'; shade = '#bd6800'; deep = '#693000';
      sideHi = '#9e5100'; sideLo = '#4a1f00';
      goldHi = '#ff9eb5'; gold = '#eb1e52'; goldShade = '#9c0932'; goldSide = '#59031c';
      eye = '#38f6ff'; eyeGlow = '#00b8ff'; core = '#38f6ff'; chin = '#d91848';
      rim = 'rgba(255, 255, 240, 0.92)';
    } else {
      main   = base.main;
      hi     = mixColor(base.main, '#ffffff', 0.56);
      bright = mixColor(base.main, '#ffffff', 0.24);
      shade  = mixColor(base.sub,  '#081022', 0.16);
      deep   = mixColor(base.dark, '#050a18', 0.45);
      sideHi = mixColor(base.sub,  '#060c1c', 0.25);
      sideLo = mixColor(base.dark, '#030712', 0.62);
      if (id === 'red' || id === 'pink' || id === 'orange') {
        core = '#00f0ff';
        chin = '#ffca1c';
      } else if (id === 'green' || id === 'emerald') {
        eye = '#ffe640';
        core = '#ff3d6e';
      } else if (id === 'purple') {
        eye = '#00f0ff';
        eyeGlow = '#00b0ff';
        core = '#ffd600';
      }
    }

    const dMix = (col) => (dim ? mixColor(col, '#060c1c', 0.20) : col);
    return {
      base,
      rainbow: isRainbow,
      dim,
      hi: dMix(hi),
      bright: dMix(bright),
      main: dMix(main),
      shade: dMix(shade),
      deep: dMix(deep),
      sideHi: dMix(sideHi),
      sideLo: dMix(sideLo),
      pearlHi: dMix(pearlHi),
      pearl: dMix(pearl),
      pearlShade: dMix(pearlShade),
      pearlSide: dMix(pearlSide),
      goldHi: dMix(goldHi),
      gold: dMix(gold),
      goldShade: dMix(goldShade),
      goldSide: dMix(goldSide),
      gunHi: dMix('#7b8fa8'),
      gun: dMix('#3b4a61'),
      gunShade: dMix('#1c2536'),
      gunDeep: '#0c121f',
      eye,
      eyeGlow,
      core,
      glow: base.glow || '#40f2ff',
      chin: dMix(chin),
      ink: isStealth ? '#040710' : '#070d1c',
      outline: isStealth ? '#040710' : '#070d1c',
      rim
    };
  }

  function getRobotDisplayName(cfg) {
    const h = RoboParts.head.find((p) => p.id === cfg.head) || RoboParts.head[0];
    const b = RoboParts.body.find((p) => p.id === cfg.body) || RoboParts.body[0];
    return `${h.prefix}・${b.suffix}`;
  }

  /* =========================================================================
   * ベクター＆2.5D曲面押し出し描画ヘルパー（Safari非対応の ctx.filter 不使用）
   * ========================================================================= */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function polyPath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
  }

  function renderArmorPiece(ctx, pathFn, box, pal, matType = 'main', opts = {}) {
    const [x0, y0, x1, y1] = box;
    const ex = opts.ex !== undefined ? opts.ex : -4.4;
    const ey = opts.ey !== undefined ? opts.ey : 1.6;
    const lw = opts.lw || 2.1;

    if (opts.ao) {
      ctx.save();
      ctx.translate(opts.ao[0], opts.ao[1]);
      pathFn(ctx);
      ctx.fillStyle = 'rgba(3, 8, 22, 0.42)';
      ctx.fill();
      ctx.restore();
    }

    const frontGrad = ctx.createLinearGradient(x0, y0, x1, y1);
    const sideGrad  = ctx.createLinearGradient(x0, y0, x0, y1);
    let rimCol = pal.rim;

    if (matType === 'pearl') {
      frontGrad.addColorStop(0.0, pal.pearlHi);
      frontGrad.addColorStop(0.40, pal.pearl);
      frontGrad.addColorStop(0.84, pal.pearlShade);
      frontGrad.addColorStop(1.0, mixColor(pal.pearl, '#90e8ff', 0.25));
      sideGrad.addColorStop(0, pal.pearlSide);
      sideGrad.addColorStop(1, '#37465e');
      rimCol = '#ffffff';
    } else if (matType === 'gold') {
      frontGrad.addColorStop(0.0, pal.goldHi);
      frontGrad.addColorStop(0.32, pal.gold);
      frontGrad.addColorStop(0.78, pal.goldShade);
      frontGrad.addColorStop(1.0, pal.gold);
      sideGrad.addColorStop(0, pal.goldSide);
      sideGrad.addColorStop(1, '#361800');
      rimCol = '#fffde7';
    } else if (matType === 'gun') {
      frontGrad.addColorStop(0.0, pal.gunHi);
      frontGrad.addColorStop(0.42, pal.gun);
      frontGrad.addColorStop(0.88, pal.gunShade);
      frontGrad.addColorStop(1.0, pal.gunDeep);
      sideGrad.addColorStop(0, pal.gunShade);
      sideGrad.addColorStop(1, '#050911');
      rimCol = 'rgba(190, 215, 245, 0.55)';
    } else if (pal.rainbow && matType === 'main') {
      const rCols = pal.dim
        ? ['#5bc4d6', '#16b868', '#d6b200', '#d64589', '#653bd6']
        : ['#84f5ff', '#1de9b6', '#ffd600', '#ff5ca8', '#7c4dff'];
      rCols.forEach((c, i) => frontGrad.addColorStop(i / (rCols.length - 1), c));
      sideGrad.addColorStop(0, '#442478');
      sideGrad.addColorStop(1, '#180c36');
      rimCol = '#ffffcf';
    } else {
      frontGrad.addColorStop(0.0, pal.hi);
      frontGrad.addColorStop(0.20, pal.bright);
      frontGrad.addColorStop(0.55, pal.main);
      frontGrad.addColorStop(0.86, pal.deep);
      frontGrad.addColorStop(1.0, mixColor(pal.shade, '#60efff', 0.26));
      sideGrad.addColorStop(0, pal.sideHi);
      sideGrad.addColorStop(1, pal.sideLo);
    }

    if (Math.abs(ex) > 0.3 || Math.abs(ey) > 0.3) {
      const steps = 4;
      for (let s = steps; s >= 1; s--) {
        const k = s / steps;
        ctx.save();
        ctx.translate(ex * k, ey * k);
        pathFn(ctx);
        ctx.fillStyle = sideGrad;
        ctx.fill();
        if (s === steps) {
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.lineWidth = lw + 0.5;
          ctx.strokeStyle = pal.ink;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    pathFn(ctx);
    ctx.fillStyle = frontGrad;
    ctx.fill();

    ctx.save();
    pathFn(ctx);
    ctx.clip();

    const w = x1 - x0;
    const h = y1 - y0;
    if (w > 10 && h > 10) {
      const gloss = ctx.createLinearGradient(x0, y0, x0 + w * 0.85, y0 + h * 0.95);
      gloss.addColorStop(0.0, 'rgba(255,255,255,0.28)');
      gloss.addColorStop(0.24, 'rgba(255,255,255,0.0)');
      gloss.addColorStop(0.44, 'rgba(255,255,255,0.20)');
      gloss.addColorStop(0.54, 'rgba(255,255,255,0.0)');
      gloss.addColorStop(1.0, 'rgba(0, 10, 28, 0.22)');
      ctx.fillStyle = gloss;
      ctx.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
    }

    ctx.save();
    ctx.translate(1.4, 1.4);
    pathFn(ctx);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = rimCol;
    ctx.stroke();
    ctx.restore();

    if (typeof opts.detail === 'function') {
      opts.detail(ctx);
    }
    ctx.restore();

    pathFn(ctx);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = lw * 0.82;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();
  }

  function drawGlowLens(ctx, cx, cy, rx, ry, color, coreWhite = true, rot = 0, bloomR = 2.2) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const maxR = Math.max(1, Math.max(rx, ry) * bloomR);
    const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, maxR);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * bloomR, ry * bloomR, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    if (coreWhite) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.22, -ry * 0.22, rx * 0.48, ry * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMechJoint(ctx, x, y, r, pal) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, pal.gunHi);
    g.addColorStop(0.5, pal.gunShade);
    g.addColorStop(1, pal.gunDeep);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + 0.5, y, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = pal.dim ? '#7488a3' : '#94a9c4';
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x - r * 0.16, y - r * 0.2, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  function drawSpringSegment(ctx, x, yTop, yBot, halfW, coils) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const step = (yBot - yTop) / coils;
    ctx.beginPath();
    for (let i = 0; i < coils; i++) {
      const y0 = yTop + i * step;
      const y1 = y0 + step * 0.5;
      const y2 = y0 + step;
      ctx.moveTo(x - halfW, y0);
      ctx.lineTo(x + halfW, y1);
      ctx.lineTo(x - halfW, y2);
    }
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = '#091122';
    ctx.stroke();

    ctx.lineWidth = 3.8;
    ctx.strokeStyle = '#cfd8e3';
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < coils; i++) {
      const y0 = yTop + i * step;
      const y1 = y0 + step * 0.5;
      ctx.moveTo(x - halfW + 1, y0);
      ctx.lineTo(x + halfW - 1, y1);
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  function cBladePath(ctx, halfW, y0, yTip) {
    ctx.beginPath();
    ctx.moveTo(-halfW, y0);
    ctx.lineTo(halfW, y0);
    ctx.lineTo(halfW * 0.68, yTip - 14);
    ctx.lineTo(0, yTip);
    ctx.lineTo(-halfW * 0.68, yTip - 14);
    ctx.closePath();
  }

  function drawStarShape(ctx, cx, cy, spikes, outerR, innerR, color) {
    ctx.save();
    ctx.beginPath();
    let rot = -Math.PI / 2;
    const step = Math.PI / spikes;
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawGearShape(ctx, cx, cy, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const outer = radius + 7;
    const inner = radius - 4;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = a0 + (0.22 / teeth) * Math.PI * 2;
      const a2 = a0 + (0.5 / teeth) * Math.PI * 2;
      const a3 = a0 + (0.72 / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
      else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
      ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
      ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = stroke;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#0b132b';
    ctx.fill();
    ctx.restore();
  }

  /* =========================================================================
   * Carbon 2.5D モジュラーパーツ描画ユニット群（全36パーツ完全対応）
   * ========================================================================= */

  /* 1. 背面バックパック／ウイング片側（全9種対応） */
  function drawCarbonBackpackSide(ctx, bodyId, isLeftScreen, pal, t, thrust) {
    const dir = isLeftScreen ? -1 : 1;
    const wSc = isLeftScreen ? 1.04 : 0.90;
    ctx.save();
    ctx.translate(dir * 14 + (isLeftScreen ? -2 : 4), -12);
    ctx.scale(dir * wSc, wSc);

    if (bodyId === 'dragon') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(4, -6);
        c.bezierCurveTo(22, -34, 46, -48, 66, -40);
        c.quadraticCurveTo(56, -20, 62, -6);
        c.quadraticCurveTo(48, 4, 54, 18);
        c.quadraticCurveTo(28, 14, 8, 18);
        c.closePath();
      }, [4, -48, 66, 18], pal, 'main', {
        ex: -3.5, ey: 1.5, lw: 2.0,
        detail: (c) => {
          const eg = c.createLinearGradient(10, -40, 62, 16);
          eg.addColorStop(0, 'rgba(255, 230, 80, 0.85)');
          eg.addColorStop(0.5, 'rgba(255, 45, 95, 0.78)');
          eg.addColorStop(1, 'rgba(0, 229, 255, 0.35)');
          c.fillStyle = eg;
          c.fillRect(4, -48, 64, 68);
        }
      });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(4, -8); c.quadraticCurveTo(28, -36, 65, -41);
        c.lineTo(57, -33); c.quadraticCurveTo(28, -26, 8, -1); c.closePath();
      }, [4, -42, 65, -1], pal, 'gold', { ex: -2.0, ey: 1.0, lw: 1.7 });
    } else if (bodyId === 'dino') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(8, -14); c.quadraticCurveTo(34, -46, 58, -43);
        c.quadraticCurveTo(46, -20, 58, -2);
        c.quadraticCurveTo(36, 8, 12, 14); c.closePath();
      }, [8, -46, 58, 14], pal, 'gold', { ex: -3.2, ey: 1.4, lw: 1.9 });
    } else if (bodyId === 'cosmic') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(6, -12); c.lineTo(66, -46);
        c.quadraticCurveTo(56, -20, 60, -6);
        c.lineTo(54, 14); c.lineTo(10, 16); c.closePath();
      }, [6, -46, 66, 16], pal, 'main', {
        ex: -3.0, ey: 1.2, lw: 1.9,
        detail: (c) => {
          const cg = c.createLinearGradient(8, -42, 64, 14);
          cg.addColorStop(0, 'rgba(179, 136, 255, 0.75)');
          cg.addColorStop(0.55, 'rgba(0, 240, 255, 0.78)');
          cg.addColorStop(1, 'rgba(255, 255, 255, 0.25)');
          c.fillStyle = cg;
          c.fillRect(6, -46, 62, 64);
          c.strokeStyle = '#ffffff'; c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(16, -8); c.lineTo(56, -34);
          c.moveTo(16, 4);  c.lineTo(48, 2);
          c.stroke();
        }
      });
    } else if (bodyId === 'thunder') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, 16, -38, 14, 48, 5);
      }, [16, -38, 30, 10], pal, 'gun', {
        ex: -3.0, ey: 1.2, lw: 1.9,
        detail: (c) => {
          c.fillStyle = pal.gold;
          [-26, -15, -4].forEach((ry) => c.fillRect(15, ry, 16, 4));
        }
      });
      drawGlowLens(ctx, 23, -43, 6.8, 6.8, '#00f0ff', true, 0, 2.2);
      const jx = Math.sin(t * 24 + dir) * 4;
      ctx.strokeStyle = '#ffff8d';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(23, -43);
      ctx.lineTo(31 + jx, -54);
      ctx.lineTo(21 - jx, -61);
      ctx.stroke();
    } else if (bodyId === 'sub') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, 15, -28, 17, 40, 7);
      }, [15, -28, 32, 12], pal, 'main', {
        ex: -3.2, ey: 1.2, lw: 1.9,
        detail: (c) => {
          c.fillStyle = pal.gold;
          c.fillRect(14, 7, 19, 4);
        }
      });
      drawGlowLens(ctx, 23.5, -16, 3.8, 3.8, '#00f0ff', true, 0, 1.9);
      const bladeW = 7 * Math.abs(Math.cos(t * 14 + dir));
      ctx.fillStyle = '#e4ecf7';
      ctx.fillRect(23.5 - bladeW, 13, bladeW * 2, 4);
    } else if (bodyId === 'fire') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, 15, -32, 16, 44, 6);
      }, [15, -32, 31, 12], pal, 'pearl', {
        ex: -3.2, ey: 1.2, lw: 1.9,
        detail: (c) => {
          c.fillStyle = '#ff1744';
          c.fillRect(14, -20, 18, 7);
          c.fillStyle = pal.gold;
          c.fillRect(14, -6, 18, 4);
        }
      });
    } else if (bodyId === 'rocket' || bodyId === 'train' || thrust) {
      const spread = thrust ? 1.08 : 1.0;
      ctx.scale(spread, 1);
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(8, -14); c.lineTo(62, -40);
        c.quadraticCurveTo(60, -14, 52, 8);
        c.lineTo(12, 15); c.closePath();
      }, [8, -40, 62, 15], pal, bodyId === 'train' ? 'pearl' : 'main', {
        ex: -3.2, ey: 1.4, lw: 1.9,
        detail: (c) => {
          c.fillStyle = bodyId === 'train' ? '#ff4081' : pal.glow;
          c.beginPath(); c.moveTo(16, -12); c.lineTo(56, -32); c.lineTo(53, -25); c.lineTo(16, -6); c.closePath(); c.fill();
        }
      });
      if (bodyId === 'rocket' || thrust) {
        renderArmorPiece(ctx, (c) => {
          c.beginPath(); c.moveTo(19, 8); c.lineTo(31, 8); c.lineTo(34, 21); c.lineTo(16, 21); c.closePath();
        }, [16, 8, 34, 21], pal, 'gun', { ex: -2.2, ey: 1.0, lw: 1.7 });
        const fLen = (thrust ? 22 : 11) + Math.sin(t * 28 + dir) * 3.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createLinearGradient(25, 21, 25, 21 + fLen);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.45, '#38f4ff');
        fg.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(18, 21); ctx.lineTo(25, 21 + fLen); ctx.lineTo(32, 21); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else {
      // core 標準エアロバインダー
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(8, -12); c.lineTo(60, -40);
        c.quadraticCurveTo(62, -26, 50, 4);
        c.lineTo(12, 12); c.closePath();
      }, [8, -40, 62, 12], pal, 'main', {
        ex: -3.0, ey: 1.4, lw: 1.9,
        detail: (c) => {
          c.fillStyle = pal.pearl;
          c.beginPath(); c.moveTo(18, -13); c.lineTo(55, -33); c.lineTo(51, -24); c.lineTo(18, -6); c.closePath(); c.fill();
        }
      });
    }
    ctx.restore();
  }

  /* 2. 胸部コア＆エンブレム描画（全9種対応） */
  function drawCarbonChestUnit(ctx, bodyId, cxT, pal, t) {
    // 首元パールカラーカウル
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-21, -31); c.quadraticCurveTo(2, -35, 23, -30);
      c.lineTo(19, -20); c.lineTo(-18, -20); c.closePath();
    }, [-21, -35, 23, -20], pal, 'pearl', { ex: -3.5, ey: 1.2, lw: 1.9 });

    // メイン曲面逆三角形マッシブ胸部装甲
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-36, -22);
      c.quadraticCurveTo(-18, -30, 3, -29);
      c.quadraticCurveTo(24, -29, 36, -21);
      c.bezierCurveTo(38, -6, 33, 12, 24, 22);
      c.quadraticCurveTo(3, 26, -22, 22);
      c.bezierCurveTo(-33, 12, -39, -6, -36, -22);
      c.closePath();
    }, [-39, -30, 38, 26], pal, 'main', {
      ex: -5.2, ey: 2.0, lw: 2.3, ao: [0, 4],
      detail: (c) => {
        c.fillStyle = pal.pearl;
        c.beginPath();
        c.moveTo(-19, 13); c.lineTo(22, 13); c.lineTo(18, 25); c.lineTo(-16, 25); c.closePath();
        c.fill();
        if (bodyId === 'fire' || bodyId === 'sub') {
          c.fillStyle = '#ffd600';
          c.fillRect(-16, 18, 34, 4.5);
          c.fillStyle = '#101826';
          for (let hx = -14; hx < 18; hx += 8) c.fillRect(hx, 18, 4, 4.5);
        }
        [-23, 26].forEach((vx, vi) => {
          const wV = vi === 0 ? 11 : 9;
          c.fillStyle = pal.gunDeep;
          roundRectPath(c, vx - wV * 0.5, 2, wV, 9, 2);
          c.fill();
          c.fillStyle = pal.gold;
          c.fillRect(vx - wV * 0.38, 4, wV * 0.76, 1.8);
          c.fillRect(vx - wV * 0.38, 7.2, wV * 0.76, 1.8);
        });
        c.strokeStyle = 'rgba(8, 16, 36, 0.45)';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(-35, -8); c.lineTo(-17, -15);
        c.moveTo(35, -8);  c.lineTo(21, -15);
        c.stroke();
      }
    });

    if (bodyId === 'dino') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(cxT - 27, -16);
        c.quadraticCurveTo(cxT - 14, -24, cxT, -16);
        c.quadraticCurveTo(cxT + 14, -24, cxT + 26, -16);
        c.lineTo(cxT + 17, 1); c.lineTo(cxT + 7, -9);
        c.lineTo(cxT, -3);
        c.lineTo(cxT - 7, -9); c.lineTo(cxT - 18, 1);
        c.closePath();
      }, [cxT - 28, -24, cxT + 27, 2], pal, 'gold', { ex: -2.6, ey: 1.2, lw: 1.8, ao: [0, 2.5] });
      drawMechJoint(ctx, cxT, 6, 11.5, pal);
      const pR = 7.5 + Math.sin(t * 6) * 0.8;
      drawGlowLens(ctx, cxT, 6, pR, pR, '#ff3d57', true, 0, 2.3);
    } else if (bodyId === 'dragon') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(cxT - 26, -15); c.lineTo(cxT - 11, -23); c.lineTo(cxT, -14);
        c.lineTo(cxT + 11, -23); c.lineTo(cxT + 25, -15);
        c.quadraticCurveTo(cxT + 18, 5, cxT, 15);
        c.quadraticCurveTo(cxT - 18, 5, cxT - 26, -15);
        c.closePath();
      }, [cxT - 26, -23, cxT + 25, 15], pal, 'gold', { ex: -2.8, ey: 1.2, lw: 1.9, ao: [0, 2.5] });
      drawGlowLens(ctx, cxT, -2, 7.2, 9.2, '#00e676', true, 0, 2.2);
    } else if (bodyId === 'fire') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, cxT - 21, -18, 42, 31, 6);
      }, [cxT - 21, -18, cxT + 21, 13], pal, 'pearl', {
        ex: -2.8, ey: 1.2, lw: 1.9, ao: [0, 2.5],
        detail: (c) => {
          c.fillStyle = '#ff1744';
          c.fillRect(cxT - 4.5, -13, 9, 21);
          c.fillRect(cxT - 11, -6.5, 22, 8.5);
        }
      });
      drawGlowLens(ctx, cxT, -2.2, 3.2, 3.2, '#00f0ff', true, 0, 1.8);
    } else if (bodyId === 'train') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(cxT - 27, -18); c.lineTo(cxT + 26, -18);
        c.quadraticCurveTo(cxT + 24, 6, cxT, 16);
        c.quadraticCurveTo(cxT - 24, 6, cxT - 27, -18);
        c.closePath();
      }, [cxT - 27, -18, cxT + 26, 16], pal, 'pearl', {
        ex: -3.0, ey: 1.2, lw: 1.9, ao: [0, 2.5],
        detail: (c) => {
          c.fillStyle = '#ff4081';
          c.fillRect(cxT - 27, -5, 54, 4.8);
        }
      });
      drawGlowLens(ctx, cxT - 13, -10.5, 5.2, 2.8, '#fff59d', true, 0.16, 2.0);
      drawGlowLens(ctx, cxT + 13, -10.5, 4.8, 2.7, '#fff59d', true, -0.16, 2.0);
    } else if (bodyId === 'rocket') {
      [-14, 14].forEach((ox, idx) => {
        const tx = cxT + ox;
        drawMechJoint(ctx, tx, -4, 10.2, pal);
        ctx.save();
        ctx.translate(tx, -4);
        ctx.rotate(t * 7 * (idx === 0 ? 1 : -1));
        ctx.strokeStyle = '#38f4ff';
        ctx.lineWidth = 2.0;
        for (let b = 0; b < 3; b++) {
          const a = (b / 3) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.stroke();
        }
        ctx.restore();
      });
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, cxT - 5.5, -14, 11, 22, 3.5);
      }, [cxT - 6, -14, cxT + 6, 8], pal, 'gun', {
        ex: -1.6, ey: 0.8, lw: 1.6,
        detail: (c) => {
          c.fillStyle = '#ffd600'; c.fillRect(cxT - 3.2, -10, 6.4, 4.5);
          c.fillStyle = '#00f0ff'; c.fillRect(cxT - 3.2, -2, 6.4, 4.5);
        }
      });
    } else if (bodyId === 'cosmic') {
      drawMechJoint(ctx, cxT, -2, 15.5, pal);
      drawGlowLens(ctx, cxT, -2, 10.5, 10.5, '#b388ff', true, 0, 2.4);
      ctx.save();
      ctx.translate(cxT, -2);
      ctx.rotate(-0.32 + Math.sin(t * 1.8) * 0.12);
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 26, 7.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (bodyId === 'thunder') {
      drawMechJoint(ctx, cxT, -2, 15.5, pal);
      drawGlowLens(ctx, cxT, -2, 10.2, 10.2, '#00f0ff', false, 0, 2.1);
      renderArmorPiece(ctx, (c) => {
        polyPath(c, [[cxT + 3, -15], [cxT - 8, -1], [cxT - 1, -1], [cxT - 5, 13], [cxT + 9, -3], [cxT + 2, -3]]);
      }, [cxT - 9, -15, cxT + 9, 13], pal, 'gold', { ex: -1.8, ey: 0.8, lw: 1.5 });
    } else if (bodyId === 'sub') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath(); c.arc(cxT, -3, 15.5, 0, Math.PI * 2); c.closePath();
      }, [cxT - 16, -19, cxT + 16, 13], pal, 'gold', { ex: -2.4, ey: 1.0, lw: 1.8 });
      ctx.beginPath(); ctx.arc(cxT, -3, 11.2, 0, Math.PI * 2);
      ctx.fillStyle = '#012447'; ctx.fill();
      ctx.save();
      ctx.translate(cxT, -3);
      ctx.rotate(t * 2.6);
      ctx.strokeStyle = '#00e676'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9.5, 0); ctx.stroke();
      ctx.restore();
      drawGlowLens(ctx, cxT - 3, -6, 2.8, 2.0, '#80f0ff', true, -0.3, 1.5);
    } else {
      // core スターコア
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(cxT - 27, -16); c.lineTo(cxT - 11, -11); c.lineTo(cxT - 14, -4); c.lineTo(cxT - 29, -8); c.closePath();
        c.moveTo(cxT + 26, -16); c.lineTo(cxT + 11, -11); c.lineTo(cxT + 14, -4); c.lineTo(cxT + 28, -8); c.closePath();
      }, [cxT - 29, -16, cxT + 28, -4], pal, 'gold', { ex: -2.0, ey: 1.0, lw: 1.6 });

      drawMechJoint(ctx, cxT, -2, 14.5, pal);
      drawGlowLens(ctx, cxT, -2, 9.2, 9.2, pal.core, true, 0, 2.2);
      drawStarShape(ctx, cxT, -2, 5, 8.8, 4.0, '#ffd600');
      drawStarShape(ctx, cxT, -2, 5, 4.6, 2.1, '#ffffff');
    }
  }

  /* 3. 脚パーツ描画（全9種＋足裏接地2関節IK対応） */
  function drawCarbonLeg(ctx, hipX, hipY, footX, footY, isNear, legId, palBase, t, thrust) {
    const pal = isNear ? palBase : getCarbonPalette(palBase.base.id, true);
    const sc = isNear ? 1.04 : 0.92;
    const ex = isNear ? -4.2 : -2.6;
    const bend = isNear ? -5.5 : 6.5;
    const kneeX = (hipX + footX) * 0.5 + bend;
    const kneeY = (hipY + footY) * 0.48 - 2;

    ctx.save();

    if (legId === 'tank') {
      ctx.save();
      ctx.translate((hipX + kneeX) * 0.5, (hipY + kneeY) * 0.5);
      ctx.scale(sc, sc);
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-10, -11); c.quadraticCurveTo(0, -14, 11, -11);
        c.lineTo(12, 9); c.quadraticCurveTo(0, 12, -11, 9); c.closePath();
      }, [-11, -14, 12, 12], pal, 'pearl', { ex: ex * 0.7, ey: 1.2, lw: 1.9 });
      ctx.restore();

      drawMechJoint(ctx, footX, kneeY + 8, 6.2 * sc, pal);

      ctx.save();
      ctx.translate(footX, footY - 16);
      ctx.scale(sc, sc);
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-22, -8); c.lineTo(20, -10);
        c.quadraticCurveTo(27, -2, 24, 12);
        c.lineTo(18, 17); c.lineTo(-20, 17);
        c.quadraticCurveTo(-27, 8, -22, -8); c.closePath();
      }, [-27, -10, 27, 17], pal, 'gun', {
        ex: -5.2, ey: 2.0, lw: 2.2,
        detail: (c) => {
          c.fillStyle = '#0a0f1a';
          c.fillRect(-25, 11, 52, 6);
          const shift = (t * 22) % 7;
          c.fillStyle = '#687d99';
          for (let tx = -24 + shift; tx < 26; tx += 7) c.fillRect(tx, 12.5, 4, 3.5);
        }
      });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-19, -12); c.lineTo(17, -14); c.lineTo(21, -3); c.lineTo(-17, -2); c.closePath();
      }, [-19, -14, 21, -2], pal, 'main', { ex: -3.5, ey: 1.2, lw: 1.9 });
      [-11, 0, 11].forEach((wx) => {
        drawMechJoint(ctx, wx, 5, 5.8, pal);
        drawGlowLens(ctx, wx, 5, 2.0, 2.0, pal.glow, true, 0, 1.8);
      });
      ctx.restore();
      ctx.restore();
      return;
    }

    if (legId === 'wheel') {
      const thighAng = Math.atan2(kneeY - hipY, kneeX - hipX) - Math.PI / 2;
      ctx.save();
      ctx.translate(hipX, hipY);
      ctx.rotate(thighAng);
      ctx.scale(sc, sc);
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-10, -3); c.quadraticCurveTo(0, -6, 10, -3);
        c.lineTo(12, 19); c.lineTo(-11, 19); c.closePath();
      }, [-11, -6, 12, 19], pal, 'pearl', { ex: ex * 0.65, ey: 1.2, lw: 1.9 });
      ctx.restore();

      ctx.save();
      ctx.translate(footX, footY - 16);
      ctx.scale(sc, sc);
      // カウルフォーク
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-14, -18); c.quadraticCurveTo(0, -23, 14, -18);
        c.lineTo(16, 2); c.lineTo(0, 7); c.lineTo(-15, 2); c.closePath();
      }, [-15, -23, 16, 7], pal, 'main', { ex: -3.6, ey: 1.4, lw: 2.0 });

      // 3Dダークタイヤ＋発光リム＋回転5本スポーク
      ctx.beginPath(); ctx.arc(0, 4, 17.5, 0, Math.PI * 2);
      ctx.fillStyle = '#121824'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = pal.ink; ctx.stroke();

      ctx.beginPath(); ctx.arc(0, 4, 13.2, 0, Math.PI * 2);
      ctx.lineWidth = 2.6; ctx.strokeStyle = pal.glow; ctx.stroke();

      ctx.save();
      ctx.translate(0, 4);
      ctx.rotate((isNear ? -1 : 1) * t * 6.5);
      ctx.strokeStyle = '#dce6f2'; ctx.lineWidth = 2.3;
      for (let s = 0; s < 5; s++) {
        const a = (s / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 11.5, Math.sin(a) * 11.5); ctx.stroke();
      }
      ctx.restore();
      drawMechJoint(ctx, 0, 4, 5.5, pal);
      ctx.restore();
      ctx.restore();
      return;
    }

    // 共通パール太もも
    const thighAng = Math.atan2(kneeY - hipY, kneeX - hipX) - Math.PI / 2;
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(thighAng);
    ctx.scale(sc, sc);
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-9, -3); c.quadraticCurveTo(0, -6, 10, -3);
      c.quadraticCurveTo(12, 9, 9, 20);
      c.lineTo(-8, 20); c.quadraticCurveTo(-11, 9, -9, -3); c.closePath();
    }, [-11, -6, 12, 20], pal, 'pearl', {
      ex: ex * 0.65, ey: 1.2, lw: 1.9,
      detail: (c) => {
        c.strokeStyle = 'rgba(40,60,90,0.45)'; c.lineWidth = 1.1;
        c.beginPath(); c.moveTo(-8, 8); c.lineTo(9, 8); c.stroke();
      }
    });
    ctx.restore();

    drawMechJoint(ctx, kneeX, kneeY, 6.2 * sc, pal);

    // スネ部分
    const shinAng = Math.atan2(footY - 12 - kneeY, footX - kneeX) - Math.PI / 2;
    ctx.save();
    ctx.translate(kneeX, kneeY);
    ctx.rotate(shinAng);
    ctx.scale(sc, sc);

    if (legId === 'frog') {
      drawSpringSegment(ctx, 0, 2, 26, 10.5, 4);
    } else {
      if (legId === 'jet' || legId === 'star') {
        const finDir = isNear ? -1 : 1;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(finDir * 10, 4);
          c.lineTo(finDir * 23, -3);
          c.quadraticCurveTo(finDir * 24, 14, finDir * 19, 23);
          c.lineTo(finDir * 10, 21);
          c.closePath();
        }, [-24, -3, 24, 23], pal, 'gold', { ex: -2.2, ey: 1.2, lw: 1.7 });
      }

      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-11, 0); c.quadraticCurveTo(0, -3, 12, 0);
        c.bezierCurveTo(15, 10, 17, 20, 15, 27);
        c.quadraticCurveTo(2, 31, -14, 27);
        c.bezierCurveTo(-16, 19, -14, 9, -11, 0);
        c.closePath();
      }, [-16, -3, 17, 31], pal, legId === 'spider' ? 'gun' : 'main', {
        ex, ey: 1.8, lw: 2.1, ao: [0, 2.5],
        detail: (c) => {
          c.fillStyle = pal.gunDeep;
          c.beginPath(); c.moveTo(-5, 17); c.lineTo(7, 17); c.lineTo(5, 24); c.lineTo(-4, 24); c.closePath(); c.fill();
          c.fillStyle = pal.gold;
          c.fillRect(-3.5, 19, 8.5, 2);
        }
      });

      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-8, -5); c.quadraticCurveTo(1, -12, 9, -5);
        c.lineTo(7, 10); c.quadraticCurveTo(1, 14, -7, 10); c.closePath();
      }, [-8, -12, 9, 14], pal, 'pearl', { ex: -2.8, ey: 1.2, lw: 1.8, ao: [0, 2.5] });
      drawGlowLens(ctx, 1, 1, 3.4, 1.8, pal.glow, true, 0, 2.0);

      // スパイダー多関節補助クロー脚 x2
      if (legId === 'spider') {
        const sDir = isNear ? -1 : 1;
        const stepOff = Math.sin(t * 6 + sDir) * 2.8;
        [0, 1].forEach((idx) => {
          const jy = idx === 0 ? 8 : 19;
          const elX = sDir * (idx === 0 ? 24 : 27);
          const elY = jy - 8 + stepOff * (idx === 0 ? 1 : -1);
          const tipX = sDir * (idx === 0 ? 30 : 34);
          const tipY = idx === 0 ? 29 : 39;
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.strokeStyle = pal.ink; ctx.lineWidth = 6.5;
          ctx.beginPath(); ctx.moveTo(sDir * 10, jy); ctx.lineTo(elX, elY); ctx.lineTo(tipX, tipY); ctx.stroke();
          ctx.strokeStyle = pal.main; ctx.lineWidth = 3.4;
          ctx.stroke();
          drawMechJoint(ctx, elX, elY, 3.8, pal);
        });
      }
    }
    ctx.restore();

    // 接地ブーツ＆特殊ソール
    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(sc, sc);

    if (legId === 'jet' || legId === 'star' || thrust) {
      const flH = (thrust ? 24 : 10) + Math.sin(t * 32 + (isNear ? 0 : 2)) * 3.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createLinearGradient(0, 2, 0, 4 + flH);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, '#40f2ff');
      fg.addColorStop(0.75, '#0066ff');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(0, 8 + flH, 11, 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    if (legId === 'hover') {
      // 反重力サイバーホバーボード
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-23, -4); c.lineTo(25, -4);
        c.quadraticCurveTo(29, 2, 22, 6);
        c.lineTo(-20, 6); c.quadraticCurveTo(-28, 2, -23, -4); c.closePath();
      }, [-28, -4, 29, 6], pal, 'gun', {
        ex: -3.8, ey: 1.2, lw: 2.0,
        detail: (c) => {
          c.fillStyle = '#00f0ff'; c.fillRect(-20, 0, 42, 2.8);
        }
      });
      const hovY = 10 + Math.sin(t * 7 + (isNear ? 0 : 2)) * 1.5;
      ctx.strokeStyle = '#80f0ff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(1, hovY, 19, 3.8, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (legId === 'blade') {
      // 高速クロームスケートブレード＋かかと水平ジェット噴射
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-19, -1); c.lineTo(23, -1); c.lineTo(27, 4); c.lineTo(21, 7); c.lineTo(-19, 7); c.closePath();
      }, [-19, -1, 27, 7], pal, 'pearl', { ex: -2.6, ey: 0.9, lw: 1.8 });
      const bDir = isNear ? -1 : 1;
      const bLen = (thrust ? 22 : 13) + Math.sin(t * 28) * 3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createLinearGradient(bDir * 15, -4, bDir * (15 + bLen), -4);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#00f0ff'); bg.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(bDir * 14, -8); ctx.lineTo(bDir * (15 + bLen), -4); ctx.lineTo(bDir * 14, 0); ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-16, -2); c.lineTo(19, -2);
        c.quadraticCurveTo(22, 3, 19, 5);
        c.lineTo(-16, 5); c.quadraticCurveTo(-19, 2, -16, -2); c.closePath();
      }, [-19, -2, 22, 5], pal, 'gun', {
        ex: -3.6, ey: 1.0, lw: 2.0,
        detail: legId === 'frog' ? (c) => {
          c.fillStyle = '#00e676'; c.fillRect(-14, 0.5, 31, 3);
        } : null
      });
    }

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-14, -12); c.quadraticCurveTo(1, -15, 12, -11);
      c.quadraticCurveTo(21, -6, 19, 0);
      c.lineTo(-15, 0); c.quadraticCurveTo(-17, -6, -14, -12); c.closePath();
    }, [-17, -15, 21, 0], pal, 'main', { ex: -4.0, ey: 1.4, lw: 2.0 });

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-11, -15); c.quadraticCurveTo(1, -19, 12, -14);
      c.lineTo(10, -8); c.quadraticCurveTo(1, -11, -10, -8); c.closePath();
    }, [-11, -19, 12, -8], pal, 'pearl', { ex: -2.5, ey: 1.0, lw: 1.7 });

    if (legId === 'dino') {
      [-8, 2, 11].forEach((cxOff, idx) => {
        const wC = idx === 1 ? 4.4 : 3.6;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(cxOff - wC, -3);
          c.quadraticCurveTo(cxOff + 1, -5, cxOff + wC, -3);
          c.quadraticCurveTo(cxOff + wC + 2, 3, cxOff + 2.5, 8);
          c.quadraticCurveTo(cxOff - 2, 4, cxOff - wC, -3);
          c.closePath();
        }, [cxOff - 5, -5, cxOff + 7, 8], pal, 'gold', { ex: -1.8, ey: 0.8, lw: 1.5 });
      });
    } else if (legId === 'star') {
      ctx.save();
      ctx.translate(1, 8 + Math.sin(t * 5) * 1.4);
      ctx.strokeStyle = '#ffd600'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 2.8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  /* 4. 腕＆武装パーツ描画（全9種＋多関節ポーズ対応） */
  function drawCarbonArm(ctx, shX, shY, isNear, armId, palBase, t, state) {
    const pal = isNear ? palBase : getCarbonPalette(palBase.base.id, true);
    const sc = isNear ? 1.05 : 0.90;
    const dir = isNear ? -1 : 1;
    const idleSwing = Math.sin(t * 3.2 + (isNear ? 0 : 1.2)) * 0.08;

    let shRot, elRot;
    if (state.pose === 'beam') {
      shRot = isNear ? 0.78 : -0.72;
      elRot = isNear ? 0.35 : -0.30;
    } else if (state.pose === 'happy' || state.jumping) {
      shRot = (isNear ? 1.95 : -1.88) + Math.sin(t * 10) * 0.18;
      elRot = isNear ? 0.28 : -0.28;
    } else if (state.pose === 'surprised') {
      shRot = isNear ? 0.85 : -0.82;
      elRot = isNear ? 0.42 : -0.40;
    } else if ((armId === 'sword' || armId === 'hammer') && isNear) {
      shRot = 0.34 + idleSwing;
      elRot = 0.38 + idleSwing * 0.5;
    } else {
      shRot = (isNear ? 0.24 : -0.28) + idleSwing;
      elRot = (isNear ? -0.32 : -0.22) + idleSwing * 0.6;
    }

    ctx.save();
    ctx.translate(shX, shY);
    ctx.scale(sc, sc);

    ctx.save();
    ctx.rotate(shRot);

    // 上腕パールシリンダー
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-7, 4); c.lineTo(7, 4); c.lineTo(6.5, 20); c.lineTo(-6.5, 20); c.closePath();
    }, [-7, 4, 7, 20], pal, 'pearl', { ex: -2.8, ey: 1.0, lw: 1.8 });

    drawMechJoint(ctx, 0, 21, 6.2, pal);

    // 前腕＋武器
    ctx.translate(0, 21);
    ctx.rotate(elRot);

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-11, 1); c.quadraticCurveTo(0, -2, 11, 1);
      c.bezierCurveTo(14, 9, 13, 18, 10, 23);
      c.lineTo(-10, 23);
      c.bezierCurveTo(-13, 18, -14, 9, -11, 1);
      c.closePath();
    }, [-14, -2, 14, 23], pal, 'main', {
      ex: -4.2, ey: 1.5, lw: 2.0, ao: [0, 2],
      detail: (c) => {
        c.fillStyle = pal.gold;
        c.fillRect(-10, 17, 20, 3);
      }
    });

    if (armId === 'claw') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-11, 21); c.lineTo(11, 21); c.lineTo(9, 28); c.lineTo(-9, 28); c.closePath();
      }, [-11, 21, 11, 28], pal, 'gun', { ex: -2.5, ey: 1.0, lw: 1.7 });

      [-7.5, 0, 7.5].forEach((cxOff, idx) => {
        const len = idx === 1 ? 24 : 19;
        const curve = (idx - 1) * 3.5;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(cxOff - 3.2, 26);
          c.lineTo(cxOff + 3.2, 26);
          c.quadraticCurveTo(cxOff + 4.5 + curve, 26 + len * 0.55, cxOff + curve * 1.1, 26 + len);
          c.quadraticCurveTo(cxOff - 2 + curve * 0.4, 26 + len * 0.55, cxOff - 3.2, 26);
          c.closePath();
        }, [cxOff - 6, 26, cxOff + 8, 26 + len], pal, 'gold', { ex: -1.8, ey: 0.8, lw: 1.6 });
      });
      drawGlowLens(ctx, 0, 25, 4.2, 2.0, pal.glow, true, 0, 2.0);
    } else if (armId === 'drill') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, -12, 21, 24, 7, 3);
      }, [-12, 21, 12, 28], pal, 'gold', { ex: -2.6, ey: 1.0, lw: 1.8 });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-12.5, 27); c.lineTo(12.5, 27); c.lineTo(0, 61); c.closePath();
      }, [-13, 27, 13, 61], pal, 'pearl', {
        ex: -3.4, ey: 1.2, lw: 2.0,
        detail: (c) => {
          const phase = (t * 3.6) % 1;
          c.strokeStyle = pal.goldShade;
          c.lineWidth = 3.0;
          for (let k = -1; k <= 4; k++) {
            const y0 = 26 + (k + phase) * 7.2;
            c.beginPath(); c.moveTo(-14, y0); c.lineTo(14, y0 + 5.5); c.stroke();
          }
        }
      });
    } else if (armId === 'laser') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-13, 20); c.lineTo(13, 20);
        c.lineTo(15, 38); c.lineTo(10, 48); c.lineTo(-10, 48); c.lineTo(-15, 38);
        c.closePath();
      }, [-15, 20, 15, 48], pal, 'gun', {
        ex: -4.0, ey: 1.4, lw: 2.0,
        detail: (c) => {
          c.fillStyle = pal.glow;
          c.fillRect(-8.5, 25, 3.5, 15);
          c.fillRect(5, 25, 3.5, 15);
          c.fillStyle = pal.gold;
          c.fillRect(-13, 22, 26, 3);
        }
      });
      const orb = 5.5 + Math.sin(t * 9) * 1.0;
      drawGlowLens(ctx, 0, 49, orb, orb * 0.85, pal.glow, true, 0, 2.5);
    } else if (armId === 'shield') {
      if (isNear) {
        // 手前腕：大型2.5Dイージス・タワーシールド＋エネルギーフィールド＋星章
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(-23, -5); c.quadraticCurveTo(-6, -11, 11, -5);
          c.lineTo(13, 30); c.lineTo(-6, 46); c.lineTo(-25, 30); c.closePath();
        }, [-25, -11, 13, 46], pal, 'main', {
          ex: -4.6, ey: 1.8, lw: 2.2, ao: [0, 3],
          detail: (c) => {
            const sg = c.createLinearGradient(-20, 0, 8, 40);
            sg.addColorStop(0, '#40f2ff');
            sg.addColorStop(1, '#0d47a1');
            c.fillStyle = sg;
            c.beginPath();
            c.moveTo(-18, 1); c.lineTo(6, 1); c.lineTo(7, 27); c.lineTo(-6, 39); c.lineTo(-19, 27); c.closePath();
            c.fill();
            c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.stroke();
          }
        });
        drawStarShape(ctx, -6, 18, 4, 8.5, 3.8, '#ffd600');
      } else {
        // 奥腕：高出力ビームサーベル
        renderArmorPiece(ctx, (c) => {
          roundRectPath(c, -8, 22, 16, 11, 3);
        }, [-8, 22, 8, 33], pal, 'gun', { ex: -2.2, ey: 0.9, lw: 1.7 });
        const bg = ctx.createLinearGradient(0, 33, 0, 74);
        bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#38f4ff'); bg.addColorStop(1, 'rgba(0,229,255,0.1)');
        ctx.fillStyle = bg;
        cBladePath(ctx, 4.6, 33, 74);
        ctx.fill();
      }
    } else if (armId === 'crane') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, -11, 20, 22, 11, 3);
      }, [-11, 20, 11, 31], pal, 'gold', {
        ex: -3.0, ey: 1.0, lw: 1.8,
        detail: (c) => {
          c.fillStyle = '#101826';
          c.fillRect(-7, 20, 4.5, 11);
          c.fillRect(2.5, 20, 4.5, 11);
        }
      });
      [-1, 1].forEach((cd) => {
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(cd * 3, 30); c.lineTo(cd * 11, 30);
          c.lineTo(cd * 14, 43); c.lineTo(cd * 5, 52);
          c.lineTo(cd * 2, 48); c.lineTo(cd * 7, 42); c.closePath();
        }, [-15, 30, 15, 52], pal, 'pearl', { ex: -2.0, ey: 0.8, lw: 1.6 });
      });
    } else if (armId === 'sword') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, -8, 22, 16, 10, 3.5);
      }, [-8, 22, 8, 32], pal, 'gun', { ex: -2.5, ey: 1.0, lw: 1.8 });

      if (isNear) {
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(-16, 30); c.lineTo(0, 26); c.lineTo(16, 30);
          c.lineTo(11, 36); c.lineTo(-11, 36); c.closePath();
        }, [-16, 26, 16, 36], pal, 'gold', { ex: -2.8, ey: 1.0, lw: 1.8 });

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const bloomG = ctx.createLinearGradient(0, 35, 0, 92);
        bloomG.addColorStop(0, 'rgba(0, 240, 255, 0.72)');
        bloomG.addColorStop(0.7, 'rgba(0, 190, 255, 0.45)');
        bloomG.addColorStop(1, 'rgba(0, 140, 255, 0)');
        ctx.fillStyle = bloomG;
        cBladePath(ctx, 10.5, 35, 93);
        ctx.fill();
        ctx.restore();

        const bladeG = ctx.createLinearGradient(-6, 35, 6, 88);
        bladeG.addColorStop(0, '#ffffff');
        bladeG.addColorStop(0.45, '#38f4ff');
        bladeG.addColorStop(1, '#0088ff');
        ctx.fillStyle = bladeG;
        cBladePath(ctx, 6.2, 35, 88);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#07152e';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        cBladePath(ctx, 2.5, 36, 82);
        ctx.fill();
        drawGlowLens(ctx, 0, 32, 3.5, 2.2, '#ffffff', true, 0, 2.4);
      } else {
        renderArmorPiece(ctx, (c) => {
          c.beginPath(); c.moveTo(-11, 29); c.lineTo(11, 29); c.lineTo(8, 35); c.lineTo(-8, 35); c.closePath();
        }, [-11, 29, 11, 35], pal, 'gold', { ex: -2.0, ey: 0.8, lw: 1.6 });
        const dg = ctx.createLinearGradient(0, 35, 0, 68);
        dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.6, '#38f4ff'); dg.addColorStop(1, 'rgba(0,229,255,0.1)');
        ctx.fillStyle = dg;
        cBladePath(ctx, 4.2, 35, 68);
        ctx.fill();
      }
    } else if (armId === 'hammer') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, -4.5, 22, 9, 22, 3);
      }, [-5, 22, 5, 44], pal, 'gun', { ex: -2.0, ey: 0.8, lw: 1.7 });
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, -20, 39, 40, 21, 5);
      }, [-20, 39, 20, 60], pal, 'main', {
        ex: -4.6, ey: 1.6, lw: 2.1,
        detail: (c) => {
          c.fillStyle = '#ffd600'; c.fillRect(-18, 47, 36, 5.5);
          c.fillStyle = '#101826';
          for (let hx = -15; hx < 16; hx += 8) c.fillRect(hx, 47, 4, 5.5);
        }
      });
      drawGlowLens(ctx, 0, 58, 8, 2.2, '#00f0ff', true, 0, 2.0);
    } else if (armId === 'missile') {
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, -15, 14, 30, 31, 5);
      }, [-15, 14, 15, 45], pal, 'gun', {
        ex: -4.2, ey: 1.5, lw: 2.1,
        detail: (c) => {
          c.fillStyle = '#00e676'; c.fillRect(-5, 16, 10, 3);
        }
      });
      [-8.5, 0, 8.5].forEach((mx) => {
        [25, 36].forEach((my) => {
          ctx.beginPath(); ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = '#ff1744'; ctx.fill();
          ctx.lineWidth = 1.3; ctx.strokeStyle = '#ffd600'; ctx.stroke();
        });
      });
    } else {
      // punch ロケットナックル
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-11, 22); c.lineTo(11, 22);
        c.quadraticCurveTo(13, 30, 10, 37);
        c.lineTo(-10, 37); c.quadraticCurveTo(-13, 30, -11, 22); c.closePath();
      }, [-13, 22, 13, 37], pal, 'gold', {
        ex: -3.4, ey: 1.2, lw: 1.9,
        detail: (c) => {
          c.strokeStyle = pal.ink; c.lineWidth = 1.3;
          [-4, 1, 6].forEach((fx) => {
            c.beginPath(); c.moveTo(fx, 29); c.lineTo(fx, 37); c.stroke();
          });
        }
      });
    }
    ctx.restore();

    // 大型積層ヒーロー肩パウルドロン
    ctx.save();
    ctx.rotate(shRot * 0.42);
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(dir * 20, 6); c.lineTo(-dir * 10, 8);
      c.lineTo(-dir * 8, 14); c.lineTo(dir * 17, 13); c.closePath();
    }, [-20, 5, 20, 14], pal, 'pearl', { ex: -2.8, ey: 1.2, lw: 1.7, ao: [0, 3] });

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-dir * 12, -11);
      c.quadraticCurveTo(dir * 4, -20, dir * 23, -15);
      c.quadraticCurveTo(dir * 25, -2, dir * 20, 8);
      c.lineTo(-dir * 11, 9);
      c.quadraticCurveTo(-dir * 14, -1, -dir * 12, -11);
      c.closePath();
    }, [-25, -20, 25, 9], pal, 'main', {
      ex: -4.4, ey: 1.6, lw: 2.1,
      detail: (c) => {
        c.fillStyle = pal.gold;
        c.beginPath();
        c.moveTo(dir * 12, -16); c.lineTo(dir * 24, -15);
        c.lineTo(dir * 22, -9);  c.lineTo(dir * 11, -11); c.closePath();
        c.fill();
      }
    });
    drawGlowLens(ctx, dir * 5, -3, 5.2, 1.9, pal.glow, true, dir * -0.15, 2.1);
    ctx.restore();

    ctx.restore();
  }

  /* 5. 頭部パーツ描画（全9種＋感情表現4ポーズ完全対応） */
  function drawCarbonHeadUnit(ctx, headId, pal, t, state = {}) {
    const hShift = 3.4;

    // 背面大型襟・フリル（tricera / samurai）
    if (headId === 'samurai') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-37, 15);
        c.quadraticCurveTo(-38, -8, -27, -23);
        c.lineTo(27, -23);
        c.quadraticCurveTo(37, -8, 35, 15);
        c.quadraticCurveTo(24, 20, -24, 20);
        c.closePath();
      }, [-38, -23, 37, 20], pal, 'gun', {
        ex: -4.5, ey: 1.8, lw: 2.2,
        detail: (c) => {
          c.strokeStyle = pal.gold; c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(-35, 4); c.lineTo(-22, 2);
          c.moveTo(-36, 11); c.lineTo(-22, 9);
          c.moveTo(34, 4);  c.lineTo(22, 2);
          c.moveTo(34, 11); c.lineTo(22, 9);
          c.stroke();
        }
      });
    } else if (headId === 'tricera') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-37, 6);
        c.bezierCurveTo(-40, -20, -24, -38, hShift * 0.5, -39);
        c.bezierCurveTo(25, -38, 39, -20, 36, 6);
        c.lineTo(25, 15); c.lineTo(-25, 15); c.closePath();
      }, [-40, -39, 39, 15], pal, 'main', {
        ex: -4.8, ey: 1.8, lw: 2.2,
        detail: (c) => {
          c.strokeStyle = pal.gold; c.lineWidth = 2.4;
          c.stroke();
          [-26, -13, 0, 13, 25].forEach((rx) => {
            c.beginPath(); c.arc(rx + 1, -26, 2.2, 0, Math.PI * 2);
            c.fillStyle = pal.gold; c.fill();
          });
        }
      });
    }

    // 奥側の耳センサーポッド
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(24, -12); c.lineTo(32, -8); c.quadraticCurveTo(34, 2, 31, 12); c.lineTo(23, 14); c.closePath();
    }, [23, -12, 34, 14], pal, 'gun', { ex: -1.8, ey: 0.8, lw: 1.8 });

    // メイン曲面ヘルメットドーム（shinkansenは流線形エアロノーズ形状）
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      if (headId === 'shinkansen') {
        c.moveTo(-29, 10);
        c.bezierCurveTo(-31, -8, -18, -32, hShift * 0.6, -37);
        c.bezierCurveTo(20, -32, 31, -8, 29, 10);
        c.quadraticCurveTo(23, 22, hShift, 23);
        c.quadraticCurveTo(-22, 22, -29, 10);
      } else {
        c.moveTo(-29, 8);
        c.bezierCurveTo(-32, -14, -21, -29, hShift * 0.5, -30);
        c.bezierCurveTo(23, -29, 32, -13, 29, 8);
        c.quadraticCurveTo(24, 21, hShift, 23);
        c.quadraticCurveTo(-22, 22, -29, 8);
      }
      c.closePath();
    }, [-32, -37, 32, 23], pal, 'main', {
      ex: -5.0, ey: 1.8, lw: 2.3,
      detail: (c) => {
        if (headId === 'shinkansen') {
          c.fillStyle = '#ff4081';
          c.fillRect(-30, -16, 62, 4.5);
        }
        c.strokeStyle = 'rgba(6, 14, 32, 0.42)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(-18, -25); c.quadraticCurveTo(-12, -14, -14, -6);
        c.moveTo(20, -24);  c.quadraticCurveTo(16, -14, 17, -6);
        c.stroke();
      }
    });

    // 手前側の立体耳センサーダクト
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-34, -8); c.lineTo(-24, -13); c.lineTo(-23, 14); c.lineTo(-32, 11);
      c.quadraticCurveTo(-36, 2, -34, -8); c.closePath();
    }, [-36, -13, -23, 14], pal, 'gun', { ex: -3.2, ey: 1.2, lw: 1.9 });
    drawGlowLens(ctx, -28.5, 1, 1.8, 4.5, pal.glow, true, 0, 1.8);

    // 曲面ダークガラス・アイバイザー
    const drawVisorShape = (c) => {
      c.beginPath();
      c.moveTo(-21 + hShift * 0.3, -10);
      c.quadraticCurveTo(hShift, -14, 22 + hShift * 0.2, -9);
      c.quadraticCurveTo(21 + hShift * 0.2, 6, 11 + hShift * 0.5, 9);
      c.lineTo(-9 + hShift * 0.5, 9);
      c.quadraticCurveTo(-20 + hShift * 0.3, 6, -21 + hShift * 0.3, -10);
      c.closePath();
    };
    drawVisorShape(ctx);
    const vG = ctx.createLinearGradient(0, -14, 0, 10);
    vG.addColorStop(0, '#040917');
    vG.addColorStop(1, '#0e2040');
    ctx.fillStyle = vG;
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    ctx.save();
    drawVisorShape(ctx);
    ctx.clip();

    const scX = ((t * 1.4) % 2.4) * 34 - 38;
    const scG = ctx.createLinearGradient(scX - 10, 0, scX + 10, 0);
    scG.addColorStop(0, 'rgba(255,255,255,0)');
    scG.addColorStop(0.5, 'rgba(120, 240, 255, 0.28)');
    scG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = scG;
    ctx.fillRect(-26, -15, 56, 28);

    const eyeL = { cx: hShift - 10.5, cy: -0.8, w: 7.4, h: 4.4 };
    const eyeR = { cx: hShift + 10.2, cy: -1.0, w: 6.2, h: 4.1 };

    if (state.pose === 'happy') {
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      [eyeL, eyeR].forEach((ey) => {
        ctx.beginPath();
        ctx.arc(ey.cx, ey.cy + 1.8, ey.w * 0.72, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
      ctx.fillStyle = 'rgba(255, 110, 168, 0.62)';
      ctx.beginPath();
      ctx.arc(eyeL.cx - 4.5, 4.8, 3.0, 0, Math.PI * 2);
      ctx.arc(eyeR.cx + 4.0, 4.8, 2.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.pose === 'surprised') {
      [eyeL, eyeR].forEach((ey) => {
        ctx.beginPath(); ctx.arc(ey.cx, ey.cy, 5.4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.beginPath(); ctx.arc(ey.cx + 0.5, ey.cy, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = '#091228'; ctx.fill();
      });
    } else {
      const blink = Math.sin(t * 2.1) > 0.97 ? 0.14 : 1;
      const eyeCol = state.pose === 'beam' ? '#40f6ff' : pal.eye;
      [eyeL, eyeR].forEach((ey, idx) => {
        ctx.save();
        ctx.translate(ey.cx, ey.cy);
        ctx.scale(1, blink);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const eg = ctx.createRadialGradient(0, 0, 1, 0, 0, ey.w * 1.9);
        eg.addColorStop(0, eyeCol);
        eg.addColorStop(0.5, pal.eyeGlow);
        eg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eg;
        ctx.globalAlpha = 0.68;
        ctx.beginPath(); ctx.arc(0, 0, ey.w * 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const d = idx === 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(-d * ey.w * 0.85, -ey.h * 0.45);
        ctx.lineTo(d * ey.w, -ey.h * 0.95);
        ctx.lineTo(d * ey.w * 0.82, ey.h * 0.78);
        ctx.lineTo(-d * ey.w * 0.75, ey.h * 0.88);
        ctx.closePath();
        ctx.fillStyle = eyeCol;
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-d * 1.2, -0.8, ey.w * 0.34, ey.h * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // 庇（ブロウ）のシャープな落ち影
    ctx.fillStyle = 'rgba(2, 6, 18, 0.54)';
    ctx.beginPath();
    ctx.moveTo(-25, -15); ctx.lineTo(26, -15);
    ctx.lineTo(25, -6); ctx.quadraticCurveTo(hShift, -3.5, -25, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (state.pose === 'surprised') {
      ctx.fillStyle = '#40c4ff';
      ctx.beginPath();
      ctx.moveTo(26, -16);
      ctx.quadraticCurveTo(31, -8, 26, -4);
      ctx.quadraticCurveTo(21, -8, 26, -16);
      ctx.fill();
    }

    // パール白フェイスプレート＆チンガード＆頬アーマー
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(hShift - 14, 7);
      c.quadraticCurveTo(hShift, 4, hShift + 13, 7);
      c.lineTo(hShift + 10, 20);
      c.quadraticCurveTo(hShift, 24, hShift - 11, 20);
      c.closePath();
    }, [hShift - 14, 4, hShift + 13, 24], pal, 'pearl', {
      ex: -2.6, ey: 1.0, lw: 1.8,
      detail: (c) => {
        if (headId === 'tyranno' || headId === 'dragon') {
          c.fillStyle = pal.gold;
          polyPath(c, [[hShift - 11, 8], [hShift - 6.5, 16], [hShift - 3, 8]]); c.fill();
          polyPath(c, [[hShift + 3, 8],  [hShift + 6.5, 16], [hShift + 10, 8]]); c.fill();
        } else {
          c.strokeStyle = '#4a5d78'; c.lineWidth = 1.3;
          c.beginPath();
          c.moveTo(hShift - 5.5, 12); c.lineTo(hShift, 10.5); c.lineTo(hShift + 5, 12);
          c.moveTo(hShift - 4.5, 15.2); c.lineTo(hShift, 13.8); c.lineTo(hShift + 4, 15.2);
          c.stroke();
        }
      }
    });

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(hShift - 4.5, 18); c.lineTo(hShift + 4.2, 18);
      c.lineTo(hShift + 3, 24); c.lineTo(hShift - 3.5, 24); c.closePath();
    }, [hShift - 5, 18, hShift + 5, 24], pal, pal.base.id === 'red' ? 'gold' : 'main', { ex: -1.4, ey: 0.6, lw: 1.5 });

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-27, 2); c.lineTo(-15 + hShift * 0.3, 5);
      c.lineTo(-11 + hShift * 0.4, 21); c.quadraticCurveTo(-23, 19, -27, 2); c.closePath();
    }, [-27, 2, -9, 21], pal, 'main', { ex: -3.0, ey: 1.0, lw: 1.8 });
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(27, 2); c.lineTo(15 + hShift * 0.2, 5);
      c.lineTo(11 + hShift * 0.3, 20); c.quadraticCurveTo(23, 18, 27, 2); c.closePath();
    }, [11, 2, 27, 20], pal, 'main', { ex: -1.4, ey: 0.6, lw: 1.7 });

    // ヘッド別トップクレスト・角・前立て（全9種）
    if (headId === 'tyranno') {
      [-14, 0, 14].forEach((ox, idx) => {
        const tipY = idx === 1 ? -46 : -37;
        const wB = idx === 1 ? 6.8 : 5.2;
        const bx = hShift * 0.7 + ox;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(bx - wB, -20);
          c.quadraticCurveTo(bx, -23, bx + wB, -20);
          c.quadraticCurveTo(bx + wB * 0.5 + 1.5, (tipY - 20) * 0.55, bx + 1.5, tipY);
          c.quadraticCurveTo(bx - wB * 0.6, (tipY - 20) * 0.5, bx - wB, -20);
          c.closePath();
        }, [bx - 8, tipY, bx + 8, -19], pal, 'gold', { ex: -2.6, ey: 1.0, lw: 1.8, ao: [0, 2] });
      });
      drawGlowLens(ctx, hShift * 0.8, -17, 4.2, 3.0, '#00f0ff', true, 0, 2.0);
    } else if (headId === 'tricera') {
      [-19, 0, 18].forEach((ox, idx) => {
        const tipY = idx === 1 ? -35 : -46;
        const flare = idx === 0 ? -7 : (idx === 2 ? 6 : 1);
        const bx = hShift * 0.7 + ox;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(bx - 5, -18); c.lineTo(bx + 5, -18);
          c.quadraticCurveTo(bx + flare, -30, bx + flare * 1.2, tipY);
          c.quadraticCurveTo(bx - 4 + flare * 0.3, -28, bx - 5, -18);
          c.closePath();
        }, [bx - 12, tipY, bx + 12, -17], pal, 'gold', { ex: -2.4, ey: 1.0, lw: 1.7, ao: [0, 2] });
      });
    } else if (headId === 'rescue') {
      const phase = Math.sin(t * 10) > 0;
      const beamAng = Math.sin(t * 5) * 0.42;
      ctx.save();
      ctx.translate(hShift * 0.5, -31);
      ctx.rotate(beamAng);
      const sg = ctx.createLinearGradient(0, 0, 0, -25);
      sg.addColorStop(0, phase ? 'rgba(255, 23, 68, 0.55)' : 'rgba(0, 240, 255, 0.55)');
      sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-18, -24); ctx.lineTo(18, -24); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
      ctx.restore();

      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, hShift * 0.5 - 16, -36, 32, 13, 5);
      }, [-17, -36, 20, -23], pal, 'gun', { ex: -2.8, ey: 1.0, lw: 1.8 });
      drawGlowLens(ctx, hShift * 0.5 - 7.5, -29.5, 5.2, 3.4, phase ? '#ff1744' : '#7f0000', phase, 0, phase ? 2.2 : 1.1);
      drawGlowLens(ctx, hShift * 0.5 + 7.5, -29.5, 5.2, 3.4, !phase ? '#00f0ff' : '#004d73', !phase, 0, !phase ? 2.2 : 1.1);
    } else if (headId === 'shinkansen') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift - 5, -39); c.lineTo(hShift + 5, -39);
        c.lineTo(hShift + 3.5, -13); c.lineTo(hShift - 3.5, -13); c.closePath();
      }, [hShift - 5, -39, hShift + 5, -13], pal, 'pearl', { ex: -2.4, ey: 0.9, lw: 1.7 });
      drawGlowLens(ctx, hShift + 0.5, -20, 2.5, 4.5, '#00f0ff', true, 0, 2.0);
    } else if (headId === 'king') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift - 25, -18);
        c.lineTo(hShift - 22, -41);
        c.lineTo(hShift - 10, -26);
        c.lineTo(hShift, -48);
        c.lineTo(hShift + 10, -26);
        c.lineTo(hShift + 22, -41);
        c.lineTo(hShift + 25, -18);
        c.closePath();
      }, [hShift - 25, -48, hShift + 25, -18], pal, 'gold', { ex: -3.2, ey: 1.2, lw: 1.9, ao: [0, 2.5] });
      drawGlowLens(ctx, hShift, -24, 4.2, 5.5, '#00f0ff', true, 0, 2.2);
    } else if (headId === 'samurai') {
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift + 3, -19);
        c.bezierCurveTo(hShift + 18, -24, 33, -36, 37, -49);
        c.bezierCurveTo(30, -30, 22, -16, hShift + 5, -13);
        c.closePath();
      }, [hShift, -49, 38, -13], pal, 'gold', { ex: -2.2, ey: 0.9, lw: 1.8 });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift - 3, -19);
        c.bezierCurveTo(hShift - 20, -25, -34, -37, -39, -51);
        c.bezierCurveTo(-32, -30, -21, -15, hShift - 5, -13);
        c.closePath();
      }, [-40, -51, hShift, -13], pal, 'gold', { ex: -3.4, ey: 1.2, lw: 1.9, ao: [0, 2.5] });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift - 8, -14); c.lineTo(hShift, -28); c.lineTo(hShift + 8, -14);
        c.lineTo(hShift, -9); c.closePath();
      }, [hShift - 8, -28, hShift + 8, -9], pal, 'pearl', { ex: -2.0, ey: 0.8, lw: 1.7 });
      drawGlowLens(ctx, hShift, -17, 3.8, 3.8, '#ff235b', true, 0, 2.2);
    } else if (headId === 'dragon') {
      [1, -1].forEach((dir) => {
        const isFront = dir === -1;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(hShift + dir * 9, -20);
          c.bezierCurveTo(hShift + dir * 22, -29, hShift + dir * 35, -39, hShift + dir * (isFront ? 39 : 34), -50);
          c.bezierCurveTo(hShift + dir * 32, -31, hShift + dir * 24, -18, hShift + dir * 13, -12);
          c.closePath();
        }, [-42, -50, 42, -12], pal, 'gold', { ex: isFront ? -3.4 : -2.0, ey: 1.0, lw: 1.9, ao: [0, 2] });
      });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift, -36); c.lineTo(hShift + 7, -20); c.lineTo(hShift, -10); c.lineTo(hShift - 7, -20); c.closePath();
      }, [hShift - 7, -36, hShift + 7, -10], pal, 'pearl', { ex: -2.0, ey: 0.8, lw: 1.7 });
      drawGlowLens(ctx, hShift, -21, 3.6, 5.8, '#00e676', true, 0, 2.2);
    } else if (headId === 'cyber') {
      [-21, 22].forEach((ax) => {
        ctx.strokeStyle = '#dce6f2'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(ax, -21); ctx.lineTo(ax, -43); ctx.stroke();
        drawGlowLens(ctx, ax, -44, 3.4, 3.4, '#00f0ff', true, 0, 2.1);
      });
      renderArmorPiece(ctx, (c) => {
        roundRectPath(c, hShift - 4, -34, 8, 10, 2);
      }, [hShift - 4, -34, hShift + 4, -24], pal, 'gun', { ex: -1.8, ey: 0.8, lw: 1.6 });
      const dishW = Math.max(5, Math.abs(14 * Math.cos(t * 2.5)));
      ctx.beginPath(); ctx.ellipse(hShift, -37, dishW, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#00e676'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      drawGlowLens(ctx, hShift, -17, 11, 2.0, '#00e676', true, 0, 1.8);
    } else {
      // astro 4枚ブレードVフィン＋額メインカメラ
      [1, -1].forEach((dir) => {
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(hShift + dir * 4, -18);
          c.lineTo(hShift + dir * 28, -33);
          c.lineTo(hShift + dir * 23, -24);
          c.lineTo(hShift + dir * 5, -13);
          c.closePath();
        }, [-32, -34, 34, -13], pal, 'pearl', { ex: -1.8, ey: 0.7, lw: 1.5 });
      });
      [1, -1].forEach((dir) => {
        const reach = dir === -1 ? 35 : 29;
        renderArmorPiece(ctx, (c) => {
          c.beginPath();
          c.moveTo(hShift + dir * 2, -19);
          c.lineTo(hShift + dir * reach, -46);
          c.lineTo(hShift + dir * (reach - 6), -34);
          c.lineTo(hShift + dir * 5, -14);
          c.closePath();
        }, [-38, -46, 36, -14], pal, 'gold', { ex: dir === -1 ? -3.0 : -1.8, ey: 1.0, lw: 1.8, ao: [0, 2] });
      });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(hShift - 6, -26); c.lineTo(hShift + 6, -26);
        c.lineTo(hShift + 4.5, -13); c.lineTo(hShift - 4.5, -13); c.closePath();
      }, [hShift - 6, -26, hShift + 6, -13], pal, 'pearl', { ex: -2.0, ey: 0.8, lw: 1.7 });
      drawGlowLens(ctx, hShift + 0.5, -19.5, 2.8, 3.6, '#00f0ff', true, 0, 2.2);
    }
  }

  /* =========================================================================
   * 合体ロボット・Carbon 2.5D 超合金プロシージャル描画エンジン
   * ========================================================================= */
  function drawRobot(ctx, cx, cy, scale, config, state = {}) {
    const cfg = Object.assign({ head: 'astro', body: 'core', arm: 'punch', leg: 'jet', color: 'cyan' }, config || {});
    const pal = getCarbonPalette(cfg.color, false);
    const palDim = getCarbonPalette(cfg.color, true);
    const t = state.time || performance.now() * 0.001;
    const ef = Math.max(0, Math.min(1, state.equipFlash || 0));
    const equipBounce = ef > 0 ? 1 + Math.sin(ef * Math.PI) * 0.09 : 1;
    const thrust = Boolean(state.jumping || state.pose === 'beam');

    const breath = Math.sin(t * 3.2);
    const hipDrop = state.jumping ? -4 : (state.pose === 'beam' ? 3.5 + Math.sin(t * 42) * 1.2 : breath * 2.8);
    const torsoY = hipDrop;
    const faceShiftX = 3.8;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale * equipBounce, scale * equipBounce);

    // 0. 接地ホログラムシャドウ＆足元光彩
    ctx.save();
    const auraGrad = ctx.createRadialGradient(0, -12, 12, 0, -12, 92);
    auraGrad.addColorStop(0, 'rgba(32, 210, 255, 0.22)');
    auraGrad.addColorStop(0.6, 'rgba(16, 110, 220, 0.08)');
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath(); ctx.arc(0, -12, 92, 0, Math.PI * 2); ctx.fill();

    const shGrad = ctx.createRadialGradient(0, 88, 6, 0, 88, 58);
    shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.66)');
    shGrad.addColorStop(0.65, 'rgba(3, 10, 28, 0.32)');
    shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath(); ctx.ellipse(0, 88, 56, 13, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(0, 88);
    ctx.scale(1, 0.24);
    ctx.rotate(t * 1.1);
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = thrust ? 0.82 : (0.42 + ef * 0.45);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([18, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(-t * 2.1);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = thrust ? 0.65 : 0.32;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([9, 12]);
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    for (let pi = 0; pi < 5; pi++) {
      const prog = ((t * 0.65 + pi * 0.2) % 1);
      const px = Math.sin(pi * 2.3 + t * 2.2) * 35;
      const py = 84 - prog * 48;
      ctx.fillStyle = pi % 2 === 0 ? pal.glow : '#ffd600';
      ctx.globalAlpha = (1 - prog) * 0.55;
      ctx.beginPath(); ctx.arc(px, py, 2.0 * (1 - prog * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 1. 背面バックパック／ウイング（奥側→手前側の遠近描画）
    ctx.save();
    ctx.translate(0, torsoY);
    drawCarbonBackpackSide(ctx, cfg.body, false, palDim, t, thrust);
    drawCarbonBackpackSide(ctx, cfg.body, true,  pal,    t, thrust);
    ctx.restore();

    // 2. 奥の腕（画面右側）
    drawCarbonArm(ctx, 39, -15 + torsoY, false, cfg.arm, pal, t, state);

    // 3. 奥の脚（画面右側・一歩引いた接地スタンス）
    drawCarbonLeg(ctx, 18, 29 + torsoY * 0.75, 25, 83, false, cfg.leg, pal, t, thrust);

    // 4. 腰・股関節インナーフレーム＆奥サイドスカート
    ctx.save();
    ctx.translate(0, torsoY * 0.82);
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-22, 12); c.lineTo(24, 12); c.lineTo(20, 33); c.lineTo(-18, 33); c.closePath();
    }, [-22, 12, 24, 33], pal, 'gun', {
      ex: -3.5, ey: 1.2, lw: 1.9,
      detail: (c) => {
        c.fillStyle = '#dce6f2';
        c.fillRect(-13, 13, 4, 10);
        c.fillRect(11, 13, 4, 10);
      }
    });
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(13, 21); c.lineTo(31, 20); c.quadraticCurveTo(34, 30, 30, 38); c.lineTo(14, 37); c.closePath();
    }, [13, 20, 34, 38], palDim, 'pearl', { ex: -2.2, ey: 1.0, lw: 1.8 });
    ctx.restore();

    // 5. 手前の脚（画面左側・力強く踏み出した接地スタンス）
    drawCarbonLeg(ctx, -18, 30 + torsoY * 0.75, -23, 86, true, cfg.leg, pal, t, thrust);

    // 6. 手前サイドスカート＆中央V字フロントベルトアーマー
    ctx.save();
    ctx.translate(0, torsoY * 0.82);
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-32, 20); c.lineTo(-11, 21); c.lineTo(-12, 39); c.quadraticCurveTo(-28, 40, -34, 35); c.closePath();
    }, [-34, 20, -11, 40], pal, 'pearl', {
      ex: -4.0, ey: 1.4, lw: 1.9, ao: [0, 3],
      detail: (c) => {
        c.fillStyle = pal.gold; c.fillRect(-29, 25, 13, 3);
      }
    });
    const cxB = faceShiftX * 0.65;
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(cxB - 12, 20); c.lineTo(cxB + 12, 20);
      c.lineTo(cxB + 9, 37); c.lineTo(cxB, 43); c.lineTo(cxB - 10, 37); c.closePath();
    }, [-12, 20, 16, 43], pal, 'main', { ex: -3.6, ey: 1.4, lw: 2.0, ao: [0, 3] });
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(cxB - 5, 23); c.lineTo(cxB + 5, 23); c.lineTo(cxB, 33); c.closePath();
    }, [-5, 23, 8, 33], pal, 'gold', { ex: -1.5, ey: 0.8, lw: 1.5 });
    ctx.restore();

    // 7. 上半身（胸部＋ビーム＋頭部）
    ctx.save();
    ctx.translate(0, torsoY);
    const cxT = faceShiftX * 0.85;
    drawCarbonChestUnit(ctx, cfg.body, cxT, pal, t);

    // 首下の濃い顎落ち影AO
    ctx.fillStyle = 'rgba(3, 8, 22, 0.52)';
    ctx.beginPath();
    ctx.ellipse(2, -26, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 必殺ハイパービーム本体（頭部の背後へ発射）
    if (state.pose === 'beam') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 19 + Math.sin(t * 36) * 4.5;
      const beamGrad = ctx.createLinearGradient(cxT, 2, cxT + 18, -235);
      beamGrad.addColorStop(0, '#ffffff');
      beamGrad.addColorStop(0.25, '#ffd600');
      beamGrad.addColorStop(0.65, '#00f0ff');
      beamGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(cxT - pulse * 0.8, 2);
      ctx.lineTo(cxT - pulse * 1.9 + 14, -235);
      ctx.lineTo(cxT + pulse * 1.9 + 14, -235);
      ctx.lineTo(cxT + pulse * 0.8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 8. 頭部パーツ
    ctx.save();
    const headBob = Math.sin(t * 3.2 - 0.45) * 1.6;
    ctx.translate(1.5, -55 + headBob);
    drawCarbonHeadUnit(ctx, cfg.head, pal, t, state);
    ctx.restore();

    // ビーム前景チャージフレア＆電撃スパーク
    if (state.pose === 'beam') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const flare = ctx.createRadialGradient(cxT, 0, 2, cxT, 0, 28);
      flare.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
      flare.addColorStop(0.55, 'rgba(0, 240, 255, 0.52)');
      flare.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = flare;
      ctx.beginPath(); ctx.arc(cxT, 0, 28, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.9;
      for (let s = -1; s <= 1; s += 2) {
        ctx.beginPath();
        ctx.moveTo(cxT + s * 14, -14);
        ctx.lineTo(cxT + s * 34, -58 + Math.sin(t * 50) * 6);
        ctx.lineTo(cxT + s * 24, -118);
        ctx.lineTo(cxT + s * 38, -178);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // 9. 手前の腕（画面左側・前景レイヤー）
    drawCarbonArm(ctx, -38, -14 + torsoY, true, cfg.arm, pal, t, state);

    // 10. ガレージ装着フラッシュ演出
    if (ef > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const ringR = 24 + (1 - ef) * 62;
      ctx.strokeStyle = pal.glow;
      ctx.globalAlpha = ef * 0.85;
      ctx.lineWidth = 3.8 * ef + 1;
      ctx.beginPath(); ctx.arc(0, -10, ringR, 0, Math.PI * 2); ctx.stroke();

      const sweepY = -95 + (1 - ef) * 185;
      ctx.globalAlpha = ef * 0.65;
      ctx.fillStyle = '#ffffff';
      polyPath(ctx, [[-48, sweepY - 8], [48, sweepY - 24], [48, sweepY - 12], [-48, sweepY + 4]]);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /* =========================================================================
   * きょうだい合体ロボ「ギャラクシー・ツインカイザー」Carbon 2.5D DX超合金描画
   * ========================================================================= */
  function drawCombinedMegaRobot(ctx, cx, cy, scale, cfgLeft, cfgRight, t, beamActive = false) {
    const palL = getCarbonPalette((cfgLeft && cfgLeft.color) || 'cyan', false);
    const palR = getCarbonPalette((cfgRight && cfgRight.color) || 'red', false);
    const palRDim = getCarbonPalette((cfgRight && cfgRight.color) || 'red', true);
    const hipDrop = Math.sin(t * 4.5) * 3.0 + (beamActive ? Math.sin(t * 48) * 1.5 : 0);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // 1. 背面6枚ブレード巨大エネルギー光翼（左右兄弟カラー＋黄金骨格）
    const wingPulse = 1 + Math.sin(t * 12) * 0.05;
    [1, -1].forEach((d) => {
      const p = d === -1 ? palL : palRDim;
      const wSc = d === -1 ? 1.04 : 0.92;
      ctx.save();
      ctx.translate(0, hipDrop);
      ctx.scale(d * wingPulse * wSc, wSc);
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(22, -16);
        c.bezierCurveTo(60, -54, 104, -84, 140, -88);
        c.quadraticCurveTo(118, -42, 118, -22);
        c.lineTo(142, -2);
        c.quadraticCurveTo(116, 14, 108, 24);
        c.lineTo(26, 22);
        c.closePath();
      }, [22, -88, 142, 24], p, 'main', {
        ex: -4.2, ey: 1.8, lw: 2.3,
        detail: (c) => {
          const wg = c.createLinearGradient(24, -10, 138, -86);
          wg.addColorStop(0, 'rgba(255, 214, 0, 0.55)');
          wg.addColorStop(0.6, 'rgba(0, 240, 255, 0.55)');
          wg.addColorStop(1, 'rgba(255, 255, 255, 0.35)');
          c.fillStyle = wg;
          c.fillRect(20, -90, 126, 118);
          c.strokeStyle = '#ffffff'; c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(34, -10); c.lineTo(124, -72);
          c.moveTo(34, 5);   c.lineTo(122, -2);
          c.stroke();
        }
      });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(22, -18); c.quadraticCurveTo(78, -62, 140, -88);
        c.lineTo(126, -72); c.quadraticCurveTo(72, -44, 26, -6); c.closePath();
      }, [22, -88, 140, -6], p, 'gold', { ex: -2.5, ey: 1.0, lw: 1.8 });
      ctx.restore();
    });

    // 2. 奥腕バスターキャノン（右兄弟カラー）
    drawCarbonArm(ctx, 52, -14 + hipDrop, false, 'laser', palR, t, { pose: beamActive ? 'beam' : 'idle' });

    // 3. 左右合体DX重装レッグ（右脚＝奥・左脚＝手前、足裏接地）
    drawCarbonLeg(ctx, 22, 34 + hipDrop * 0.75, 29, 92, false, (cfgRight && cfgRight.leg) || 'jet', palR, t, beamActive);
    drawCarbonLeg(ctx, -22, 35 + hipDrop * 0.75, -28, 95, true, (cfgLeft && cfgLeft.leg) || 'dino', palL, t, beamActive);

    // 4. 合体皇帝ウエスト＆左右スプリットスカート
    ctx.save();
    ctx.translate(0, hipDrop * 0.85);
    renderArmorPiece(ctx, (c) => {
      c.beginPath(); c.moveTo(-36, 22); c.lineTo(36, 22); c.lineTo(30, 42); c.lineTo(-30, 42); c.closePath();
    }, [-36, 22, 36, 42], palL, 'pearl', { ex: -4.0, ey: 1.4, lw: 2.1, ao: [0, 3] });
    renderArmorPiece(ctx, (c) => {
      c.beginPath(); c.moveTo(-14, 22); c.lineTo(14, 22); c.lineTo(10, 44); c.lineTo(0, 51); c.lineTo(-10, 44); c.closePath();
    }, [-14, 22, 14, 51], palL, 'gold', { ex: -3.2, ey: 1.2, lw: 2.0 });
    ctx.restore();

    // 5. 巨大ツートン合体チェスト（左＝おとうと色／右＝おにいちゃん色＋黄金皇帝ブレスト）
    ctx.save();
    ctx.translate(0, hipDrop);
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-25, -38); c.quadraticCurveTo(2, -43, 27, -37);
      c.lineTo(22, -25); c.lineTo(-21, -25); c.closePath();
    }, [-25, -43, 27, -25], palL, 'pearl', { ex: -3.6, ey: 1.2, lw: 2.0 });

    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-46, -28); c.quadraticCurveTo(-20, -37, 3, -36);
      c.quadraticCurveTo(28, -36, 46, -27);
      c.bezierCurveTo(48, -6, 42, 16, 31, 28);
      c.quadraticCurveTo(3, 33, -29, 28);
      c.bezierCurveTo(-42, 16, -49, -6, -46, -28);
      c.closePath();
    }, [-49, -37, 48, 33], palL, 'main', {
      ex: -5.8, ey: 2.2, lw: 2.5, ao: [0, 4],
      detail: (c) => {
        // 右半分をおにいちゃんロボのメタリックカラーで塗り分け
        const gR = c.createLinearGradient(3, -36, 48, 32);
        gR.addColorStop(0, palR.hi);
        gR.addColorStop(0.25, palR.bright);
        gR.addColorStop(0.6, palR.main);
        gR.addColorStop(1, palR.deep);
        c.fillStyle = gR;
        c.fillRect(3, -40, 52, 78);
        c.fillStyle = palL.pearl;
        c.fillRect(-24, 18, 50, 14);
      }
    });

    // 黄金グレートV字クレスト＆逆回転ツインスター・リアクター
    renderArmorPiece(ctx, (c) => {
      c.beginPath();
      c.moveTo(-42, -24); c.lineTo(-24, -26); c.lineTo(3, -6);
      c.lineTo(28, -26);  c.lineTo(43, -24);
      c.lineTo(35, -7);   c.lineTo(3, 14); c.lineTo(-34, -7);
      c.closePath();
    }, [-42, -26, 43, 14], palL, 'gold', { ex: -3.2, ey: 1.2, lw: 2.1, ao: [0, 3] });

    drawMechJoint(ctx, 3, 6, 17.5, palL);
    drawGlowLens(ctx, 3, 6, 12, 12, '#00f0ff', true, 0, 2.4);
    ctx.save();
    ctx.translate(3, 6);
    ctx.rotate(t * 2.5);
    drawStarShape(ctx, 0, 0, 8, 15, 7, '#ffffff');
    ctx.rotate(-t * 5.0);
    drawStarShape(ctx, 0, 0, 8, 10.5, 4.8, '#ffd600');
    ctx.restore();

    // 7色ハイパーレーザー（頭部背後へ発射）
    if (beamActive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 34 + Math.sin(t * 42) * 8;
      const g = ctx.createLinearGradient(3, -10, 14, -420);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.25, '#ffd600');
      g.addColorStop(0.55, '#00f0ff');
      g.addColorStop(0.85, '#ff4081');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(3 - pulse * 0.85, -10);
      ctx.lineTo(14 - pulse * 2.1, -420);
      ctx.lineTo(14 + pulse * 2.1, -420);
      ctx.lineTo(3 + pulse * 0.85, -10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 首落ち影＋合体皇帝カイザーヘッド
    ctx.fillStyle = 'rgba(3, 8, 22, 0.55)';
    ctx.beginPath(); ctx.ellipse(2, -33, 22, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(2, -65);
    ctx.scale(1.12, 1.12);
    drawCarbonHeadUnit(ctx, 'king', getCarbonPalette('black', false), t, { pose: beamActive ? 'beam' : 'idle' });
    // さらに左右へ伸びる皇帝グレートVウイングアンテナ
    [1, -1].forEach((dir) => {
      const reach = dir === -1 ? 42 : 36;
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(3 + dir * 10, -24);
        c.lineTo(3 + dir * reach, -54);
        c.lineTo(3 + dir * (reach - 7), -38);
        c.lineTo(3 + dir * 12, -17);
        c.closePath();
      }, [-44, -54, 44, -17], palL, 'gold', { ex: -2.6, ey: 1.0, lw: 1.8 });
    });
    ctx.restore();

    // 胸コア発光ショックウェーブ
    if (beamActive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const flare = ctx.createRadialGradient(3, 6, 2, 3, 6, 38);
      flare.addColorStop(0, 'rgba(255,255,255,0.95)');
      flare.addColorStop(0.5, 'rgba(0,240,255,0.5)');
      flare.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.fillStyle = flare;
      ctx.beginPath(); ctx.arc(3, 6, 38, 0, Math.PI * 2); ctx.fill();

      for (let w = 0; w < 3; w++) {
        const prog = ((t * 2.6 + w * 0.33) % 1);
        const ry = -126 - prog * 150;
        ctx.strokeStyle = w % 2 === 0 ? '#ffd600' : '#00f0ff';
        ctx.globalAlpha = (1 - prog) * 0.82;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(8, ry, 30 + prog * 38, 9 + prog * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // 6. 手前腕バスターキャノン（左＝おとうとカラー）
    drawCarbonArm(ctx, -50, -13 + hipDrop, true, 'laser', palL, t, { pose: beamActive ? 'beam' : 'idle' });

    ctx.restore();
  }

  /* =========================================================================
   * 宇宙怪獣描画エンジン（3D透過スプライト優先 + ベクターフォールバック）
   * ========================================================================= */
  function drawMonster(ctx, cx, cy, scale, bossIndex, t, hitFlash = 0) {
    ctx.save();
    ctx.translate(cx, cy + Math.sin(t * 2.6) * 5);
    ctx.scale(scale, scale);

    const kind = bossIndex % 5;
    const bossImg = RoboAssets.getImage('boss_' + kind);
    if (bossImg) {
      const breath = 1 + Math.sin(t * 3.1) * 0.03;
      const w = 152 * breath;
      const h = 152 * breath;
      // 背後オーラ
      const auraColors = [
        'rgba(186,104,200,0.45)',
        'rgba(255,145,0,0.45)',
        'rgba(0,229,255,0.45)',
        'rgba(100,181,246,0.48)',
        'rgba(234,128,252,0.48)'
      ];
      const aura = ctx.createRadialGradient(0, 0, 14, 0, 0, 78);
      aura.addColorStop(0, auraColors[kind] || auraColors[0]);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 78, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(bossImg, -w / 2, -h / 2, w, h);
    } else if ((kind % 3) === 0) {
      // メカギドラ（三つ首スペースドラゴン）
      ctx.fillStyle = '#7b1fa2';
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 3;
      // 翼
      [-1, 1].forEach((d) => {
        ctx.beginPath();
        ctx.moveTo(d * 20, 0);
        ctx.lineTo(d * 78, -36 + Math.sin(t * 5) * 8);
        ctx.lineTo(d * 64, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      // 胴体
      ctx.beginPath();
      ctx.arc(0, 12, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#4a148c';
      ctx.fill();
      ctx.stroke();
      // 3つの首
      [-32, 0, 32].forEach((nx, i) => {
        const ny = -32 - (i === 1 ? 10 : 0) + Math.sin(t * 4 + i) * 4;
        ctx.strokeStyle = '#ab47bc';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(nx * 0.4, -8);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(nx, ny, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd600';
        ctx.fill();
        ctx.fillStyle = '#d50000';
        ctx.beginPath();
        ctx.arc(nx - 5, ny - 2, 3.2, 0, Math.PI * 2);
        ctx.arc(nx + 5, ny - 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if ((kind % 3) === 1) {
      // マグマクリスタルゴーレム
      ctx.fillStyle = '#bf360c';
      ctx.strokeStyle = '#ffab00';
      ctx.lineWidth = 3;
      roundRectPath(ctx, -46, -34, 92, 74, 18);
      ctx.fill();
      ctx.stroke();
      // 肩クリスタル
      ctx.fillStyle = '#00e5ff';
      [-48, 48].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx - 12, -20);
        ctx.lineTo(sx, -54);
        ctx.lineTo(sx + 12, -20);
        ctx.closePath();
        ctx.fill();
      });
      // 1つ目バイザー
      roundRectPath(ctx, -28, -16, 56, 20, 10);
      ctx.fillStyle = '#212121';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(Math.sin(t * 3) * 14, -6, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffeb3b';
      ctx.fill();
    } else {
      // キングUFOオクトパス
      ctx.strokeStyle = '#00e676';
      ctx.lineWidth = 7;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 15, 16);
        ctx.quadraticCurveTo(i * 22, 38, i * 18 + Math.sin(t * 5 + i) * 8, 52);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, 8, 58, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#263238';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#00e5ff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -4, 32, Math.PI, 0);
      ctx.fillStyle = 'rgba(0, 229, 255, 0.45)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -14, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#00e676';
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-6, -16, 3.5, 0, Math.PI * 2);
      ctx.arc(6, -16, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // P2 #12: Safari非対応の ctx.filter を使わず、全ブラウザ共通のベクター発光オーバーレイで被弾フラッシュを表現
    if (hitFlash > 0) {
      const alpha = Math.min(0.78, hitFlash * 2.2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 214, 0, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 70 + (1 - alpha) * 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* =========================================================================
   * パーティクルシステム＆常駐パララックス星空
   * ========================================================================= */
  class ParticleSystem {
    constructor() {
      this.items = [];
      this.texts = [];
    }

    burst(x, y, color = '#ffd600', count = 18, speed = 220) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const sp = speed * (0.35 + Math.random() * 0.85);
        this.items.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 3 + Math.random() * 5,
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
          color,
          gravity: 180
        });
      }
    }

    confetti(w, h, count = 40) {
      const cols = ['#ffd600', '#00e5ff', '#ff4081', '#00e676', '#b388ff', '#ff9100'];
      for (let i = 0; i < count; i++) {
        this.items.push({
          x: Math.random() * w,
          y: -10 - Math.random() * 40,
          vx: (Math.random() - 0.5) * 120,
          vy: 90 + Math.random() * 140,
          r: 5 + Math.random() * 4,
          life: 1.6 + Math.random() * 0.8,
          maxLife: 2.4,
          color: cols[i % cols.length],
          gravity: 60
        });
      }
    }

    firework(cx, cy, count = 36) {
      const cols = ['#ffd600', '#00e5ff', '#ff4081', '#00e676', '#ffffff', '#ff9100'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
        const ring = i % 2 === 0 ? 1 : 0.62;
        const spd = (190 + Math.random() * 110) * ring;
        this.items.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          r: (3.2 + Math.random() * 3.4) * (i % 3 === 0 ? 1.25 : 1),
          life: 0.78 + Math.random() * 0.42,
          maxLife: 1.2,
          color: cols[i % cols.length],
          gravity: 135,
          star: i % 4 === 0
        });
      }
    }

    popText(x, y, text, color = '#ffd600') {
      this.texts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) this.items.splice(i, 1);
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const ft = this.texts[i];
        ft.y -= 42 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.texts.splice(i, 1);
      }
    }

    draw(ctx) {
      for (const p of this.items) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        if (p.star) {
          drawStarShape(ctx, p.x, p.y, 4, p.r * 1.5, p.r * 0.65, p.color);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      for (const ft of this.texts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife * 1.4));
        ctx.font = '900 22px "Hiragino Maru Gothic ProN", "Rounded Mplus 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#091128';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }
  }

  function startStarfield(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const stars = [];
    let w = 0, h = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (stars.length === 0) {
        for (let i = 0; i < 65; i++) {
          stars.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.8 + Math.random() * 2.2,
            sp: 8 + Math.random() * 22,
            phase: Math.random() * Math.PI * 2
          });
        }
      }
    }
    window.addEventListener('resize', resize);
    resize();

    let last = performance.now();
    let frameSkip = 0;
    function loop(now) {
      if (document.hidden) {
        last = now;
        requestAnimationFrame(loop);
        return;
      }
      // P2 #17: ゲームプレイ画面中は背景星空を30fpsに抑えてバッテリーと発熱を節約
      const inTitle = !window.AppMain || window.AppMain.currentScreen === 'screen-title';
      frameSkip = (frameSkip + 1) % 2;
      if (!inTitle && frameSkip === 1) {
        requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;

      const bgImg = RoboAssets.getImage('bg_space_lab');
      if (bgImg) {
        const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
        const viewRatio = w / h;
        let dw = w, dh = h, dx = 0, dy = 0;
        if (viewRatio > imgRatio) {
          dw = w;
          dh = w / imgRatio;
          dy = (h - dh) * 0.5;
        } else {
          dh = h;
          dw = h * imgRatio;
          dx = (w - dw) * 0.5;
        }
        ctx.drawImage(bgImg, dx, dy, dw, dh);
        const veil = ctx.createLinearGradient(0, 0, 0, h);
        veil.addColorStop(0, 'rgba(7, 14, 34, 0.36)');
        veil.addColorStop(0.55, 'rgba(12, 24, 56, 0.44)');
        veil.addColorStop(1, 'rgba(14, 24, 52, 0.58)');
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, w, h);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#070e22');
        bgGrad.addColorStop(0.55, '#102048');
        bgGrad.addColorStop(1, '#192a56');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // 遠い土星風プラネット
      ctx.save();
      ctx.translate(w * 0.82, h * 0.16);
      ctx.fillStyle = 'rgba(255, 145, 0, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 66, 14, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const t = now * 0.001;
      for (const s of stars) {
        s.y += s.sp * dt;
        if (s.y > h + 5) {
          s.y = -5;
          s.x = Math.random() * w;
        }
        const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.5 + s.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* =========================================================================
   * ガチャ獲得時：手に入ったパーツ1点だけを Carbon 2.5D 超合金クローズアップ描画
   * ========================================================================= */
  function drawPartPreview(ctx, cx, cy, scale, cat, partId, t = 0) {
    const colorMap = {
      tyranno: 'red', dino: 'green', rescue: 'red', fire: 'red',
      king: 'gold', tricera: 'gold', drill: 'gold', crane: 'gold',
      cosmic: 'purple', star: 'purple', shield: 'cyan', shinkansen: 'green', train: 'green',
      samurai: 'red', dragon: 'emerald', cyber: 'cyan', thunder: 'gold', sub: 'cyan',
      sword: 'cyan', hammer: 'orange', missile: 'red', hover: 'purple', blade: 'silver', spider: 'black'
    };
    const palId = cat === 'color' ? partId : (colorMap[partId] || 'cyan');
    const pal = getCarbonPalette(palId, false);
    const palDim = getCarbonPalette(palId, true);
    const floatY = Math.sin(t * 3.8) * 5;

    ctx.save();
    ctx.translate(cx, cy + floatY);
    ctx.scale(scale, scale);

    // 背後回転ホログラムリング＋スポットライト発光
    const bgGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, 76);
    bgGlow.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
    bgGlow.addColorStop(0.5, 'rgba(0, 229, 255, 0.16)');
    bgGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = bgGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(t * 1.4);
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (cat === 'color') {
      // 2.5D超合金クレストシールド＋プリズムコア拡大表示
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-40, -28); c.quadraticCurveTo(0, -52, 40, -28);
        c.bezierCurveTo(44, 4, 34, 30, 0, 50);
        c.bezierCurveTo(-34, 30, -44, 4, -40, -28);
        c.closePath();
      }, [-44, -52, 44, 50], pal, 'main', {
        ex: -5.5, ey: 2.2, lw: 2.5,
        detail: (c) => {
          c.fillStyle = pal.pearl;
          c.beginPath(); c.moveTo(-26, 20); c.lineTo(26, 20); c.lineTo(0, 44); c.closePath(); c.fill();
        }
      });
      renderArmorPiece(ctx, (c) => {
        c.beginPath();
        c.moveTo(-28, -22); c.lineTo(0, -10); c.lineTo(28, -22);
        c.lineTo(22, -10); c.lineTo(0, 0); c.lineTo(-22, -10); c.closePath();
      }, [-28, -22, 28, 0], pal, 'gold', { ex: -2.4, ey: 1.0, lw: 1.8 });
      drawMechJoint(ctx, 0, 8, 18, pal);
      drawGlowLens(ctx, 0, 8, 12, 12, pal.core, true, 0, 2.2);
      drawStarShape(ctx, 0, 8, 5, 11.5, 5.2, '#ffd600');
      drawStarShape(ctx, 0, 8, 5, 6.0, 2.7, '#ffffff');
    } else if (cat === 'head') {
      ctx.save();
      ctx.scale(1.42, 1.42);
      ctx.translate(-1, 10);
      drawCarbonHeadUnit(ctx, partId, pal, t, { pose: 'idle' });
      ctx.restore();
    } else if (cat === 'body') {
      ctx.save();
      ctx.scale(1.22, 1.22);
      ctx.translate(0, 8);
      drawCarbonBackpackSide(ctx, partId, false, palDim, t, false);
      drawCarbonBackpackSide(ctx, partId, true,  pal,    t, false);
      drawCarbonChestUnit(ctx, partId, 2.5, pal, t);
      ctx.restore();
    } else if (cat === 'arm') {
      ctx.save();
      ctx.scale(1.32, 1.32);
      ctx.translate(2, -18);
      drawCarbonArm(ctx, 0, 0, true, partId, pal, t, { pose: 'idle' });
      ctx.restore();
    } else if (cat === 'leg') {
      ctx.save();
      ctx.scale(1.18, 1.18);
      ctx.translate(0, -34);
      drawCarbonLeg(ctx, 18, 2, 23, 56, false, partId, pal, t, false);
      drawCarbonLeg(ctx, -18, 4, -22, 58, true, partId, pal, t, false);
      ctx.restore();
    }

    for (let i = 0; i < 4; i++) {
      const a = t * 1.8 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 72;
      const sy = Math.sin(a) * 52;
      drawStarShape(ctx, sx, sy, 4, 6 + Math.sin(t * 6 + i) * 2, 2.5, i % 2 === 0 ? '#ffd600' : '#00f0ff');
    }

    ctx.restore();
  }

  window.RoboAssets = RoboAssets;
  window.RoboParts = RoboParts;
  window.RoboRenderer = {
    getPalette,
    getRobotDisplayName,
    roundRectPath,
    drawStarShape,
    drawGearShape,
    drawRobot,
    drawPartPreview,
    drawCombinedMegaRobot,
    drawMonster,
    ParticleSystem,
    startStarfield
  };
})();
