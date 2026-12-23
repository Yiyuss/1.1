// 魔王（CHG-0370）。四隻：史萊姆王、巨眼（type 仍叫 boss，舊程式認得）、噬地蟲、獄炎魔王。
// - 每一隻都有 m.boss = true。清怪、地圖、存檔都看這個，不要再寫 type === 'boss'。
// - 玩家倒下魔王就離開，召喚道具退回來。以前可以死了再衝，魔王血不會補。
const BOSS = (function () {
    const DEF = {
        kingslime: { name: '史萊姆王', w: 92, h: 70, hp: 150, dmg: 3, color: '#5ab8f6', item: IDS.SLIME_CROWN, coins: 80, loot: [[IDS.GEL, 30, 50], [IDS.LIFE_CRYSTAL, 1, 1], [IDS.TROPHY_SLIME, 1, 1]], one: [IDS.ACC_SPRING, IDS.SLIME_SADDLE], cry: '史萊姆王 來了!' },
        boss: { name: '克蘇魯之眼', w: 60, h: 60, hp: 380, dmg: 4, color: '#d32f2f', item: IDS.EYE_SUMMON, coins: 150, loot: [[IDS.DIAMOND, 5, 7], [IDS.GOLD_BAR, 5, 10], [IDS.EYE_LENS, 1, 1], [IDS.LIFE_CRYSTAL, 1, 1], [IDS.TROPHY_EYE, 1, 1]], one: [IDS.ACC_RING], cry: '克蘇魯之眼 甦醒!' },
        worm: { name: '噬地蟲', w: 40, h: 40, hp: 1000, dmg: 7, color: '#7a5aa8', item: IDS.WORM_BAIT, coins: 300, loot: [[IDS.DARK_CORE, 1, 1], [IDS.DIAMOND, 6, 10], [IDS.LIFE_CRYSTAL, 1, 1], [IDS.TROPHY_WORM, 1, 1]], one: [IDS.ACC_GLOVE, IDS.ACC_SHIELD], cry: '地底傳來震動…噬地蟲 出現!' },
        lord: { name: '獄炎魔王', w: 88, h: 96, hp: 1250, dmg: 10, color: '#e8502a', item: IDS.FIRE_OFFERING, coins: 1000, loot: [[IDS.LORD_BLADE, 1, 1], [IDS.HELL_BAR, 10, 15], [IDS.DIAMOND, 10, 15], [IDS.TROPHY_LORD, 1, 1]], one: [], cry: '獄炎魔王 降臨!' }
    };
    const SEGS = 13, GAP = 27, now = () => mobs.find(m => m.boss && m.hp > 0);
    function spawn(kind, keep) {
        const d = DEF[kind]; if (!d) return null;
        const m = { type: kind, boss: true, name: d.name, w: d.w, h: d.h, vx: 0, vy: 0, hp: Math.round(d.hp * TIER().hp), maxHp: Math.round(d.hp * TIER().hp), dmg: d.dmg, color: d.color, phase: 1, t: 0, grounded: false, x: player.x - d.w / 2, y: player.y - 320 };
        if (kind === 'kingslime') { m.x = player.x + (player.facingRight ? 330 : -400); m.y = player.y - 260; } if (kind === 'worm') { m.y = player.y + 420; m.x = player.x - 300; } if (kind === 'lord') { m.x = player.x + (player.facingRight ? 300 : -380); m.y = player.y - 160; }
        if (keep) { m.hp = clampHp(keep.hp, m.maxHp); m.phase = keep.phase === 2 ? 2 : 1; if (Number.isFinite(keep.x) && Number.isFinite(keep.y)) { m.x = keep.x; m.y = keep.y; } }
        if (kind === 'worm') { m.path = []; m.parts = []; for (let i = 0; i < SEGS; i++) { const s = { type: 'wormseg', boss: true, part: i + 1, x: m.x, y: m.y, w: 32, h: 32, vx: 0, vy: 0, hp: 1e6, maxHp: 1e6, dmg: 4, color: d.color, grounded: false }; m.parts.push(s); mobs.push(s); } }
        mobs.push(m); if (!keep) { toast(d.cry, '倒下的話牠會離開，召喚道具會還你'); playSound('explode'); } return m;
    }
    const clampHp = (v, max) => typeof v === 'number' && v > 0 ? Math.min(v, max) : max;
    function use(item) { // 左鍵用召喚道具
        const kind = item.id === IDS.EYE_SUMMON ? 'boss' : BLOCKS[item.id].summon; if (now()) { spawnFloatText(player.x, player.y - 20, 'BOSS 已存在!', '#fff'); return; }
        const no = DEF[kind].can && DEF[kind].can(); if (no) { spawnFloatText(player.x, player.y - 20, no, '#ff9a5a'); return; }
        if (kind === 'lord' && player.y < (WG.HELL + 2) * TILE_SIZE) { spawnFloatText(player.x, player.y - 20, '要在最底層的地獄使用!', '#ff9a5a'); return; } spawn(kind); takeOne(item);
    }
    let going = false;
    // 清怪物一律等這一步走完再做。打怪和飛行物的迴圈正拿著編號在跑，中途刪別的會刪錯隻
    function leave() { going = true; } // 玩家倒下
    function endStep() {
        if (going) goAway(); going = false; if (mobs.some(m => m.type === 'wormseg') && !mobs.some(m => m.type === 'worm')) for (let i = mobs.length - 1; i >= 0; i--) if (mobs[i].type === 'wormseg') mobs.splice(i, 1); bar();
    }
    function goAway() {
        for (const m of mobs.filter(q => q.boss && DEF[q.type])) { const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); const id = DEF[m.type].item; setTimeout(() => toast(m.name + ' 離開了', '召喚道具還給你，準備好再來'), 1200); if (!addToInventory(id, 1)) dropN(spawnPoint.x, spawnPoint.y, id, 1); }
        for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].hostile) projectiles.splice(i, 1);
    }
    function defeated(m) {
        const d = DEF[m.type]; if (!d) return; const cx = m.x + m.w / 2, cy = m.y + m.h / 2; dropN(cx, cy, IDS.COIN, d.coins); d.loot.forEach(l => dropN(cx + rnd(-30, 30), cy, l[0], rnd(l[1], l[2]))); if (d.one.length && (!PROG.boss[m.type] || Math.random() < 0.4)) dropN(cx, cy, oneOf(d.one), 1);
        for (let k = 0; k < 40; k++) createParticle(cx + rnd(-30, 30), cy + rnd(-30, 30), d.color, 1.6); playSound('explode'); const lv = PROG.tier || 0, first = bossBeaten(m.type) < lv; PROG.bossTier[m.type] = Math.max(bossBeaten(m.type), lv); progress('boss', m.type); if (lv) { dropN(cx, cy, IDS.SOUL, rnd(3, 5) * lv); if (Math.random() < 0.6) dropN(cx, cy, IDS.LIFE_FRUIT, 1); }
        const next = { kingslime: '巫師現在願意搬進你的房子。下一個：巨眼', boss: '拿到巨眼水晶體。下一個：噬地蟲', worm: '拿到腐化核心。鑽石鎬可以挖地獄的獄石', lord: lv === 0 ? '困難世界解鎖了！按 J 看「世界」頁' : lv === 1 ? '惡夢世界解鎖了！按 J 看「世界」頁' : '你連惡夢都打贏了', void: '真正的結局。你是這個世界的傳說！' }[m.type]; toast('擊敗 ' + (lv ? TIER().name + ' ' : '') + d.name + '!', first ? next : '又贏了一次');
    }
    const shot = (x, y, a, v, dmg, ghost) => projectiles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, damage: dmg, type: 'fireball', hostile: true, ghost: ghost, life: 170, angle: a });
    const minion = (type, x, y, n) => { if (mobs.filter(q => q.minion).length >= n) return; spawnMob(x, y, type); mobs[mobs.length - 1].minion = true; };
    const near = (a, b, t) => a + (b - a) * t;
    const AI = {
        kingslime(m) {
            if (m.slam) { m.vy = Math.min(13, m.vy + 0.8); m.y += m.vy; const foot = player.y + player.h; if (m.y + m.h >= foot) { m.y = foot - m.h - 1; m.vy = 0; m.slam = false; m.wait = 0; playSound('explode'); for (let k = 0; k < 14; k++) createParticle(m.x + rnd(0, 92), foot, m.color, 1); } return; } // 從上面穿過岩石砸到玩家旁邊
            m.vy += GRAVITY; if (m.vy > MAX_FALL) m.vy = MAX_FALL; if (m.grounded) { m.vx *= 0.8; m.wait = (m.wait || 0) + 1; if (m.wait > (m.phase === 2 ? 38 : 62)) { m.wait = 0; m.hops = (m.hops || 0) + 1; const big = m.hops % 3 === 0; m.vy = big ? -11 : -7.5; m.vx = (player.x > m.x + m.w / 2 ? 1 : -1) * (m.phase === 2 ? 5 : 3.8); } }
            m.x += m.vx; const bx = m.vx; handleCollisions(m, true); if (bx && !m.vx && !m.grounded) m.vx = bx * 0.9; m.y += m.vy; const was = m.grounded; m.grounded = false; handleCollisions(m, false); if (m.grounded && !was) playSound('slime');
            const q = Math.floor(m.hp / m.maxHp * 5); if (m.q !== undefined && q < m.q) for (let k = 0; k < 2; k++) minion('slime', m.x + rnd(0, m.w), m.y, 6); m.q = q;
            const far = Math.hypot(player.x - m.x, player.y - m.y); m.lost = far > 700 ? (m.lost || 0) + 3 : distToRect(player.x + 10, player.y + 19, m) > 80 ? (m.lost || 0) + 1 : 0; if (m.lost > 260) { m.lost = 0; m.x = player.x + (Math.random() < 0.5 ? -112 : 40); m.y = player.y - 320; m.vy = 0; m.slam = true; // 被樹、坑、岩石擋住就直接砸過來
            for (let k = 0; k < 15; k++) createParticle(m.x + rnd(0, 90), m.y + rnd(0, 70), m.color, 1); }
        },
        boss(m) { // 先在頭上繞，再連續衝刺三次
            const cx = m.x + 30, cy = m.y + 30, two = m.phase === 2, hover = two ? 110 : 170, cyc = hover + (two ? 150 : 165), t = m.t % cyc;
            if (t < hover) { const gx = player.x + Math.sin(m.t * 0.02) * 190, gy = player.y - 190; m.vx = near(m.vx, Math.max(-6, Math.min(6, (gx - cx) * 0.05)), 0.08); m.vy = near(m.vy, Math.max(-6, Math.min(6, (gy - cy) * 0.05)), 0.08); if (two && t % 55 === 30) minion('demon_eye', cx, cy, 4); }
            else { const k = (t - hover) % (two ? 50 : 55); if (k === 0) { const a = Math.atan2(player.y + 19 - cy, player.x + 10 - cx), v = two ? 10.5 : 8; m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; playSound('shoot'); } else if (k > 30) { m.vx *= 0.93; m.vy *= 0.93; } }
            m.x += m.vx; m.y += m.vy; m.dmg = two ? 6 : 4;
        },
        worm(m) { // 在土裡加速咬人，衝出地面後受重力掉回去
            const cx = m.x + 20, cy = m.y + 20, tx = Math.floor(cx / TILE_SIZE), ty = Math.floor(cy / TILE_SIZE), d = BLOCKS[getTile(tx, ty)], under = !!(d && d.solid), dist = Math.hypot(player.x - cx, player.y - cy), top = m.phase === 2 ? 8 : 6.4;
            if (under || dist > 520) { const a = Math.atan2(player.y + 19 - cy, player.x + 10 - cx), f = m.phase === 2 ? 0.3 : 0.23; m.vx += Math.cos(a) * f; m.vy += Math.sin(a) * f; } else { m.vy += 0.16; m.vx += (player.x > cx ? 1 : -1) * 0.04; }
            const v = Math.hypot(m.vx, m.vy) || 1; if (v > top) { m.vx *= top / v; m.vy *= top / v; } m.x += m.vx; m.y += m.vy; m.y = Math.min(m.y, (CHUNK_H - 4) * TILE_SIZE); if (under && m.t % 14 === 0) createParticle(cx, cy, '#7a5a4a', 0.8);
            if (m.phase === 2 && m.t % 100 === 0 && dist < 600) for (let k = -1; k <= 1; k++) shot(cx, cy, Math.atan2(player.y + 19 - cy, player.x + 10 - cx) + k * 0.3, 6, 5, true);
            let px = m.x + 20, py = m.y + 20; for (const s of m.parts) { let sx = s.x + 16, sy = s.y + 16; const a = Math.atan2(sy - py, sx - px), q = Math.hypot(sx - px, sy - py); if (q > GAP) { sx = px + Math.cos(a) * GAP; sy = py + Math.sin(a) * GAP; } s.x = sx - 16; s.y = sy - 16; s.ang = a; px = sx; py = sy; if (s.hp < s.maxHp) { m.hp -= s.maxHp - s.hp; s.hp = s.maxHp; s.hit = 6; } }
        },
        lord(m) {
            const cx = m.x + 44, cy = m.y + 48, two = m.phase === 2, cyc = two ? 420 : 480, t = m.t % cyc, aim = Math.atan2(player.y + 19 - cy, player.x + 10 - cx);
            if (t < cyc - 130) { const side = Math.floor(m.t / cyc) % 2 ? 1 : -1, gx = player.x + side * 260, gy = player.y - 120 + Math.sin(m.t * 0.035) * 70; m.vx = near(m.vx, Math.max(-6, Math.min(6, (gx - cx) * 0.04)), 0.07); m.vy = near(m.vy, Math.max(-5, Math.min(5, (gy - cy) * 0.05)), 0.07); if (t % (two ? 62 : 84) === 40) { const n = two ? 2 : 1; for (let k = -n; k <= n; k++) shot(cx, cy, aim + k * 0.22, two ? 7 : 6, 7, true); playSound('shoot'); } }
            else { const k = (t - (cyc - 130)) % 65; if (k === 0) { m.vx = Math.cos(aim) * (two ? 11.5 : 9.5); m.vy = Math.sin(aim) * (two ? 11.5 : 9.5); playSound('explode'); } else if (k > 38) { m.vx *= 0.92; m.vy *= 0.92; } }
            if (two && m.t % 36 === 0) shot(player.x + rnd(-420, 420), player.y - 420, Math.PI / 2 + (Math.random() - 0.5) * 0.4, 5.5, 7, true); if (two && m.t % 300 === 150) minion('imp', cx, cy, 3);
            m.x += m.vx; m.y += m.vy; if (m.t % 4 === 0) createParticle(cx + rnd(-30, 30), m.y + 90, '#ff8a2a', 0.7);
        }
    };
    function update(m, i) {
        if (m.type === 'wormseg') { touch(m); return; }
        m.t = (m.t || 0) + 1; if (m.hp > m.maxHp) m.hp = m.maxHp;
        if (m.hp < m.maxHp / 2 && m.phase === 1) { m.phase = 2; m.t = 0; spawnFloatText(m.x + m.w / 2, m.y, '吼喔喔喔!', '#ff0000'); for (let k = 0; k < 14; k++) createParticle(m.x + m.w / 2, m.y + m.h / 2, m.color, 2); playSound('explode'); }
        AI[m.type](m); touch(m); if (m.hp <= 0) { defeatMob(m); const at = mobs.indexOf(m); if (at >= 0) mobs.splice(at, 1); }
    }
    function touch(m) { if (player.invincibleTimer > 0 || !rectIntersect(player, m)) return; const x = m.x + m.w / 2; if (!takeDamage(tierDmg(m.dmg))) { player.vx = player.x + 10 < x ? -7 : 7; player.vy = -4.5; } }
    // 魔王被打一下後 10 步內不再吃近戰，連點程式不會瞬間打死
    const swingOk = (m) => { if (!m.boss) return true; const h = m.type === 'wormseg' ? now() || m : m; if (h.lock && frameCount < h.lock && h.lock - frameCount < 60) return false; h.lock = frameCount + 10; return true; };
    let shown = null;
    function bar() { const m = mobs.find(q => q.boss && DEF[q.type]), el = document.getElementById('boss-bar'); if (!el) return; const key = m ? m.type + Math.ceil(m.hp) + m.phase : ''; if (key === shown) return; shown = key; el.style.display = m ? 'block' : 'none'; if (m) { el.firstElementChild.textContent = (PROG.tier ? '【' + TIER().name + '】' : '') + DEF[m.type].name + (m.phase === 2 ? '（狂暴）' : '') + '　' + Math.max(0, Math.ceil(m.hp)) + '/' + m.maxHp; el.lastElementChild.firstElementChild.style.width = Math.max(0, m.hp / m.maxHp * 100) + '%'; } }
    function save() { const m = now(); if (!m || m.type === 'wormseg') { const w = mobs.find(q => q.boss && DEF[q.type] && q.hp > 0); return w ? pack(w) : null; } return pack(m); }
    const pack = (m) => ({ kind: m.type, x: m.x, y: m.y, hp: m.hp, phase: m.phase });
    function restore(d) { if (d && DEF[d.kind] && !now()) spawn(d.kind, d); }
    return { DEF, AI, shot, minion, spawn, use, update, leave, defeated, swingOk, endStep, save, restore, now };
})();
