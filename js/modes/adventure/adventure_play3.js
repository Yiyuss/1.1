// 第三批的行為（CHG-0372）：世界難度、菁英怪、第五隻魔王、自動化機關、坐騎、節日。

// ==== 世界難度 ====
// 差別全部寫在這張表，手冊「世界」頁直接拿這張表畫對照。改數字畫面就跟著變
const TIERS = [
    { name: '普通', color: '#8ad068', hp: 1, dmg: 1, coin: 1, cap: 0, elite: 0, open: () => true, how: '一開始就是', news: ['一般的怪物和四隻魔王'] },
    { name: '困難', color: '#b06af0', hp: 2.4, dmg: 1.5, coin: 2, cap: 2, elite: 0.07, open: () => (PROG.boss.lord || 0) > 0, how: '打倒獄炎魔王', news: ['深處長出秘銀礦，要獄石鎬', '新怪：幽靈（會穿牆）、石巨人', '菁英怪：比較大，頭上有名字，會掉靈魂碎片', '魔王多掉靈魂碎片和生命果實（血量上限到 15）'] },
    { name: '惡夢', color: '#f0405a', hp: 4.2, dmg: 1.9, coin: 3.5, cap: 4, elite: 0.13, open: () => bossBeaten('lord') >= 1, how: '在困難世界打倒獄炎魔王', news: ['地獄長出星隕礦，要秘銀鎬', '新怪：虛空眼（會瞬間移動）', '菁英怪變兩倍多', '晚上可以召喚最後的虛空之主'] }
];
const TIER = () => TIERS[PROG.tier] || TIERS[0];
const tierDmg = (d) => Math.max(1, Math.round(d * TIER().dmg));
const bossBeaten = (k) => PROG.bossTier && PROG.bossTier[k] !== undefined ? PROG.bossTier[k] : (PROG.boss[k] ? 0 : -1); // 在第幾級打贏過，-1 是還沒
Object.assign(NEW_MOBS, { ghost: { w: 24, h: 34, hp: 16, dmg: 5, color: '#c8e4ff', fly: true, ghost: true }, golem: { w: 40, h: 46, hp: 60, dmg: 8, color: '#858c9d' }, voideye: { w: 28, h: 28, hp: 30, dmg: 7, color: '#a05af0', fly: true, ghost: true }, snowman: { w: 34, h: 46, hp: 45, dmg: 3, color: '#ffffff', fest: true }, nian: { w: 54, h: 40, hp: 70, dmg: 4, color: '#e0382a', fest: true }, moonrabbit: { w: 28, h: 36, hp: 35, dmg: 3, color: '#fff0c8', fest: true }, pumpkinhead: { w: 24, h: 42, hp: 40, dmg: 4, color: '#ff9a2a', fest: true } });
const drift = (m, k, top) => { const a = Math.atan2(player.y + 10 - m.y, player.x - m.x); m.vx = Math.max(-top, Math.min(top, m.vx + Math.cos(a) * k)); m.vy = Math.max(-top, Math.min(top, m.vy + Math.sin(a) * k)); };
ADV_AI.ghost = (m) => drift(m, 0.14, 2.4); ADV_AI.voideye = (m, dist) => { drift(m, 0.2, 3.2); m.jump = (m.jump || 0) + 1; if (m.jump > 170 && dist < 420) { m.jump = 0; for (let k = 0; k < 10; k++) createParticle(m.x + 14, m.y + 14, '#a05af0', 1); const a = Math.random() * 6.28; m.x = player.x + Math.cos(a) * 130; m.y = player.y + Math.sin(a) * 90; m.vx = m.vy = 0; for (let k = 0; k < 10; k++) createParticle(m.x + 14, m.y + 14, '#ff9aff', 1); } };
ADV_AI.golem = (m) => { m.vx += (player.x > m.x ? 1 : -1) * 0.1; if (m.grounded && wallAhead(m)) m.vy = -7; }; ADV_AI.nian = (m, dist) => { m.t = (m.t || 0) + 1; m.vx += (player.x > m.x ? 1 : -1) * (m.t % 200 > 150 ? 0.75 : 0.16); if (m.grounded && (wallAhead(m) || m.t % 200 === 150)) m.vy = -8; }; ADV_AI.moonrabbit = (m) => { if (m.grounded) { m.w8 = (m.w8 || 0) + 1; if (m.w8 > 28) { m.w8 = 0; m.vy = -10; m.vx = (player.x > m.x ? 1 : -1) * 9; } } }; ADV_AI.snowman = (m, dist) => { m.vx += (player.x > m.x ? 1 : -1) * 0.13; if (m.grounded && wallAhead(m)) m.vy = -7; m.shootTimer = (m.shootTimer || 0) + 1; if (m.shootTimer > 100 && dist < 360) { m.shootTimer = 0; const a = Math.atan2(player.y - 40 - m.y, player.x - m.x); projectiles.push({ x: m.x + 17, y: m.y + 10, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, damage: 2, type: 'snowball', look: true, hostile: true, grav: 0.12, life: 200, angle: a }); } };

const BIG = ['slime', 'zombie', 'skeleton', 'bat', 'spider', 'mummy', 'demon_eye', 'imp', 'lavaslime', 'iceslime', 'guard', 'golem', 'hornet', 'eater', 'hellbat'], NAMES = { slime: '史萊姆', zombie: '殭屍', skeleton: '骷髏', bat: '蝙蝠', spider: '蜘蛛', mummy: '木乃伊', demon_eye: '惡魔眼', imp: '小鬼', lavaslime: '熔岩史萊姆', iceslime: '冰史萊姆', guard: '地牢守衛', golem: '石巨人', hornet: '黃蜂', eater: '噬魂怪', hellbat: '獄蝠', snowman: '雪人怪', nian: '年獸', moonrabbit: '月兔', pumpkinhead: '南瓜頭' };
function tierUp(m) { // 每隻怪出生時叫一次
    if (m.friendly || m.passive) return; const T = TIER(); m.tier = PROG.tier || 0; m.hp = Math.round(m.hp * T.hp); m.dmg = tierDmg(m.dmg); if (m.fest) { m.label = NAMES[m.type]; return; }
    if (T.elite && BIG.includes(m.type) && Math.random() < T.elite) { m.elite = true; m.hp *= 3; m.dmg = Math.round(m.dmg * 1.25); m.label = '菁英' + NAMES[m.type]; }
}
function tierSwap(type, x, y) { // 生怪時，困難以上把一部分換成新怪，節日換成節日怪
    if (!type) return type; const R = Math.random, surface = walls[y * CHUNK_W + x] === IDS.AIR && y < 150, s = SEASON.now(); if (surface && s && R() < 0.13) return SEASON.LIST[s].mob; if (PROG.tier >= 2 && R() < 0.16) return 'voideye'; if (PROG.tier >= 1 && !surface && y < WG.HELL) { if (R() < 0.14) return 'ghost'; if (R() < 0.12) return 'golem'; } if (PROG.tier >= 1 && surface && R() < 0.1) return 'ghost'; return type;
}
function tierLoot(m) {
    const at = (id, n) => dropN(m.x + m.w / 2, m.y, id, n); if (m.elite) { at(IDS.SOUL, rnd(1, 2)); at(IDS.COIN, 30 * TIER().coin); progress('elite'); if (Math.random() < 0.06) at(IDS.LIFE_FRUIT, 1); } if (m.type === 'golem' && Math.random() < 0.5) at(IDS.MITHRIL_ORE, rnd(1, 3)); if ((m.type === 'ghost' || m.type === 'voideye') && Math.random() < 0.15) at(IDS.SOUL, 1);
    const s = SEASON.now(); if (m.fest) { at(IDS.FEST_CANDY, rnd(4, 8)); progress('fest', m.type); if (s === 'cny') at(IDS.RED_PACK, 1); if (s === 'xmas') at(IDS.GIFT, 1); if (s === 'cny' || Math.random() < 0.3) at(IDS.FIREWORK, 2); } else if (s && Math.random() < 0.2) at(IDS.FEST_CANDY, rnd(1, 2));
}
function seedOre(ore, y0, y1, host, veins) { let n = 0; for (let t = 0; t < veins * 30 && n < veins; t++) { let x = rnd(10, CHUNK_W - 10), y = rnd(y0, y1); if (!host.includes(getTile(x, y)) || !buriedForOre(x, y)) continue; for (let k = rnd(4, 8); k > 0; k--) { if (host.includes(getTile(x, y)) && buriedForOre(x, y)) tiles[y * CHUNK_W + x] = ore; x += rnd(-1, 1); y += rnd(-1, 1); } n++; } return n; }
function setTier(t) {
    if (!TIERS[t] || !TIERS[t].open() || t === PROG.tier || BOSS.now()) { if (BOSS.now()) toast('打完魔王再換', ''); return; } const up = t > (PROG.tier || 0); PROG.tier = t; PROG.maxTier = Math.max(PROG.maxTier || 0, t);
    if (t >= 1 && !PROG.ore1) { PROG.ore1 = seedOre(IDS.MITHRIL_ORE, 165, WG.HELL, [IDS.STONE, IDS.MARBLE, IDS.GRANITE], 300); } if (t >= 2 && !PROG.ore2) { PROG.ore2 = seedOre(IDS.STAR_ORE, WG.HELL + 2, CHUNK_H - 6, [IDS.ASH], 190); }
    for (let i = mobs.length - 1; i >= 0; i--) if (!mobs[i].friendly && !mobs[i].passive) mobs.splice(i, 1); toast('現在是' + TIERS[t].name + '世界', up ? '怪物血量 ×' + TIERS[t].hp + '、傷害 ×' + TIERS[t].dmg + '、掉錢 ×' + TIERS[t].coin : '難度降低了'); playSound('explode'); progress('tier', t); autoSave(); hud3(); BOOK.refresh();
}
function worldPage(body, el) {
    const now = PROG.tier || 0; body.appendChild(el('div', 'bk-row now', '現在是「' + TIERS[now].name + '」。解鎖以後隨時可以換，世界、房子和背包都不會變。'));
    const t = el('table', 'bk-table'), row = (name, f, cls) => { const r = el('tr'); r.appendChild(el('th', '', name)); TIERS.forEach((T, i) => { const c = el('td', (i === now ? 'here ' : '') + (cls || '')); const v = f(T, i); if (v instanceof Node) c.appendChild(v); else c.textContent = v; r.appendChild(c); }); t.appendChild(r); };
    row('', (T, i) => { const b = el('b', '', T.name + (i === now ? '（現在）' : '')); b.style.color = T.color; return b; }); row('怪物血量', T => '×' + T.hp); row('怪物傷害', T => '×' + T.dmg); row('掉的錢', T => '×' + T.coin); row('同時出現', T => '最多 ' + (8 + T.cap) + ' 隻'); row('菁英怪', T => T.elite ? Math.round(T.elite * 100) + '% 機率' : '沒有'); row('多了什麼', T => { const u = el('div'); T.news.forEach(n => u.appendChild(el('div', 'li', '・' + n))); return u; }, 'left');
    row('打贏的魔王', (T, i) => { const u = el('div'); ['kingslime', 'boss', 'worm', 'lord', 'void'].forEach(k => { if (k === 'void' && i < 2) return; u.appendChild(el('div', bossBeaten(k) >= i ? 'li win' : 'li', (bossBeaten(k) >= i ? '✔ ' : '・ ') + BOSS.DEF[k].name)); }); return u; }, 'left');
    row('', (T, i) => { if (i === now) return '你在這裡'; if (!T.open()) return el('span', 'lock', '🔒 ' + T.how); const b = el('button', '', '換到' + T.name); b.onclick = () => setTier(i); return b; }); body.appendChild(t);
    const s = SEASON.now(), r = el('div', 'bk-row' + (s ? ' now' : '')); r.append(el('b', '', '節日：' + (s ? SEASON.LIST[s].name : '現在沒有')), el('span', '', s ? SEASON.LIST[s].what : '節日會照日期自動開始：聖誕、過年、中秋、萬聖。'));
    if (SEASON.LOCAL_ONLY) {
    const sel = el('select'); [['auto', '自動（看日期）'], ['off', '關閉'], ['xmas', '聖誕'], ['cny', '過年'], ['moon', '中秋'], ['spook', '萬聖']].forEach(o => { const q = el('option', '', o[1]); q.value = o[0]; sel.appendChild(q); }); sel.value = SEASON.mode(); sel.onchange = () => { SEASON.set(sel.value); sel.blur(); BOOK.refresh(); }; r.append(el('i', '', '測試用，只有在自己電腦上開才看得到：'), sel); }
    body.appendChild(r);
}
let hudShown = '';
function hud3() { const T = TIER(), s = SEASON.now(), key = T.name + s; if (key === hudShown) return; hudShown = key; const a = document.getElementById('tier-badge'), b = document.getElementById('season-badge'); if (a) { a.textContent = T.name; a.style.color = T.color; a.style.borderColor = T.color; } if (b) { b.style.display = s ? 'block' : 'none'; b.textContent = s ? SEASON.LIST[s].icon + ' ' + SEASON.LIST[s].name : ''; } }

// ---- 虛空之主：瞬間移動、一圈子彈、第二階段連放 ----
BOSS.DEF.void = { name: '虛空之主', w: 76, h: 84, hp: 900, dmg: 9, color: '#a05af0', item: IDS.VOID_CALL, coins: 3000, loot: [[IDS.VOID_BLADE, 1, 1], [IDS.SOUL, 10, 15], [IDS.STAR_BAR, 8, 12], [IDS.LIFE_FRUIT, 1, 2], [IDS.TROPHY_VOID, 1, 1]], one: [IDS.ACC_PHOENIX], cry: '星星熄滅了…虛空之主 降臨!', can: () => PROG.tier < 2 ? '要在惡夢世界使用!' : gameTime >= DAY_LEN * 0.25 && gameTime < DAY_LEN * 0.75 ? '要等到晚上!' : '' };
BOSS.AI.void = (m) => {
    const cx = m.x + 38, cy = m.y + 42, two = m.phase === 2, cyc = two ? 150 : 200, t = m.t % cyc;
    if (t === 0) { for (let k = 0; k < 16; k++) createParticle(cx, cy, '#a05af0', 1.4); const a = Math.random() * 6.28; m.x = player.x + Math.cos(a) * 240 - 38; m.y = player.y - 90 + Math.sin(a) * 130 - 42; m.vx = m.vy = 0; playSound('magic'); }
    else if (t === 45) { const n = two ? 14 : 10, o = Math.random(); for (let k = 0; k < n; k++) BOSS.shot(cx, cy, (k + o) / n * 6.283, 4.6, 6, true); playSound('shoot'); } else if (t > 60 && t % (two ? 26 : 40) === 0) BOSS.shot(cx, cy, Math.atan2(player.y + 19 - cy, player.x + 10 - cx), 7.5, 7, true);
    const a = Math.atan2(player.y - 40 - cy, player.x - cx); m.vx = m.vx * 0.94 + Math.cos(a) * 0.16; m.vy = m.vy * 0.94 + Math.sin(a) * 0.16; m.x += m.vx; m.y += m.vy; if (two && m.t % 420 === 200) BOSS.minion('voideye', cx, cy, 3);
};

// ==== 裝備效果 ====
let phoenixAt = -99999;
function phoenix() { if (!hasAcc(IDS.ACC_PHOENIX) || player._isSuicide || (frameCount - phoenixAt < 18000 && frameCount >= phoenixAt)) return false; phoenixAt = frameCount; player.hp = Math.ceil(player.maxHp / 2); player.invincibleTimer = 120; for (let k = 0; k < 30; k++) createParticle(player.x + 10, player.y + 19, k % 2 ? '#ff8a2a' : '#ffe26a', 1.6); toast('鳳凰羽毛', '救了你一次，5 分鐘後才能再用'); playSound('magic'); updateHealthUI(); return true; }

// ==== 坐騎 ====
const MOUNT = { slime: { speed: 1.35, jump: 1.45, lift: 18 }, wolf: { speed: 2.1, jump: 1.15, lift: 16 }, cart: { speed: 0.6, jump: 0.8, lift: 17 } };
const onRail = () => getTile(playerCenterTx(), Math.floor((player.y + player.h - 4) / TILE_SIZE)) === IDS.RAIL;
const mountSpeed = () => { const m = MOUNT[player.mount]; return !m ? 1 : player.mount === 'cart' && onRail() ? 4.4 : m.speed; }, mountJump = () => MOUNT[player.mount] ? MOUNT[player.mount].jump : 1, mountLift = () => MOUNT[player.mount] ? MOUNT[player.mount].lift : 0;
function ride(kind) { player.mount = player.mount === kind ? null : kind; for (let k = 0; k < 8; k++) createParticle(player.x + 10, player.y + 34, '#ffffff', 0.8); playSound('jump'); spawnFloatText(player.x, player.y, player.mount ? '騎上去了!' : '下來了', '#7ed6ff'); progress('ride', kind); }
function rideKey() { const it = player.inventory.find(s => s.count > 0 && BLOCKS[s.id] && BLOCKS[s.id].mount); if (player.mount) ride(player.mount); else if (it) ride(BLOCKS[it.id].mount); else spawnFloatText(player.x, player.y, '還沒有坐騎', '#999'); }

// ==== 自動化 ====
// 機關只在畫面附近會動（跟水流、作物一樣），走遠就停
const DEVICE = new Uint8Array(TILE_IDS); [IDS.TIMER, IDS.PLATE, IDS.CONV_L, IDS.CONV_R, IDS.SPRINKLER, IDS.HARVESTER, IDS.HOPPER, IDS.DRILL].forEach(i => { DEVICE[i] = 1; });
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], pressed = new Map(), beat = () => Math.floor(frameCount / 3);
function pulse(x, y) { // 從開關沿著線路走，碰到的機關各動一次
    const seen = new Set([y * CHUNK_W + x]), q = N4.map(d => [x + d[0], y + d[1]]), done = []; while (q.length && seen.size < 600) { const [a, b] = q.pop(), i = b * CHUNK_W + a; if (seen.has(i)) continue; seen.add(i); const id = getTile(a, b); if (id === IDS.WIRE) N4.forEach(d => q.push([a + d[0], b + d[1]])); else done.push([a, b, id]); }
    const flip = (a, b, to) => { if (BLOCKS[to].solid && tileOverlapsBody(a, b)) return; setTile(a, b, to); }; let n = 0; const doors = new Set();
    for (const [a, b, id] of done) {
        if (id === IDS.GATE_ON || id === IDS.GATE_OFF) { let y0 = b; while (getTile(a, y0 - 1) === id) y0--; for (let k = y0; getTile(a, k) === id && k < y0 + 12; k++) if (!doors.has(k * CHUNK_W + a)) { doors.add(k * CHUNK_W + a); flip(a, k, id === IDS.GATE_ON ? IDS.GATE_OFF : IDS.GATE_ON); } }
        else if (id === IDS.SLAMP_OFF) flip(a, b, IDS.SLAMP_ON); else if (id === IDS.SLAMP_ON) flip(a, b, IDS.SLAMP_OFF); else if (id === IDS.CONV_L || id === IDS.CONV_R) { const to = id === IDS.CONV_L ? IDS.CONV_R : IDS.CONV_L; let k = a; while (getTile(k, b) === id) k--; for (k++; getTile(k, b) === id; k++) { seen.add(b * CHUNK_W + k); tiles[b * CHUNK_W + k] = to; } }
        else if (id === IDS.DART) dart(a, b); else if (id === IDS.TNT) explode(a, b); else if (id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) { const to = id === IDS.DOOR_CLOSED ? IDS.DOOR_OPEN : IDS.DOOR_CLOSED; for (const k of [b - 1, b, b + 1]) if (getTile(a, k) === id && !doors.has(k * CHUNK_W + a)) { doors.add(k * CHUNK_W + a); flip(a, k, to); } } else continue; n++;
    }
    return n;
}
function dart(x, y) { const px = x * TILE_SIZE + 16, py = y * TILE_SIZE + 16; let best = null, bd = 420; for (const m of mobs) if (mobCanBeHurt(m)) { const d = Math.hypot(m.x + m.w / 2 - px, m.y + m.h / 2 - py); if (d < bd) { bd = d; best = m; } } if (!best) return; const a = Math.atan2(best.y + best.h / 2 - py, best.x + best.w / 2 - px); projectiles.push({ x: px + Math.cos(a) * 26, y: py + Math.sin(a) * 26, vx: Math.cos(a) * 13, vy: Math.sin(a) * 13, damage: Math.round(9 * TIER().hp), type: 'bullet', look: true, life: 60, angle: a }); playSound('shoot'); }
function chestBy(x, y) { for (const d of N4) if (getTile(x + d[0], y + d[1]) === IDS.CHEST) { const k = (x + d[0]) + '_' + (y + d[1]); return chestData[k] || (chestData[k] = Array(CHEST_SLOTS).fill().map(() => ({ id: IDS.AIR, count: 0 }))); } return null; }
const putIn = (slots, id, n, dura) => { const s = { id: id, count: n, durability: dura }; moveInto(slots, s); return s.count; };
function deviceStep(id, x, y) {
    const t = beat() + x * 7 + y * 3, px = x * TILE_SIZE, py = y * TILE_SIZE;
    if (id === IDS.TIMER) { if (t % 40 === 0) pulse(x, y); return; }
    if (id === IDS.PLATE) { const on = tileOverlapsBody(x, y), k = y * CHUNK_W + x; if (on && !pressed.get(k)) { pulse(x, y); playSound('mine'); } if (on) pressed.set(k, 1); else pressed.delete(k); return; }
    if (id === IDS.CONV_L || id === IDS.CONV_R) { const s = id === IDS.CONV_L ? -1 : 1, on = (o) => o.x + o.w > px && o.x < px + TILE_SIZE && Math.abs(o.y + o.h - py) < 5; for (const d of drops) if (on(d)) { d.vx = s * 3.4; } for (const m of mobs) if (!m.fly && !m.boss && on(m)) { m.vx += s * 1.6; } return; }
    if (id === IDS.SPRINKLER) { if (t % 20) return; for (let b = -3; b <= 3; b++) for (let a = -6; a <= 6; a++) { const q = getTile(x + a, y + b); if ((CROPS[q] && !CROPS[q].done || q === IDS.WHEAT_CROP) && Math.random() < 0.025) setTile(x + a, y + b, q === IDS.WHEAT_CROP ? IDS.WHEAT_RIPE : CROPS[q].ripe); } for (let k = 0; k < 4; k++) createParticle(px + 16, py + 8, '#8ad0ff', 0.7); return; }
    if (id === IDS.HARVESTER) { if (t % 100) return; const c = chestBy(x, y); let n = 0; for (let b = -3; b <= 3; b++) for (let a = -5; a <= 5; a++) { const q = getTile(x + a, y + b), w = q === IDS.WHEAT_RIPE, C = CROPS[q]; if (!w && !(C && C.done)) continue; const fruit = w ? IDS.WHEAT : C.fruit; if (c) { if (putIn(c, fruit, rnd(1, 3))) return; if (Math.random() < 0.4) putIn(c, w ? IDS.SEEDS : C.seed, 1); } else dropN(px + 8, py - 10, fruit, rnd(1, 3)); progress('harvest', fruit); setTile(x + a, y + b, w ? IDS.WHEAT_CROP : +Object.keys(CROPS).find(k => CROPS[k].ripe === q)); n++; } if (n) { playSound('mine'); if (currentChest) updateChestUI(); } return; }
    if (id === IDS.HOPPER) { if (t % 6) return; const c = chestBy(x, y); if (!c) return; for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; if (d.id === IDS.COIN || d.justThrown || Math.abs(d.x + 6 - px - 16) > 88 || Math.abs(d.y + 6 - py - 16) > 72) continue; const n = d.count > 0 ? d.count : 1, left = putIn(c, d.id, n, d.durability); if (!left) drops.splice(i, 1); else d.count = left; if (left < n) createParticle(px + 16, py, '#ffe2a0', 0.6); } if (currentChest) updateChestUI(); return; }
    if (id === IDS.DRILL) { if (t % 400) { if (t % 8 === 0) createParticle(px + 16, py + 30, '#8a92a4', 0.5); return; } const g = getTile(x, y + 1), c = chestBy(x, y); if (!c || ![IDS.STONE, IDS.MARBLE, IDS.GRANITE, IDS.DIRT, IDS.SANDSTONE, IDS.EBONSTONE, IDS.ASH].includes(g)) return; const r = Math.random(), deep = y > 200, out = r < 0.45 ? (g === IDS.DIRT ? IDS.DIRT : IDS.STONE) : r < 0.63 ? IDS.COAL_ORE : r < 0.8 ? IDS.IRON_ORE : r < 0.92 ? IDS.GOLD_ORE : deep && r > 0.97 ? IDS.DIAMOND : oneOf([IDS.RUBY, IDS.SAPPHIRE, IDS.EMERALD]); putIn(c, out, 1); playSound('mine'); if (currentChest) updateChestUI(); }
}

// ==== 節日 ====
const SEASON = (function () {
    const LIST = { xmas: { name: '聖誕節', icon: '🎄', mob: 'snowman', what: '下雪了。史萊姆戴著聖誕帽，雪人怪會掉禮物盒。合成表「家具」頁多了聖誕樹、花圈、燈串。' }, cny: { name: '過年', icon: '🧧', mob: 'nian', what: '年獸出沒，打倒牠會掉紅包和煙火。合成表多了大紅燈籠、春聯、鞭炮和湯圓。' }, moon: { name: '中秋節', icon: '🌕', mob: 'moonrabbit', what: '月亮特別圓。搗蛋的月兔會掉節日糖果。合成表多了玉兔燈和月餅。' }, spook: { name: '萬聖節', icon: '🎃', mob: 'pumpkinhead', what: '南瓜頭跑出來了。合成表多了幽靈燈。' } };
    // 手動切換節日只給作者測試用：網址是本機才有效。放上網站後玩家看不到選單，就算自己改瀏覽器存檔也不理，一律照日期。不要拿掉這個判斷
    const LOCAL_ONLY = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    let cached = null, at = 0; const KEY = 'adventure_season', mode = () => { if (!LOCAL_ONLY) return 'auto'; try { return localStorage.getItem(KEY) || 'auto'; } catch (_) { return 'auto'; } };
    function byDate(d) {
        const m = d.getMonth() + 1, a = d.getDate(); if ((m === 12 && a >= 15) || (m === 1 && a === 1)) return 'xmas'; if ((m === 10 && a >= 20) || (m === 11 && a <= 2)) return 'spook';
        try { const p = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(d), M = p.find(q => q.type === 'month').value, D = +p.find(q => q.type === 'day').value; if ((M === '12' && D >= 23) || (M === '1' && D <= 15)) return 'cny'; if (M === '8' && D >= 9 && D <= 17) return 'moon'; } catch (_) { } return null;
    }
    function now() { const t = Date.now(); if (at && t - at < 30000) return cached; at = t; const k = mode(); cached = k === 'off' ? null : k === 'auto' ? byDate(new Date()) : LIST[k] ? k : null; return cached; }
    return { LIST, LOCAL_ONLY, now, mode, byDate, set(k) { if (!LOCAL_ONLY) return; try { localStorage.setItem(KEY, k); } catch (_) { } at = 0; hud3(); if (isCraftingOpen) updateRecipeGrid(); } };
})();
const recipeInSeason = (r) => !r.season || r.season === SEASON.now();
function firework(x, y) { const c = [['#ff5a5a', '#ffd24a'], ['#5ab8f6', '#ffffff'], ['#6cf07a', '#ffe26a'], ['#ff8af0', '#ffffff']][rnd(0, 3)]; for (let k = 0; k < 46; k++) { createParticle(x, y, c[k % 2], 1.7); const p = particles[particles.length - 1], a = k / 46 * 6.283; p.vx = Math.cos(a) * (3 + (k % 3)); p.vy = Math.sin(a) * (3 + (k % 3)) - 1; } playSound('explode'); }

// 右鍵用道具、點機關
function useItem3(item, id, d) {
    const say = (t, c) => { spawnFloatText(player.x, player.y, t, c || '#ff9a5a'); return true; }; if (d.mount) { ride(d.mount); return true; }
    if (id === IDS.LIFE_FRUIT) { if (player.maxHp < MAX_LIFE) return say('血量上限到 10 才能吃!'); if (player.maxHp >= 15) return say('已經最高了!', '#999'); player.maxHp++; player.hp = Math.min(player.maxHp, player.hp + 1); takeOne(item); updateHealthUI(); playSound('magic'); return say('血量上限 +1（' + player.maxHp + '/15）', '#ffd24a'); }
    if (id === IDS.RED_PACK) { const n = rnd(60, 320); player.coins = (player.coins || 0) + n; takeOne(item); playSound('magic'); return say('恭喜發財! +' + n + ' 銅幣', '#ffd24a'); } if (id === IDS.FIREWORK) { takeOne(item); const x = player.x + 10 + rnd(-90, 90), y = player.y - rnd(150, 230); firework(x, y); progress('firework'); return true; } return false;
}
function touch3(id, tx, ty) {
    if (id === IDS.LEVER) { const n = pulse(tx, ty); playSound('mine'); if (!n) spawnFloatText(tx * TILE_SIZE, ty * TILE_SIZE, '沒有接到機關', '#ff9a5a'); return true; }
    if (id === IDS.GIFT) { setTile(tx, ty, IDS.AIR); const px = tx * TILE_SIZE, py = ty * TILE_SIZE; for (let k = 0; k < 20; k++) createParticle(px + 16, py + 16, k % 2 ? '#e0383c' : '#6cc458', 1.2); dropN(px, py, IDS.COIN, rnd(40, 120)); const g = oneOf([[IDS.DIAMOND, 2], [IDS.LIFE_CRYSTAL, 1], [IDS.GINGER, 3], [IDS.FALLEN_STAR, 3], [IDS.GOLD_BAR, 5], [IDS.BOMB, 5], [IDS.FEST_CANDY, 6]]); dropN(px, py, g[0], g[1]); playSound('magic'); progress('gift'); return true; }
    if (id === IDS.FIRECRACKER) { setTile(tx, ty, IDS.AIR); let k = 0; const iv = setInterval(() => { for (let q = 0; q < 6; q++) createParticle(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16 + k * 3, q % 2 ? '#ffd24a' : '#ff5a2a', 1); playSound('explode'); if (++k > 9) clearInterval(iv); }, 90); for (const m of mobs) if (mobCanBeHurt(m) && Math.hypot(m.x - tx * TILE_SIZE, m.y - ty * TILE_SIZE) < 160) { m.hp -= 25; m.vx = (m.x > tx * TILE_SIZE ? 1 : -1) * 9; } return true; }
    return false;
}
function play3Step() { // 每步
    const f = getTile(playerCenterTx(), Math.floor((player.y + player.h + 2) / TILE_SIZE)); if (player.grounded && (f === IDS.CONV_L || f === IDS.CONV_R)) { const s = (f === IDS.CONV_L ? -1 : 1) * 1.8; if (!bodyBlocked(player.x + s, player.y - 0.5)) player.x += s; }
    if (player.mount === 'slime' && player.vy > 2.5) for (const m of mobs) if (mobCanBeHurt(m) && rectIntersect(player, m) && player.y + player.h < m.y + m.h * 0.7) { const d = Math.round(12 * TIER().hp); m.hp -= d; spawnFloatText(m.x + m.w / 2, m.y, String(d), '#ffeb3b'); player.vy = -9; player.grounded = false; player.invincibleTimer = Math.max(player.invincibleTimer, 12); playSound('slime'); break; }
    if (frameCount % 31 === 1) hud3();
}
