(function () {
  'use strict';

  // v3.0 Large World Coordinate System:
  // World: 2200 x 860 | Ground top: y = 760 | Launcher anchor: (260, 620)
  // Structures span x = 850 .. 2050 with exact bottom-up stacking so all 50 levels
  // stand rock-solid with zero overlap and zero self-collapse.

  var G = 760;

  window.WORLD_META = [
    {
      id: 'twilight',
      name: '🌅 暮光森林谷',
      range: [1, 10],
      desc: '木屋、能量桶與彈跳墊初體驗，迎戰暮光森林怪獸軍團！'
    },
    {
      id: 'cyber',
      name: '🌃 霓虹賽博城',
      range: [11, 20],
      desc: '玻璃高塔、迴旋偷襲與空間傳送門交織的霓虹立體戰場！'
    },
    {
      id: 'frost',
      name: '❄️ 極光冰晶原',
      range: [21, 30],
      desc: '寒冰企鵝脆化堅硬石牆，乘著上升氣流飛越冰原防線！'
    },
    {
      id: 'volcano',
      name: '🌋 火山熔岩堡',
      range: [31, 40],
      desc: '黑洞水母席捲重裝要塞，引爆熔岩滾石與多重 TNT 連鎖！'
    },
    {
      id: 'cosmos',
      name: '🌌 星際浮空要塞',
      range: [41, 50],
      desc: '八大英雄全員集結，彩虹雷射貫穿終極星際大帝神殿！'
    }
  ];

  // --- Enemy factory ---
  function makeEnemy(type, x, surfaceY, hpOverride) {
    var cfg = {
      slime:  { size: 38, hp: 16 },
      wizard: { size: 38, hp: 20 },
      golem:  { size: 40, hp: 26 },
      king:   { size: 50, hp: 42 }
    }[type] || { size: 38, hp: 18 };
    return {
      x: x,
      y: surfaceY - cfg.size / 2,
      size: cfg.size,
      hp: hpOverride != null ? hpOverride : cfg.hp,
      type: type
    };
  }

  // --- Prop factories ---
  function addTnt(props, x, surfaceY) {
    props.push({ type: 'tnt', x: x, y: surfaceY - 20, size: 40 });
  }

  function addSpring(props, x, power, angle) {
    props.push({ type: 'spring', x: x, y: G - 9, w: 76, h: 18, power: power || 20, angle: angle || 0 });
  }

  function addBoulder(props, x, surfaceY) {
    props.push({ type: 'boulder', x: x, y: surfaceY - 24, radius: 24 });
  }

  function addPortal(props, pairId, x, y, targetX, targetY) {
    props.push({ type: 'portal', pairId: pairId, x: x, y: y, targetX: targetX, targetY: targetY, radius: 34 });
  }

  function addWind(props, x, y, w, h, forceY) {
    props.push({ type: 'wind', x: x, y: y, w: w || 120, h: h || 280, forceY: forceY || -0.0022 });
  }

  // --- Modular Exact Bottom-Up Structural Builders ---

  // Single wooden/stone pedestal topped with TNT
  function addTntPost(blocks, props, x, h, mat) {
    var w = 32;
    blocks.push({ x: x, y: G - h / 2, w: w, h: h, material: mat || 'wood', angle: 0 });
    addTnt(props, x, G - h);
  }

  // Thick defensive shield wall (1-3 stacked blocks)
  function addShieldWall(blocks, x, tiers, mat) {
    var curY = G;
    var heights = [130, 110, 80];
    var widths = [44, 38, 34];
    for (var i = 0; i < tiers; i++) {
      var h = heights[i] || 80;
      var w = widths[i] || 34;
      blocks.push({ x: x, y: curY - h / 2, w: w, h: h, material: mat || 'stone', angle: 0 });
      curY -= h;
    }
    return curY;
  }

  // 1-to-3 story rectangular tower with exact stacking; returns roof top Y and beam width
  function addTower(blocks, enemies, props, opts) {
    var cx = opts.cx;
    var floors = opts.floors || 2;
    var span = opts.span || 128; // distance between pillar centers
    var curY = opts.baseY != null ? opts.baseY : G;
    var lastBeamW = span + 54;

    for (var f = 0; f < floors; f++) {
      var fh = (opts.heights && opts.heights[f]) || (f === 0 ? 110 : 94);
      var pw = f === 0 ? 24 : 20;
      var bh = 20;
      var curSpan = span - f * 18;
      var matL = (opts.matL && opts.matL[f]) || opts.mat || 'wood';
      var matR = (opts.matR && opts.matR[f]) || opts.mat || 'wood';
      var matB = (opts.matB && opts.matB[f]) || (matL === 'stone' && matR === 'stone' ? 'stone' : 'wood');

      blocks.push({ x: cx - curSpan / 2, y: curY - fh / 2, w: pw, h: fh, material: matL, angle: 0 });
      blocks.push({ x: cx + curSpan / 2, y: curY - fh / 2, w: pw, h: fh, material: matR, angle: 0 });

      // Interior occupant on floor f
      var occ = opts.occupants && opts.occupants[f];
      if (occ === 'tnt') {
        addTnt(props, cx, curY);
      } else if (occ) {
        enemies.push(makeEnemy(occ, cx, curY));
      }

      var beamW = curSpan + pw + 26;
      blocks.push({ x: cx, y: curY - fh - bh / 2, w: beamW, h: bh, material: matB, angle: 0 });
      curY = curY - fh - bh;
      lastBeamW = beamW;
    }

    // Optional roof item
    if (opts.roof === 'boulder') {
      addBoulder(props, cx, curY);
    } else if (opts.roof === 'tnt') {
      addTnt(props, cx, curY);
    } else if (opts.roof === 'cap') {
      blocks.push({ x: cx, y: curY - 16, w: 48, h: 32, material: opts.capMat || 'wood', angle: 0 });
      curY -= 32;
    } else if (opts.roof === 'twinCaps') {
      var off = Math.min(44, lastBeamW / 2 - 22);
      blocks.push({ x: cx - off, y: curY - 16, w: 28, h: 32, material: opts.capMat || 'stone', angle: 0 });
      blocks.push({ x: cx + off, y: curY - 16, w: 28, h: 32, material: opts.capMat || 'stone', angle: 0 });
      curY -= 32;
    } else if (opts.roof && opts.roof !== 'none') {
      enemies.push(makeEnemy(opts.roof, cx, curY));
    }

    return { topY: curY, beamW: lastBeamW, firstFloorTopY: (opts.baseY != null ? opts.baseY : G) - ((opts.heights && opts.heights[0]) || 110) - 20 };
  }

  // Twin-bay wide fortress (3 pillars + 2 non-overlapping lintels + 2nd floor throne room)
  function addFortress(blocks, enemies, props, opts) {
    var cx = opts.cx;
    var baySpan = opts.baySpan || 124;
    var h1 = opts.h1 || 120;
    var bh1 = 22;
    var baseMat = opts.baseMat || 'stone';
    var upperMat = opts.upperMat || 'wood';
    var sideMat = opts.sideMat || 'glass';

    // 3 ground pillars
    blocks.push({ x: cx - baySpan, y: G - h1 / 2, w: 26, h: h1, material: baseMat, angle: 0 });
    blocks.push({ x: cx,           y: G - h1 / 2, w: 32, h: h1, material: baseMat, angle: 0 });
    blocks.push({ x: cx + baySpan, y: G - h1 / 2, w: 26, h: h1, material: baseMat, angle: 0 });

    // Twin lintels with 2px gap at cx
    var lintelW = baySpan + 12;
    var lintelY = G - h1 - bh1 / 2;
    blocks.push({ x: cx - lintelW / 2 - 1, y: lintelY, w: lintelW, h: bh1, material: baseMat, angle: 0 });
    blocks.push({ x: cx + lintelW / 2 + 1, y: lintelY, w: lintelW, h: bh1, material: baseMat, angle: 0 });

    var floor2Y = G - h1 - bh1;

    // Ground bay occupants
    if (opts.leftBay === 'tnt') addTnt(props, cx - baySpan / 2, G);
    else if (opts.leftBay) enemies.push(makeEnemy(opts.leftBay, cx - baySpan / 2, G));

    if (opts.rightBay === 'tnt') addTnt(props, cx + baySpan / 2, G);
    else if (opts.rightBay) enemies.push(makeEnemy(opts.rightBay, cx + baySpan / 2, G));

    // 2nd floor chamber
    var h2 = opts.h2 || 100;
    var bh2 = 20;
    var uSpan = opts.upperSpan || 148;
    blocks.push({ x: cx - uSpan / 2, y: floor2Y - h2 / 2, w: 22, h: h2, material: upperMat, angle: 0 });
    blocks.push({ x: cx + uSpan / 2, y: floor2Y - h2 / 2, w: 22, h: h2, material: upperMat, angle: 0 });

    // Optional flanking glass columns
    if (opts.flanks) {
      blocks.push({ x: cx - baySpan + 4, y: floor2Y - 34, w: 20, h: 68, material: sideMat, angle: 0 });
      blocks.push({ x: cx + baySpan - 4, y: floor2Y - 34, w: 20, h: 68, material: sideMat, angle: 0 });
    }

    // 2nd floor occupant (centered cleanly across twin lintels)
    if (opts.upper === 'tnt') addTnt(props, cx, floor2Y);
    else if (opts.upper) enemies.push(makeEnemy(opts.upper, cx, floor2Y, opts.upperHp));

    blocks.push({ x: cx, y: floor2Y - h2 - bh2 / 2, w: uSpan + 46, h: bh2, material: upperMat, angle: 0 });
    var roofY = floor2Y - h2 - bh2;

    if (opts.roof === 'boulder') {
      addBoulder(props, cx, roofY);
    } else if (opts.roof === 'battlements') {
      blocks.push({ x: cx - 56, y: roofY - 18, w: 30, h: 36, material: baseMat, angle: 0 });
      blocks.push({ x: cx,      y: roofY - 18, w: 40, h: 36, material: sideMat, angle: 0 });
      blocks.push({ x: cx + 56, y: roofY - 18, w: 30, h: 36, material: baseMat, angle: 0 });
    } else if (opts.roof === 'tnt') {
      addTnt(props, cx, roofY);
    }
    return roofY;
  }

  // Grand 3-bay Boss Citadel for levels 10, 20, 30, 40, 50
  function addBossCitadel(blocks, enemies, props, cx, theme, kingHp) {
    var baseMat = theme === 'twilight' ? 'wood' : 'stone';
    var upperMat = theme === 'cyber' ? 'glass' : 'wood';
    var h1 = 124;
    var bh1 = 22;

    // 4 ground pillars at cx - 180, cx - 60, cx + 60, cx + 180
    blocks.push({ x: cx - 180, y: G - h1 / 2, w: 26, h: h1, material: baseMat, angle: 0 });
    blocks.push({ x: cx - 60,  y: G - h1 / 2, w: 28, h: h1, material: baseMat, angle: 0 });
    blocks.push({ x: cx + 60,  y: G - h1 / 2, w: 28, h: h1, material: baseMat, angle: 0 });
    blocks.push({ x: cx + 180, y: G - h1 / 2, w: 26, h: h1, material: baseMat, angle: 0 });

    // 3 non-overlapping lintels (2px gaps at cx - 60 and cx + 60)
    var lintelY = G - h1 - bh1 / 2;
    blocks.push({ x: cx - 127, y: lintelY, w: 132, h: bh1, material: baseMat, angle: 0 }); // cx-193..cx-61
    blocks.push({ x: cx,       y: lintelY, w: 118, h: bh1, material: baseMat, angle: 0 }); // cx-59..cx+59
    blocks.push({ x: cx + 127, y: lintelY, w: 132, h: bh1, material: baseMat, angle: 0 }); // cx+61..cx+193

    var floor2Y = G - h1 - bh1;

    // Ground bays: TNT left & right, tough guard center
    addTnt(props, cx - 120, G);
    enemies.push(makeEnemy(theme === 'twilight' ? 'slime' : 'golem', cx, G));
    addTnt(props, cx + 120, G);

    // 2nd floor throne room + outer glass towers
    var h2 = 104;
    var bh2 = 22;
    blocks.push({ x: cx - 166, y: floor2Y - 45, w: 20, h: 90, material: 'glass', angle: 0 });
    blocks.push({ x: cx + 166, y: floor2Y - 45, w: 20, h: 90, material: 'glass', angle: 0 });
    // Inner pillars cleanly on left/right lintels (cx-79 -> cx-91..cx-67; cx+79 -> cx+67..cx+91)
    blocks.push({ x: cx - 79, y: floor2Y - h2 / 2, w: 24, h: h2, material: upperMat, angle: 0 });
    blocks.push({ x: cx + 79, y: floor2Y - h2 / 2, w: 24, h: h2, material: upperMat, angle: 0 });

    // Balcony guards + King Boss in center
    enemies.push(makeEnemy('wizard', cx - 122, floor2Y));
    enemies.push(makeEnemy('king', cx, floor2Y, kingHp));
    enemies.push(makeEnemy('wizard', cx + 122, floor2Y));

    blocks.push({ x: cx, y: floor2Y - h2 - bh2 / 2, w: 204, h: bh2, material: 'wood', angle: 0 });
    var floor3Y = floor2Y - h2 - bh2;

    // 3rd floor Royal Spire + Boulder
    blocks.push({ x: cx - 50, y: floor3Y - 20, w: 28, h: 40, material: 'stone', angle: 0 });
    blocks.push({ x: cx + 50, y: floor3Y - 20, w: 28, h: 40, material: 'stone', angle: 0 });
    blocks.push({ x: cx,      y: floor3Y - 49, w: 138, h: 18, material: 'wood', angle: 0 });
    addBoulder(props, cx, floor3Y - 58);
  }

  // --- 50 Handcrafted Level Definitions across 5 Worlds ---
  // Archetypes:
  // 0: cottageTnt     - Front TNT post + 2-story house + rear watchtower
  // 1: twinBridge     - Twin towers connected by bridge with TNT/monster + spring
  // 2: boulderCliff   - High boulder tower + multi-story bunker + basement TNT
  // 3: shieldBackstab - Thick front stone shield + fragile rear glass bunker + rear TNT depot
  // 4: portalStrike   - Tall wall + portal pair teleporting behind enemy lines!
  // 5: windValley     - Updraft wind valley lifting shots onto towering high fortresses
  // 6: tripleSpread   - 3 distinct structures across the 2200px wide battlefield
  // 7: fortressDual   - Front outpost/spring + wide 2-bay stone/wood fortress
  // 8: canyonCombo    - Twin springs + boulder + portal + fortress chaos
  // 9: bossCitadel    - Epic World Boss 3-bay citadel + front bastion + creative props

  var SPECS = [
    // ==================== WORLD 1: 🌅 暮光森林谷 (1-10) ====================
    {
      id: 1, theme: 'twilight', arch: 0,
      name: '第 1 關｜暮光木屋試身手',
      hint: '發射火焰流星狐後，半空點擊或按空白鍵發動「渦輪衝刺」，撞爆能量桶引發連鎖！',
      ammo: ['dash', 'split', 'bomb'],
      m1: 'wood', m2: 'glass', e1: 'slime', e2: 'slime', e3: 'slime'
    },
    {
      id: 2, theme: 'twilight', arch: 1,
      name: '第 2 關｜星靈分裂雙木亭',
      hint: '讓雷電三色星靈在半空分裂成 3 顆，橫掃雙木亭與中橋能量桶！',
      ammo: ['split', 'dash', 'bomb'],
      m1: 'wood', m2: 'glass', e1: 'slime', e2: 'slime', e3: 'wizard'
    },
    {
      id: 3, theme: 'twilight', arch: 2,
      name: '第 3 關｜鐵鎚龜砸落巨石',
      hint: '黃金鐵鎚龜飛到高台正上方時點擊下砸，把巨石球連同木塔一次壓碎！',
      ammo: ['slam', 'dash', 'split', 'bomb'],
      m1: 'wood', m2: 'stone', e1: 'slime', e2: 'golem', e3: 'slime'
    },
    {
      id: 4, theme: 'twilight', arch: 3,
      name: '第 4 關｜風刃飛龍繞背偷襲',
      hint: '前方有厚石牆！讓翡翠風刃飛龍飛越上方再點擊急煞回切，從背後轟爆能量桶！',
      ammo: ['boomerang', 'bomb', 'dash', 'split'],
      m1: 'wood', m2: 'glass', e1: 'slime', e2: 'wizard', e3: 'slime'
    },
    {
      id: 5, theme: 'twilight', arch: 7,
      name: '第 5 關｜森林彈跳小堡壘',
      hint: '利用前院霓虹彈跳墊把角色彈進堡壘二樓，或派河豚炸彈在中心引爆！',
      ammo: ['bomb', 'dash', 'split', 'slam'],
      m1: 'wood', m2: 'stone', e1: 'slime', e2: 'golem', e3: 'wizard'
    },
    {
      id: 6, theme: 'twilight', arch: 6,
      name: '第 6 關｜三座哨塔連環爆',
      hint: '戰場超寬廣！可按右上角「全景」觀察三座哨塔，善用分裂與衝刺逐一擊破！',
      ammo: ['split', 'dash', 'slam', 'bomb'],
      m1: 'wood', m2: 'glass', e1: 'slime', e2: 'wizard', e3: 'slime'
    },
    {
      id: 7, theme: 'twilight', arch: 5,
      name: '第 7 關｜暮光上升氣流谷',
      hint: '發射進半透明「上升氣流」會自動被托高，輕鬆飛越高塔再點技能重擊！',
      ammo: ['slam', 'split', 'dash', 'bomb'],
      m1: 'wood', m2: 'glass', e1: 'slime', e2: 'slime', e3: 'wizard'
    },
    {
      id: 8, theme: 'twilight', arch: 4,
      name: '第 8 關｜樹洞傳送門奇襲',
      hint: '瞄準藍色傳送門射進去，小兵會從橘色傳送門瞬間閃現到敵陣內部！',
      ammo: ['bomb', 'dash', 'boomerang', 'split'],
      m1: 'wood', m2: 'stone', e1: 'slime', e2: 'golem', e3: 'wizard'
    },
    {
      id: 9, theme: 'twilight', arch: 8,
      name: '第 9 關｜森林前哨大混戰',
      hint: '彈跳墊、傳送門與滾石全到位！試試新登場的「黑洞水母」把木屋全部捲起來甩飛！',
      ammo: ['blackhole', 'dash', 'split', 'bomb'],
      m1: 'wood', m2: 'stone', e1: 'golem', e2: 'wizard', e3: 'slime'
    },
    {
      id: 10, theme: 'twilight', arch: 9,
      name: '第 10 關｜【BOSS】暮光樹王要塞',
      hint: '第一章魔王關！派黑洞水母與爆破小兵攻破三聯要塞，打倒戴皇冠的樹王大帝！',
      ammo: ['dash', 'split', 'blackhole', 'slam', 'bomb'],
      kingHp: 40
    },

    // ==================== WORLD 2: 🌃 霓虹賽博城 (11-20) ====================
    {
      id: 11, theme: 'cyber', arch: 1,
      name: '第 11 關｜霓虹玻璃雙子塔',
      hint: '歡迎來到霓虹賽博城！玻璃高塔最怕三色星靈分裂掃射，一發清脆全碎！',
      ammo: ['split', 'dash', 'laser', 'bomb'],
      m1: 'glass', m2: 'wood', e1: 'slime', e2: 'wizard', e3: 'slime'
    },
    {
      id: 12, theme: 'cyber', arch: 4,
      name: '第 12 關｜量子傳送門特攻',
      hint: '把河豚炸彈射進藍色傳送門，出門瞬間引爆就能直接端掉整個機房！',
      ammo: ['bomb', 'split', 'boomerang', 'dash'],
      m1: 'glass', m2: 'stone', e1: 'wizard', e2: 'golem', e3: 'slime'
    },
    {
      id: 13, theme: 'cyber', arch: 0,
      name: '第 13 關｜彩虹雷射穿雲塔',
      hint: '新英雄「彩虹稜鏡貓頭鷹」登場！飛到屋頂上方點擊發射穿透雷射，直接點燃屋內 TNT！',
      ammo: ['laser', 'split', 'dash', 'bomb'],
      m1: 'glass', m2: 'stone', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 14, theme: 'cyber', arch: 3,
      name: '第 14 關｜防火牆迴旋駭入',
      hint: '高聳防火石牆擋在前面，用翡翠風刃飛龍繞到後方切碎玻璃伺服器！',
      ammo: ['boomerang', 'laser', 'slam', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'slime'
    },
    {
      id: 15, theme: 'cyber', arch: 2,
      name: '第 15 關｜賽博滾石高架橋',
      hint: '用鐵鎚龜或雷射打斷高架支撐，讓雙顆巨石球碾壓整排賽博守衛！',
      ammo: ['slam', 'laser', 'dash', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 16, theme: 'cyber', arch: 5,
      name: '第 16 關｜霓虹風道空中襲擊',
      hint: '借著強勁上升氣流飄到高樓正上方，再用彩虹雷射垂直貫穿整棟大樓！',
      ammo: ['laser', 'slam', 'split', 'bomb'],
      m1: 'glass', m2: 'stone', e1: 'wizard', e2: 'slime', e3: 'golem'
    },
    {
      id: 17, theme: 'cyber', arch: 6,
      name: '第 17 關｜賽博三區大斷電',
      hint: '三座霓虹節點塔橫跨大地圖，用黑洞水母把中區連根拔起！',
      ammo: ['blackhole', 'split', 'laser', 'dash'],
      m1: 'glass', m2: 'wood', e1: 'slime', e2: 'wizard', e3: 'golem'
    },
    {
      id: 18, theme: 'cyber', arch: 7,
      name: '第 18 關｜全息彈跳裝甲堡',
      hint: '先用寒冰企鵝把前排石柱凍脆，再派火焰流星狐高速貫穿到底！',
      ammo: ['freeze', 'dash', 'bomb', 'laser'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 19, theme: 'cyber', arch: 8,
      name: '第 19 關｜超載核心連鎖反應',
      hint: '傳送門＋彈跳墊＋滾石齊發，瞄準關鍵能量桶觸發滿屏霓虹煙火！',
      ammo: ['boomerang', 'blackhole', 'laser', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 20, theme: 'cyber', arch: 9,
      name: '第 20 關｜【BOSS】霓虹主機大帝',
      hint: '第二章魔王關！善用彩虹雷射穿透屋頂＋傳送門奇襲，癱瘓賽博魔王堡！',
      ammo: ['laser', 'split', 'boomerang', 'blackhole', 'bomb'],
      kingHp: 44
    },

    // ==================== WORLD 3: ❄️ 極光冰晶原 (21-30) ====================
    {
      id: 21, theme: 'frost', arch: 7,
      name: '第 21 關｜寒冰企鵝脆化初戰',
      hint: '歡迎來到極光冰晶原！讓「寒冰結晶企鵝」在石堡附近發動冰爆，把硬石變成脆冰一碰就碎！',
      ammo: ['freeze', 'split', 'dash', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'slime', e3: 'wizard'
    },
    {
      id: 22, theme: 'frost', arch: 1,
      name: '第 22 關｜極光水晶雙塔橋',
      hint: '冰晶雙塔脆弱又高聳，配合彈跳墊與三色星靈一次震碎整座冰橋！',
      ammo: ['split', 'freeze', 'dash', 'bomb'],
      m1: 'glass', m2: 'stone', e1: 'slime', e2: 'wizard', e3: 'golem'
    },
    {
      id: 23, theme: 'frost', arch: 5,
      name: '第 23 關｜暴雪上升氣流峽谷',
      hint: '藉著極地上升氣流把寒冰企鵝送上高空，從天而降凍結整座石堡！',
      ammo: ['freeze', 'slam', 'laser', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 24, theme: 'frost', arch: 3,
      name: '第 24 關｜冰牆後的魔法師營',
      hint: '正面厚石壁可先用寒冰企鵝脆化，或直接派風刃飛龍從後方切開冰窗！',
      ammo: ['freeze', 'boomerang', 'dash', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 25, theme: 'frost', arch: 2,
      name: '第 25 關｜雪崩滾石雙重奏',
      hint: '高台上的雙顆雪原巨石蓄勢待發，用鐵鎚龜或雷射引爆雪崩！',
      ammo: ['slam', 'freeze', 'laser', 'bomb'],
      m1: 'stone', m2: 'wood', e1: 'golem', e2: 'slime', e3: 'golem'
    },
    {
      id: 26, theme: 'frost', arch: 4,
      name: '第 26 關｜極光蟲洞奇襲戰',
      hint: '將黑洞水母射進藍色傳送門，在冰堡內部展開重力漩渦瞬間清場！',
      ammo: ['blackhole', 'freeze', 'split', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 27, theme: 'frost', arch: 6,
      name: '第 27 關｜冰原三連哨站',
      hint: '三座冰石哨站一字排開，先冰凍前站、再雷射貫穿中站、炸彈收尾後站！',
      ammo: ['freeze', 'laser', 'dash', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 28, theme: 'frost', arch: 0,
      name: '第 28 關｜冰晶能量庫爆破',
      hint: '前哨能量桶就在冰石牆旁，用寒冰企鵝＋渦輪衝刺一次引爆全庫！',
      ammo: ['freeze', 'dash', 'boomerang', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'slime'
    },
    {
      id: 29, theme: 'frost', arch: 8,
      name: '第 29 關｜極地彈跳傳送迷陣',
      hint: '雙彈跳墊配空間傳送門，把冰原巨石和能量桶串成完美連鎖！',
      ammo: ['freeze', 'blackhole', 'slam', 'laser'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 30, theme: 'frost', arch: 9,
      name: '第 30 關｜【BOSS】極光霜王冰殿',
      hint: '第三章魔王關！先用寒冰企鵝脆化霜王石殿，再以流星雨或爆破彈徹底瓦解！',
      ammo: ['freeze', 'dash', 'laser', 'blackhole', 'bomb'],
      kingHp: 48
    },

    // ==================== WORLD 4: 🌋 火山熔岩堡 (31-40) ====================
    {
      id: 31, theme: 'volcano', arch: 0,
      name: '第 31 關｜熔岩油桶哨塔',
      hint: '踏入火山熔岩堡！到處都是高能 TNT 桶，派黑洞水母把石塔與油桶吸在一起引爆！',
      ammo: ['blackhole', 'dash', 'bomb', 'laser'],
      m1: 'stone', m2: 'wood', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 32, theme: 'volcano', arch: 7,
      name: '第 32 關｜黑曜石雙門要塞',
      hint: '厚重黑曜石牆不怕普通撞擊，善用寒冰脆化或河豚炸彈正面突破！',
      ammo: ['freeze', 'bomb', 'slam', 'dash'],
      m1: 'stone', m2: 'wood', e1: 'golem', e2: 'golem', e3: 'wizard'
    },
    {
      id: 33, theme: 'volcano', arch: 2,
      name: '第 33 關｜火山口巨石轟炸',
      hint: '熔岩高台上架著雙顆巨石，用鐵鎚龜重砸引發毀天滅地的落石雨！',
      ammo: ['slam', 'blackhole', 'dash', 'bomb'],
      m1: 'stone', m2: 'wood', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 34, theme: 'volcano', arch: 3,
      name: '第 34 關｜炎盾背刺突擊隊',
      hint: '超高火山石盾擋死正面，讓翡翠風刃飛龍從高空繞背直搗彈藥庫！',
      ammo: ['boomerang', 'laser', 'freeze', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 35, theme: 'volcano', arch: 5,
      name: '第 35 關｜熱對流火山高塔',
      hint: '滾燙的上升熱氣流能把英雄送上雲端，在高空發動彩虹雷射精準點名！',
      ammo: ['laser', 'slam', 'blackhole', 'bomb'],
      m1: 'stone', m2: 'wood', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 36, theme: 'volcano', arch: 4,
      name: '第 36 關｜熔岩傳送門陷阱',
      hint: '直接穿過藍門把爆破河豚送進要塞心臟，看火光沖天！',
      ammo: ['bomb', 'blackhole', 'boomerang', 'dash'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'golem', e3: 'wizard'
    },
    {
      id: 37, theme: 'volcano', arch: 1,
      name: '第 37 關｜烈焰雙塔彈跳秀',
      hint: '雙塔之間藏著關鍵能量桶，用彈跳墊或分裂星靈精準引爆！',
      ammo: ['split', 'freeze', 'dash', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 38, theme: 'volcano', arch: 6,
      name: '第 38 關｜火山三峰連環陣',
      hint: '三座火山堡壘橫跨 2200px 寬闊熔岩谷，配合震地波大絕收割殘局！',
      ammo: ['blackhole', 'laser', 'slam', 'bomb'],
      m1: 'stone', m2: 'wood', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 39, theme: 'volcano', arch: 8,
      name: '第 39 關｜炎獄總動員前哨',
      hint: '彈跳墊、巨石、傳送門與雙重 TNT 齊聚，挑戰一發引發十連爆！',
      ammo: ['freeze', 'blackhole', 'boomerang', 'laser', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 40, theme: 'volcano', arch: 9,
      name: '第 40 關｜【BOSS】熔岩炎帝要塞',
      hint: '第四章魔王關！黑洞＋寒冰＋雷射三連技，徹底粉碎熔岩炎帝的石造霸業！',
      ammo: ['freeze', 'blackhole', 'laser', 'slam', 'bomb'],
      kingHp: 50
    },

    // ==================== WORLD 5: 🌌 星際浮空要塞 (41-50) ====================
    {
      id: 41, theme: 'cosmos', arch: 4,
      name: '第 41 關｜星際蟲洞前哨站',
      hint: '抵達最終章「星際浮空要塞」！善用雙向傳送門與彩虹雷射突破宇宙防線！',
      ammo: ['laser', 'blackhole', 'split', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 42, theme: 'cosmos', arch: 5,
      name: '第 42 關｜反重力星雲風場',
      hint: '強大反重力氣流讓英雄滑翔更遠，飛到星際堡壘正上方施放重壓與雷射！',
      ammo: ['slam', 'laser', 'freeze', 'blackhole'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 43, theme: 'cosmos', arch: 1,
      name: '第 43 關｜雙星觀測玻璃塔',
      hint: '結合霓虹彈跳墊與三色星靈，讓星際雙塔在星雲中化作漫天碎片！',
      ammo: ['split', 'laser', 'boomerang', 'bomb'],
      m1: 'glass', m2: 'stone', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 44, theme: 'cosmos', arch: 3,
      name: '第 44 關｜星艦裝甲背刺戰',
      hint: '超厚星艦裝甲盾擋在前方，用翡翠風刃飛龍＋彩虹雷射從上下夾擊！',
      ammo: ['boomerang', 'laser', 'freeze', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 45, theme: 'cosmos', arch: 2,
      name: '第 45 關｜小行星隕石陣',
      hint: '打落高台上的雙顆小行星巨石，搭配黑洞水母把整座要塞攪成星塵！',
      ammo: ['blackhole', 'slam', 'laser', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 46, theme: 'cosmos', arch: 6,
      name: '第 46 關｜銀河三連衛城',
      hint: '三座星際衛城守衛通往大帝神殿的航道，五位英雄輪番開大清場！',
      ammo: ['dash', 'split', 'freeze', 'laser', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 47, theme: 'cosmos', arch: 7,
      name: '第 47 關｜超新星寒冰爆破堡',
      hint: '先寒冰脆化外殼、再黑洞聚集碎石、最後星雲炸彈一舉殲滅！',
      ammo: ['freeze', 'blackhole', 'bomb', 'laser', 'dash'],
      m1: 'stone', m2: 'glass', e1: 'golem', e2: 'golem', e3: 'wizard'
    },
    {
      id: 48, theme: 'cosmos', arch: 8,
      name: '第 48 關｜時空交錯迷宮城',
      hint: '彈跳墊＋傳送門＋滾石＋雙 TNT 終極機關秀，體驗最狂的物理連鎖反應！',
      ammo: ['boomerang', 'blackhole', 'laser', 'slam', 'bomb'],
      m1: 'stone', m2: 'glass', e1: 'wizard', e2: 'golem', e3: 'wizard'
    },
    {
      id: 49, theme: 'cosmos', arch: 6,
      name: '第 49 關｜大帝禁衛三重堡',
      hint: '終極決戰前最後一道禁衛防線！善用「全景」視角規劃每發英雄技能！',
      ammo: ['freeze', 'laser', 'blackhole', 'boomerang', 'bomb'],
      m1: 'stone', m2: 'stone', e1: 'golem', e2: 'wizard', e3: 'golem'
    },
    {
      id: 50, theme: 'cosmos', arch: 9,
      name: '第 50 關｜【最終 BOSS】星際大帝終極神殿',
      hint: '最終決戰！傳送門、上升氣流、滾石與全體精銳英雄齊發，搭配雙大絕擊潰星際大帝！',
      ammo: ['freeze', 'laser', 'blackhole', 'boomerang', 'slam', 'bomb'],
      kingHp: 55
    }
  ];

  // --- Build concrete geometry for each of the 50 levels ---
  function buildLevel(spec) {
    var blocks = [];
    var enemies = [];
    var props = [];
    var m1 = spec.m1 || 'wood';
    var m2 = spec.m2 || 'glass';
    var e1 = spec.e1 || 'slime';
    var e2 = spec.e2 || 'wizard';
    var e3 = spec.e3 || 'golem';
    // Subtle per-level horizontal offset so even shared archetypes vary in distance/feel
    var shift = ((spec.id * 29) % 70) - 35;

    switch (spec.arch) {
      case 0: // cottageTnt: Front TNT post + 2-story main house + rear watchtower
        addTntPost(blocks, props, 960 + shift, 84, m1);
        addTower(blocks, enemies, props, {
          cx: 1260 + shift, floors: 2, span: 150,
          matL: [m1, m2], matR: [m1, m1], matB: [m1, 'wood'],
          occupants: [e1, e2], roof: 'cap', capMat: m1
        });
        addTnt(props, 1455 + shift, G);
        addTower(blocks, enemies, props, {
          cx: 1690 + shift, floors: 2, span: 126,
          matL: [m2, m1], matR: [m1, m2], matB: ['wood', m2],
          occupants: [e3, 'tnt'], roof: 'cap', capMat: m2
        });
        break;

      case 1: // twinBridge: Front spring + twin 2-story towers + connecting bridge with TNT
        addSpring(props, 820 + shift, 21, 0);
        addTower(blocks, enemies, props, {
          cx: 1150 + shift, floors: 2, span: 132,
          heights: [108, 90],
          matL: [m2, m2], matR: [m1, m2], matB: ['wood', m2],
          occupants: [e1, e2], roof: 'cap', capMat: m2
        });
        addTower(blocks, enemies, props, {
          cx: 1470 + shift, floors: 2, span: 132,
          heights: [108, 90],
          matL: [m1, m2], matR: [m2, m2], matB: ['wood', m2],
          occupants: [e3, null], roof: 'cap', capMat: m2
        });
        // Bridge resting cleanly on both 1st-floor beams (y = 760 - 108 - 20 = 632)
        // Left 1st beam: 1150 +/- 91 (1059..1241); Right 1st beam: 1470 +/- 91 (1379..1561)
        // 2nd floor pillars at 1150+57=1207 (edge 1217) and 1470-57=1413 (edge 1403)
        // Bridge center 1310, width 176 -> 1222..1398 (rests 19px on each beam, 5px clear of 2nd pillars!)
        blocks.push({ x: 1310 + shift, y: 632 - 9, w: 176, h: 18, material: 'wood', angle: 0 });
        addTnt(props, 1310 + shift, 632 - 18);
        // Rear guard pedestal
        addTower(blocks, enemies, props, {
          cx: 1780 + shift, floors: 1, span: 116,
          matL: [m1], matR: [m2], matB: [m1],
          occupants: ['tnt'], roof: e1
        });
        break;

      case 2: // boulderCliff: High boulder tower + wide bunker with boulder & basement TNT
        addTower(blocks, enemies, props, {
          cx: 1090 + shift, floors: 2, span: 120,
          heights: [120, 108],
          matL: [m2, 'wood'], matR: [m2, 'wood'], matB: ['wood', 'wood'],
          occupants: [e1, null], roof: 'boulder'
        });
        addFortress(blocks, enemies, props, {
          cx: 1560 + shift, baySpan: 126, h1: 120, h2: 98,
          baseMat: m2, upperMat: 'wood', sideMat: 'glass',
          leftBay: 'tnt', rightBay: e2, upper: e3, flanks: true, roof: 'boulder'
        });
        break;

      case 3: // shieldBackstab: Heavy front stone shield + fragile rear glass bunker + rear TNT depot
        addShieldWall(blocks, 1010 + shift, 3, 'stone');
        addTower(blocks, enemies, props, {
          cx: 1310 + shift, floors: 2, span: 148,
          heights: [120, 96],
          matL: ['stone', m1], matR: ['glass', 'glass'], matB: ['wood', 'wood'],
          occupants: [e1, e2], roof: 'cap', capMat: 'glass'
        });
        addTnt(props, 1485 + shift, G);
        addTower(blocks, enemies, props, {
          cx: 1720 + shift, floors: 1, span: 124,
          matL: ['glass'], matR: [m2], matB: ['wood'],
          occupants: ['tnt'], roof: e3
        });
        break;

      case 4: // portalStrike: Tall front barrier + Blue->Orange portal teleporting behind shield!
        addShieldWall(blocks, 1060 + shift, 3, 'stone');
        // Blue portal high in front -> Orange portal right above rear TNT/fortress!
        addPortal(props, 1, 790 + shift, 440, 1520 + shift, 390);
        addFortress(blocks, enemies, props, {
          cx: 1410 + shift, baySpan: 122, h1: 118, h2: 94,
          baseMat: m1, upperMat: 'wood', sideMat: 'glass',
          leftBay: e1, rightBay: 'tnt', upper: e2, flanks: true, roof: 'battlements'
        });
        addTower(blocks, enemies, props, {
          cx: 1810 + shift, floors: 2, span: 118,
          matL: [m2, 'glass'], matR: [m1, 'glass'], matB: ['wood', m2],
          occupants: [e3, 'tnt'], roof: 'cap', capMat: m2
        });
        break;

      case 5: // windValley: Updraft wind zone lifting shots over front bastion onto tall rear citadel
        addWind(props, 860 + shift, 560, 140, 320, -0.0024);
        addTntPost(blocks, props, 1070 + shift, 96, m1);
        addTower(blocks, enemies, props, {
          cx: 1340 + shift, floors: 3, span: 142,
          heights: [110, 94, 82],
          matL: [m1, m2, 'glass'], matR: [m1, m2, 'glass'], matB: ['wood', 'wood', 'wood'],
          occupants: [e1, e2, 'tnt'], roof: 'cap', capMat: m2
        });
        addTower(blocks, enemies, props, {
          cx: 1740 + shift, floors: 2, span: 136,
          heights: [118, 96],
          matL: [m2, 'wood'], matR: [m1, 'wood'], matB: [m1, 'wood'],
          occupants: [e3, 'tnt'], roof: 'boulder'
        });
        break;

      case 6: // tripleSpread: 3 distinct structures across the 2200px battlefield
        addTower(blocks, enemies, props, {
          cx: 1020 + shift, floors: 2, span: 120,
          matL: [m1, m2], matR: [m1, m2], matB: ['wood', m2],
          occupants: [e1, 'tnt'], roof: 'cap', capMat: m1
        });
        addSpring(props, 1225 + shift, 20, 0);
        addTower(blocks, enemies, props, {
          cx: 1440 + shift, floors: 2, span: 136,
          matL: [m2, 'wood'], matR: [m2, 'wood'], matB: [m2, 'wood'],
          occupants: ['tnt', e2], roof: 'boulder'
        });
        addTower(blocks, enemies, props, {
          cx: 1840 + shift, floors: 2, span: 136,
          matL: [m1, m2], matR: [m1, m2], matB: [m1, 'wood'],
          occupants: [e3, 'tnt'], roof: 'twinCaps', capMat: m1
        });
        break;

      case 7: // fortressDual: Front spring + front watchtower + wide 2-bay fortress
        addSpring(props, 810 + shift, 21, 0);
        addTower(blocks, enemies, props, {
          cx: 1050 + shift, floors: 2, span: 118,
          heights: [106, 86],
          matL: [m1, m2], matR: [m1, m2], matB: ['wood', 'wood'],
          occupants: ['tnt', e1], roof: 'boulder'
        });
        addFortress(blocks, enemies, props, {
          cx: 1580 + shift, baySpan: 132, h1: 122, h2: 100,
          baseMat: m1, upperMat: 'wood', sideMat: m2,
          leftBay: e2, rightBay: 'tnt', upper: e3, flanks: true, roof: 'battlements'
        });
        break;

      case 8: // canyonCombo: Twin springs + portal + boulder tower + wide fortress
        addSpring(props, 770 + shift, 21, 0);
        addPortal(props, 1, 930 + shift, 430, 1660 + shift, 360);
        addTower(blocks, enemies, props, {
          cx: 1140 + shift, floors: 2, span: 124,
          heights: [110, 90],
          matL: [m1, m2], matR: [m1, m2], matB: ['wood', 'wood'],
          occupants: ['tnt', e1], roof: 'boulder'
        });
        addSpring(props, 1365 + shift, 20, 0);
        addFortress(blocks, enemies, props, {
          cx: 1710 + shift, baySpan: 126, h1: 120, h2: 96,
          baseMat: m1, upperMat: 'wood', sideMat: 'glass',
          leftBay: e2, rightBay: 'tnt', upper: e3, flanks: true, roof: 'tnt'
        });
        break;

      case 9: // bossCitadel: Epic World Boss (10, 20, 30, 40, 50)
        addSpring(props, 760, 21, 0);
        if (spec.theme === 'cyber' || spec.theme === 'cosmos') {
          addPortal(props, 1, 880, 420, 1690, 340);
        }
        if (spec.theme === 'frost' || spec.theme === 'cosmos') {
          addWind(props, 980, 560, 130, 310, -0.0023);
        }
        addTntPost(blocks, props, 1140, 104, 'stone');
        addBossCitadel(blocks, enemies, props, 1660, spec.theme, spec.kingHp || 45);
        break;
    }

    var baseStar = spec.arch === 9 ? 7500 : (3500 + Math.floor(spec.id / 5) * 450);
    return {
      id: spec.id,
      name: spec.name,
      theme: spec.theme,
      hint: spec.hint,
      starThresholds: [baseStar, Math.round(baseStar * 1.45), Math.round(baseStar * 1.9)],
      ammo: spec.ammo,
      props: props,
      blocks: blocks,
      enemies: enemies
    };
  }

  window.GAME_LEVELS = SPECS.map(buildLevel);
})();
