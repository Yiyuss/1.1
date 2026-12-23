// 世界會發生的事（CHG-0370）：新怪物、生怪、掉落、下雨、血月、墜落之星、會搬進房子的村民。

// ---- 新怪物 ----
const NEW_MOBS = {
    bat: { w: 24, h: 18, hp: 5, dmg: 2, color: '#6a5a8a', fly: true }, hellbat: { w: 24, h: 18, hp: 14, dmg: 7, color: '#e0502a', fly: true },
    spider: { w: 34, h: 20, hp: 14, dmg: 3, color: '#4a4058' }, mummy: { w: 22, h: 38, hp: 12, dmg: 3, color: '#d8c490' },
    imp: { w: 22, h: 34, hp: 22, dmg: 7, color: '#d8402a', fly: true }, lavaslime: { w: 28, h: 22, hp: 26, dmg: 7, color: '#ff7a2a' }, guard: { w: 22, h: 40, hp: 34, dmg: 6, color: '#5a86c0' }, iceslime: { w: 24, h: 18, hp: 7, dmg: 2, color: '#a8e4ff' }
};
const ADV_AI = {
    bat(m) { const a = Math.atan2(player.y + 10 - m.y, player.x - m.x) + Math.sin(frameCount * 0.09 + m.maxHp) * 0.9; m.vx += Math.cos(a) * 0.2; m.vy += Math.sin(a) * 0.2; m.vx = Math.max(-3.6, Math.min(3.6, m.vx)); m.vy = Math.max(-3, Math.min(3, m.vy)); },
    spider(m) { m.vx += (player.x > m.x ? 1 : -1) * 0.32; if (m.grounded && (Math.abs(player.x - m.x) < 130 && Math.random() < 0.05 || wallAhead(m))) m.vy = -7.5; },
    imp(m, dist) { const a = Math.atan2(player.y - 40 - m.y, player.x - m.x), s = dist > 260 ? 0.16 : dist < 170 ? -0.16 : 0; m.vx += Math.cos(a) * s; m.vy += Math.sin(a) * s + Math.sin(frameCount * 0.05) * 0.04; m.vx = Math.max(-2.6, Math.min(2.6, m.vx)); m.vy = Math.max(-2.2, Math.min(2.2, m.vy)); m.shootTimer = (m.shootTimer || 0) + 1; if (m.shootTimer > 130 && dist < 380) { m.shootTimer = 0; const q = Math.atan2(player.y + 19 - m.y - 10, player.x - m.x); projectiles.push({ x: m.x + 11, y: m.y + 12, vx: Math.cos(q) * 5.5, vy: Math.sin(q) * 5.5, damage: 6, type: 'fireball', hostile: true, life: 200, angle: q }); playSound('shoot'); } }
};
ADV_AI.hellbat = ADV_AI.bat;
function wallAhead(m) { const x = Math.floor((m.x + (m.vx > 0 ? m.w + 5 : -5)) / TILE_SIZE); for (let y = Math.floor(m.y / TILE_SIZE); y <= Math.floor((m.y + m.h - 1) / TILE_SIZE); y++) { const d = BLOCKS[getTile(x, y)]; if (d && d.solid && !d.platform) return true; } return false; }

function mobLoot(m) {
    const at = (id, n) => dropN(m.x, m.y, id, n), T = m.type; progress('kill', T);
    if (T === 'slime' || T === 'iceslime') at(IDS.GEL, rnd(1, 3)); if (T === 'lavaslime') at(IDS.GEL, rnd(2, 4)); if (T === 'spider') { at(IDS.COBWEB, rnd(2, 5)); if (Math.random() < 0.55) at(IDS.SPIDER_FANG, 1); }
    if (T === 'mummy' && Math.random() < 0.3) at(IDS.GOLD_ORE, rnd(1, 3)); if (T === 'imp' && Math.random() < 0.35) at(IDS.HELLSTONE, rnd(1, 3)); if ((T === 'bat' || T === 'hellbat') && Math.random() < 0.05) at(IDS.HEALTH_POTION, 1);
    if (T === 'demon_eye' && Math.random() < 0.15) at(IDS.FALLEN_STAR, 1);
    let c = rnd(1, 5) + (m.dmg > 5 ? rnd(4, 10) : 0); if (T === 'guard') { if (Math.random() < 0.3 || !tally('key')) { at(IDS.DUNGEON_KEY, 1); progress('key'); } c += 10; } if (hasAcc(IDS.ACC_CLOVER)) c = Math.ceil(c * 1.5); if (PROG.blood) c *= 2; at(IDS.COIN, Math.ceil(c * TIER().coin)); tierLoot(m);
}

// ---- 生怪：只在玩家同一層附近。以前整條直排隨便抽一層，五隻有四隻生在看不到的地方 ----
function pickHostile(x, y, groundId, isNight, hostiles) {
    const cap = (PROG.blood ? 12 : 8) + TIER().cap, R = Math.random; if (hostiles >= cap || (PROG.quest === 0 && frameCount < 3600)) return null; // 新世界第一分鐘先讓人看看環境
    const open = walls[y * CHUNK_W + x] === IDS.AIR && y < 150, calm = NPC.nearTown(x) ? 0.4 : 1; if (walls[y * CHUNK_W + x] === IDS.DUNGEON_WALL) return hostiles < 6 && R() < 0.02 ? (R() < 0.65 ? 'guard' : 'skeleton') : null;
    if (y > WG.HELL) return R() < 0.016 ? (R() < 0.4 ? 'imp' : R() < 0.65 ? 'lavaslime' : 'hellbat') : null;
    if (!open) {
        if (R() > 0.015) return null; if (groundId === IDS.EBONSTONE) return 'eater'; if (groundId === IDS.MUD && WG.biomeAt(x) === 'jungle') return 'hornet';
        let web = 0; for (let b = -5; b <= 3; b++) for (let a = -6; a <= 6; a++) if (getTile(x + a, y + b) === IDS.COBWEB) web++; if (web > 9 || R() < 0.08) return 'spider'; return R() < 0.38 ? 'bat' : R() < 0.55 ? 'skeleton' : 'slime';
    }
    if (groundId === IDS.EBONSTONE && R() < 0.012 * calm) return 'eater'; if ((groundId === IDS.JUNGLE_GRASS || groundId === IDS.MUD) && R() < 0.007 * calm) return 'hornet';
    if (!isNight) return R() < 0.0045 * calm ? (groundId === IDS.SNOW ? 'iceslime' : 'slime') : null;
    if (R() > (PROG.blood ? 0.045 : 0.014) * calm) return null; return R() < 0.45 ? 'demon_eye' : groundId === IDS.SAND ? 'mummy' : groundId === IDS.SNOW && R() < 0.5 ? 'iceslime' : 'zombie';
}

// ---- 天氣、血月、墜落之星 ----
const EVT = {
    tick() {
        if (gameTime === 0) PROG.day++;
        if (gameTime === DAY_LEN * 0.75) { if (PROG.day >= 2 && player.maxHp >= 6 && Math.random() < 0.14) { PROG.blood = true; toast('血月升起了…', '怪物變多，掉的錢也變兩倍。撐到早上六點'); playSound('explode'); } }
        const night = gameTime < DAY_LEN * 0.25 || gameTime >= DAY_LEN * 0.75;
        if (!night && PROG.blood) { PROG.blood = false; PROG.bloodWon++; toast('天亮了', '你撐過了血月'); }
        if (PROG.rain > 0) { PROG.rain--; if (player.fishing.active && player.fishing.biteTimer > 1) player.fishing.biteTimer--; if (PROG.rain === 0) toast('雨停了', ''); }
        else if (frameCount % 3600 === 1800 && Math.random() < 0.1) { PROG.rain = rnd(4200, 9000); toast('下雨了', '魚比較快上鉤，作物長得快'); }
        if (night && !PROG.blood && Math.random() < 1 / 2600) { const x = Math.max(2, Math.min(CHUNK_W - 3, playerCenterTx() + rnd(-28, 28))); spawnDrop(x * TILE_SIZE, Math.max(8, camera.y - 60), IDS.FALLEN_STAR); }
        if (!night && frameCount % 60 === 0) for (let i = drops.length - 1; i >= 0; i--) if (drops[i].id === IDS.FALLEN_STAR && !drops[i].kept) drops.splice(i, 1);
        NPC.tick(night);
    },
    canSleep() { if (!PROG.blood) return true; spawnFloatText(player.x, player.y, '血月的晚上睡不著!', '#ff5252'); return false; }
};

// ---- 村民 ----
const NPC = (function () {
    const WHO = {
        nurse: { name: '護士', color: '#ff9ab0', need: '血量上限到 6', ok: () => player.maxHp >= 6, hi: '受傷了嗎？' },
        smith: { name: '鐵匠', color: '#c08a4a', need: '做過鐵砧', ok: () => tally('craft:' + IDS.ANVIL) > 0, hi: '工具快壞了就拿來。' },
        wizard: { name: '巫師', color: '#7a5ae0', need: '打倒史萊姆王', ok: () => (PROG.boss.kingslime || 0) > 0, hi: '晚上記得抬頭看星星。' },
        farmer: { name: '農夫', color: '#e8c060', need: '收成過一次作物或小麥', ok: () => tally('harvest') + tally('mine:' + IDS.WHEAT_RIPE) > 0, hi: '今天的土很鬆。' },
        carpenter: { name: '木匠', color: '#c86a3a', need: '放過 150 個方塊', ok: () => tally('place') >= 150, hi: '房子要住得舒服。' }
    };
    const passable = (x, y) => { const id = getTile(x, y), d = BLOCKS[id]; return !(d && (d.solid || d.platform && id !== IDS.WORKBENCH)) && id !== IDS.DOOR_OPEN && id !== IDS.DOOR_CLOSED || id === IDS.TABLE || id === IDS.BOOKSHELF; };
    // 從一點往外灌，看是不是一間像樣的房子
    function house(sx, sy) {
        const seen = new Set(), q = [[sx, sy]], miss = []; let light = false, table = false, chair = false, door = false, bare = 0, x0 = sx, x1 = sx; if (!passable(sx, sy)) return { ok: false, miss: ['請站在房間裡面'] };
        seen.add(sy * CHUNK_W + sx);
        while (q.length) {
            const [x, y] = q.pop(), id = getTile(x, y); if (seen.size > 260) return { ok: false, miss: ['房間沒有封閉，或是太大（要有牆、天花板、地板和門）'] }; if (BLOCKS[id].light >= 10) light = true; if (id === IDS.TABLE || id === IDS.WORKBENCH) table = true; if (id === IDS.CHAIR) chair = true; const w = walls[y * CHUNK_W + x]; if (!BLOCKS[w] || !BLOCKS[w].isWall) bare++; x0 = Math.min(x0, x); x1 = Math.max(x1, x);
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, i = Y * CHUNK_W + X, t = getTile(X, Y); if (t === IDS.DOOR_CLOSED || t === IDS.DOOR_OPEN) door = true; if (X < 0 || Y < 0 || X >= CHUNK_W || Y >= CHUNK_H || seen.has(i) || !passable(X, Y)) continue; seen.add(i); q.push([X, Y]); }
        }
        if (seen.size < 15) miss.push('房間太小（裡面至少 15 格）'); if (bare > 0) miss.push('還有 ' + bare + ' 格沒有背景牆'); if (!light) miss.push('缺燈（火把、吊燈）'); if (!table) miss.push('缺桌子或工作台'); if (!chair) miss.push('缺椅子'); if (!door) miss.push('缺門');
        return { ok: !miss.length, miss: miss, cells: seen, x0: x0, x1: x1 };
    }
    function homeless() { return Object.keys(WHO).filter(k => !PROG.npcs.some(n => n.type === k) && WHO[k].ok()); }
    function put(n) { const m = { type: n.type, npc: true, friendly: true, name: WHO[n.type].name, x: n.x * TILE_SIZE + 6, y: n.y * TILE_SIZE - 6, w: 20, h: 38, vx: 0, vy: 0, hp: 50, maxHp: 50, dmg: 0, color: WHO[n.type].color, grounded: false, home: n }; mobs.push(m); return m; }
    function tick(night) {
        if (frameCount % 120 === 0) for (const n of PROG.npcs) if (Math.abs(n.x - playerCenterTx()) < 120 && !mobs.some(m => m.npc && m.type === n.type)) put(n);
        if (night || frameCount % 600 !== 300) return; const px = playerCenterTx(), py = playerCenterTy();
        for (let i = PROG.npcs.length - 1; i >= 0; i--) { const n = PROG.npcs[i]; if (Math.abs(n.x - px) < 60 && Math.abs(n.y - py) < 45 && !house(n.x, n.y).ok) { PROG.npcs.splice(i, 1); const k = mobs.findIndex(m => m.npc && m.type === n.type); if (k >= 0) mobs.splice(k, 1); toast(WHO[n.type].name + '搬走了', '房子壞了。修好以後會再回來'); } }
        const wait = homeless(); if (!wait.length) return;
        for (let y = Math.max(1, py - 30); y < Math.min(CHUNK_H - 1, py + 30); y++) for (let x = Math.max(1, px - 50); x < Math.min(CHUNK_W - 1, px + 50); x++) { if (tiles[y * CHUNK_W + x] !== IDS.CHAIR) continue; const h = house(x, y); if (!h.ok || PROG.npcs.some(n => h.cells.has(n.y * CHUNK_W + n.x))) continue; const n = { type: wait[0], x: x, y: y }; PROG.npcs.push(n); put(n); progress('npc', n.type); toast(WHO[n.type].name + ' 搬進來了!', '右鍵跟他說話'); playSound('magic'); return; }
    }
    function walk(m) { const hx = m.home.x * TILE_SIZE + 6; if (frameCount % 90 === (m.maxHp + m.home.x) % 90) m.go = Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? -1 : 1; if (m.x < hx - 90) m.go = 1; if (m.x > hx + 90) m.go = -1; m.vx = isShopOpenWith(m.type) ? 0 : (m.go || 0) * 0.7; m.vy += GRAVITY; if (m.vy > MAX_FALL) m.vy = MAX_FALL; m.x += m.vx; handleCollisions(m, true); m.y += m.vy; m.grounded = false; handleCollisions(m, false); if (Math.abs(m.y - m.home.y * TILE_SIZE) > 400) { m.x = hx; m.y = m.home.y * TILE_SIZE - 6; m.vy = 0; } }
    const isShopOpenWith = (t) => isMerchantOpen && shopOwner === t;

    // ---- 每個人賣什麼。service 是不給東西、直接做事 ----
    const healCost = () => (player.maxHp - player.hp) * 8, hand = () => player.inventory[player.hotbarSlot], worn = (it) => { const d = it && BLOCKS[it.id]; return d && d.durability && it.durability < d.durability ? 1 - it.durability / d.durability : 0; }, price = (it) => Math.max(5, Math.ceil(worn(it) * (BLOCKS[it.id].damage || 3) * 14));
    const goods = (a) => ({ id: IDS[a[0]], name: BLOCKS[IDS[a[0]]].name + (a[1] > 1 ? ' ×' + a[1] : ''), desc: BLOCKS[IDS[a[0]]].desc || '', count: a[1], price: a[2] });
    const SHOP = {
        merchant: () => [{ id: IDS.COIN, name: '賣出手上這疊', desc: () => { const it = hand(), v = it && it.count > 0 && BLOCKS[it.id].sell; return v ? BLOCKS[it.id].name + ' ×' + it.count + '，可以賣 ' + v * it.count + ' 銅幣' : '把寶石、錠、魚、凝膠拿在手上再來'; }, price: 0, can: () => !!(hand() && hand().count > 0 && BLOCKS[hand().id].sell), service() { const it = hand(), v = BLOCKS[it.id].sell * it.count; player.coins = (player.coins || 0) + v; it.id = IDS.AIR; it.count = 0; it.durability = undefined; spawnFloatText(player.x, player.y, '+' + v + ' 銅幣', '#ffd700'); progress('sell', undefined, v); } }].concat(MERCHANT_ITEMS),
        nurse: () => [{ id: IDS.LIFE_CRYSTAL, name: '治療', desc: () => player.hp < player.maxHp ? '補滿血，現在要 ' + healCost() + ' 銅幣' : '你很健康', get price() { return healCost(); }, can: () => player.hp < player.maxHp, service() { player.hp = player.maxHp; updateHealthUI(); spawnFloatText(player.x, player.y, '補滿了!', '#4caf50'); } }, { id: IDS.BIG_POTION, name: '大治療藥水', desc: '補 6 點血', price: 220 }, { id: IDS.ACC_RING, name: '生命戒指', desc: '回血快一倍', price: 3500 }],
        smith: () => [{ id: IDS.ANVIL, name: '修理手上的工具', desc: () => worn(hand()) ? BLOCKS[hand().id].name + '，修到全新要 ' + price(hand()) + ' 銅幣' : '手上的東西不用修', get price() { return worn(hand()) ? price(hand()) : 0; }, can: () => worn(hand()) > 0, service() { hand().durability = BLOCKS[hand().id].durability; spawnFloatText(player.x, player.y, '修好了!', '#7ed6ff'); } }, { id: IDS.IRON_BAR, name: '鐵錠 ×5', desc: '現成的材料', price: 150, count: 5 }, { id: IDS.GOLD_BAR, name: '金錠 ×3', desc: '現成的材料', price: 180, count: 3 }, { id: IDS.ACC_SHIELD, name: '守護盾', desc: '防禦 +4', price: 4500 }],
        wizard: () => [{ id: IDS.MANA_POTION, name: '魔力藥水 ×2', desc: '回復 60 魔力', price: 90, count: 2 }, { id: IDS.FALLEN_STAR, name: '墜落之星', desc: '5 顆做一個魔力水晶', price: 120 }, { id: IDS.POTION_SHINE, name: '光芒藥水', desc: '一分鐘自己會發光', price: 90 }, { id: IDS.SLIME_CROWN, name: '史萊姆王冠', desc: '召喚史萊姆王', price: 350 }].concat(PROG.boss.boss ? [{ id: IDS.EYE_SUMMON, name: '怪異眼球', desc: '召喚巨眼', price: 500 }] : []),
        farmer: () => [['SEED_PUMPKIN', 3, 40], ['SEED_BERRY', 3, 40], ['SEED_TOMATO', 3, 40], ['SEEDS', 5, 20], ['WHEAT', 5, 50], ['BUCKET', 1, 120], ['PIE', 1, 90], ['CAKE', 1, 130]].map(goods),
        carpenter: () => [['MARBLE_BRICK', 25, 80], ['ROOF_RED', 25, 80], ['ROOF_BLUE', 25, 80], ['W_WINDOW', 10, 50], ['W_PINK', 25, 60], ['STREET_LAMP', 1, 90], ['PIANO', 1, 400], ['CHANDELIER', 1, 350], ['TRAMPOLINE', 1, 200], ['PAINT_HILL', 1, 150]].map(goods)
    };
    function page(body, el) {
        const r = el('div', 'bk-row now'); r.append(el('b', '', '怎麼讓村民搬進來'), el('span', '', '蓋一間封閉的房間：地板、天花板、兩邊的牆、一扇門，整面都鋪背景牆，裡面放燈、桌子、椅子。白天等一下就會有人來，一間住一個。')); const b = el('button', '', '檢查我站的這間'); const out = el('i', '', ''); b.onclick = () => { const h = house(playerCenterTx(), playerCenterTy()); out.textContent = h.ok ? '這間可以住人！' : h.miss.join('、'); }; r.append(b, out); body.appendChild(r);
        for (const k in WHO) { const n = PROG.npcs.some(q => q.type === k), c = el('div', 'bk-row' + (n ? ' done' : '')); c.append(el('b', '', (n ? '✔ ' : '　') + WHO[k].name), el('span', '', n ? '已經住下來了' : (WHO[k].ok() ? '條件到了，就差一間房子' : '條件：' + WHO[k].need))); body.appendChild(c); }
    }
    const nearTown = (x) => PROG.npcs.some(n => Math.abs(n.x - x) < 45);
    return { tick, walk, page, house, nearTown, WHO, items: (t) => (SHOP[t] || SHOP.merchant)(), title: (t) => WHO[t] ? WHO[t].name + '：「' + WHO[t].hi + '」' : '商人商店', points: () => PROG.npcs.map(n => ({ x: n.x + 0.5, y: n.y, c: WHO[n.type].color, n: WHO[n.type].name })) };
})();
let shopOwner = 'merchant';
