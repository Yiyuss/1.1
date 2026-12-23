// 進度（CHG-0370）：目標、成就、統計，和手冊介面（I 背包裝備、J 目標）。
// PROG 整包存進世界存檔的 prog 欄位。加欄位要在 freshProg 補預設值，舊檔缺的會自動補上。
const freshProg = () => ({ tier: 0, maxTier: 0, bossTier: {}, gen: 0, quest: 0, count: {}, boss: {}, ach: {}, npcs: [], day: 1, rain: 0, blood: false, bloodWon: 0 });
let PROG = freshProg();
function loadProg(d) { PROG = Object.assign(freshProg(), d && typeof d === 'object' ? d : {}); if (!Array.isArray(PROG.npcs)) PROG.npcs = []; }
const tally = (k) => PROG.count[k] || 0;
// 遊戲各處回報：progress('mine', 方塊, 數量)
function progress(what, id, n) {
    const add = (k, v) => { PROG.count[k] = (PROG.count[k] || 0) + v; }; n = n || 1; add(what, n); if (id !== undefined) add(what + ':' + id, n);
    if (what === 'boss') PROG.boss[id] = (PROG.boss[id] || 0) + 1;
}
const made = (...ids) => ids.reduce((a, id) => a + tally('craft:' + id), 0), I_ = IDS;
const QUESTS = [
    { t: '砍 10 個原木', tip: '左鍵對著樹幹。砍斷下面，整棵都會倒', n: 10, v: () => tally('mine:' + I_.WOOD), r: 20, g: [[I_.TORCH, 5]] },
    { t: '做一個工作台', tip: '按 E 開合成，在「基礎」頁', v: () => made(I_.WORKBENCH), r: 20 },
    { t: '做一把石鎬', tip: '石頭用木鎬就挖得動。鐵礦要石鎬以上', v: () => made(I_.STONE_PICK), r: 30 },
    { t: '打開一個寶箱', tip: '地面有斜斜的洞口，下去就是洞穴。右鍵開箱', v: () => tally('chest'), r: 40, g: [[I_.HEALTH_POTION, 2]] },
    { t: '挖 15 個鐵礦', tip: '帶點橘色的石頭。3 個做 1 個鐵錠，要在熔爐旁', n: 15, v: () => tally('mine:' + I_.IRON_ORE), r: 60 },
    { t: '做一個鐵砧', tip: '5 個鐵錠，站在工作台旁邊做', v: () => made(I_.ANVIL), r: 60 },
    { t: '做一把鐵鎬', tip: '有鐵鎬才挖得動金、寶石和鑽石', v: () => made(I_.IRON_PICK), r: 80 },
    { t: '用掉一顆生命水晶', tip: '洞裡發紅光的水晶。挖下來拿在手上按右鍵', v: () => tally('life'), r: 80, g: [[I_.BIG_POTION, 1]] },
    { t: '穿上一件護甲', tip: '合成的「裝備」頁。拿在手上按右鍵就穿上', v: () => tally('equip'), r: 80 },
    { t: '打倒史萊姆王', tip: '20 凝膠＋3 金錠，在工作台做王冠，左鍵召喚', v: () => PROG.boss.kingslime || 0, r: 150 },
    { t: '讓一位村民搬進來', tip: '蓋房子：四面圍住、背景牆、門、燈、桌子、椅子。看手冊「村民」頁', v: () => PROG.npcs.length + tally('npc'), r: 150 },
    { t: '打倒巨眼', tip: '5 玻璃＋2 金礦做怪異眼球，左鍵召喚', v: () => PROG.boss.boss || 0, r: 250 },
    { t: '做一把鑽石鎬', tip: '鑽石在很深的地方。有鑽石鎬才挖得動獄石', v: () => made(I_.DIAMOND_PICK), r: 250 },
    { t: '打倒噬地蟲', tip: '腐化誘餌：20 黑檀石＋3 蜘蛛毒牙＋巨眼水晶體', v: () => PROG.boss.worm || 0, r: 400 },
    { t: '煉出 10 個獄石錠', tip: '最底層的地獄。4 個獄石＋1 個煤做一個', n: 10, v: () => made(I_.HELL_BAR), r: 400 },
    { t: '穿齊一整套獄石裝備', tip: '頭盔、胸甲、護腿。同一套再多 2 點防禦', v: () => wornSet() === 'hell' ? 1 : 0, r: 600 },
    { t: '打倒獄炎魔王', tip: '在地獄用獄火祭品。先存好補血藥', v: () => PROG.boss.lord || 0, r: 2000 },
    // 只能加在最後面
    { t: '完成 5 個每日委託', tip: '手冊的「委託」頁，每天三個', n: 5, v: () => tally('job'), r: 500 },
    { t: '打開 3 個上鎖的寶箱', tip: '地牢入口是地面上的藍色小塔。鑰匙在守衛身上', n: 3, v: () => tally('chest:' + I_.LOCKED_CHEST), r: 800 },
    { t: '讓五位村民都住下來', tip: '每人一間房。條件看手冊「村民」頁', n: 5, v: () => PROG.npcs.length, r: 1000 },
    { t: '換到困難世界', tip: '打倒獄炎魔王以後，手冊「世界」頁可以換。差在哪那邊有對照表', v: () => PROG.maxTier >= 1 ? 1 : 0, r: 1500 },
    { t: '煉出 5 個秘銀錠', tip: '困難世界的深處有藍綠色的礦，要獄石鎬', n: 5, v: () => made(I_.MITHRIL_BAR), r: 1500 },
    { t: '打倒 10 隻菁英怪', tip: '頭上有名字、比較大隻的就是。會掉靈魂碎片', n: 10, v: () => tally('elite'), r: 2000 },
    { t: '在困難世界打倒獄炎魔王', tip: '贏了就解鎖惡夢世界', v: () => bossBeaten('lord') >= 1 ? 1 : 0, r: 4000 },
    { t: '打倒虛空之主', tip: '惡夢世界的晚上用虛空之鑰', v: () => PROG.boss.void || 0, r: 10000 }
];
const ACHS = [
    ['第一滴血', '打倒 1 隻怪', () => tally('kill') >= 1], ['獵人', '打倒 100 隻怪', () => tally('kill') >= 100], ['千人斬', '打倒 1000 隻怪', () => tally('kill') >= 1000],
    ['伐木工', '砍 300 個原木', () => tally('mine:' + I_.WOOD) >= 300], ['礦工', '挖 2000 格', () => tally('mine') >= 2000], ['寶石收藏家', '紅、藍、綠寶石和鑽石都挖過', () => [I_.RUBY_ORE, I_.SAPPHIRE_ORE, I_.EMERALD_ORE, I_.DIAMOND_ORE].every(k => tally('mine:' + k) > 0)],
    ['尋寶人', '打開 10 個寶箱', () => tally('chest') >= 10], ['開箱狂', '打開 50 個寶箱', () => tally('chest') >= 50], ['十顆心', '血量上限升到 10', () => player.maxHp >= MAX_LIFE],
    ['登天', '到達天空島的高度', () => player.y < 42 * TILE_SIZE], ['地獄一遊', '走進最底層', () => player.y > WG.HELL * TILE_SIZE], ['釣手', '釣到 10 次', () => tally('fish') >= 10],
    ['建築師', '放 500 個方塊', () => tally('place') >= 500], ['有錢人', '身上有 5000 銅幣', () => player.coins >= 5000], ['村長', '3 位村民都搬進來', () => PROG.npcs.length >= 3],
    ['血月倖存', '撐過一次血月', () => PROG.bloodWon >= 1], ['打倒史萊姆王', '', () => PROG.boss.kingslime > 0], ['打倒巨眼', '', () => PROG.boss.boss > 0], ['打倒噬地蟲', '', () => PROG.boss.worm > 0], ['世界的主人', '打倒獄炎魔王', () => PROG.boss.lord > 0],
    // 只能加在最後面
    ['農夫', '收成 50 次', () => tally('harvest') >= 50], ['美食家', '吃過 6 種料理', () => [I_.PIE, I_.CAKE, I_.SALAD, I_.SUSHI, I_.PIZZA, I_.STEW].every(k => tally('eat:' + k) > 0)], ['室內設計師', '放過 15 種家具', () => Object.keys(PROG.count).filter(k => k.startsWith('place:') && +k.slice(6) >= 134 && +k.slice(6) <= 167).length >= 15],
    ['跑腿達人', '完成 20 個委託', () => tally('job') >= 20], ['地牢探險家', '打開 6 個上鎖的寶箱', () => tally('chest:' + I_.LOCKED_CHEST) >= 6], ['大建築師', '放 3000 個方塊', () => tally('place') >= 3000], ['飛起來了', '裝上雲之翼', () => hasAcc(I_.ACC_WINGS)],
    ['二週目', '進入困難世界', () => PROG.maxTier >= 1], ['惡夢開始', '進入惡夢世界', () => PROG.maxTier >= 2], ['菁英獵人', '打倒 50 隻菁英怪', () => tally('elite') >= 50], ['傳說', '打倒虛空之主', () => PROG.boss.void > 0], ['騎士', '騎過三種坐騎', () => ['slime', 'wolf', 'cart'].every(k => tally('ride:' + k) > 0)], ['過節', '打倒 10 隻節日怪', () => tally('fest') >= 10], ['十五顆心', '血量上限升到 15', () => player.maxHp >= 15]
];
let toastAt = 0;
function toast(head, text) { let el = document.getElementById('adv-toast'); if (!el) return; el.innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = head; b.textContent = text; el.append(a, b); el.style.display = 'block'; toastAt = Date.now(); setTimeout(() => { if (Date.now() - toastAt > 4400) el.style.display = 'none'; }, 4500); }
let trackShown = '';
function progressTick() {
    if (frameCount % 20) return; const q = QUESTS[PROG.quest];
    if (q && q.v() >= (q.n || 1)) {
        PROG.quest++; player.coins = (player.coins || 0) + q.r; let extra = ''; (q.g || []).forEach(g => { if (addToInventory(g[0], g[1])) extra += '、' + BLOCKS[g[0]].name + ' ×' + g[1]; else dropN(player.x, player.y, g[0], g[1]); });
        toast('目標完成：' + q.t, '獎勵 ' + q.r + ' 銅幣' + extra); playSound('magic'); updateUI(); BOOK.refresh();
    }
    for (let i = 0; i < ACHS.length; i++) if (!PROG.ach[i] && ACHS[i][2]()) { PROG.ach[i] = 1; toast('成就：' + ACHS[i][0], ACHS[i][1] || '做得好！'); playSound('magic'); BOOK.refresh(); break; }
    const now = QUESTS[PROG.quest], s = now ? '目標：' + now.t + (now.n ? '（' + Math.min(now.n, now.v()) + '/' + now.n + '）' : '') : '所有目標完成！'; if (s !== trackShown) { trackShown = s; const el = document.getElementById('quest-track'); if (el) { el.textContent = s; el.title = now ? now.tip : ''; } }
}

// ---- 手冊 ----
const BOOK = (function () {
    let open = false, tab = 'quest', body = null, box = null;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    function slotEl(item, click, label) {
        const d = el('div', 'slot'); if (item && item.id && item.count > 0 && BLOCKS[item.id]) {
            const b = BLOCKS[item.id], c = el('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); if (b.icon) g.drawImage(b.icon, 0, 0); else { g.fillStyle = b.color || '#fff'; g.fillRect(4, 4, 24, 24); } d.appendChild(c); if (item.count > 1) d.appendChild(el('span', 'count', item.count));
            if (b.durability && item.durability !== undefined) { const w = el('div', 'dura'), k = item.durability / b.durability; w.style.width = Math.max(4, k * 100) + '%'; w.style.background = k > 0.5 ? '#6fce3f' : k > 0.25 ? '#f6c93a' : '#e6404a'; d.appendChild(w); }
            d.title = b.name + (b.defense ? '　防禦 ' + b.defense : '') + (b.damage ? '　傷害 ' + b.damage : '') + (b.desc ? '\n' + b.desc : '');
        } else if (label) d.appendChild(el('span', 'ghost', label)); d.onclick = click; return d;
    }
    const pages = {
        quest() { QUESTS.forEach((q, i) => { if (i > PROG.quest + 2) return; const done = i < PROG.quest, now = i === PROG.quest, r = el('div', 'bk-row' + (done ? ' done' : now ? ' now' : '')); r.append(el('b', '', (done ? '✔ ' : now ? '▶ ' : '　') + q.t + (now && q.n ? '（' + Math.min(q.n, q.v()) + '/' + q.n + '）' : '')), el('span', '', now ? q.tip : done ? '' : '之後的目標')); if (now) r.append(el('i', '', '獎勵 ' + q.r + ' 銅幣' + (q.g || []).map(g => '、' + BLOCKS[g[0]].name + ' ×' + g[1]).join(''))); body.appendChild(r); if (now) setTimeout(() => r.scrollIntoView({ block: 'center' }), 0); }); if (!QUESTS[PROG.quest]) body.prepend(el('div', 'bk-row now', '所有目標都完成了。接下來是你的世界。')); },
        bag() {
            ensureGear(); const top = el('div', 'bk-gear'); GEAR_SLOTS.forEach(s => top.appendChild(slotEl({ id: player.equip[s[0]], count: player.equip[s[0]] ? 1 : 0 }, () => unequip(s[0]), s[1])));
            const st = wornSet(), info = el('div', 'bk-stat'); info.append(el('b', '', '防禦 ' + totalDefense() + (st ? '　' + SET_NAME[st] + '套裝 +2' : '')), el('span', '', '每次受傷減少 ' + Math.round(totalDefense() / 3) + ' 點。點一下就脫下來')); top.appendChild(info); body.appendChild(top);
            const h = el('div', 'bk-head'); h.append(el('b', '', '背包'), el('span', '', '點一下，跟下面選到的那格交換')); const so = el('button', '', '整理'); so.onclick = sortBag; h.appendChild(so); body.appendChild(h);
            const g = el('div', 'bk-grid'); player.inventory.slice(HOTBAR_SLOTS).forEach((it) => g.appendChild(slotEl(it, () => { const a = player.inventory[player.hotbarSlot], t = { id: a.id, count: a.count, durability: a.durability }; if (!slotIsEmpty(it) && a.id === it.id && !BLOCKS[a.id].durability) moveInto([a], it); else { a.id = it.id; a.count = it.count; a.durability = it.durability; it.id = t.id; it.count = t.count; it.durability = t.durability; } updateUI(); pages_refresh(); }))); body.appendChild(g);
        },
        job() { jobPage(body, el); },
        world() { worldPage(body, el); },
        npc() { NPC.page(body, el); },
        ach() { const g = el('div', 'bk-ach'); ACHS.forEach((a, i) => { const r = el('div', PROG.ach[i] ? 'got' : ''); r.append(el('b', '', (PROG.ach[i] ? '★ ' : '☆ ') + a[0]), el('span', '', a[1])); g.appendChild(r); }); body.appendChild(g); }
    };
    function pages_refresh() { if (!open || !body) return; const y = body.scrollTop; body.innerHTML = ''; pages[tab](); body.scrollTop = y; box.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab)); }
    function show(t) { if (!box) { box = document.getElementById('adv-book'); body = document.getElementById('adv-book-body'); box.querySelectorAll('.tab').forEach(k => { k.onclick = () => { tab = k.dataset.tab; pages_refresh(); }; }); document.getElementById('adv-book-close').onclick = () => show(tab); } if (open && tab === t) open = false; else { open = true; tab = t; } box.style.display = open ? 'flex' : 'none'; if (open && isCraftingOpen) toggleCrafting(); pages_refresh(); }
    return { show, refresh: pages_refresh, isOpen: () => open, close() { if (open) show(tab); } };
})();
