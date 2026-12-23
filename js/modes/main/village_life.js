// 冒險村莊第三批：傳送點、新地圖、菜園、捕蟲、每日委託、雜貨攤、佈置小屋、溫泉、地圖和圖鑑。
// 錢用「村莊票」，只在村莊裡用，跟主遊戲金幣無關。進度在 village.js 的同一份存檔。
(function () {
    const A = window.VillageArt, D = window.VillageData, V = window.VillageMaps, AREAS = V.AREAS, P = window.VillagePeople;
    const CROPS = { radish: { name: '小蘿蔔', art: 'c_radish', item: 'radish', min: 10, price: 2, n: 3 }, tomato: { name: '番茄', art: 'c_tomato', item: 'tomato', min: 60, price: 4, n: 3 }, berry: { name: '草莓', art: 'c_berry', item: 'strawberry', min: 240, price: 7, n: 4 }, pumpkin: { name: '南瓜', art: 'c_pumpkin', item: 'squash', min: 720, price: 10, n: 3 } };
    // 名稱、賣給雜貨攤幾張票
    const ITEMS = { wild: ['野花', 1], cone: ['松果', 1], shroom: ['小蘑菇', 1], pebble: ['漂亮石頭', 1], shell: ['貝殼', 1], starfish: ['海星', 2], seaglass: ['海玻璃', 2], acorn: ['橡實', 1], herb: ['香草', 1], snowberry: ['雪莓', 2], crystal: ['冰晶', 2], radish: ['小蘿蔔', 2], tomato: ['番茄', 3], strawberry: ['草莓', 4], squash: ['南瓜', 7] };
    for (const k in ITEMS) if (!D.FORAGE[k]) D.FORAGE[k] = ITEMS[k][0];
    const FROM = { shell: 'beach', starfish: 'beach', seaglass: 'beach', acorn: 'forest', herb: 'forest', snowberry: 'snow', crystal: 'snow' };
    const BUGS = [
        { id: 'white', name: '白粉蝶', maps: ['outdoor', 'farm'], w: 5 }, { id: 'lady', name: '瓢蟲', maps: ['outdoor', 'farm'], w: 4 }, { id: 'dragon', name: '蜻蜓', maps: ['outdoor', 'forest', 'farm'], w: 3 }, { id: 'swallow', name: '鳳蝶', maps: ['forest'], w: 3, day: 1 },
        { id: 'firefly', name: '螢火蟲', maps: ['forest', 'farm'], w: 6, night: 1 }, { id: 'beetle', name: '獨角仙', maps: ['forest'], w: 3, night: 1 }, { id: 'crab', name: '寄居蟹', maps: ['beach'], w: 6 }, { id: 'moth', name: '雪蛾', maps: ['snow'], w: 5 }
    ];
    D.FISH.forEach(f => { f.maps = f.maps || ['outdoor', 'farm']; });
    D.FISH.push({ id: 'ayu', name: '香魚', w: 26, min: 12, max: 26, hard: 1, maps: ['forest'] }, { id: 'trout', name: '鱒魚', w: 14, min: 24, max: 50, hard: 2, maps: ['forest'] }, { id: 'aji', name: '竹筴魚', w: 26, min: 14, max: 32, hard: 1, maps: ['beach'] }, { id: 'clown', name: '小丑魚', w: 14, min: 6, max: 11, hard: 2, maps: ['beach'] }, { id: 'puffer', name: '河豚', w: 10, min: 15, max: 38, hard: 2, maps: ['beach'] }, { id: 'flat', name: '比目魚', w: 7, min: 30, max: 72, hard: 3, maps: ['beach'] }, { id: 'ice', name: '冰魚', w: 26, min: 8, max: 18, hard: 2, maps: ['snow'] });
    D.FISH.find(f => f.id === 'twig').maps = ['outdoor', 'farm', 'forest', 'beach', 'snow'];
    // 家具：圖鍵或 village_art 的圖名、寬高、票價。rug 可以踩，其他會擋路
    const SHOP = [
        ['bed', '床', 'f_bed_front', 112, 119, 24], ['table', '小圓桌', 'f_round_table1', 60, 70, 10], ['chair', '木椅', 'f_chair_front', 34, 62, 5], ['plant', '盆栽', 'f_potted_plant', 49, 68, 6], ['lamp', '小檯燈', 'f_lamp_small', 45, 75, 8], ['stool', '方凳', 'f_small_chair', 62, 55, 6], ['tea', '矮圓桌', 'f_round_table2', 50, 51, 8],
        ['sofa1', '單人沙發', 'f_sofa_front', 60, 72, 12], ['sofa2', '雙人沙發', 'f_loveseat_front', 86, 64, 18], ['sofaset', '茶几沙發組', 'f_big_sofa', 92, 96, 28], ['drawer', '抽屜櫃', 'f_storage_cabinet2', 75, 88, 14], ['wardrobe', '衣櫃', 'f_wardrobe1', 64, 108, 18], ['shelf', '矮書櫃', 'f_bookcase', 110, 128, 24], ['bigshelf', '大書櫃', 'f_big_bookcase', 112, 132, 30], ['tv', '電視櫃', 'f_tv_table', 94, 77, 30], ['floorlamp', '立燈', 'f_big_lamp', 55, 82, 16],
        ['vase', '花瓶', '@vase', 32, 48, 8], ['pancakes', '鬆餅擺飾', '@pancake', 44, 36, 10], ['scope', '望遠鏡', '@scope', 60, 80, 32], ['music', '譜架', '@stand', 44, 68, 16], ['pumpkinlamp', '南瓜燈', '@pumpkin', 36, 36, 12], ['paperlamp', '紙燈籠', '@paperlan', 28, 52, 10],
        ['rugR', '紅地毯', '#b5534b,#f1e2c4', 220, 130, 10], ['rugB', '藍地毯', '#4a5fa8,#d9e2f7', 220, 130, 10], ['rugG', '綠地毯', '#6f9a5a,#eef2d8', 220, 130, 10]
    ].map(a => ({ id: a[0], name: a[1], img: a[2], w: a[3], h: a[4], price: a[5], rug: a[2][0] === '#' }));
    const WALLS = { cream: '米色', blue: '深藍', green: '淺綠', pink: '粉色', wood: '木板' };

    function create(v) {
        const { S, write, toast, sfx, el, env, obj, note } = v, player = env.player, M = env.MapSystem, today = v.today, esc = v.esc;
        S.tk = Math.max(0, Math.min(9999, +S.tk || 0)); S.seen = obj(S.seen); S.seen.outdoor = 1; S.seed = obj(S.seed); S.bug = obj(S.bug); S.own = obj(S.own); S.found = obj(S.found); S.wall = WALLS[S.wall] ? S.wall : 'cream';
        S.plots = Array.isArray(S.plots) ? S.plots.slice(0, 12) : []; while (S.plots.length < 12) S.plots.push(null); S.plots = S.plots.map(p => p && CROPS[p.c] ? { c: p.c, t: +p.t || 0 } : null);
        S.room = (Array.isArray(S.room) ? S.room : []).filter(r => r && SHOP.some(s => s.id === r.id) && isFinite(r.x) && isFinite(r.y)).slice(0, 60);
        if (!S.starter) { S.starter = 1; S.seed.radish = (+S.seed.radish || 0) + 4; S.tk += 10; for (const k of ['bed', 'table', 'chair']) S.own[k] = 1; S.room = [{ id: 'bed', x: 780, y: 90 }, { id: 'table', x: 300, y: 260 }, { id: 'chair', x: 250, y: 268 }]; }
        const art = A.img, cur = () => M.current, isArea = (m) => !!AREAS[m], isOut = (m) => m === 'outdoor' || !!AREAS[m];
        const bag = (k) => +S.bag[k] || 0, give = (k, n) => { S.bag[k] = Math.max(0, Math.min(99, bag(k) + n)); if (n > 0) S.found[k] = 1; };
        const shopImg = (s) => s.rug ? rugImg(s) : s.img[0] === '@' ? art(s.img.slice(1)) : env.getImage(s.img);
        const rugs = {}; function rugImg(s) { if (rugs[s.id]) return rugs[s.id]; const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const [a, b] = s.img.split(','); A.rug(c.getContext('2d'), 0, 6, s.w, s.h - 12, a, b); const i = new Image(); i.src = c.toDataURL(); return rugs[s.id] = i; }

        // ===== 地圖 =====
        function grid(m, key) { const a = AREAS[key]; m.width = Math.floor(a.w / 48); m.height = Math.floor(a.h / 48); m.data = []; m.materialData = []; for (let y = 0; y < m.height; y++) m.data[y] = new Array(m.width).fill(0); }
        const rngOf = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        const segD = (x, y, r) => { const dx = r[2] - r[0], dy = r[3] - r[1], t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (y - r[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - r[0] - dx * t, y - r[1] - dy * t) - r[4]; };
        function loadArea(key, deco, add) {
            const a = AREAS[key];
            for (const d of a.deco) { const e = deco(d[0], d[1], d[2], d[3], d[4]); e.fixed = 1; if (d[5]) e.light = d[5]; }
            // 水邊的隱形擋板：一排一排併起來
            for (let y = 0; y < a.h; y += 40) { let s = -1; for (let x = 0; x <= a.w; x += 24) { const wet = x < a.w && a.water(x + 12, y + 20) < .93 && !(a.dry || []).some(q => x + 24 > q[0] && x < q[0] + q[2] && y + 40 > q[1] && y < q[1] + q[3]); if (wet && s < 0) s = x; if (!wet && s >= 0) { add('block', s, y, x - s, 40, { solid: true, col: { x: 0, y: 0, w: x - s, h: 40 } }); s = -1; } } }
            if (a.fish) add('spot', a.fish[0] - 30, a.fish[1] - 30, 60, 60, { spot: 'pond' });
            // 樹：固定亂數，避開路、水、留空的地方
            const r = rngOf(a.seed), [kind, w, h, n] = a.tree, im = kind === 'tree' ? env.getImage('main_tree') : art(kind), put = [];
            for (let i = 0, t = 0; i < n && t < 3000; t++) { const x = Math.floor(r() * (a.w - w)), y = Math.floor((a.band ? a.band[0] : 0) + r() * ((a.band ? a.band[1] : a.h) - h)), fx = x + w / 2, fy = y + h - 12; if (a.water(fx, fy) < (a.bank || 1.25) || a.roads.some(q => segD(fx, fy, q) < 46) || a.keep.some(k => x + w > k[0] && x < k[0] + k[2] && fy > k[1] && y < k[1] + k[3]) || a.spots.some(q => Math.abs(q[0] - fx) < 70 && Math.abs(q[1] - fy) < 60) || put.some(q => Math.hypot(q[0] - fx, (q[1] - fy) * 1.4) < 105)) continue; put.push([fx, fy]); add('deco', x, y, w, h, { img: im, domId: 'v-tr' + i, artName: 'tree', solid: true, col: { x: w / 2 - 15, y: h - 30, w: 30, h: 20 }, fixed: 1 }); i++; }
            // 空屋：還沒有人搬來的位置
            for (const s of a.slots) { const who = P.on().find(p => p.slot === s.id), e = deco(who ? 'myhouse' : 'vacant' + s.roof, s.x, s.y, 90, null, 'slot-' + s.id); e.fixed = 1; if (who) e.light = [[130, 170, 120]]; else deco('plaque', s.x + (s.small ? -46 : 270), s.y + 180, 8, 'vacant', 'plq-' + s.id).fixed = 1; }
            if (a.home) { const e = deco('myhouse', a.home[0], a.home[1], 90, null, 'myhouse'); e.fixed = 1; e.light = [[130, 170, 130]]; e.door = { x: a.home[0] + 104, y: a.home[1] + 216, w: 52, h: 34, target: 'my_home', returnX: a.home[0] + 106, returnY: a.home[1] + 226 }; }
            if (a.plots) S.plots.forEach((p, i) => { const q = a.plots, x = q.x + (i % 4) * q.dx, y = q.y + Math.floor(i / 4) * q.dy; add('spot', x, y, q.w, q.h, { spot: 'plot' + i, flat: 1 }); crop(i, add); });
            const f = daily(key); for (const o of f) if (!S.day.took.includes(o.id)) add('pick', o.x, o.y, 32, 32, { img: art(o.kind), domId: 'v-' + o.id, forage: o, label: ITEMS[o.kind][0] });
        }
        function onLoad(map, deco, add) {
            if (AREAS[map]) loadArea(map, deco, add);
            for (const p of V.PORTALS) if (p.map === map) { const i = art('portal'), e = add('deco', p.x - 48, p.y - 60, i.artW, i.artH, { img: i, artName: 'portal', domId: 'v-po-' + p.to, portal: p, drawAfterOffset: -60, light: [[48, 46, 110]] }); e.fixed = 0; }
            for (const p of P.on()) { const at = P.slotOf(p); if (at.map === map) add(isOut(map) ? 'npc' : 'npc_indoor', at.x, at.y, (p.size || [52, 60])[0], (p.size || [52, 60])[1], { npcType: p.id, domId: 'main-npc-' + p.id, layerId: 'npc', spriteSheet: null, spriteFrame: 0, people: 1 }); }
            if (map === 'my_home') { S.room.forEach((r, i) => { const s = SHOP.find(q => q.id === r.id), ch = s.rug ? 0 : Math.min(s.h, Math.max(24, Math.round(s.h * .5))); add('deco', r.x, r.y, s.w, s.h, { img: shopImg(s), domId: 'v-rm' + i, room: i, solid: !s.rug, col: { x: 2, y: s.h - ch, w: s.w - 4, h: ch - 2 }, drawAfterOffset: s.rug ? -2000 : 0 }); }); }
            bugs = []; if (isOut(map)) for (let i = 0; i < 4; i++) spawn(add, i); armed = false; bar();
        }
        function daily(key) { const a = AREAS[key]; let s = a.seed; for (const c of today()) s = (s * 31 + c.charCodeAt(0)) >>> 0; return a.spots.map((q, i) => [q, Math.imul(s ^ (i * 2654435761), 1597334677) >>> 0]).sort((x, y) => x[1] - y[1]).slice(0, 7).map((q, i) => ({ id: key + i, kind: a.forage[(i + s) % a.forage.length], x: q[0][0], y: q[0][1] })); }
        // 村莊委託板、攤位以外的看一看
        const TEXT = { fire: '營火燒得很旺，坐在旁邊暖烘烘的。', castle: '不知道是誰堆的沙堡，旗子插得很直。', crow: '稻草人很認真地站著。好像還偷偷戴了一頂新帽子。', mail: '信箱裡有一張紙條：「歡迎搬進來！菜園的種子放在你的背包裡了。」', snowman: '兩個雪人站在一起，看起來感情很好。', vacant: '牌子上寫著：「空屋。等待新鄰居搬進來。」' };

        // ===== 傳送 =====
        let armed = false, fade = null;
        function travel(p) { if (fade) return; armed = false; player.targetX = null; go(p.to, p.at[0], p.at[1]); }
        function go(map, x, y) {
            if (fade) return; fade = el('v-fade', ''); void fade.offsetWidth; fade.classList.add('on'); sfx('level_up2');
            setTimeout(() => { try { M.load(map); player.x = x; player.y = y; player.targetX = null; const first = !S.seen[map]; S.seen[map] = 1; write(); toast((first ? '第一次來到' : '') + V.names[map]); } finally { setTimeout(() => { if (fade) { fade.classList.remove('on'); const f = fade; setTimeout(() => { f.remove(); if (fade === f) fade = null; }, 260); } }, 120); } }, 240);
        }

        // ===== 菜園 =====
        const grown = (p) => p && p.t ? Math.min(1, (Date.now() - p.t) / (CROPS[p.c].min * 60000)) : 0;
        const stage = (p) => { const g = grown(p); return !p.t ? 'sprout' : g >= 1 ? CROPS[p.c].art : g > .45 ? 'leafy' : 'sprout'; };
        function crop(i, add) { const p = S.plots[i], q = AREAS.farm.plots; if (!p) return; const n = stage(p), im = art(n); add('deco', q.x + (i % 4) * q.dx + (q.w - im.artW) / 2, q.y + Math.floor(i / 4) * q.dy + q.h - im.artH - 12, im.artW, im.artH, { img: im, domId: 'v-crop' + i, artName: 'crop', crop: i, stage: n }); }
        const left = (p) => { const m = Math.ceil(CROPS[p.c].min * (1 - grown(p))); return m >= 60 ? Math.floor(m / 60) + ' 小時' + (m % 60 ? ' ' + m % 60 + ' 分' : '') : m + ' 分鐘'; };
        function plot(i) {
            const p = S.plots[i];
            if (!p) { const have = Object.keys(CROPS).filter(k => S.seed[k] > 0); if (!have.length) return note('空空的田。種子可以跟雜貨攤買。'); return panel('要種什麼？', have.map(k => btn('seed:' + i + ':' + k, `${pic(CROPS[k].item)}<b>${CROPS[k].name}</b><small>種子 ${S.seed[k]}　${CROPS[k].min >= 60 ? CROPS[k].min / 60 + ' 小時' : CROPS[k].min + ' 分鐘'}成熟</small>`)).join('')); }
            if (!p.t) { p.t = Date.now(); write(); sfx('collect_exp'); toast('澆水了，' + CROPS[p.c].name + '開始長大'); return; }
            if (grown(p) < 1) return toast(CROPS[p.c].name + '還要 ' + left(p));
            const c = CROPS[p.c]; give(c.item, c.n); S.plots[i] = null; S.grew = (+S.grew || 0) + 1; write(); sfx('level_up2'); v.reload(); toast('收成 ' + c.name + ' ×' + c.n);
        }

        // ===== 捕蟲 =====
        let bugs = []; let adder = null;
        function spawn(add, i) {
            adder = add; const m = cur(), night = v.isNight(), pool = BUGS.filter(b => b.maps.includes(m) && (!b.night || night) && (!b.day || !night)); if (!pool.length) return; let r = Math.random() * pool.reduce((a, b) => a + b.w, 0), b = pool[0]; for (const q of pool) if ((r -= q.w) <= 0) { b = q; break; }
            const W = M.width * 48, H = M.height * 48, a = AREAS[m]; let x = 0, y = 0; for (let t = 0; t < 40; t++) { x = 200 + Math.random() * (W - 400); y = 260 + Math.random() * (H - 460); if ((!a || a.water(x, y) > 1.3) && Math.hypot(x - player.x, y - player.y) > 330 && !M.entities.some(e => e.solid && x > e.x - 20 && x < e.x + e.width + 20 && y > e.y - 20 && y < e.y + e.height + 20)) break; }
            const im = art('bug_' + b.id), e = add('bug', x, y, im.artW, im.artH, { img: im, domId: 'v-bug' + i, bug: b, slot: i, hx: x, hy: y, run: 0, tired: 0, ph: Math.random() * 6 }); if (b.id === 'firefly') e.light = [[12, 14, 46, .8]]; bugs.push(e);
        }
        function catchBug(e) { const r = S.bug[e.bug.id] = (+S.bug[e.bug.id] || 0) + 1; v.gone(e); bugs = bugs.filter(b => b !== e); write(); toast((r === 1 ? '第一次抓到' : '抓到') + e.bug.name + '！看一看就放牠走了'); setTimeout(() => { if (adder && isOut(cur()) && bugs.length < 4 && !gonePlace) spawn(adder, e.slot); }, 9000); }
        let gonePlace = false;
        function moveBugs() {
            for (const e of bugs) {
                const cx = e.x + e.width / 2, cy = e.y + e.height / 2, dx = cx - player.x - 24, dy = cy - player.y - 40, d = Math.hypot(dx, dy) || 1; e.ph += .05;
                if (e.tired > 0) e.tired--; else if (e.run > 0) { e.run--; e.hx += e.vx; e.hy += e.vy; if (!e.run) e.tired = 80; } else if (d < 95) { const a = Math.atan2(dy, dx) + (Math.random() - .5) * 1.2, s = e.bug.id === 'crab' || e.bug.id === 'beetle' ? 3 : 4.6; e.run = 24; e.vx = Math.cos(a) * s; e.vy = Math.sin(a) * s; }
                e.hx = Math.max(60, Math.min(M.width * 48 - 90, e.hx)); e.hy = Math.max(120, Math.min(M.height * 48 - 120, e.hy)); const low = e.bug.id === 'crab' || e.bug.id === 'beetle' || e.bug.id === 'lady', k = e.tired > 0 ? .3 : 1; e.x = e.hx + Math.sin(e.ph) * (low ? 6 : 22) * k; e.y = e.hy + Math.sin(e.ph * 1.7) * (low ? 2 : 14) * k;
            }
        }

        // ===== 小面板 =====
        let box = null, acts = null; const pic = (k) => { const i = art(k); return `<img src="${i.src}" width="${i.artW}" height="${i.artH}" alt="">`; };
        const btn = (a, html, dis) => `<button class="l-item" data-a="${a}" ${dis ? 'disabled' : ''}>${html}</button>`;
        function panel(title, html, foot) { const keep = box && box.dataset.t === title ? box.querySelector('.l-body').scrollTop : 0; close(); player.targetX = null; box = el('v-book', `<div class="v-panel l-panel"><header><h2>${title}</h2><span class="l-tk">村莊票 ${S.tk}</span><button class="v-x">×</button></header>${foot || ''}<section class="l-body l-grid">${html}</section></div>`); box.dataset.t = title; box.querySelector('.l-body').scrollTop = keep; box.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a); else if (e.target === box || e.target.closest('.v-x')) close(); }); }
        function close() { if (box) box.remove(); box = null; }
        function act(s) {
            const [a, x, y] = s.split(':'); v.click();
            if (a === 'seed') { if (!(S.seed[y] > 0) || S.plots[+x]) return; S.seed[y]--; S.plots[+x] = { c: y, t: 0 }; write(); close(); v.reload(); toast('種下' + CROPS[y].name + '，再按一次澆水'); }
            else if (a === 'tab') shop(x); else if (a === 'buyseed') { const c = CROPS[x]; if (S.tk < c.price) return; S.tk -= c.price; S.seed[x] = (+S.seed[x] || 0) + 1; write(); shop('seed'); }
            else if (a === 'buyfur') { const f = SHOP.find(q => q.id === x); if (!f || S.tk < f.price || (+S.own[x] || 0) >= 9) return; S.tk -= f.price; S.own[x] = (+S.own[x] || 0) + 1; write(); shop('fur'); }
            else if (a === 'sell') { if (bag(x) < 1) return; give(x, -1); S.tk = Math.min(9999, S.tk + ITEMS[x][1]); write(); shop('sell'); }
            else if (a === 'req') { const r = requests()[+x]; if (!r || S.day.req.includes(+x) || bag(r.k) < r.n) return; give(r.k, -r.n); S.day.req.push(+x); S.tk = Math.min(9999, S.tk + r.pay); S.helped = (+S.helped || 0) + 1; write(); sfx('level_up2'); board(); }
            else if (a === 'go') { v.closeBook(); const at = { outdoor: [1896, 1290], forest: [2290, 730], beach: [270, 510], farm: [1256, 230], snow: [1256, 1180] }[x]; if (S.seen[x] && x !== cur()) go(x, at[0], at[1]); }
        }
        // ===== 每日委託 =====
        function requests() {
            let s = 99; for (const c of today()) s = (s * 33 + c.charCodeAt(0)) >>> 0; if (!S.day.pool) { S.day.pool = Object.keys(ITEMS).filter(k => FROM[k] ? S.seen[FROM[k]] : ['radish', 'tomato'].includes(k) ? S.seen.farm : ['wild', 'cone', 'shroom', 'pebble'].includes(k)); write(); }
            const L = S.day.pool.filter(k => ITEMS[k]), out = []; for (let i = 0; i < 3 && L.length; i++) { s = Math.imul(s ^ (s >>> 13), 1597334677) >>> 0; const k = L.splice(s % L.length, 1)[0], n = 2 + (s >>> 8) % 2; out.push({ k, n, pay: 3 + n * ITEMS[k][1] * 2 }); } return out;
        }
        const WHY = ['想拿來佈置窗台。', '最近在做小東西，剛好缺這個。', '想寄給遠方的朋友看看。'];
        function board() { if (!Array.isArray(S.day.req)) S.day.req = []; panel('今天的委託', requests().map((r, i) => { const done = S.day.req.includes(i), ok = bag(r.k) >= r.n; return btn('req:' + i, `${pic(r.k)}<b>${ITEMS[r.k][0]} ×${r.n}</b><small>${WHY[i]}<br>${done ? '已經送到了，謝謝！' : '身上有 ' + bag(r.k) + '　給 ' + r.pay + ' 張票'}</small><em>${done ? '完成' : ok ? '交給他' : '還不夠'}</em>`, done || !ok); }).join('') + `<p class="l-tip">每天換三張，由村民匿名貼的。村莊票可以在東邊的雜貨攤買種子和家具。<br>主屋：找伊鬱報到。西北：小鐘亭。西南：池塘。南邊：活動室、鬆餅屋。<br>發光的傳送點：西邊到森林、東邊到海邊、南邊到田園小院。<br>${esc(D.NOTE)}</p>`); }
        // ===== 雜貨攤 =====
        function shop(tab) {
            const T = { seed: '種子', fur: '家具', sell: '賣東西' }, bar = `<nav>${Object.keys(T).map(k => `<button data-a="tab:${k}" class="${k === tab ? 'on' : ''}">${T[k]}</button>`).join('')}</nav>`;
            panel('雜貨攤', tab === 'seed' ? Object.keys(CROPS).map(k => btn('buyseed:' + k, `${pic(CROPS[k].item)}<b>${CROPS[k].name}種子</b><small>身上 ${+S.seed[k] || 0}　收成 ${CROPS[k].n} 個</small><em>${CROPS[k].price} 票</em>`, S.tk < CROPS[k].price)).join('') : tab === 'fur' ? SHOP.map(f => btn('buyfur:' + f.id, `<span class="l-pic"><img src="${shopImg(f).src}" alt=""></span><b>${f.name}</b><small>已經有 ${+S.own[f.id] || 0} 個</small><em>${f.price} 票</em>`, S.tk < f.price)).join('') : (Object.keys(ITEMS).filter(k => bag(k) > 0).map(k => btn('sell:' + k, `${pic(k)}<b>${ITEMS[k][0]}</b><small>身上 ${bag(k)}</small><em>賣 ${ITEMS[k][1]} 票</em>`)).join('') || '<p class="l-tip">身上沒有東西可以賣。去撿一些或種一些吧。</p>'), bar);
        }

        // ===== 佈置小屋 =====
        let deco = false, pickId = null, barEl = null;
        const free = (id) => (+S.own[id] || 0) - S.room.filter(r => r.id === id).length;
        function bar() {
            if (barEl) { barEl.remove(); barEl = null; } if (cur() !== 'my_home') { deco = false; return; }
            barEl = el('l-bar' + (deco ? ' open' : ''), deco ? `<div class="l-list">${SHOP.filter(f => S.own[f.id] > 0).map(f => `<button data-f="${f.id}" class="${pickId === f.id ? 'on' : ''}" ${free(f.id) < 1 ? 'disabled' : ''}><img src="${shopImg(f).src}" alt=""><span>${f.name} ${free(f.id)}</span></button>`).join('')}</div><div class="l-row"><span>${pickId ? '點地板放下' : '選一樣，再點地板放下。點家具收起來。'}</span>${Object.keys(WALLS).map(k => `<button data-w="${k}" class="${S.wall === k ? 'on' : ''}">${WALLS[k]}</button>`).join('')}<button data-done="1" class="ok">完成</button></div>` : '<button data-start="1" class="ok">佈置小屋</button>');
            barEl.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b || b.disabled) return; v.click(); if (b.dataset.start) deco = true; else if (b.dataset.done) { deco = false; pickId = null; player.x = 456; player.y = 560; } else if (b.dataset.w) { S.wall = b.dataset.w; write(); v.redrawRoom(); } else if (b.dataset.f) pickId = pickId === b.dataset.f ? null : b.dataset.f; bar(); });
        }
        function decoClick(x, y) {
            if (!deco) return false; player.targetX = null;
            if (pickId && free(pickId) > 0) {
                const s = SHOP.find(q => q.id === pickId), X = Math.round(Math.max(50, Math.min(910 - s.w, x - s.w / 2)) / 6) * 6, Y = Math.round(Math.max(s.rug ? 54 : 48 - Math.min(30, s.h * .4), Math.min(666 - s.h, y - s.h / 2)) / 6) * 6;
                if (!s.rug && X + s.w > 380 && X < 580 && Y + s.h > 540) { toast('門口要留給人走'); return true; } if (S.room.length >= 60) { toast('放不下了'); return true; }
                S.room.push({ id: pickId, x: X, y: Y }); if (free(pickId) < 1) pickId = null; write(); sfx('collect_exp'); v.reload(); return true;
            }
            const hit = M.entities.filter(e => e.room !== undefined && x >= e.x && x <= e.x + e.width && y >= e.y && y <= e.y + e.height).sort((a, b) => (b.drawAfterOffset || 0) + b.y + b.height - (a.drawAfterOffset || 0) - a.y - a.height)[0];
            if (hit) { S.room.splice(hit.room, 1); write(); sfx('button_click2'); v.reload(); } return true;
        }

        // ===== 溫泉 =====
        function spring() { const first = S.day.spa !== 1; S.day.spa = 1; if (first) S.tk += 2; write(); const b = el('v-book l-spa', '<div class="l-steam"></div><div class="l-spatext">泡在溫泉裡，暖呼呼的……<br><small>' + (first ? '泡完精神很好，在口袋裡發現 2 張村莊票。' : '今天已經泡過一次了，再泡一下也很舒服。') + '</small><br><button class="dialogue-btn">起來</button></div>'); box = b; b.dataset.t = 'spa'; b.querySelector('button').onclick = close; }

        // ===== 互動入口 =====
        function look(s) {
            if (s.startsWith('plot')) { plot(+s.slice(4)); return true; } if (s === 'stall') { shop('seed'); return true; } if (s === 'spring') { spring(); return true; }
            if (TEXT[s]) { note(TEXT[s]); return true; } return false;
        }
        const label = (s) => { if (s.startsWith('plot')) { const p = S.plots[+s.slice(4)]; return !p ? '播種' : !p.t ? '澆水' : grown(p) >= 1 ? '收成' : '看' + CROPS[p.c].name; } return { stall: '逛雜貨攤', spring: '泡溫泉', vacant: '看牌子', board: '看委託' }[s]; };

        // ===== 手帳 =====
        function chart() {
            const c = V.CHART, L = [['outdoor', 'forest'], ['outdoor', 'beach'], ['outdoor', 'farm'], ['forest', 'snow']], here = isOut(cur()) ? cur() : cur() === 'my_home' ? 'farm' : 'outdoor';
            return `<div class="l-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${L.map(l => `<line x1="${c[l[0]][0]}" y1="${c[l[0]][1]}" x2="${c[l[1]][0]}" y2="${c[l[1]][1]}"/>`).join('')}</svg>${Object.keys(c).map(k => `<button data-a="go:${k}" class="${k === here ? 'here' : S.seen[k] ? '' : 'off'}" style="left:${c[k][0]}%;top:${c[k][1]}%" ${!S.seen[k] || k === cur() ? 'disabled' : ''}><b>${S.seen[k] ? V.names[k] : '？？？'}</b><small>${k === here ? '你在這裡' : S.seen[k] ? '前往' : '還沒去過'}</small></button>`).join('')}</div><p>踩上發光的傳送點就會到下一張地圖。去過的地方，可以從這裡直接過去。</p>`;
        }
        function book() {
            const card = (ok, img, name, sub) => `<div class="v-card ${ok ? '' : 'off'}"><div class="v-face p-fish">${ok ? img : ''}</div><div><b>${ok ? name : '？？？'}</b><small>${sub}</small></div></div>`, W = (m) => m.map(k => V.names[k]).join('、');
            return `<h3>抓到的蟲　${BUGS.filter(b => S.bug[b.id]).length}／${BUGS.length}</h3><div class="v-grid">${BUGS.map(b => card(S.bug[b.id], pic('bug_' + b.id), b.name, S.bug[b.id] ? '抓過 ' + S.bug[b.id] + ' 次' : W(b.maps.filter(m => S.seen[m])) + (b.night ? '　晚上' : '') || '別的地圖')).join('')}</div><h3>撿到和種出來的　${Object.keys(ITEMS).filter(k => S.found[k] || bag(k)).length}／${Object.keys(ITEMS).length}</h3><div class="v-grid">${Object.keys(ITEMS).map(k => card(S.found[k] || bag(k), pic(k), ITEMS[k][0], '身上 ' + bag(k))).join('')}</div>`;
        }
        const summary = () => `<p>村莊票 ${S.tk}　完成委託 ${+S.helped || 0} 張　收成 ${+S.grew || 0} 次</p>`;

        // ===== 每步、畫 =====
        let tk = 0;
        function tick() {
            tk++; moveBugs(); if (tk % 6) return; let on = null; for (const e of M.entities) if (e.portal) { const d = Math.hypot(player.x + 24 - e.portal.x, player.y + 52 - e.portal.y); if (d < 90) on = [e.portal, d]; } if (!on) armed = true; else if (armed && on[1] < 34 && !player.inDialogue) travel(on[0]);
            if (tk % 120 === 0 && cur() === 'farm') { for (const e of M.entities) if (e.crop !== undefined && S.plots[e.crop] && stage(S.plots[e.crop]) !== e.stage) { v.reload(); break; } }
        }
        function drawAir(g, camX, camY) {
            const m = cur(), t = performance.now() / 1000;
            if (m === 'beach') { for (let k = 0; k < 3; k++) { const q = (t * .12 + k / 3) % 1; g.strokeStyle = `rgba(255,255,255,${.75 * (1 - q)})`; g.lineWidth = 4 - q * 2; g.beginPath(); for (let x = -20; x <= 1300; x += 40) { const wx = x + camX, y = 1008 + Math.sin(wx / 210) * 34 + Math.sin(wx / 90) * 10 + q * 120 + Math.sin(wx / 70 + k * 2) * 5 - camY; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } }
            if (m === 'snow') for (let i = 0; i < 9; i++) { const q = (t * .18 + i * .37) % 1; g.fillStyle = `rgba(255,255,255,${.34 * Math.sin(q * 3.14)})`; g.beginPath(); g.ellipse(1150 + (i * 97) % 280 + Math.sin(t + i) * 12 - camX, 500 - q * 90 - camY, 26 + q * 26, 13 + q * 13, 0, 0, 6.283); g.fill(); }
            if (m === 'forest') for (let i = 0; i < 4; i++) { const q = (t * .5 + i * .25) % 1; g.fillStyle = `rgba(255,${160 + i * 20},70,${.8 * (1 - q)})`; g.fillRect(Math.round(1250 + Math.sin(i * 9 + t * 2) * 16 - camX), Math.round(780 - q * 90 - camY), 4, 4); }
        }
        function drawUnder(g, camX, camY) {
            const t = performance.now() / 1000; for (const e of M.entities) { if (e.portal) { const x = e.portal.x - camX, y = e.portal.y - 12 - camY; if (x < -120 || x > 1400) continue; for (let i = 0; i < 3; i++) { const q = (t * .4 + i / 3) % 1; g.strokeStyle = `rgba(150,190,255,${.8 * (1 - q)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 40 + q * 34, 18 + q * 15, 0, 0, 6.283); g.stroke(); } } else if (e.type === 'bug') { g.fillStyle = 'rgba(20,35,20,.22)'; g.beginPath(); g.ellipse(e.x + e.width / 2 - camX, e.hy + 34 - camY, 9, 4, 0, 0, 6.283); g.fill(); } }
            if (cur() === 'farm') { const q = AREAS.farm.plots; S.plots.forEach((p, i) => { const x = q.x + (i % 4) * q.dx - camX, y = q.y + Math.floor(i / 4) * q.dy - camY; if (p && p.t && grown(p) < 1) { g.fillStyle = 'rgba(30,16,6,.35)'; g.fillRect(x, y, q.w, q.h); } }); }
        }
        const roomCfg = () => ({ wall: S.wall, rugs: [], wins: [240, 430, 620], f: [] });
        return { isArea, isOut, grid, onLoad, tick, drawAir, drawUnder, look, label, board, catchBug, decoClick, decoOn: () => deco, chart, book, summary, act, close, isOpen: () => !!box, roomCfg, spec: (k) => AREAS[k], destroy() { gonePlace = true; close(); if (barEl) barEl.remove(); if (fade) fade.remove(); }, _test: { requests, spawn, bugs: () => bugs, go, daily, SHOP, CROPS, ITEMS, BUGS } };
    }
    window.VillageLife = { create };
})();
