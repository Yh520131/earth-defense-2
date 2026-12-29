/* ============================================================
   地球保卫战 · 战役模式桥接脚本
   1) 右上角 ⚙️ 设置按钮（= 暂停），面板里：继续 / 重新开始 / 返回大地图
   2) 通关后在胜利面板里追加「进入下一关」
   3) 胜负上报 + localStorage 存档 + iframe 通信

   只有带 ?from=map 时才生效，单独打开关卡文件不受影响。
   ============================================================ */
window.__campaignBridge = 1;

(function () {
  'use strict';

  if (location.search.indexOf('from=map') < 0) return;

  var KEY = 'earthDefense.p2.save.v1';
  // 第2部共 12 关。这里是通关后 cleared 的上限（关卡数 + 1）：打完第12关记到13。
  var MAX_LEVELS = 13;

  var m = /(\d+)game\.html/i.exec(location.pathname);
  var levelId = m ? parseInt(m[1], 10) : -1;
  var inFrame = (window.self !== window.top);

  // 第2部第9关起遇到的紫焰树灵，源码里仍复用了早期腐化树人的键名。
  // 关卡内继续保留原始 bestiaryUnlocked；只在大地图图鉴收录时拆分，避免两个图鉴条目互相覆盖。
  function codexKeyFor(k) {
    return (k === 'treant' && levelId >= 9) ? 'flame_treant' : k;
  }
  function codexKeysFor(g) {
    var set = g && g.bestiaryUnlocked;
    if (!set) return [];
    var raw = [];
    if (typeof set.forEach === 'function') set.forEach(function (k) { raw.push(k); });
    else if (Array.isArray(set)) raw = set;
    var out = [];
    raw.forEach(function (k) {
      var mapped = codexKeyFor(k);
      if (out.indexOf(mapped) < 0) out.push(mapped);
    });
    return out;
  }

  var paused = false;
  var resultReported = false;

  function readSave() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeSave(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  // ---------------------------------------------------------------
  //  🎚️ 第2部三档难度：大地图选择，所有关卡共用；正常档不改变原数值。
  // ---------------------------------------------------------------
  var DIFFICULTY = {
    easy:   { key: 'easy',   hpMul: 0.75, dmgMul: 0.80 },
    normal: { key: 'normal', hpMul: 1.00, dmgMul: 1.00 },
    hard:   { key: 'hard',   hpMul: 1.25, dmgMul: 1.20 }
  };
  var diffRuntime = { key: 'normal', hpMul: 1, dmgMul: 1 };
  function publishDifficulty() {
    var saved = readSave().diff;
    var p = DIFFICULTY[saved] || DIFFICULTY.normal;
    diffRuntime.key = p.key; diffRuntime.hpMul = p.hpMul; diffRuntime.dmgMul = p.dmgMul;
    // 仅作当前难度标记。第12关圣树伊尔瓦的150000血量、月相阈值和六发紫晶节奏固定，不随难度变化。
    window.__p2Difficulty = { key: p.key, hpMul: p.hpMul, dmgMul: p.dmgMul };
    // 极少数伤害直接扣血、不经过 takeDamage；关卡源文件用这个倍率补齐。
    window.__p2DiffDmgMul = p.dmgMul;
  }
  publishDifficulty();
  function post(msg) {
    try { if (inFrame) parent.postMessage(msg, '*'); } catch (e) {}
  }
  function starsFor(lives) {
    if (lives >= 18) return 3;
    if (lives >= 15) return 2;
    if (lives > 0) return 1;
    return 0;
  }
  function getGame() {
    try { return (typeof game !== 'undefined' && game) ? game : null; } catch (e) { return null; }
  }

  // ---------------------------------------------------------------
  //  样式
  // ---------------------------------------------------------------
  var style = document.createElement('style');
  style.textContent = [
    '#campGear{position:fixed;top:10px;right:10px;z-index:9998;width:38px;height:38px;border-radius:10px;',
    'display:flex;align-items:center;justify-content:center;font-size:19px;line-height:1;cursor:pointer;',
    'background:rgba(10,20,14,.80);border:1px solid rgba(255,212,59,.30);',
    'box-shadow:0 4px 16px rgba(0,0,0,.45);backdrop-filter:blur(6px);',
    'transition:transform .15s,border-color .15s;user-select:none;-webkit-user-select:none}',

    '#campGear:hover{transform:scale(1.07);border-color:rgba(255,212,59,.72);',
    'box-shadow:0 6px 22px rgba(255,196,60,.28)}',

    '#campPanel{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;',
    'background:rgba(3,8,6,.62);backdrop-filter:blur(3px)}',

    '#campPanel.show{display:flex}',

    '.camp-card{width:min(330px,86vw);padding:22px 20px 18px;text-align:center;border-radius:16px;',
    'background:linear-gradient(160deg,rgba(16,32,24,.98),rgba(8,16,12,.98));',
    'border:1px solid rgba(255,212,59,.32);',
    'box-shadow:0 24px 70px rgba(0,0,0,.72);',
    'animation:campPop .2s ease}',

    '@keyframes campPop{0%{transform:scale(.93);opacity:.4}100%{transform:scale(1);opacity:1}}',

    '.camp-title{font-size:20px;font-weight:bold;color:#f4f7ee;letter-spacing:4px;margin-bottom:6px}',

    '.camp-sub{font-size:11px;color:rgba(190,210,190,.55);letter-spacing:1px;',
    'margin-bottom:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

    '.camp-btn{display:block;width:100%;box-sizing:border-box;margin-top:10px;padding:11px 0;',
    'border-radius:10px;font-family:inherit;font-size:14px;letter-spacing:2px;cursor:pointer;',
    'transition:all .15s;background:rgba(255,255,255,.05);',
    'border:1px solid rgba(255,255,255,.14);color:#dbe8db}',

    '.camp-btn:hover{background:rgba(255,255,255,.10);color:#fff}',

    '.camp-btn.primary{background:linear-gradient(135deg,#57b45f,#2f7a38);',
    'border-color:rgba(120,255,140,.35);color:#fff;font-weight:bold}',

    '.camp-btn.primary:hover{transform:translateY(-1px)}',

    '.camp-btn.danger{border-color:rgba(255,120,120,.40);color:#ffb3b3}',

    '.camp-btn.danger:hover{background:rgba(255,80,80,.14)}',

    /* 给设置按钮腾出右上角 */
    '.hint-bar{right:56px !important}'
  ].join('');
  (document.head || document.documentElement).appendChild(style);

  // ---------------------------------------------------------------
  //  右上角设置按钮 + 面板
  // ---------------------------------------------------------------
  var title = (document.title || '')
    .replace(/^地球保卫战\s*[-·—]\s*/, '')
    .replace(/\s*\[测试版\]\s*$/, '');

  var gear = document.createElement('div');
  gear.id = 'campGear';
  gear.textContent = '⚙️';
  gear.title = '设置 / 暂停';
  gear.addEventListener('click', function (e) {
    e.stopPropagation();
    openPanel();
  });

  var panel = document.createElement('div');
  panel.id = 'campPanel';
  panel.innerHTML =
    '<div class="camp-card">' +
      '<div class="camp-title">暂 停</div>' +
      '<div class="camp-sub">' + title + '</div>' +
      '<button class="camp-btn primary" data-act="resume">继续游戏</button>' +
      '<button class="camp-btn" data-act="restart">重新开始</button>' +
      '<button class="camp-btn danger" data-act="map">返回大地图</button>' +
    '</div>';

  panel.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.camp-btn') : null;
    if (!btn) {
      if (e.target === panel) closePanel();
      return;
    }
    var act = btn.getAttribute('data-act');
    if (act === 'resume') closePanel();
    else if (act === 'restart') restartLevel();
    else if (act === 'map') backToMap();
  });

  function mount() {
    if (!document.body) { setTimeout(mount, 50); return; }
    document.body.appendChild(gear);
    document.body.appendChild(panel);
  }
  mount();

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && paused) closePanel();
  });

  function openPanel() {
    paused = true;
    panel.classList.add('show');
  }
  function closePanel() {
    paused = false;
    panel.classList.remove('show');
  }

  function restartLevel() {
    closePanel();
    var g = getGame();
    if (g && typeof g.restart === 'function') {
      g.restart();
    } else {
      location.reload();
    }
  }

  // 大地图会告诉我们它在哪（levels/../index.html 或 index.html）
  var bm = /[?&]back=([^&]+)/.exec(location.search);
  var BACK = bm ? decodeURIComponent(bm[1]) : 'index.html';

  function levelLink(id) {
    return id + 'game.html?from=map&back=' + encodeURIComponent(BACK);
  }

  function backToMap() {
    if (inFrame) post({ __src: 'earthDefense', type: 'exit' });
    else location.href = BACK + '?back=1';
  }

  function goNext() {
    if (levelId >= MAX_LEVELS - 1) { backToMap(); return; }
    if (inFrame) post({ __src: 'earthDefense', type: 'next', id: levelId, next: levelId + 1 });
    else location.href = levelLink(levelId + 1);
  }

  // ---------------------------------------------------------------
  //  暂停：包一层 game.update
  // ---------------------------------------------------------------
  function hookGame() {
    var g = getGame();
    if (!g) return null;
    if (!g.__campHooked && typeof g.update === 'function') {
      var orig = g.update;
      g.update = function (dt) {
        if (paused) return;
        return orig.call(this, dt);
      };
      g.__campHooked = true;
    }
    return g;
  }

  // ---------------------------------------------------------------
  //  胜利面板里追加「进入下一关」
  // ---------------------------------------------------------------
  var nextBtn = null;

  function injectNextBtn() {
    if (nextBtn) return;
    var box = document.querySelector('#victoryOverlay .victory-box') ||
              document.querySelector('.victory-box');
    if (!box) return;

    var isLast = (levelId >= MAX_LEVELS - 1);
    nextBtn = document.createElement('button');
    nextBtn.className = 'victory-btn';
    nextBtn.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin-top:12px;';
    nextBtn.textContent = isLast ? '🏆 返回大地图' : '➡ 进入下一关';
    nextBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (isLast) backToMap();
      else goNext();
    });
    box.appendChild(nextBtn);
  }



  // ---------------------------------------------------------------
  //  🏅 成就：第2部专属统计
  //  只处理第二部真实存在的内容；新的 p2_ 键不会和第一部旧成就混用。
  // ---------------------------------------------------------------
  var ST = {
    hooked: false, gameRef: null, startLives: 20,
    kills: 0, executes: 0, builds: 0, heroMax: 1,
    usedAid: false, hadLeak: false,
    deploySeq: 0, deployKills: {}, items: {}, towerTypes: {},
    podsRemoved: 0, podMature: false,
    execPending: false, reinf5: false
  };

  var ACH2_NAMES = {
    p2_first_blood: '第一滴血', p2_first_clear: '初战告捷', p2_forest_walker: '林海行者',
    p2_crownfall: '叛王伏诛', p2_branch_burn: '焚枝成烬', p2_root_end: '根系的尽头',
    p2_rift_mender: '裂隙缝合者', p2_moon_seal: '月陨封印', p2_all_peace: '全境平定',
    p2_star_first: '三星初现', p2_star_12: '星光十二', p2_star_24: '星辉二十四', p2_star_36: '群星归位',
    p2_codex30: '见多识广', p2_codex62: '万物图鉴', p2_tower_all: '塔的百科',
    p2_first_orders: '初次调兵', p2_moonwrath_first: '月怒初鸣',
    p2_hero6: '英雄初成', p2_hero11: '英雄巅峰', p2_execute3: '月刃裁决',
    p2_reinf3: '挡我者死', p2_fouritems: '四宝齐出', p2_five_towers: '塔的艺术家',
    p2_kills100: '百人斩', p2_kills1000: '千人斩', p2_no_leak: '铜墙铁壁',
    p2_few4: '极简主义', p2_no_aid: '自力更生', p2_no_pod: '绝不发芽'
  };

  function grant(key) {
    try {
      if (!key || !ACH2_NAMES[key]) return;
      var sv = readSave();
      sv.ach = sv.ach || {};
      if (sv.ach[key]) return;
      sv.ach[key] = 1;
      writeSave(sv);
      post({ __src: 'earthDefense', type: 'ach', key: key });
      var g = getGame();
      if (g && g.showToast) g.showToast('🏅 成就解锁：' + ACH2_NAMES[key]);
    } catch (e) {}
  }

  // 每局重新统计。重新开始 / 返回大地图后再进关都会 new Game，也走这里。
  function resetAchRun(g) {
    ST.gameRef = g;
    ST.startLives = (typeof g.lives === 'number') ? g.lives : 20;
    ST.kills = 0;
    ST.executes = 0;
    ST.builds = 0;
    ST.heroMax = (g.hero && g.hero.level) ? g.hero.level : 1;
    ST.usedAid = false;
    ST.hadLeak = false;
    ST.deploySeq = 0;
    ST.deployKills = {};
    ST.items = {};
    ST.towerTypes = {};
    ST.podsRemoved = 0;
    ST.podMature = false;
    ST.execPending = false;
    var sv0 = readSave();
    ST.reinf5 = (((sv0.upg || {}).reinf || 0) >= 5);
  }
  function ensureAchRun(g) {
    if (g && ST.gameRef !== g) resetAchRun(g);
  }

  function achNoteItem(id) {
    if (id !== 'firework' && id !== 'spike' && id !== 'nitrogen' && id !== 'pawn') return;
    ST.items[id] = true;
    ST.usedAid = true;
    if (ST.items.firework && ST.items.spike && ST.items.nitrogen && ST.items.pawn) grant('p2_fouritems');
  }
  function achCheckTowerTypes(g) {
    if (!g || !g.towers) return;
    // 按批准的条件：单局内“同时拥有”5种不同防御塔；卖掉后不再计入。
    var types = {};
    for (var i = 0; i < g.towers.length; i++) {
      var t = g.towers[i];
      if (t && t.type) types[t.type] = 1;
    }
    ST.towerTypes = types;
    if (Object.keys(types).length >= 5) grant('p2_five_towers');
  }
  function achRecordMaturePod(g) {
    var B = g && g.boss12;
    if (!B || !B.sprouts) return;
    for (var i = 0; i < B.sprouts.length; i++) {
      if (!B.sprouts[i].echo) ST.podMature = true;
    }
  }
  function achHookBossClick() {
    if (typeof window.handleBossClick !== 'function' || window.handleBossClick.__p2AchHook) return;
    var orig = window.handleBossClick;
    window.handleBossClick = function (w) {
      var g = getGame();
      if (g) ensureAchRun(g);
      var B = g && g.boss12;
      var before = (B && B.pods) ? B.pods.slice() : [];
      var ret = orig.apply(this, arguments);
      if (g && B && B === g.boss12 && B.pods) {
        for (var i = 0; i < before.length; i++) {
          var p = before[i];
          if (!p.echo && B.pods.indexOf(p) < 0) ST.podsRemoved++;
        }
      }
      return ret;
    };
    window.handleBossClick.__p2AchHook = true;
  }

  function hookAch(g) {
    ensureAchRun(g);
    if (!ST.hooked && typeof Enemy !== 'undefined' && Enemy.prototype &&
        typeof Game !== 'undefined' && Game.prototype && typeof Hero !== 'undefined' && Hero.prototype) {
      ST.hooked = true;

      // 击杀：所有敌人死亡都走 Enemy.die；骑兵落马算一次，新生成的叛军步兵单独计。
      try {
        var origDie = Enemy.prototype.die;
        Enemy.prototype.die = function () {
          var wasAlive = !!this.alive;
          var g = getGame();
          if (wasAlive && g) ensureAchRun(g);
          var ret = origDie.apply(this, arguments);
          if (wasAlive && g && g === ST.gameRef) {
            ST.kills++;
            if (ST.kills === 1) grant('p2_first_blood');
            if (ST.kills === 100) grant('p2_kills100');
            if (ST.kills === 1000) grant('p2_kills1000');
            if (ST.execPending) {
              ST.execPending = false;
              ST.executes++;
              if (ST.executes === 3) grant('p2_execute3');
            } else if (this.__p2KillSrc && this.__p2KillAt && ST.gameRef) {
              var age = (window.performance ? performance.now() : Date.now()) - this.__p2KillAt;
              var id = this.__p2KillSrc.__p2DeployId;
              if (id && age < 160) {
                ST.deployKills[id] = (ST.deployKills[id] || 0) + 1;
                if (ST.deployKills[id] === 3) grant('p2_reinf3');
              }
            }
          }
          this.__p2KillSrc = null;
          this.__p2KillAt = 0;
          return ret;
        };
      } catch (e) {}

      // 把实际造成伤害的来源短暂记在敌人身上；只有月刃突击队才标记该来源。
      try {
        var origTD = Enemy.prototype.takeDamage;
        Enemy.prototype.takeDamage = function (dmg, type, src) {
          // 必须先记录来源再结算：origTD 内部可能立即调用 this.die()，击杀时要能读到来源。
          this.__p2KillSrc = (src && src.__p2DeployId) ? src : null;
          this.__p2KillAt = (src && src.__p2DeployId) ? (window.performance ? performance.now() : Date.now()) : 0;
          var dealt = origTD.apply(this, arguments);
          if (!(dealt > 0)) { this.__p2KillSrc = null; this.__p2KillAt = 0; }
          return dealt;
        };
      } catch (e) {}

      try {
        var origReach = Enemy.prototype.reachBase;
        Enemy.prototype.reachBase = function () {
          var g = getGame();
          if (g) ensureAchRun(g);
          var ret = origReach.apply(this, arguments);
          if (g && g === ST.gameRef) ST.hadLeak = true;
          return ret;
        };
      } catch (e) {}

      try {
        var origBuild = Game.prototype.buildTower;
        Game.prototype.buildTower = function (type, r, c) {
          var ok = origBuild.apply(this, arguments);
          if (ok && this === ST.gameRef) {
            ST.builds++;
            achCheckTowerTypes(this);
          }
          return ok;
        };
      } catch (e) {}

      try {
        var origText = Game.prototype.addDamageText;
        Game.prototype.addDamageText = function (x, y, text, type) {
          if (this === ST.gameRef && typeof text === 'string') {
            if (text.indexOf('🌙处决!') >= 0) ST.execPending = true;
            if (text.indexOf('幼芽盘塔') >= 0) achRecordMaturePod(this);
          }
          return origText.apply(this, arguments);
        };
      } catch (e) {}

      try {
        var origPlace = window.placeReinforce;
        window.placeReinforce = function () {
          var g = getGame();
          if (g) ensureAchRun(g);
          var before = (g && g.reinforces) ? g.reinforces.length : 0;
          var ret = origPlace.apply(this, arguments);
          if (ret && g && g === ST.gameRef && g.reinforces) {
            ST.deploySeq++;
            ST.deployKills[ST.deploySeq] = 0;
            for (var i = before; i < g.reinforces.length; i++) g.reinforces[i].__p2DeployId = ST.deploySeq;
            ST.usedAid = true;
            grant('p2_first_orders');
          }
          return ret;
        };
      } catch (e) {}

      try {
        var origMoon = Hero.prototype.castMoonFury;
        Hero.prototype.castMoonFury = function () {
          var g = getGame();
          if (g) ensureAchRun(g);
          var ret = origMoon.apply(this, arguments);
          if (ret && g && g === ST.gameRef) {
            ST.usedAid = true;
            grant('p2_moonwrath_first');
          }
          return ret;
        };
      } catch (e) {}

      try {
        var origUse = window.useItem;
        window.useItem = function (id) {
          var g = getGame();
          if (g) ensureAchRun(g);
          var wasPawn = !!(g && g.pawnActive);
          var ret = origUse.apply(this, arguments);
          if (id === 'pawn' && g && g === ST.gameRef && !wasPawn && g.pawnActive) achNoteItem('pawn');
          return ret;
        };
      } catch (e) {}

      try {
        var origClick = window.handleClick;
        window.handleClick = function (w) {
          var g = getGame();
          if (g) ensureAchRun(g);
          var pending = g && g.itemPlacing;
          var ret = origClick.apply(this, arguments);
          if (pending && g && g === ST.gameRef && g.itemPlacing !== pending && (g.itemCds[pending] || 0) > 0) {
            achNoteItem(pending);
          }
          return ret;
        };
      } catch (e) {}
    }
    achHookBossClick();
  }

  function achPoll(g) {
    try {
      if (!g || g !== ST.gameRef) return;
      if (g.lives < ST.startLives) ST.hadLeak = true;
      if (g.hero && g.hero.level > ST.heroMax) {
        ST.heroMax = g.hero.level;
        if (ST.heroMax >= 6) grant('p2_hero6');
        if (ST.heroMax >= 11) grant('p2_hero11');
      }
      achCheckTowerTypes(g);
      achRecordMaturePod(g);
    } catch (e) {}
  }

  // 胜利结算时的单局成就；仍记录各难度的最佳通关，供原难度系统使用。
  function achOnWin(g) {
    try {
      ensureAchRun(g);
      achPoll(g);
      var maxLives = ST.startLives;
      if (!ST.hadLeak && g.lives >= maxLives) grant('p2_no_leak');
      if (ST.builds <= 4) grant('p2_few4');
      if (!ST.usedAid) grant('p2_no_aid');
      var B = g.boss12;
      if (B && B.won && ST.podsRemoved > 0 && !ST.podMature) grant('p2_no_pod');

      var sv = readSave();
      // 记录"最高难度通关"（easy < normal < hard）
      try {
        sv.diffCleared = (sv.diffCleared && typeof sv.diffCleared === 'object') ? sv.diffCleared : {};
        var rank = { easy: 1, normal: 2, hard: 3 };
        var curD = sv.diff || 'normal';
        var oldD = sv.diffCleared[levelId] || '';
        if (!oldD || (rank[curD] || 0) > (rank[oldD] || 0)) {
          sv.diffCleared[levelId] = curD;
          writeSave(sv);
        }
      } catch (e) {}
      if (sv.diff === 'hard') {
        sv.hardCleared = Array.isArray(sv.hardCleared) ? sv.hardCleared : [];
        if (sv.hardCleared.indexOf(levelId) < 0) sv.hardCleared.push(levelId);
        writeSave(sv);
      }
    } catch (e) {}
  }


  // ---------------------------------------------------------------
  //  🎚️ 难度：怪物血量/有效护盾缩放 + 我方实际受击伤害缩放
  //  血量每次从原始基准计算，所以同页重开不会叠乘；伤害在受击入口缩放一次，
  //  因此普通命中、固定值技能和Boss技能都有效，而且不会重复放大。
  // ---------------------------------------------------------------
  var diffBaseHp = new WeakMap();
  var DIFF_HP_FIELDS = ['maxHp', 'riderHp', 'shield', 'shieldPerGulp', 'shieldValue'];

  function scaleEnemyHealth() {
    if (typeof ENEMY_CFG === 'undefined') return;
    var mul = diffRuntime.hpMul;
    Object.keys(ENEMY_CFG).forEach(function (k) {
      var c = ENEMY_CFG[k];
      if (!c || typeof c !== 'object') return;
      var base = diffBaseHp.get(c);
      if (!base) {
        base = {};
        DIFF_HP_FIELDS.forEach(function (f) {
          if (typeof c[f] === 'number' && c[f] > 0) base[f] = c[f];
        });
        diffBaseHp.set(c, base);
      }
      Object.keys(base).forEach(function (f) {
        c[f] = Math.max(1, Math.round(base[f] * mul));
      });
    });
  }

  function wrapPlayerDamage(ctor) {
    try {
      if (typeof ctor !== 'function' || !ctor.prototype) return;
      var proto = ctor.prototype;
      if (!Object.prototype.hasOwnProperty.call(proto, 'takeDamage')) return;
      var orig = proto.takeDamage;
      if (typeof orig !== 'function' || orig.__p2DifficultyWrapped) return;
      var wrapped = function (dmg) {
        if (typeof dmg === 'number' && isFinite(dmg)) dmg *= diffRuntime.dmgMul;
        var args = Array.prototype.slice.call(arguments);
        args[0] = dmg;
        return orig.apply(this, args);
      };
      wrapped.__p2DifficultyWrapped = true;
      proto.takeDamage = wrapped;
    } catch (e) {}
  }

  function installDifficultyDamageHooks() {
    try { if (typeof ElfSoldier !== 'undefined') wrapPlayerDamage(ElfSoldier); } catch (e) {}
    try { if (typeof Reinforce !== 'undefined') wrapPlayerDamage(Reinforce); } catch (e) {}
    try { if (typeof GenieMerc !== 'undefined') wrapPlayerDamage(GenieMerc); } catch (e) {}
    try { if (typeof MinerWorker !== 'undefined') wrapPlayerDamage(MinerWorker); } catch (e) {}
    try { if (typeof WolfUnit !== 'undefined') wrapPlayerDamage(WolfUnit); } catch (e) {}
    try { if (typeof BearUnit !== 'undefined') wrapPlayerDamage(BearUnit); } catch (e) {}
    try { if (typeof Hero !== 'undefined') wrapPlayerDamage(Hero); } catch (e) {}
    try { if (typeof MechTower !== 'undefined') wrapPlayerDamage(MechTower); } catch (e) {}
  }

  function applyDifficulty(g) {
    if (!g || g.__diffApplied) return;
    installDifficultyDamageHooks();
    try { scaleEnemyHealth(); } catch (e) {}
    g.__diffApplied = true;
    g.__difficulty = diffRuntime.key;
  }
  // ---------------------------------------------------------------
  //  ⭐ 强化：把大地图点出来的星星加成应用到本关
  // ---------------------------------------------------------------
  var starApplied = false;
  var seenReinforces = [];
  var lastCdVal = 0;

  function upgOf() {
    var sv = readSave();
    var u = sv.upg || {};
    return {
      tower: u.tower || 0, hero: u.hero || 0,
      reinf: u.reinf || 0, meteor: u.meteor || 0
    };
  }

  function applyStars(g) {
    if (starApplied) return;
    var u = upgOf();
    if (!u.tower && !u.hero && !u.reinf && !u.meteor) { starApplied = true; return; }
    starApplied = true;

    // ---- 防御塔：直接改 TOWER_CFG（全局，一次性） ----
    try {
      if (u.tower && typeof TOWER_CFG !== 'undefined') {
        var dmgMul = 1 + (u.tower >= 1 ? 0.08 : 0) + (u.tower >= 4 ? 0.08 : 0);
        var rngAdd = u.tower >= 2 ? 0.3 : 0;
        var spdMul = u.tower >= 3 ? 0.92 : 1;
        var costMul = u.tower >= 5 ? 0.9 : 1;
        Object.keys(TOWER_CFG).forEach(function (k) {
          var c = TOWER_CFG[k];
          if (!c) return;
          if (Array.isArray(c.damage)) {
            c.damage = c.damage.map(function (d) {
              if (Array.isArray(d)) return [Math.round(d[0] * dmgMul), Math.round(d[1] * dmgMul)];
              return Math.round(d * dmgMul);
            });
          }
          if (Array.isArray(c.range)) c.range = c.range.map(function (r) { return Math.round((r + rngAdd) * 100) / 100; });
          if (Array.isArray(c.attackSpeed)) c.attackSpeed = c.attackSpeed.map(function (v) { return Math.round(v * spdMul * 1000) / 1000; });
          if (typeof c.cost === 'number') c.cost = Math.round(c.cost * costMul);
          if (Array.isArray(c.upgradeCost)) c.upgradeCost = c.upgradeCost.map(function (v) { return Math.round(v * costMul); });
        });
      }
    } catch (e) {}

    // ---- 英雄 ----
    try {
      if (u.hero && typeof Hero !== 'undefined') {
        var P = Hero.prototype;
        var hpMul = u.hero >= 1 ? 1.15 : 1;
        var dmgMul2 = u.hero >= 2 ? 1.10 : 1;
        var spdMul2 = u.hero >= 3 ? 1.15 : 1;
        var upperMul = u.hero >= 4 ? 0.75 : 1;
        var frenzyMul = u.hero >= 5 ? 1.20 : 1;

        if (!P.__starPatched) {
          var oMaxHp = P.getMaxHp;
          P.getMaxHp = function () { return Math.round(oMaxHp.call(this) * hpMul); };
          var oDmg = P.getDamage;
          P.getDamage = function () {
            var d = oDmg.call(this);
            var m = dmgMul2 * (this.frenzyActive ? frenzyMul : 1);
            return [Math.round(d[0] * m), Math.round(d[1] * m)];
          };
          var oUpper = P.getUppercutCooldown;
          P.getUppercutCooldown = function () { return Math.max(4, oUpper.call(this) * upperMul); };
          P.__starPatched = true;
        }
        var h = g.hero;
        if (h) {
          h.speed = h.speed * spdMul2;
          h.maxHpBase = Math.round(h.maxHpBase * hpMul);
          h.hp = h.getMaxHp();
          if (u.hero >= 3) { /* 复活 20 → 15 秒 */ h.respawnTime = 15; }
        }
      }
    } catch (e) {}

    // ---- 陨石 ----
    try {
      if (u.meteor && typeof Hero !== 'undefined') {
        var PM = Hero.prototype;
        if (!PM.__meteorPatched) {
          var oExec = PM.executeMeteor;
          PM.executeMeteor = function () {
            var tx = this.meteorTargetX, ty = this.meteorTargetY;
            var isChain = !!this.__chainShot;
            this.__chainShot = false;
            oExec.call(this);
            var gg = (typeof game !== 'undefined') ? game : null;
            if (!gg) return;

            // M1 震波：范围内眩晕 + 减速（不击退，避免把人推出坑）
            if (u.meteor >= 1) {
              var R = CELL * 1.8;
              for (var i = 0; i < gg.enemies.length; i++) {
                var e = gg.enemies[i];
                if (!e.alive || e.hp <= 0) continue;
                var dx = e.x - tx, dy = e.y - ty, d = Math.sqrt(dx * dx + dy * dy);
                if (d > R) continue;
                e.stunTimer = Math.max(e.stunTimer || 0, e.isBoss ? 0.6 : 1.2);
                e.slowFactor = Math.min(e.slowFactor || 1, 0.7);
                e.slowTimer = Math.max(e.slowTimer || 0, 2.0);
              }
              if (gg.addEffect) gg.addEffect('groundwave', tx, ty, CELL * 1.8);
            }

            // M2 熔核：加强刚生成的岩浆池
            if (u.meteor >= 2 && this.magmaPools && this.magmaPools.length) {
              var pool = this.magmaPools[this.magmaPools.length - 1];
              if (pool) {
                pool.life = Math.max(pool.life || 0, 6);
                pool.maxLife = Math.max(pool.maxLife || 0, 6);
                if (typeof pool.damage === 'number') pool.damage = Math.round(pool.damage * 0.8);
                if (typeof pool.radius === 'number') pool.radius = pool.radius * 1.2;
              }
            }

            // M3 连锁坠落：0.8 秒后第二颗
            if (u.meteor >= 3 && !isChain) {
              var ox = (Math.random() - 0.5) * CELL * 1.5;
              var oy = (Math.random() - 0.5) * CELL * 1.5;
              this.__chainShot = true;
              this.meteorTargetX = tx + ox;
              this.meteorTargetY = ty + oy;
              this.meteorDelay = 0.8;
            }
          };
          PM.__meteorPatched = true;
        }
      }
    } catch (e) {}

    // ---- 援兵：新生援兵逐个加强 + 冷却缩短 ----
    try {
      if (u.reinf && g.reinforces) {
        var hpM = u.reinf >= 1 ? 1.20 : 1;
        var starHp = u.reinf >= 4 ? 165 : Math.round(90 * hpM);
        var dmgM = u.reinf >= 2 ? 1.15 : 1;
        var lifeM = u.reinf >= 3 ? 10 : 8;   // 冷却 10 秒，存活不能超过，否则会叠
        if (!g.__reinfPatch) {
          g.__reinfPatch = true;
          var scan = function () {
            if (!g.reinforces) return;
            for (var i = 0; i < g.reinforces.length; i++) {
              var r = g.reinforces[i];
              if (!r || r.__star) continue;
              r.__star = true;
              r.maxHp = starHp;
              r.hp = r.maxHp;
              r.damage = [Math.round(18 * dmgM), Math.round(25 * dmgM)];
              r.lifeTime = lifeM;
              if (u.reinf >= 4 && typeof r.armor === 'number') r.armor = 0.40;
              if (ST.reinf5 && g.enemies) {
                for (var q = 0; q < g.enemies.length; q++) {
                  var en = g.enemies[q];
                  if (!en || !en.alive || en.hp <= 0) continue;
                  var ddx = en.x - r.x, ddy = en.y - r.y, ds = Math.sqrt(ddx*ddx + ddy*ddy);
                  if (ds > CELL) continue;
                  en.takeDamage(60, 'physical', null, true);
                  if (ds > 0.01 && !en.cfg.isBoss) { en.x += ddx/ds * CELL * 0.3; en.y += ddy/ds * CELL * 0.3; }
                }
                if (g.addEffect) g.addEffect('explosion', r.x, r.y, CELL * 0.9);
              }
            }
          };
          g.__reinfScan = scan;
        }
        if (g.__reinfScan) g.__reinfScan();
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------
  //  📖 图鉴：把本关"已遭遇"的怪物写进大地图存档
  // ---------------------------------------------------------------
  var lastSeenSig = '';
  function syncCodex(g) {
    try {
      var keys = codexKeysFor(g);
      if (!keys.length) return;
      var sig = keys.slice().sort().join(',');
      if (sig === lastSeenSig) return;
      lastSeenSig = sig;
      var sv = readSave();
      sv.v = 1;
      sv.seen = sv.seen || {};
      var changed = false;
      keys.forEach(function (k) { if (!sv.seen[k]) { sv.seen[k] = 1; changed = true; } });
      if (changed) {
        writeSave(sv);
        post({ __src: 'earthDefense', type: 'codex', seen: keys });
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------
  //  胜负上报
  // ---------------------------------------------------------------
  function report(win, g) {
    var st = starsFor(g.lives);
    var s = readSave();
    s.v = 1;
    s.stars = s.stars || {};
    if (win) {
      s.cleared = Math.max(s.cleared || 0, Math.min(MAX_LEVELS, levelId + 1));
      s.stars[levelId] = Math.max(s.stars[levelId] || 0, st);
    } else {
      s.cleared = Math.max(0, s.cleared || 0);
    }
    s.lastPlayed = levelId;
    try {
      var bx = codexKeysFor(g);
      if (bx.length) {
        s.seen = s.seen || {};
        bx.forEach(function (k) { s.seen[k] = 1; });
      }
    } catch (e) {}
    writeSave(s);

    post({
      __src: 'earthDefense',
      type: 'result',
      id: levelId,
      win: !!win,
      stars: st,
      lives: g.lives,
      wave: g.wave
    });

    if (win) { achOnWin(g); injectNextBtn(); }
  }

  // 先尝试注入（胜利面板是静态的，提前挂上更稳）
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectNextBtn);
  } else {
    injectNextBtn();
  }
  setTimeout(injectNextBtn, 800);

  setInterval(function () {
    try { var gg = getGame(); if (window.P2MARKS && gg) window.P2MARKS.install(gg); } catch (e) {}
    var g = hookGame();
    if (!g) return;
    syncCodex(g);
    hookAch(g);
    achPoll(g);
    applyDifficulty(g);
    // 旧星之祭坛加成已停用；由 marks.js 月辉刻印接管。
    var ended = !!(g.gameWon || g.gameOver);
    if (!ended && resultReported) resultReported = false;
    if (ended && !resultReported) {
      resultReported = true;
      report(!!g.gameWon, g);
    }
  }, 400);

})();
