/* 星際萌獸大彈射：50 關奇幻拆城 - Engine v4.0 (Taste UI + Game Feel Juice + Hero Assets) */
(function () {
  "use strict";

  // Viewport & Large World Coordinates
  const VIEW_W = 1280;
  const VIEW_H = 720;
  const WORLD_W = 2200;
  const WORLD_H = 860;
  const GROUND_Y = 760;
  const ANCHOR_X = 260;
  const ANCHOR_Y = 620;

  const MAX_PULL = 155;
  const MIN_PULL = 18;
  const GRAB_RADIUS = 115;
  const LAUNCH_POWER = 0.164;
  const FIXED_DT = 1000 / 60;
  const GRACE_MS = 850;
  const AUTO_NEXT_TIMEOUT_MS = 5400;
  const UNUSED_AMMO_BONUS = 1000;
  const HIT_STOP_DURATION_MS = 65;
  const STORAGE_KEY = "star_slingshot_v3_progress";

  const HERO_ORDER = ["dash", "split", "bomb", "slam", "boomerang", "blackhole", "freeze", "laser"];

  const AMMO_META = {
    dash: {
      label: "火焰流星狐",
      skillName: "火焰音速衝刺",
      short: "火狐",
      accent: "#ff7033",
      desc: "飛行中點擊 / Space：2.5 倍音速火焰貫穿衝刺！",
      radius: 21,
      density: 0.0044,
      restitution: 0.22,
      friction: 0.5,
      frictionAir: 0.0026
    },
    split: {
      label: "雷電三色星靈",
      skillName: "三星閃電分裂",
      short: "星靈",
      accent: "#ffd84d",
      desc: "飛行中點擊 / Space：一分為三高速閃電星！",
      radius: 20,
      density: 0.0029,
      restitution: 0.26,
      friction: 0.45,
      frictionAir: 0.0025
    },
    bomb: {
      label: "河豚星雲炸彈",
      skillName: "星雲膨脹大爆破",
      short: "河豚",
      accent: "#b66bff",
      desc: "飛行中或撞擊後點擊 / Space：膨脹 2 倍轟出星雲衝擊波！",
      radius: 22,
      density: 0.0036,
      restitution: 0.2,
      friction: 0.58,
      frictionAir: 0.0027
    },
    slam: {
      label: "黃金鐵鎚龜",
      skillName: "金殼鑽地重砸",
      short: "鐵龜",
      accent: "#f2be42",
      desc: "飛行中點擊 / Space：蓄力定格後垂直極速砸地裂波！",
      radius: 22,
      density: 0.0054,
      restitution: 0.14,
      friction: 0.65,
      frictionAir: 0.0026
    },
    boomerang: {
      label: "翡翠風刃飛龍",
      skillName: "風刃迴旋回切",
      short: "飛龍",
      accent: "#3ef2a8",
      desc: "飛行中點擊 / Space：急煞高速倒飛偷襲堡壘背後！",
      radius: 21,
      density: 0.0035,
      restitution: 0.28,
      friction: 0.42,
      frictionAir: 0.0024
    },
    blackhole: {
      label: "黑洞重力水母",
      skillName: "黑洞重力漩渦",
      short: "水母",
      accent: "#9b5eff",
      desc: "飛行中點擊 / Space：展開 1.4 秒黑洞狂吸積木再甩飛！",
      radius: 21,
      density: 0.0032,
      restitution: 0.24,
      friction: 0.46,
      frictionAir: 0.0025
    },
    freeze: {
      label: "寒冰結晶企鵝",
      skillName: "極寒脆化冰爆",
      short: "企鵝",
      accent: "#6ef0ff",
      desc: "飛行中點擊 / Space：寒冰爆波把堅硬石牆瞬間脆化成冰塊！",
      radius: 21,
      density: 0.0035,
      restitution: 0.22,
      friction: 0.45,
      frictionAir: 0.0026
    },
    laser: {
      label: "彩虹稜鏡貓頭鷹",
      skillName: "彩虹貫穿雷射",
      short: "貓頭鷹",
      accent: "#ff66cc",
      desc: "飛行中點擊 / Space：向下發射穿透雷射直接引爆屋內能量桶！",
      radius: 21,
      density: 0.0032,
      restitution: 0.24,
      friction: 0.48,
      frictionAir: 0.0025
    }
  };
  AMMO_META.robo = AMMO_META.dash;

  // Preload 8 generated hero portrait PNGs with safe fallback
  const heroImages = {};
  HERO_ORDER.forEach((key) => {
    const img = new Image();
    img.src = `assets/heroes/${key}.png`;
    heroImages[key] = { img, loaded: false };
    img.onload = () => {
      heroImages[key].loaded = img.naturalWidth > 0;
    };
    img.onerror = () => {
      heroImages[key].loaded = false;
    };
  });

  const MATERIAL_STATS = {
    wood: { hp: 40, density: 0.0018, restitution: 0.1, friction: 0.65, score: 120 },
    glass: { hp: 16, density: 0.0012, restitution: 0.12, friction: 0.5, score: 150 },
    ice: { hp: 9, density: 0.0013, restitution: 0.15, friction: 0.22, score: 180 },
    stone: { hp: 92, density: 0.0032, restitution: 0.06, friction: 0.78, score: 220 }
  };

  const DEFAULT_WORLDS = [
    { id: "twilight", name: "🌅 暮光森林谷", range: [1, 10], desc: "暖陽暮光下的奇幻木石村落，熟悉 8 位萌獸與連鎖能量桶！" },
    { id: "cyber", name: "🌃 霓虹賽博城", range: [11, 20], desc: "霓虹電光與傳送門交錯的未來都市，活用彈跳與迴旋奇襲！" },
    { id: "frost", name: "❄️ 極光冰晶原", range: [21, 30], desc: "極光雪原中的重裝堡壘，派寒冰企鵝與黑洞水母瓦解防線！" },
    { id: "volcano", name: "🌋 火山熔岩堡", range: [31, 40], desc: "炙熱熔岩與上升氣流翻騰，借風勢飛越火牆引爆核心！" },
    { id: "cosmos", name: "🌌 星際浮空要塞", range: [41, 50], desc: "星雲深處的終極魔城，8 位英雄全員出擊決戰方塊大帝！" }
  ];

  // DOM Elements
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const btnOpenMap = document.getElementById("btn-open-map");
  const hudTotalStars = document.getElementById("hud-total-stars");
  const btnPrevLvl = document.getElementById("btn-prev-lvl");
  const btnNextLvl = document.getElementById("btn-next-lvl");
  const hudLevelName = document.getElementById("hud-level-name");
  const hudLevelHint = document.getElementById("hud-level-hint");
  const hudScore = document.getElementById("hud-score");
  const hudEnemies = document.getElementById("hud-enemies");
  const btnCamHome = document.getElementById("btn-cam-home");
  const btnCamToggle = document.getElementById("btn-cam-toggle");
  const btnNextShot = document.getElementById("btn-next-shot");
  const btnRestart = document.getElementById("btn-restart");
  const btnMute = document.getElementById("btn-mute");

  const bossHpHud = document.getElementById("boss-hp-hud");
  const bossHpNumbers = document.getElementById("boss-hp-numbers");
  const bossHpGhost = document.getElementById("boss-hp-ghost");
  const bossHpFill = document.getElementById("boss-hp-fill");

  const airSkillCta = document.getElementById("air-skill-cta");
  const comboBadge = document.getElementById("combo-badge");
  const comboNum = document.getElementById("combo-num");
  const ammoTray = document.getElementById("ammo-tray");
  const skillBanner = document.getElementById("skill-banner");
  const skillBadge = document.getElementById("skill-badge");
  const skillDesc = document.getElementById("skill-desc");
  const btnUltQuake = document.getElementById("btn-ult-quake");
  const btnUltMeteor = document.getElementById("btn-ult-meteor");

  // Title screen DOM
  const titleScreen = document.getElementById("title-screen");
  const titleHeroRoster = document.getElementById("title-hero-roster");
  const titleHeroCaption = document.getElementById("title-hero-caption");
  const titleStarSummary = document.getElementById("title-star-summary");
  const titleNextLevelLabel = document.getElementById("title-next-level-label");
  const btnStartPlay = document.getElementById("btn-start-play");
  const btnStartMap = document.getElementById("btn-start-map");

  // Map & Result Modals
  const mapModal = document.getElementById("map-modal");
  const btnCloseMap = document.getElementById("btn-close-map");
  const mapProgressSummary = document.getElementById("map-progress-summary");
  const worldTabsEl = document.getElementById("world-tabs");
  const worldDescEl = document.getElementById("world-desc");
  const levelGridEl = document.getElementById("level-grid");

  const resultModal = document.getElementById("result-modal");
  const modalStatusTag = document.getElementById("modal-status-tag");
  const modalTitle = document.getElementById("modal-title");
  const modalComment = document.getElementById("modal-comment");
  const modalStars = Array.from(document.querySelectorAll("#modal-stars .star"));
  const bdBase = document.getElementById("bd-base");
  const bdBonus = document.getElementById("bd-bonus");
  const bdTotal = document.getElementById("bd-total");
  const btnModalRetry = document.getElementById("btn-modal-retry");
  const btnModalMap = document.getElementById("btn-modal-map");
  const btnModalNext = document.getElementById("btn-modal-next");
  const rotateOverlay = document.getElementById("rotate-overlay");
  const btnDismissRotate = document.getElementById("btn-dismiss-rotate");

  function sfx(method, ...args) {
    if (window.SFX && typeof window.SFX[method] === "function") {
      try {
        return window.SFX[method](...args);
      } catch (_) {
        return undefined;
      }
    }
    return undefined;
  }

  function playUiClick() {
    sfx("unlock");
    sfx("uiClick");
  }

  // Persistent Progress
  let progress = loadProgress();
  let selectedWorldTab = 0;
  let titleDismissed = false;

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return {};
  }

  function saveLevelProgress(levelId, stars, bestScore) {
    const key = String(levelId);
    const prev = progress[key] || { stars: 0, score: 0 };
    progress[key] = {
      stars: Math.max(prev.stars || 0, stars),
      score: Math.max(prev.score || 0, bestScore)
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function getTotalStars() {
    let sum = 0;
    Object.keys(progress).forEach((k) => {
      sum += Number(progress[k] && progress[k].stars) || 0;
    });
    return sum;
  }

  function getContinueLevelIndex() {
    const levels = getLevels();
    for (let i = 0; i < levels.length; i++) {
      const lvId = String(levels[i].id || i + 1);
      if (!progress[lvId] || !progress[lvId].stars) return i;
    }
    return 0;
  }

  function getWorlds() {
    if (Array.isArray(window.WORLD_META) && window.WORLD_META.length > 0) return window.WORLD_META;
    return DEFAULT_WORLDS;
  }

  function getLevels() {
    if (Array.isArray(window.GAME_LEVELS) && window.GAME_LEVELS.length > 0) return window.GAME_LEVELS;
    return [];
  }

  // ==================== CRITICALLY-DAMPED SPRING CAMERA ====================
  const OVERVIEW_ZOOM = VIEW_W / WORLD_W;
  const PLAY_ZOOM = 0.86;
  const cam = {
    x: 760,
    y: 445,
    zoom: PLAY_ZOOM,
    vx: 0,
    vy: 0,
    vZoom: 0,
    targetX: 760,
    targetY: 445,
    targetZoom: PLAY_ZOOM,
    mode: "auto", // auto | overview | manual
    introMs: 0
  };

  function clampCamera(cx, cy, zoom) {
    const halfW = VIEW_W / (2 * zoom);
    const halfH = VIEW_H / (2 * zoom);
    const x = halfW * 2 >= WORLD_W ? WORLD_W / 2 : Math.max(halfW, Math.min(WORLD_W - halfW, cx));
    const y = halfH * 2 >= WORLD_H ? WORLD_H / 2 : Math.max(halfH, Math.min(WORLD_H - halfH, cy));
    return { x, y };
  }

  function setCameraOverview(enable) {
    if (enable) {
      cam.mode = "overview";
      cam.introMs = 0;
      cam.targetZoom = OVERVIEW_ZOOM;
      cam.targetX = WORLD_W / 2;
      cam.targetY = WORLD_H / 2;
    } else {
      cam.mode = "auto";
      cam.introMs = 0;
      cam.targetZoom = PLAY_ZOOM;
      cam.targetX = 760;
      cam.targetY = 445;
    }
    updateCameraButton();
  }

  function focusLauncherCamera(forceExitOverview) {
    isPanDragging = false;
    cam.introMs = 0;
    if (forceExitOverview || cam.mode !== "overview") {
      cam.mode = "auto";
      cam.targetZoom = PLAY_ZOOM;
      cam.targetX = 760;
      cam.targetY = 445;
      updateCameraButton();
    }
  }

  function updateCameraButton() {
    const isOverview = cam.mode === "overview";
    btnCamToggle.textContent = isOverview ? "🎥 跟拍" : "🔍 全景";
    btnCamToggle.classList.toggle("active", isOverview);
  }

  // ==================== GAME STATE & JUICE VARIABLES ====================
  let engine = null;
  let world = null;
  let currentLevelIndex = 0;
  let currentLevel = null;

  let state = "ready"; // ready | aiming | flying | settling | won | lost
  let score = 0;
  let ammoQueue = [];
  let currentAmmoType = null;
  let activeProjectiles = [];
  let blocks = [];
  let enemies = [];
  let tntProps = [];
  let springProps = [];
  let boulderProps = [];
  let portalProps = [];
  let windProps = [];
  let meteors = [];
  let blackholes = [];
  let laserBeams = [];
  let delayedExplosions = [];
  let afterimages = [];
  let particles = [];
  let popups = [];
  let shockwaves = [];
  let trailPoints = [];

  let ultQuakeUsed = false;
  let ultMeteorUsed = false;
  let quakeRemainingMs = 0;
  let quakePulseAccMs = 0;
  let pendingMeteorDrops = [];

  let graceTimerMs = 0;
  let hitStopMs = 0;
  let slowMoMs = 0;
  let flightElapsedMs = 0;
  let settleElapsedMs = 0;
  let winDelayMs = 0;
  let endCheckTimerMs = 0;
  let clockSec = 0;

  // Game Feel: Directional Trauma Shake + Screen Flash + Combo
  let shakeTrauma = 0;
  let shakeKickX = 0;
  let shakeKickY = 0;
  let flashAlpha = 0;
  let flashColor = "#ffffff";
  let comboCount = 0;
  let comboTimerMs = 0;
  let bossFlashTimeout = null;
  let scoreRollRaf = null;
  let starRevealTimers = [];

  // Pointer & Multi-Touch Pinch-to-Zoom state
  let isAimDragging = false;
  let isPanDragging = false;
  let activePointerId = null;
  const activeTouches = new Map();
  let lastPinchDist = 0;
  let panLastClient = { x: 0, y: 0 };
  let panMovedDist = 0;
  let pullPos = { x: ANCHOR_X, y: ANCHOR_Y };
  let lastStretchTick = 0;
  let wingOpen = 0;

  // Ambient particles
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    clouds.push({ x: i * 300 + 80, y: 90 + ((i * 53) % 130), scale: 0.85 + (i % 3) * 0.25, speed: 6 + (i % 4) * 2 });
  }
  const ambientDots = [];
  for (let i = 0; i < 56; i++) {
    ambientDots.push({ x: (i * 137) % WORLD_W, y: 40 + ((i * 79) % (GROUND_Y - 50)), r: 1.5 + (i % 3), speed: 18 + (i % 5) * 9, phase: i * 0.65 });
  }

  function setupCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(VIEW_W * dpr);
    canvas.height = Math.round(VIEW_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function normalizeAmmoType(t) {
    if (t === "robo") return "dash";
    return AMMO_META[t] ? t : "dash";
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * VIEW_W;
    const vy = ((clientY - rect.top) / rect.height) * VIEW_H;
    return {
      x: (vx - VIEW_W / 2) / cam.zoom + cam.x,
      y: (vy - VIEW_H / 2) / cam.zoom + cam.y
    };
  }

  function clampPull(x, y) {
    const dx = x - ANCHOR_X;
    const dy = y - ANCHOR_Y;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_PULL) {
      const k = MAX_PULL / dist;
      return { x: ANCHOR_X + dx * k, y: ANCHOR_Y + dy * k, dist: MAX_PULL };
    }
    return { x, y, dist };
  }

  // ==================== TITLE SCREEN ====================
  function initTitleScreen() {
    titleHeroRoster.innerHTML = "";
    HERO_ORDER.forEach((key) => {
      const meta = AMMO_META[key];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "roster-card";
      card.innerHTML = `<img src="assets/heroes/${key}.png" alt="${meta.label}" onerror="this.style.visibility='hidden'" /><span>${meta.short}</span>`;
      card.addEventListener("mouseenter", () => {
        titleHeroCaption.textContent = `${meta.label}｜${meta.desc}`;
      });
      card.addEventListener("click", () => {
        playUiClick();
        titleHeroCaption.textContent = `${meta.label}｜${meta.desc}`;
      });
      titleHeroRoster.appendChild(card);
    });
    refreshTitleProgress();
  }

  function refreshTitleProgress() {
    const levels = getLevels();
    const total = levels.length || 50;
    const nextIdx = getContinueLevelIndex();
    const nextLv = levels[nextIdx];
    titleStarSummary.textContent = `已收集星數：★ ${getTotalStars()} / ${total * 3}`;
    titleNextLevelLabel.textContent = nextLv ? `準備出擊：${nextLv.name}` : `準備出擊：第 1 關`;
  }

  function dismissTitleScreen() {
    if (titleDismissed) return;
    titleDismissed = true;
    titleScreen.classList.add("fade-out");
  }

  // ==================== LEVEL LOADING ====================
  function loadLevel(index) {
    const levels = getLevels();
    if (!levels.length) return;
    currentLevelIndex = ((index % levels.length) + levels.length) % levels.length;
    currentLevel = levels[currentLevelIndex];

    clearResultAnimations();

    if (engine) {
      Matter.Events.off(engine);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    }

    engine = Matter.Engine.create({ positionIterations: 10, velocityIterations: 8 });
    engine.gravity.x = 0;
    engine.gravity.y = 1;
    engine.gravity.scale = 0.001;
    world = engine.world;

    const ground = Matter.Bodies.rectangle(WORLD_W / 2, GROUND_Y + 70, WORLD_W + 2400, 140, {
      isStatic: true,
      friction: 0.85,
      restitution: 0.08,
      label: "ground"
    });
    Matter.Composite.add(world, ground);

    score = 0;
    const rawAmmo = Array.isArray(currentLevel.ammo) ? currentLevel.ammo : ["dash", "split", "bomb"];
    ammoQueue = rawAmmo.map(normalizeAmmoType);
    currentAmmoType = ammoQueue.shift() || null;

    activeProjectiles = [];
    blocks = [];
    enemies = [];
    tntProps = [];
    springProps = [];
    boulderProps = [];
    portalProps = [];
    windProps = [];
    meteors = [];
    blackholes = [];
    laserBeams = [];
    delayedExplosions = [];
    afterimages = [];
    particles = [];
    popups = [];
    shockwaves = [];
    trailPoints = [];

    ultQuakeUsed = false;
    ultMeteorUsed = false;
    quakeRemainingMs = 0;
    quakePulseAccMs = 0;
    pendingMeteorDrops = [];

    state = currentAmmoType ? "ready" : "lost";
    graceTimerMs = GRACE_MS;
    hitStopMs = 0;
    slowMoMs = 0;
    flightElapsedMs = 0;
    settleElapsedMs = 0;
    winDelayMs = 0;
    endCheckTimerMs = 0;
    comboCount = 0;
    comboTimerMs = 0;
    comboBadge.classList.add("hidden");

    isAimDragging = false;
    isPanDragging = false;
    activePointerId = null;
    pullPos = { x: ANCHOR_X, y: ANCHOR_Y };
    shakeTrauma = 0;
    shakeKickX = 0;
    shakeKickY = 0;
    flashAlpha = 0;

    // Smooth intro pan from fortress back to launcher
    cam.mode = "auto";
    cam.zoom = 0.82;
    cam.x = 1480;
    cam.y = 455;
    cam.vx = 0;
    cam.vy = 0;
    cam.vZoom = 0;
    cam.targetZoom = PLAY_ZOOM;
    cam.targetX = 1480;
    cam.targetY = 455;
    cam.introMs = 1150;
    updateCameraButton();

    (currentLevel.blocks || []).forEach((b, idx) => {
      const mat = MATERIAL_STATS[b.material] ? b.material : "wood";
      const stats = MATERIAL_STATS[mat];
      const body = Matter.Bodies.rectangle(b.x, b.y, b.w, b.h, {
        angle: b.angle || 0,
        density: stats.density,
        friction: stats.friction,
        restitution: stats.restitution,
        frictionStatic: 0.85,
        label: "block"
      });
      const ent = { id: "blk_" + idx, body, w: b.w, h: b.h, material: mat, hp: stats.hp, maxHp: stats.hp, score: stats.score, dead: false };
      body.gameEntity = ent;
      blocks.push(ent);
      Matter.Composite.add(world, body);
    });

    (currentLevel.enemies || []).forEach((e, idx) => {
      const size = e.size || 38;
      const type = ["slime", "golem", "wizard", "king"].includes(e.type) ? e.type : "slime";
      const defaultHp = type === "king" ? 42 : type === "golem" ? 26 : type === "wizard" ? 20 : 16;
      const hp = typeof e.hp === "number" ? e.hp : defaultHp;
      const body = Matter.Bodies.rectangle(e.x, e.y, size, size, {
        chamfer: { radius: 8 },
        density: type === "golem" ? 0.0022 : 0.0016,
        friction: 0.55,
        restitution: 0.22,
        label: "enemy"
      });
      const ent = {
        id: "enm_" + idx,
        body,
        size,
        type,
        hp,
        maxHp: hp,
        ghostHp: hp,
        score: type === "king" ? 1200 : type === "golem" ? 650 : type === "wizard" ? 600 : 500,
        dead: false,
        hurtFlash: 0
      };
      body.gameEntity = ent;
      enemies.push(ent);
      Matter.Composite.add(world, body);
    });

    (currentLevel.props || []).forEach((p, idx) => {
      if (p.type === "tnt") {
        const size = p.size || 40;
        const body = Matter.Bodies.rectangle(p.x, p.y, size, size, {
          chamfer: { radius: 5 }, density: 0.0018, friction: 0.65, restitution: 0.12, label: "tnt"
        });
        const ent = { id: "tnt_" + idx, body, size, hp: 9, maxHp: 9, score: 300, dead: false };
        body.gameEntity = ent;
        tntProps.push(ent);
        Matter.Composite.add(world, body);
      } else if (p.type === "spring") {
        const w = p.w || 76;
        const h = p.h || 18;
        const angle = p.angle || 0;
        const body = Matter.Bodies.rectangle(p.x, p.y, w, h, {
          isStatic: true, angle, friction: 0.2, restitution: 0.5, label: "spring"
        });
        const ent = { id: "spr_" + idx, body, w, h, angle, power: p.power || 20, animTimer: 0 };
        body.gameEntity = ent;
        springProps.push(ent);
        Matter.Composite.add(world, body);
      } else if (p.type === "boulder") {
        const radius = p.radius || 24;
        const body = Matter.Bodies.circle(p.x, p.y, radius, {
          density: 0.0054, friction: 0.45, restitution: 0.22, frictionAir: 0.0018, label: "boulder"
        });
        const ent = { id: "bld_" + idx, body, radius, hp: 280, maxHp: 280, isHeavyBoulder: true, dead: false };
        body.gameEntity = ent;
        boulderProps.push(ent);
        Matter.Composite.add(world, body);
      } else if (p.type === "portal") {
        portalProps.push({
          id: "prt_" + idx, pairId: p.pairId || idx + 1, x: p.x, y: p.y,
          targetX: p.targetX, targetY: p.targetY, radius: p.radius || 34, pulse: 0
        });
      } else if (p.type === "wind") {
        windProps.push({
          id: "wnd_" + idx, x: p.x, y: p.y, w: p.w || 120, h: p.h || 280,
          forceY: typeof p.forceY === "number" ? p.forceY : -0.0022
        });
      }
    });

    Matter.Events.on(engine, "collisionStart", handleCollisions);

    hideResultModal();
    hideMapModal();
    updateBossHpHud(false);
    updateHUD();
  }

  // ==================== JUICE: TRAUMA SHAKE, FLASH, COMBO, BOSS BAR ====================
  function addTrauma(amount, dirX, dirY) {
    shakeTrauma = Math.min(1.0, shakeTrauma + amount);
    if (dirX !== undefined && dirY !== undefined) {
      shakeKickX = Math.max(-14, Math.min(14, shakeKickX + dirX * 10));
      shakeKickY = Math.max(-14, Math.min(14, shakeKickY + dirY * 10));
    }
  }

  function triggerScreenFlash(alpha, color) {
    flashAlpha = Math.max(flashAlpha, alpha || 0.24);
    flashColor = color || "#fff6e5";
  }

  function triggerHitStop(ms) {
    hitStopMs = Math.max(hitStopMs, ms || HIT_STOP_DURATION_MS);
  }

  function registerComboHit() {
    comboCount += 1;
    comboTimerMs = 1650;
    sfx("scorePing", comboCount);
    if (comboCount >= 2) {
      comboNum.textContent = `${comboCount}x`;
      comboBadge.classList.remove("hidden");
      comboBadge.style.animation = "none";
      void comboBadge.offsetWidth;
      comboBadge.style.animation = "";
    }
  }

  function updateBossHpHud(didTakeHit) {
    const boss = enemies.find((e) => e.type === "king");
    if (!boss) {
      bossHpHud.classList.add("hidden");
      return;
    }
    bossHpHud.classList.remove("hidden");
    const hp = boss.dead ? 0 : Math.max(0, Math.ceil(boss.hp));
    const pct = Math.max(0, Math.min(100, (hp / boss.maxHp) * 100));
    bossHpNumbers.textContent = `${hp} / ${boss.maxHp}`;
    bossHpFill.style.width = `${pct}%`;
    bossHpGhost.style.width = `${pct}%`;

    if (didTakeHit) {
      bossHpHud.classList.add("hit-flash");
      if (bossFlashTimeout) clearTimeout(bossFlashTimeout);
      bossFlashTimeout = setTimeout(() => bossHpHud.classList.remove("hit-flash"), 140);
    }
  }

  function addScore(points, x, y, customLabel, color, countAsCombo) {
    if (points > 0) {
      const mult = countAsCombo && comboCount >= 2 ? 1 + Math.min(comboCount - 1, 5) * 0.15 : 1;
      const gained = Math.round(points * mult);
      score += gained;
      if (countAsCombo) registerComboHit();
      if (x !== undefined && y !== undefined) {
        popups.push({
          text: customLabel || `+${gained}`,
          x, y, vy: -64, life: 1.0, maxLife: 1.0,
          color: color || "#f5c96b",
          scale: customLabel ? 1.28 : 1.04
        });
      }
    } else if (customLabel && x !== undefined && y !== undefined) {
      popups.push({
        text: customLabel,
        x, y, vy: -62, life: 0.96, maxLife: 0.96,
        color: color || "#f5c96b",
        scale: 1.24
      });
    }
    hudScore.textContent = String(score);
  }

  function spawnParticles(x, y, count, palette, speedRange, sizeRange, shape) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
      const life = 0.4 + Math.random() * 0.46;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 48,
        size: sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]),
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        life, maxLife: life,
        shape: shape || "rect"
      });
    }
  }

  // ==================== COLLISIONS & DAMAGE ====================
  function handleCollisions(event) {
    if (graceTimerMs > 0 || state === "won" || state === "lost") return;

    for (let i = 0; i < event.pairs.length; i++) {
      const pair = event.pairs[i];
      const a = pair.bodyA;
      const b = pair.bodyB;
      const entA = a.gameEntity;
      const entB = b.gameEntity;

      if (a.label === "meteor" && entA && !entA.dead) { detonateMeteor(entA); continue; }
      if (b.label === "meteor" && entB && !entB.dead) { detonateMeteor(entB); continue; }
      if (a.label === "spring" && !b.isStatic && entA) { triggerSpringBounce(entA, b); continue; }
      if (b.label === "spring" && !a.isStatic && entB) { triggerSpringBounce(entB, a); continue; }

      const relVx = a.velocity.x - b.velocity.x;
      const relVy = a.velocity.y - b.velocity.y;
      const relSpeed = Math.hypot(relVx, relVy);

      if (entA && entA.isProjectile && entA.slamActive && !entA.slamLanded) triggerSlamShockwave(entA);
      if (entB && entB.isProjectile && entB.slamActive && !entB.slamLanded) triggerSlamShockwave(entB);

      if (relSpeed < 1.65) continue;

      if (entA && entA.isProjectile) { entA.hasImpacted = true; if (entA.impactTime === null) entA.impactTime = flightElapsedMs; }
      if (entB && entB.isProjectile) { entB.hasImpacted = true; if (entB.impactTime === null) entB.impactTime = flightElapsedMs; }

      const massA = a.isStatic ? 12 : Math.min(a.mass, 14);
      const massB = b.isStatic ? 12 : Math.min(b.mass, 14);
      const baseDmgA = Math.max(0, relSpeed - 1.45) * (0.95 + massB * 0.36);
      const baseDmgB = Math.max(0, relSpeed - 1.45) * (0.95 + massA * 0.36);

      if (entA && !entA.isProjectile && !entA.dead) applyDamage(entA, baseDmgA * getDamageMultiplier(entB, entA), relSpeed);
      if (entB && !entB.isProjectile && !entB.dead) applyDamage(entB, baseDmgB * getDamageMultiplier(entA, entB), relSpeed);
    }
  }

  function triggerSpringBounce(springEnt, body) {
    const now = performance.now();
    if (body._lastSpringTime && now - body._lastSpringTime < 140) return;
    body._lastSpringTime = now;

    const nx = Math.sin(springEnt.angle);
    const ny = -Math.cos(springEnt.angle);
    const pwr = springEnt.power || 20;
    const vx = body.velocity.x * 0.6 + nx * pwr + (Math.abs(nx) < 0.05 && body.velocity.x > 0.5 ? 2.5 : 0);
    const vy = Math.min(-pwr * 0.85, body.velocity.y * 0.15 + ny * pwr);

    Matter.Body.setVelocity(body, { x: vx, y: vy });
    springEnt.animTimer = 0.28;
    sfx("bounce");
    addTrauma(0.18, nx, ny);
    const pos = springEnt.body.position;
    shockwaves.push({ x: pos.x, y: pos.y - 6, r: 8, maxR: 60, color: "#4effd2", life: 0.25, maxLife: 0.25 });
    spawnParticles(pos.x, pos.y - 8, 10, ["#4effd2", "#a8fff0", "#ffffff"], [60, 190], [3, 6], "circle");
    addScore(0, pos.x, pos.y - 26, "BOING!", "#5effd8");
  }

  function getDamageMultiplier(attacker, target) {
    if (!attacker) return 1.0;
    if (attacker.isHeavyBoulder) return 1.9;
    if (!attacker.isProjectile) return 1.0;
    if (attacker.type === "dash") return attacker.dashBoosted ? 2.5 : 1.3;
    if (attacker.type === "split" || attacker.type === "miniSplit") {
      return target.material === "glass" || target.material === "ice" ? 2.4 : 1.2;
    }
    if (attacker.type === "slam") return attacker.slamActive ? 2.7 : 1.35;
    if (attacker.type === "boomerang") return attacker.boomerangReversed ? 1.85 : 1.25;
    if (target.material === "ice") return 2.2;
    return 1.2;
  }

  function applyDamage(ent, dmg, relSpeed) {
    if (ent.dead || dmg < 2.0) return;
    ent.hp -= dmg;

    const pos = ent.body.position;
    const intensity = Math.min(1, relSpeed / 14);

    if (ent.body.label === "tnt") {
      if (ent.hp <= 0 || dmg >= 6.5) detonateTNT(ent);
      return;
    }
    if (ent.body.label === "boulder") {
      sfx("hitStone", intensity);
      return;
    }

    if (ent.body.label === "block") {
      if (ent.material === "wood") sfx("hitWood", intensity);
      else if (ent.material === "glass" || ent.material === "ice") sfx("hitGlass", intensity);
      else sfx("hitStone", intensity);

      if (ent.hp <= 0) {
        destroyBlock(ent);
      } else if (dmg > 8) {
        addTrauma(0.08);
        const palette =
          ent.material === "glass" || ent.material === "ice" ? ["#d6fbff", "#6ce3ff", "#ffffff"]
          : ent.material === "stone" ? ["#9ba4b8", "#6f788f", "#cfd6e6"]
          : ["#e5a95c", "#b87430", "#ffd599"];
        spawnParticles(pos.x, pos.y, 4, palette, [40, 120], [3, 6], "rect");
      }
    } else if (ent.body.label === "enemy") {
      ent.hurtFlash = 0.28;
      if (ent.type === "king") updateBossHpHud(true);
      if (ent.hp <= 0) {
        defeatEnemy(ent);
      } else if (dmg > 4) {
        addTrauma(0.12);
        spawnParticles(pos.x, pos.y - 10, 5, ["#7ce8ff", "#d59eff"], [40, 120], [3, 6], "circle");
      }
    }
  }

  function destroyBlock(blk) {
    if (blk.dead) return;
    blk.dead = true;
    const pos = blk.body.position;
    Matter.Composite.remove(world, blk.body);

    const palette =
      blk.material === "ice" ? ["#e8ffff", "#7ef2ff", "#38c6ff", "#ffffff"]
      : blk.material === "glass" ? ["#d4fbff", "#6ce3ff", "#ffffff", "#92eeff"]
      : blk.material === "stone" ? ["#a3adc2", "#6d758a", "#d6dceb", "#545b6e"]
      : ["#f0b462", "#c87d32", "#ffda9e", "#94541c"];

    const shape = blk.material === "glass" || blk.material === "ice" ? "shard" : blk.material === "stone" ? "circle" : "rect";
    spawnParticles(pos.x, pos.y, shape === "shard" ? 16 : 12, palette, [75, 250], [4, 9], shape);
    addTrauma(blk.material === "stone" ? 0.22 : 0.12);
    addScore(blk.score, pos.x, pos.y - 12, null, blk.material === "ice" ? "#8ff4ff" : "#f5c96b", true);
  }

  function defeatEnemy(enm) {
    if (enm.dead) return;
    enm.dead = true;
    enm.hp = 0;
    const pos = enm.body.position;
    Matter.Composite.remove(world, enm.body);

    sfx("enemyPop");
    const isBoss = enm.type === "king";
    if (isBoss) {
      updateBossHpHud(true);
      slowMoMs = 380; // Dramatic Boss Kill slow-motion!
      triggerHitStop(75);
      triggerScreenFlash(0.35, "#fff2c6");
      addTrauma(0.75, 0, -1);
      shockwaves.push({ x: pos.x, y: pos.y, r: 16, maxR: 260, color: "#f5c96b", life: 0.55, maxLife: 0.55 });
      spawnParticles(pos.x, pos.y, 44, ["#f5c96b", "#ff57b2", "#48eaff", "#ffffff"], [130, 420], [6, 14], "star");
    } else {
      addTrauma(0.32);
      spawnParticles(pos.x, pos.y, 24, ["#b56bff", "#ff6cc9", "#ffe259", "#4ef2ff", "#ffffff"], [95, 310], [5, 11], "star");
    }
    addScore(enm.score, pos.x, pos.y - 24, isBoss ? `👑 BOSS 擊破 +${enm.score}` : null, "#ff9bf0", true);
    updateHUD();
  }

  function applyRadialExplosion(cx, cy, radius, maxDmg, forceScale, chainTntDelay) {
    const dynamicTargets = blocks.concat(enemies, boulderProps);
    for (let i = 0; i < dynamicTargets.length; i++) {
      const ent = dynamicTargets[i];
      if (ent.dead) continue;
      const tp = ent.body.position;
      const dx = tp.x - cx;
      const dy = tp.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;

      const falloff = 1 - dist / radius;
      const nx = dist > 0.01 ? dx / dist : 0;
      const ny = dist > 0.01 ? dy / dist : -1;
      const forceMag = (0.042 + forceScale * falloff) * Math.min(ent.body.mass, 6.5);
      Matter.Body.applyForce(ent.body, tp, { x: nx * forceMag, y: (ny - 0.36) * forceMag });
      applyDamage(ent, maxDmg * (0.26 + 0.74 * falloff), 15 * falloff);
    }

    for (let i = 0; i < tntProps.length; i++) {
      const tnt = tntProps[i];
      if (tnt.dead || tnt.queued) continue;
      const dist = Math.hypot(tnt.body.position.x - cx, tnt.body.position.y - cy);
      if (dist <= radius * 1.06) {
        tnt.queued = true;
        delayedExplosions.push({ timerMs: chainTntDelay || 95, tnt });
      }
    }
  }

  function detonateTNT(tnt) {
    if (tnt.dead) return;
    tnt.dead = true;
    const pos = { x: tnt.body.position.x, y: tnt.body.position.y };
    Matter.Composite.remove(world, tnt.body);

    sfx("tnt");
    triggerHitStop(65);
    triggerScreenFlash(0.26, "#ffdfb8");
    addTrauma(0.62, 0, -1);
    shockwaves.push({ x: pos.x, y: pos.y, r: 12, maxR: 205, color: "#ff5c26", life: 0.44, maxLife: 0.44 });
    shockwaves.push({ x: pos.x, y: pos.y, r: 8, maxR: 145, color: "#ffe65c", life: 0.34, maxLife: 0.34 });
    spawnParticles(pos.x, pos.y, 34, ["#ff4d26", "#ff9b26", "#ffe95c", "#ffffff", "#ff2e6e"], [130, 440], [5, 13], "circle");
    addScore(tnt.score, pos.x, pos.y - 26, "連鎖引爆!", "#ff9933", true);
    applyRadialExplosion(pos.x, pos.y, 205, 95, 0.105, 95);
  }

  // ==================== PROJECTILES & 8 HERO SKILLS ====================
  function createProjectileBody(type, x, y, isMini) {
    const normType = normalizeAmmoType(type);
    const meta = AMMO_META[normType] || AMMO_META.dash;
    const radius = isMini ? 13 : meta.radius;
    const body = Matter.Bodies.circle(x, y, radius, {
      density: isMini ? 0.0026 : meta.density,
      restitution: meta.restitution,
      friction: meta.friction,
      frictionAir: meta.frictionAir,
      label: "projectile"
    });
    const proj = {
      body,
      type: isMini ? "miniSplit" : normType,
      radius,
      isProjectile: true,
      skillUsed: isMini,
      hasImpacted: false,
      impactTime: null,
      dashBoosted: false,
      dashTimerMs: 0,
      bombChargingMs: 0,
      slamFreezeMs: 0,
      slamActive: false,
      slamLanded: false,
      boomerangReversed: false,
      trailTimer: 0,
      afterimageTimer: 0
    };
    body.gameEntity = proj;
    return proj;
  }

  function fireCurrentProjectile() {
    const dx = ANCHOR_X - pullPos.x;
    const dy = ANCHOR_Y - pullPos.y;
    const dist = Math.hypot(dx, dy);

    if (dist < MIN_PULL || !currentAmmoType) {
      pullPos = { x: ANCHOR_X, y: ANCHOR_Y };
      state = "ready";
      return;
    }

    sfx("launch");
    const launchedType = currentAmmoType;
    currentAmmoType = null;
    const proj = createProjectileBody(launchedType, pullPos.x, pullPos.y, false);
    Matter.Composite.add(world, proj.body);
    Matter.Body.setVelocity(proj.body, { x: dx * LAUNCH_POWER, y: dy * LAUNCH_POWER });
    Matter.Body.setAngularVelocity(proj.body, (dx > 0 ? 1 : -1) * 0.1);

    activeProjectiles = [proj];
    trailPoints = [];
    flightElapsedMs = 0;
    settleElapsedMs = 0;
    state = "flying";
    pullPos = { x: ANCHOR_X, y: ANCHOR_Y };
    if (cam.mode === "manual") {
      cam.mode = "auto";
      updateCameraButton();
    }

    // Launch recoil juice: directional kick + air ring + sparkles
    const nx = dx / dist;
    const ny = dy / dist;
    addTrauma(0.16 * (dist / MAX_PULL), -nx, -ny);
    shockwaves.push({ x: ANCHOR_X, y: ANCHOR_Y, r: 10, maxR: 62, color: "#f5c96b", life: 0.24, maxLife: 0.24 });
    spawnParticles(ANCHOR_X, ANCHOR_Y, 14, ["#f5c96b", "#7df3ff", "#ffffff"], [65, 200], [3, 7], "star");
    updateHUD();
  }

  function canTriggerActiveSkill() {
    if (state !== "flying" || activeProjectiles.length === 0) return false;
    const primary = activeProjectiles[0];
    if (!primary || primary.skillUsed) return false;
    if (primary.type === "bomb") return !primary.hasImpacted || flightElapsedMs - (primary.impactTime || 0) < 2200;
    return !primary.hasImpacted;
  }

  function activateMidAirSkill() {
    if (!canTriggerActiveSkill()) return false;
    const primary = activeProjectiles[0];
    const pos = primary.body.position;
    const vel = primary.body.velocity;

    if (primary.type === "dash") {
      primary.skillUsed = true;
      primary.dashBoosted = true;
      primary.dashTimerMs = 400;
      sfx("dash");
      triggerHitStop(65);
      triggerScreenFlash(0.16, "#ffd8b8");

      const speed = Math.max(12, Math.hypot(vel.x, vel.y));
      const ang = Math.atan2(vel.y, vel.x);
      const boostSpd = Math.min(38, Math.max(27, speed * 2.5));
      Matter.Body.setVelocity(primary.body, { x: Math.cos(ang) * boostSpd, y: Math.sin(ang) * boostSpd * 0.72 });

      shockwaves.push({ x: pos.x, y: pos.y, r: 8, maxR: 88, color: "#ff7033", life: 0.3, maxLife: 0.3 });
      spawnParticles(pos.x, pos.y, 24, ["#ff5c26", "#ffd84d", "#ffffff"], [95, 320], [4, 9], "star");
      addTrauma(0.36, Math.cos(ang), Math.sin(ang));
      addScore(0, pos.x, pos.y - 26, "火焰衝刺!", "#ff9944");
      updateHUD();
      return true;
    }

    if (primary.type === "split") {
      primary.skillUsed = true;
      sfx("split");
      triggerHitStop(65);
      triggerScreenFlash(0.14, "#fff6c2");

      const speed = Math.max(12, Math.hypot(vel.x, vel.y) * 1.24);
      const baseAngle = Math.atan2(vel.y, vel.x);
      Matter.Composite.remove(world, primary.body);

      const angles = [baseAngle - 0.23, baseAngle, baseAngle + 0.23];
      activeProjectiles = angles.map((ang) => {
        const mini = createProjectileBody("split", pos.x + Math.cos(ang) * 16, pos.y + Math.sin(ang) * 16, true);
        Matter.Composite.add(world, mini.body);
        Matter.Body.setVelocity(mini.body, { x: Math.cos(ang) * speed, y: Math.sin(ang) * speed });
        return mini;
      });

      shockwaves.push({ x: pos.x, y: pos.y, r: 10, maxR: 94, color: "#ffe94d", life: 0.35, maxLife: 0.35 });
      spawnParticles(pos.x, pos.y, 22, ["#fff066", "#4ef2ff", "#ff78d4"], [90, 290], [3, 8], "star");
      addTrauma(0.28);
      addScore(0, pos.x, pos.y - 26, "三星分裂!", "#fff066");
      updateHUD();
      return true;
    }

    if (primary.type === "bomb") {
      primary.skillUsed = true;
      primary.bombChargingMs = 120;
      Matter.Body.setVelocity(primary.body, { x: vel.x * 0.25, y: vel.y * 0.25 });
      shockwaves.push({ x: pos.x, y: pos.y, r: 40, maxR: 12, color: "#c26bff", life: 0.14, maxLife: 0.14 });
      addScore(0, pos.x, pos.y - 28, "星雲膨脹!", "#d694ff");
      updateHUD();
      return true;
    }

    if (primary.type === "slam") {
      primary.skillUsed = true;
      primary.slamFreezeMs = 90;
      Matter.Body.setVelocity(primary.body, { x: 0, y: 0 });
      Matter.Body.setAngularVelocity(primary.body, 0);
      shockwaves.push({ x: pos.x, y: pos.y, r: 10, maxR: 72, color: "#ffd84d", life: 0.22, maxLife: 0.22 });
      spawnParticles(pos.x, pos.y, 16, ["#ffd84d", "#ffffff", "#ff9b26"], [60, 190], [3, 7], "star");
      addScore(0, pos.x, pos.y - 28, "金殼重砸!", "#ffe066");
      updateHUD();
      return true;
    }

    if (primary.type === "boomerang") {
      primary.skillUsed = true;
      primary.boomerangReversed = true;
      sfx("boomerang");
      triggerHitStop(65);

      const revSpeed = Math.min(28, Math.max(18.5, Math.abs(vel.x) * 1.5));
      const dir = vel.x >= 0 ? -1 : 1;
      Matter.Body.setVelocity(primary.body, { x: dir * revSpeed, y: -2.4 });
      Matter.Body.setAngularVelocity(primary.body, dir * 0.65);

      shockwaves.push({ x: pos.x, y: pos.y, r: 10, maxR: 86, color: "#3ef2a8", life: 0.32, maxLife: 0.32 });
      spawnParticles(pos.x, pos.y, 18, ["#3ef2a8", "#b3ffe0", "#ffffff"], [80, 260], [3, 7], "shard");
      addTrauma(0.28, dir, 0);
      addScore(0, pos.x, pos.y - 26, "風刃回切!", "#5effc0");
      updateHUD();
      return true;
    }

    if (primary.type === "blackhole") {
      primary.skillUsed = true;
      sfx("blackhole");
      triggerHitStop(65);

      const bhPos = { x: pos.x, y: pos.y };
      Matter.Composite.remove(world, primary.body);
      activeProjectiles = activeProjectiles.filter((p) => p !== primary);
      blackholes.push({ x: bhPos.x, y: bhPos.y, radius: 245, lifeMs: 1400, maxLifeMs: 1400, angle: 0 });
      shockwaves.push({ x: bhPos.x, y: bhPos.y, r: 160, maxR: 18, color: "#9c5cff", life: 0.4, maxLife: 0.4 });
      addScore(0, bhPos.x, bhPos.y - 32, "🌌 黑洞漩渦!", "#c594ff");
      updateHUD();
      return true;
    }

    if (primary.type === "freeze") {
      primary.skillUsed = true;
      sfx("freeze");
      triggerHitStop(65);
      triggerScreenFlash(0.2, "#d4fbff");

      const fRadius = 235;
      let frozenCount = 0;
      for (let i = 0; i < blocks.length; i++) {
        const blk = blocks[i];
        if (blk.dead) continue;
        if (Math.hypot(blk.body.position.x - pos.x, blk.body.position.y - pos.y) <= fRadius) {
          blk.material = "ice";
          blk.hp = Math.min(blk.hp, 9);
          blk.maxHp = 9;
          blk.body.friction = 0.22;
          frozenCount++;
          spawnParticles(blk.body.position.x, blk.body.position.y, 5, ["#e8ffff", "#7ef2ff", "#38c6ff"], [40, 140], [3, 6], "shard");
        }
      }
      for (let i = 0; i < enemies.length; i++) {
        const enm = enemies[i];
        if (!enm.dead && Math.hypot(enm.body.position.x - pos.x, enm.body.position.y - pos.y) <= fRadius) {
          applyDamage(enm, 14, 8);
        }
      }

      shockwaves.push({ x: pos.x, y: pos.y, r: 16, maxR: fRadius, color: "#6ef0ff", life: 0.42, maxLife: 0.42 });
      spawnParticles(pos.x, pos.y, 28, ["#ffffff", "#8ff4ff", "#38c6ff"], [90, 320], [4, 9], "shard");
      addTrauma(0.32);
      addScore(frozenCount * 40, pos.x, pos.y - 28, "❄️ 寒冰脆化!", "#8ff4ff", frozenCount > 0);
      updateHUD();
      return true;
    }

    if (primary.type === "laser") {
      primary.skillUsed = true;
      sfx("laser");
      triggerHitStop(65);
      triggerScreenFlash(0.2, "#ffdbf4");

      const angle = 0.76;
      const length = 980;
      const x1 = pos.x;
      const y1 = pos.y;
      const x2 = x1 + Math.cos(angle) * length;
      const y2 = y1 + Math.sin(angle) * length;

      laserBeams.push({ x1, y1, x2, y2, life: 0.42, maxLife: 0.42 });
      addTrauma(0.42, Math.cos(angle), Math.sin(angle));
      addScore(0, x1, y1 - 28, "🔫 彩虹雷射!", "#ff80df");

      const hitThreshold = 34;
      for (let i = 0; i < tntProps.length; i++) {
        const t = tntProps[i];
        if (!t.dead && distPointToSegment(t.body.position.x, t.body.position.y, x1, y1, x2, y2) <= hitThreshold + 8) detonateTNT(t);
      }
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.dead && distPointToSegment(b.body.position.x, b.body.position.y, x1, y1, x2, y2) <= hitThreshold + Math.max(b.w, b.h) * 0.25) applyDamage(b, 68, 14);
      }
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.dead && distPointToSegment(e.body.position.x, e.body.position.y, x1, y1, x2, y2) <= hitThreshold + e.size * 0.35) applyDamage(e, 45, 14);
      }
      updateHUD();
      return true;
    }

    return false;
  }

  function distPointToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function detonateBomb(proj) {
    const pos = { x: proj.body.position.x, y: proj.body.position.y };
    const blastRadius = 230;
    sfx("explode");
    triggerHitStop(65);
    triggerScreenFlash(0.28, "#f0d4ff");
    addTrauma(0.68, 0, -1);
    shockwaves.push({ x: pos.x, y: pos.y, r: 16, maxR: blastRadius, color: "#b65cff", life: 0.46, maxLife: 0.46 });
    shockwaves.push({ x: pos.x, y: pos.y, r: 8, maxR: blastRadius * 0.72, color: "#ff78be", life: 0.36, maxLife: 0.36 });
    spawnParticles(pos.x, pos.y, 40, ["#b65cff", "#ff57b2", "#ffe66d", "#ffffff", "#48eaff"], [130, 460], [5, 13], "star");
    addScore(0, pos.x, pos.y - 30, "星雲爆破!", "#e08cff");
    applyRadialExplosion(pos.x, pos.y, blastRadius, 108, 0.11, 90);
    Matter.Composite.remove(world, proj.body);
    activeProjectiles = activeProjectiles.filter((p) => p !== proj);
  }

  function triggerSlamShockwave(proj) {
    proj.slamLanded = true;
    proj.slamActive = false;
    const pos = proj.body.position;
    sfx("slam");
    triggerHitStop(65);
    triggerScreenFlash(0.2, "#fff2c6");
    addTrauma(0.62, 0, 1);
    shockwaves.push({ x: pos.x, y: pos.y, r: 12, maxR: 195, color: "#ffd84d", life: 0.42, maxLife: 0.42 });
    spawnParticles(pos.x, pos.y, 30, ["#ffd84d", "#a3adc2", "#ff9436", "#ffffff"], [110, 380], [4, 10], "rect");
    addScore(0, pos.x, pos.y - 30, "地裂重擊!", "#ffd84d");
    applyRadialExplosion(pos.x, pos.y, 195, 90, 0.1, 90);
  }

  // ==================== GLOBAL SUPPORT ULTIMATES ====================
  function triggerUltQuake() {
    if (ultQuakeUsed || state === "won" || state === "lost") return;
    ultQuakeUsed = true;
    quakeRemainingMs = 1150;
    quakePulseAccMs = 0;
    sfx("quake");
    addTrauma(0.55);
    shockwaves.push({ x: 1400, y: GROUND_Y, r: 24, maxR: 620, color: "#ff7b3a", life: 0.55, maxLife: 0.55 });
    addScore(0, cam.x, cam.y - 120, "🌋 全場震地波！", "#ff9e5e");
    updateHUD();
  }

  function triggerUltMeteor() {
    if (ultMeteorUsed || state === "won" || state === "lost") return;
    ultMeteorUsed = true;
    sfx("meteor");
    addScore(0, cam.x, cam.y - 120, "☄️ 天降流星雨！", "#78f0e2");

    const targets = enemies.filter((e) => !e.dead).map((e) => e.body.position.x);
    const baseXs = targets.length >= 2
      ? [targets[0], targets[Math.min(1, targets.length - 1)], (targets[0] + targets[targets.length - 1]) / 2, targets[targets.length - 1] + 60]
      : [1020, 1260, 1520, 1780];

    pendingMeteorDrops = baseXs.map((tx, idx) => ({
      delayMs: idx * 175,
      targetX: Math.max(820, Math.min(2020, tx + (Math.random() - 0.5) * 45))
    }));
    updateHUD();
  }

  function spawnMeteor(targetX) {
    const body = Matter.Bodies.circle(targetX - 240, -40, 17, { density: 0.0045, frictionAir: 0.001, restitution: 0.1, label: "meteor" });
    const m = { body, radius: 17, dead: false };
    body.gameEntity = m;
    Matter.Composite.add(world, body);
    Matter.Body.setVelocity(body, { x: 9.2, y: 20.5 });
    meteors.push(m);
    sfx("meteor");
  }

  function detonateMeteor(m) {
    if (m.dead) return;
    m.dead = true;
    const pos = { x: m.body.position.x, y: m.body.position.y };
    Matter.Composite.remove(world, m.body);
    sfx("explode");
    addTrauma(0.38, 0.3, 0.8);
    shockwaves.push({ x: pos.x, y: pos.y, r: 10, maxR: 130, color: "#58e8d8", life: 0.35, maxLife: 0.35 });
    spawnParticles(pos.x, pos.y, 20, ["#58e8d8", "#ff9933", "#ffe66d", "#ffffff"], [90, 310], [4, 10], "star");
    applyRadialExplosion(pos.x, pos.y, 130, 58, 0.068, 85);
  }

  // ==================== TURN FLOW, HERO SWITCHING & RESULT MODAL ====================
  function advanceToNextShot() {
    if (state === "won" || state === "lost") return;

    activeProjectiles.forEach((p) => {
      if (p.body && (p.body.position.x > WORLD_W + 120 || p.body.position.x < -120 || p.body.position.y > WORLD_H + 80)) {
        Matter.Composite.remove(world, p.body);
      }
    });
    activeProjectiles = [];
    if (getAliveEnemiesCount() === 0) return;

    if (ammoQueue.length > 0) {
      currentAmmoType = ammoQueue.shift();
      state = "ready";
      flightElapsedMs = 0;
      settleElapsedMs = 0;
      pullPos = { x: ANCHOR_X, y: ANCHOR_Y };
      focusLauncherCamera(false);
      updateHUD();
    } else {
      currentAmmoType = null;
      state = "settling";
      endCheckTimerMs = 0;
      updateHUD();
    }
  }

  function switchHeroToSlot(slotIndex) {
    if (state !== "ready" || isAimDragging || !currentAmmoType) return false;
    const queueIdx = slotIndex - 1;
    if (queueIdx < 0 || queueIdx >= ammoQueue.length) return false;

    const prevHero = currentAmmoType;
    const nextHero = ammoQueue[queueIdx];
    currentAmmoType = nextHero;
    ammoQueue[queueIdx] = prevHero;

    playUiClick();
    shockwaves.push({ x: ANCHOR_X, y: ANCHOR_Y, r: 10, maxR: 56, color: "#f5c96b", life: 0.26, maxLife: 0.26 });
    spawnParticles(ANCHOR_X, ANCHOR_Y, 12, ["#f5c96b", "#7df3ff", "#ffffff"], [45, 150], [3, 6], "star");
    const meta = AMMO_META[nextHero] || AMMO_META.dash;
    addScore(0, ANCHOR_X, ANCHOR_Y - 46, `換上 ${meta.short}!`, "#f5c96b");
    focusLauncherCamera(false);
    updateHUD();
    return true;
  }

  function getAliveEnemiesCount() {
    let count = 0;
    for (let i = 0; i < enemies.length; i++) if (!enemies[i].dead) count++;
    return count;
  }

  function triggerWin() {
    if (state === "won" || state === "lost") return;
    state = "won";
    sfx("win");

    let unusedCount = ammoQueue.length;
    if (currentAmmoType && activeProjectiles.length === 0) unusedCount += 1;
    const bonus = unusedCount * UNUSED_AMMO_BONUS;
    const baseScore = score;
    score += bonus;
    hudScore.textContent = String(score);

    const thresholds = currentLevel.starThresholds || [3000, 5000, 7500];
    let stars = 1;
    if (score >= thresholds[2]) stars = 3;
    else if (score >= thresholds[1]) stars = 2;

    saveLevelProgress(currentLevel.id || currentLevelIndex + 1, stars, score);
    showResultModal(true, baseScore, bonus, score, stars);
    updateHUD();
  }

  function triggerLose() {
    if (state === "won" || state === "lost") return;
    state = "lost";
    sfx("fail");
    showResultModal(false, score, 0, score, 0);
    updateHUD();
  }

  function clearResultAnimations() {
    if (scoreRollRaf) { cancelAnimationFrame(scoreRollRaf); scoreRollRaf = null; }
    starRevealTimers.forEach((id) => clearTimeout(id));
    starRevealTimers = [];
  }

  function showResultModal(won, baseScore, bonus, total, stars) {
    clearResultAnimations();
    modalStatusTag.textContent = won ? "任務完成" : "挑戰未竟";
    modalStatusTag.classList.toggle("lose", !won);
    modalTitle.textContent = won ? "奇幻堡壘全數推倒！" : "還剩幾隻怪獸在偷笑...";

    if (!won) {
      modalComment.textContent = "差臨門一腳！試著切換不同英雄順序或活用支援大絕！";
    } else if (stars === 3) {
      modalComment.textContent = "完美三星！精準爆發力令人驚嘆！";
    } else if (stars === 2) {
      modalComment.textContent = "俐落過關！保留更多英雄上陣就能衝上三星！";
    } else {
      modalComment.textContent = "成功突破！善用場地機關還能拿下更高分數！";
    }

    modalStars.forEach((el) => el.classList.remove("lit"));
    if (won) {
      for (let s = 0; s < stars; s++) {
        const timerId = setTimeout(() => {
          modalStars[s].classList.add("lit");
          sfx("scorePing", s + 1);
        }, 180 + s * 220);
        starRevealTimers.push(timerId);
      }
    }

    // Smooth rolling score counter
    const startT = performance.now();
    const duration = 620;
    function tickRoll(now) {
      const t = Math.min(1, (now - startT) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      bdBase.textContent = String(Math.round(baseScore * ease));
      bdBonus.textContent = `+${Math.round(bonus * ease)}`;
      bdTotal.textContent = String(Math.round(total * ease));
      if (t < 1) scoreRollRaf = requestAnimationFrame(tickRoll);
      else scoreRollRaf = null;
    }
    scoreRollRaf = requestAnimationFrame(tickRoll);

    const levels = getLevels();
    const hasNext = won && currentLevelIndex < levels.length - 1;
    btnModalNext.classList.toggle("hidden", !hasNext);
    resultModal.classList.remove("hidden");
  }

  function hideResultModal() {
    clearResultAnimations();
    resultModal.classList.add("hidden");
  }

  // ==================== 50-LEVEL WORLD MAP MODAL ====================
  function openMapModal() {
    const levels = getLevels();
    const totalStars = getTotalStars();
    mapProgressSummary.textContent = `已收集星數：★ ${totalStars} / ${levels.length * 3} · 自由點選任意 1–${levels.length} 關`;

    const worlds = getWorlds();
    const curId = (currentLevel && currentLevel.id) || currentLevelIndex + 1;
    const foundIdx = worlds.findIndex((w) => curId >= w.range[0] && curId <= w.range[1]);
    if (foundIdx >= 0) selectedWorldTab = foundIdx;

    renderWorldMap();
    mapModal.classList.remove("hidden");
  }

  function hideMapModal() {
    mapModal.classList.add("hidden");
  }

  function renderWorldMap() {
    const worlds = getWorlds();
    const levels = getLevels();

    worldTabsEl.innerHTML = "";
    worlds.forEach((w, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "world-tab" + (idx === selectedWorldTab ? " active" : "");
      btn.textContent = `${w.name} ${w.range[0]}-${w.range[1]}`;
      btn.title = `${w.name} (${w.range[0]}-${w.range[1]})`;
      btn.addEventListener("click", () => {
        playUiClick();
        selectedWorldTab = idx;
        renderWorldMap();
      });
      worldTabsEl.appendChild(btn);
    });

    const activeWorld = worlds[selectedWorldTab] || worlds[0];
    worldDescEl.textContent = activeWorld ? `${activeWorld.name}：${activeWorld.desc || ""}` : "";

    levelGridEl.innerHTML = "";
    if (!activeWorld) return;
    const [startId, endId] = activeWorld.range;

    for (let i = 0; i < levels.length; i++) {
      const lv = levels[i];
      const lvId = lv.id || i + 1;
      if (lvId < startId || lvId > endId) continue;

      const rec = progress[String(lvId)] || { stars: 0 };
      const isBoss = lvId % 10 === 0;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "level-tile" + (i === currentLevelIndex ? " current" : "") + (isBoss ? " boss" : "");

      const shortName = (lv.name || "").split("｜")[1] || `第 ${lvId} 關`;
      let starsHtml = "";
      for (let s = 1; s <= 3; s++) starsHtml += `<span class="${s <= rec.stars ? "lit" : ""}">★</span>`;

      tile.innerHTML = `
        ${isBoss ? '<span class="boss-tag">BOSS</span>' : ""}
        <span class="tile-num">${lvId}</span>
        <span class="tile-name">${shortName}</span>
        <span class="tile-stars">${starsHtml}</span>
      `;
      tile.addEventListener("click", () => {
        playUiClick();
        dismissTitleScreen();
        loadLevel(i);
      });
      levelGridEl.appendChild(tile);
    }
  }

  function updateHUD() {
    const levels = getLevels();
    const total = levels.length || 50;
    if (currentLevel) {
      const lvNum = currentLevel.id || currentLevelIndex + 1;
      const cleanName = (currentLevel.name || "").replace(/^第\s*\d+\s*關[｜|]?/, "");
      hudLevelName.textContent = `第 ${lvNum}/${total} 關｜${cleanName}`;
      hudLevelHint.textContent = currentLevel.hint || "";
    }
    hudTotalStars.textContent = `★${getTotalStars()}/${total * 3}`;
    hudScore.textContent = String(score);
    hudEnemies.textContent = String(getAliveEnemiesCount());

    const isMuted = Boolean(window.SFX && window.SFX.muted);
    btnMute.textContent = isMuted ? "🔇" : "🔊";
    btnNextShot.classList.toggle("hidden", state !== "flying");

    btnUltQuake.disabled = ultQuakeUsed || state === "won" || state === "lost";
    btnUltQuake.querySelector("small").textContent = ultQuakeUsed ? "本關已使用" : "按 Q · 剩 1 次";
    btnUltMeteor.disabled = ultMeteorUsed || state === "won" || state === "lost";
    btnUltMeteor.querySelector("small").textContent = ultMeteorUsed ? "本關已使用" : "按 E · 剩 1 次";

    // Ammo tray with generated hero portraits + free switching
    ammoTray.innerHTML = "";
    const displayQueue = [];
    if (currentAmmoType && (state === "ready" || state === "aiming")) {
      displayQueue.push({ type: currentAmmoType, current: true, slotIdx: 0 });
    }
    ammoQueue.forEach((t, idx) => displayQueue.push({ type: t, current: false, slotIdx: idx + 1 }));

    if (displayQueue.length === 0) {
      const span = document.createElement("span");
      span.className = "ammo-empty";
      span.textContent = "英雄已全數出擊";
      ammoTray.appendChild(span);
    } else {
      if (state === "ready" && displayQueue.length > 1) {
        const hint = document.createElement("span");
        hint.className = "ammo-hint-tag";
        hint.textContent = "點選換人:";
        ammoTray.appendChild(hint);
      }
      const canSwitch = state === "ready" && !isAimDragging;
      displayQueue.forEach((item, displayIdx) => {
        const meta = AMMO_META[item.type] || AMMO_META.dash;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `ammo-chip ${item.type}${item.current ? " current" : ""}${canSwitch && !item.current ? " selectable" : ""}`;
        btn.dataset.slot = String(item.slotIdx);
        btn.title = item.current ? `${meta.label}（目前上陣中）` : `點擊或按 ${displayIdx + 1} 鍵換上 ${meta.label}`;
        btn.innerHTML = `<span class="ammo-slot-key">${displayIdx + 1}</span><img class="ammo-portrait" src="assets/heroes/${item.type}.png" alt="${meta.short}" onerror="this.style.display='none'" /><span>${meta.short}</span>${item.current ? '<span class="ammo-active-tag">上陣</span>' : ""}`;
        if (canSwitch && !item.current) {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            switchHeroToSlot(item.slotIdx);
          });
        }
        ammoTray.appendChild(btn);
      });
    }

    const skillReady = canTriggerActiveSkill();
    const activeType =
      state === "flying" && activeProjectiles[0]
        ? activeProjectiles[0].type === "miniSplit" ? "split" : activeProjectiles[0].type
        : currentAmmoType;
    const meta = activeType ? AMMO_META[activeType] : null;

    if (skillReady && meta) {
      airSkillCta.textContent = `⚡ 點擊畫面 / 按空白鍵 立即發動【${meta.skillName}】！`;
      airSkillCta.classList.remove("hidden");
    } else {
      airSkillCta.classList.add("hidden");
    }

    skillBanner.classList.toggle("skill-ready", skillReady);
    if (meta) {
      skillBadge.textContent = meta.label;
      skillDesc.textContent = skillReady ? `⚡ 點擊畫面或按 Space 發動【${meta.skillName}】！` : meta.desc;
    } else if (ammoQueue.length > 0 && state !== "won" && state !== "lost") {
      skillBadge.textContent = "準備中";
      skillDesc.textContent = "裝填下一位英雄中...";
    } else {
      skillBadge.textContent = "等待結算";
      skillDesc.textContent = "觀察堡壘倒塌，或施放支援大絕／按 R 重玩";
    }
  }

  // ==================== FIXED TIMESTEP UPDATE ====================
  function stepGame(rawDtMs) {
    const timeScale = slowMoMs > 0 ? 0.28 : 1.0;
    if (slowMoMs > 0) slowMoMs = Math.max(0, slowMoMs - rawDtMs);

    const dtMs = rawDtMs * timeScale;
    const dtSec = dtMs / 1000;
    const realSec = rawDtMs / 1000;
    clockSec += realSec;

    // Combo decay
    if (comboTimerMs > 0) {
      comboTimerMs -= rawDtMs;
      if (comboTimerMs <= 0) {
        comboCount = 0;
        comboBadge.classList.add("hidden");
      }
    }

    // Trauma shake & screen flash decay
    if (shakeTrauma > 0) shakeTrauma = Math.max(0, shakeTrauma - realSec * 1.85);
    shakeKickX *= 0.82;
    shakeKickY *= 0.82;
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - realSec * 1.8);

    // Ambient clouds & dots
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].x += clouds[i].speed * realSec;
      if (clouds[i].x > WORLD_W + 180) clouds[i].x = -180;
    }
    const theme = (currentLevel && currentLevel.theme) || "twilight";
    for (let i = 0; i < ambientDots.length; i++) {
      const d = ambientDots[i];
      if (theme === "frost") {
        d.y += d.speed * realSec;
        d.x += Math.sin(clockSec * 1.5 + d.phase) * 14 * realSec;
        if (d.y > GROUND_Y) { d.y = 10; d.x = (d.x + 210) % WORLD_W; }
      } else {
        d.y -= d.speed * realSec;
        d.x += Math.sin(clockSec * 2 + d.phase) * 10 * realSec;
        if (d.y < 10) { d.y = GROUND_Y - 10; d.x = (d.x + 190) % WORLD_W; }
      }
    }

    updateCamera(rawDtMs);
    updateVisualEffects(dtSec);

    if (hitStopMs > 0) {
      hitStopMs = Math.max(0, hitStopMs - rawDtMs);
      return;
    }

    if (graceTimerMs > 0) graceTimerMs = Math.max(0, graceTimerMs - dtMs);

    for (let i = 0; i < springProps.length; i++) {
      if (springProps[i].animTimer > 0) springProps[i].animTimer = Math.max(0, springProps[i].animTimer - dtSec);
    }

    for (let i = delayedExplosions.length - 1; i >= 0; i--) {
      delayedExplosions[i].timerMs -= dtMs;
      if (delayedExplosions[i].timerMs <= 0) {
        const item = delayedExplosions.splice(i, 1)[0];
        if (item.tnt && !item.tnt.dead) detonateTNT(item.tnt);
      }
    }

    if (quakeRemainingMs > 0) {
      quakeRemainingMs = Math.max(0, quakeRemainingMs - dtMs);
      quakePulseAccMs += dtMs;
      addTrauma(0.14);
      if (quakePulseAccMs >= 100) {
        quakePulseAccMs = 0;
        const targets = blocks.concat(enemies, boulderProps, tntProps);
        for (let i = 0; i < targets.length; i++) {
          const ent = targets[i];
          if (ent.dead) continue;
          const mass = Math.min(ent.body.mass, 6);
          Matter.Body.applyForce(ent.body, ent.body.position, {
            x: (Math.random() - 0.45) * 0.02 * mass,
            y: -(0.009 + Math.random() * 0.014) * mass
          });
          if (Math.random() < 0.28 && ent.body.label !== "boulder") applyDamage(ent, 2.4, 3.5);
        }
        spawnParticles(950 + Math.random() * 950, GROUND_Y - 4, 6, ["#ff9e5e", "#ffd884", "#8a6d5c"], [40, 140], [3, 6], "rect");
      }
    }

    for (let i = pendingMeteorDrops.length - 1; i >= 0; i--) {
      pendingMeteorDrops[i].delayMs -= dtMs;
      if (pendingMeteorDrops[i].delayMs <= 0) spawnMeteor(pendingMeteorDrops.splice(i, 1)[0].targetX);
    }

    for (let i = blackholes.length - 1; i >= 0; i--) {
      const bh = blackholes[i];
      bh.lifeMs -= dtMs;
      bh.angle += dtSec * 6.5;

      const targets = blocks.concat(enemies, boulderProps, tntProps);
      for (let j = 0; j < targets.length; j++) {
        const ent = targets[j];
        if (ent.dead) continue;
        const tp = ent.body.position;
        const dx = bh.x - tp.x;
        const dy = bh.y - tp.y;
        const dist = Math.hypot(dx, dy);
        if (dist > bh.radius || dist < 6) continue;
        const pullFactor = (1 - dist / bh.radius) * 0.015 * Math.min(ent.body.mass, 6);
        Matter.Body.applyForce(ent.body, tp, { x: (dx / dist) * pullFactor, y: (dy / dist) * pullFactor });
      }

      if (bh.lifeMs <= 0) {
        sfx("explode");
        addTrauma(0.55);
        triggerScreenFlash(0.22, "#e5ccff");
        shockwaves.push({ x: bh.x, y: bh.y, r: 14, maxR: bh.radius, color: "#b66bff", life: 0.4, maxLife: 0.4 });
        spawnParticles(bh.x, bh.y, 32, ["#b66bff", "#48eaff", "#ffffff", "#ff57b2"], [120, 420], [4, 10], "star");
        applyRadialExplosion(bh.x, bh.y, bh.radius * 0.9, 68, 0.095, 90);
        blackholes.splice(i, 1);
      }
    }

    const dynamicBodies = [];
    activeProjectiles.forEach((p) => dynamicBodies.push(p.body));
    boulderProps.forEach((b) => { if (!b.dead) dynamicBodies.push(b.body); });
    enemies.forEach((e) => { if (!e.dead) dynamicBodies.push(e.body); });

    const nowMs = performance.now();
    for (let i = 0; i < portalProps.length; i++) {
      const prt = portalProps[i];
      if (prt.pulse > 0) prt.pulse = Math.max(0, prt.pulse - dtSec);
      for (let j = 0; j < dynamicBodies.length; j++) {
        const body = dynamicBodies[j];
        if (body._portalCooldownUntil && nowMs < body._portalCooldownUntil) continue;
        if (Math.hypot(body.position.x - prt.x, body.position.y - prt.y) <= prt.radius + 10) {
          body._portalCooldownUntil = nowMs + 650;
          const vel = { x: body.velocity.x, y: body.velocity.y };
          Matter.Body.setPosition(body, { x: prt.targetX, y: prt.targetY });
          Matter.Body.setVelocity(body, vel);
          prt.pulse = 0.45;
          sfx("portal");
          shockwaves.push({ x: prt.x, y: prt.y, r: 10, maxR: 60, color: "#48eaff", life: 0.3, maxLife: 0.3 });
          shockwaves.push({ x: prt.targetX, y: prt.targetY, r: 10, maxR: 65, color: "#ff9b38", life: 0.3, maxLife: 0.3 });
          spawnParticles(prt.targetX, prt.targetY, 14, ["#48eaff", "#ff9b38", "#ffffff"], [60, 200], [3, 7], "star");
          addScore(0, prt.targetX, prt.targetY - 30, "空間傳送!", "#48eaff");
        }
      }
    }

    for (let i = 0; i < windProps.length; i++) {
      const wnd = windProps[i];
      const left = wnd.x - wnd.w / 2;
      const right = wnd.x + wnd.w / 2;
      const top = wnd.y - wnd.h / 2;
      const bottom = wnd.y + wnd.h / 2;
      for (let j = 0; j < dynamicBodies.length; j++) {
        const body = dynamicBodies[j];
        const bp = body.position;
        if (bp.x >= left && bp.x <= right && bp.y >= top && bp.y <= bottom) {
          Matter.Body.applyForce(body, bp, { x: 0.00035 * body.mass, y: wnd.forceY * body.mass });
          if (!body._windSoundUntil || nowMs > body._windSoundUntil) {
            body._windSoundUntil = nowMs + 550;
            sfx("wind");
          }
        }
      }
    }

    for (let i = activeProjectiles.length - 1; i >= 0; i--) {
      const p = activeProjectiles[i];
      if (p.bombChargingMs > 0) {
        p.bombChargingMs -= dtMs;
        if (p.bombChargingMs <= 0) { detonateBomb(p); updateHUD(); continue; }
      }
      if (p.slamFreezeMs > 0) {
        p.slamFreezeMs -= dtMs;
        Matter.Body.setVelocity(p.body, { x: 0, y: 0 });
        if (p.slamFreezeMs <= 0) {
          p.slamActive = true;
          Matter.Body.setVelocity(p.body, { x: 0, y: 31 });
          sfx("slam");
        }
      }
      if (p.dashTimerMs > 0) {
        p.dashTimerMs -= dtMs;
        Matter.Body.applyForce(p.body, p.body.position, { x: 0, y: -p.body.mass * 0.00088 });
      }
      if (p.dashBoosted || p.slamActive || p.boomerangReversed) {
        p.afterimageTimer += dtMs;
        if (p.afterimageTimer >= 28) {
          p.afterimageTimer = 0;
          afterimages.push({ type: p.type, x: p.body.position.x, y: p.body.position.y, radius: p.radius, angle: p.body.angle, life: 0.24, maxLife: 0.24 });
        }
      }
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      if (m.dead) { meteors.splice(i, 1); continue; }
      const mp = m.body.position;
      spawnParticles(mp.x, mp.y, 1, ["#58e8d8", "#ff9933", "#ffe66d"], [15, 55], [4, 8], "circle");
      if (mp.y > GROUND_Y + 40) detonateMeteor(m);
    }

    if (engine) Matter.Engine.update(engine, dtMs);

    // Enemy ghost HP smoothing & OOB checks
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      if (e.hurtFlash > 0) e.hurtFlash = Math.max(0, e.hurtFlash - dtSec);
      if (e.ghostHp > e.hp) e.ghostHp = Math.max(e.hp, e.ghostHp - e.maxHp * 0.9 * realSec);
      const p = e.body.position;
      if (p.y > WORLD_H + 60 || p.x > WORLD_W + 160 || p.x < -160) defeatEnemy(e);
    }

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.dead) continue;
      const p = b.body.position;
      if (p.y > WORLD_H + 80 || p.x > WORLD_W + 200 || p.x < -200) {
        b.dead = true;
        Matter.Composite.remove(world, b.body);
      }
    }

    // Flight progression & ribbon trail
    if (state === "flying") {
      flightElapsedMs += dtMs;
      let anyMoving = blackholes.length > 0 || laserBeams.length > 0;
      let anyInBounds = blackholes.length > 0;

      for (let i = 0; i < activeProjectiles.length; i++) {
        const proj = activeProjectiles[i];
        const p = proj.body.position;
        const spd = Math.hypot(proj.body.velocity.x, proj.body.velocity.y);
        if (p.x > -100 && p.x < WORLD_W + 100 && p.y < WORLD_H + 60) anyInBounds = true;
        if (spd > 0.55 || proj.bombChargingMs > 0 || proj.slamFreezeMs > 0) anyMoving = true;

        proj.trailTimer += dtMs;
        if (proj.trailTimer >= 22 && spd > 2.0) {
          proj.trailTimer = 0;
          const meta = AMMO_META[proj.type === "miniSplit" ? "split" : proj.type] || AMMO_META.dash;
          trailPoints.push({ x: p.x, y: p.y, color: meta.accent, life: 0.75, maxLife: 0.75 });
          if (trailPoints.length > 52) trailPoints.shift();
        }
      }

      if (!anyInBounds && blackholes.length === 0) settleElapsedMs += dtMs * 2.2;
      else if (!anyMoving) settleElapsedMs += dtMs;
      else settleElapsedMs = 0;

      if (!canTriggerActiveSkill() && !airSkillCta.classList.contains("hidden")) updateHUD();

      if (settleElapsedMs >= 950 || (blackholes.length === 0 && flightElapsedMs >= AUTO_NEXT_TIMEOUT_MS)) {
        advanceToNextShot();
      }
    }

    // Win / Lose evaluation
    if (state !== "won" && state !== "lost") {
      if (getAliveEnemiesCount() === 0) {
        winDelayMs += rawDtMs;
        if (winDelayMs >= 900) triggerWin();
      } else if (state === "settling") {
        endCheckTimerMs += dtMs;
        const ultimatesActive = quakeRemainingMs > 0 || meteors.length > 0 || pendingMeteorDrops.length > 0 || blackholes.length > 0;
        let structuresMoving = ultimatesActive;
        if (!structuresMoving) {
          for (let i = 0; i < enemies.length; i++) {
            if (!enemies[i].dead && Math.hypot(enemies[i].body.velocity.x, enemies[i].body.velocity.y) > 0.6) {
              structuresMoving = true;
              break;
            }
          }
        }
        if ((!structuresMoving && endCheckTimerMs > 950) || (!ultimatesActive && endCheckTimerMs > 2800)) {
          triggerLose();
        }
      }
    }
  }

  function updateCamera(dtMs) {
    const dt = Math.min(0.05, dtMs / 1000);

    if (cam.mode === "overview") {
      cam.targetZoom = OVERVIEW_ZOOM;
      cam.targetX = WORLD_W / 2;
      cam.targetY = WORLD_H / 2;
    } else if (cam.mode === "auto") {
      if (cam.introMs > 0) {
        cam.introMs = Math.max(0, cam.introMs - dtMs);
        if (cam.introMs > 750) {
          cam.targetX = 1480; cam.targetY = 455; cam.targetZoom = 0.82;
        } else {
          cam.targetX = 760; cam.targetY = 445; cam.targetZoom = PLAY_ZOOM;
        }
      } else if (state === "flying" && activeProjectiles.length > 0) {
        const lead = activeProjectiles[0].body;
        // Velocity look-ahead so player sees targets ahead smoothly
        const lookAheadX = Math.max(-130, Math.min(280, lead.velocity.x * 16));
        cam.targetX = lead.position.x + lookAheadX;
        cam.targetY = Math.min(475, Math.max(335, lead.position.y + lead.velocity.y * 4));
        cam.targetZoom = 0.78;
      } else if (blackholes.length > 0) {
        cam.targetX = blackholes[0].x; cam.targetY = 440; cam.targetZoom = 0.82;
      } else if (meteors.length > 0 || quakeRemainingMs > 0) {
        cam.targetX = 1420; cam.targetY = 455; cam.targetZoom = 0.76;
      } else {
        cam.targetX = 760; cam.targetY = 445; cam.targetZoom = PLAY_ZOOM;
      }
    }

    const clampedTarget = clampCamera(cam.targetX, cam.targetY, cam.targetZoom);
    cam.targetX = clampedTarget.x;
    cam.targetY = clampedTarget.y;

    // Critically-damped spring integration (smooth, zero overshoot/jitter)
    const omega = cam.mode === "manual" ? 16 : 6.2;
    const f = 1 + 2 * dt * omega;
    const oo = omega * omega;
    const hoo = dt * oo;
    const hhoo = dt * hoo;
    const detInv = 1 / (f + hhoo);

    cam.x = (f * cam.x + dt * cam.vx + hhoo * cam.targetX) * detInv;
    cam.vx = (cam.vx + hoo * (cam.targetX - cam.x)) * detInv;

    cam.y = (f * cam.y + dt * cam.vy + hhoo * cam.targetY) * detInv;
    cam.vy = (cam.vy + hoo * (cam.targetY - cam.y)) * detInv;

    cam.zoom = (f * cam.zoom + dt * cam.vZoom + hhoo * cam.targetZoom) * detInv;
    cam.vZoom = (cam.vZoom + hoo * (cam.targetZoom - cam.zoom)) * detInv;

    const clampedNow = clampCamera(cam.x, cam.y, cam.zoom);
    cam.x = clampedNow.x;
    cam.y = clampedNow.y;
  }

  function updateVisualEffects(dtSec) {
    for (let i = trailPoints.length - 1; i >= 0; i--) {
      trailPoints[i].life -= dtSec;
      if (trailPoints[i].life <= 0) trailPoints.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dtSec;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      pt.vy += 470 * dtSec;
      pt.x += pt.vx * dtSec;
      pt.y += pt.vy * dtSec;
      pt.rot += pt.vrot * dtSec;
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dtSec;
      if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
      const t = 1 - sw.life / sw.maxLife;
      sw.r = 12 + (sw.maxR - 12) * (1 - Math.pow(1 - t, 3));
    }
    for (let i = laserBeams.length - 1; i >= 0; i--) {
      laserBeams[i].life -= dtSec;
      if (laserBeams[i].life <= 0) laserBeams.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dtSec;
      if (pop.life <= 0) { popups.splice(i, 1); continue; }
      pop.y += pop.vy * dtSec;
      pop.vy *= 0.94;
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dtSec;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
  }

  // ==================== RENDERING ====================
  function render() {
    ctx.save();
    ctx.translate(VIEW_W / 2, VIEW_H / 2);

    // Trauma-squared directional screen shake
    if (shakeTrauma > 0.01 || Math.abs(shakeKickX) > 0.2 || Math.abs(shakeKickY) > 0.2) {
      const mag = shakeTrauma * shakeTrauma * 22;
      const sx = (Math.random() - 0.5) * 2 * mag + shakeKickX;
      const sy = (Math.random() - 0.5) * 2 * mag + shakeKickY;
      ctx.translate(sx, sy);
    }

    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    drawWorldBackground();
    drawWindZones();
    drawPortals();
    drawLaunchPlatform();
    drawCrystalLauncherBack();
    drawTrajectoryPreview();
    drawRibbonTrail();

    for (let i = 0; i < springProps.length; i++) drawSpring(springProps[i]);
    for (let i = 0; i < blocks.length; i++) if (!blocks[i].dead) drawBlock(blocks[i]);
    for (let i = 0; i < tntProps.length; i++) if (!tntProps[i].dead) drawTNT(tntProps[i]);
    for (let i = 0; i < boulderProps.length; i++) if (!boulderProps[i].dead) drawBoulder(boulderProps[i]);
    for (let i = 0; i < enemies.length; i++) if (!enemies[i].dead) drawEnemy(enemies[i]);
    for (let i = 0; i < blackholes.length; i++) drawBlackhole(blackholes[i]);

    for (let i = 0; i < afterimages.length; i++) {
      const ai = afterimages[i];
      ctx.save();
      ctx.globalAlpha = (ai.life / ai.maxLife) * 0.42;
      drawHeroSprite(ai.type, ai.x, ai.y, ai.radius, ai.angle, false, 1, 1);
      ctx.restore();
    }

    // Seated hero with tension micro-tremor & squash-and-stretch
    if ((state === "ready" || state === "aiming") && currentAmmoType) {
      let px = state === "aiming" ? pullPos.x : ANCHOR_X;
      let py = state === "aiming" ? pullPos.y : ANCHOR_Y;
      let sx = 1;
      let sy = 1;
      let aimAngle = 0;
      if (state === "aiming") {
        const dx = ANCHOR_X - pullPos.x;
        const dy = ANCHOR_Y - pullPos.y;
        const ratio = Math.hypot(dx, dy) / MAX_PULL;
        aimAngle = Math.atan2(dy, dx);
        sx = 1 + ratio * 0.16;
        sy = 1 - ratio * 0.12;
        if (ratio > 0.72) {
          const jitter = (ratio - 0.72) * 8;
          px += (Math.random() - 0.5) * jitter;
          py += (Math.random() - 0.5) * jitter;
        }
      }
      const meta = AMMO_META[currentAmmoType] || AMMO_META.dash;
      drawHeroSprite(currentAmmoType, px, py, meta.radius, aimAngle, state === "aiming", sx, sy);
    }

    for (let i = 0; i < activeProjectiles.length; i++) {
      const p = activeProjectiles[i];
      let sx = 1;
      let sy = 1;
      if (p.bombChargingMs > 0) {
        const swell = 1 + (1 - p.bombChargingMs / 120) * 0.95;
        sx = swell;
        sy = swell;
      } else {
        const spd = Math.hypot(p.body.velocity.x, p.body.velocity.y);
        if (spd > 10) {
          const stretch = Math.min(0.22, (spd - 10) * 0.01);
          sx = 1 + stretch;
          sy = 1 - stretch * 0.65;
        }
      }
      drawHeroSprite(p.type, p.body.position.x, p.body.position.y, p.radius, p.body.angle, false, sx, sy, p);
    }

    for (let i = 0; i < meteors.length; i++) if (!meteors[i].dead) drawMeteor(meteors[i]);

    drawCrystalLauncherFront();
    drawLaserBeams();
    drawShockwaves();
    drawParticles();
    drawPopups();

    ctx.restore();

    // Soft impact screen flash overlay
    if (flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = flashAlpha;
      ctx.fillStyle = flashColor;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }
  }

  // ==================== 5 WORLD THEMES ====================
  function drawWorldBackground() {
    const theme = (currentLevel && currentLevel.theme) || "twilight";
    const pad = 260;

    if (theme === "cyber") {
      const sky = ctx.createLinearGradient(0, -pad, 0, GROUND_Y);
      sky.addColorStop(0, "#090b22"); sky.addColorStop(0.55, "#191246");
      sky.addColorStop(0.88, "#471868"); sky.addColorStop(1, "#8c247c");
      ctx.fillStyle = sky; ctx.fillRect(-pad, -pad, WORLD_W + pad * 2, GROUND_Y + pad);

      ctx.strokeStyle = "rgba(72, 234, 255, 0.14)"; ctx.lineWidth = 1.4;
      for (let gy = 480; gy < GROUND_Y; gy += 32) { ctx.beginPath(); ctx.moveTo(-pad, gy); ctx.lineTo(WORLD_W + pad, gy); ctx.stroke(); }
      for (let gx = -200; gx <= WORLD_W + 200; gx += 110) { ctx.beginPath(); ctx.moveTo(1100 + (gx - 1100) * 0.45, 480); ctx.lineTo(gx, GROUND_Y); ctx.stroke(); }

      const moonGrad = ctx.createLinearGradient(1680, 140, 1680, 270);
      moonGrad.addColorStop(0, "#6ef0ff"); moonGrad.addColorStop(1, "#ff4fa3");
      ctx.fillStyle = moonGrad; ctx.beginPath(); ctx.arc(1680, 205, 64, 0, Math.PI * 2); ctx.fill();

      for (let bx = 0; bx < WORLD_W; bx += 110) {
        const bh = 150 + ((bx * 37) % 160);
        const bw = 78 + ((bx * 13) % 28);
        ctx.fillStyle = (bx / 110) % 2 === 0 ? "#131030" : "#1c1442";
        ctx.fillRect(bx, GROUND_Y - bh, bw, bh);
        ctx.fillStyle = (bx / 110) % 3 === 0 ? "rgba(72, 234, 255, 0.45)" : "rgba(255, 87, 178, 0.42)";
        for (let wy = GROUND_Y - bh + 18; wy < GROUND_Y - 24; wy += 26) {
          for (let wx = bx + 12; wx < bx + bw - 14; wx += 20) if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 8, 11);
        }
      }

      const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H + pad);
      gGrad.addColorStop(0, "#1c1f4a"); gGrad.addColorStop(1, "#0b0a20");
      ctx.fillStyle = gGrad; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, WORLD_H - GROUND_Y + pad);
      ctx.fillStyle = "#48eaff"; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, 6);
    } else if (theme === "frost") {
      const sky = ctx.createLinearGradient(0, -pad, 0, GROUND_Y);
      sky.addColorStop(0, "#0b1a36"); sky.addColorStop(0.45, "#143d66");
      sky.addColorStop(0.8, "#297a99"); sky.addColorStop(1, "#8ee8f5");
      ctx.fillStyle = sky; ctx.fillRect(-pad, -pad, WORLD_W + pad * 2, GROUND_Y + pad);

      ctx.save();
      for (let r = 0; r < 2; r++) {
        ctx.strokeStyle = r === 0 ? "rgba(80, 255, 195, 0.25)" : "rgba(130, 170, 255, 0.22)";
        ctx.lineWidth = 42;
        ctx.beginPath();
        for (let ax = 0; ax <= WORLD_W; ax += 120) {
          const ay = 160 + r * 70 + Math.sin(ax * 0.004 + clockSec * 0.8 + r) * 45;
          if (ax === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
        }
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#22587d";
      ctx.beginPath(); ctx.moveTo(-pad, GROUND_Y);
      for (let mx = 0; mx <= WORLD_W + 200; mx += 260) { ctx.lineTo(mx, 480 + ((mx * 19) % 110)); ctx.lineTo(mx + 130, 620); }
      ctx.lineTo(WORLD_W + pad, GROUND_Y); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "rgba(240, 252, 255, 0.75)";
      for (let i = 0; i < ambientDots.length; i++) { ctx.beginPath(); ctx.arc(ambientDots[i].x, ambientDots[i].y, ambientDots[i].r, 0, Math.PI * 2); ctx.fill(); }

      const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H + pad);
      gGrad.addColorStop(0, "#7de3f7"); gGrad.addColorStop(0.25, "#3a8db5"); gGrad.addColorStop(1, "#193a59");
      ctx.fillStyle = gGrad; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, WORLD_H - GROUND_Y + pad);
      ctx.fillStyle = "#e0fbff"; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, 7);
    } else if (theme === "volcano") {
      const sky = ctx.createLinearGradient(0, -pad, 0, GROUND_Y);
      sky.addColorStop(0, "#1a0810"); sky.addColorStop(0.45, "#4d131a");
      sky.addColorStop(0.82, "#a8301b"); sky.addColorStop(1, "#f57b25");
      ctx.fillStyle = sky; ctx.fillRect(-pad, -pad, WORLD_W + pad * 2, GROUND_Y + pad);

      ctx.fillStyle = "#330f15";
      ctx.beginPath(); ctx.moveTo(-pad, GROUND_Y);
      ctx.lineTo(260, 500); ctx.lineTo(350, 500); ctx.lineTo(620, GROUND_Y);
      ctx.lineTo(980, 420); ctx.lineTo(1090, 420); ctx.lineTo(1420, GROUND_Y);
      ctx.lineTo(1700, 460); ctx.lineTo(1790, 460); ctx.lineTo(2120, GROUND_Y);
      ctx.lineTo(WORLD_W + pad, GROUND_Y); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = "#ff8524"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(1035, 424); ctx.quadraticCurveTo(1070, 540, 1020, 640); ctx.quadraticCurveTo(1000, 710, 1050, GROUND_Y); ctx.stroke();

      for (let i = 0; i < ambientDots.length; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255, 200, 80, 0.78)" : "rgba(255, 95, 40, 0.72)";
        ctx.beginPath(); ctx.arc(ambientDots[i].x, ambientDots[i].y, ambientDots[i].r, 0, Math.PI * 2); ctx.fill();
      }

      const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H + pad);
      gGrad.addColorStop(0, "#381c1e"); gGrad.addColorStop(1, "#14090b");
      ctx.fillStyle = gGrad; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, WORLD_H - GROUND_Y + pad);
      ctx.fillStyle = "#ff6a26"; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, 6);
    } else if (theme === "cosmos") {
      const sky = ctx.createLinearGradient(0, -pad, 0, GROUND_Y);
      sky.addColorStop(0, "#08061a"); sky.addColorStop(0.45, "#1f1247");
      sky.addColorStop(0.82, "#4d1d6b"); sky.addColorStop(1, "#2a2b6e");
      ctx.fillStyle = sky; ctx.fillRect(-pad, -pad, WORLD_W + pad * 2, GROUND_Y + pad);

      ctx.save();
      ctx.translate(1540, 210);
      const pGrad = ctx.createRadialGradient(-20, -20, 10, 0, 0, 74);
      pGrad.addColorStop(0, "#9bf2ff"); pGrad.addColorStop(0.6, "#6652d6"); pGrad.addColorStop(1, "#2b1961");
      ctx.fillStyle = pGrad; ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 220, 140, 0.65)"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, 0, 128, 26, -0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "rgba(255, 250, 230, 0.8)";
      for (let i = 0; i < ambientDots.length; i++) {
        const d = ambientDots[i];
        ctx.beginPath(); ctx.arc(d.x, d.y * 0.85, 1 + Math.sin(clockSec * 3 + d.phase) * 0.7, 0, Math.PI * 2); ctx.fill();
      }

      const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H + pad);
      gGrad.addColorStop(0, "#352866"); gGrad.addColorStop(1, "#120d29");
      ctx.fillStyle = gGrad; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, WORLD_H - GROUND_Y + pad);
      ctx.fillStyle = "#a385ff"; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, 6);
    } else {
      const sky = ctx.createLinearGradient(0, -pad, 0, GROUND_Y);
      sky.addColorStop(0, "#2d1a45"); sky.addColorStop(0.4, "#6f335e");
      sky.addColorStop(0.75, "#d86b59"); sky.addColorStop(1, "#fbd088");
      ctx.fillStyle = sky; ctx.fillRect(-pad, -pad, WORLD_W + pad * 2, GROUND_Y + pad);

      const sunHalo = ctx.createRadialGradient(1620, 260, 20, 1620, 260, 210);
      sunHalo.addColorStop(0, "rgba(255, 244, 196, 0.92)"); sunHalo.addColorStop(0.4, "rgba(255, 198, 118, 0.38)"); sunHalo.addColorStop(1, "rgba(255, 150, 90, 0)");
      ctx.fillStyle = sunHalo; ctx.beginPath(); ctx.arc(1620, 260, 210, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff1c2"; ctx.beginPath(); ctx.arc(1620, 260, 56, 0, Math.PI * 2); ctx.fill();

      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.scale, c.scale);
        ctx.fillStyle = "rgba(255, 224, 198, 0.32)";
        ctx.beginPath(); ctx.arc(-28, 6, 22, 0, Math.PI * 2); ctx.arc(0, -4, 30, 0, Math.PI * 2); ctx.arc(32, 6, 20, 0, Math.PI * 2);
        ctx.roundRect(-45, 6, 92, 20, 10); ctx.fill(); ctx.restore();
      }

      ctx.fillStyle = "#5b2d59";
      ctx.beginPath(); ctx.moveTo(-pad, GROUND_Y);
      ctx.quadraticCurveTo(320, 480, 680, 600); ctx.quadraticCurveTo(1120, 440, 1560, 590);
      ctx.quadraticCurveTo(1920, 470, WORLD_W + pad, 580); ctx.lineTo(WORLD_W + pad, GROUND_Y); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "#3f2449";
      ctx.beginPath(); ctx.moveTo(-pad, GROUND_Y);
      ctx.quadraticCurveTo(440, 590, 900, 670); ctx.quadraticCurveTo(1440, 580, 1940, 675); ctx.lineTo(WORLD_W + pad, GROUND_Y); ctx.closePath(); ctx.fill();

      const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H + pad);
      gGrad.addColorStop(0, "#2f8c7a"); gGrad.addColorStop(0.22, "#22655d"); gGrad.addColorStop(0.24, "#4b312d"); gGrad.addColorStop(1, "#2a1919");
      ctx.fillStyle = gGrad; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, WORLD_H - GROUND_Y + pad);
      ctx.fillStyle = "#52c7a7"; ctx.fillRect(-pad, GROUND_Y, WORLD_W + pad * 2, 7);
    }
  }

  function drawWindZones() {
    for (let i = 0; i < windProps.length; i++) {
      const w = windProps[i];
      const left = w.x - w.w / 2;
      const top = w.y - w.h / 2;
      ctx.save();
      const grad = ctx.createLinearGradient(w.x, top + w.h, w.x, top);
      grad.addColorStop(0, "rgba(120, 245, 255, 0.22)"); grad.addColorStop(0.6, "rgba(160, 250, 255, 0.12)"); grad.addColorStop(1, "rgba(160, 250, 255, 0)");
      ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(left, top, w.w, w.h, 16); ctx.fill();
      ctx.strokeStyle = "rgba(180, 252, 255, 0.52)"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
      for (let k = 0; k < 5; k++) {
        const sx = left + 18 + k * ((w.w - 36) / 4);
        const sy = top + w.h - ((clockSec * 170 + k * 65) % w.h);
        const len = Math.min(36, sy - top);
        if (len > 4) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.sin(clockSec * 5 + k) * 4, sy - len); ctx.stroke(); }
      }
      ctx.restore();
    }
  }

  function drawPortals() {
    for (let i = 0; i < portalProps.length; i++) {
      const p = portalProps[i];
      ctx.save();
      ctx.setLineDash([6, 10]); ctx.strokeStyle = "rgba(160, 220, 255, 0.24)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.targetX, p.targetY); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
      drawSinglePortal(p.x, p.y, p.radius, "#3ee4ff", "#a8f7ff", 1, p.pulse);
      drawSinglePortal(p.targetX, p.targetY, p.radius, "#ff9933", "#ffe49e", -1, p.pulse);
    }
  }

  function drawSinglePortal(cx, cy, r, mainColor, innerColor, dir, pulse) {
    ctx.save(); ctx.translate(cx, cy);
    const sc = 1 + pulse * 0.25; ctx.scale(sc, sc);
    const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.35);
    halo.addColorStop(0, innerColor); halo.addColorStop(0.55, mainColor); halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.rotate(clockSec * 3.2 * dir);
    ctx.strokeStyle = mainColor; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 1.65); ctx.stroke();
    ctx.strokeStyle = innerColor; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r * 0.55, Math.PI * 0.4, Math.PI * 1.8); ctx.stroke();
    ctx.restore();
  }

  function drawBlackhole(bh) {
    ctx.save(); ctx.translate(bh.x, bh.y);
    ctx.strokeStyle = "rgba(182, 107, 255, 0.35)"; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.arc(0, 0, bh.radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.rotate(bh.angle);
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 68);
    grad.addColorStop(0, "#05020d"); grad.addColorStop(0.42, "#190733"); grad.addColorStop(0.68, "#9b4dff"); grad.addColorStop(1, "rgba(72, 234, 255, 0)");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#04010a"; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLaserBeams() {
    for (let i = 0; i < laserBeams.length; i++) {
      const lb = laserBeams[i];
      const alpha = Math.max(0, lb.life / lb.maxLife);
      ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round";
      ctx.strokeStyle = "#ff4fd8"; ctx.lineWidth = 26 * alpha + 4; ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
      ctx.strokeStyle = "#48eaff"; ctx.lineWidth = 12 * alpha + 2; ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5 * alpha + 1; ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
      ctx.restore();
    }
  }

  function drawLaunchPlatform() {
    ctx.save();
    const pedGrad = ctx.createLinearGradient(170, 712, 170, 760);
    pedGrad.addColorStop(0, "#4a387a"); pedGrad.addColorStop(1, "#1e163b");
    ctx.fillStyle = pedGrad; ctx.strokeStyle = "#e0a443"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(168, 714, 184, 46, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f5c96b";
    for (let gx = 198; gx <= 322; gx += 31) {
      ctx.beginPath(); ctx.moveTo(gx, 728); ctx.lineTo(gx + 6, 737); ctx.lineTo(gx, 746); ctx.lineTo(gx - 6, 737); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawCrystalLauncherBack() {
    const px = state === "aiming" ? pullPos.x : ANCHOR_X;
    const py = state === "aiming" ? pullPos.y : ANCHOR_Y;
    const ratio = Math.hypot(ANCHOR_X - px, ANCHOR_Y - py) / MAX_PULL;
    wingOpen += (ratio - wingOpen) * 0.2;

    ctx.save();
    ctx.translate(ANCHOR_X + 24, 650); ctx.rotate(0.18 + wingOpen * 0.35);
    const wGrad = ctx.createLinearGradient(0, -60, 0, 40);
    wGrad.addColorStop(0, "#66e8ff"); wGrad.addColorStop(1, "#5c3ce0");
    ctx.fillStyle = wGrad; ctx.strokeStyle = "#d9fbff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(26, -38); ctx.lineTo(6, -68); ctx.lineTo(-10, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (state === "ready" || state === "aiming") {
      ctx.save();
      ctx.strokeStyle = ratio > 0.72 ? "#ff685c" : "#f5c96b";
      ctx.lineWidth = 6 - ratio * 1.8;
      ctx.beginPath(); ctx.moveTo(ANCHOR_X + 24, 610); ctx.lineTo(px, py); ctx.stroke();
      ctx.restore();
    }
  }

  function drawCrystalLauncherFront() {
    const px = state === "aiming" ? pullPos.x : ANCHOR_X;
    const py = state === "aiming" ? pullPos.y : ANCHOR_Y;
    const pullDist = Math.hypot(ANCHOR_X - px, ANCHOR_Y - py);
    const ratio = pullDist / MAX_PULL;

    ctx.save();
    if (state === "ready" || state === "aiming") {
      ctx.strokeStyle = ratio > 0.72 ? "#ff9885" : "#ffe69e";
      ctx.lineWidth = 6.5 - ratio * 2;
      ctx.beginPath(); ctx.moveTo(ANCHOR_X - 24, 612); ctx.lineTo(px, py); ctx.stroke();
      if (state === "aiming") {
        ctx.save(); ctx.translate(px, py); ctx.rotate(clockSec * 3);
        ctx.strokeStyle = "rgba(255, 240, 150, 0.85)"; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(ANCHOR_X - 22, 652); ctx.rotate(-0.18 - wingOpen * 0.35);
    const fGrad = ctx.createLinearGradient(0, -68, 0, 56);
    fGrad.addColorStop(0, "#b8f7ff"); fGrad.addColorStop(0.55, "#42c8f5"); fGrad.addColorStop(1, "#4c2bc2");
    ctx.fillStyle = fGrad; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(-28, -36); ctx.lineTo(-6, -70); ctx.lineTo(12, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    const coreY = 690 + Math.sin(clockSec * 3.5) * 3;
    ctx.fillStyle = "#f5c96b"; ctx.strokeStyle = "#fff9d6"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ANCHOR_X, coreY - 16); ctx.lineTo(ANCHOR_X + 12, coreY); ctx.lineTo(ANCHOR_X, coreY + 16); ctx.lineTo(ANCHOR_X - 12, coreY); ctx.closePath(); ctx.fill(); ctx.stroke();

    if (state === "aiming" && pullDist >= MIN_PULL) {
      const pct = Math.round(ratio * 100);
      ctx.fillStyle = "rgba(23, 19, 26, 0.88)"; ctx.strokeStyle = ratio > 0.75 ? "#f26457" : "#f5c96b"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(ANCHOR_X - 38, 548, 76, 26, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8f3e8"; ctx.font = "800 13px 'Microsoft JhengHei', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`蓄力 ${pct}%`, ANCHOR_X, 561);
    }
    ctx.restore();
  }

  function drawTrajectoryPreview() {
    if (state !== "aiming" || !currentAmmoType) return;
    const dx = ANCHOR_X - pullPos.x;
    const dy = ANCHOR_Y - pullPos.y;
    if (Math.hypot(dx, dy) < MIN_PULL) return;

    const meta = AMMO_META[currentAmmoType] || AMMO_META.dash;
    const gStep = 1 * 0.001 * FIXED_DT * FIXED_DT;
    const drag = 1 - meta.frictionAir;
    let sx = pullPos.x, sy = pullPos.y, vx = dx * LAUNCH_POWER, vy = dy * LAUNCH_POWER;

    ctx.save();
    for (let step = 1; step <= 54; step++) {
      vx *= drag; vy = (vy + gStep) * drag; sx += vx; sy += vy;
      if (sy > GROUND_Y) break;
      if (step % 2 === 0) {
        const pulse = 0.85 + Math.sin(clockSec * 7 - step * 0.35) * 0.2;
        const alpha = Math.max(0.16, 1 - step / 56);
        const radius = Math.max(2.4, (5.8 - step * 0.07) * pulse);
        ctx.fillStyle = `rgba(255, 243, 196, ${alpha.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRibbonTrail() {
    if (trailPoints.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 1; i < trailPoints.length; i++) {
      const p0 = trailPoints[i - 1];
      const p1 = trailPoints[i];
      const t = i / trailPoints.length;
      const alpha = Math.max(0, (p1.life / p1.maxLife) * t * 0.72);
      ctx.strokeStyle = p1.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(2, t * 14);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== HERO SPRITES (PNG PORTRAIT MEDALLION + FALLBACK) ====================
  function drawHeroSprite(type, x, y, r, angle, isAiming, scaleX, scaleY, projObj) {
    const key = type === "miniSplit" ? "split" : normalizeAmmoType(type);
    const meta = AMMO_META[key] || AMMO_META.dash;
    const asset = heroImages[key];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scaleX || 1, scaleY || 1);

    // Dynamic skill aura behind hero
    if (projObj && projObj.dashBoosted) {
      ctx.fillStyle = "#ff7033";
      ctx.beginPath(); ctx.moveTo(-r, -10); ctx.lineTo(-r - 34, 0); ctx.lineTo(-r, 10); ctx.closePath(); ctx.fill();
    }
    if (projObj && (projObj.bombChargingMs > 0 || projObj.slamFreezeMs > 0)) {
      ctx.shadowColor = meta.accent;
      ctx.shadowBlur = 22;
    }

    if (asset && asset.loaded) {
      // Crisp circular portrait medallion using generated PNG!
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "#18131d";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(asset.img, -r, -r, r * 2, r * 2);
      if (projObj && projObj.bombChargingMs > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.fillRect(-r, -r, r * 2, r * 2);
      }
      ctx.restore();

      // Crafted outer metallic rim
      ctx.strokeStyle = projObj && projObj.bombChargingMs > 0 ? "#ffffff" : meta.accent;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 0.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Safe vector fallback if PNG hasn't loaded yet
      ctx.fillStyle = meta.accent;
      ctx.strokeStyle = "#1b1420";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-5, -2, 3, 0, Math.PI * 2); ctx.arc(5, -2, 3, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // ==================== ENEMIES & OVERHEAD MINI HP BARS ====================
  function drawEnemy(enm) {
    const pos = enm.body.position;
    const s = enm.size;
    const hs = s / 2;
    const damaged = enm.hp < enm.maxHp * 0.99;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(enm.body.angle);

    if (enm.type === "golem") {
      ctx.fillStyle = enm.hurtFlash > 0 ? "#ff78b8" : "#6c748c";
      ctx.strokeStyle = "#232838"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(-hs, -hs + 3, s, s - 3, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9fa9c2"; ctx.beginPath(); ctx.arc(0, -4, hs + 1, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1d202e"; ctx.fillRect(-hs + 5, -4, s - 10, 8);
      ctx.fillStyle = "#ffbe3b"; ctx.fillRect(-9, -2, 5, 4); ctx.fillRect(4, -2, 5, 4);
    } else if (enm.type === "wizard") {
      ctx.fillStyle = enm.hurtFlash > 0 ? "#ff78b8" : "#5e36b5";
      ctx.strokeStyle = "#220f4f"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 2, hs - 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2c1669"; ctx.strokeStyle = "#ffd95a"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-hs - 4, -hs + 6); ctx.lineTo(0, -hs - 20); ctx.lineTo(hs + 4, -hs + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffe566"; ctx.beginPath(); ctx.arc(0, -hs - 3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-6, 1, 4.5, 0, Math.PI * 2); ctx.arc(6, 1, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#190c2b"; ctx.beginPath(); ctx.arc(-6, 1, 2.2, 0, Math.PI * 2); ctx.arc(6, 1, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (enm.type === "king") {
      ctx.fillStyle = "#b81d4e";
      ctx.beginPath(); ctx.moveTo(-hs - 4, -4); ctx.lineTo(hs + 4, -4); ctx.lineTo(hs + 8, hs + 2); ctx.lineTo(-hs - 8, hs + 2); ctx.closePath(); ctx.fill();
      const grad = ctx.createLinearGradient(-hs, -hs, hs, hs);
      grad.addColorStop(0, "#c26bff"); grad.addColorStop(1, "#571e96");
      ctx.fillStyle = enm.hurtFlash > 0 ? "#ff78b8" : grad; ctx.strokeStyle = "#261047"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.roundRect(-hs, -hs, s, s, 11); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd94a"; ctx.strokeStyle = "#6e4200"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-16, -hs + 2); ctx.lineTo(-18, -hs - 16); ctx.lineTo(-7, -hs - 6); ctx.lineTo(0, -hs - 20);
      ctx.lineTo(7, -hs - 6); ctx.lineTo(18, -hs - 16); ctx.lineTo(16, -hs + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ff2e7a"; ctx.beginPath(); ctx.arc(0, -hs - 6, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-9, -3, 6.5, 0, Math.PI * 2); ctx.arc(9, -3, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#190c2b"; ctx.beginPath(); ctx.arc(-9, -3, 3, 0, Math.PI * 2); ctx.arc(9, -3, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = "#d19cff"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-7, -hs + 3); ctx.lineTo(-11, -hs - 8); ctx.moveTo(7, -hs + 3); ctx.lineTo(11, -hs - 8); ctx.stroke();
      ctx.fillStyle = "#ffe570"; ctx.beginPath(); ctx.arc(-11, -hs - 9, 3, 0, Math.PI * 2); ctx.arc(11, -hs - 9, 3, 0, Math.PI * 2); ctx.fill();
      const grad = ctx.createLinearGradient(0, -hs, 0, hs);
      grad.addColorStop(0, "#b878ff"); grad.addColorStop(1, "#622da8");
      ctx.fillStyle = enm.hurtFlash > 0 ? "#ff78b8" : grad; ctx.strokeStyle = "#261047"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 2, hs, Math.PI, 0); ctx.lineTo(hs, hs); ctx.lineTo(-hs, hs); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-6, 0, 5.5, 0, Math.PI * 2); ctx.arc(6, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#190c2b"; ctx.beginPath(); ctx.arc(-6, 0, 2.5, 0, Math.PI * 2); ctx.arc(6, 0, 2.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Overhead dynamic HP bar with white ghost trail (always shown on Boss or any damaged enemy)
    if (enm.type === "king" || damaged) {
      const barW = enm.type === "king" ? 62 : 42;
      const barH = enm.type === "king" ? 7 : 5;
      const bx = pos.x - barW / 2;
      const by = pos.y - hs - (enm.type === "king" ? 32 : 18);
      const hpRatio = Math.max(0, enm.hp / enm.maxHp);
      const ghostRatio = Math.max(hpRatio, enm.ghostHp / enm.maxHp);

      ctx.save();
      ctx.fillStyle = "rgba(18, 12, 22, 0.86)";
      ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, barW + 3, barH + 3, 4); ctx.fill();
      ctx.fillStyle = "#fff4d6";
      ctx.beginPath(); ctx.roundRect(bx, by, barW * ghostRatio, barH, 3); ctx.fill();
      ctx.fillStyle = hpRatio > 0.45 ? "#f26457" : "#f5c96b";
      ctx.beginPath(); ctx.roundRect(bx, by, barW * hpRatio, barH, 3); ctx.fill();
      ctx.restore();
    }
  }

  function drawTNT(tnt) {
    const pos = tnt.body.position;
    const s = tnt.size; const hs = s / 2;
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(tnt.body.angle);
    ctx.fillStyle = "#d92b2b"; ctx.strokeStyle = "#3b0909"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-hs, -hs, s, s, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd633"; ctx.fillRect(-hs + 2, -8, s - 4, 16);
    ctx.fillStyle = "#2b0909"; ctx.font = "900 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("TNT", 0, 0.5);
    ctx.restore();
  }

  function drawSpring(spr) {
    const pos = spr.body.position; const hw = spr.w / 2; const hh = spr.h / 2;
    const bounceOffset = spr.animTimer > 0 ? Math.sin((spr.animTimer / 0.28) * Math.PI) * 8 : 0;
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(spr.angle);
    ctx.fillStyle = "#2b3248"; ctx.fillRect(-hw + 6, hh - 5, spr.w - 12, 6);
    ctx.strokeStyle = "#8affdf"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-hw + 14, hh - 4); ctx.lineTo(-hw + 22, -hh - bounceOffset + 4); ctx.lineTo(0, hh - 4); ctx.lineTo(hw - 22, -hh - bounceOffset + 4); ctx.lineTo(hw - 14, hh - 4); ctx.stroke();
    ctx.fillStyle = "#3ef2a8"; ctx.strokeStyle = "#0b3d2c"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-hw, -hh - bounceOffset, spr.w, 9, 4); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBoulder(bld) {
    const pos = bld.body.position; const r = bld.radius;
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(bld.body.angle);
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r);
    grad.addColorStop(0, "#a8b2c7"); grad.addColorStop(0.65, "#5c6478"); grad.addColorStop(1, "#323745");
    ctx.fillStyle = grad; ctx.strokeStyle = "#1f232e"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawMeteor(m) {
    const pos = m.body.position;
    ctx.save(); ctx.translate(pos.x, pos.y);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, m.radius + 6);
    grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.45, "#ffe066"); grad.addColorStop(0.8, "#58e8d8"); grad.addColorStop(1, "rgba(88, 232, 216, 0)");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, m.radius + 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBlock(blk) {
    const pos = blk.body.position; const hw = blk.w / 2; const hh = blk.h / 2;
    const hpRatio = blk.hp / blk.maxHp;
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(blk.body.angle);
    if (blk.material === "wood") {
      const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, "#e2a257"); grad.addColorStop(1, "#b46d2c");
      ctx.fillStyle = grad; ctx.strokeStyle = "#5c3312"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-hw, -hh, blk.w, blk.h, 3); ctx.fill(); ctx.stroke();
    } else if (blk.material === "ice") {
      ctx.fillStyle = "rgba(145, 245, 255, 0.78)"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(-hw, -hh, blk.w, blk.h, 4); ctx.fill(); ctx.stroke();
    } else if (blk.material === "glass") {
      ctx.fillStyle = "rgba(130, 232, 255, 0.56)"; ctx.strokeStyle = "#c8f8ff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-hw, -hh, blk.w, blk.h, 3); ctx.fill(); ctx.stroke();
    } else {
      const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, "#97a1b8"); grad.addColorStop(1, "#626b80");
      ctx.fillStyle = grad; ctx.strokeStyle = "#323847"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(-hw, -hh, blk.w, blk.h, 4); ctx.fill(); ctx.stroke();
    }
    if (hpRatio < 0.72) {
      ctx.strokeStyle = blk.material === "glass" || blk.material === "ice" ? "rgba(255,255,255,0.9)" : "rgba(32,18,12,0.75)";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-hw * 0.4, -hh * 0.3); ctx.lineTo(0, 0); ctx.lineTo(hw * 0.35, hh * 0.35); ctx.stroke();
    }
    ctx.restore();
  }

  function drawShockwaves() {
    ctx.save();
    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color; ctx.globalAlpha = alpha; ctx.lineWidth = 6 * alpha + 2;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot); ctx.fillStyle = pt.color;
      if (pt.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2); ctx.fill(); }
      else if (pt.shape === "shard") { ctx.beginPath(); ctx.moveTo(0, -pt.size); ctx.lineTo(pt.size * 0.6, pt.size * 0.6); ctx.lineTo(-pt.size * 0.6, pt.size * 0.4); ctx.closePath(); ctx.fill(); }
      else if (pt.shape === "star") {
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5 - Math.PI / 2; const b = a + Math.PI / 5;
          ctx.lineTo(Math.cos(a) * pt.size, Math.sin(a) * pt.size); ctx.lineTo(Math.cos(b) * pt.size * 0.45, Math.sin(b) * pt.size * 0.45);
        }
        ctx.closePath(); ctx.fill();
      } else { ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.65); }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPopups() {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(pop.x, pop.y); ctx.scale(pop.scale, pop.scale);
      ctx.font = "900 24px 'Microsoft JhengHei', sans-serif";
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(21, 16, 24, 0.92)"; ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // ==================== INPUT & CAMERA CONTROLS (DESKTOP + MOBILE TOUCH + PINCH) ====================
  canvas.addEventListener("pointerdown", (e) => {
    if (!titleDismissed) return;
    sfx("unlock");
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-zoom on touch screens
    if (activeTouches.size === 2) {
      if (isAimDragging) {
        isAimDragging = false;
        pullPos = { x: ANCHOR_X, y: ANCHOR_Y };
        state = "ready";
      }
      isPanDragging = false;
      activePointerId = null;
      const pts = Array.from(activeTouches.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      return;
    }

    const wpt = clientToWorld(e.clientX, e.clientY);

    if (state === "flying" && canTriggerActiveSkill()) { activateMidAirSkill(); return; }

    if (state === "ready" && currentAmmoType) {
      const grabR = e.pointerType === "touch" ? 145 : GRAB_RADIUS;
      if (Math.hypot(wpt.x - ANCHOR_X, wpt.y - ANCHOR_Y) <= grabR) {
        cam.introMs = 0;
        isAimDragging = true;
        activePointerId = e.pointerId;
        state = "aiming";
        canvas.classList.add("dragging");
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        const clamped = clampPull(wpt.x, wpt.y);
        pullPos = { x: clamped.x, y: clamped.y };
        return;
      }
    }

    cam.introMs = 0;
    isPanDragging = true;
    activePointerId = e.pointerId;
    panLastClient = { x: e.clientX, y: e.clientY };
    panMovedDist = 0;
    canvas.classList.add("dragging");
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  canvas.addEventListener("pointermove", (e) => {
    if (activeTouches.has(e.pointerId)) {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch-to-zoom handler
    if (activeTouches.size === 2) {
      const pts = Array.from(activeTouches.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 10) {
        const scaleDelta = (dist - lastPinchDist) * 0.0025;
        cam.introMs = 0;
        cam.targetZoom = Math.max(OVERVIEW_ZOOM, Math.min(1.12, cam.targetZoom + scaleDelta));
        cam.mode = cam.targetZoom <= OVERVIEW_ZOOM + 0.015 ? "overview" : "manual";
        updateCameraButton();
      }
      lastPinchDist = dist;
      return;
    }

    if (e.pointerId !== activePointerId) return;
    if (isAimDragging) {
      const wpt = clientToWorld(e.clientX, e.clientY);
      const clamped = clampPull(wpt.x, wpt.y);
      pullPos = { x: clamped.x, y: clamped.y };
      const now = performance.now();
      if (now - lastStretchTick > 95 && clamped.dist > MIN_PULL) {
        lastStretchTick = now;
        sfx("stretch", clamped.dist / MAX_PULL);
      }
    } else if (isPanDragging) {
      const dx = e.clientX - panLastClient.x;
      const dy = e.clientY - panLastClient.y;
      panLastClient = { x: e.clientX, y: e.clientY };
      panMovedDist += Math.hypot(dx, dy);
      if (panMovedDist > 6) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = VIEW_W / rect.width;
        cam.mode = "manual";
        cam.targetX -= (dx * scaleX) / cam.zoom;
        cam.targetY -= (dy * scaleX) / cam.zoom;
        updateCameraButton();
      }
    }
  });

  function endPointer(e) {
    if (e) activeTouches.delete(e.pointerId);
    if (activeTouches.size < 2) lastPinchDist = 0;
    if (e && e.pointerId !== activePointerId) return;
    if (isAimDragging) {
      isAimDragging = false;
      activePointerId = null;
      canvas.classList.remove("dragging");
      fireCurrentProjectile();
    } else if (isPanDragging) {
      isPanDragging = false;
      activePointerId = null;
      canvas.classList.remove("dragging");
    }
  }

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", (e) => {
    if (e) activeTouches.delete(e.pointerId);
    lastPinchDist = 0;
    if (isAimDragging) { isAimDragging = false; pullPos = { x: ANCHOR_X, y: ANCHOR_Y }; state = "ready"; }
    isPanDragging = false; activePointerId = null; canvas.classList.remove("dragging");
  });

  // iOS Safari first-touch audio unlock
  window.addEventListener("touchstart", () => { sfx("unlock"); }, { once: true, passive: true });

  canvas.addEventListener("wheel", (e) => {
    if (!titleDismissed) return;
    e.preventDefault();
    cam.introMs = 0;
    const delta = e.deltaY > 0 ? -0.07 : 0.07;
    cam.targetZoom = Math.max(OVERVIEW_ZOOM, Math.min(1.12, cam.targetZoom + delta));
    cam.mode = cam.targetZoom <= OVERVIEW_ZOOM + 0.015 ? "overview" : "manual";
    updateCameraButton();
  }, { passive: false });

  airSkillCta.addEventListener("click", (e) => { e.stopPropagation(); sfx("unlock"); activateMidAirSkill(); });

  window.addEventListener("keydown", (e) => {
    if (!titleDismissed) {
      if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        playUiClick();
        dismissTitleScreen();
      }
      return;
    }
    if (e.code === "Space") {
      if (state === "flying") { e.preventDefault(); sfx("unlock"); activateMidAirSkill(); }
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault(); playUiClick(); loadLevel(currentLevelIndex);
    } else if (e.key === "n" || e.key === "N") {
      if (state === "flying") { e.preventDefault(); playUiClick(); advanceToNextShot(); }
    } else if (e.key === "q" || e.key === "Q") {
      e.preventDefault(); playUiClick(); triggerUltQuake();
    } else if (e.key === "e" || e.key === "E") {
      e.preventDefault(); playUiClick(); triggerUltMeteor();
    } else if (e.key === "c" || e.key === "C") {
      e.preventDefault(); playUiClick(); setCameraOverview(cam.mode !== "overview");
    } else if (e.key === "h" || e.key === "H") {
      e.preventDefault(); playUiClick(); focusLauncherCamera(true);
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault(); playUiClick();
      if (mapModal.classList.contains("hidden")) openMapModal(); else hideMapModal();
    } else if (e.key === "Escape") {
      hideMapModal();
    } else if (e.key >= "1" && e.key <= "9" && mapModal.classList.contains("hidden") && resultModal.classList.contains("hidden")) {
      const slot = Number(e.key) - 1;
      if (slot >= 1) switchHeroToSlot(slot);
    }
  });

  // Title Screen & HUD buttons (all wired to SFX.uiClick!)
  btnStartPlay.addEventListener("click", () => {
    playUiClick();
    dismissTitleScreen();
    loadLevel(getContinueLevelIndex());
  });
  btnStartMap.addEventListener("click", () => {
    playUiClick();
    dismissTitleScreen();
    openMapModal();
  });

  btnOpenMap.addEventListener("click", () => { playUiClick(); openMapModal(); });
  btnCloseMap.addEventListener("click", () => { playUiClick(); hideMapModal(); });
  btnPrevLvl.addEventListener("click", () => { playUiClick(); loadLevel(currentLevelIndex - 1); });
  btnNextLvl.addEventListener("click", () => { playUiClick(); loadLevel(currentLevelIndex + 1); });
  btnCamHome.addEventListener("click", () => { playUiClick(); focusLauncherCamera(true); });
  btnCamToggle.addEventListener("click", () => { playUiClick(); setCameraOverview(cam.mode !== "overview"); });
  btnRestart.addEventListener("click", () => { playUiClick(); loadLevel(currentLevelIndex); });
  btnNextShot.addEventListener("click", () => { playUiClick(); advanceToNextShot(); });
  btnMute.addEventListener("click", () => { sfx("unlock"); sfx("toggleMute"); if (!window.SFX?.muted) sfx("uiClick"); updateHUD(); });
  btnUltQuake.addEventListener("click", () => { playUiClick(); triggerUltQuake(); });
  btnUltMeteor.addEventListener("click", () => { playUiClick(); triggerUltMeteor(); });

  btnModalRetry.addEventListener("click", () => { playUiClick(); loadLevel(currentLevelIndex); });
  btnModalMap.addEventListener("click", () => { playUiClick(); hideResultModal(); openMapModal(); });
  btnModalNext.addEventListener("click", () => { playUiClick(); loadLevel(currentLevelIndex + 1); });

  if (btnDismissRotate && rotateOverlay) {
    btnDismissRotate.addEventListener("click", () => {
      playUiClick();
      rotateOverlay.classList.add("dismissed");
    });
  }

  // Register PWA Service Worker safely on http/https only (never errors on file://)
  if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  window.addEventListener("resize", setupCanvasResolution);

  // Main animation loop
  let lastFrameTime = performance.now();
  let accumulator = 0;

  function loop(now) {
    const rawDt = Math.min(50, Math.max(0, now - lastFrameTime));
    lastFrameTime = now;
    accumulator += rawDt;

    while (accumulator >= FIXED_DT) {
      stepGame(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    render();
    requestAnimationFrame(loop);
  }

  setupCanvasResolution();
  initTitleScreen();
  loadLevel(getContinueLevelIndex());
  requestAnimationFrame(loop);
})();
