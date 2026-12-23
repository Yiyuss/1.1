// 防禦模式美術：全部用程式畫，不用圖檔。一個美術像素＝畫面 2px。
// 地面整張先烤好（1920×1080），畫的時候只搬看得到的那一塊。
(function () {
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s | 0, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    function noise(x, y, s) { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(X, Y, s) * (1 - u) + h2(X + 1, Y, s) * u) * (1 - v) + (h2(X, Y + 1, s) * (1 - u) + h2(X + 1, Y + 1, s) * u) * v; }
    const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

    // 小圖：畫完自動描深色外框
    function sprite(w, h, draw, line) {
        const c = cv(w, h), g = c.getContext('2d');
        const p = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
        const o = (cx, cy, rx, ry, col) => { g.fillStyle = col; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) g.fillRect(x, y, 1, 1); };
        draw(p, o, g);
        const d = g.getImageData(0, 0, w, h), a = d.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200, out = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push(x, y);
        g.fillStyle = line || '#43302c'; for (let i = 0; i < out.length; i += 2) g.fillRect(out[i], out[i + 1], 1, 1);
        return c;
    }
    const eyes = (p, x, y, gap, c) => { p(x, y, 2, 3, c || '#33222b'); p(x + gap, y, 2, 3, c || '#33222b'); p(x, y, 1, 1, '#fff'); p(x + gap, y, 1, 1, '#fff'); };
    const swirl = (o, x, y, r, a, b) => { o(x, y, r, r, a); for (let i = 0; i < 5; i++) { const t = i * 1.257, q = r * .55; o(x + Math.cos(t) * q, y + Math.sin(t) * q, r * .3, r * .3, b); } o(x, y, r * .28, r * .28, b); };

    const DEF = {
        // 糖果地圖
        lolly: [22, 38, (p, o) => { p(10, 18, 2, 19, '#fff6ea'); p(11, 18, 1, 19, '#d9c7b8'); swirl(o, 11, 11, 9.5, '#ff8fb4', '#fff1f6'); }],
        lolly2: [22, 38, (p, o) => { p(10, 18, 2, 19, '#fff6ea'); p(11, 18, 1, 19, '#d9c7b8'); swirl(o, 11, 11, 9.5, '#8fcdf5', '#f3fbff'); }],
        cane: [16, 32, (p) => { for (let i = 0; i < 24; i++) p(9, 7 + i, 4, 1, (i >> 2) % 2 ? '#ef6b78' : '#fff8f4'); for (let i = 0; i < 9; i++) p(4 + i, 3, 1, 4, (i >> 1) % 2 ? '#ef6b78' : '#fff8f4'); p(3, 6, 3, 5, '#ef6b78'); }],
        gum: [24, 18, (p, o) => { o(8, 11, 6.5, 6.5, '#8ed67c'); o(6, 8, 2, 2, '#c6f2b6'); o(17, 12, 5.5, 5.5, '#f6b04e'); o(15, 10, 1.6, 1.6, '#ffe0a6'); }],
        cotton: [34, 46, (p, o) => { p(15, 26, 5, 19, '#a8704a'); p(15, 26, 2, 19, '#c98d62'); o(10, 20, 9, 8, '#f48fb8'); o(24, 20, 9, 8, '#f48fb8'); o(17, 13, 12, 11, '#fbaed0'); o(13, 9, 6, 5, '#ffd3e6'); }],
        cupcake: [20, 22, (p, o) => { for (let i = 0; i < 12; i++) p(4 + (i >> 2), 12 + i * .75, 12 - (i >> 1), 1, i % 3 ? '#c98d62' : '#a8704a'); o(10, 9, 8, 5, '#fff0dc'); o(10, 5, 5, 4, '#fffaf2'); o(10, 2, 2, 2, '#ef5a6a'); }],
        // 雪地圖
        pine: [32, 48, (p) => { p(14, 38, 5, 9, '#7a5236'); for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const w = 4 + i * 1.5 + k * 4; p(16 - w / 2, 3 + k * 11 + i, w, 1, i < 5 ? '#f5fbff' : i > 11 ? '#2f6e5e' : '#3f8a74'); } }],
        crystal: [20, 26, (p) => { for (let i = 0; i < 22; i++) { const w = i < 7 ? 2 + i : i > 17 ? 26 - i : 8; p(9 - w / 2, 3 + i, w, 1, '#8fd9ee'); p(9 - w / 2, 3 + i, w / 3, 1, '#d8f6ff'); } for (let i = 0; i < 11; i++) { p(14, 13 + i, 4, 1, '#6fc3df'); p(14, 13 + i, 1, 1, '#c2eefb'); } }],
        snowman: [24, 34, (p, o) => { o(12, 25, 9, 8, '#eef6ff'); o(12, 13, 7, 7, '#ffffff'); p(6, 5, 12, 2, '#4a5670'); p(8, 1, 8, 5, '#4a5670'); p(9, 11, 2, 2, '#333'); p(14, 11, 2, 2, '#333'); p(12, 14, 4, 2, '#f39a4c'); p(6, 18, 12, 2, '#e0606e'); p(15, 19, 3, 6, '#e0606e'); }],
        mint: [22, 38, (p, o) => { p(10, 18, 2, 19, '#fff6ea'); swirl(o, 11, 11, 9.5, '#7fd9bf', '#f3fffb'); }],
        lamp: [16, 42, (p) => { p(7, 12, 2, 28, '#5a6680'); p(5, 39, 6, 2, '#465069'); p(4, 4, 8, 8, '#ffe39a'); p(6, 5, 3, 6, '#fffbe2'); p(3, 2, 10, 2, '#5a6680'); }],
        // 出怪口
        gate: [52, 50, (p, o) => { o(26, 27, 23, 23, '#f3e3cf'); for (let i = 0; i < 14; i++) { const t = Math.PI + i * Math.PI / 13; o(26 + Math.cos(t) * 20, 27 + Math.sin(t) * 20, 3.4, 3.4, i % 2 ? '#ef6b78' : '#fff8f4'); } o(26, 29, 16, 17, '#5b3a78'); o(26, 30, 12, 13, '#7a4fa0'); o(26, 31, 8, 9, '#a878cc'); o(26, 32, 3.5, 4, '#e6ccf7'); p(3, 44, 46, 6, '#c9a27a'); p(3, 44, 46, 2, '#e5c49c'); }],
        // 塔
        cannon: [34, 34, (p, o) => { o(17, 27, 13, 6, '#b98a5e'); o(17, 25, 12, 5, '#dcae80'); o(17, 18, 9, 8, '#f07f9f'); o(14, 14, 4, 3, '#ffc0d2'); for (let i = 0; i < 12; i++) p(19 + i * .7, 14 - i, 9, 1, i % 4 < 2 ? '#fff4ee' : '#ef6b78'); p(26, 1, 8, 3, '#6b4a56'); o(8, 27, 3, 3, '#8a5a3a'); o(26, 27, 3, 3, '#8a5a3a'); }],
        speaker: [28, 34, (p, o) => { p(4, 4, 20, 27, '#8b6fd0'); p(4, 4, 20, 2, '#b7a2ee'); p(4, 4, 2, 27, '#a48bdf'); o(14, 21, 7, 7, '#3f3560'); o(14, 21, 5, 5, '#6d5ba6'); o(14, 21, 2, 2, '#e8dcff'); o(14, 10, 4, 3.6, '#3f3560'); o(14, 10, 2, 1.8, '#e8dcff'); p(6, 31, 4, 2, '#554382'); p(18, 31, 4, 2, '#554382'); p(12, 1, 4, 3, '#ffd84d'); }],
        // 怪物
        JELLY: [26, 22, (p, o) => { o(13, 14, 11, 8, '#f57fb6'); o(13, 10, 9, 8, '#f99cc8'); o(9, 6, 3, 2, '#ffe0ee'); eyes(p, 8, 11, 8); p(12, 15, 3, 1, '#a83a72'); }],
        MINI: [16, 13, (p, o) => { o(8, 8, 6.5, 5, '#f99cc8'); o(6, 5, 2, 1.3, '#ffe0ee'); p(5, 7, 1, 2, '#33222b'); p(10, 7, 1, 2, '#33222b'); }],
        HEALER: [24, 26, (p, o) => { p(8, 13, 8, 11, '#fdf0dc'); p(8, 13, 2, 11, '#fffaf0'); o(12, 9, 10, 8, '#69c97b'); p(10, 3, 4, 11, '#ffffff'); p(6, 7, 12, 4, '#ffffff'); eyes(p, 9, 16, 4); }],
        GHOST: [24, 24, (p, o) => { o(12, 10, 9, 9, '#eaf1ff'); p(3, 10, 18, 9, '#eaf1ff'); for (let i = 0; i < 3; i++) p(3 + i * 7, 19, 4, 3, '#eaf1ff'); p(3, 10, 2, 9, '#ffffff'); o(8, 6, 3, 2, '#ffffff'); eyes(p, 8, 9, 6, '#5469a8'); p(11, 14, 2, 2, '#5469a8'); }],
        KING_GIANT: [54, 58, (p, o) => { o(16, 50, 7, 6, '#a65f43'); o(38, 50, 7, 6, '#a65f43'); o(27, 37, 20, 16, '#c67d58'); o(27, 35, 17, 13, '#dc9870'); o(6, 34, 6, 8, '#c67d58'); o(48, 34, 6, 8, '#c67d58'); o(27, 17, 14, 13, '#dc9870'); p(15, 9, 24, 4, '#fff6ee'); for (let i = 0; i < 5; i++) p(15 + i * 5, 13, 3, 2 + i % 2 * 2, '#fff6ee'); eyes(p, 20, 17, 11); p(22, 24, 10, 2, '#7a3b2c'); p(23, 26, 2, 2, '#fff'); p(29, 26, 2, 2, '#fff'); o(27, 33, 2.4, 2.4, '#ef5a6a'); o(27, 41, 2.4, 2.4, '#7fd07a'); p(20, 2, 14, 3, '#ffd84d'); for (let i = 0; i < 3; i++) p(20 + i * 6, 0, 2, 3, '#ffd84d'); }],
        KING_QUEEN: [58, 56, (p, o) => { o(29, 40, 27, 14, '#d4589c'); o(29, 34, 22, 16, '#ee7db8'); o(29, 25, 16, 15, '#f8a3cf'); o(21, 16, 5, 4, '#ffdcee'); o(10, 42, 4, 3, '#f8a3cf'); o(47, 44, 4, 3, '#f8a3cf'); eyes(p, 21, 25, 13); p(26, 33, 7, 2, '#94306a'); p(18, 9, 22, 4, '#ffd84d'); for (let i = 0; i < 4; i++) p(18 + i * 6, 4, 4, 5, '#ffd84d'); p(28, 9, 3, 3, '#6fc3f0'); }],
        KING_DRAGON: [64, 60, (p, o) => { for (let i = 0; i < 16; i++) { p(2 + i, 14 + i * .8, 16 - i * .6, 2, '#8e4a22'); p(46 + i * .1, 14 + i * .8, 16 - i, 2, '#8e4a22'); } o(32, 42, 18, 16, '#b8682c'); o(32, 45, 11, 12, '#f2c078'); o(20, 56, 6, 4, '#8e4a22'); o(44, 56, 6, 4, '#8e4a22'); o(32, 20, 14, 12, '#cc7a36'); o(32, 26, 9, 6, '#e39a52'); p(19, 4, 4, 9, '#fff0cf'); p(41, 4, 4, 9, '#fff0cf'); eyes(p, 24, 16, 14, '#c0202a'); p(27, 26, 2, 1, '#6b3214'); p(35, 26, 2, 1, '#6b3214'); p(25, 30, 14, 2, '#6b3214'); p(26, 32, 2, 2, '#fff'); p(36, 32, 2, 2, '#fff'); }],
        // 上方資訊的小圖
        i_gold: [16, 16, (p, o) => { p(3, 9, 10, 4, '#8fa3bd'); p(6, 3, 4, 7, '#a9bbd1'); p(3, 9, 10, 1, '#d3deea'); p(6, 3, 2, 7, '#d3deea'); }],
        i_wave: [16, 16, (p) => { p(4, 2, 1, 12, '#e6d5bb'); p(5, 3, 8, 5, '#ef6b78'); p(5, 3, 8, 1, '#ffa7b0'); }],
        i_timer: [16, 16, (p) => { p(3, 1, 10, 2, '#d39a5f'); p(3, 13, 10, 2, '#d39a5f'); for (let i = 0; i < 5; i++) { p(4 + i, 3 + i, 8 - i * 2, 1, '#bfe6f5'); p(4 + i, 12 - i, 8 - i * 2, 1, '#ffd84d'); } p(7, 7, 2, 2, '#ffd84d'); }],
        i_remain: [16, 16, (p, o) => { o(8, 8, 6, 6, '#b48be8'); p(5, 6, 2, 3, '#fff'); p(9, 6, 2, 3, '#fff'); p(6, 7, 1, 2, '#333'); p(10, 7, 1, 2, '#333'); }],
        i_kill: [16, 16, (p) => { for (let i = 0; i < 10; i++) { p(3 + i, 12 - i, 2, 2, '#dfe7f0'); p(12 - i, 12 - i, 2, 2, '#b3c0cf'); } p(2, 11, 3, 3, '#a8704a'); p(11, 11, 3, 3, '#a8704a'); }],
        i_base: [16, 16, (p, o) => { o(5.5, 6, 3.6, 3.6, '#ff6b84'); o(10.5, 6, 3.6, 3.6, '#ff6b84'); for (let i = 0; i < 6; i++) p(3 + i, 8 + i, 10 - i * 2, 1, '#ff6b84'); p(4, 4, 2, 2, '#ffd0d8'); }]
    };
    const cache = {};
    function art(n) { if (cache[n]) return cache[n]; const d = DEF[n]; if (!d) return null; const c = sprite(d[0], d[1], d[2]); c.artW = d[0] * 2; c.artH = d[1] * 2; return cache[n] = c; }
    const urls = {}, url = n => urls[n] || (urls[n] = art(n) ? art(n).toDataURL() : '');

    // 有頭像的怪：裁成圓形、加一圈代表種類的顏色，不再是方塊
    const RING = { ZOMBIE: ['#c9b6e4', '#7d5fa8'], FAST_ZOMBIE: ['#ffe27a', '#d18f1b'], TANK_ZOMBIE: ['#cfd8e6', '#6b7a94'], BOSS_ZOMBIE: ['#ff9a86', '#b5302a'] };
    const SHOW = { ZOMBIE: 38, FAST_ZOMBIE: 34, TANK_ZOMBIE: 46, BOSS_ZOMBIE: 58 };
    const token = {};
    function enemy(type, image) {
        if (DEF[type]) return art(type);
        if (token[type]) return token[type]; if (!image) return null;
        const S = SHOW[type] || 38, c = cv(S, S), g = c.getContext('2d'), R = RING[type] || RING.ZOMBIE, m = S / 2;
        g.fillStyle = '#3a2c44'; g.beginPath(); g.arc(m, m, m, 0, 7); g.fill(); g.fillStyle = R[1]; g.beginPath(); g.arc(m, m, m - 1.5, 0, 7); g.fill(); g.fillStyle = R[0]; g.beginPath(); g.arc(m, m, m - 3.5, 0, 7); g.fill();
        g.save(); g.beginPath(); g.arc(m, m, m - 4.5, 0, 7); g.clip();
        const iw = image.width, ih = image.height, k = (S - 9) / Math.min(iw, ih); g.drawImage(image, m - iw * k / 2, 4.5, iw * k, ih * k); g.restore();
        if (type === 'TANK_ZOMBIE') { const x = S - 15, y = S - 17; g.fillStyle = '#3a2c44'; g.fillRect(x, y, 14, 10); g.fillRect(x + 2, y + 10, 10, 4); g.fillRect(x + 4, y + 13, 6, 3); g.fillStyle = '#9fb6d8'; g.fillRect(x + 2, y + 2, 10, 8); g.fillRect(x + 4, y + 9, 6, 4); g.fillStyle = '#e3edfb'; g.fillRect(x + 2, y + 2, 5, 7); }
        c.artW = S; c.artH = S; return token[type] = c;
    }

    // 影子、減速光環：同樣大小只畫一次
    const small = {};
    function shadow(w) { const k = 's' + w; if (small[k]) return small[k]; const c = cv(Math.ceil(w * .8), Math.ceil(w * .3)), g = c.getContext('2d'); g.fillStyle = 'rgba(50,30,60,.22)'; g.beginPath(); g.ellipse(c.width / 2, c.height / 2, w * .38, w * .13, 0, 0, 7); g.fill(); return small[k] = c; }
    function slowRing(w) {
        const k = 'r' + w; if (small[k]) return small[k]; const S = Math.round(w + 34), c = cv(S, S), g = c.getContext('2d'), m = S / 2, r = w / 2;
        g.fillStyle = 'rgba(100,150,255,.6)'; g.beginPath(); g.arc(m, m, r + 7, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,235,255,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(m, m, r + 5, 0, 7); g.stroke();
        g.fillStyle = '#dff4ff'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(m + Math.cos(i * 1.047) * (r + 11)) - 2, Math.round(m + Math.sin(i * 1.047) * (r + 11)) - 2, 4, 4); return small[k] = c;
    }

    const RIM = { ARROW: '#e9a93a', MAGIC: '#9a63d8', SLOW: '#4aa9dc', CANNON: '#e0607f', SPEAKER: '#7d63c8' };
    function stand(type, L, branch) {
        const k = 't' + type + L + (branch || ''); if (small[k]) return small[k]; const c = cv(76, 40), g = c.getContext('2d'), x = 38, y = 18;
        const E = (dy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y + dy, rx, ry, 0, 0, 7); g.fill(); }, D = (cx, cy, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.fill(); };
        E(5, 35, 14, 'rgba(50,30,60,.25)'); E(3, 32, 12, '#b9a58c'); E(0, 32, 12, L >= 5 ? '#fff0bd' : L >= 3 ? '#f4e6cf' : '#e5d8c4');
        g.strokeStyle = RIM[type] || '#999'; g.lineWidth = branch ? 3 : 1.5; g.beginPath(); g.ellipse(x, y, 29, 10, 0, 0, 7); g.stroke();
        for (let i = 0; i < L; i++) { const q = x - (L - 1) * 5 + i * 10; D(q, y + 12, 6, '#4a3327'); D(q, y + 12, 4, i < 3 ? '#ffd84d' : branch === 'B' ? '#ff8a6b' : '#7fe0ff'); }
        return small[k] = c;
    }

    // ===== 地面 =====
    const THEME = {
        candy: { base: ['#8ccf6d', '#83c765', '#97d678'], speck: '#76b95b', road: ['#ecd3a9', '#e7cca0', '#f0dab4', '#e3c698'], line: '#d5b688', edge: '#c39a68', tuft: '#6cab50', dots: ['#ff9fc0', '#ffe07a', '#ffffff', '#9fd4f5', '#c9a4ee'], props: ['lolly', 'cotton', 'cane', 'gum', 'cupcake', 'lolly2', 'cotton'] },
        snow: { base: ['#e4eef6', '#dae7f1', '#eef5fa'], speck: '#cfdfec', road: ['#a3bad0', '#9cb4cb', '#abc1d5', '#96aec6'], line: '#8aa3bd', edge: '#f7fbfe', tuft: '#c3d5e4', dots: ['#ffffff', '#bfe6f3', '#c6f0e2', '#f7fbfe', '#d5def0'], props: ['pine', 'pine', 'crystal', 'mint', 'pine', 'snowman', 'lamp'] }
    };
    const SEG = m => m.paths.map(p => { const a = [], c = p.path; let s = c[0]; for (let i = 1; i < c.length; i++) { const n = c[i + 1]; if (!n || (n.row - c[i].row) !== (c[i].row - c[i - 1].row) || (n.col - c[i].col) !== (c[i].col - c[i - 1].col)) { a.push([s.col * 80 + 40, s.row * 80 + 40, c[i].col * 80 + 40, c[i].row * 80 + 40]); s = c[i]; } } return a; }).flat();
    let last = null;
    function ground(map, cfg) {
        const key = cfg.MAPDEF.id + '/' + cfg.DIFF.id; if (last && last.key === key) return last.canvas;
        const T = THEME[cfg.MAPDEF.theme], W = 1920, H = 1080, c = cv(W, H), g = c.getContext('2d', { alpha: false }), d = g.createImageData(W, H), a = d.data, segs = SEG(map), B = cfg.BASE;
        const tint = cfg.DIFF.tint ? hex(cfg.DIFF.tint[0]).map((v, i) => 1 - cfg.DIFF.tint[1] * (cfg.MAPDEF.theme === 'snow' ? [.9, .62, .5][i] : 1) * (1 - v / 255) * 1.6) : [1, 1, 1];
        const col = s => s.map(hex), base = col(T.base), road = col(T.road), line = hex(T.line), edge = hex(T.edge), tuft = hex(T.tuft), speck = hex(T.speck);
        const N = 20, NW = W / N, near = new Array(NW * H / N);   // 每 20×20 只留附近的路段，烤圖才快
        for (let j = 0; j < H / N; j++) for (let i = 0; i < NW; i++) { const x = i * 40 + 20, y = j * 40 + 20; near[j * NW + i] = segs.filter(s => x > Math.min(s[0], s[2]) - 100 && x < Math.max(s[0], s[2]) + 100 && y > Math.min(s[1], s[3]) - 100 && y < Math.max(s[1], s[3]) + 100); }
        const bd = (x, y) => (Math.hypot((x - B.X) / 170, (y - B.Y) / 120) - 1) * 140;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const wx = x * 2, wy = y * 2, i = (y * W + x) * 4, n = noise(x / 60, y / 60, 1) * .6 + noise(x / 17, y / 17, 2) * .4;
            let q = n < .42 ? base[1] : n > .6 ? base[2] : base[0], m = 1; if (h2(x >> 1, y, 5) > .985) q = speck;
            let sd = bd(wx, wy); for (const s of near[Math.floor(y / N) * NW + Math.floor(x / N)]) { const dx = Math.max(Math.min(s[0], s[2]) - wx, 0, wx - Math.max(s[0], s[2])), dy = Math.max(Math.min(s[1], s[3]) - wy, 0, wy - Math.max(s[1], s[3])); sd = Math.min(sd, Math.hypot(dx, dy) - 33); }
            if (sd < 14) {
                sd += (noise(x / 7, y / 7, 3) - .5) * 9;
                if (sd < 0) {
                    const L = 17, X = Math.floor(x / L), Y = Math.floor(y / L); let b1 = 99, b2 = 99, id = 0;
                    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const ax = (X + u + .2 + .6 * h2(X + u, Y + v, 1)) * L, ay = (Y + v + .2 + .6 * h2(X + u, Y + v, 2)) * L, t = Math.hypot(x - ax, (y - ay) * 1.15); if (t < b1) { b2 = b1; b1 = t; id = h2(X + u, Y + v, 7); } else if (t < b2) b2 = t; }
                    q = b2 - b1 < 1.3 ? line : road[Math.floor(id * road.length)]; if (sd > -6) m = .95;
                } else if (sd < 5) q = edge; else if (sd < 8 && h2(x >> 1, y >> 1, 9) > .5) q = tuft;
            }
            a[i] = q[0] * m * tint[0]; a[i + 1] = q[1] * m * tint[1]; a[i + 2] = q[2] * m * tint[2]; a[i + 3] = 255;
        }
        g.putImageData(d, 0, 0);
        const r = rng(77), free = (x, y) => { const e = map.getCellAt(x * 2, y * 2); return e && !e.isPath && Math.hypot(x * 2 - B.X, y * 2 - B.Y) > 190; };
        for (let k = 0; k < 900; k++) { const x = Math.floor(r() * W), y = Math.floor(r() * H), f = T.dots[Math.floor(r() * T.dots.length)]; if (!free(x, y) || !free(x + 4, y + 4)) continue; g.fillStyle = f; if (k % 3) { g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y - 1, 1, 3); } else { g.fillRect(x, y, 2, 2); g.fillRect(x + 4, y + 2, 2, 2); } }
        last = { key, canvas: c }; return c;
    }
    // 會擋視線的大裝飾：只擺在沒蓋塔的格子，蓋塔就讓開；路旁和主堡旁不擺
    function props(map, cfg) {
        const T = THEME[cfg.MAPDEF.theme], r = rng(cfg.MAPDEF.id.length * 131 + cfg.BASE.X), out = [];
        map.buildableCells.forEach(c => { if (r() > .115 || Math.hypot(c.centerX - cfg.BASE.X, c.centerY - cfg.BASE.Y) < 330) return; out.push({ cell: c, img: art(T.props[Math.floor(r() * T.props.length)]), x: c.centerX + Math.floor(r() * 14 - 7), y: c.y + 74 }); });
        return out.sort((a, b) => a.y - b.y);
    }
    function drawGround(ctx, map, cfg, camX, camY, vw, vh) {
        const g = ground(map, cfg), x = Math.floor(camX / 2) * 2, y = Math.floor(camY / 2) * 2, w = Math.min(vw + 2, 3840 - x), h = Math.min(vh + 2, 2160 - y);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(g, x / 2, y / 2, w / 2, h / 2, x, y, w, h);
    }

    window.TDArt = { art, url, enemy, shadow, slowRing, stand, ground, drawGround, props, THEME, has: n => !!DEF[n] };
})();
