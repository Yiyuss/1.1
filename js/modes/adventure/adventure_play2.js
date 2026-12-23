// 第二批內容的行為（CHG-0371）：遠程武器、炸彈、水桶、作物、料理、藥水、翅膀、彈跳床、尖刺、寵物、每日委託、地牢與新岩層。

// ---- 遠程武器：BLOCKS 寫 gun 就會動 ----
let gunFrame = -99;
function useGun(item, d) { // 左鍵。有處理回傳 true
    const G = d.gun; if (!G) return false; if (frameCount - gunFrame < G.cool && frameCount >= gunFrame) return true;
    if (G.mana) { if (player.mana < G.mana) { sayNeedMana(); return true; } player.mana -= G.mana; updateHealthUI(); }
    if (G.ammo) { const a = player.inventory.find(s => s.id === G.ammo && s.count > 0); if (!a) { spawnFloatText(player.x, player.y, '沒有' + BLOCKS[G.ammo].name + '!', '#ff5252'); mouse.left = false; return true; } takeOne(a); }
    gunFrame = frameCount; const px = player.x + 10, py = player.y + 18, a = Math.atan2(mouse.worldY - py, mouse.worldX - px);
    projectiles.push({ x: px, y: py, vx: Math.cos(a) * G.speed, vy: Math.sin(a) * G.speed, damage: Math.round(d.damage * powerUp()), type: G.type, angle: a, grav: G.grav, chill: d.chill, pierce: G.pierce, life: G.type === 'bomb' ? 110 : 160, look: true });
    if (G.self) takeOne(item); else if (consumeDurability(item, 1)) mouse.left = false; playSound(G.type === 'bullet' ? 'explode' : 'shoot'); return true;
}
// 飛行物每步：拋物線。落地或時間到的結尾
function shotStep(p) { if (p.grav) { p.vy += p.grav; if (p.vy > MAX_FALL) p.vy = MAX_FALL; } }
function shotHit(p, m) { if (p.chill) m.chill = p.chill; if (p.pierce) { p._hitMobs = p._hitMobs || []; p._hitMobs.push(m); } }
function shotEnd(p) {
    if (p.type !== 'bomb') return; const tx = Math.floor(p.x / TILE_SIZE), ty = Math.floor(p.y / TILE_SIZE); playSound('explode'); for (let k = 0; k < 18; k++) createParticle(p.x, p.y, k % 2 ? '#ff8a2a' : '#ffe26a', 1.2);
    for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) { const id = getTile(x, y), d = BLOCKS[id]; if ((x - tx) * (x - tx) + (y - ty) * (y - ty) > 5 || !d.solid || d.build || isPlacedBuild(id) || d.hardness > 90 || (d.need || 0) > 2) continue; setTile(x, y, IDS.AIR); progress('mine', id); if (Math.random() < 0.6) spawnDrop(x * TILE_SIZE + 8, y * TILE_SIZE + 8, id === IDS.GRASS ? IDS.DIRT : id); }
    for (const m of mobs) if (mobCanBeHurt(m) && distToRect(p.x, p.y, m) < 90) { m.hp -= p.damage; m.vy = -4; spawnFloatText(m.x + m.w / 2, m.y, String(p.damage), '#ffeb3b'); } if (distToRect(p.x, p.y, player) < 60) takeDamage(3);
}

// ---- 藥水效果：剩幾步放在 player.buffs ----
const NEW_BUFFS = { iron: ['🛡 鐵皮', IDS.POT_IRON], power: ['💪 怪力', IDS.POT_POWER], feather: ['🪶 羽落', IDS.POT_FEATHER], fish: ['🎣 釣魚', IDS.POT_FISH] };
const buffOn = (k) => (player.buffs && player.buffs[k] > 0);
const powerUp = () => (buffOn('power') ? 1.3 : 1) * (hasAcc(IDS.ACC_SOUL) ? 1.2 : 1);
const softLanding = () => player.mount === 'slime' || player.mount === 'wolf' || hasAcc(IDS.ACC_SPRING) || hasAcc(IDS.ACC_WINGS) || buffOn('feather') || getTile(playerCenterTx(), Math.floor((player.y + player.h + 2) / TILE_SIZE)) === IDS.TRAMPOLINE;

let flyLeft = 0;
function moveExtras() { // 每步，在 updatePhysics 之後
    const b = player.buffs; for (const k in NEW_BUFFS) if (b[k] > 0) b[k]--; if (b.fish > 0 && player.fishing.active && player.fishing.biteTimer > 2) player.fishing.biteTimer -= 2;
    const feet = getTile(playerCenterTx(), Math.floor((player.y + player.h + 2) / TILE_SIZE));
    if (player.grounded && feet === IDS.TRAMPOLINE) { player.vy = keys['Space'] ? -15 : -11.5; player.grounded = false; player.jumpCount = 1; playSound('jump'); }
    if (player.grounded) flyLeft = 70; else if (hasAcc(IDS.ACC_WINGS) && keys['Space'] && flyLeft > 0 && player.vy > -4.2) { flyLeft--; player.vy = Math.max(-4.2, player.vy - 1); if (flyLeft % 5 === 0) createParticle(player.x + 10, player.y + 34, '#ffffff', 0.6); }
    if (buffOn('feather') && player.vy > 3 && !keys['KeyS']) player.vy = 3;
    if (hasAcc(IDS.ACC_FROG) && getTile(playerCenterTx(), playerCenterTy()) === IDS.WATER) { player.vx *= 1.32; if (keys['Space']) player.vy = -4; }
    if (frameCount % 6 === 0) { // 尖刺
        const on = (o) => { for (let x = Math.floor((o.x + 2) / TILE_SIZE); x <= Math.floor((o.x + o.w - 2) / TILE_SIZE); x++) { const y = Math.floor((o.y + o.h - 2) / TILE_SIZE); if (getTile(x, y) === IDS.SPIKES) return true; } return false; };
        if (player.invincibleTimer <= 0 && on(player)) takeDamage(3); if ((frameCount & 31) < 6) for (const m of mobs) if (mobCanBeHurt(m) && !m.boss && on(m)) { m.hp -= 6; m.vy = -3; spawnFloatText(m.x, m.y, '6', '#ffeb3b'); }
    }
    dailyTick(); play3Step();
}

// ---- 作物 ----
function cropStep(id, x, y) {
    if (getTile(x, y + 1) !== IDS.TILLED_DIRT) { harvest(id, x, y); setTile(x, y, IDS.AIR); return; } const c = CROPS[id]; if (!c.done && Math.random() < (PROG.rain ? 0.0012 : 0.0006)) setTile(x, y, c.ripe);
}
function harvest(id, x, y) { const c = CROPS[id], px = x * TILE_SIZE + 8, py = y * TILE_SIZE; if (c.done) { dropN(px, py, c.fruit, rnd(1, 3)); dropN(px, py, c.seed, rnd(1, 2)); progress('harvest', c.fruit); } else dropN(px, py, c.seed, 1); }

// ---- 魚：看你在哪裡釣 ----
function fishLoot(base) { if (base !== IDS.RAW_FISH || Math.random() > 0.45) return base; const x = playerCenterTx(), y = playerCenterTy(), b = WG.biomeAt(x); return b === 'snow' ? IDS.FISH_ICE : b === 'jungle' ? IDS.FISH_JUNGLE : y > 150 ? IDS.FISH_CAVE : IDS.FISH_SNAPPER; }

// ---- 右鍵用第二批道具（useNewItem 先叫這裡）----
function useItem2(item, tileId, tx, ty) {
    const id = item.id, d = BLOCKS[id], say = (t, c) => { spawnFloatText(player.x, player.y, t, c || '#ff9a5a'); return true; };
    if (tileId === IDS.LOCKED_CHEST) return false;
    if (id === IDS.BUCKET) { if (tileId !== IDS.WATER && tileId !== IDS.LAVA && tileId !== IDS.SINK) return say('要對著水或岩漿!'); const full = tileId === IDS.LAVA ? IDS.LAVA_BUCKET : IDS.WATER_BUCKET; if (item.count > 1 && !inventoryCanHold(full, 1)) return say('背包已滿!'); if (tileId !== IDS.SINK) setTile(tx, ty, IDS.AIR); takeOne(item); addToInventory(full, 1); playSound('drink'); return true; }
    if (id === IDS.WATER_BUCKET || id === IDS.LAVA_BUCKET) { if (tileId !== IDS.AIR) return say('這裡倒不下去!'); if (item.count > 1 && !inventoryCanHold(IDS.BUCKET, 1)) return say('背包已滿!'); setTile(tx, ty, id === IDS.WATER_BUCKET ? IDS.WATER : IDS.LAVA); takeOne(item); addToInventory(IDS.BUCKET, 1); playSound('drink'); return true; }
    if (d.seed) { if (tileId !== IDS.TILLED_DIRT) return say('只能種在耕地上!'); if (getTile(tx, ty - 1) !== IDS.AIR) return say('上面要有空間!'); setTile(tx, ty - 1, d.seed); takeOne(item); playSound('slime'); return true; }
    if (d.food) { const hurt = player.hp < player.maxHp, longer = d.buffTime && d.buffTime > (player.buffs.wellFed || 0); if (!hurt && !longer) return say('現在吃不下!', '#999'); const g = Math.min(d.heal, player.maxHp - player.hp); player.hp += g; if (longer) player.buffs.wellFed = d.buffTime; takeOne(item); updateHealthUI(); playSound('drink'); progress('eat', id); return say(g ? '+' + g + ' HP' : '好吃!', '#4caf50'); }
    if (d.buff) { player.buffs[d.buff] = d.buffTime; takeOne(item); playSound('drink'); return say(d.name + ' 生效!', '#7ed6ff'); }
    if (d.pet) { const on = player.pet.active && player.pet.type === d.pet; player.pet.active = !on; player.pet.type = d.pet; player.pet.x = player.x; player.pet.y = player.y; return say(on ? '寵物休息了' : '寵物出來了!', '#ff9800'); }
    return false;
}
// 右鍵點家具。手上拿什麼都可以點，除了能用在它身上的東西
function touchFurniture(id, tx, ty, item) {
    const px = tx * TILE_SIZE, py = ty * TILE_SIZE; if (touch3(id, tx, ty)) return true;
    if (id === IDS.LOCKED_CHEST) { const k = player.inventory.find(s => s.id === IDS.DUNGEON_KEY && s.count > 0); if (!k) { spawnFloatText(player.x, player.y, '要地牢鑰匙! 守衛身上有', '#ff9a5a'); return true; } takeOne(k); setTile(tx, ty, IDS.AIR); playSound('magic'); progress('chest', id); const rare = [IDS.DUNGEON_BLADE, IDS.VAMP_DAGGER, IDS.MUSKET, IDS.ACC_CLOVER, IDS.PET_CAT, IDS.FROST_STAFF].filter(q => !tally('got:' + q)), pick = rare.length ? oneOf(rare) : IDS.LIFE_CRYSTAL; PROG.count['got:' + pick] = 1; dropN(px, py, pick, 1); dropN(px, py, IDS.COIN, rnd(100, 220)); dropN(px, py, IDS.DIAMOND, rnd(2, 5)); if (pick === IDS.MUSKET) dropN(px, py, IDS.BULLET, 60); return true; }
    if (id === IDS.CLOCK) { const h = gameTime / DAY_LEN * 24; spawnFloatText(px, py, Math.floor(h) + ' 點 ' + Math.floor(h % 1 * 60) + ' 分，第 ' + PROG.day + ' 天', '#ffe2a0'); return true; }
    if (id === IDS.PIANO) { [262, 330, 392, 523].forEach((f, i) => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.13; o.type = 'triangle'; o.frequency.value = f * (1 + (Math.random() < 0.3 ? 0.122 : 0)); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.5); }); spawnFloatText(px, py, '♪', '#ffe2a0'); return true; }
    return false;
}

// ---- 每日委託 ----
const JOBS = [['bring', 'IRON_BAR', 8, 14], ['bring', 'GOLD_BAR', 5, 10], ['bring', 'GEL', 15, 30], ['bring', 'RAW_FISH', 2, 4], ['bring', 'FISH_SNAPPER', 1, 2], ['bring', 'FISH_CAVE', 1, 2], ['bring', 'PUMPKIN', 3, 6], ['bring', 'TOMATO', 4, 8], ['bring', 'BERRY', 4, 8], ['bring', 'BREAD', 2, 4], ['bring', 'RUBY', 2, 4], ['bring', 'SAPPHIRE', 2, 4], ['bring', 'EMERALD', 2, 4], ['bring', 'GLOW_MUSHROOM', 5, 10], ['bring', 'SILK', 3, 6], ['bring', 'MARBLE_BRICK', 20, 40], ['bring', 'CLOUD', 10, 20], ['bring', 'HEALTH_POTION', 2, 4],
    ['kill', 'slime', 8, 15], ['kill', 'zombie', 5, 10], ['kill', 'skeleton', 5, 10], ['kill', 'bat', 6, 12], ['kill', 'spider', 4, 8], ['kill', 'demon_eye', 4, 8], ['kill', 'hornet', 3, 6], ['chest', '', 3, 5], ['mine', '', 150, 300], ['place', '', 60, 120]];
const MOB_NAME = { slime: '史萊姆', zombie: '殭屍', skeleton: '骷髏', bat: '洞穴蝙蝠', spider: '洞穴蜘蛛', demon_eye: '惡魔眼', hornet: '黃蜂' };
const jobKey = (j) => j.k === 'kill' ? 'kill:' + j.id : j.k, jobText = (j) => j.k === 'bring' ? '交出 ' + j.n + ' 個' + BLOCKS[IDS[j.id]].name : j.k === 'kill' ? '打倒 ' + j.n + ' 隻' + MOB_NAME[j.id] : j.k === 'chest' ? '打開 ' + j.n + ' 個寶箱' : j.k === 'mine' ? '挖 ' + j.n + ' 格' : '放 ' + j.n + ' 個方塊';
const jobHave = (j) => j.k === 'bring' ? player.inventory.reduce((a, s) => a + (s.id === IDS[j.id] ? s.count : 0), 0) : tally(jobKey(j)) - j.from;
function dailyTick() { if (frameCount % 60 || (PROG.daily && PROG.daily.day === PROG.day)) return; const pool = JOBS.slice(), list = []; while (list.length < 3) { const e = pool.splice(rnd(0, pool.length - 1), 1)[0]; if (list.filter(j => j.k === e[0]).length > 1) continue; const j = { k: e[0], id: e[1], n: rnd(e[2], e[3]), pay: 0, done: false }; j.from = j.k === 'bring' ? 0 : tally(jobKey(j)); j.pay = 60 + rnd(0, 6) * 10 + Math.min(120, PROG.quest * 12); list.push(j); } PROG.daily = { day: PROG.day, list: list }; if (PROG.day > 1) toast('新的一天，有新委託', '按 J 看「委託」頁'); }
function finishJob(j) { if (j.done || jobHave(j) < j.n) return; if (j.k === 'bring') { let left = j.n; for (const s of player.inventory) if (s.id === IDS[j.id] && left > 0) { const t = Math.min(left, s.count); s.count -= t; left -= t; if (!s.count) { s.id = IDS.AIR; s.durability = undefined; } } } j.done = true; player.coins = (player.coins || 0) + j.pay; if (!addToInventory(IDS.TOKEN, 1)) dropN(player.x, player.y, IDS.TOKEN, 1); progress('job'); playSound('magic'); toast('委託完成', j.pay + ' 銅幣和 1 個委託徽章'); updateUI(); BOOK.refresh(); }
const TOKEN_SHOP = [['LIFE_CRYSTAL', 1, 3], ['PET_SLIME', 1, 4], ['STAINED_BLUE', 40, 2], ['ACC_CLOVER', 1, 8], ['PET_CAT', 1, 10], ['ACC_WINGS', 1, 12], ['WOLF_WHISTLE', 1, 10], ['FIREWORK', 10, 2]];
function jobPage(body, el) {
    if (!PROG.daily) return; body.appendChild(el('div', 'bk-row now', '每天早上換三個新委託。做完拿銅幣和徽章，徽章可以在下面換稀有東西。'));
    PROG.daily.list.forEach(j => { const have = Math.max(0, Math.min(j.n, jobHave(j))), r = el('div', 'bk-row' + (j.done ? ' done' : have >= j.n ? ' now' : '')); r.append(el('b', '', (j.done ? '✔ ' : '') + jobText(j)), el('span', '', j.done ? '完成了' : '進度 ' + have + '/' + j.n + '　報酬 ' + j.pay + ' 銅幣＋徽章')); if (!j.done && have >= j.n) { const b = el('button', '', '領取'); b.onclick = () => finishJob(j); r.appendChild(b); } body.appendChild(r); });
    const n = player.inventory.reduce((a, s) => a + (s.id === IDS.TOKEN ? s.count : 0), 0), h = el('div', 'bk-head'); h.append(el('b', '', '徽章兌換'), el('span', '', '你有 ' + n + ' 個徽章')); body.appendChild(h); const g = el('div', 'bk-ach');
    TOKEN_SHOP.forEach(t => { const d = BLOCKS[IDS[t[0]]], c = el('div', n >= t[2] ? 'got' : ''); c.append(el('b', '', d.name + (t[1] > 1 ? ' ×' + t[1] : '')), el('span', '', d.desc || '')); const b = el('button', '', t[2] + ' 徽章'); b.disabled = n < t[2]; b.onclick = () => { if (!inventoryCanHold(IDS[t[0]], t[1])) { spawnFloatText(player.x, player.y, '背包已滿!', '#ff5252'); return; } let left = t[2]; for (const s of player.inventory) if (s.id === IDS.TOKEN && left > 0) { const q = Math.min(left, s.count); s.count -= q; left -= q; if (!s.count) s.id = IDS.AIR; } addToInventory(IDS[t[0]], t[1]); playSound('magic'); updateUI(); BOOK.refresh(); }; c.appendChild(b); g.appendChild(c); }); body.appendChild(g);
}

// ---- 地牢和新岩層。舊世界也會長，但只動玩家沒看過的地方 ----
const WG2 = (function () {
    const at = (x, y) => y * CHUNK_W + x, RW = 17, RH = 10, NX = 5, NY = 4;
    function grow() {
        if (PROG.gen >= 2) return null; const seen = AMAP._seen(), fresh = (x0, y0, x1, y1) => { if (x0 < 5 || x1 > CHUNK_W - 5) return false; if (seen) for (let y = Math.max(0, y0); y <= y1; y++) for (let x = x0; x <= x1; x++) if (seen[at(x, y)]) return false; return true; }, n = { marble: 0, granite: 0, dungeon: null };
        for (const k of ['marble', 'granite']) for (let t = 0; t < 300 && n[k] < 14; t++) { const x = rnd(30, CHUNK_W - 30), y = rnd(145, 230), rx = rnd(12, 24), ry = rnd(6, 11); if (!fresh(x - rx - 2, y - ry - 2, x + rx + 2, y + ry + 2)) continue; for (let b = -ry; b <= ry; b++) for (let a = -rx; a <= rx; a++) if (a * a / rx / rx + b * b / ry / ry + noise((x + a) * 0.2, (y + b) * 0.2, 5) * 0.4 < 1) { const i = at(x + a, y + b); if (tiles[i] === IDS.STONE) tiles[i] = k === 'marble' ? IDS.MARBLE : IDS.GRANITE; } n[k]++; }
        for (let t = 0; t < 400 && !n.dungeon; t++) { const x = rnd(60, CHUNK_W * 0.74 - RW * NX), y = rnd(172, 192), w = RW * NX, h = RH * NY; if (Math.abs(x + w / 2 - CHUNK_W / 2) < 130 || Math.abs(x + w / 2 - CHUNK_W * 0.15) < 100 || !fresh(x - 4, y - 4, x + w + 4, y + h + 4)) continue; let bad = false; for (let b = 0; b < h && !bad; b += 2) for (let a = 0; a < w; a += 2) if (tiles[at(x + a, y + b)] === IDS.EBONSTONE) { bad = true; break; } if (!bad) n.dungeon = dungeon(x, y, fresh); }
        PROG.gen = 2; return n;
    }
    function dungeon(x, y, fresh) {
        const B = IDS.DUNGEON_BRICK, W = IDS.DUNGEON_WALL, w = RW * NX, h = RH * NY, set = (a, b, id, wl) => { tiles[at(a, b)] = id; if (wl !== undefined) walls[at(a, b)] = wl; }, clear = (a, b) => set(a, b, IDS.AIR, W); let locked = 0;
        for (let b = -2; b <= h + 1; b++) for (let a = -2; a <= w + 1; a++) set(x + a, y + b, B, W);
        for (let r = 0; r < NY; r++) for (let q = 0; q < NX; q++) {
            const X = x + q * RW, Y = y + r * RH; for (let b = 1; b < RH - 1; b++) for (let a = 1; a < RW - 1; a++) clear(X + a, Y + b); const f = Y + RH - 2;
            if (q < NX - 1) for (let b = 0; b < 3; b++) for (let a = -1; a <= 0; a++) clear(X + RW + a, f - b); // 左右相通
            if (r < NY - 1 && (q + r) % 2 === 0) for (let b = 0; b < RH; b++) { const L = X + 3; if (f + 1 - 0 + b - 0 < Y + RH + RH - 1) set(L, f + 1 + b, IDS.LADDER, W); if (b < 2) set(L + 1, f + 1 + b, IDS.LADDER, W); } // 梯子往下
            set(X + 4, Y + 2, IDS.TORCH, W); set(X + RW - 5, Y + 2, IDS.TORCH, W); const kind = (q * 3 + r * 5 + rnd(0, 1)) % 5;
            if (kind === 0) for (let a = 7; a < 12; a++) set(X + a, f, IDS.SPIKES, W); else if (kind === 1) { for (let a = 6; a < 12; a++) set(X + a, f - 3, B, W); set(X + 8, f - 4, IDS.LOOT_CHEST, W); } else if (kind === 2) [6, 7, 10, 11].forEach(a => set(X + a, f, IDS.BOOKSHELF, W)); else if (kind === 3) { set(X + 6, f, IDS.POT, W); set(X + 9, f, IDS.BARREL, W); set(X + 10, f, IDS.BARREL, W); set(X + 12, f, IDS.POT, W); } else { set(X + 7, f, IDS.TABLE, W); set(X + 8, f, IDS.CHAIR, W); set(X + 11, f, IDS.CANDLE, W); }
        }
        // 上鎖的寶箱放在離入口最遠的幾間
        for (const [q, r] of [[NX - 1, NY - 1], [0, NY - 1], [NX - 1, 1], [2, 2], [3, NY - 1], [NX - 1, 2]]) { const X = x + q * RW + 13, f = y + r * RH + RH - 2; set(X, f, IDS.LOCKED_CHEST, W); if (tiles[at(X, f + 1)] !== B) set(X, f + 1, B, W); locked++; }
        // 地面入口：一座小塔，梯子直通第一間
        const ex = x + 8; let top = 60; while (top < 170 && !(BLOCKS[tiles[at(ex, top)]].solid && tiles[at(ex, top)] !== IDS.LEAVES && tiles[at(ex, top)] !== IDS.WOOD)) top++;
        const tower = !fresh || fresh(ex - 6, top - 12, ex + 6, y - 2); if (tower) { for (let b = top - 8; b < y + 1; b++) for (let a = -2; a <= 2; a++) { const inside = Math.abs(a) < 2; if (b < top && Math.abs(a) === 2 && b > top - 4) set(ex + a, b, IDS.AIR, W); else set(ex + a, b, inside && b > top - 8 ? IDS.AIR : B, W); } for (let b = top - 5; b < y + RH - 1; b++) set(ex, b, IDS.LADDER, W); for (let a = -3; a <= 3; a++) set(ex + a, top - 8, B, W); set(ex - 1, top - 6, IDS.TORCH, W); set(ex + 1, top - 6, IDS.TORCH, W); for (const a of [-3, 3]) for (let b = top - 1; b > top - 6; b--) if (tiles[at(ex + a, b)] === IDS.LEAVES || tiles[at(ex + a, b)] === IDS.WOOD) set(ex + a, b, IDS.AIR); for (const a of [-3, -2, 2, 3]) if (!BLOCKS[tiles[at(ex + a, top)]].solid) set(ex + a, top, B); }
        PROG.dungeon = [ex, tower ? top - 4 : y + 5]; return { x: x, y: y, ex: ex, top: top, tower: tower, locked: locked };
    }
    return { grow };
})();
