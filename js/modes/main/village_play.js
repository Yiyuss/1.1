// 冒險村莊第二批：日夜、節日、釣魚、做鬆餅、村莊聚會。
// 由 village.js 建立；台詞在 village_data.js。
(function () {
    const D = window.VillageData, A = window.VillageArt;

    // ===== 節日：照日期自動，過年和中秋照農曆 =====
    // 手動切換只有在自己電腦開的時候才有，放上網站後永遠照日期（跟冒險模式同一套規則）
    const LOCAL_ONLY = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    const FEST = { xmas: '聖誕節', newyear: '過年', moon: '中秋節', hallow: '萬聖節' };
    function byDate(d) {
        const m = d.getMonth() + 1, n = d.getDate();
        if ((m === 12 && n >= 15) || (m === 1 && n === 1)) return 'xmas'; if ((m === 10 && n >= 20) || (m === 11 && n <= 2)) return 'hallow';
        try { const p = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(d), g = (t) => (p.find(x => x.type === t) || {}).value || '', M = parseInt(g('month'), 10), N = parseInt(g('day'), 10), leap = /bis/.test(g('month')); if (!leap) { if ((M === 12 && N >= 24) || (M === 1 && N <= 15)) return 'newyear'; if (M === 8 && N >= 10 && N <= 17) return 'moon'; } } catch (_) { }
        return null;
    }
    // 0 白天～1 深夜；warm 是清晨黃昏的橘色
    function light(h) {
        const k = (a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
        const dark = h < 12 ? 1 - k(4.5, 6.5) : k(17.5, 19.5), warm = h < 12 ? Math.max(0, 1 - Math.abs(h - 6) / 1.3) : Math.max(0, 1 - Math.abs(h - 17.8) / 1.5); return { dark, warm };
    }

    function create(v) {
        const { S, write, toast, sfx, el, env } = v, player = env.player, M = env.MapSystem, art = A.img;
        S.fish = v.obj(S.fish); S.set = v.obj(S.set); S.cake = v.obj(S.cake); S.party = v.obj(S.party); S.cake.best = Math.min(3, +S.cake.best || 0); S.cake.made = Math.max(0, +S.cake.made || 0); S.cake.n = Math.max(0, +S.cake.n || 0);
        const P = S.party; P.st = [0, 1, 2].includes(P.st) ? P.st : 0; P.lan = Array.isArray(P.lan) ? P.lan : []; P.inv = v.obj(P.inv); P.fish = Math.max(0, +P.fish || 0); P.cake = Math.max(0, +P.cake || 0);

        const season = () => { const k = LOCAL_ONLY ? S.set.fest : null; return k === 'off' ? null : FEST[k] ? k : byDate(new Date()); };
        const hour = () => { const t = S.set.time; if (partyOn() && M.current === 'outdoor') return 20; if (t === 'day') return 12; if (t === 'night') return 22; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
        const isNight = () => light(hour()).dark > .6;

        // ===== 燈光和雪：一張 320×180 的小圖放大，畫得快 =====
        let sky = null, sg = null, hole = null, glow = null, skyOn = false;
        function mkRad(a, b) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, a); r.addColorStop(.45, a.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * .55) + ')')); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; }
        const flakes = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % 320, y: (i * 53) % 180, s: .25 + (i % 5) * .09, k: i }));
        function drawSky(camX, camY) {
            const out = v.isOut(M.current), L = light(hour()), snow = (M.current === 'outdoor' && season() === 'xmas') || M.current === 'snow', on = out && (L.dark > .02 || L.warm > .05 || snow);
            if (!sky) { sky = document.createElement('canvas'); sky.width = 320; sky.height = 180; sky.className = 'v-sky'; document.getElementById('viewport').appendChild(sky); sg = sky.getContext('2d'); hole = mkRad('rgba(0,0,0,1)', 'rgba(0,0,0,0)'); glow = mkRad('rgba(255,196,96,.5)', 'rgba(255,170,60,0)'); }
            if (on !== skyOn) { sky.style.display = on ? 'block' : 'none'; skyOn = on; } if (!on) return;
            const g = sg, q = (x) => x / 4; g.clearRect(0, 0, 320, 180);
            if (L.warm > .05) { g.fillStyle = `rgba(255,132,52,${.2 * L.warm})`; g.fillRect(0, 0, 320, 180); }
            if (L.dark > .02) {
                g.fillStyle = `rgba(16,22,66,${.6 * L.dark})`; g.fillRect(0, 0, 320, 180);
                const lights = []; for (const e of M.entities) { const w = e.light; if (w) for (const l of w) { const x = e.x + l[0] - camX, y = e.y + l[1] - camY; if (x > -l[2] && x < 1280 + l[2] && y > -l[2] && y < 720 + l[2]) lights.push([x, y, l[2], l[3] === undefined ? 1 : l[3]]); } }
                for (const e of M.entities) if (e.npcType) lights.push([e.x + e.width / 2 - camX, e.y + 30 - camY, 70, 0]);
                lights.push([player.x + 24 - camX, player.y + 34 - camY, 110, 0]);
                g.globalCompositeOperation = 'destination-out'; for (const l of lights) { g.globalAlpha = l[3] ? .95 : .4; g.drawImage(hole, q(l[0] - l[2]), q(l[1] - l[2]), q(l[2] * 2), q(l[2] * 2)); }
                g.globalCompositeOperation = 'source-over'; for (const l of lights) if (l[3]) { g.globalAlpha = L.dark * l[3] * .75; g.drawImage(glow, q(l[0] - l[2] * .8), q(l[1] - l[2] * .8), q(l[2] * 1.6), q(l[2] * 1.6)); } g.globalAlpha = 1;
            }
            if (snow) { g.fillStyle = 'rgba(255,255,255,.9)'; for (const f of flakes) { const x = ((f.x - camX * .25 + Math.sin(performance.now() / 900 + f.k) * 4) % 320 + 320) % 320, y = ((f.y - camY * .25 + performance.now() * .022 * (f.s + .5)) % 180 + 180) % 180, r = f.k % 3 ? 1 : 1.6; g.fillRect(x, y, r, r); } }
        }

        // ===== 擺東西 =====
        const LAN = [[1560, 1180], [2280, 1180], [1700, 1500], [2180, 1500]]; // 聚會要掛燈籠的四個地方
        const NPC_SIZE = { yiyu: [52, 60], margaret: [45, 60], earendel: [72, 60], baibaihong: [56, 45], abby: [64, 60] };
        const SEAT = { yiyu: [1900, 1230], margaret: [1790, 1330], lilylinglan: [2080, 1215], dada: [1840, 1470], loco: [1990, 1470], abby: [1815, 1235], pineapple: [1745, 1530], earendel: [2270, 1330], baibaihong: [1560, 1330], cygnus: [2190, 1440] };
        const partyOn = () => P.on === v.today();
        function onLoad(map, deco, add) {
            const f = season();
            if (map === 'outdoor') {
                for (const e of M.entities) { if (e.type === 'home') e.light = [[217, 306, 70, .8], [400, 306, 70, .8], [309, 215, 90, .8], [309, 330, 110]]; else if (e.type === 'img_house') e.light = [[e.width * .5, e.height - 70, 110]]; else if (e.artName === 'lamp') e.light = [[18, 18, 190]]; else if (e.artName === 'stallA' || e.artName === 'stallB') e.light = [[66, 60, 100, .8]]; }
                if (f === 'xmas') { deco('xtree', 2010, 1330, 16, 'fest').light = [[56, 80, 170]]; if (!partyOn()) { deco('gifts', 1960, 1450, 0); deco('gifts', 2120, 1452, 0); } deco('snowman', 1500, 1300, 14, 'fest'); deco('snowman', 2700, 1010, 14, 'fest'); }
                if (f === 'newyear') { for (const [x, y] of [[1700, 1140], [2130, 1140], [1240, 1000], [1360, 1000], [2990, 850], [3110, 850], [2590, 1960], [2720, 1960]]) deco('redlan', x, y, 0).light = [[14, 24, 90]]; deco('couplet', 1880, 1390, 12, 'fest'); }
                if (f === 'moon') { deco('moontable', 1960, 1380, 20, 'fest').light = [[40, 20, 130]]; for (const [x, y] of [[1560, 1130], [2320, 1130], [560, 1290], [700, 1290]]) deco('paperlan', x, y, 0).light = [[14, 24, 100]]; }
                if (f === 'hallow') { for (const [x, y] of [[1790, 1250], [2090, 1250], [1960, 1440], [1240, 1040], [3000, 900], [2590, 1995], [820, 640]]) deco('pumpkin', x, y, 0, 'fest').light = [[18, 20, 80]]; }
                if (P.st >= 1) LAN.forEach((p, i) => { const on = P.lan.includes(i) || P.st === 2, e = deco(on ? 'paperlan' : 'lanpole', p[0], p[1], 0, on ? null : 'lan' + i); if (on) e.light = [[14, 24, 130]]; });
                if (partyOn()) {
                    M.entities = M.entities.filter(e => !e.npcType);
                    for (const id of v.IDS) { const p = SEAT[id] || [1500 + (v.IDS.indexOf(id) % 8) * 100, 1580], z = NPC_SIZE[id] || v.sizeOf(id) || { cygnus: [72, 60], pineapple: [45, 60] }[id] || [52, 60]; add('npc', p[0], p[1], z[0], z[1], { npcType: id, domId: 'main-npc-party-' + id, layerId: 'npc', spriteSheet: null, spriteFrame: 0 }); }
                    deco('feast', 1888, 1330, 26).light = [[60, 20, 170]]; deco('garland', 1640, 1130, 0); deco('garland', 2030, 1130, 0);
                }
            } else if (partyOn()) M.entities = M.entities.filter(e => !e.npcType);
            if (map === 'indoor_D') add('spot', 440, 205, 80, 50, { spot: 'cook' });
        }

        // ===== 互動 =====
        const LABEL = { pond: '釣魚', cook: '做鬆餅', fest: '看一看' };
        const label = (s) => s.startsWith('lan') ? '掛燈籠' : LABEL[s];
        function look(s) {
            if (s === 'pond') { fishing(); return true; }
            if (s === 'cook') { if (v.IDS.includes('loco') && v.state('loco') !== 'done') { v.note(D.TEXT.noflour); return true; } cooking(); return true; }
            if (s === 'fest') { v.note(D.FEST_TEXT[season()] || ''); return true; }
            if (s.startsWith('lan')) { const i = +s.slice(3); if (P.st === 1 && !P.lan.includes(i)) { P.lan.push(i); write(); sfx('collect_exp'); v.reload(); toast('燈籠掛好了（' + P.lan.length + '／4）' + ready()); v.tracker(); } return true; }
            return false;
        }

        // ===== 小遊戲共用框 =====
        let box = null, loopId = 0, act = null;
        function open(title, html) { close(); player.targetX = null; box = el('v-book p-box', `<div class="v-panel p-panel"><header><h2>${title}</h2><button class="v-x">×</button></header>${html}</div>`); box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.v-x')) close(); }); }
        function close() { if (box) box.remove(); box = null; act = null; cancelAnimationFrame(loopId); }
        const $ = (s) => box.querySelector(s);
        function press(f) { act = f; const b = $('.p-act'); if (b) { let t = 0; const go = (e) => { e.preventDefault(); if (e.timeStamp - t < 60) return; t = e.timeStamp; if (act) act(); }; b.onpointerdown = go; } }
        function run(step) { cancelAnimationFrame(loopId); let last = performance.now(); const f = (t) => { if (!box) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (step(dt, t) !== false) loopId = requestAnimationFrame(f); }; loopId = requestAnimationFrame(f); }
        const icon = (n, k) => { const i = art(n); return `<img src="${i.src}" width="${i.artW * k}" height="${i.artH * k}" alt="">`; };

        // ===== 釣魚：等魚上鉤 → 指針進綠色時按，三次就釣到 =====
        function pickFish() { const pool = D.FISH.filter(f => (!f.night || isNight()) && f.maps.includes(M.current)), sum = pool.reduce((a, f) => a + f.w, 0); let r = Math.random() * sum; for (const f of pool) if ((r -= f.w) <= 0) return f; return pool[0]; }
        function fishing() {
            open({ beach: '海邊釣魚', forest: '溪邊釣魚', snow: '冰上釣魚' }[M.current] || '池塘釣魚', '<div class="p-stage p-water"><div class="p-float"></div><div class="p-bar"><i class="p-zone"></i><b class="p-pin"></b></div></div><p class="p-say"></p><button class="p-act">拋竿</button>');
            const say = (t) => { $('.p-say').textContent = t; }, btnT = (t) => { $('.p-act').textContent = t; }, fl = $('.p-float'), bar = $('.p-bar'), zone = $('.p-zone'), pin = $('.p-pin');
            let st = 'idle', wait = 0, f = null, hit = 0, miss = 0, pos = 0, dir = 1, z = .4, w = .2, T = 0;
            const idle = (t) => { st = 'idle'; bar.style.visibility = 'hidden'; fl.className = 'p-float'; fl.innerHTML = ''; say(t || '按「拋竿」開始。電腦可以按 E 或空白鍵。'); btnT('拋竿'); };
            const next = () => { w = Math.max(.12, .26 - f.hard * .05 - hit * .02); z = .05 + Math.random() * (.9 - w); zone.style.left = z * 100 + '%'; zone.style.width = w * 100 + '%'; };
            idle();
            press(() => {
                if (st === 'idle') { st = 'wait'; wait = 1.4 + Math.random() * 2.6; fl.className = 'p-float on'; say('等一下……浮標沉下去就按！'); btnT('拉'); }
                else if (st === 'wait') idle('太早拉了，魚被嚇跑了。');
                else if (st === 'bite') { f = pickFish(); st = 'pull'; hit = miss = 0; pos = 0; dir = 1; bar.style.visibility = 'visible'; fl.className = 'p-float on'; next(); say('指針走到綠色的時候按！（0／3）'); sfx('button_click2'); }
                else if (st === 'pull') { if (pos >= z - .012 && pos <= z + w + .012) { hit++; sfx('collect_exp'); if (hit >= 3) return caught(); next(); say('很好！（' + hit + '／3）'); } else { miss++; if (miss >= 2) return idle('啊，脫鉤了。再試一次吧。'); say('差一點！再失誤一次就會脫鉤。'); } }
            });
            function caught() {
                const cm = Math.round((f.min + Math.random() * (f.max - f.min)) * 10) / 10, r = v.obj(S.fish[f.id]), first = !r.n, best = cm > (+r.best || 0); S.fish[f.id] = { n: (+r.n || 0) + 1, best: Math.max(cm, +r.best || 0) }; if (P.st === 1 && f.id !== 'twig') P.fish++; write(); v.tracker();
                idle((first ? '第一次釣到' : '釣到') + f.name + '！　' + cm + ' 公分' + (best && !first ? '（新紀錄）' : '') + (P.st === 1 && f.id !== 'twig' ? '　聚會要用的魚 ' + Math.min(3, P.fish) + '／3' + ready() : '')); fl.className = 'p-float show'; fl.innerHTML = icon('fish_' + f.id, 2); btnT('再釣一次'); sfx(first ? 'level_up' : 'level_up2');
            }
            run((dt) => { T += dt; if (st === 'wait' && (wait -= dt) <= 0) { st = 'bite'; T = 0; fl.className = 'p-float bite'; say('就是現在！'); sfx('button_click'); } else if (st === 'bite' && T > 1.1) idle('魚跑掉了，再試一次。'); else if (st === 'pull') { pos += dir * dt * (.62 + f.hard * .16); if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } pin.style.left = pos * 100 + '%'; } });
        }

        // ===== 做鬆餅：看好火候翻三次，再照單子放配料 =====
        function cooking() {
            open('今天也來做鬆餅', '<div class="p-stage p-kitchen"><div class="p-pan"><div class="p-cake"></div></div><div class="p-plate"></div></div><p class="p-say"></p><div class="p-row"><button class="p-act">下鍋</button></div>');
            const cake = $('.p-cake'), plate = $('.p-plate'), say = (t) => { $('.p-say').textContent = t; }, tops = Object.keys(D.TOPPING), order = tops.slice().sort(() => Math.random() - .5).slice(0, 2);
            let n = 0, good = 0, heat = 0, st = 'idle', speed = 1; const col = (h) => h < .45 ? '#f6e3b4' : h < .62 ? '#eec681' : h < .82 ? '#d9963f' : h < .95 ? '#a8622a' : '#5b3620';
            say('單子上寫著：' + order.map(k => D.TOPPING[k]).join('＋') + '。先記起來，再下鍋。'); cake.style.visibility = 'hidden';
            press(() => {
                if (st === 'idle') { st = 'cook'; heat = 0; speed = .36 + n * .07; cake.style.visibility = 'visible'; say('變成金黃色的時候翻面！（第 ' + (n + 1) + ' 片）'); $('.p-act').textContent = '翻面'; }
                else if (st === 'cook') { const ok = heat >= .62 && heat < .82; if (ok) good++; n++; plate.insertAdjacentHTML('beforeend', `<i style="background:${col(heat)};bottom:${8 + n * 11}px"></i>`); cake.style.visibility = 'hidden'; sfx(ok ? 'collect_exp' : 'button_click2'); const w = ok ? '金黃色，剛剛好！' : heat < .62 ? '還有點生。' : '有點焦了。'; if (n >= 3) return top(w); st = 'idle'; say(w + '　下一片。'); $('.p-act').textContent = '下鍋'; }
            });
            function top(w) {
                st = 'top'; act = null; const got = []; say(w + '　單子上要放什麼？選兩樣。'); $('.p-row').innerHTML = tops.map(k => `<button class="p-top" data-k="${k}">${D.TOPPING[k]}</button>`).join('');
                $('.p-row').onclick = (e) => { const b = e.target.closest('.p-top'); if (!b || b.disabled || got.length >= 2) return; b.disabled = true; got.push(b.dataset.k); v.click(); plate.insertAdjacentHTML('beforeend', `<u class="t-${b.dataset.k}"></u>`); if (got.length === 2) done(got.every(k => order.includes(k))); };
            }
            function done(right) {
                const star = Math.max(1, (good >= 2 ? 1 : 0) + (good === 3 ? 1 : 0) + (right ? 1 : 0)), first = !S.cake.day || S.cake.day !== v.today(); S.cake.made++; S.cake.best = Math.max(S.cake.best, star); let more = '';
                if (star >= 2 && S.cake.n < 5) { S.cake.n++; more = '　帶一份走，可以送人。'; } if (P.st === 1 && star === 3) { P.cake = 1; more += '　聚會的鬆餅也有了！' + ready(); } S.cake.day = v.today(); write(); v.tracker(); sfx(star === 3 ? 'level_up' : 'level_up2');
                say('★'.repeat(star) + '☆'.repeat(3 - star) + (right ? '　配料都對了！' : '　配料拿錯了，不過也很好吃。') + more); $('.p-row').onclick = null; $('.p-row').innerHTML = '<button class="p-act">再做一份</button>'; press(cooking);
            }
            run((dt) => { if (st === 'cook') { heat += dt * speed; cake.style.background = col(heat); if (heat > 1.1 && act) act(); } });
        }

        // ===== 村莊聚會 =====
        const others = () => v.IDS.filter(id => id !== 'yiyu'), needInv = () => Math.min(5, others().length), invN = () => Object.keys(P.inv).filter(k => v.IDS.includes(k)).length;
        const canStart = () => P.st === 0 && v.IDS.every(id => v.state(id) === 'done');
        const allReady = () => P.st === 1 && P.lan.length >= 4 && P.fish >= 3 && P.cake >= 1 && invN() >= needInv();
        const ready = () => allReady() ? '　都準備好了，回去找伊鬱！' : '';
        const host = () => v.IDS.includes('yiyu') ? 'yiyu' : v.IDS[0];
        function talkButtons(id) { const h = []; if (id === host()) { if (canStart()) h.push(['v-party', '村莊聚會？', 1]); else if (P.st === 1) h.push(['v-party', allReady() ? '都準備好了！' : '聚會還差什麼？', allReady()]); else if (P.st === 2 && !partyOn()) h.push(['v-party', '再辦一次聚會', 0]); } else if (P.st === 1 && !P.inv[id]) h.push(['v-invite', '邀請參加聚會', 1]); if (S.cake.n > 0 && !S.day.cake[id]) h.push(['v-cake', '送一份鬆餅', 0]); return h; }
        function onButton(b, id, say, menu) {
            if (b === 'v-invite') { P.inv[id] = 1; write(); v.tracker(); toast('邀請了 ' + invN() + '／' + needInv() + ' 位' + ready()); menu(D.INVITE[id]); return true; }
            if (b === 'v-cake') { S.cake.n--; S.day.cake[id] = 1; v.grow(id, 10); write(); menu(D.CAKE[id]); return true; }
            if (b === 'v-party') {
                if (canStart()) say(D.PARTY.offer, () => { P.st = 1; write(); v.reload(); v.tracker(); toast('開始準備村莊聚會'); menu(D.PARTY.wait); });
                else if (allReady() || P.st === 2) say(P.st === 2 ? D.PARTY.again : D.PARTY.start, () => { P.st = 2; P.on = v.today(); write(); env.closeDialogue(); M.load('outdoor'); player.x = 1950; player.y = 1530; v.tracker(); sfx('level_up'); toast('村莊聚會開始了！去和大家聊聊吧'); });
                else menu('還差：' + need().filter(q => q[1] < q[2]).map(q => q[0] + ' ' + q[1] + '／' + q[2]).join('、') + '。');
                return true;
            }
            return false;
        }
        const need = () => [['掛燈籠', P.lan.length, 4], ['釣魚', Math.min(3, P.fish), 3], ['三顆星鬆餅', P.cake ? 1 : 0, 1], ['邀請村民', Math.min(needInv(), invN()), needInv()]];
        const greet = (id) => { if (!D.PARTY.lines[id]) return null; if (partyOn() && M.current === 'outdoor') return D.PARTY.lines[id]; const f = season(); return f && Math.random() < .5 && !['earendel', 'baibaihong'].includes(id) ? D.FEST_CHAT[f][Math.floor(Math.random() * D.FEST_CHAT[f].length)] : null; };
        const track = () => P.st === 1 ? { title: '準備村莊聚會', text: allReady() ? '都好了，回去找伊鬱' : need().filter(q => q[1] < q[2]).map(q => q[0] + ' ' + q[1] + '／' + q[2]).join('　'), ready: allReady() } : canStart() ? { title: '大家好像在討論什麼', text: '去主屋找伊鬱', ready: true } : partyOn() ? { title: '村莊聚會', text: '今天整天都在廣場', ready: true } : null;

        // ===== 手帳 =====
        function book() { return '<h3>釣到的魚　' + D.FISH.filter(f => S.fish[f.id]).length + '／' + D.FISH.length + '</h3><div class="v-grid">' + D.FISH.map(f => { const r = S.fish[f.id]; return `<div class="v-card ${r ? '' : 'off'}"><div class="v-face p-fish">${r ? icon('fish_' + f.id, 1) : ''}</div><div><b>${r ? f.name : '？？？'}</b><small>${r ? '釣到 ' + r.n + ' 次<br>最大 ' + r.best + ' 公分' : f.maps.filter(m => S.seen[m]).map(m => v.names[m]).join('、') + (f.night ? '　晚上' : '') || '別的地圖'}</small></div></div>`; }).join('') + `</div><h3>鬆餅</h3><p>做過 ${S.cake.made} 份　最好 ${'★'.repeat(S.cake.best)}${'☆'.repeat(3 - S.cake.best)}　身上有 ${S.cake.n} 份</p><h3>村莊聚會</h3><p>${P.st === 2 ? '辦過了。想再辦一次，去找伊鬱。' : P.st === 1 ? need().map(q => q[0] + ' ' + q[1] + '／' + q[2]).join('　') : '大家的小任務都完成以後，伊鬱會有個提議。'}</p>`; }
        function settings() {
            const opt = (k, list) => list.map(o => `<button data-set="${k}:${o[0]}" class="${(S.set[k] || 'auto') === o[0] ? 'on' : ''}">${o[1]}</button>`).join('');
            return `<p>時間　<span class="p-opt">${opt('time', [['auto', '跟現實一樣'], ['day', '一直白天'], ['night', '一直晚上']])}</span></p><p>節日　${season() ? '現在是' + FEST[season()] : '現在沒有節日'}（照日期自動開始）</p>` + (LOCAL_ONLY ? `<p>節日測試（只有自己電腦看得到）　<span class="p-opt">${opt('fest', [['auto', '照日期'], ['off', '關閉']].concat(Object.keys(FEST).map(k => [k, FEST[k]])))}</span></p>` : '');
        }
        function setOpt(s) { const [k, x] = s.split(':'); if (k === 'time' || (k === 'fest' && LOCAL_ONLY)) { S.set[k] = x; write(); v.reload(); } }
        return { onLoad, look, label, drawSky, isNight, close, isOpen: () => !!box, act: () => { if (act) act(); }, talkButtons, onButton, greet, track, book, settings, setOpt, destroy() { close(); if (sky) sky.remove(); }, _test: { season, partyOn, allReady, P, light, fishState: () => box && box.querySelector('.p-float').className } };
    }
    window.VillagePlay = { create, byDate, light, LOCAL_ONLY };
})();
