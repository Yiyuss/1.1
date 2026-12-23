// 冒險村莊：佈置、撿東西、任務、熟悉度、手帳。
// index.js 只在固定幾個地方呼叫這裡（load / tick / draw / 對話按鈕）；拿掉這個檔，主線會退回原本的樣子。
// 進度存在自己的鍵 main_village_v1，主體引繼碼會一起帶走（save_code.js 的 mv）。
(function () {
    const KEY = 'main_village_v1', A = window.VillageArt, D = window.VillageData, IDS = Object.keys(D.QUESTS).filter(k => !D.HIDDEN.includes(k));
    const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

    // ===== 進度 =====
    let S;
    const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    function read() {
        let r = {}; try { r = obj(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { }
        S = { ...r, v: 1, met: obj(r.met), quest: obj(r.quest), pts: obj(r.pts), bag: obj(r.bag), day: obj(r.day), read: obj(r.read) };
        for (const k in S.quest) { const q = S.quest[k] = obj(S.quest[k]); if (!Array.isArray(q.got)) q.got = []; }
        newDay();
    }
    const write = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { } };
    function newDay() { if (S.day.date !== today()) { S.day = { date: today(), chat: {}, gift: {}, cake: {}, took: [], req: [] }; return true; } S.day.chat = obj(S.day.chat); S.day.gift = obj(S.day.gift); S.day.cake = obj(S.day.cake); if (!Array.isArray(S.day.took)) S.day.took = []; return false; }
    const pts = (id) => Math.max(0, +S.pts[id] || 0);
    const level = (id) => { let l = 0; D.LEVEL.forEach((n, i) => { if (pts(id) >= n && (i || S.met[id])) l = i; }); return S.met[id] ? Math.max(1, l) : 0; };
    const q = (id) => S.quest[id];
    const need = (id) => { const Q = D.QUESTS[id]; return Q.type === 'item' ? Q.items.length : Q.type === 'spot' ? Q.spots.length : Q.type === 'quiz' ? Q.quiz.length : Q.need; };
    const have = (id) => { const Q = D.QUESTS[id], s = q(id); if (!s) return 0; return Q.type === 'meet' ? Math.min(Q.need, Object.keys(S.met).filter(k => k !== id && S.met[k]).length) : s.got.length; };
    const state = (id) => { const s = q(id); return !s ? 'new' : s.done ? 'done' : have(id) >= need(id) ? 'ready' : 'on'; };

    // ===== 每天長出來的小東西：同一天位置固定 =====
    const SPOTS = [[420, 1020], [860, 1260], [1010, 860], [900, 1700], [1180, 1960], [1560, 520], [1700, 640], [2230, 420], [2600, 430], [2780, 1420], [3000, 1560], [3240, 1700], [3480, 860], [3620, 640], [2160, 1880], [1700, 2060], [420, 1800], [220, 1300], [1250, 1280], [560, 420]];
    function forageToday() { let s = 7; for (const c of today()) s = (s * 31 + c.charCodeAt(0)) >>> 0; const p = SPOTS.map((v, i) => [v, (Math.imul(s ^ (i * 2654435761), 1597334677) >>> 0)]).sort((a, b) => a[1] - b[1]).slice(0, 8), k = Object.keys(D.FORAGE); return p.map((v, i) => ({ id: 'f' + i, kind: k[(i + s) % k.length], x: v[0][0], y: v[0][1] })); }

    // ===== 村莊佈置 [圖, x, y(左上), 碰撞高度(0 不擋), 去看的代號, 觸發代號] =====
    const DECO = [
        ['fountain', 1640, 1260, 44, 'fountain'], ['board', 2130, 1290, 14, 'board'], ['bench', 1640, 1420, 14, 'bench'], ['bench', 2080, 1500, 0, 'bench'],
        ['bed', 1560, 1010, 16], ['bed', 2200, 1000, 16], ['bed', 2290, 1000, 16], ['bed', 1780, 1190, 0], ['bed', 2060, 1190, 0],
        ['bush', 1480, 850, 14], ['bush', 1110, 960, 14], ['bush', 2870, 830, 14], ['bush', 3290, 840, 14], ['bush', 1240, 1730, 14], ['bush', 1640, 1730, 14], ['bush', 2830, 1940, 14], ['bush', 2230, 2090, 0],
        ['stallA', 3080, 1160, 34, 'stall'], ['stallB', 3230, 1160, 34, 'stall'], ['crate', 3040, 1240, 16], ['barrel', 3372, 1236, 16], ['crate', 1650, 1700, 16], ['barrel', 1690, 1700, 16],
        ['bell', 664, 560, 34, 'bell'], ['bench', 830, 690, 14, 'bench'], ['bed', 560, 690, 16], ['bench', 690, 1240, 14, 'bench'],
        ['fence', 3200, 1330, 0], ['fence', 3264, 1330, 0], ['fence', 3328, 1330, 0], ['fence', 3440, 1330, 0], ['fence', 3504, 1330, 0], ['fence', 3568, 1330, 0], ['fence', 3632, 1330, 0]
    ].concat([[560, 1010], [960, 1010], [1420, 1010], [2420, 1010], [2860, 1010], [3260, 1010], [3640, 1010], [1850, 560], [2010, 300], [1850, 1600], [2010, 1800], [1850, 1960]].map(p => ['lamp', p[0], p[1] - 40, 10]));
    const SIGNS = { sign_w: [820, 1150], sign_e: [2800, 1150], sign_s: [2024, 1690] };

    // ===== 小屋佈置 [圖鍵, x, y, w, h] =====
    const F = (k, x, y, w, h, half) => ({ k, x, y, w, h, half });
    const ROOMS = {
        indoor_A: { wall: 'cream', rugs: [[330, 280, 300, 170, '#c9849a', '#f3dfe3']], wins: [250, 640], f: [F('f_big_bookcase', 60, 20, 125, 147, 1), F('f_big_bookcase', 380, 18, 125, 147, 1), F('f_bookcase', 770, 20, 123, 144, 1), F('f_bed_front', 780, 420, 112, 119), F('f_lamp_small', 725, 430, 45, 75), F('f_loveseat_front', 100, 400, 86, 64), F('f_round_table1', 200, 400, 60, 70), F('f_potted_plant', 60, 580, 49, 68), F('f_potted_plant', 850, 580, 49, 68), F('f_storage_cabinet2', 560, 60, 62, 73, 1)] },
        indoor_B: { wall: 'blue', night: 1, rugs: [[340, 260, 280, 210, '#3c4a86', '#d9c06a']], wins: [180, 330, 580, 730], f: [F('f_bookcase', 56, 22, 115, 134, 1), F('f_big_lamp', 480, 60, 55, 82, 1), F('f_big_sofa', 100, 380, 92, 96), F('f_round_table2', 210, 420, 50, 51), F('f_tv_table', 790, 70, 94, 77), F('f_sofa_front', 760, 430, 60, 72), F('f_round_table3', 830, 440, 48, 48), F('f_potted_plant', 60, 580, 49, 68), F('f_potted_plant', 850, 580, 49, 68)], d: [['scope', 450, 300, 14, 'scope']] },
        indoor_C: { wall: 'green', rugs: [[280, 280, 400, 180, '#8fae6e', '#eef2d8']], wins: [300, 420, 560], f: [F('f_storage_cabinet2', 60, 44, 88, 103, 1), F('f_storage_cabinet2', 700, 44, 88, 103, 1), F('f_storage_cabinet2', 800, 44, 88, 103, 1), F('f_wardrobe1', 180, 34, 64, 108, 1), F('f_round_table1', 360, 330, 60, 70), F('f_round_table1', 530, 330, 60, 70), F('f_small_chair', 296, 345, 62, 55), F('f_small_chair', 592, 345, 62, 55), F('f_loveseat_front', 430, 180, 86, 64), F('f_potted_plant', 60, 580, 49, 68), F('f_potted_plant', 850, 580, 49, 68)], d: [['crate', 740, 520, 16], ['crate', 784, 520, 16], ['barrel', 830, 520, 16]] },
        my_home: { wall: 'cream', rugs: [], wins: [], f: [] },
        indoor_D: { wall: 'pink', rugs: [[70, 330, 230, 170, '#d99a5b', '#fbeccf'], [660, 330, 230, 170, '#d99a5b', '#fbeccf']], wins: [130, 250, 660, 780], f: [F('f_counter', 367, 150, 226, 95, 1), F('f_round_table1', 150, 370, 60, 70), F('f_round_table1', 745, 370, 60, 70), F('f_round_table1', 450, 390, 60, 70), F('f_chair_front', 100, 375, 34, 62), F('f_chair_front', 226, 375, 34, 62), F('f_chair_front', 696, 375, 34, 62), F('f_chair_front', 820, 375, 34, 62), F('f_storage_cabinet2', 56, 56, 62, 73, 1), F('f_potted_plant', 60, 580, 49, 68), F('f_potted_plant', 850, 580, 49, 68)] }
    };

    // 花田、荷葉、釣魚木台、蘆葦
    function PAINT_VILLAGE(p, flower, r, FL) {
        for (let j = 0; j < 7; j++) for (let i = 0; i < 21; i++) { const x = Math.floor(1625 + i * 9 + r() * 4), y = Math.floor(690 + j * 11 + r() * 5); if (Math.abs(x - 1700) < 12 && j < 5) continue; p(x - 3, y + 4, 7, 3, '#3f8f35'); flower(p, x, y, FL[(j + (r() < .15 ? 1 : 0)) % 5]); }
        for (const [x, y] of [[235, 735], [250, 748], [375, 770], [392, 760], [345, 800], [268, 790]]) { p(x, y, 9, 4, '#3f9a4c'); p(x + 1, y - 1, 7, 6, '#4fb05c'); p(x + 5, y, 4, 2, '#4b9bd6'); if (x % 2) flower(p, x + 3, y - 2, '#ffd0e0'); }
        p(296, 640, 28, 56, '#8c5c33'); for (let i = 0; i < 9; i++) p(296, 640 + i * 6, 28, 5, i % 2 ? '#c48a52' : '#b87f49'); p(294, 690, 3, 12, '#6b4426'); p(323, 690, 3, 12, '#6b4426');
        for (let i = 0; i < 40; i++) { const t = i / 40 * 6.283, x = 310 + Math.cos(t) * 143, y = 750 + Math.sin(t) * 81; if (r() < .5 || (Math.abs(x - 310) < 24 && y < 740)) continue; for (let k = 0; k < 4; k++) p(Math.floor(x + k * 2 - 4), Math.floor(y - 4 - r() * 8), 1, 11, k % 2 ? '#3c8a34' : '#5aa843'); }
    }

    function create(api) {
        const { player, MapSystem, Entity, NPC_CONFIG, ctx } = api, vp = () => document.getElementById('viewport');
        const phone = document.documentElement.classList.contains('phone-play');
        read(); write();
        let near = null, pending = null, room = null, roomKey = '', toastT = 0, bookEl = null, bookTab = 'people', noteEl = null, place = '', fx = [], uiEl = null, moved = true, lastSave = 0;
        const add = (type, x, y, w, h, o) => { const e = new Entity(type, x, y, w, h); Object.assign(e, { solid: false }, o); MapSystem.entities.push(e); return e; };
        const deco = (n, x, y, block, spot, id) => { const i = A.img(n) || A.img('crate'); return add('deco', x, y, i.artW, i.artH, { img: i, artName: n, domId: 'v-' + (id || n + x + '_' + y), solid: block > 0, col: { x: 6, y: i.artH - block, w: i.artW - 12, h: block - 4 }, spot, spotId: id }); };
        const npcName = (id) => NPC_CONFIG[id] ? NPC_CONFIG[id].portraitAlt : id;
        const sfx = (n) => { try { if (typeof AudioManager !== 'undefined') AudioManager.playSound(n); } catch (_) { } };

        // ===== 換地圖時擺東西 =====
        function onLoad(map) {
            near = null; pending = null; fx = []; place = '';
            if (D.HIDDEN.length) MapSystem.entities = MapSystem.entities.filter(e => !D.HIDDEN.includes(e.npcType));
            if (map === 'outdoor') {
                for (const d of DECO) deco(d[0], d[1], d[2], d[3], d[4]).fixed = 1;
                for (const k in SIGNS) deco(spotDone(k) ? 'signNew' : 'sign', SIGNS[k][0], SIGNS[k][1], 10, k, k);
                // 池塘和圍住它的隱形擋板；木台可以走上去
                for (let i = -5; i <= 5; i++) { const h = Math.sqrt(1 - (i / 5.6) ** 2) * (A.POND.ry - 14), cx = A.POND.x + i * 47, dock = Math.abs(i) <= 0, top = dock ? A.POND.y - 90 : A.POND.y - h; add('block', cx - 24, top, 48, A.POND.y + h - top, { solid: true, col: { x: 0, y: 0, w: 48, h: A.POND.y + h - top } }); }
                add('spot', 590, 1330, 60, 60, { spot: 'pond' });
                for (const f of forageToday()) if (!S.day.took.includes(f.id)) add('pick', f.x, f.y, 32, 32, { img: A.img(f.kind), domId: 'v-' + f.id, forage: f, label: D.FORAGE[f.kind] });
            } else if (ROOMS[map]) {
                const R = map === 'my_home' ? life.roomCfg() : ROOMS[map];
                for (const o of R.f) { const ch = o.half ? Math.floor(o.h / 2) : o.h; add('furniture', o.x, o.y, o.w, o.h, { imageKey: o.k, solid: true, col: { x: 0, y: o.h - ch, w: o.w, h: ch }, layerId: 'furniture', domId: 'v-f-' + map + o.k + o.x }); }
                for (const o of R.d || []) deco(...o);
            }
            life.onLoad(map, deco, add);
            play.onLoad(map, deco, add);
            for (const id of IDS) {
                const Q = D.QUESTS[id], a = Q.after;
                if (q(id) && !q(id).done && Q.items) Q.items.forEach((it, i) => { if (it[2] === map && !q(id).got.includes(i)) add('pick', it[3], it[4], 32, 32, { img: A.img(it[1]), domId: 'v-' + id + i, quest: id, idx: i, label: it[0], drawAfterOffset: map === 'outdoor' ? 0 : 60 }); });
                if (a && q(id) && q(id).done && (a[3] || 'outdoor') === map) { const e = deco(a[0], a[1], a[2], 0, null, 'after-' + id); if (map !== 'outdoor') e.drawAfterOffset = 60; }
            }
            room = null; roomKey = ''; setPlace(); tracker();
        }
        const spotDone = (k) => IDS.some(id => { const Q = D.QUESTS[id], s = q(id); return Q.spots && s && Q.spots.includes(k) && (s.done || s.got.includes(k)); });
        const reload = () => { const m = MapSystem.current, keep = MapSystem.entities.filter(e => !['deco', 'pick', 'spot', 'block', 'bug'].includes(e.type) && !e.people && !(e.type === 'furniture' && ROOMS[m])); for (const e of MapSystem.entities) if (!keep.includes(e) && e.domId && window.MainGifOverlay) window.MainGifOverlay.hide(e.domId); if (m === 'outdoor' && play._test.partyOn()) { const x = player.x, y = player.y; MapSystem.load(m); player.x = x; player.y = y; return; } MapSystem.entities = keep; const pl = place; onLoad(m); place = pl; };

        function setPlace() {
            let t; const x = player.x, y = player.y;
            if (life.isArea(MapSystem.current)) t = life.spec(MapSystem.current).name; else if (MapSystem.current !== 'outdoor') t = MapSystem.current === 'my_home' ? '我的小屋' : D.PLACE[MapSystem.current] || '小屋內部';
            else if (Math.hypot(x - 1900, (y - 1100) * 1.1) < 470) t = '中央廣場'; else if (x < 1050 && y < 960) t = '小鐘亭'; else if (x < 1000 && y > 1220) t = '池塘邊'; else if (x > 3130 && y > 1130) t = y > 1330 ? '花田' : '東邊攤位'; else if (y > 1480) t = x < 1900 ? '活動室附近' : '鬆餅屋附近'; else if (y < 700 && Math.abs(x - 1920) < 700) t = '北邊小路'; else t = x < 1900 ? '西街' : '東街';
            if (t !== place) { place = t; api.setLocation(t); }
        }

        // ===== 互動 =====
        const mid = (e) => [e.x + e.width / 2, e.y + e.height - Math.min(24, e.height / 2)], me = () => [player.x + 24, player.y + 46];
        const reach = (e) => e.npcType ? NPC_CONFIG[e.npcType].triggerDistance + 25 : e.type === 'pick' ? 62 : e.type === 'bug' ? 74 : e.flat ? 78 : 62 + e.width / 3;
        const dist = (e) => { const a = me(), b = e.npcType ? [e.x + e.width / 2, e.y + e.height / 2 + 16] : mid(e); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
        const usable = (e) => e.type === 'pick' || e.type === 'bug' || e.spot || (e.npcType && NPC_CONFIG[e.npcType]);
        function interact(e) {
            if (!e) return; player.targetX = null; pending = null;
            if (e.npcType) return api.showDialogue(e);
            if (e.type === 'pick') return pick(e);
            if (e.type === 'bug') return life.catchBug(e);
            if (e.spot) return look(e);
        }
        function gone(e) { MapSystem.entities = MapSystem.entities.filter(o => o !== e); if (window.MainGifOverlay) window.MainGifOverlay.hide(e.domId); for (let i = 0; i < 6; i++) fx.push({ x: e.x + 16, y: e.y + 10, vx: Math.cos(i) * 1.6, vy: -1 - Math.random() * 1.5, t: 32 }); sfx('collect_exp'); }
        function pick(e) {
            if (e.forage) { newDay(); S.day.took.push(e.forage.id); S.bag[e.forage.kind] = Math.min(99, (+S.bag[e.forage.kind] || 0) + 1); gone(e); toast('撿到' + e.label + '，可以送給村民'); }
            else { const s = q(e.quest); if (!s || s.got.includes(e.idx)) return; s.got.push(e.idx); gone(e); progress(e.quest, '找到' + e.label); }
            write(); tracker();
        }
        function progress(id, text) { toast(text + '（' + have(id) + '／' + need(id) + '）' + (state(id) === 'ready' ? '　回去找' + npcName(id) + '吧' : '')); }
        function look(e) {
            if (play.look(e.spot) || life.look(e.spot)) return;
            let said = D.SPOT_TEXT[e.spot] || '';
            for (const id of IDS) { const Q = D.QUESTS[id], s = q(id); if (Q.spots && s && !s.done && Q.spots.includes(e.spot) && !s.got.includes(e.spot)) { s.got.push(e.spot); progress(id, e.spot.startsWith('sign') ? '路牌擦亮了' : '看過了'); if (e.spot.startsWith('sign')) { e.img = A.img('signNew'); } } }
            write(); tracker(); if (e.spot === 'board') return life.board(); note(said);
        }
        function clickAt(x, y) {
            if (noteEl) { closeNote(); return true; } if (play.isOpen() || life.isOpen() || bookEl) return true; if (life.decoClick(x, y)) return true;
            const hit = MapSystem.entities.filter(e => (e.type === 'pick' || e.type === 'bug' || e.spot) && x >= e.x - 6 && x <= e.x + e.width + 6 && y >= e.y - 6 && y <= e.y + e.height + 6).sort((a, b) => (a.type === 'pick' ? 0 : 1) - (b.type === 'pick' ? 0 : 1))[0];
            pending = null; if (!hit) return false;
            if (dist(hit) <= reach(hit)) { interact(hit); return true; }
            const m = mid(hit); pending = hit; player.targetX = m[0] - 24; player.targetY = m[1] - 46 + (hit.type === 'pick' ? 0 : 24); player.movingToNPC = false; return true;
        }
        function key(e) {
            const k = e.key.toLowerCase(), act = k === 'e' || k === ' ' || k === 'enter';
            if (e.repeat && (act || k === 'j')) { if (act) e.preventDefault(); return; }
            if (document.getElementById('main-youtube-window') || document.getElementById('main-code-window') || api.menuOpen()) return;
            if (player.inDialogue) {
                const b = [...document.querySelectorAll('#main-dialogue-buttons button')];
                if (act) { e.preventDefault(); const c = b.find(x => x.dataset.next || x.id === 'main-dialogue-continue'); if (c) c.click(); } else if (/^[1-9]$/.test(k) && b[+k - 1] && !b[+k - 1].disabled && b[+k - 1].id !== 'main-dialogue-continue') b[+k - 1].click();
                return;
            }
            if (play.isOpen()) { if (act) { e.preventDefault(); play.act(); } return; }
            if (life.isOpen()) { if (act) e.preventDefault(); return; }
            if (k === 'j') { e.preventDefault(); bookEl ? closeBook() : openBook(); return; }
            if (act) { e.preventDefault(); if (noteEl) closeNote(); else if (!bookEl && near) interact(near); }
        }

        // ===== 對話：第一次見面走原本四句，之後直接出選項 =====
        const setText = (t) => { const e = document.getElementById('main-dialogue-text'); if (e) e.textContent = t; };
        const buttons = (h) => { const e = document.getElementById('main-dialogue-buttons'); if (e) e.innerHTML = h; };
        const btn = (id, text, extra) => `<button id="${id}" class="dialogue-btn" ${extra || ''}>${esc(text)}</button>`;
        let talk = null, pages = null;
        function onTalk(npc) { talk = npc.npcType; pages = null; if (!D.QUESTS[talk]) return false; newDay(); const box = document.querySelector('.dialogue-content'); if (box && !box.querySelector('.v-name')) { const n = document.createElement('div'); n.className = 'v-name'; box.insertBefore(n, box.firstChild); } head(); if (!S.met[talk]) return false; menu(play.greet(talk) || D.CHAT[talk][Math.min(level(talk) - 1, Object.keys(S.day.chat).length % 3, 2)]); return true; }
        function head() { const n = document.querySelector('.v-name'); if (n) n.innerHTML = `<b>${esc(npcName(talk))}</b><span>${'●'.repeat(level(talk))}<i>${'●'.repeat(4 - level(talk))}</i> ${D.LEVEL_NAME[level(talk)]}</span>`; }
        // 四句講完：記下認識了
        function onFinal() { if (!talk || !D.QUESTS[talk]) return; if (!S.met[talk]) { S.met[talk] = 1; S.pts[talk] = pts(talk) + 10; write(); head(); tracker(); } extra(); }
        function extra() {
            const box = document.getElementById('main-dialogue-buttons'); if (!box || box.querySelector('[data-v]')) return;
            const st = state(talk), bag = Object.keys(D.FORAGE).filter(k => S.bag[k] > 0), h = [];
            if (st === 'new') h.push(btn('v-quest', '需要幫忙嗎？', 'data-v="1" data-hot="1"')); else if (st === 'ready') h.push(btn('v-quest', '我辦好了！', 'data-v="1" data-hot="1"')); else if (st === 'on') h.push(btn('v-quest', D.QUESTS[talk].type === 'quiz' ? '再試一次' : '剛剛那件事', 'data-v="1"'));
            h.push(btn('v-chat', '聊天', 'data-v="1"'));
            if (bag.length && !S.day.gift[talk]) h.push(btn('v-gift', '送小禮物', 'data-v="1"'));
            for (const b of play.talkButtons(talk).reverse()) h.unshift(btn(b[0], b[1], 'data-v="1"' + (b[2] ? ' data-hot="1"' : '')));
            box.insertAdjacentHTML('afterbegin', h.join(''));
        }
        function menu(text) {
            setText(text); pages = null; const c = NPC_CONFIG[talk].dialogue;
            buttons(c.finalButtons.map(b => btn(b.id, b.text, b.disabled ? 'disabled' : '')).join('')); if (c.onFinalState) c.onFinalState(); extra(); api.dialogueAtEnd();
        }
        function say(list, end) { pages = { list, i: 0, end }; page(); }
        function page() { const p = pages; setText(p.list[p.i]); buttons(btn('v-next', p.i < p.list.length - 1 ? '繼續' : '好', 'data-next="1"')); }
        function grow(id, n) { const a = level(id); S.pts[id] = Math.min(999, pts(id) + n); if (level(id) > a) toast('和' + npcName(id) + '更熟了：' + D.LEVEL_NAME[level(id)]); head(); }
        function onButton(id) {
            if (!id.startsWith('v-') || !talk) return false; api.click(); const Q = D.QUESTS[talk], who = talk, st = state(who);
            if (id === 'v-next') { const p = pages; if (!p) return true; if (++p.i < p.list.length) page(); else p.end(); }
            else if (id === 'v-chat') { const i = Math.floor(Math.random() * Math.max(1, Math.min(3, level(who)))); const first = !S.day.chat[who]; S.day.chat[who] = 1; if (first) grow(who, 5); write(); const lines = D.CHAT[who].concat(NPC_CONFIG[who].dialogue.messages.slice(0, 2)); setText(lines[Math.random() < .3 ? 3 + Math.floor(Math.random() * 2) : i]); }
            else if (id === 'v-gift') { buttons(Object.keys(D.FORAGE).filter(k => S.bag[k] > 0).map(k => btn('v-give-' + k, D.FORAGE[k] + ' ×' + S.bag[k])).join('') + btn('v-back', '先不要')); setText('要送哪一個？（每天可以送每個人一份）'); }
            else if (play.onButton(id, who, say, menu)) return true;
            else if (id === 'v-back') menu(D.CHAT[who][0]);
            else if (id.startsWith('v-give-')) { const k = id.slice(7); if (S.bag[k] > 0 && !S.day.gift[who]) { S.bag[k]--; S.day.gift[who] = 1; grow(who, 10); write(); } menu(D.GIFT[who]); }
            else if (id === 'v-quest') {
                if (st === 'new') say(Q.offer, () => { S.quest[who] = { got: [], done: 0 }; write(); sfx('level_up2'); if (Q.type === 'quiz') { quiz(); } else { reload(); toast('新的小任務：' + Q.title); menu(state(who) === 'ready' ? '……咦，已經都好了嗎？' : Q.wait); } });
                else if (st === 'ready') finish(); else if (Q.type === 'quiz') quiz(); else menu(Q.wait);
            } else if (id.startsWith('v-ans-')) { const s = q(who), n = s.got.length, ok = +id.slice(6) === Q.quiz[n][2]; if (ok) { s.got.push(n); write(); tracker(); sfx('collect_exp'); if (state(who) === 'ready') finish(); else quiz('答對了！'); } else quiz('不太對，再看一次。'); }
            return true;
        }
        function quiz(pre) { const s = q(talk), n = s.got.length, z = D.QUESTS[talk].quiz[n]; tracker(); setText((pre ? pre + '　' : '') + '第 ' + (n + 1) + ' 題：　' + z[0] + '\n對照表：' + z[3]); buttons(z[1].map((t, i) => btn('v-ans-' + i, t)).join('') + btn('v-back', '等一下再說')); }
        function finish() { const who = talk, Q = D.QUESTS[who]; say(Q.done, () => { S.quest[who].done = 1; grow(who, 25); write(); sfx('level_up'); reload(); toast('完成「' + Q.title + '」，手帳多了一個印章'); menu(D.CHAT[who][Math.min(2, level(who) - 1)]); }); }
        function onClose() { talk = null; pages = null; }

        // ===== 提示、告示、手帳 =====
        function el(cls, html, parent) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; (parent || vp()).appendChild(d); return d; }
        let toastEl = null; function toast(t) { if (!toastEl) toastEl = el('v-toast', ''); toastEl.textContent = t; toastEl.classList.add('on'); toastT = performance.now() + 3200; }
        function note(t) { closeNote(); noteEl = el('v-note', `<div>${esc(t).replace(/\n/g, '<br>')}</div><button class="dialogue-btn">關閉</button>`); noteEl.querySelector('button').onclick = closeNote; player.targetX = null; }
        function closeNote() { if (noteEl) noteEl.remove(); noteEl = null; }
        function tracker() {
            if (!uiEl) return; const ex = play.track(), on = IDS.filter(id => ['on', 'ready'].includes(state(id))), done = IDS.filter(id => state(id) === 'done').length;
            uiEl.innerHTML = (ex ? `<div class="v-q ${ex.ready ? 'ready' : ''}"><b>${esc(ex.title)}</b><span>${esc(ex.text)}</span></div>` : '') + (ex && !on.length ? '' : on.length ? on.slice(0, 4).map(id => `<div class="v-q ${state(id)}"><b>${esc(D.QUESTS[id].title)}</b><span>${state(id) === 'ready' ? '回去找' + esc(npcName(id)) : esc(D.QUESTS[id].goal) + ' ' + have(id) + '／' + need(id)}</span></div>`).join('') + (on.length > 4 ? `<div class="v-q"><span>還有 ${on.length - 4} 件，看手帳</span></div>` : '') : `<div class="v-q"><span>${done === IDS.length ? '大家的事都辦好了！每天還是可以來聊天。' : '和村民聊聊，看看誰需要幫忙'}</span></div>`) + '<button class="v-open">村莊手帳' + (phone ? '' : ' (J)') + '</button>';
            uiEl.querySelector('.v-open').onclick = () => bookEl ? closeBook() : openBook();
        }
        function openBook() { if (player.inDialogue) return; closeNote(); player.targetX = null; bookEl = el('v-book', ''); bookEl.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); const o = e.target.closest('[data-set]'), a = e.target.closest('[data-a]'); if (a) { if (!a.disabled) life.act(a.dataset.a); } else if (o) { play.setOpt(o.dataset.set); drawBook(); } else if (t) { bookTab = t.dataset.tab; drawBook(); } else if (e.target === bookEl || e.target.closest('.v-x')) closeBook(); }); drawBook(); api.click(); }
        function closeBook() { if (bookEl) bookEl.remove(); bookEl = null; }
        function drawBook() {
            const T = { people: '村民', quests: '小任務', map: '地圖', fun: '圖鑑', help: '說明與設定' }, done = IDS.filter(id => state(id) === 'done').length; let h = '';
            if (bookTab === 'people') h = '<div class="v-grid">' + IDS.map(id => { const l = level(id), m = !!S.met[id]; return `<div class="v-card ${m ? '' : 'off'}"><div class="v-face"><img src="${esc(NPC_CONFIG[id].portraitImage)}" alt=""></div><div><b>${m ? esc(npcName(id)) : '還沒見過'}</b><span class="v-dots">${'●'.repeat(l)}<i>${'●'.repeat(4 - l)}</i></span><small>${m ? D.LEVEL_NAME[l] + (l < 4 ? '　' + pts(id) + '／' + D.LEVEL[l + 1] : '') : '在村裡找找看'}</small></div>${state(id) === 'done' ? '<em>完成</em>' : ''}</div>`; }).join('') + '</div>';
            else if (bookTab === 'quests') h = IDS.map(id => { const st = state(id), Q = D.QUESTS[id]; return `<div class="v-row ${st}"><b>${st === 'new' ? '？？？' : esc(Q.title)}</b><span>${st === 'new' ? (S.met[id] ? esc(npcName(id)) + '好像需要幫忙' : '還沒遇到這位村民') : st === 'done' ? '完成了' : st === 'ready' ? '回去找' + esc(npcName(id)) : esc(Q.goal) + '　' + have(id) + '／' + need(id)}</span></div>`; }).join('');
            else if (bookTab === 'map') h = life.chart();
            else if (bookTab === 'fun') h = life.summary() + play.book() + life.book();
            else h = play.settings() + `<p>走路：WASD、方向鍵，或點地面。手機按住拖曳。</p><p>互動：靠近後按 E 或空白鍵，也可以直接點。對話時按 E 繼續，按數字選第幾個按鈕。</p><p>熟悉度：聊天每天 +5、送小禮物每天 +10、完成小任務 +25。變熟會多講一些話。</p><p>小禮物：村裡每天會長出 8 個，撿起來就能送人。</p><p>身上有：${Object.keys(D.FORAGE).map(k => D.FORAGE[k] + ' ' + (S.bag[k] || 0)).join('　')}</p><p>進度存在這台電腦，不會放進引繼碼。</p><p class="v-fine">${esc(D.NOTE)}</p>`;
            bookEl.innerHTML = `<div class="v-panel"><header><h2>村莊手帳</h2><span>印章 ${done}／${IDS.length}</span><button class="v-x">×</button></header><nav>${Object.keys(T).map(k => `<button data-tab="${k}" class="${k === bookTab ? 'on' : ''}">${T[k]}</button>`).join('')}</nav><section>${h}</section></div>`;
        }
        function mountUI(host) { uiEl = el('v-track', '', host); tracker(); }

        // ===== 每步 =====
        let tk = 0;
        function tick() {
            tk++; if (toastEl && performance.now() > toastT && toastEl.classList.contains('on')) toastEl.classList.remove('on');
            for (const f of fx) { f.x += f.vx; f.y += f.vy; f.vy += .08; f.t--; } if (fx.length) fx = fx.filter(f => f.t > 0);
            life.tick(); if (tk % 6) return; setPlace();
            near = null; if (!player.inDialogue) { let b = 1e9; for (const e of MapSystem.entities) if (usable(e)) { const d = dist(e); if (d <= reach(e) && d - (e.type === 'pick' ? 30 : 0) < b) { b = d - (e.type === 'pick' ? 30 : 0); near = e; } } }
            if (pending) { if (dist(pending) <= reach(pending)) interact(pending); else if (player.targetX === null) pending = null; }
            if (tk % 1800 === 0 && newDay()) { write(); if (MapSystem.current === 'outdoor' && !player.inDialogue) reload(); }
        }
        const esc_ = () => { if (play.isOpen()) play.close(); else if (life.isOpen()) life.close(); else if (noteEl) closeNote(); else if (bookEl) closeBook(); else return false; return true; };
        const VSPEC = { key: 'outdoor', w: 3840, h: 2160, base: 'grass', pave: 'cobble', roads: [[0, 1104, 3840, 1104, 50], [1944, 0, 1944, 2160, 62], [3053, 900, 3053, 1104, 34], [1304, 1020, 1304, 1104, 38], [1470, 1790, 1470, 1836, 34], [1470, 1836, 1944, 1836, 32], [2662, 1990, 2662, 2040, 36], [2662, 2040, 1944, 2040, 34], [738, 1104, 738, 700, 26], [620, 1104, 620, 1290, 26], [3400, 1104, 3400, 1330, 28]], plaza: { x: 1920, y: 1110, rx: 430, ry: 370 }, water: (x, y) => Math.hypot((x - A.POND.x) / A.POND.rx, (y - A.POND.y) / A.POND.ry), paint: PAINT_VILLAGE };
        const spec = () => life.spec(MapSystem.current) || VSPEC;
        const frozen = () => !!(bookEl || noteEl || play.isOpen() || life.isOpen());

        // ===== 畫 =====
        const shade = (g, x, y, w) => { g.fillStyle = 'rgba(20,35,20,.28)'; g.beginPath(); g.ellipse(x, y, w, w * .36, 0, 0, 6.283); g.fill(); };
        // ===== 自己的畫布，解析度跟螢幕一樣 =====
        // 以前借用 1280×720 的共用畫布再放大：視窗不是整數倍時，線條忽粗忽細，樹和地面又各自取整互相抖，走路會暈。
        // 現在地面先照螢幕解析度拼好，移動時整塊平移「整數個螢幕像素」，樹和人也用同一把尺（snap）。
        const chunks = new Map(); let layer = null, pen = null, SC = 1, tkSize = -99;
        function fit() {
            if (!layer) { layer = document.createElement('canvas'); layer.className = 'v-ground'; const gc = document.getElementById('game-canvas'); gc.parentNode.insertBefore(layer, gc.nextSibling); pen = layer.getContext('2d', { alpha: false }); }
            if (tk - tkSize < 20 && tkSize >= 0) return; tkSize = tk; const w = Math.max(640, Math.min(2560, Math.round(layer.getBoundingClientRect().width * (window.devicePixelRatio || 1))));
            if (layer.width !== w) { layer.width = w; layer.height = Math.round(w * 9 / 16); SC = w / 1280; chunks.clear(); roomKey = ''; }
        }
        const snap = (v) => Math.round(v * SC) / SC;
        const place2 = (v, cam) => (Math.round(v * SC) - Math.round(cam * SC)) / SC;
        function begin() { fit(); if (window.MainGifOverlay) window.MainGifOverlay.exact = true; pen.setTransform(SC, 0, 0, SC, 0, 0); return pen; }
        function chunk(i, j, sp) {
            const k = sp.key + (j * 100 + i); let c = chunks.get(k); if (c) { chunks.delete(k); chunks.set(k, c); return c; }
            const x0 = Math.round(i * 640 * SC), y0 = Math.round(j * 360 * SC), w = Math.round((i + 1) * 640 * SC) - x0, h = Math.round((j + 1) * 360 * SC) - y0;
            if (chunks.size >= 12) { const old = chunks.keys().next().value; c = chunks.get(old); chunks.delete(old); } else c = document.createElement('canvas');
            c.width = w; c.height = h; const r = c.getContext('2d', { alpha: false }), im = A.base(sp.base, api.getImage('main_bg')), iw = im && (im.naturalWidth || im.width), ih = im && (im.naturalHeight || im.height); r.fillStyle = '#2d5a27'; r.fillRect(0, 0, w, h);
            if (iw) { r.imageSmoothingEnabled = true; r.drawImage(im, (i % 2) * iw / 2, (j % 2) * ih / 2, iw / 2, ih / 2, 0, 0, w, h); }
            r.imageSmoothingEnabled = false; r.drawImage(drawGround.c, i * 320, j * 180, 320, 180, 0, 0, w, h); if (iw) chunks.set(k, c); return c;
        }
        function drawGround(g, camX, camY) {
            const sp = spec();
            if (drawGround.k !== sp.key) { const sh = []; for (const e of MapSystem.entities) { if (e.type === 'tree') sh.push([(e.x + 60) / 2, (e.y + 128) / 2, 24, 8]); else if (e.type === 'home') sh.push([(e.x + 260) / 2, (e.y + 388) / 2, 105, 12]); else if (e.type === 'img_house') sh.push([(e.x + e.width / 2) / 2, (e.y + e.height - 6) / 2, e.width / 4 + 8, 9]); else if (e.fixed && e.artName !== 'fence') sh.push([(e.x + e.width / 2) / 2, (e.y + e.height - 4) / 2, e.width / 4 + 1, Math.max(3, e.width / 18)]); } drawGround.c = A.bakeGround(sp, sh); drawGround.k = sp.key; }
            const X = Math.round(camX * SC), Y = Math.round(camY * SC); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
            for (let j = Math.floor(camY / 360); j * 360 < camY + 720 && j * 360 < sp.h; j++) for (let i = Math.floor(camX / 640); i * 640 < camX + 1280 && i * 640 < sp.w; i++) g.drawImage(chunk(i, j, sp), Math.round(i * 640 * SC) - X, Math.round(j * 360 * SC) - Y);
            g.setTransform(SC, 0, 0, SC, 0, 0);
            if (sp.key !== 'outdoor') { life.drawAir(g, camX, camY); return; } const t = performance.now() / 1000;
            // 池塘的漣漪、蝴蝶
            if (camX < 960 && camY > 560) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const k = (t * .35 + i * .2) % 1, px = 430 + i * 95 - camX, py = 1470 + (i % 3) * 45 - camY; g.globalAlpha = (1 - k) * .7; g.beginPath(); g.ellipse(px, py, 6 + k * 24, 3 + k * 9, 0, 0, 6.283); g.stroke(); } g.globalAlpha = 1; }
            for (let i = 0; i < 7; i++) { const bx = [3330, 3500, 3600, 720, 1560, 2280, 3420][i] + Math.sin(t * .6 + i * 2) * 70 - camX, by = [1420, 1470, 1390, 1340, 980, 980, 1500][i] + Math.sin(t * 1.1 + i) * 30 - camY; if (bx < -10 || by < -10 || bx > 1290 || by > 730) continue; const w = Math.abs(Math.sin(t * 9 + i)) * 5 + 1; g.fillStyle = ['#ffd45e', '#ffffff', '#ff9ab8', '#9ad0ff'][i % 4]; g.fillRect(Math.round(bx - w), Math.round(by), Math.round(w), 5); g.fillRect(Math.round(bx + 2), Math.round(by), Math.round(w), 5); g.fillStyle = '#4a3a30'; g.fillRect(Math.round(bx), Math.round(by), 2, 6); }
        }
        // 室內烤成一張圖：地板、有高度的牆、窗、地毯
        function drawRoom(g, camX, camY) {
            const m = MapSystem, W = m.width, H = m.height;
            const nk = m.current + (play.isNight() ? 'n' : ''); if (roomKey !== nk) {
                const c = document.createElement('canvas'); c.width = W * 48; c.height = H * 48; const r = c.getContext('2d'), R = m.current === 'my_home' ? life.roomCfg() : ROOMS[m.current] || { wall: 'wood', rugs: [[560, 700, 330, 170, '#8a5a78', '#ecd9b0'], [660, 130, 230, 150, '#5f8a8a', '#e6efe4']], wins: [250, 960, 1200] };
                const wall = (x, y) => y < 0 || x < 0 || x >= W || y >= H || m.data[y][x] === 2;
                for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const id = m.materialData[y] && m.materialData[y][x], t = m.data[y][x]; r.drawImage(A.tile(t === 4 ? 'exit:0' : t === 2 ? (y < H - 1 && !wall(x, y + 1) ? 'face:' + (y === 0 ? R.wall : 'wood') : 'cap:0') : id === 'tile_white' ? 'tile:0' : 'floor:' + ((x * 7 + y * 3) % 8)), x * 48, y * 48); }
                for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (!wall(x, y) && wall(x, y - 1)) { r.fillStyle = 'rgba(30,18,10,.25)'; r.fillRect(x * 48, y * 48, 48, 8); }
                for (const q of R.rugs) A.rug(r, ...q); for (const x of R.wins) A.win(r, x, 4, R.night || play.isNight()); const big = document.createElement('canvas'); big.width = Math.round(c.width * SC); big.height = Math.round(c.height * SC); const bg = big.getContext('2d', { alpha: false }); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height); room = big; roomKey = nk;
            }
            g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(room, -Math.round(camX * SC), -Math.round(camY * SC)); g.setTransform(SC, 0, 0, SC, 0, 0);
        }
        function drawUnder(g, camX, camY) {
            life.drawUnder(g, camX, camY);
            for (const e of MapSystem.entities) { if ((e.type === 'npc' || (e.type === 'npc_indoor' && e.npcType !== 'baibaihong'))) shade(g, e.x + e.width / 2 - camX, e.y + e.height - 2 - camY, e.width * .4); else if (e.type === 'deco' && !e.fixed && !['garland', 'portal', 'crop'].includes(e.artName) && life.isOut(MapSystem.current)) shade(g, e.x + e.width / 2 - camX, e.y + e.height - 3 - camY, e.width * .42); else if (e.type === 'pick') { const k = Math.sin(performance.now() / 260 + e.x) * .5 + .5; g.fillStyle = 'rgba(255,240,150,' + (.25 + k * .3) + ')'; g.beginPath(); g.ellipse(e.x + 16 - camX, e.y + 28 - camY, 18 + k * 4, 7 + k * 2, 0, 0, 6.283); g.fill(); } }
            shade(g, player.x + 24 - camX, player.y + api.playerHeight() - 2 - camY, 18);
        }
        function drawEntity(e, px, py, z) {
            if (!e.img) return; const bob = e.type === 'pick' ? Math.round(Math.sin(performance.now() / 300 + e.x) * 3) - 3 : 0;
            window.MainGifOverlay.showOrUpdate(e.domId, e.img, px, py + bob, { width: e.width, height: e.height }, { dynamicZIndex: z });
        }
        let shown = {};
        function drawOver(camX, camY) {
            play.drawSky(camX, camY);
            const O = window.MainGifOverlay, now = {}, b = Math.round(Math.sin(performance.now() / 350) * 3);
            const put = (id, im, x, y) => { x = place2(x, camX); y = place2(y, camY); if (x < -40 || y < -40 || x > 1290 || y > 730) return; now[id] = 1; O.showOrUpdate(id, im, x, y, { width: im.artW, height: im.artH }, { dynamicZIndex: 900 }); };
            if (!player.inDialogue) { for (const e of MapSystem.entities) if (e.npcType && D.QUESTS[e.npcType]) { const st = state(e.npcType); if (st !== 'done') put('v-bub-' + e.npcType, A.img(st === 'ready' ? 'bubDone' : st === 'on' ? 'bubDots' : 'bubNew'), e.x + e.width / 2 - 18, e.y - 44 + b); } }
            for (let i = 0; i < fx.length && i < 18; i++) put('v-fx' + i, A.img('spark'), fx[i].x - 12, fx[i].y - 12);
            for (const k in shown) if (!now[k]) O.hide(k); shown = now;
            // 靠近提示
            const show = near && !player.inDialogue && !frozen();
            if (!drawOver.el) { drawOver.el = el('v-hint', ''); drawOver.k = ''; if (phone) drawOver.el.addEventListener('click', (e) => { e.stopPropagation(); if (near && !player.inDialogue && !frozen()) interact(near); }); }
            if (show) { const t = near.npcType ? '和' + npcName(near.npcType) + '說話' : near.type === 'pick' ? '撿起' + near.label : near.type === 'bug' ? '捕捉' + near.bug.name : play.label(near.spot) || life.label(near.spot) ? play.label(near.spot) || life.label(near.spot) : near.spot.startsWith('sign') && !spotDone(near.spot) && q('abby') ? '擦亮路牌' : '看一看', s = (phone ? '' : 'E　') + t; if (drawOver.k !== s) { drawOver.k = s; drawOver.el.textContent = s; } drawOver.el.classList.add('on'); } else drawOver.el.classList.remove('on');
        }
        const env2 = { player, MapSystem, closeDialogue: api.closeDialogue, getImage: api.getImage };
        const life = window.VillageLife.create({ S, esc, obj, write, toast, sfx, el, note, reload, today, gone, closeBook, click: api.click, isNight: () => play.isNight(), redrawRoom: () => { roomKey = ''; }, env: env2 });
        const play = window.VillagePlay.create({ S, isOut: life.isOut, names: window.VillageMaps.names, sizeOf: (id) => { const p = window.VillagePeople.on().find(p => p.id === id); return p && p.size; }, IDS, obj, write, toast, sfx, el, note, reload, tracker, state, grow, today, click: api.click, env: { player, MapSystem, closeDialogue: api.closeDialogue } });
        function destroy() { write(); play.destroy(); life.destroy(); if (layer) layer.remove(); if (window.MainGifOverlay) window.MainGifOverlay.exact = false; [toastEl, noteEl, bookEl, drawOver.el, uiEl].forEach(n => { if (n) n.remove(); }); }
        ctx.events.on(document, 'keydown', key, { capture: true });
        return { onLoad, isArea: life.isArea, areaGrid: life.grid, begin, snap, at: place2, tick, frozen, esc: esc_, clickAt, drawGround, drawRoom, drawUnder, drawEntity, drawOver, onTalk, onFinal, onButton, onClose, mountUI, destroy, _test: { play, life, state, have, need, level, S: () => S, interact, near: () => near, reload } };
    }
    window.MainVillage = { create, KEY };
})();
