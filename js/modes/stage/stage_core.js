// 闖關規則核心：走、跳、踩怪、機關、招式、魔王。這支不碰畫面和網頁，node 也能跑（tools/stage_bot.js 用它試跑每一關）。
// 座標單位是像素，一格 48；關卡 15 格高。角色 x,y 是碰撞框左上角。
(function (root) {
    'use strict';
    const T = 48, ROWS = 15, H = T * ROWS, DT = 1 / 60;
    // 格子種類
    const K = { AIR: 0, GROUND: 1, BRICK: 2, BOX: 3, USED: 4, STONE: 5, PLANK: 6, ACID: 7, WET: 8, WATER: 9, BR: 10, BL: 11 }; // BR、BL＝往右、往左的輸送帶
    const solid = k => k === 1 || k === 2 || k === 3 || k === 4 || k === 5 || k === 8 || k === 10 || k === 11;
    const M = { acc: 1500, fric: 1900, wetFric: 260, wetAcc: 620, max: 320, jump: -765, up: 1680, cut: 4200, down: 2400, fall: 880, coyote: .09, buffer: .12 };
    // 水裡：按一下跳就往上游一段，靠近水面會跳出來
    const SW = { max: 235, acc: 900, fric: 620, g: 620, fall: 175, up: -300, out: -690 }, BELT = 135;

    // 九位角色。hearts 愛心數；speed、jump 是倍率；cd 招式冷卻秒數
    const CHARS = {
        margaret: { hearts: 3, skill: 'sheep', name: '綿羊出擊', cd: 3, tip: '放出綿羊，自己去撞最近的怪', feat: '平均型，最好上手' },
        dada: { hearts: 4, skill: 'glide', name: '滑翔', cd: 0, hold: true, tip: '在空中按住，慢慢飄下來', feat: '多一顆愛心' },
        rokurost: { hearts: 3, skill: 'muffin', name: '鬆餅踏板', cd: 5, tip: '在腳下變出鬆餅，站 3 秒', feat: '可以自己造路' },
        rabi: { hearts: 3, jump: 1.06, skill: 'air', name: '兔子二段跳', cd: 0, tip: '在空中再跳一次', feat: '跳得比較高' },
        pineapple: { hearts: 3, speed: 1.06, skill: 'dash', name: '法棍衝刺', cd: 2.5, tip: '往前衝一段，路上的怪都撞飛', feat: '跑得比較快' },
        elondier: { hearts: 3, skill: 'float', name: '恆星飄浮', cd: 0, hold: true, tip: '在空中按住，停在同一個高度 1.2 秒', feat: '跨大洞最安全' },
        baibaihong: { hearts: 2, skill: 'beam', name: '白夜光束', cd: 4, tip: '往前射光，怪和磚塊都打掉', feat: '愛心少一顆，火力最強' },
        cygnus: { hearts: 3, skill: 'hole', name: '黑洞', cd: 6, tip: '把旁邊的鬆餅和小怪吸過來吃掉', feat: '收集最快' },
        lilylinglan: { hearts: 3, skill: 'slam', name: '馬桶坐坐', cd: 1, tip: '在空中往下重坐，震飛附近的怪', feat: '可以坐破磚塊' }
    };
    // 怪。top：踩下去會怎樣（kill 打倒、bounce 只彈高、hurt 會受傷）
    const FOES = {
        roll: { w: 38, h: 38, top: 'kill', speed: 62, name: '捲筒紙怪' },
        duck: { w: 40, h: 34, top: 'bounce', speed: 48, turn: true, name: '黃色小鴨' },
        brush: { w: 34, h: 48, top: 'hurt', speed: 70, turn: true, name: '馬桶刷' },
        hop: { w: 38, h: 42, top: 'kill', speed: 0, name: '吸把怪' },
        bub: { w: 42, h: 42, top: 'kill', fly: true, name: '泡泡怪' },
        drip: { w: 26, h: 34, top: 'hurt', fly: true, name: '水滴' },
        fish: { w: 42, h: 28, top: 'kill', fly: true, name: '小魚' },
        puff: { w: 36, h: 34, top: 'kill', fly: true, name: '河豚' },
        boss: { w: 62, h: 92, top: 'boss', name: '魔王' }
    };

    function create(level, charId) {
        const c = CHARS[charId] || CHARS.margaret;
        const g = {
            level, charId: CHARS[charId] ? charId : 'margaret', c, w: level.w, t: Uint8Array.from(level.t), boxes: Object.assign({}, level.boxes), time: 0, muffins: 0, papers: 0, got: [0, 0, 0], deaths: 0,
            state: 'play', ev: [], ents: [], shots: [], id: 1, seed: 7, flood: level.flood ? { x: -900, on: false } : null, dirty: [],
            p: { x: level.start.x * T + 9, y: (ROWS - level.start.y) * T - 42, w: 30, h: 42, vx: 0, vy: 0, ground: false, face: 1, hp: c.hearts, inv: 0, star: 0, shield: false, coy: 0, buf: 0, cd: 0, air: 1, hover: 1.2, dash: 0, slam: false, ride: 0, warp: 0, jumpHeld: false, wet: false, stun: 0 },
            prev: {}, cp: null, bossOn: false
        };
        for (const e of level.ents) add(g, e);
        g.cp = { x: g.p.x, y: g.p.y };
        return g;
    }
    // 關卡表上的東西：x 是第幾格、y 是離最底下幾格
    function add(g, e) {
        const o = Object.assign({ id: g.id++, vx: 0, vy: 0, dir: -1, alive: true, on: false, tm: 0 }, e), f = FOES[e.k];
        if (f) { o.w = f.w; o.h = f.h; o.foe = true; o.hp = e.k === 'boss' ? 6 : 1; }
        else if (e.k === 'mv') { o.w = e.n * T; o.h = 20; }
        else if (e.k === 'fl') { o.w = e.n * T; o.h = 20; }
        else if (e.k === 'cur' || e.k === 'sh') { o.w = e.n * T; o.h = e.hh * T; } // 水流／蒸氣、蓮蓬頭：一塊範圍
        else if (e.k === 'sp') { o.w = 44; o.h = 30; }
        else if (e.k === 'wc') { o.w = 48; o.h = 64; }
        else if (e.k === 'goal') { o.w = 60; o.h = 78; }
        else if (e.k === 'ck') { o.w = 36; o.h = 90; }
        else if (e.k === 'gp') { o.w = 34; o.h = 34; }
        else { o.w = 30; o.h = 30; }
        o.x = e.x * T + (e.k === 'mv' || e.k === 'fl' || e.k === 'cur' || e.k === 'sh' ? 0 : (T - o.w) / 2); o.y = e.k === 'mv' || e.k === 'fl' ? (ROWS - 1 - e.y) * T : (ROWS - e.y) * T - o.h - (e.k === 'm' || e.k === 'gp' ? 8 : 0);
        o.x0 = o.x; o.y0 = o.y; g.ents.push(o); return o;
    }
    const at = (g, tx, ty) => tx < 0 || tx >= g.w ? K.STONE : ty < 0 || ty >= ROWS ? K.AIR : g.t[ty * g.w + tx];
    const set = (g, tx, ty, k) => { g.t[ty * g.w + tx] = k; g.dirty.push(tx); };
    const hitBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const say = (g, k, o) => g.ev.push(Object.assign({ k }, o));
    const rnd = g => (g.seed = (g.seed * 16807) % 2147483647) / 2147483647;

    // 移動加碰撞。回傳撞到哪裡
    function move(g, b, dx, dy, planks) {
        const r = { wall: false, floor: false, head: null, wet: false };
        b.x += dx;
        let y0 = Math.floor((b.y + 1) / T), y1 = Math.floor((b.y + b.h - 1) / T);
        if (dx) {
            const tx = Math.floor((dx > 0 ? b.x + b.w : b.x) / T);
            for (let y = y0; y <= y1; y++) if (solid(at(g, tx, y))) { b.x = dx > 0 ? tx * T - b.w - .01 : (tx + 1) * T + .01; r.wall = true; break; }
        }
        const foot = b.y + b.h; b.y += dy;
        const x0 = Math.floor((b.x + 2) / T), x1 = Math.floor((b.x + b.w - 2) / T);
        if (dy >= 0) {
            const ty = Math.floor((b.y + b.h) / T);
            for (let x = x0; x <= x1; x++) {
                const k = at(g, x, ty);
                if (solid(k) || (planks && k === K.PLANK && foot <= ty * T + 1)) { b.y = ty * T - b.h; r.floor = true; if (k === K.WET) r.wet = true; }
            }
        } else {
            const ty = Math.floor(b.y / T);
            const hit = []; for (let x = x0; x <= x1; x++) if (solid(at(g, x, ty))) hit.push(x);
            if (hit.length) {
                // 只擦到一點邊就讓過去，不然跳起來常常卡住
                const only = hit.length === 1 ? hit[0] : -1, over = only < 0 ? 99 : Math.min(b.x + b.w - only * T, (only + 1) * T - b.x);
                if (only >= 0 && over < 11 && planks) b.x = b.x + b.w - only * T === over ? only * T - b.w - .01 : (only + 1) * T + .01;
                else { b.y = (ty + 1) * T + .01; const mid = Math.floor((b.x + b.w / 2) / T); r.head = { x: hit.includes(mid) ? mid : hit[0], y: ty }; }
            }
        }
        return r;
    }

    function die(g, why) {
        if (g.state !== 'play') return;
        g.state = 'dead'; g.deadAt = g.time; g.deaths++; say(g, 'die', { why });
    }
    function respawn(g) {
        const p = g.p, c = g.cp; Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0, hp: g.c.hearts, inv: 1.5, star: 0, shield: false, cd: 0, dash: 0, slam: false, warp: 0, stun: 0, hover: 1.2, air: 1, ground: false });
        // 怪重新站好，撿過的鬆餅和金衛生紙不會回來
        const keep = g.ents.filter(e => !e.foe && !e.temp && e.k !== 'fl' && e.k !== 'item'); g.ents = keep; g.shots = [];
        for (const e of g.level.ents) if (FOES[e.k] || e.k === 'fl') add(g, e);
        if (g.flood) { g.flood.x = c.x - 620; g.flood.on = false; } g.bossOn = false; g.state = 'play'; say(g, 'respawn');
    }
    function hurt(g, dir) {
        const p = g.p; if (p.inv > 0 || p.star > 0 || p.dash > 0 || g.god) return;
        if (p.shield) { p.shield = false; p.inv = 1.4; say(g, 'pop'); return; }
        p.hp--; p.inv = 1.6; p.vy = -380; p.vx = dir * 260; p.slam = false; say(g, 'hurt');
        if (p.hp <= 0) die(g, 'hp');
    }
    function kill(g, e, how) {
        if (!e.alive) return;
        if (e.k === 'boss') { if (e.inv > 0) return; hitBoss(g, e, how === 'stomp' ? 1 : .5); return; }
        if (e.k === 'drip') { e.alive = false; e.back = 1.5; return; }
        e.alive = false; say(g, 'kill', { x: e.x + e.w / 2, y: e.y + e.h / 2, foe: e.k });
    }
    function hitBoss(g, e, n) {
        e.hp -= n; e.inv = 1.3; e.mode = 'dizzy'; e.tm = .9; e.vx = 0; say(g, 'bosshit', { x: e.x + e.w / 2, y: e.y });
        if (e.hp <= 0) { e.alive = false; g.shots = []; g.ents.forEach(o => { if (o.foe && o.k !== 'boss') o.alive = false; }); say(g, 'bossdown', { x: e.x + e.w / 2, y: e.y + 40 }); add(g, g.level.prize); }
    }
    function breakAt(g, x, y) { if (at(g, x, y) === K.BRICK) { set(g, x, y, K.AIR); say(g, 'brick', { x: x * T + 24, y: y * T + 24 }); return true; } return false; }
    function muffin(g, n, x, y) { g.muffins += n; say(g, 'muffin', { x, y }); if (Math.floor(g.muffins / 50) > Math.floor((g.muffins - n) / 50) && g.p.hp < 5) { g.p.hp++; say(g, 'heal'); } }
    function bump(g, x, y) {
        const k = at(g, x, y);
        g.ents.forEach(e => { if (e.foe && e.alive && !e.fly && Math.abs(e.y + e.h - y * T) < 6 && e.x + e.w > x * T && e.x < (x + 1) * T) kill(g, e, 'bump'); });
        if (k === K.BRICK) return breakAt(g, x, y);
        if (k !== K.BOX) return;
        const it = g.boxes[x + ',' + y] || 'm'; set(g, x, y, K.USED); say(g, 'box', { x: x * T + 24, y: y * T });
        if (it === 'm') return muffin(g, 1, x * T + 24, y * T - 20);
        if (it === 'mm') return muffin(g, 5, x * T + 24, y * T - 20);
        const o = add(g, { k: 'item', x, y: ROWS - y, it }); o.vy = -260; o.temp = true;
    }

    function skill(g, down, press) {
        const p = g.p, c = g.c; p.using = false;
        if (c.skill === 'glide') { if (down && !p.ground && p.vy > 95) { p.vy = 95; p.using = true; } return; }
        if (c.skill === 'float') { if (down && !p.ground && p.hover > 0 && p.vy > -60) { p.vy = 0; p.hover -= DT; p.using = true; } return; }
        if (c.skill === 'air') { if (press && !p.ground && p.coy <= 0 && p.air > 0) { p.air--; p.vy = M.jump * .92; p.cutOk = false; say(g, 'air'); } return; }
        if (!press || p.cd > 0) return;
        const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
        if (c.skill === 'sheep') g.shots.push({ k: 'sheep', x: cx - 17, y: cy - 16, w: 34, h: 28, vx: p.face * 360, vy: -200, life: 3, good: true });
        else if (c.skill === 'muffin') { if (p.ground) return; g.ents.push({ id: g.id++, k: 'mf', x: cx - 48, y: p.y + p.h + 3, w: 96, h: 20, alive: true, temp: true, life: 3, x0: 0, y0: 0 }); p.vy = Math.max(p.vy, 0); }
        else if (c.skill === 'dash') { p.dash = .26; p.vy = 0; p.vx = p.face * 640; }
        else if (c.skill === 'beam') {
            const b = { x: p.face > 0 ? cx : cx - 540, y: cy - 24, w: 540, h: 48 }; g.ents.forEach(e => { if (e.foe && e.alive && hitBox(e, b)) kill(g, e, 'beam'); });
            for (let i = 0; i < 12; i++) for (const yy of [cy - 14, cy + 14]) breakAt(g, Math.floor((cx + p.face * i * 46) / T), Math.floor(yy / T)); p.beam = .25; p.vx -= p.face * 120;
        } else if (c.skill === 'hole') p.hole = 1.5;
        else if (c.skill === 'slam') { if (p.ground) return; p.slam = true; p.vy = 900; p.vx = 0; }
        p.cd = c.cd; say(g, 'skill', { id: c.skill, x: cx, y: cy, face: p.face });
    }
    function boom(g, x, y, r) { g.ents.forEach(e => { if (e.foe && e.alive && Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < r) kill(g, e, 'boom'); }); say(g, 'boom', { x, y, r }); }

    function player(g, i, press) {
        const p = g.p, c = g.c, max = M.max * (c.speed || 1) * (p.star > 0 ? 1.15 : 1);
        for (const k of ['inv', 'star', 'cd', 'beam', 'stun']) if (p[k] > 0) p[k] -= DT;
        if (p.warp > 0) { p.warp -= DT; if (p.warp <= .35 && p.to) { p.x = p.to.x * T + 9; p.y = (ROWS - p.to.y) * T - p.h; p.to = null; p.vx = p.vy = 0; say(g, 'warpout'); } return; }
        const ax = (i.right ? 1 : 0) - (i.left ? 1 : 0); if (ax && p.dash <= 0) p.face = ax;
        if (p.dash > 0) { p.dash -= DT; p.vy = 0; if (p.dash <= 0) p.vx = p.face * max; }
        else if (!p.slam) {
            const wet = p.ground && p.wet;
            if (p.swim) { if (ax) p.vx = Math.max(-SW.max, Math.min(SW.max, p.vx + ax * SW.acc * (p.vx * ax < 0 ? 2 : 1) * DT)); else { const f = SW.fric * DT; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; } }
            else if (ax) { const a = (wet ? M.wetAcc : M.acc) * (p.vx * ax < 0 ? 1.6 : 1); const v = p.vx * ax; p.vx = (v > max ? Math.max(max, v - 900 * DT) : Math.min(max, v + a * DT)) * ax; }
            else { const f = (wet ? M.wetFric : p.ground ? M.fric : 700) * DT; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
        }
        const was0 = p.swim, cxT = Math.floor((p.x + p.w / 2) / T); p.swim = at(g, cxT, Math.floor((p.y + p.h * .55) / T)) === K.WATER; if (p.swim !== was0 && p.warp <= 0) say(g, 'swim', { x: p.x + 15, y: p.y + (p.swim ? 34 : 40) });
        p.coy = p.ground ? M.coyote : p.coy - DT; p.buf = press.jump ? M.buffer : p.buf - DT;
        if (p.swim) {
            p.slam = false; p.air = 1; p.hover = 1.2;
            if (press.jump) { const top = at(g, cxT, Math.floor((p.y - 14) / T)) !== K.WATER; p.vy = top ? SW.out : SW.up; p.cutOk = false; p.coy = p.buf = 0; p.ground = false; say(g, 'stroke', { x: p.x + 15, y: p.y + 40 }); }
        } else if (p.buf > 0 && p.coy > 0 && !p.slam) { p.vy = M.jump * Math.sqrt(c.jump || 1); p.buf = p.coy = 0; p.ground = false; p.cutOk = true; say(g, 'jump'); }
        if (p.dash <= 0 && p.swim) p.vy = p.vy < SW.up ? p.vy + 1100 * DT : Math.min(i.down ? 330 : SW.fall, p.vy + (i.down ? 1500 : SW.g) * DT);
        else if (p.dash <= 0) { const gr = p.vy < 0 ? (i.jump || !p.cutOk ? M.up : M.cut) : M.down; p.vy = Math.min(p.slam ? 1000 : M.fall, p.vy + gr * DT); }
        // 水流推人、蒸氣把人往上吹。gap 有值的會停一下再吹
        for (const e of g.ents) if (e.k === 'cur' && curOn(g, e) && hitBox(p, e)) { if (e.fx) move(g, p, e.fx * DT, 0, true); if (e.up) { p.vy = Math.max(-e.up, p.vy - 5200 * DT); p.cutOk = false; p.air = 1; p.hover = 1.2; p.slam = false; } }
        const under = p.ground ? at(g, cxT, Math.floor((p.y + p.h + 4) / T)) : 0; if (under === K.BR || under === K.BL) move(g, p, (under === K.BR ? BELT : -BELT) * DT, 0, true);
        for (const e of g.ents) if (e.k === 'sh' && shOn(g, e) === 2 && p.x + p.w > e.x + 8 && p.x < e.x + e.w - 8 && p.y + p.h > e.y) hurt(g, p.x + 15 < e.x + e.w / 2 ? -1 : 1);
        skill(g, i.skill, press.skill);
        // 站在會動的東西上，一起移動
        const oldFoot = p.y + p.h; let r = move(g, p, p.vx * DT, p.vy * DT, true); const was = p.ground; p.ground = r.floor; p.wet = r.wet; p.ride = 0;
        if (p.vy >= 0) for (const e of g.ents) if (e.alive && (e.k === 'mv' || e.k === 'fl' || e.k === 'mf') && p.x + p.w > e.x + 2 && p.x < e.x + e.w - 2 && oldFoot <= e.y + 8 + Math.max(0, (e.dy || 0)) && p.y + p.h >= e.y - 2) {
            p.y = e.y - p.h; p.ground = true; p.ride = e.id; if (e.k === 'fl' && !e.tm) { e.tm = .55; } break;
        }
        if (r.wall) { p.vx = 0; if (p.dash > 0) p.dash = 0.001; }
        if (r.head) { p.vy = Math.max(p.vy, 60); bump(g, r.head.x, r.head.y); }
        if (p.ground) {
            if (p.slam) { p.slam = false; const cx = p.x + p.w / 2, ty = Math.floor((p.y + p.h + 4) / T); let n = 0; for (const xx of [p.x + 3, p.x + p.w - 3]) if (breakAt(g, Math.floor(xx / T), ty)) n++; boom(g, cx, p.y + p.h, 150); p.vy = n ? 300 : 0; p.ground = !n; }
            else { if (!was && p.vy > 500) say(g, 'land'); p.vy = 0; }
            p.air = 1; p.hover = 1.2;
        }
        // 清潔劑
        const fx0 = Math.floor((p.x + 7) / T), fx1 = Math.floor((p.x + p.w - 7) / T), fy = Math.floor((p.y + p.h - 6) / T);
        for (let x = fx0; x <= fx1; x++) if (at(g, x, fy) === K.ACID && p.y + p.h > fy * T + 16) { hurt(g, -p.face); if (g.state === 'play' && p.vy > -300) p.vy = -520; }
        if (p.y > H + 60) die(g, 'pit');
        if (p.hole > 0) {
            p.hole -= DT; const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
            for (const e of g.ents) if (e.alive && (e.k === 'm' || (e.foe && e.k !== 'boss' && e.k !== 'drip'))) { const dx = cx - e.x - e.w / 2, dy = cy - e.y - e.h / 2, d = Math.hypot(dx, dy); if (d < 280) { const v = 420 * DT; e.x += dx / (d || 1) * v; e.y += dy / (d || 1) * v; e.on = true; if (e.foe && d < 44) kill(g, e, 'eat'); } }
        }
    }

    // 時間到就開關，跟著關卡時間走。蓮蓬頭：0 沒水、1 滴水預告、2 噴水
    const curOn = (g, e) => !e.sec || (g.time + (e.off || 0)) % e.sec < (e.duty || e.sec * .6);
    const shOn = (g, e) => { const t = (g.time + (e.off || 0)) % (e.sec || 2.8); return t < .55 ? 1 : t < .55 + (e.duty || .9) ? 2 : 0; };

    function foe(g, e) {
        const p = g.p, f = FOES[e.k];
        if (e.k === 'drip') { // 從天花板一直滴
            e.tm += DT; if (!e.alive) { e.back -= DT; if (e.back <= 0) { e.alive = true; e.y = e.y0; e.vy = 0; e.tm = 0; } return; }
            if (e.tm > (e.gap || 1.1)) { e.vy = Math.min(560, e.vy + 1300 * DT); e.y += e.vy * DT; const ty = Math.floor((e.y + e.h) / T); if (e.y > H || solid(at(g, Math.floor((e.x + 13) / T), ty)) && e.vy > 60 && e.y > e.y0 + 20) { say(g, 'splash', { x: e.x + 13, y: ty * T }); e.y = e.y0; e.vy = 0; e.tm = 0; } }
            return;
        }
        if (!e.alive) return;
        if (!e.on) { if (e.x - p.x < 860 && p.x - e.x < 700) e.on = true; else return; }
        if (e.k === 'puff') { e.tm += DT; const big = (e.tm + (e.off || 0)) % 3 > 1.7, was = e.big; if (big !== !!was) { const cx = e.x0 + 18, s = big ? 58 : 36; e.big = big; e.w = s; e.h = big ? 54 : 34; e.x = cx - s / 2; } e.y = e.y0 + 17 - e.h / 2 + Math.sin(e.tm * 1.8) * (e.ry == null ? .35 : e.ry) * T; return; }
        if (e.k === 'fish') { e.tm += DT; const q = Math.cos(e.tm * 1.1); e.dir = q > 0 ? 1 : -1; e.x = e.x0 + Math.sin(e.tm * 1.1) * (e.rx == null ? 2 : e.rx) * T; e.y = e.y0 + Math.sin(e.tm * 2.4) * (e.ry == null ? .3 : e.ry) * T; return; }
        if (e.k === 'bub') { e.tm += DT; e.x = e.x0 + Math.sin(e.tm * 1.3) * (e.rx == null ? 0 : e.rx * T); e.y = e.y0 + Math.sin(e.tm * 2.1) * (e.ry == null ? 1 : e.ry) * T; return; }
        if (e.k === 'boss') return g.level.boss === 'bath' ? boss2(g, e) : boss(g, e);
        if (e.stun > 0) { e.stun -= DT; return; }
        e.vy = Math.min(900, e.vy + 2000 * DT);
        if (e.k === 'hop') { e.tm -= DT; if (e.floor) { e.vx = 0; if (e.tm <= 0) { e.tm = 1.25; e.dir = p.x < e.x ? -1 : 1; e.vy = -640; e.vx = e.dir * 130; say(g, 'hop', { x: e.x }); } } }
        else e.vx = e.dir * f.speed;
        const r = move(g, e, e.vx * DT, e.vy * DT, true); e.floor = r.floor; if (r.floor) e.vy = 0;
        if (r.wall) { e.dir = -e.dir; if (e.k === 'hop') e.vx = 0; }
        else if (f.turn && r.floor) { const nx = Math.floor((e.dir > 0 ? e.x + e.w + 2 : e.x - 2) / T), ny = Math.floor((e.y + e.h + 4) / T), k = at(g, nx, ny); if (!solid(k) && k !== K.PLANK) e.dir = -e.dir; }
        if (e.y > H + 80) e.alive = false;
    }

    // 魔王：走一下 → 三招輪流。血剩一半變快、多一招
    function boss(g, e) {
        const p = g.p, a = g.level.arena, half = e.hp <= 3, sp = half ? 1.3 : 1; if (e.inv > 0) e.inv -= DT;
        if (!g.bossOn) { if (p.x > a.x0 * T + 260) { g.bossOn = true; e.mode = 'walk'; e.tm = 1; e.n = 0; say(g, 'boss'); } else return; }
        e.tm -= DT; e.vy = Math.min(1100, e.vy + (e.mode === 'drop' ? 5000 : 1700) * DT);
        const L = a.x0 * T, R = a.x1 * T - e.w, dir = p.x + 15 < e.x + e.w / 2 ? -1 : 1, cx = e.x + e.w / 2;
        if (e.mode === 'walk') { e.dir = dir; e.vx = dir * 105 * sp; if (e.tm <= 0) { const s = half ? ['leap', 'throw', 'leap', 'call', 'rush'] : ['leap', 'throw', 'rush']; e.mode = s[e.n++ % s.length] + '0'; e.tm = .6 / sp; e.vx = 0; say(g, 'warn', { m: e.mode }); } }
        else if (e.mode === 'leap0') { if (e.tm <= 0) { e.mode = 'leap'; e.vy = -920; e.vx = Math.max(-420, Math.min(420, (p.x - e.x) / 1.0)); } }
        else if (e.mode === 'leap') { if (e.vy > 0) { e.mode = 'drop'; e.vx *= .3; } }
        else if (e.mode === 'throw0') { if (e.tm <= 0) { for (let i = 0; i < (half ? 4 : 3); i++) g.shots.push({ k: 'wcfall', x: Math.max(L + 10, Math.min(R, p.x + (i - 1) * 165 - 14)), y: -80 - i * 90, w: 50, h: 56, vx: 0, vy: 0, life: 6, wait: .5 + i * .28 }); e.mode = 'rest'; e.tm = 1.7 / sp; } }
        else if (e.mode === 'rush0') { if (e.tm <= 0) { e.mode = 'rush'; e.dir = dir; e.tm = 1.6; } }
        else if (e.mode === 'rush') { e.vx = e.dir * 400 * sp; if (e.tm <= 0) { e.mode = 'rest'; e.tm = 1.1; e.vx = 0; } }
        else if (e.mode === 'call0') { if (e.tm <= 0) { if (g.ents.filter(o => o.foe && o.alive && o.k !== 'boss').length < 3) for (const s of [2, a.x1 - a.x0 - 3]) { const o = add(g, { k: 'roll', x: a.x0 + s, y: 9 }); o.on = true; o.dir = s < 6 ? 1 : -1; o.temp = true; } e.mode = 'rest'; e.tm = 1.2; } }
        else if (e.mode === 'rest' || e.mode === 'dizzy') { e.vx = 0; if (e.tm <= 0) { e.mode = 'walk'; e.tm = 1.1 / sp; } }
        const hard = e.vy > 400, r = move(g, e, e.vx * DT, e.vy * DT, false); e.x = Math.max(L, Math.min(R, e.x));
        if (r.floor) { if (e.mode === 'drop' && hard) { e.mode = 'rest'; e.tm = 1.25 / sp; say(g, 'quake', { x: cx, y: e.y + e.h }); for (const s of [-1, 1]) g.shots.push({ k: 'wave', x: cx - 16 + s * 30, y: e.y + e.h - 34, w: 32, h: 34, vx: s * 330, vy: 0, life: 1.5 }); } e.vy = 0; }
        if ((r.wall || e.x <= L || e.x >= R) && e.mode === 'rush') { e.mode = 'dizzy'; e.tm = 1.5; e.vx = 0; say(g, 'quake', { x: cx, y: e.y + e.h }); }
    }

    // LV2 魔王：飛在上面，砸下來、叫水柱、放泡泡。落地休息時最好踩；血剩一半會連砸
    function boss2(g, e) {
        const p = g.p, a = g.level.arena, half = e.hp <= 3, sp = half ? 1.25 : 1, L = a.x0 * T, R = a.x1 * T - e.w, sky = (ROWS - 9.4) * T, floor = (ROWS - 2) * T - e.h, cx = e.x + e.w / 2; if (e.inv > 0) e.inv -= DT;
        if (!g.bossOn) { if (p.x > a.x0 * T + 260) { g.bossOn = true; e.mode = 'air'; e.tm = 1.4; e.n = 0; say(g, 'boss'); } else { e.y = sky; e.y0 = sky; return; } }
        e.tm -= DT; const to = Math.max(L, Math.min(R, p.x + 15 - e.w / 2)), seek = (v, y) => { e.vx += (Math.max(-v, Math.min(v, (to - e.x) * 2.2)) - e.vx) * .08; e.x += e.vx * DT; e.y += (y + Math.sin(g.time * 3) * 12 - e.y) * 2.6 * DT; e.dir = p.x + 15 < cx ? -1 : 1; };
        if (e.mode === 'air') { seek(250 * sp, sky); if (e.tm <= 0) { const s = half ? ['dive', 'rain', 'dive', 'bubs'] : ['dive', 'rain', 'dive', 'bubs']; e.mode = s[e.n++ % 4] + '0'; e.tm = (e.mode === 'dive0' ? .6 : .65) / sp; e.combo = half && e.mode === 'dive0' ? 1 : 0; e.vx = 0; say(g, 'warn', { m: e.mode }); } }
        else if (e.mode === 'dive0') { if (e.tm <= 0) { e.mode = 'dive'; e.vy = 200; } }
        else if (e.mode === 'dive') { e.vy = Math.min(1150, e.vy + 4600 * DT); e.y += e.vy * DT; if (e.y >= floor) { e.y = floor; e.vy = 0; e.mode = 'rest'; e.tm = e.combo ? .35 : 1.5 / sp; say(g, 'quake', { x: cx, y: e.y + e.h }); for (const s of [-1, 1]) g.shots.push({ k: 'wave', x: cx - 16 + s * 30, y: e.y + e.h - 34, w: 32, h: 34, vx: s * 320, vy: 0, life: 1.5 }); } }
        else if (e.mode === 'rain0') { seek(90, sky); if (e.tm <= 0) { const n = half ? 5 : 4, b0 = Math.max(L, Math.min(R - n * 150, p.x - n * 75 + (g.time * 60 % 60))); for (let i = 0; i < n; i++) g.shots.push({ k: 'col', x: b0 + i * 160 + 20, y: 0, w: 64, h: H, vx: 0, vy: 0, life: .65, wait: .75 + i * .16 }); e.mode = 'fall'; } }
        else if (e.mode === 'fall') { e.y = Math.min(floor, e.y + 300 * DT); if (e.y >= floor) { e.mode = 'rest'; e.tm = 2 / sp; } }
        else if (e.mode === 'bubs0') { seek(90, sky); if (e.tm <= 0) { if (!g.ents.some(o => o.k === 'bub' && o.alive)) for (const s of [-1, 1]) { const o = add(g, { k: 'bub', x: Math.max(a.x0 + 1, Math.min(a.x1 - 2, Math.round(p.x / T) + s * 5)), y: 6, rx: 1.4, ry: .8 }); o.on = true; o.temp = true; } e.mode = 'air'; e.tm = 1.7; } }
        else if (e.mode === 'rest') { if (e.tm <= 0) { if (e.combo) { e.combo = 0; e.mode = 'hop'; e.tm = .55; } else { e.mode = 'air'; e.tm = 1.5 / sp; } } }
        else if (e.mode === 'hop') { seek(520, sky + 60); e.y -= 420 * DT; if (e.tm <= 0) { e.mode = 'dive'; e.vy = 200; } }
        else if (e.mode === 'dizzy') { if (e.y < floor) e.y = Math.min(floor, e.y + 520 * DT); if (e.tm <= 0) { e.mode = 'air'; e.tm = 1.3 / sp; e.combo = 0; } }
        e.x = Math.max(L, Math.min(R, e.x)); e.floor = e.y >= floor - 1;
    }

    function touch(g, e, press) {
        const p = g.p; if (!e.alive || !hitBox(p, e)) return;
        if (e.foe) {
            if (p.hole > 0 && e.k !== 'boss' && e.k !== 'drip') { kill(g, e, 'eat'); return; }
            if (p.slam && e.k !== 'boss') { kill(g, e, 'stomp'); return; }
            if (p.star > 0 || p.dash > 0) { if (e.k !== 'boss' || p.dash > 0) kill(g, e, 'dash'); return; }
            const f = FOES[e.k], above = p.vy > 0 && p.y + p.h - e.y < 26 + p.vy * DT, top = e.big ? 'hurt' : f.top; // 河豚鼓起來不能踩
            if (above && top !== 'hurt') {
                if (p.slam && top === 'kill') { kill(g, e, 'stomp'); return; }
                p.y = e.y - p.h; p.cutOk = true; p.air = 1; p.hover = 1.2; p.slam = false;
                if (f.top === 'bounce') { p.vy = -960; p.cutOk = false; e.stun = .5; say(g, 'quack', { x: e.x + 20, y: e.y }); }
                else if (f.top === 'boss') { if (!(e.inv > 0)) kill(g, e, 'stomp'); p.vy = -620; p.cutOk = false; p.vx = (p.x < e.x ? -1 : 1) * 260; p.inv = Math.max(p.inv, .5); }
                else { kill(g, e, 'stomp'); p.vy = g.prev.jump ? -720 : -430; }
                return;
            }
            if (e.k === 'boss' && (e.inv > 0 || !g.bossOn)) return;
            if (!(e.stun > 0)) hurt(g, p.x < e.x ? -1 : 1);
            return;
        }
        if (e.k === 'm') { e.alive = false; muffin(g, 1, e.x + 15, e.y + 15); }
        else if (e.k === 'gp') { e.alive = false; g.got[e.i] = 1; g.papers++; say(g, 'paper', { x: e.x + 17, y: e.y + 17 }); }
        else if (e.k === 'item') {
            if (e.age < .35) return; e.alive = false; say(g, 'item', { it: e.it, x: e.x, y: e.y });
            if (e.it === 'heart') p.hp = Math.min(5, p.hp + 1); else if (e.it === 'bubble') p.shield = true; else if (e.it === 'soap') p.star = 7;
        } else if (e.k === 'sp') { if (p.vy >= 0 && p.y + p.h - e.y < 30) { p.vy = -(e.v || 1130); p.cutOk = false; p.ground = false; p.air = 1; p.hover = 1.2; p.slam = false; e.tm = .3; say(g, 'spring', { x: e.x }); } }
        else if (e.k === 'ck') { if (!e.tm) { e.tm = 1; g.cp = { x: e.x + 3, y: e.y + e.h - p.h }; p.hp = Math.max(p.hp, g.c.hearts); say(g, 'check', { x: e.x, y: e.y }); } }
        else if (e.k === 'wc') { if (e.to && p.ground && press.down && p.warp <= 0) { p.warp = .8; p.to = e.to; p.vx = 0; say(g, 'flush', { x: e.x + 24, y: e.y + 20 }); } }
        else if (e.k === 'goal') { g.state = 'clear'; g.clearAt = g.time; p.x = e.x + 15; p.y = e.y + e.h - p.h - 20; p.vx = p.vy = 0; p.inv = 0; p.ground = true; say(g, 'clear', { x: e.x + 30, y: e.y }); }
    }

    function shots(g) {
        const p = g.p;
        for (const s of g.shots) {
            s.life -= DT;
            if (s.wait > 0) { s.wait -= DT; continue; }
            if (s.k === 'sheep') {
                let t = null, d = 420; for (const e of g.ents) if (e.foe && e.alive && e.k !== 'drip') { const q = Math.hypot(e.x - s.x, e.y - s.y); if (q < d) { d = q; t = e; } }
                if (t) { const dx = t.x + t.w / 2 - s.x - 17, dy = t.y + t.h / 2 - s.y - 14, q = Math.hypot(dx, dy) || 1; s.vx += (dx / q * 430 - s.vx) * .12; s.vy += (dy / q * 430 - s.vy) * .12; s.x += s.vx * DT; s.y += s.vy * DT; }
                else { s.vy += 1500 * DT; const r = move(g, s, s.vx * DT, s.vy * DT, true); if (r.floor) s.vy = -330; if (r.wall) s.life = 0; }
                for (const e of g.ents) if (e.foe && e.alive && hitBox(s, e)) { kill(g, e, 'sheep'); s.life = 0; break; }
            } else if (s.k === 'wcfall') {
                s.vy = Math.min(760, s.vy + 1500 * DT); s.y += s.vy * DT; if (hitBox(s, p)) hurt(g, p.x < s.x ? -1 : 1);
                if (solid(at(g, Math.floor((s.x + 25) / T), Math.floor((s.y + s.h) / T)))) { s.life = 0; say(g, 'crash', { x: s.x + 25, y: s.y + s.h }); }
            } else if (s.k === 'col') { if (p.x + p.w > s.x + 8 && p.x < s.x + s.w - 8) hurt(g, p.x + 15 < s.x + 32 ? -1 : 1);
            } else if (s.k === 'wave') { s.x += s.vx * DT; if (solid(at(g, Math.floor((s.x + 16) / T), Math.floor((s.y + 10) / T)))) s.life = 0; if (hitBox(s, p)) hurt(g, Math.sign(s.vx)); }
        }
        g.shots = g.shots.filter(s => s.life > 0);
    }

    // 走一步（1/60 秒）。i＝{left,right,down,jump,skill}
    function step(g, i) {
        g.time += DT; if (g.state === 'dead') { if (g.time - g.deadAt > 1.1) respawn(g); g.prev = Object.assign({}, i); return; }
        if (g.state !== 'play') return;
        const q = g.prev, press = { jump: i.jump && !q.jump, skill: i.skill && !q.skill, down: i.down && !q.down }; g.prev = { jump: !!i.jump, skill: !!i.skill, down: !!i.down };
        const p = g.p;
        for (const e of g.ents) {
            if (e.k === 'mv') { e.tm += DT; const a = Math.sin(e.tm * Math.PI * 2 / (e.sec || 4)), nx = e.x0 + (e.dx || 0) * T * a, ny = e.y0 - (e.dy || 0) * T * a; e.my = ny - e.y; if (p.ride === e.id) { move(g, p, nx - e.x, 0, true); p.y += ny - e.y; } e.x = nx; e.y = ny; }
            else if (e.k === 'fl') { if (e.tm > 0) { e.tm -= DT; if (e.tm <= 0) { e.tm = -1; e.vy = 0; } } else if (e.tm < 0) { e.vy += 1300 * DT; e.y += e.vy * DT; if (e.y > H + 40) { e.alive = false; e.back = (e.back || 0) + DT; if (e.back > 2) { e.alive = true; e.back = 0; e.tm = 0; e.vy = 0; e.y = e.y0; } } } }
            else if (e.k === 'mf') { e.life -= DT; if (e.life <= 0) e.alive = false; }
            else if (e.k === 'item' && e.alive) { e.age = (e.age || 0) + DT; e.vy = Math.min(600, e.vy + 1200 * DT); if (e.age > .4) e.vx = e.it === 'soap' ? 110 : 70; const r = move(g, e, e.vx * (e.dir2 || 1) * DT, e.vy * DT, true); if (r.floor) e.vy = e.it === 'soap' ? -420 : 0; if (r.wall) e.dir2 = -(e.dir2 || 1); if (e.y > H) e.alive = false; }
            else if (e.k === 'sp' && e.tm > 0) e.tm -= DT;
        }
        player(g, i, press); if (g.state !== 'play') return;
        for (const e of g.ents) if (e.foe) foe(g, e);
        if (p.warp <= 0) for (const e of g.ents) { touch(g, e, press); if (g.state !== 'play') return; }
        shots(g);
        if (g.flood) { const f = g.flood; if (!f.on && p.x > g.level.flood.from * T) { f.on = true; f.x = Math.max(f.x, p.x - 700); say(g, 'flood'); } if (f.on && p.warp <= 0 && p.x < g.level.flood.to * T) { f.x = Math.max(f.x, p.x - 760) + g.level.flood.v * DT; if (p.x < f.x - 18) die(g, 'flood'); } }
        if (g.level.limit && p.x < 0) p.x = 0;
        g.ents = g.ents.filter(e => e.alive || e.k === 'drip' || e.k === 'fl');
    }
    // 複製一份局面（機器人試跑用）
    function clone(g) { const o = Object.assign({}, g); o.t = g.t.slice(); o.boxes = g.boxes; o.p = Object.assign({}, g.p); o.prev = Object.assign({}, g.prev); o.got = g.got.slice(); o.cp = Object.assign({}, g.cp); o.flood = g.flood && Object.assign({}, g.flood); o.ents = g.ents.map(e => Object.assign({}, e)); o.shots = g.shots.map(e => Object.assign({}, e)); o.ev = []; o.dirty = []; return o; }

    const api = { T, ROWS, H, DT, K, CHARS, FOES, solid, create, step, clone, at, curOn, shOn };
    root.StageCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
