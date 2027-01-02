/* 第2部 · 月辉刻印（星星强化）——大地图与关卡共用的数据、界面规则、运行时效果 */
(function () {
  'use strict';
  const META = [
    { k: 'physical', icon: '🏹', name: '月弓塔 · 飞盾塔', sub: '物理', tiers: [
      { cost: 1, nm: '割裂', desc: '命中使目标流血 3 秒，每秒造成本次命中伤害的 12%。重复命中刷新时间。' },
      { cost: 2, nm: '裂创', desc: '流血提高到每秒 18%，最多叠 2 层。' }
    ] },
    { k: 'magic', icon: '🔮', name: '秘法塔 · 星坠塔', sub: '法术', tiers: [
      { cost: 1, nm: '星门放逐', desc: '每次命中 8% 概率把敌人沿原路传回 2 格；同一敌人 8 秒内不再被放逐。对大怪也生效；仅小BOSS、大BOSS免疫，免控或免击退不影响放逐。' },
      { cost: 2, nm: '星门回环', desc: '放逐概率提高到 12%，传回 3 格；同一敌人 6 秒内不再被放逐。对大怪同样生效，仅小BOSS、大BOSS免疫。' }
    ] },
    { k: 'barracks', icon: '⚔️', name: '精灵兵营 · 德鲁伊', sub: '召唤', tiers: [
      { cost: 1, nm: '重整旗鼓', desc: '所有兵营单位的阵亡重整时间缩短 20%：士兵 10→8 秒，狼 14→11.2 秒，熊 28→22.4 秒。' },
      { cost: 2, nm: '前赴后继', desc: '阵亡重整时间缩短 35%：士兵 10→6.5 秒，狼 14→9.1 秒，熊 28→18.2 秒。' }
    ] },
    { k: 'artillery', icon: '💥', name: '投石塔 · 铁砧-07', sub: '炮塔', tiers: [
      { cost: 1, nm: '炮火压制', desc: '炮塔命中使目标接下来 3 秒内造成的伤害降低 10%。重复命中只刷新时间与效果，不叠加。' },
      { cost: 2, nm: '重炮压制', desc: '压制提高到 4 秒、18%，仍不叠加。' }
    ] },
    { k: 'support', icon: '🌿', name: '月桂圣坛 · 金矿场', sub: '辅助', tiers: [
      { cost: 1, nm: '丰饶', desc: '月桂圣坛光环范围 +15%、增伤与减速效果 +10%；金矿场产金速度 +15%。' },
      { cost: 2, nm: '沃野', desc: '月桂圣坛光环范围 +25%、增伤与减速效果 +20%；金矿场产金速度 +30%。' }
    ] }
  ];
  const GROUPS = [
    { k: 'hero', icon: '🦸', name: '艾利丹', tiers: [
      { cost: 1, nm: '连珠·同星', desc: '每轮连珠箭雨第一箭标记一个目标；其存活期间本轮后续箭矢集火该目标。目标死亡后正常转火。' },
      { cost: 1, nm: '风行·回风', desc: '闪避成功后，反击伤害同时波及攻击者周围 1 格内其他敌人，副目标受到 60% 的反击伤害。' },
      { cost: 2, nm: '处决·月印渐盈', desc: '每次近战未触发处决，下一次处决率永久 +1.5 个百分点，直到成功触发一次清零。破月斩对免疫目标也计作成功。' },
      { cost: 2, nm: '荆棘·顺藤', desc: '每当有新敌人首次被这片荆棘伤到，荆棘沿它的来路再长 1 格，每片最多额外生长 3 格。' },
      { cost: 3, nm: '月刃·破妄', desc: '处决成功时：对可处决目标，额外连锁处决 1 格内最多 2 名同类敌人；对 BOSS、大怪或免疫目标，追加本次近战伤害 150% 的物理伤害。' }
    ] },
    { k: 'moon', icon: '🌙', name: '月光之怒', tiers: [
      { cost: 1, nm: '返月', desc: '每次月击直接击杀敌人，返还本次冷却 2 秒（最低 0 秒）；其他塔补刀不算。' },
      { cost: 1, nm: '月潮', desc: '月怒期间每击杀 1 个敌人，本轮额外追加 1 道月击，单次施放最多追加 8 道；追加月击的击杀也会继续触发。' },
      { cost: 3, nm: '月落无遗', desc: '月击逐道追向落区内仍存活的敌人，不再砸空地；落区清空后剩余月击停止，不会向圈外转火。' }
    ] },
    { k: 'reinf', icon: '🗡️', name: '月刃突击队', desc: '强化了援兵的装备，增加了生命值并额外增援一人。', tiers: [
      { cost: 1, nm: '先手影袭', desc: '每名月刃队员每次被召唤后的第一次攻击，即使目标未被拦截，也按背刺结算（伤害 ×1.6）；同时生命上限提高至108。' },
      { cost: 1, nm: '月影替身', desc: '每名队员第一次受到致命伤害时化作月影，继续攻击和拦截 3 秒；每名队员每次被召唤只触发一次；攻击力提高15%。' },
      { cost: 2, nm: '影跃', desc: '用背刺击杀敌人后，立刻跃到 2 格内另一名敌人背后，下一击也按背刺结算；每名队员每次被召唤最多一次。' },
      { cost: 3, nm: '三日月', desc: '每次召集额外加入 1 名满状态的月刃队员：月刃双人组→三人组；护甲提高至40%，生命上限提高至165。' }
    ] }
  ];
  window.P2MARKS = { META, GROUPS, keys: META.map(x => x.k).concat(GROUPS.map(x => x.k)) };
  if (typeof document === 'undefined' || typeof window.P2MARKS.install === 'function') return;

  // ======================= 关卡运行时 =======================
  const rt = { game: null, cfg: {}, clock: 0, moon: [], moonCtx: null, dodge: 0, capturing: false, thornQueue: [] };
  function n(k) { return Math.max(0, parseInt(rt.cfg[k], 10) || 0); }
  function readCfg() {
    if (window.__p2MarksOverride) return Object.assign({}, window.__p2MarksOverride);
    try {
      const sv = JSON.parse(localStorage.getItem('earthDefense.p2.save.v1') || '{}');
      return (sv && sv.marks && typeof sv.marks === 'object') ? sv.marks : {};
    } catch (e) { return {}; }
  }
  function kindOf(s) {
    if (!s) return '';
    const t = s.tower || s.fromTower || (s.type === 'boulder' || s.type === 'mech' || s.type === 'moonbow' || s.type === 'shield' || s.type === 'arcane' || s.type === 'starfall' ? s : null);
    const ty = t && t.type;
    if (s.isMechShot || s.isMissile || ty === 'boulder' || ty === 'mech') return 'artillery';
    if (ty === 'moonbow' || ty === 'shield') return 'physical';
    if (ty === 'arcane' || ty === 'starfall') return 'magic';
    return '';
  }
  let protoDone = false;
  function installProtos() {
    if (protoDone) return;
    protoDone = true;
    const G = () => rt.game;
    // ---------- 怪物承伤：割裂 / 星门放逐 / 炮火压制 ----------
    if (typeof Enemy !== 'undefined') {
      const oh = Enemy.prototype.takeDamage;
      Enemy.prototype.takeDamage = function (dmg, type, source, silent, ignoreRing) {
        const before = this.hp;
        const ret = oh.apply(this, arguments);
        if (!(ret > 0)) return ret;
        const g = G();
        if (!g) return ret;
        if (rt.moonCtx && type === 'true' && source === g.hero && this.hp <= 0) this.__p2MoonCredit = rt.moonCtx;
        if (rt.capturing && source === g.hero) rt.dodge = (rt.dodge || 0) + ret;
        // 荆棘实际造成伤害时记下命中，等本帧原逻辑走完再长新刺，避免边遍历边长。
        if (type === 'true' && source === g.hero && silent === true && n('hero') >= 4) {
          for (const th of g.thorns || []) {
            if ((th.__p2Grown || 0) >= 3) continue;
            let hit = false;
            for (const c of th.cells) if (distXY(this.x, this.y, c.x, c.y) <= CELL * 0.55) { hit = true; break; }
            if (hit) rt.thornQueue.push({ th, e: this });
          }
        }
        if (!this.alive || this.hp <= 0) return ret;
        const k = kindOf(source);
        if (k === 'physical' && n('physical') >= 1) {
          const lv = n('physical'), rate = lv >= 2 ? 0.18 : 0.12, max = lv >= 2 ? 2 : 1;
          // 溢出层可能还留着不足 1 点的零头；把零头交给新层，不能随旧层一起丢掉。
          let carry = 0;
          this.__p2Bleed = this.__p2Bleed || [];
          if (this.__p2Bleed.length >= max) carry = this.__p2Bleed.shift().acc || 0;
          const layer = { dps: ret * rate, left: 3, acc: carry };
          this.__p2Bleed.push(layer);
        }
        const _ic = this.cfg || {};
        // 星门是从原路把人送回去，不是硬控/击退：免控、免击退、在铁道上的
        // 普通到大型敌人都能被放逐；只有小BOSS和大BOSS不吃这一招。
        const _tier = (typeof ENEMY_TIER !== 'undefined' && ENEMY_TIER[this.type]) || _ic.tier || '';
        const _tierBoss = _tier === 'miniboss' || _tier === 'boss';
        const _unknownBoss = !_tier && (this.isBoss || _ic.isBoss);
        if (k === 'magic' && n('magic') >= 1 && !_tierBoss && !_unknownBoss &&
            this.pathPoints && this.pathIndex != null) {
          const lv = n('magic'), p = lv >= 2 ? 0.12 : 0.08, back = lv >= 2 ? 3 : 2, cd = lv >= 2 ? 6 : 8;
          if ((this.__p2WarpAt || 0) <= rt.clock && this.pathIndex > 0 && Math.random() < p) {
            // 放逐是从拦截中挣脱离场：同时解除双方的交战关系，下一帧不能还被原拦路者拖住。
            if (this.blocker) this.blocker.target = null;
            this.blocked = false;
            this.blocker = null;
            this.pathIndex = Math.max(0, this.pathIndex - back);
            const wp = this.pathPoints[this.pathIndex] || this.pathPoints[0];
            if (wp) { this.x = wp.x; this.y = wp.y; }
            this.__p2WarpAt = rt.clock + cd;
            if (g.addDamageText) g.addDamageText(this.x, this.y - 28, '🌌放逐', 'magic');
          }
        }
        if (k === 'artillery' && n('artillery') >= 1) {
          const lv = n('artillery');
          this.__p2Suppress = { until: rt.clock + (lv >= 2 ? 4 : 3), pct: lv >= 2 ? 0.18 : 0.10 };
        }
        return ret;
      };
      // 直接击杀/处决入口：月怒返月与月潮
      const od = Enemy.prototype.die;
      Enemy.prototype.die = function () {
        const credit = this.__p2MoonCredit;
        if (credit) {
          this.__p2MoonCredit = null;
          const h = G() && G().hero;
          if (h && n('moon') >= 1) h.moonCd = Math.max(0, (h.moonCd || 0) - 2);
          if (n('moon') >= 2 && credit.added < 8) {
            const st = { x: credit.cx, y: credit.cy, delay: 0.06, dmg: credit.dmg, volley: credit, added: true };
            if (n('moon') >= 3) placeChase(st);
            rt.moon.push(st);
            credit.added++;
          }
        }
        return od.apply(this, arguments);
      };
    }
    // ---------- 玩家承伤：炮火压制减伤 ----------
    // 有些远程敌人让 SpitProjectile 代替自己造成伤害（source为空或炮弹本身），
    // 此时真正的开炮者在 source.enemy 上。沿所属敌人取压制，不能只查 source 本身。
    const suppressionOf = function (source) {
      if (!source) return null;
      const own = source.__p2Suppress;
      if (own && own.until > rt.clock) return own;
      const owner = source.enemy && source.enemy.__p2Suppress;
      return owner && owner.until > rt.clock ? owner : null;
    };
    ['ElfSoldier', 'Reinforce', 'GenieMerc', 'MinerWorker', 'WolfUnit', 'BearUnit', 'MechTower'].forEach(function (name) {
      let P;
      try { P = eval(name); } catch (e) { return; }
      if (!P || !P.prototype || typeof P.prototype.takeDamage !== 'function' || P.prototype.__p2MarksTake) return;
      const orig = P.prototype.takeDamage;
      P.prototype.takeDamage = function (dmg, type, source) {
        const sup = suppressionOf(source);
        if (typeof dmg === 'number' && sup) dmg *= 1 - sup.pct;
        return orig.call(this, dmg, type, source);
      };
      P.prototype.__p2MarksTake = true;
    });
    // ---------- 英雄：连珠同星、处决刻印、破妄、回风 ----------
    if (typeof Hero !== 'undefined') {
      const HP = Hero.prototype;
      HP.__origTake = HP.takeDamage;
      HP.takeDamage = function (dmg, type, source) {
        const sup = suppressionOf(source);
        if (sup) dmg *= 1 - sup.pct;
        if (n('hero') < 2) {
          return HP.__origTake.call(this, dmg, type, source);
        }
        // 反击可能当场击杀来源；回风溅射要记住来源遇袭时的位置。
        const sourceX = source && source.x, sourceY = source && source.y;
        // 减伤与闪避反击的捕获
        rt.capturing = true; rt.dodge = 0;
        let r;
        try { r = HP.__origTake.call(this, dmg, type, source); } finally { rt.capturing = false; }
        const actualCounter = rt.dodge || 0;
        if (actualCounter > 0 && source) {
          const splash = actualCounter * 0.6;
          const g = G();
          for (const e of g.enemies.slice()) {
            if (e === source || !e.alive || e.hp <= 0) continue;
            if (distXY(e.x, e.y, sourceX, sourceY) <= CELL) e.takeDamage(splash, 'physical', this, true);
          }
        }
        return r;
      };
      HP.combatUpdate = function (dt) { enhancedCombat(this, dt); };
      HP.updatePassives = function (dt) { enhancedPassives(this, dt); };
      const oc = HP.castMoonFury;
      HP.castMoonFury = function (wx, wy) {
        const before = G().strikes.length;
        const ok = oc.call(this, wx, wy);
        if (ok && n('moon') >= 1) {
          const g = G(), s = this.getScale();
          const arr = g.strikes.splice(before);
          const v = { cx: wx, cy: wy, dmg: [Math.floor(30 * s), Math.floor(40 * s)], added: 0, kills: 0, alive: true };
          for (const st of arr) {
            st.volley = v;
            if (n('moon') >= 3) placeChase(st);
            rt.moon.push(st);
          }
          if (g.showToast) g.showToast('🌙 月光之怒！');
        }
        return ok;
      };
    }
    // ---------- 月刃突击队 ----------
    if (typeof Reinforce !== 'undefined') {
      const RP = Reinforce.prototype;
      RP.strike = reinforceStrike;
      const ot = RP.takeDamage, ou = RP.update;
      RP.takeDamage = function (dmg, type, source) {
        if (this.__p2ShadowT > 0) return;
        const r = ot.call(this, dmg, type, source);
        if (this.hp <= 0 && n('reinf') >= 2 && !this.__p2ShadowUsed) {
          this.__p2ShadowUsed = true; this.__p2ShadowT = 3; this.hp = 1;
          if (G().addDamageText) G().addDamageText(this.x, this.y - 30, '🌘月影替身', 'shield');
        }
        return r;
      };
      RP.update = function (dt) {
        if (this.__p2ShadowT > 0) {
          this.__p2ShadowT -= dt;
          if (this.__p2ShadowT <= 0) { this.__p2ShadowT = 0; this.hp = 0; this.releaseTarget(); return false; }
          this.hp = 1;
          // 月影期间原10秒存在时间不能先把队员送走；保证影子能完整撑过3秒。
          this.lifeTime = Math.max(this.lifeTime, this.__p2ShadowT + dt);
        }
        return ou.call(this, dt);
      };
      // 默认不触发旧 bridge 加成的英雄单位额外扫描；新效果全部由本文件负责。
      // 月刃的星辉强化除四档特技外，也重新接入装备成长：
      // 生命 +20%（90→108）、攻击 +15%（20–26→23–30）、末档护甲40%与生命165；存活时间保持基础10秒。
      function applyReinforceGear(r) {
        const lv = n('reinf');
        if (!r || lv < 1) return;
        r.maxHp = lv >= 4 ? 165 : 108;
        r.hp = r.maxHp;
        if (lv >= 2) r.damage = [Math.round(20 * 1.15), Math.round(26 * 1.15)];
        if (lv >= 4) r.armor = 0.40;
        r.__p2GearLv = lv;
      }
      window.__p2PlaceReinforceOrig = window.placeReinforce;
      if (typeof window.placeReinforce === 'function') {
        window.placeReinforce = function (wx, wy) {
          const before = G().reinforces.length;
          const ok = window.__p2PlaceReinforceOrig.apply(this, arguments);
          if (!ok) return ok;
          const fresh = G().reinforces.slice(before);
          for (const member of fresh) applyReinforceGear(member);
          if (n('reinf') >= 4 && fresh.length === 2) {
            // 原函数会把坐标吸附到可行走点；按实际入场位置补第三名，保证满状态落地。
            const right = fresh[1];
            const r = new Reinforce(right.x + 24, right.y, right.x + 24, right.y);
            r.full = true; applyReinforceGear(r); G().reinforces.push(r);
            if (G().showToast) G().showToast('🗡️ 三日月！月刃三人组入场！');
          }
          return ok;
        };
      }
    }
    // ---------- 精灵兵营 / 德鲁伊：重整旗鼓、前赴后继 ----------
    ['ElfSoldier', 'WolfUnit', 'BearUnit'].forEach(function (name) {
      let P;
      try { P = eval(name); } catch (e) { return; }
      if (!P || !P.prototype || typeof P.prototype.die !== 'function' || P.prototype.__p2MarksRespawn) return;
      const origDie = P.prototype.die;
      P.prototype.die = function () {
        const r = origDie.apply(this, arguments);
        const lv = n('barracks');
        if (this.state === 'respawning' && this.respawnTimer > 0) {
          if (lv >= 2) this.respawnTimer *= 0.65;
          else if (lv >= 1) this.respawnTimer *= 0.8;
        }
        return r;
      };
      P.prototype.__p2MarksRespawn = true;
    });
    // 原版兵营在“全员同时倒地”时会把三人的重整计时统一成最大值。
    // 这会把先倒、已经按强化缩减过的士兵又拉回满时长；这里只保护强化生效时的个人计时。
    if (typeof Barracks !== 'undefined' && Barracks.prototype && typeof Barracks.prototype.update === 'function' && !Barracks.prototype.__p2MarksTimedSquad) {
      const origBarracksUpdate = Barracks.prototype.update;
      Barracks.prototype.update = function (dt) {
        const before = (this.soldiers || []).map(s => s && s.state === 'respawning' ? s.respawnTimer : null);
        const ret = origBarracksUpdate.apply(this, arguments);
        if (n('barracks') >= 1 && isFinite(dt) && dt > 0) {
          for (let i = 0; i < before.length; i++) {
            const s = this.soldiers[i];
            if (before[i] !== null && s && s.state === 'respawning') {
              s.respawnTimer = Math.max(0, before[i] - dt);
            }
          }
        }
        return ret;
      };
      Barracks.prototype.__p2MarksTimedSquad = true;
    }
    // ---------- 月桂圣坛光环 / 金矿场：丰饶 ----------
    installSupportHooks();
    // ---------- 每帧计时、流血、月击 ----------
    if (typeof Game !== 'undefined') {
      const oup = Game.prototype.update;
      Game.prototype.update = function (dt) {
        if (!rt.game || rt.game !== this) {
          rt.game = this; rt.cfg = readCfg();
          rt.moon = []; rt.moonCtx = null; rt.clock = 0; rt.dodge = 0; rt.capturing = false; rt.thornQueue = [];
        }
        const active = isFinite(dt) && dt > 0 && !this.paused && !this.gameOver && !this.gameWon && !this.interlude;
        if (active) rt.clock += dt;
        if (active) {
          tickBleed(dt);
          tickMoon(dt);
        }
        const res = oup.apply(this, arguments);
        if (active) processThornHits();
        return res;
      };
    }
  }
  // ====== 英雄战斗 ======
  function enhancedCombat(h, dt) {
    h.attackTimer -= dt;
    let melee = null, md = h.meleeRange, ranged = null, rd = h.rangedRange;
    for (const e of rt.game.enemies) {
      if (!e.alive || e.hp <= 0 || e.stealthed) continue;
      const d = distXY(h.x, h.y, e.x, e.y);
      if (!e.isFlying && d <= md) { melee = e; md = d; }
      if (d <= rd) { ranged = e; rd = d; }
    }
    const target = melee || ranged;
    if (h.target && (!h.target.alive || h.target.hp <= 0)) {
      if (h.target.blocker === h) { h.target.blocked = false; h.target.blocker = null; }
      h.target = null;
    }
    if (target && target.alive && target.hp > 0) {
      if (h.target && h.target !== target && h.target.blocker === h) { h.target.blocked = false; h.target.blocker = null; }
      h.inCombat = true; h.outOfCombatTimer = 3; h.state = h.moving ? 'moving' : 'fighting'; h.target = target;
      if (melee) {
        if (!target.blocked) { target.blocked = true; target.blocker = h; }
        if (h.attackTimer <= 0) {
          h.attackTimer = 0.8;
          const lv = n('hero'), eligible = !target.isBoss && !target.cfg.uppercutImmune;
          let chance = 0.04 + 0.005 * (h.level - 1);
          if (lv >= 3) chance += h.__p2MoonMarkBonus || 0;
          const success = Math.random() < Math.min(1, chance);
          let executed = false;
          const normalMelee = () => {
            target.heroEngaged = true; h.meleeNow = true;
            const dmg = randRange(h.getDamage()[0], h.getDamage()[1]) * (h.dmgBuffFactor || 1);
            target.takeDamage(dmg, 'physical', h);
            h.meleeNow = false;
            return dmg;
          };
          if (eligible && success) {
            executed = true;
            rt.game.addDamageText(target.x, target.y - 30, '🌙处决!', 'true');
            target.heroEngaged = true; target.hp = 0; target.die();
            if (lv >= 5) {
              let chained = 0;
              const tx = target.x, ty = target.y;
              for (const e of rt.game.enemies.slice()) {
                if (chained >= 2 || e === target || !e.alive || e.hp <= 0) continue;
                if (e.isBoss || e.cfg.uppercutImmune) continue;
                if ((e.type === target.type || e.cfg === target.cfg) && distXY(e.x, e.y, tx, ty) <= CELL) {
                  rt.game.addDamageText(e.x, e.y - 28, '🌙连锁处决!', 'true');
                  e.heroEngaged = true; e.hp = 0; e.die(); chained++;
                }
              }
            }
          } else {
            // 破月斩也走正常的处决判定；对免疫目标判定成功时，普攻之外追加150%物理伤害。
            const dmg = normalMelee();
            if (lv >= 5 && !eligible && success) {
              executed = true;
              rt.game.addDamageText(target.x, target.y - 30, '🌙破月斩!', 'true');
              if (target.alive && target.hp > 0) {
                h.meleeNow = true;
                target.takeDamage(dmg * 1.5, 'physical', h);
                h.meleeNow = false;
              }
            }
          }
          if (lv >= 3) {
            if (executed) h.__p2MoonMarkBonus = 0;
            else h.__p2MoonMarkBonus = Math.min(1, (h.__p2MoonMarkBonus || 0) + 0.015);
          }
        }
      } else {
        if (target.blocker === h) { target.blocked = false; target.blocker = null; }
        if (h.attackTimer <= 0) {
          h.attackTimer = 0.9; target.heroEngaged = true;
          rt.game.projectiles.push(new HeroArrow(h, target));
        }
      }
    } else {
      if (h.target) { if (h.target.blocker === h) { h.target.blocked = false; h.target.blocker = null; } h.target = null; }
      if (h.state === 'fighting') h.state = 'idle';
    }
  }
  function enhancedPassives(h, dt) {
    const lv = n('hero'), g = rt.game;
    h.burstTimer -= dt;
    if (h.burstTimer <= 0) {
      h.burstTimer = Math.max(8, 18 - 0.5 * (h.level - 1));
      h.burstQueue = 5 + Math.floor(h.level / 5); h.burstTick = 0;
      h.__p2BurstLock = null; h.__p2BurstFired = 0;
    }
    if (h.burstQueue > 0) {
      h.burstTick -= dt;
      if (h.burstTick <= 0) {
        h.burstTick = 0.15; h.burstQueue--;
        let best = null, bd = h.rangedRange;
        for (const e of g.enemies) {
          if (!e.alive || e.hp <= 0 || e.stealthed) continue;
          const d = distXY(h.x, h.y, e.x, e.y);
          if (d <= bd) { bd = d; best = e; }
        }
        if (!best) { h.burstQueue = 0; h.__p2BurstLock = null; }
        else {
          if (lv >= 1) {
            if (h.__p2BurstFired === 0) h.__p2BurstLock = best;
            else if (h.__p2BurstLock && (!h.__p2BurstLock.alive || h.__p2BurstLock.hp <= 0 || h.__p2BurstLock.stealthed || distXY(h.x, h.y, h.__p2BurstLock.x, h.__p2BurstLock.y) > h.rangedRange)) h.__p2BurstLock = null;
            if (h.__p2BurstFired > 0 && h.__p2BurstLock) best = h.__p2BurstLock;
            h.__p2BurstFired++;
          }
          best.heroEngaged = true; g.projectiles.push(new HeroArrow(h, best));
        }
      }
    }
    h.thornTimer -= dt;
    if (h.thornTimer <= 0) h.thornTimer = h.spawnThorns() ? 20 : 1;
  }
  // ====== 月怒（返月/月潮/月落无遗） ======
  function placeChase(st) {
    const g = rt.game, v = st.volley, list = [];
    for (const e of g.enemies) if (e.alive && e.hp > 0 && distXY(e.x, e.y, v.cx, v.cy) <= CELL * 1.6) list.push(e);
    if (!list.length) { st.removed = true; return; }
    const e = list[Math.floor(Math.random() * list.length)];
    st.x = e.x; st.y = e.y;
  }
  function tickMoon(dt) {
    const g = rt.game;
    for (let i = rt.moon.length - 1; i >= 0; i--) {
      const st = rt.moon[i];
      if (!st.volley || !st.volley.alive) { rt.moon.splice(i, 1); continue; }
      st.delay -= dt;
      if (st.delay > 0) continue;
      // 月落无遗按每道月击落地时的战场重新索敌。施放瞬间落区为空，不应把仍在等待的月击永久标记删除（敌人可能在落地前进入落区）。
      if (st.removed && n('moon') < 3) { rt.moon.splice(i, 1); continue; }
      if (n('moon') >= 3) { st.removed = false;
        const v = st.volley, list = [];
        for (const e of g.enemies) if (e.alive && e.hp > 0 && distXY(e.x, e.y, v.cx, v.cy) <= CELL * 1.6) list.push(e);
        if (!list.length) {
          // 落区已清空：取消该轮所有尚未落下的月击，不转火圈外。
          v.alive = false; rt.moon.splice(i, 1); continue;
        }
        // 逐道追向落区内仍存活的敌人（优先尚未被本轮后续瞄准的目标）
        v.chaseSeen = v.chaseSeen || new WeakSet();
        const fresh = list.find(e => !v.chaseSeen.has(e)) || list[Math.floor(Math.random() * list.length)];
        v.chaseSeen.add(fresh);
        st.x = fresh.x; st.y = fresh.y;
      }
      rt.moon.splice(i, 1);
      g.addEffect('moonstrike', st.x, st.y, 24);
      rt.moonCtx = st.volley;
      for (const e of g.enemies.slice()) {
        if (!e.alive || e.hp <= 0) continue;
        if (distXY(e.x, e.y, st.x, st.y) <= CELL * 0.7) {
          e.heroEngaged = true;
          e.takeDamage(randRange(st.dmg[0], st.dmg[1]), 'true', g.hero);
          if (e.alive && e.hp > 0) { e.slowFactor = Math.min(e.slowFactor || 1, 0.5); e.slowTimer = Math.max(e.slowTimer || 0, 5); }
        }
      }
      rt.moonCtx = null;
    }
  }
  function tickBleed(dt) {
    if (n('physical') < 1) return;
    const g = rt.game;
    for (const e of g.enemies.slice()) {
      if (!e.alive || !e.__p2Bleed || !e.__p2Bleed.length) continue;
      for (const l of e.__p2Bleed) {
        const tick = Math.min(dt, l.left);
        // 原伤害结算有“非零至少为1”的保底；按帧分别丢0.54点会被抬成1点。
        // 把同一层的零头累积起来，够1点再统一结算，流血才真是每秒12%/18%。
        if (e.alive && e.hp > 0 && tick > 0) {
          l.acc = (l.acc || 0) + l.dps * tick;
          if (l.acc >= 1) {
            const amount = l.acc;
            l.acc = 0;
            e.takeDamage(amount, 'true', null, true);
          }
        }
        l.left = Math.max(0, l.left - dt);
        // 到期时不足1点的零头按四舍五入结算：≥0.5补足整1点，<0.5舍去。
        // 原版单次伤害会把任何正零头抬成1点，所以只能在这里判断一次，避免每帧被抬高。
        if (l.left <= 0 && (l.acc || 0) >= 0.5 && e.alive && e.hp > 0) {
          e.takeDamage(l.acc, 'true', null, true);
          l.acc = 0;
        }
      }
      e.__p2Bleed = e.__p2Bleed.filter(l => l.left > 0 && e.alive && e.hp > 0);
    }
  }
  // ====== 荆棘顺藤 ======
  function processThornHits() {
    if (n('hero') < 4 || !rt.game) { rt.thornQueue = []; return; }
    const q = rt.thornQueue; rt.thornQueue = [];
    for (const hit of q) {
      const th = hit.th, e = hit.e;
      if (!th || (th.__p2Grown || 0) >= 3) continue;
      th.__p2Seen = th.__p2Seen || new WeakSet();
      if (th.__p2Seen.has(e)) continue;
      th.__p2Seen.add(e);
      const pts = e.pathPoints;
      // 每条出怪路线各自生成一份坐标对象：A路与B路可能经过同一格却不是同一个对象。
      // 用坐标匹配路线格，不能只用 indexOf 比较对象引用，否则换条路来的敌人踩到荆棘不会生长。
      const sameCell = (a, b) => a && b && Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;
      let idx = -1;
      for (let i = 0; i < pts.length; i++) {
        if (th.cells.some(c => sameCell(c, pts[i]))) { idx = i; break; }
      }
      const prev = pts[idx - 1];
      if (idx > 0 && prev && !th.cells.some(c => sameCell(c, prev))) { th.cells.push(prev); th.__p2Grown = (th.__p2Grown || 0) + 1; }
    }
  }
  // ====== 月刃：先手影袭 / 影跃 / 三日月（三日月由 placeReinforce 处理） ======
  function reinforceStrike(target) {
    const self = this, g = rt.game, lv = n('reinf');
    let dmg = randRange(self.damage[0], self.damage[1]) * (self.dmgBuffFactor || 1);
    let backstab = !!(target.blocked && target.blocker && target.blocker !== self);
    if (lv >= 1 && !self.__p2FirstUsed) { self.__p2FirstUsed = true; if (!backstab) { dmg *= 1.6; backstab = true; } }
    if (self.__p2LeapBackstab) { self.__p2LeapBackstab = false; if (!backstab) { dmg *= 1.6; backstab = true; } }
    self.meleeNow = true;
    target.takeDamage(dmg, 'physical', self);
    self.meleeNow = false;
    if (backstab) g.addDamageText(target.x, target.y - 36, '🗡️背刺!', 'true');
    if (backstab && target.hp <= 0 && lv >= 3 && !self.__p2LeapUsed) {
      // 每名队员每次被召唤最多影跃一次
      const cands = g.enemies.filter(e => e !== target && e.alive && e.hp > 0 && !e.isFlying && !e.stealthed && distXY(e.x, e.y, self.x, self.y) <= CELL * 2);
      if (cands.length) {
        let best = cands[0], bd = distXY(cands[0].x, cands[0].y, self.x, self.y);
        for (const e of cands) { const d = distXY(e.x, e.y, self.x, self.y); if (d < bd) { bd = d; best = e; } }
        self.releaseTarget();
        let dx = -1, dy = 0;
        const pts = best.pathPoints;
        if (pts && best.pathIndex > 0 && pts[best.pathIndex - 1]) {
          const p = pts[best.pathIndex - 1]; const dd = Math.hypot(best.x - p.x, best.y - p.y) || 1;
          dx = (p.x - best.x) / dd; dy = (p.y - best.y) / dd;
        }
        self.x = best.x + dx * CELL * 0.4; self.y = best.y + dy * CELL * 0.4;
        self.target = best; self.attackTimer = 0; self.__p2LeapBackstab = true; self.__p2LeapUsed = true;
        g.addDamageText(self.x, self.y - 30, '🌑影跃!', 'shield');
      }
    }
  }
  // ====== 丰饶：月桂光环 / 金矿场 ======
  function installSupportHooks() {
    try {
      if (typeof LaurelTower !== 'undefined' && LaurelTower.prototype.applyAura && !LaurelTower.prototype.__p2MarksAura) {
        const LP = LaurelTower.prototype;
        const og = LP.getRangePx;
        LP.getRangePx = function () {
          const lv = n('support');
          return og.call(this) * (lv >= 2 ? 1.25 : lv >= 1 ? 1.15 : 1);
        };
        // 完整接回原版光环：攻速光环不额外增幅，只强化荆棘领域的减速与战旗激励的增伤。
        LaurelTower.prototype.applyAura = function () {
          const g = rt.game, lv = n('support'), effMul = lv >= 2 ? 1.2 : lv >= 1 ? 1.1 : 1;
          const range = this.getRangePx();
          const bonus = this.getAuraBonus();
          // 攻速光环：范围内所有防御塔（多座圣坛取最高值，不叠加）。
          for (let t of g.towers) {
            if (t === this) continue;
            if (distXY(this.x, this.y, t.x, t.y) <= range + 1) {
              const hb = t.atkDebuffTimer > 0 ? 0.5 : (t.alchDebuffTimer > 0 ? 0.75 : 1);
              t.hasteFactor = Math.max(t.hasteFactor || hb, hb * (1 + bonus));
            }
          }
          // 技能一【荆棘领域】：光环内地面敌人减速，减速幅度按丰饶倍率提升。
          if (this.hasSkill('荆棘领域')) {
            const sk = this.getSkillLevel('荆棘领域');
            const slow = (sk === 1 ? 0.20 : 0.30) * effMul;
            for (let e of g.enemies) {
              if (!e.alive || e.hp <= 0 || e.isFlying) continue;
              if (distXY(this.x, this.y, e.x, e.y) <= range) {
                e.slowFactor = Math.min(e.slowFactor, 1 - slow);
                e.slowTimer = Math.max(e.slowTimer, 0.25);
              }
            }
          }
          // 技能二【战旗激励】：光环内我方地面单位增伤，增伤幅度按丰饶倍率提升。
          if (this.hasSkill('战旗激励')) {
            const sk = this.getSkillLevel('战旗激励');
            const buff = (sk === 1 ? 0.20 : 0.30) * effMul;
            for (let u of getAllUnits()) {
              if (!u || u.hp <= 0 || u.state === 'respawning') continue;
              if (distXY(this.x, this.y, u.x, u.y) <= range) {
                u.dmgBuffFactor = Math.max(u.dmgBuffFactor || 1, 1 + buff);
              }
            }
          }
        };
        LP.__p2MarksAura = true;
      }
      if (typeof GoldMineTower !== 'undefined' && GoldMineTower.prototype.getIncome && !GoldMineTower.prototype.__p2MarksMine) {
        const oi = GoldMineTower.prototype.getIncome;
        GoldMineTower.prototype.getIncome = function () {
          const base = oi.call(this);
          const lv = n('support');
          // 金矿每档基础产量只有3/5/7/9。不能四舍五入到整数，否则1★的3→3被吃掉、
          // 2★的3→4又凭空多给；保留两位小数，HUD仍照常向下取整显示，钱数可精确累计。
          const raw = lv >= 2 ? base * 1.30 : lv >= 1 ? base * 1.15 : base;
          return Math.round(raw * 100) / 100;
        };
        GoldMineTower.prototype.__p2MarksMine = true;
      }
    } catch (e) {}
  }
  window.P2MARKS.install = function (g) {
    if (!g) return;
    // bridge.js 每 400ms 会再次调用 install 来保持游戏引用同步。
    // 同一个 Game 只需刷新配置；绝不能再次清空月击队列、流血层和计时器，
    // 否则刚释放的月光之怒（强化后的月击）会在下一帧被清掉。
    if (rt.game === g) { rt.cfg = readCfg(); return; }
    rt.game = g; rt.cfg = readCfg(); rt.moon = []; rt.clock = 0; rt.moonCtx = null; rt.dodge = 0; rt.capturing = false; rt.thornQueue = [];
    installProtos();
    g.__p2MarksInstalled = true;
  };
  window.P2MARKS._rt = rt;
  window.P2MARKS.readCfg = readCfg;
})();
