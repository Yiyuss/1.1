// 防禦模式規則：地圖路線、難度、怪物能力、大魔王、塔的二選一、兩座新塔、紀錄。
// 要加地圖：在 MAPS 加一筆（pic 是選圖卡片，放 assets/images），並在 js/config.js 的 MAPS 和 grid-defense 開放同一個 id。
// 紀錄存在自己的鍵 defense_record_v1，主體引繼碼會一起帶走（save_code.js 的 dr）。
(function () {
    const C = TD_CONFIG;

    // 遊戲自己的時鐘：暫停會停、2 倍速會變快。塔和建造都看這個，不看 Date.now()
    const TDClock = { t: Date.now(), now() { return this.t; } };

    // ===== 怪物。dmg＝走進主堡扣幾滴；armor＝每一下少受多少傷害（至少吃三成） =====
    Object.assign(C.ENEMIES.ZOMBIE, { dmg: 1 });
    Object.assign(C.ENEMIES.FAST_ZOMBIE, { dmg: 1, tip: '跑得快' });
    Object.assign(C.ENEMIES.TANK_ZOMBIE, { dmg: 1, armor: 8, tip: '護甲：每一下少受 8 點傷害' });
    Object.assign(C.ENEMIES.BOSS_ZOMBIE, { dmg: 5, tip: '走進主堡扣 5 滴血' });
    Object.assign(C.ENEMIES, {
        JELLY: { name: '果凍怪', hp: 140, speed: 190, reward: 12, size: 34, dmg: 1, split: 2, tip: '打倒後分裂成 2 隻小果凍' },
        MINI: { name: '小果凍', hp: 35, speed: 230, reward: 1, size: 20, dmg: 1, coins: 0, tip: '果凍怪分裂出來的' },
        HEALER: { name: '補血菇', hp: 160, speed: 180, reward: 20, size: 34, dmg: 1, heal: .06, tip: '會幫旁邊的怪補血，優先打倒' },
        GHOST: { name: '棉花幽靈', hp: 80, speed: 220, reward: 18, size: 32, dmg: 1, noSlow: true, tip: '不怕減速和冰凍' },
        KING_GIANT: { name: '糖果巨人', hp: 4000, speed: 90, reward: 400, size: 84, dmg: 20, king: true, stomp: 6000, tip: '每 6 秒跺腳，附近的塔會暈 2 秒' },
        KING_QUEEN: { name: '果凍女王', hp: 8000, speed: 95, reward: 700, size: 84, dmg: 20, king: true, summon: 5000, tip: '每 5 秒召喚 4 隻小果凍' },
        KING_DRAGON: { name: '焦糖魔龍', hp: 15000, speed: 90, reward: 1200, size: 92, dmg: 30, king: true, stomp: 8000, rage: true, tip: '血剩一半會開護盾 3 秒，然後加速' }
    });
    const KINGS = ['KING_GIANT', 'KING_QUEEN', 'KING_DRAGON'];

    // ===== 塔。升到等級 4 之後，下一級要二選一 =====
    const BRANCH_AT = 3;
    C.TOWERS.ARROW.branches = {
        A: { name: '連射', desc: '攻擊快很多，每下傷害少一點', rate: .6, dmg: .72 },
        B: { name: '重擊', desc: '一發打穿 3 隻，而且無視護甲', rate: 1.6, dmg: 1.7, pierce: 3, pierceArmor: true }
    };
    C.TOWERS.MAGIC.branches = {
        A: { name: '大爆炸', desc: '爆炸範圍加大六成', splash: 1.6 },
        B: { name: '燃燒', desc: '打中後再燒 3 秒', dmg: .9, burn: .6 }
    };
    C.TOWERS.SLOW.branches = {
        A: { name: '急凍', desc: '每 5 發把目標凍住 0.8 秒', freezeEvery: 5, freeze: 800 },
        B: { name: '寒霜', desc: '減速變成一整圈', frost: 95 }
    };
    C.TOWERS.CANNON = {
        name: '糖果砲台', cost: 300, buildTime: 5, damage: 90, range: 420, fireRate: 2600, projectileSpeed: 420, projectileType: 'candy',
        splashRadius: 90, minRange: 130, art: 'cannon', desc: '超遠範圍砲擊',
        upgrades: [
            { cost: 350, damage: 140, range: 450, fireRate: 2500, splashRadius: 95 }, { cost: 550, damage: 200, range: 480, fireRate: 2400, splashRadius: 100 },
            { cost: 750, damage: 280, range: 510, fireRate: 2300, splashRadius: 105 }, { cost: 1000, damage: 370, range: 540, fireRate: 2200, splashRadius: 110 },
            { cost: 1300, damage: 480, range: 580, fireRate: 2100, splashRadius: 120 }],
        branches: { A: { name: '雙管', desc: '一次打兩發', dmg: .7, shots: 2 }, B: { name: '震撼', desc: '打中會讓怪停 0.5 秒', stun: 500 } }
    };
    C.TOWERS.SPEAKER = {
        name: '加油音箱', cost: 250, buildTime: 4, damage: 0, range: 180, fireRate: 1000, projectileSpeed: 1, projectileType: 'none',
        buff: .12, art: 'speaker', desc: '旁邊的塔變強',
        upgrades: [
            { cost: 250, buff: .15, range: 195 }, { cost: 400, buff: .18, range: 210 }, { cost: 550, buff: .22, range: 225 },
            { cost: 750, buff: .26, range: 240 }, { cost: 1000, buff: .30, range: 260 }],
        branches: { A: { name: '熱血', desc: '傷害加成再多四成', buffMul: 1.4 }, B: { name: '快板', desc: '傷害加成少一點，射速加 25%', buffMul: .7, haste: .25 } }
    };
    C.TOWERS.ARROW.desc = '射速快，打單隻'; C.TOWERS.MAGIC.desc = '爆炸打一片'; C.TOWERS.SLOW.desc = '讓怪走慢';
    const TOWER_ORDER = ['ARROW', 'MAGIC', 'SLOW', 'CANNON', 'SPEAKER'];
    const PRIORITY = [['nearest', '離塔最近'], ['first', '最快到主堡'], ['strongest', '血最多'], ['weakest', '血最少'], ['fastest', '跑最快']];

    // ===== 難度。普通＝原本的數值 =====
    const DIFFS = {
        normal: { id: 'normal', name: '普通', color: '#4fb463', hp: 1, speed: 1, prep: 60, early: 0, more: 1, affixEvery: 0, lines: ['原本的難度', '第 10、20、30 波有大魔王'] },
        hard: { id: 'hard', name: '困難', color: '#e08a2e', hp: 1.5, speed: 1, prep: 45, early: 3, more: 1.6, affixEvery: 5, tint: ['#ffcf9c', .34], lines: ['怪物血量 1.5 倍', '特殊怪更早出現，也更多', '每 5 波有一次「變異波」', '準備時間 45 秒，天色變黃昏'] },
        nightmare: { id: 'nightmare', name: '惡夢', color: '#a24fd0', hp: 2.2, speed: 1.1, prep: 35, early: 5, more: 2.2, affixEvery: 1, tint: ['#a08fd8', .42], lines: ['怪物血量 2.2 倍，跑快一成', '每一波都是變異波', '準備時間 35 秒，天色變紫夜'] },
        endless: { id: 'endless', name: '無盡', color: '#3c8fd6', hp: 1, speed: 1, prep: 45, early: 0, more: 1, affixEvery: 5, endless: true, tint: ['#a9d8ff', .28], lines: ['前 30 波跟普通一樣', '30 波之後越來越強，沒有終點', '會記錄你撐到第幾波'] }
    };
    const AFFIX = [
        { id: 'swift', name: '狂奔', desc: '全部的怪快 15%', color: '#ffd84d' }, { id: 'iron', name: '鐵甲', desc: '全部的怪多 6 點護甲', color: '#b9c4d6' },
        { id: 'regen', name: '再生', desc: '全部的怪每秒回 2% 血', color: '#7be08a' }, { id: 'jelly', name: '黏黏', desc: '果凍怪變三倍', color: '#ff9fcf' }];

    // ===== 地圖。routes 是格子座標 [列, 欄]，一格 80px，整張 27 列 × 48 欄；w 是出怪比重 =====
    const MAPS = {
        'defense-1': { id: 'defense-1', name: '魔法糖果煉金坊', theme: 'candy', pic: 'defense_map1.jpg', base: { X: 1920, Y: 1080 }, routes: null },
        'defense-2': {
            id: 'defense-2', name: '薄荷雪鎮', theme: 'snow', pic: 'defense_map2.jpg', base: { X: 3080, Y: 1080 }, hp: 1.2,
            routes: [
                { name: '西北路線', w: 2, p: [[3, 0], [3, 30], [7, 30], [7, 6], [11, 6], [11, 28], [13, 28], [13, 38]] },
                { name: '西南路線', w: 2, p: [[23, 0], [23, 30], [19, 30], [19, 6], [15, 6], [15, 28], [13, 28], [13, 38]] },
                { name: '東側近路', w: 1, p: [[0, 46], [2, 46], [2, 34], [5, 34], [5, 45], [8, 45], [8, 34], [10, 34], [10, 45], [13, 45], [13, 38]] }]
        }
    };

    const move = (list, from, to, n) => { const a = list.find(e => e.type === from); if (!a || n < 1) return; n = Math.min(n, a.count - 1); if (n < 1) return; a.count -= n; const b = list.find(e => e.type === to); if (b) b.count += n; else list.push({ type: to, count: n }); };

    // perk＝選到的角色的 defensePerk（js/config.js）
    function build(mapId, diffId, perk) {
        const M = MAPS[mapId] || MAPS['defense-1'], D = DIFFS[diffId] || DIFFS.normal, cfg = Object.assign({}, C);
        cfg.MAPDEF = M; cfg.DIFF = D; cfg.PERK = perk || {}; cfg.BASE = Object.assign({}, C.BASE, M.base); cfg.BASE.MAX_HEALTH += cfg.PERK.baseHp || 0;
        cfg.GAME = Object.assign({}, C.GAME, { WAVE_PREP_TIME: D.prep, MAX_WAVES: D.endless ? Infinity : C.GAME.MAX_WAVES });
        const memo = [];
        // 第 i 波（從 0 算）的內容。總數跟原本一樣，只是把一部分換成有能力的怪
        cfg.getWave = i => {
            if (memo[i]) return memo[i];
            const src = C.WAVES[i < 30 ? i : 25 + (i % 5)], list = src.enemies.map(e => ({ type: e.type, count: e.count })), at = i + D.early;
            const z = (list.find(e => e.type === 'ZOMBIE') || { count: 0 }).count, f = (list.find(e => e.type === 'FAST_ZOMBIE') || { count: 0 }).count;
            const af = D.affixEvery && (i + 1) % D.affixEvery === 0 ? AFFIX[Math.floor((i + 1) / D.affixEvery - 1) % AFFIX.length] : null;
            if (at >= 6 || (af && af.id === 'jelly')) move(list, 'ZOMBIE', 'JELLY', Math.ceil(z * .1 * D.more * (af && af.id === 'jelly' ? 3 : 1)));
            if (at >= 8) move(list, 'ZOMBIE', 'HEALER', Math.ceil(z * .03 * D.more));
            if (at >= 10) move(list, 'FAST_ZOMBIE', 'GHOST', Math.ceil(f * .12 * D.more));
            const king = (i + 1) % 10 === 0 ? KINGS[Math.floor(i / 10) % 3] : null;
            return memo[i] = { enemies: list, reward: i < 30 ? src.reward : 700, king, affix: af };
        };
        cfg.hpMul = i => Math.min(3, 1 + i * .1) * D.hp * (M.hp || 1) * (i >= 30 ? Math.pow(1.13, i - 29) : 1);
        // 過了 30 波，每隻只給 1 枚通用金幣，避免無盡模式變成刷錢的地方
        cfg.coinsFor = (i, e) => { const c = C.ENEMIES[e.type].coins; return c != null ? c : (i >= 30 ? 1 : 5); };
        return cfg;
    }

    // ===== 守城大招：畫面上的怪往回推 push 毫秒、停 stop 毫秒、扣最大血量的 dmg。大魔王只扣 kingDmg、停一下 =====
    const ULT = { max: 100, perSec: 2, push: 700, speed: 480, stop: 1500, dmg: .15, kingDmg: .03, kingStop: 600 };

    // ===== 紀錄 =====
    const KEY = 'defense_record_v1';
    const records = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || '{}'); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; } catch (_) { return {}; } };
    function record(mapId, diffId, wave, won) {
        const r = records(), k = mapId + '/' + diffId, o = r[k] && typeof r[k] === 'object' ? r[k] : { wave: 0, won: false };
        const best = wave > (o.wave || 0); r[k] = { wave: Math.max(o.wave || 0, wave), won: !!(o.won || won) };
        try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (_) { }
        return best;
    }

    window.TDClock = TDClock;
    window.TDRules = { MAPS, DIFFS, AFFIX, KINGS, TOWER_ORDER, PRIORITY, BRANCH_AT, ULT, build, records, record };
})();
