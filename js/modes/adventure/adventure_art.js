// 冒險模式美術層（只管畫，不碰數值、碰撞、存檔）
// - 全部用程式畫成像素圖：一個像素＝畫面 2px，一格 16×16 像素。沒有額外圖檔要下載。
// - 載入順序：index.html 先載本檔，再載 game.js。IDS／BLOCKS／tiles 等在執行時才讀。
// - 加新方塊：實心材質加一行到 MAT；道具圖示加到 ITEM。都沒加也會自動把舊圖示像素化＋描邊。
// - 說明：docs/ai/ADVENTURE.md「美術層」
const ART = (function () {
    'use strict';
    const N = 16, S = 32, OUT = '#1d1722';
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
    const rng = (s) => { let a = Math.imul(s + 1, 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const hex = (a) => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
    const shade = (c, k) => hex(rgb(c).map(v => v * k));
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

    // ---------- 像素網格 → 畫布 ----------
    function paint(px, w, h, scale) {
        const c = cv(w * scale, h * scale), g = c.getContext('2d');
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = px[y * w + x]; if (v) { g.fillStyle = v; g.fillRect(x * scale, y * scale, scale, scale); } }
        return c;
    }
    function art(rows, pal, scale) {
        const h = rows.length, w = Math.max.apply(null, rows.map(r => r.length)), px = new Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < rows[y].length; x++) { const k = rows[y][x]; if (k !== '.' && k !== ' ') px[y * w + x] = pal[k] || OUT; }
        return paint(px, w, h, scale || 2);
    }

    // ---------- 材質 ----------
    // c = [暗, 中, 亮, 最亮]
    let MAT = null, ITEM_DONE = false; const GRID = {}; // GRID：別的檔案加的花紋
    function initMat() {
        const dirt = ['#5b3a29', '#7a4f36', '#8f6144', '#a87a57'], stone = ['#4d5262', '#6d7385', '#858c9d', '#a3aab8'];
        const ore = (g, base) => ({ k: 'rock', c: base || stone, ore: g });
        MAT = {
            [IDS.DIRT]: { k: 'soil', c: dirt }, [IDS.GRASS]: { k: 'soil', c: dirt, top: ['#2f7a3a', '#48a24a', '#6cc458', '#a4e070'] },
            [IDS.STONE]: { k: 'rock', c: stone }, [IDS.BEDROCK]: { k: 'rock', c: ['#15131c', '#24212e', '#312d3e', '#413c50'] },
            [IDS.SAND]: { k: 'sand', c: ['#c79a54', '#e2bd74', '#efd394', '#fbe8b8'] },
            [IDS.SNOW]: { k: 'sand', c: ['#b4cce2', '#dceaf5', '#eef6fb', '#ffffff'] },
            [IDS.ICE]: { k: 'ice', c: ['#6fb0d8', '#96cdea', '#bce4f5', '#ecfbff'] },
            [IDS.ASH]: { k: 'soil', c: ['#35303a', '#4a434e', '#5b5360', '#736a78'] },
            [IDS.MUD]: { k: 'soil', c: ['#4a3437', '#614549', '#74555a', '#8b6b6e'] },
            [IDS.JUNGLE_GRASS]: { k: 'soil', c: ['#4a3437', '#614549', '#74555a', '#8b6b6e'], top: ['#1f6b3f', '#2f9450', '#59bf52', '#b0ea5c'] },
            [IDS.CLAY]: { k: 'soil', c: ['#9a5f4c', '#b87762', '#cd8f79', '#e0aa95'] },
            [IDS.EBONSTONE]: { k: 'rock', c: ['#3c2a58', '#573f7c', '#6f5599', '#9079b8'] },
            [IDS.TILLED_DIRT]: { k: 'till', c: ['#43291d', '#5f3c2a', '#744c36', '#8c6248'] },
            [IDS.PLANKS]: { k: 'plank', c: ['#7a4a2a', '#a86c3f', '#c0834f', '#d9a26b'] },
            [IDS.BRICKS]: { k: 'brick', c: ['#434858', '#747b8d', '#8e95a5', '#aab1be'] },
            [IDS.RED_BRICK]: { k: 'brick', c: ['#6e2f2c', '#b0504a', '#c96a5f', '#e08c7c'] },
            [IDS.HELL_BRICK]: { k: 'brick', c: ['#2e1a22', '#6e2f36', '#8c4040', '#b45c4c'] },
            [IDS.SUNPLATE]: { k: 'brick', c: ['#a8743a', '#e6b850', '#f6d677', '#fff0b0'] },
            [IDS.HELLSTONE]: { k: 'soil', c: ['#35303a', '#4a434e', '#5b5360', '#736a78'], ore: ['#8f1f1a', '#e8502a', '#ffc24a'] },
            [IDS.COAL_ORE]: ore(['#15151c', '#2b2c38', '#5b5d70']), [IDS.IRON_ORE]: ore(['#7d4f3c', '#c08a68', '#f0c8a4']),
            [IDS.GOLD_ORE]: ore(['#a86a14', '#f0b52c', '#fff09a']), [IDS.DIAMOND_ORE]: ore(['#1f7fa8', '#4fd2ee', '#e4fdff']),
            [IDS.RUBY_ORE]: ore(['#8c1732', '#e63956', '#ffb3bd']), [IDS.SAPPHIRE_ORE]: ore(['#1c3c9c', '#3f78ee', '#b4d2ff']),
            [IDS.EMERALD_ORE]: ore(['#0f6a40', '#2cc072', '#b6ffd2']),
            [IDS.GEMSPARK_RED]: { k: 'glow', c: ['#c03848', '#ff7b86', '#ffb0b4', '#fff0ee'] },
            [IDS.GEMSPARK_BLUE]: { k: 'glow', c: ['#3560c8', '#74a8ff', '#aed0ff', '#f0f8ff'] },
            [IDS.GEMSPARK_GREEN]: { k: 'glow', c: ['#2a9a54', '#6fe690', '#b0f8bc', '#f0fff0'] },
            // 只給背景牆用
            [IDS.WOOD_WALL]: { k: 'plank', c: ['#7a4a2a', '#a86c3f', '#c0834f', '#d9a26b'] },
            [IDS.STONE_WALL]: { k: 'brick', c: ['#434858', '#747b8d', '#8e95a5', '#aab1be'] },
            [IDS.BRICK_WALL]: { k: 'brick', c: ['#6e2f2c', '#a04c48', '#b86058', '#cf7f72'] }
        };
    }
    function grid(id, v) {
        const m = MAT[id], c = m.c, r = rng(id * 97 + v * 13), px = new Array(N * N);
        const set = (x, y, k) => { px[((y + N) % N) * N + ((x + N) % N)] = k; };
        px.fill(c[1]);
        if (m.k === 'soil') {
            for (let i = 0; i < 9; i++) { const x = r() * N | 0, y = r() * N | 0, k = r() < 0.55 ? c[0] : c[2], w = 2 + (r() * 3 | 0); for (let a = 0; a < w; a++) { set(x + a, y, k); if (r() < 0.6) set(x + a, y + 1, k); } }
            for (let i = 0; i < 4; i++) { const x = r() * N | 0, y = r() * N | 0; set(x, y, c[3]); set(x + 1, y, c[2]); set(x, y + 1, c[0]); set(x + 1, y + 1, c[0]); }
        } else if (m.k === 'rock') {
            const p = []; for (let i = 0; i < 6; i++) p.push([r() * N, r() * N, r()]);
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
                let a = 99, b = 99, q = 0, dy0 = 0;
                p.forEach((s, i) => { let dx = Math.abs(s[0] - x), dy = Math.abs(s[1] - y); dx = Math.min(dx, N - dx); let ry = y - s[1]; if (ry > N / 2) ry -= N; if (ry < -N / 2) ry += N; dy = Math.min(dy, N - dy); const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; q = i; dy0 = ry; } else if (d < b) b = d; });
                px[y * N + x] = (b - a < 0.9) ? c[0] : (dy0 < -1.8 && b - a < 2.6) ? c[3] : p[q][2] > 0.6 ? c[2] : c[1];
            }
        } else if (m.k === 'sand') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = Math.sin((x / N) * Math.PI * 2 + v) * 1.4; if ((((y + w + v * 2) | 0) % 6) === 0 && r() < 0.6) set(x, y, c[2]); else if (r() < 0.07) set(x, y, c[0]); else if (r() < 0.05) set(x, y, c[3]); }
        } else if (m.k === 'ice') {
            for (let i = 0; i < 4; i++) { let x = r() * N | 0, y = r() * N | 0, n = 3 + (r() * 5 | 0); for (let a = 0; a < n; a++) { set(x + a, y - a, c[3]); set(x + a + 1, y - a, c[2]); } }
            for (let i = 0; i < 5; i++) set(r() * N | 0, r() * N | 0, c[0]);
        } else if (m.k === 'till') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) set(x, y, x % 4 === 0 ? c[0] : x % 4 === 1 ? c[2] : r() < 0.15 ? c[3] : c[1]);
        } else if (m.k === 'plank') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const row = y >> 3, e = y % 8, seam = (row ? 11 : 4) + (v % 2) * 2; set(x, y, e === 7 || x === seam ? c[0] : e === 0 ? c[3] : r() < 0.12 ? c[0] : r() < 0.25 ? c[2] : c[1]); }
            for (let x = 0; x < N; x++) if (r() < 0.5) { set(x, 3, c[2]); set(x, 12, c[2]); }
        } else if (m.k === 'brick') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const row = y >> 3, e = y % 8, bx = (x + (row ? 4 : 0)) % 8; set(x, y, e === 7 || bx === 7 ? c[0] : e === 0 || bx === 0 ? c[3] : r() < 0.18 ? c[2] : c[1]); }
        } else if (m.k === 'glow') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); set(x, y, d > 7 ? c[0] : d > 5 ? c[1] : d > 2.6 ? c[2] : c[3]); }
        } else if (GRID[m.k]) GRID[m.k](set, c, r, v);
        if (m.ore) {
            const g = m.ore, spots = [[4, 4], [11, 6], [5, 11], [12, 12]];
            spots.forEach((s, i) => {
                if (i === (v % 4) && v % 3) return;
                const x = s[0] + (r() * 3 | 0) - 1, y = s[1] + (r() * 3 | 0) - 1, big = i % 2 === v % 2;
                const shape = big ? ['.oo.', 'oggo', 'ogwo', '.oo.'] : ['.oo', 'ogo', 'oo.'];
                shape.forEach((row, j) => { for (let q = 0; q < row.length; q++) { const k = row[q]; if (k !== '.') set(x + q - 1, y + j - 1, k === 'o' ? g[0] : k === 'g' ? g[1] : g[2]); } });
                if (!big) set(x, y - 1, g[1]);
            });
        }
        return px;
    }
    // mask：哪幾邊露在外面 1上 2右 4下 8左
    const tileCache = new Map();
    function tile(id, mask, v) {
        const key = id * 256 + mask * 8 + v; let c = tileCache.get(key); if (c) return c;
        const m = MAT[id], px = grid(id, v).slice(), T = mask & 1, R = mask & 2, B = mask & 4, L = mask & 8, line = m.top ? shade(m.top[0], 0.55) : shade(m.c[0], 0.62), r = rng(id * 7 + mask * 31 + v);
        const at = (x, y) => y * N + x;
        for (let i = 0; i < N; i++) {
            if (B) { px[at(i, N - 1)] = shade(m.c[0], 0.62); px[at(i, N - 2)] = m.c[0]; }
            if (!m.top) { if (L) { px[at(0, i)] = line; px[at(1, i)] = m.c[2]; } if (R) { px[at(N - 1, i)] = line; px[at(N - 2, i)] = m.c[0]; } }
        }
        if (T && !m.top) for (let i = 0; i < N; i++) { px[at(i, 0)] = line; px[at(i, 1)] = m.c[3]; if (r() < 0.6) px[at(i, 2)] = m.c[2]; }
        if (m.top) {
            const g = m.top;
            if (L) for (let i = 0; i < N; i++) { const d = 2 + (r() * 2 | 0); for (let a = 0; a < d; a++) px[at(a, i)] = a === 0 ? line : a === d - 1 ? g[0] : g[1]; }
            if (R) for (let i = 0; i < N; i++) { const d = 2 + (r() * 2 | 0); for (let a = 0; a < d; a++) px[at(N - 1 - a, i)] = a === 0 ? line : a === d - 1 ? g[0] : g[1]; }
            if (T) for (let i = 0; i < N; i++) { const d = 4 + (r() * 3 | 0); for (let a = 0; a < d; a++) px[at(i, a)] = a === 0 ? g[3] : a === d - 1 ? g[0] : (a === 1 || r() < 0.3) ? g[2] : g[1]; if (r() < 0.25) px[at(i, d)] = g[0]; }
        }
        if (T && L) { px[at(0, 0)] = 0; px[at(1, 0)] = px[at(0, 1)] = line; } if (T && R) { px[at(N - 1, 0)] = 0; px[at(N - 2, 0)] = px[at(N - 1, 1)] = line; }
        if (B && L) px[at(0, N - 1)] = 0; if (B && R) px[at(N - 1, N - 1)] = 0;
        c = paint(px, N, N, 2); tileCache.set(key, c); return c;
    }
    const wallCache = new Map();
    function wall(id, v) {
        const key = id * 8 + v; let c = wallCache.get(key); if (c) return c;
        const base = MAT[id]; if (!base) return null;
        const px = grid(id, v).map(k => k ? (base.lit ? mix(shade(k, 0.74), '#1c2036', 0.1) : mix(shade(k, 0.5), '#1c2036', 0.28)) : k); // lit：壁紙這種裝潢牆，壓太暗就看不出顏色
        c = paint(px, N, N, 2); wallCache.set(key, c); return c;
    }

    // ---------- 樹 ----------
    const trunkCache = {}, leafCache = {};
    function trunk(v, foot, solo) {
        const key = v + '_' + foot + '_' + solo; if (trunkCache[key]) return trunkCache[key];
        const c = ['#3a2419', '#5c3a26', '#7a5034', '#96683f'], r = rng(500 + v), px = new Array(N * N), x0 = solo ? 0 : 4, x1 = solo ? 15 : 11;
        for (let y = 0; y < N; y++) for (let x = x0; x <= x1; x++) px[y * N + x] = x === x0 || x === x1 ? c[0] : x < x0 + 3 ? c[2] : x > x1 - 2 ? c[0] : c[1];
        for (let i = 0; i < 5; i++) { const x = x0 + 1 + (r() * (x1 - x0 - 1) | 0), y = r() * N | 0, n = 2 + (r() * 4 | 0), k = r() < 0.5 ? c[0] : c[3]; for (let a = 0; a < n; a++) px[((y + a) % N) * N + x] = k; }
        if (foot && !solo) { for (let a = 0; a < 3; a++) { const y = N - 1 - a, w = 3 - a; for (let q = 1; q <= w; q++) { px[y * N + x0 - q] = q === w ? c[0] : c[2]; px[y * N + x1 + q] = c[0]; } } }
        return (trunkCache[key] = paint(px, N, N, 2));
    }
    function leaf(v, lit) {
        const key = v + '_' + lit; if (leafCache[key]) return leafCache[key];
        const g = lit === 2 ? ['#1c5a34', '#3d9443', '#62ba4c', '#a2dd62'] : lit === 1 ? ['#184d30', '#2f7d3d', '#489c44', '#74bf52'] : ['#133f2a', '#246536', '#347a3b', '#4a9443'];
        // 半透明邊不要畫深框：一整叢只在最外圈才有輪廓，葉子才連得起來
        const W = 28, C = 14, r = rng(900 + v), px = new Array(W * W), blobs = [[C, C, 10]];
        for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r(); blobs.push([C + Math.cos(a) * 7, C + Math.sin(a) * 6.5, 4 + r() * 2.4]); }
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let d = 9; blobs.forEach(b => { d = Math.min(d, Math.hypot(x - b[0], y - b[1]) - b[2]); }); if (d < 0) px[y * W + x] = d > -1.1 && y > C + 2 ? g[0] : g[1]; }
        for (let i = 0; i < 46; i++) { const x = 3 + (r() * 21 | 0), y = 3 + (r() * 21 | 0), k = r(); if (px[y * W + x] !== g[1] || px[y * W + x + 1] !== g[1]) continue; const a = y < 10 ? (k < 0.5 ? g[3] : g[2]) : y < 18 ? (k < 0.55 ? g[2] : g[0]) : g[0]; px[y * W + x] = a; px[y * W + x + 1] = a; if (px[(y + 1) * W + x] === g[1]) px[(y + 1) * W + x] = k < 0.5 ? a : g[0]; }
        return (leafCache[key] = paint(px, W, W, 2));
    }

    // ---------- 道具圖示 ----------
    const TOOL = {
        pick: ['................', '.....oooooo.....', '....ohhhhmmoo...', '.....ooomommmo..', '........owommmo.', '.......owwoommo.', '......owWo.ommo.', '.....owWo..ommo.', '....owWo...omso.', '...owWo....omso.', '..owWo......oo..', '.owWo...........', 'owWo............', 'oWo.............', '.o..............'],
        sword: ['............ooo.', '...........ohmo.', '..........ohmmo.', '.........ohmmo..', '........ohmmo...', '.......ohmmo....', '......ohmmo.....', '.oo..ohmmo......', '.oso.hmmo.......', '..osomno........', '...osso.........', '..owoso.........', '.owWo.oso.......', 'owWo...oo.......', 'oWo.............', '.o..............'],
        hammer: ['................', '......ooooo.....', '.....ohhmmmo....', '....ohmmmmmso...', '....ommmmmsso...', '.....omwmsso....', '......owwso.....', '.....owWoo......', '....owWo........', '...owWo.........', '..owWo..........', '.owWo...........', 'owWo............', 'oWo.............', '.o..............'],
        hoe: ['................', '......ooooooo...', '.....ohhhmmmso..', '......oooooomo..', '.........owomo..', '........owWooo..', '.......owWo.....', '......owWo......', '.....owWo.......', '....owWo........', '...owWo.........', '..owWo..........', '.owWo...........', '.oWo............', '..o.............'],
        potion: ['................', '......oooo......', '......oWwo......', '......oooo......', '......ogGo......', '......ogGo......', '.....ogggGo.....', '....oghhhhGo....', '...oghhmmmmGo...', '...ohhmmmmmmo...', '...ohmmmmmmso...', '...ohmmmmmsso...', '....ommmmsso....', '.....oooooo.....'],
        bar: ['................', '................', '................', '................', '................', '.....ooooooooo..', '....ohhhhhhhmo..', '...ohhhhhhhmso..', '..ohhhhhhhmsso..', '..ommmmmmmmsso..', '..ommmmmmmmso...', '..osssssssso....', '..oooooooooo....'],
        gem: ['................', '................', '....oooooooo....', '...ohhhmmmmmo...', '..ohhhmhmmmsso..', '.ohhhmmmhmmmsso.', '.ooooooooooooo..', '..ohmmhmmmsso...', '...ohmmhmsso....', '....ohmmsso.....', '.....ohsso......', '......oso.......', '.......o........'],
        torch: ['................', '.......r........', '......ryr.......', '.....ryyr.......', '.....ryYyr......', '....ryYYyr......', '....ryYYyr......', '.....ryyr.......', '......owo.......', '......owo.......', '......owo.......', '......oWo.......', '......owo.......', '......oWo.......', '......owo.......', '.......o........'],
        bow: ['....ooo.........', '...ohmmoo.......', '....oomwmo......', '......lomwo.....', '......l.omwo....', '......l..omo....', '......l..omwo...', '......l..omwo...', '......l..omwo...', '......l..omwo...', '......l..omo....', '......l.omwo....', '......lomwo.....', '....oomwmo......', '...ohmmoo.......', '....ooo.........'],
        coin: ['................', '................', '.....oooooo.....', '....ohhhhmmo....', '...ohhmmmmmmo...', '..ohhmmssmmmso..', '..ohmmsmmhmmso..', '..ohmmsmmhmmso..', '..ohmmsmmhmmso..', '..ohmmmhhmmmso..', '...ommmmmmsso...', '....osssssso....', '.....oooooo.....'],
        wand: ['..........ooo...', '.........ohmmo..', '........ohmmmso.', '........ommmmso.', '.........omsso..', '........gogoo...', '.......gwGo.....', '......owWo......', '.....owWo.......', '....owWo........', '...owWo.........', '..owWo..........', '.owWo...........', '.oWo............', '..o.............']
    };
    const WOODP = { w: '#a86c3f', W: '#7a4a2a' };
    const metal = (h, m, s, extra) => Object.assign({ o: OUT, h: h, m: m, s: s, n: s }, WOODP, extra || {});
    function initItems() {
        const wood = metal('#d9a26b', '#b57a48', '#7a4a2a'), stone = metal('#b8becb', '#868d9e', '#565c6d'), iron = metal('#ffffff', '#c3ccd8', '#8590a3'), gold = metal('#fff3a6', '#f2bd38', '#b57a1c'), dia = metal('#e8ffff', '#5fd6ee', '#2a90b8');
        const glass = { o: OUT, W: '#c99a66', w: '#a8764a', g: '#e6f4fa', G: '#a9c9d8' };
        const pot = (h, m, s) => Object.assign({}, glass, { h: h, m: m, s: s });
        const set = setIcon;
        const done = [
            set(IDS.WOOD_PICK, 'pick', wood), set(IDS.STONE_PICK, 'pick', stone), set(IDS.IRON_PICK, 'pick', iron), set(IDS.GOLD_PICK, 'pick', gold), set(IDS.DIAMOND_PICK, 'pick', dia),
            set(IDS.WOOD_SWORD, 'sword', wood), set(IDS.STONE_SWORD, 'sword', stone), set(IDS.IRON_SWORD, 'sword', iron), set(IDS.GOLD_SWORD, 'sword', gold), set(IDS.DIAMOND_SWORD, 'sword', dia),
            set(IDS.STARFURY, 'sword', metal('#fff0fa', '#ff7ac0', '#b8358c')), set(IDS.BLADE_OF_GRASS, 'sword', metal('#e6ff9a', '#6fce3f', '#2f8a3a')),
            set(IDS.HAMMER, 'hammer', iron), set(IDS.HOE, 'hoe', iron), set(IDS.WOOD_BOW, 'bow', metal('#d9a26b', '#a86c3f', '#7a4a2a', { l: '#e8e6f0' })),
            set(IDS.HEALTH_POTION, 'potion', pot('#ff9aa2', '#e63950', '#9c1c38')), set(IDS.POTION_SWIFTNESS, 'potion', pot('#d8ff9a', '#7ed63e', '#3a8f34')), set(IDS.POTION_SHINE, 'potion', pot('#fff6b8', '#f6cf3e', '#b8861e')),
            set(IDS.BOTTLE, 'potion', pot('#f2fbff', '#cfe6f0', '#a4c4d4')), set(IDS.CLOUD_IN_BOTTLE, 'potion', pot('#ffffff', '#e6f2fb', '#8fc2e6')),
            set(IDS.IRON_BAR, 'bar', iron), set(IDS.GOLD_BAR, 'bar', gold), set(IDS.DIAMOND, 'gem', dia),
            set(IDS.RUBY, 'gem', metal('#ffc2c8', '#e63956', '#96183a')), set(IDS.SAPPHIRE, 'gem', metal('#c4dcff', '#3f78ee', '#2244a8')), set(IDS.EMERALD, 'gem', metal('#c6ffdc', '#2cc072', '#12784a')),
            set(IDS.TORCH, 'torch', { o: OUT, w: '#a86c3f', W: '#7a4a2a', r: '#e8502a', y: '#ffb52e', Y: '#fff2a0' }), set(IDS.COIN, 'coin', metal('#ffe2b0', '#dd9a5a', '#96582e')),
            set(IDS.MAGIC_STAFF, 'wand', metal('#ffe0ff', '#d468f0', '#8a2fb0', { g: '#f2bd38', G: '#b57a1c' }))
        ];
        const keep = new Set([IDS.AIR, IDS.GLASS, IDS.GLASS_WALL, IDS.COBWEB, IDS.WATER, IDS.LAVA, IDS.CLOUD].concat(done, extraIds));
        for (const k in BLOCKS) {
            const id = +k; if (keep.has(id)) continue;
            if (id === IDS.WOOD) { BLOCKS[id].icon = trunk(1, false, true); continue; }
            if (id === IDS.LEAVES) { const c = cv(S, S); c.getContext('2d').drawImage(leaf(1, 2), -4, -4, 40, 40); BLOCKS[id].icon = c; continue; }
            if (MAT[id]) { BLOCKS[id].icon = tile(id, 15, 1); continue; }
            if (BLOCKS[id].icon) BLOCKS[id].icon = pixelate(BLOCKS[id].icon);
        }
    }
    // 舊圖示縮成 16×16 再放大，外圈補一圈深色線，讓全部道具同一種畫風
    function pixelate(src) {
        const a = cv(N, N), g = a.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, S, S, 0, 0, N, N);
        const d = g.getImageData(0, 0, N, N).data, px = new Array(N * N), on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && d[(y * N + x) * 4 + 3] > 90;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (on(x, y)) { const al = d[i + 3] / 255; px[y * N + x] = hex([d[i], d[i + 1], d[i + 2]].map(v => Math.round(v * (0.75 + 0.25 * al) / 6) * 6)); } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) px[y * N + x] = OUT; }
        return paint(px, N, N, 2);
    }

    // ---------- 生物（原創造型） ----------
    const SP = {};
    function humanoid(head, body, pal) { return [0, 1].map(f => art(head.concat(body[0], body[1 + f]), pal)); }
    function initMobs() {
        const slime = (m) => art(['....oooo....', '..oohhhhoo..', '.ohhwwmmmmo.', '.ohwmmmmmmo.', 'ohmmKmmmKmmo', 'ohmmKmmmKmso', 'ommmmmmmmmso', 'ommmmKKmmsso', '.oossssssoo.'], { o: shade(m, 0.38), h: mix(m, '#ffffff', 0.5), w: '#ffffff', m: m, s: shade(m, 0.68), K: '#1b2a1b' });
        SP.slimeOf = {}; SP.slime = (m) => SP.slimeOf[m] || (SP.slimeOf[m] = slime(m));
        SP.zombie = humanoid(['...ooooo...', '..oHHHHHo..', '.oHHHHhHHo.', '.oHggggggo.', '.oggKggKgo.', '.oggRggRgo.', '.ogggggggo.', '..oGgKKgo..'], [['..oBBBBBo..', '.oBbBBBbBo.', '.oBbBBbbggg', '.oBbbBbbgGo', '.oBBbbbBoo.', '..oBbBBo...', '..oPPPPo...'], ['..oPPoPPo..', '..oPo.oPo..', '..oPo.oPo..', '.oDDo.oDDo.'], ['..oPPPPo...', '...oPPo....', '...oPPPo...', '...oDoDDo..']],
            { o: OUT, H: '#3b3350', h: '#54497a', g: '#8fb86a', G: '#6a9350', K: '#1b1420', R: '#c8403a', B: '#4c5f96', b: '#3a4876', P: '#57424a', D: '#33262e' });
        SP.skeleton = humanoid(['..ooooooo.', '.owwwwwwwo', '.owwwwwwwo', '.owKKwKKwo', '.owKrwKrwo', '.owwwKwwwo', '..owKwKwo.', '..oowwwoo.'], [['...osso...', '..owwwwwo.', '.owossosw.', '..owwwwwo.', '.osossoso.', '...owwo...', '...osso...'], ['..owoowo..', '..owo.owo.', '..owo.owo.'], ['...owwo...', '...owoo...', '..owoowo..']],
            { o: OUT, w: '#efe9d8', s: '#b8ad98', K: '#2a2232', r: '#ff5a4a' });
        SP.merchant = humanoid(['....ooo...', '..ooTTTo..', '..oTTtTo..', '..oTTTTo..', 'ooottttooo', '.offffffo.', '.offKfKfo.', '.offffffo.', '.owwffwwo.', '.owwwwwwo.'], [['..owwwwo..', '.oCcwwcCo.', '.oCccccCo.', '.oCcyycCo.', '.ofCCCCfo.', '..oCCCCo..'], ['..oPPPPo..', '..oPooPo..', '..oDooDo..'], ['..oPPPPo..', '..oPooPo..', '..oDooDo..']],
            { o: OUT, T: '#5a3d7a', t: '#e6b850', f: '#f2c79c', K: '#2a2232', w: '#f4f1ee', C: '#7a5aa8', c: '#5a3d7a', y: '#ffd75e', P: '#4a4a62', D: '#33262e' });
        const bun = [['...oo.oo..', '...owoowo.', '...owoowo.', '..oowwwwo.', '.owwwwKwwo', 'owwwwwwwpo', 'owwwwwwwwo', 'owswwwwwo.', '.owssowwo.', '..ooo.oo..'], ['...oo.oo..', '...owoowo.', '...owoowo.', '..oowwwwo.', '.owwwwKwwo', 'owwwwwwwpo', 'owwwwwwwwo', 'owswwwwwo.', 'owwoo.oww.', '.oo.....oo']];
        SP.bunny = bun.map(b => art(b, { o: '#5c4a54', w: '#fbf6f2', s: '#d8ccd0', p: '#f0a0a8', K: '#2a2232' }));
        // 眼球：朝右
        const eye = (R, iris, pupil, two) => {
            const W = R * 2 + 6, c = R + 4, px = new Array(W * W), r = rng(R * 3 + (two ? 1 : 0));
            for (let i = 0; i < (R > 10 ? 9 : 4); i++) { let y = c - R * 0.7 + i * (R * 1.4 / (R > 10 ? 8 : 3)), n = R * (0.5 + r() * 0.5); for (let a = 0; a < n; a++) { const X = Math.round(c - R * 0.75 - a * 0.7), Y = Math.round(y + Math.sin(a * 0.6 + i) * 1.1); if (X >= 0) px[Y * W + X] = a % 3 ? '#a8323c' : '#7a1f32'; } }
            for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
                const dx = x - c, dy = y - c, d = Math.hypot(dx, dy); if (d > R) continue;
                const l = (-dx * 0.4 - dy) / R; let k = d > R - 1 ? '#4a2430' : l > 0.45 ? '#ffffff' : l < -0.45 ? '#cdb4bc' : '#f2e6e4';
                const di = Math.hypot(dx - R * 0.42, dy * 1.02);
                if (!two) { if (di < R * 0.2) k = pupil; else if (di < R * 0.45) k = iris[l > 0.1 ? 1 : 0]; else if (di < R * 0.52) k = '#4a2430'; }
                else if (dx > R * 0.05 && Math.abs(dy) < (dx + 1) * 0.72) { k = '#3a0f1e'; const e = (dx + 1) * 0.72 - Math.abs(dy); if (e < R * 0.24 && ((x + (dy > 0 ? 1 : 0)) % 3)) k = '#fff4dc'; }
                else if (r() < 0.05) k = '#d06a70';
                px[y * W + x] = k;
            }
            const im = paint(px, W, W, 2); im._cx = c * 2 + 1; im._cy = c * 2 + 1; return im;
        };
        SP.eye = eye(6, ['#a81e2c', '#e6404a'], '#2a0a12'); SP.boss1 = eye(15, ['#2a63b8', '#5aa4ee'], '#101426'); SP.boss2 = eye(15, ['#a81e2c', '#e6404a'], '#2a0a12', true);
        SP.eater = [0, 1].map(f => art(f ? ['.....oooo.....', '...oommmmoo...', '.oommhhhmmwwo.', 'osmmhmKmmwoo..', 'osmmmmmmmo....', 'ossmmmmmmo....', 'osssmmmmmwoo..', '.oossssmmwwwo.', '...oosssmoo...', '.....oooo.....'] : ['.....oooo.....', '...oommmmoo...', '.oommhhhmmmwo.', 'osmmhmKmmwwwo.', 'osmmmmmmmmwoo.', 'ossmmmmmmmwoo.', 'osssmmmmwwwwo.', '.oossssmmmmwo.', '...oosssmoo...', '.....oooo.....'], { o: '#23122e', m: '#8a4fb0', h: '#b884d8', s: '#5a2f80', K: '#ffe06a', w: '#f4e8ff' }));
        SP.hornet = [0, 1].map(f => art([f ? '....vvv.......' : '..............', f ? '...vVVv.......' : '..............', f ? '...vVVvoo.....' : '......ooo.....', '..oooooyyoo...', '.oyKKyKKyKro..', '.oyKKyKKyyyoss', '..oyKyyKyyo...', f ? '...oooooooo...' : '...vVVvooo....', f ? '..............' : '...vvvv.......'], { o: OUT, y: '#f6c93a', K: '#3a2a22', r: '#e6404a', s: '#d8dce6', v: '#bcd8ea', V: '#eef8ff' }));
        SP.fly = art(['.oo.', 'oyyo', 'oYYo', '.oo.'], { o: '#4a7a1e', y: '#c8ff5a', Y: '#fbffd0' }, 2);
    }
    const whites = new WeakMap();
    function white(c) { let w = whites.get(c); if (!w) { w = cv(c.width, c.height); const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w.width, w.height); w._cx = c._cx; w._cy = c._cy; whites.set(c, w); } return w; }
    // 暗處的怪：每張圖先畫好幾級明暗，直接貼。不要用 ctx.filter，沒有顯示卡時一隻就很貴，八隻會掉到每秒 10 格
    const dims = new WeakMap();
    function dim(c, b) {
        const lv = Math.round(b * 8); if (lv >= 8) return c; let a = dims.get(c); if (!a) { a = []; dims.set(c, a); } if (a[lv]) return a[lv];
        const w = cv(c.width, c.height), g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,7,20,' + (1 - lv / 8) + ')'; g.fillRect(0, 0, w.width, w.height); w._cx = c._cx; w._cy = c._cy; return (a[lv] = w);
    }
    // 困難的怪偏紫、惡夢的怪偏紅，一眼看得出來
    const tints = [null, new WeakMap(), new WeakMap()], TINT = [null, 'rgba(120,30,220,.34)', 'rgba(235,20,50,.4)'];
    function tint(c, t) { if (!t || !tints[t]) return c; let w = tints[t].get(c); if (w) return w; w = cv(c.width, c.height); const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = TINT[t]; g.fillRect(0, 0, w.width, w.height); w._cx = c._cx; w._cy = c._cy; tints[t].set(c, w); return w; }
    const seen = new WeakMap();
    const lightAt = (x, y) => { const tx = clamp(Math.floor(x / S), 0, CHUNK_W - 1), ty = clamp(Math.floor(y / S), 0, CHUNK_H - 1); return lightMap[ty * CHUNK_W + tx]; };
    function mob(g, m) {
        const cx = m.x + m.w / 2, cy = m.y + m.h / 2, foot = m.y + m.h; if (cx < camera.x - 120 || cx > camera.x + width + 120 || cy < camera.y - 120 || cy > camera.y + height + 120) return;
        let s = seen.get(m); if (!s) { s = { hp: m.hp, flash: 0, hurt: 0, right: true }; seen.set(m, s); }
        if (m.hp < s.hp) { s.flash = 6; s.hurt = 240; } s.hp = m.hp;
        if (m.vx > 0.15) s.right = true; else if (m.vx < -0.15) s.right = false;
        const step = Math.abs(m.vx) > 0.15 ? (frameCount >> 3) & 1 : 0;
        // 暗處的怪物保留四成亮度：看得到輪廓，不會憑空被咬
        const b = Math.max(m.boss ? 0.85 : m.tier ? 0.68 : 0.42, Math.min(1, lightAt(cx, cy) + 0.08));
        g.save(); g.imageSmoothingEnabled = false;
        const put = (im) => s.flash > 0 ? white(im) : dim(tint(im, m.type === 'void' ? 0 : m.boss ? PROG.tier : m.tier), b);
        if (m.elite) { g.translate(cx, foot); g.scale(1.35, 1.35); g.translate(-cx, -foot); }
        const stand = (im) => { g.translate(Math.round(cx), Math.round(foot)); if (!s.right) g.scale(-1, 1); g.drawImage(put(im), -im.width / 2, -im.height); };
        const turn = (im, ax, ay) => { const a = Math.atan2(player.y + 19 - cy, player.x + 10 - cx); g.translate(cx, cy); g.rotate(a); if (Math.abs(a) > Math.PI / 2) g.scale(1, -1); g.drawImage(put(im), -(ax || im.width / 2), -(ay || im.height / 2)); };
        const slimy = (color, k, hat) => { const im = SP.slime(color || '#76ff03'), st = 1 + Math.min(0.35, Math.abs(m.vy) * (hat ? 0.02 : 0.05)) + (m.grounded ? Math.sin(frameCount * 0.09 + (hat ? 0 : cx)) * 0.05 : 0); g.translate(Math.round(cx), Math.round(foot)); g.scale(k / st, k * st); g.globalAlpha = 0.93; g.drawImage(put(im), -im.width / 2, -im.height); if (hat) { g.globalAlpha = 1; g.scale(1 / k, 1 / k); g.drawImage(hat, -hat.width / 2, -im.height * k - hat.height + 14); } else if (SEASON.now() === 'xmas') g.drawImage(SP.santa, -SP.santa.width / 2 + 1, -im.height - SP.santa.height + 6); };
        const free = (im, a, hit) => { g.translate(cx, cy); g.rotate(a); if (Math.abs(a) > Math.PI / 2) g.scale(1, -1); g.drawImage(hit ? white(im) : put(im), -im._cx, -im._cy); };
        const mid = (im) => { g.translate(Math.round(cx), Math.round(cy)); if (!s.right) g.scale(-1, 1); g.drawImage(put(im), -im.width / 2, -im.height / 2); };
        if (EXTRA[m.type]) EXTRA[m.type]({ stand: (im, center) => center ? mid(im) : stand(im), slime: slimy, free, step }, m);
        else if (m.type === 'slime' || !m.type) slimy(m.color, 1);
        else if (m.type === 'boss') { const im = m.phase === 2 ? SP.boss2 : SP.boss1; turn(im, im._cx, im._cy); }
        else if (m.type === 'demon_eye') turn(SP.eye, SP.eye._cx, SP.eye._cy);
        else if (m.type === 'eater') turn(SP.eater[(frameCount >> 3) & 1]);
        else if (m.type === 'hornet') turn(SP.hornet[(frameCount >> 1) & 1]);
        else if (m.type === 'skeleton') stand(SP.skeleton[step]);
        else if (m.type === 'merchant') stand(SP.merchant[step]);
        else if (m.type === 'bunny') stand(SP.bunny[m.grounded === false ? 1 : step]);
        else if (m.type === 'firefly') { const k = 0.55 + Math.sin(frameCount * 0.12 + cx * 0.05) * 0.45; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 * k; g.drawImage(glow('#b8ff4a'), cx - 24, cy - 24, 48, 48); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.5 + 0.5 * k; g.drawImage(SP.fly, cx - 4, cy - 4); }
        else stand(SP.zombie[step]);
        g.restore();
        if (s.flash > 0) s.flash--;
        if (m.label) { const y = Math.round(m.y - (m.elite ? m.h * 0.35 : 0) - 16), t = m.label; g.font = 'bold 13px "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = OUT; g.strokeText(t, Math.round(cx), y); g.fillStyle = m.elite ? TIERS[m.tier].color : '#ffd24a'; g.fillText(t, Math.round(cx), y); }
        if (!m.boss && s.hurt > 0 && m.hp > 0 && m.hp < m.maxHp) { // 魔王的血條在畫面上方
            if (s.hurt > 0) s.hurt--;
            const w = 30, x = Math.round(cx - w / 2), y = Math.round(m.y - 10), k = clamp(m.hp / m.maxHp, 0, 1);
            g.fillStyle = OUT; g.fillRect(x - 2, y - 2, w + 4, 8); g.fillStyle = '#4a2430'; g.fillRect(x, y, w, 4); g.fillStyle = k > 0.5 ? '#6fce3f' : k > 0.25 ? '#f6c93a' : '#e6404a'; g.fillRect(x, y, Math.round(w * k), 4);
        }
    }
    function pet(g) { const p = player.pet, r = p.x < player.x; g.save(); g.translate(Math.round(p.x + 8), Math.round(p.y + 24)); if (!r) g.scale(-1, 1); const im = ((SP.petOf && SP.petOf[p.type]) || SP.bunny)[Math.abs(p.x - player.x) > 32 ? (frameCount >> 3) & 1 : 0]; g.drawImage(im, -im.width / 2, -im.height); g.restore(); }

    // ---------- 光 ----------
    const glows = {};
    function glow(c) { if (glows[c]) return glows[c]; const k = cv(64, 64), g = k.getContext('2d'), a = rgb(c), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${a},1)`); q.addColorStop(0.35, `rgba(${a},.45)`); q.addColorStop(1, `rgba(${a},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return (glows[c] = k); }
    // 只算鏡頭附近。以前每 200 幀掃整張 60 萬格，會頓一下；現在挖開牆、拿掉火把都馬上反應。
    let queue = new Int32Array(1 << 16);
    function lightWindow() {
        const pad = 22, x0 = Math.max(0, Math.floor(camera.x / S) - pad), x1 = Math.min(CHUNK_W - 1, Math.ceil((camera.x + width) / S) + pad), y0 = Math.max(0, Math.floor(camera.y / S) - pad), y1 = Math.min(CHUNK_H - 1, Math.ceil((camera.y + height) / S) + pad);
        const sun = getSunLevel(); let n = 0, head = 0; const cap = (x1 - x0 + 1) * (y1 - y0 + 1) * 6; if (queue.length < cap) queue = new Int32Array(cap);
        for (let y = y0; y <= y1; y++) lightMap.fill(0, y * CHUNK_W + x0, y * CHUNK_W + x1 + 1);
        // 樹不是屋頂：陽光穿過樹葉和單根樹幹，只稍微變暗。整片原木蓋的屋頂照樣擋光
        for (let x = x0; x <= x1; x++) { let v = sun; for (let y = 0; y <= y1; y++) { const i = y * CHUNK_W + x, id = tiles[i]; if (y >= y0) { lightMap[i] = v; queue[n++] = i; } if (id === IDS.LEAVES || (id === IDS.WOOD && getTile(x - 1, y) !== id && getTile(x + 1, y) !== id)) { v *= 0.95; continue; } if (blocksSun(id)) break; } }
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * CHUNK_W + x, d = BLOCKS[tiles[i]]; if (d && d.light) { const v = d.light / 15; if (v > lightMap[i]) { lightMap[i] = v; queue[n++] = i; } } }
        const own = playerLight(); if (own > 0) { const px = clamp(Math.floor((player.x + player.w / 2) / S), x0, x1), py = clamp(Math.floor((player.y + player.h / 2) / S), y0, y1), i = py * CHUNK_W + px; if (own > lightMap[i]) { lightMap[i] = own; queue[n++] = i; } }
        while (head < n) {
            const i = queue[head++], v = lightMap[i]; if (v <= 0.05) continue; const x = i % CHUNK_W, y = (i / CHUNK_W) | 0;
            for (let k = 0; k < 4; k++) { const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0), ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0); if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue; const j = ny * CHUNK_W + nx, d = BLOCKS[tiles[j]], tr = tiles[j] === IDS.WOOD || tiles[j] === IDS.LEAVES, w = v - (d && d.solid && !tr ? 0.2 : 0.05); if (w > lightMap[j] + 0.001 && w > 0.05 && n < queue.length) { lightMap[j] = w; queue[n++] = j; } }
        }
    }
    // 手上的火把、礦工頭盔、光芒藥水真的會照亮
    function playerLight() {
        let v = 0; const it = player.inventory[player.hotbarSlot], d = it && it.count > 0 ? BLOCKS[it.id] : null; if (d && d.light) v = d.light / 15;
        const h = player.equip && BLOCKS[player.equip.head]; if (h && h.light) v = Math.max(v, h.light / 15);
        if (player.buffs && player.buffs.shine > 0) v = Math.max(v, 0.95); return v;
    }

    // ---------- 天空與遠景 ----------
    // 時刻 → 上色、下色、遠景染色
    const SKY = [[0, '#0b1030', '#1d2450', '#141a3c'], [5, '#141a44', '#3a3566', '#1d2148'], [6.2, '#4a5a9c', '#f0a08c', '#54507c'], [7.5, '#4f9ae0', '#cfe8f4', '#7fa8c8'], [12, '#3f8fe0', '#bfe4f8', '#86b4d4'], [16.5, '#4a93dc', '#d6e6ea', '#88aec8'], [17.6, '#53599e', '#f58f6a', '#6a5078'], [18.6, '#23245a', '#7a4a74', '#2c2850'], [20, '#0d1236', '#20285a', '#161c42'], [24, '#0b1030', '#1d2450', '#141a3c']];
    function skyAt(h) { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(k => mix(a[k], b[k], t)); }
    const BIOME = { forest: ['#5d8fa8', '#4a8468', '#3a7048'], desert: ['#d0a878', '#c8955c', '#b07a46'], snow: ['#c0d6e8', '#a4c0d8', '#7f9fbe'], corrupt: ['#7a5f98', '#5f4580', '#463060'], jungle: ['#4f9080', '#2f7a58', '#1f6040'] };
    let bio = null, bioCol = null, far = null, fg = null, farIm = null, farPx = null;
    function biome() {
        const x = clamp(Math.floor((camera.x + width / 2) / S), 0, CHUNK_W - 1), n = {};
        for (let q = -24; q <= 24; q += 6) { const X = clamp(x + q, 0, CHUNK_W - 1); for (let y = 70; y < CHUNK_H; y++) { const id = tiles[y * CHUNK_W + X]; if (id === IDS.AIR || id === IDS.LEAVES || id === IDS.WOOD || !BLOCKS[id] || !BLOCKS[id].solid) continue; const k = id === IDS.SAND ? 'desert' : id === IDS.SNOW || id === IDS.ICE ? 'snow' : id === IDS.EBONSTONE ? 'corrupt' : id === IDS.JUNGLE_GRASS || id === IDS.MUD ? 'jungle' : 'forest'; n[k] = (n[k] || 0) + 1; break; } }
        let best = 'forest'; for (const k in n) if (n[k] > (n[best] || 0)) best = k; return best;
    }
    // 雲：三種大小各三款，直接用天空畫布的像素畫，不縮放
    const cloudImg = {};
    function cloudArt(v, size) {
        const key = v + '_' + size; if (cloudImg[key]) return cloudImg[key]; const z = [0.6, 0.8, 1][size], W = Math.ceil(54 * z), H = Math.ceil(22 * z), r = rng(40 + v), b = [], px = new Array(W * H);
        for (let i = 0; i < 7; i++) { const a = Math.sin((i + 0.5) / 7 * 3.14); b.push([(9 + i * 6) * z, (14 - a * 5 + r() * 2) * z, (4 + a * 4 + r() * 1.5) * z]); }
        for (let y = 0; y < H - 2; y++) for (let x = 0; x < W; x++) { let d = 9; b.forEach(q => { d = Math.min(d, Math.hypot(x - q[0], (y - q[1]) * 1.15) - q[2]); }); if (d < 0) px[y * W + x] = y > 15 * z ? '#b9cfe4' : y > 12 * z ? '#dbe8f3' : d > -1.5 && y < 10 * z ? '#ffffff' : '#f3f8fc'; }
        return (cloudImg[key] = paint(px, W, H, 1));
    }
    const ridge = (x, s, k) => Math.sin(x * 0.0021 * k + s) * 0.55 + Math.sin(x * 0.0057 * k + s * 2.3) * 0.3 + Math.sin(x * 0.013 * k + s * 4.1) * 0.15;
    // 天空自己一張四分之一大小的畫布，用 CSS 放大墊在遊戲畫布底下。不要畫回主畫布：整張大圖互相疊貼，沒有顯示卡的電腦會卡
    let skyCv = null;
    function skyLayer() {
        if (!skyCv) { skyCv = cv(1, 1); skyCv.id = 'sky-layer'; skyCv.style.cssText = 'position:fixed;left:0;top:0;z-index:-1;pointer-events:none;image-rendering:pixelated'; document.body.insertBefore(skyCv, document.body.firstChild); }
        const w = Math.ceil(width / 4), h = Math.ceil(height / 4); if (skyCv.width !== w || skyCv.height !== h) { skyCv.width = w; skyCv.height = h; skyCv.style.width = w * 4 + 'px'; skyCv.style.height = h * 4 + 'px'; }
        const g = skyCv.getContext('2d'); g.setTransform(0.25, 0, 0, 0.25, 0, 0); g.imageSmoothingEnabled = false; return g;
    }
    const s4 = (v) => Math.round(v / 4) * 4;
    let skyBuried = false;
    function sky() {
        // 夠深就整片岩層色，畫一次就好
        const buried = camera.y + height / 2 - CHUNK_H * 0.4 * S > height * 1.06, wasSize = skyCv && skyCv.width; const g = skyLayer(); if (buried && skyBuried && wasSize === skyCv.width) return; skyBuried = buried; if (buried) { g.fillStyle = '#14131f'; g.fillRect(0, 0, width, height); return; }
        const h = gameTime / DAY_LEN * 24, wet = Math.min(1, PROG.rain / 300), c = skyAt(h).map((v, i) => PROG.blood ? mix(v, ['#3a0612', '#8a1a26', '#3a0a18'][i], 0.7) : wet ? mix(v, ['#3a4458', '#6a788a', '#46525f'][i], 0.6 * wet) : v), night = clamp(h < 12 ? (6.6 - h) / 1.4 : (h - 17.6) / 1.4, 0, 1);
        const q = g.createLinearGradient(0, 0, 0, height); q.addColorStop(0, c[0]); q.addColorStop(0.78, c[1]); g.fillStyle = q; g.fillRect(0, 0, width, height);
        if (night > 0) for (let i = 0; i < 130; i++) { const a = hash(i, 7), sx = ((a % 4096) / 4096 * (width + 60) - camera.x * 0.02 % (width + 60) + (width + 60)) % (width + 60), sy = ((a >>> 12) % 1024) / 1024 * height * 0.7, tw = 0.55 + 0.45 * Math.sin(frameCount * 0.03 + i * 1.7), z = 4; g.globalAlpha = night * tw * (i % 9 === 0 ? 1 : 0.45); g.fillStyle = i % 5 ? '#ffffff' : '#ffe9b8'; g.fillRect(s4(sx), s4(sy), z, z); }
        g.globalAlpha = 1;
        // 太陽 6–18 點、月亮 18–6 點，走一條弧線
        const day = h >= 6 && h < 18, t = day ? (h - 6) / 12 : ((h + 6) % 24) / 12, bx = s4(width * (0.06 + 0.88 * t)), by = s4(height * (0.62 - Math.sin(t * Math.PI) * 0.5)), moonDay = !day && SEASON.now() === 'moon', R = day ? 28 : moonDay ? 48 : 24;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = day ? 0.5 : 0.28; g.drawImage(glow(day ? '#ffd88a' : '#9fb8ff'), bx - R * 4, by - R * 4, R * 8, R * 8); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        for (let y = -R; y < R; y += 4) { const w = Math.floor(Math.sqrt(R * R - (y + 2) * (y + 2)) / 4) * 4; g.fillStyle = day ? (y < -R / 3 ? '#fffbe0' : '#ffeb9c') : PROG.blood ? '#ff5a5a' : '#eef2ff'; g.fillRect((bx - w) | 0, (by + y) | 0, w * 2, 4); }
        if (!day) { g.fillStyle = '#c4cdea'; [[-8, -8, 8], [4, 4, 8], [-4, 8, 4], [8, -12, 4]].forEach(k => g.fillRect((bx + k[0]) | 0, (by + k[1]) | 0, k[2], k[2])); }
        const span = width + 260; clouds.forEach((o, i) => { if (i > 11) return; o.x += o.s * 0.5; if (o.x > 1e7) o.x = 0; const im = cloudArt(i % 4, i % 3), x = (((o.x - camera.x * (0.06 + (i % 3) * 0.05)) % span) + span) % span - 220, y = height * 0.05 + (hash(i, 3) % 1000) / 1000 * height * 0.34; g.globalAlpha = (0.9 - night * 0.72) * (0.6 + (i % 3) * 0.2); g.drawImage(im, s4(x), s4(y), im.width * 4, im.height * 4); }); g.globalAlpha = 1;
        // 遠景：三層山丘，跟著地形換色
        if (frameCount % 30 === 0 || !bio) bio = biome();
        const goal = BIOME[bio].map(rgb); if (!bioCol) bioCol = goal; else bioCol = bioCol.map((a, i) => a.map((v, k) => v + (goal[i][k] - v) * 0.03));
        const depth = camera.y + height / 2 - CHUNK_H * 0.4 * S;
        // 遠景寫成四分之一大小的像素，一次貼上再放大。逐條 fillRect 每格兩千多個指令，程式快、瀏覽器後台卻消化不完，走幾秒就卡
        const st = 4, qw = Math.ceil(width / st) + 1, qh = Math.ceil(height / st); if (!far) { far = cv(qw, qh); fg = far.getContext('2d'); } if (far.width !== qw || far.height !== qh || !farIm) { far.width = qw; far.height = qh; farIm = fg.createImageData(qw, qh); farPx = new Uint32Array(farIm.data.buffer); }
        farPx.fill(0); let ink = 0; const pen = (h6) => { const a = rgb(h6); ink = ((255 << 24) | (a[2] << 16) | (a[1] << 8) | a[0]) >>> 0; };
        const rect = (x, y, w, h) => { const xa = Math.max(0, x), xb = Math.min(qw, x + w), ya = Math.max(0, y), yb = Math.min(qh, y + h); if (xa < xb) for (let q = ya; q < yb; q++) farPx.fill(ink, q * qw + xa, q * qw + xb); };
        for (let l = 0; l < 3; l++) {
            const par = [0.12, 0.24, 0.4][l], tint = mix(hex(bioCol[l]), c[2], [0.62, 0.42, 0.26][l]), col = night > 0 ? mix(tint, '#10142e', night * 0.72) : tint, hi = mix(col, c[1], 0.18), amp = [150, 100, 60][l], base = height * [0.66, 0.76, 0.86][l] - depth * par * 0.5, off = Math.floor(camera.x * par / st);
            const top = (q) => Math.floor((base - (ridge(q * st, l * 9 + 2, 1 + l * 0.6) + 0.35) * amp) / st), rim = l === 0 ? 2 : 1;
            pen(hi); const hiInk = ink; pen(col);
            for (let x = 0; x < qw; x++) { const y = Math.max(0, top(x + off)); for (let q = y, k = y * qw + x; q < qh; q++, k += qw) farPx[k] = q < y + rim ? hiInk : ink; }
            if (l > 0 && bio !== 'desert') { // 遠樹剪影
                const gap = l === 1 ? 9 : 12, i0 = Math.floor(off / gap) - 2, i1 = Math.ceil((off + qw) / gap) + 2; pen(mix(col, '#0c1626', 0.14));
                for (let i = i0; i <= i1; i++) { const a = hash(i, l * 77); if (a % 5 === 0) continue; const wx = i * gap + a % 5, x = wx - off, y = top(wx), H = (l === 1 ? 6 : 10) + (a >>> 5) % 5; if (y - H > qh) continue; if (bio === 'snow' || a % 3 === 0) for (let k = 0; k < H; k++) { const w = Math.ceil(((k % 4) + k * 0.42) * 0.6); rect(x - w, y - H + k, w * 2 + 1, 1); } else { const w = Math.round(H * 0.38); rect(x, y - (H >> 1), 1, (H >> 1) + 1); rect(x - w, y - Math.round(H * 0.9), w * 2 + 1, Math.round(H * 0.42)); rect(x - Math.round(w * 0.65), y - H, Math.round(w * 1.3) + 1, Math.round(H * 0.6)); } }
            }
        }
        fg.putImageData(farIm, 0, 0);
        g.drawImage(far, 0, 0, qw * st, qh * st);
        // 往地底走，天空漸漸換成岩層，挖開淺層不會看到半空中的山
        if (wet) { g.fillStyle = 'rgba(190,214,240,.55)'; for (let i = 0; i < 45; i++) { const a = hash(i, 91), v = 9 + a % 5; g.fillRect(s4(((a >>> 4) % (width + 80) - frameCount * 2 - camera.x * 0.3) % (width + 80) + width + 80) % (width + 80), s4(((a >>> 9) % height + frameCount * v) % height), 4, 20); } }
        if (SEASON.now() === 'xmas') { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 60; i++) { const a = hash(i, 55), v = 0.8 + (a % 5) * 0.22; g.fillRect(s4(((a >>> 4) % (width + 80) + Math.sin(frameCount * 0.012 + i) * 26 - camera.x * 0.2) % (width + 80) + width + 80) % (width + 80), s4(((a >>> 9) % height + frameCount * v) % height), 4, a % 3 ? 4 : 8); } }
        const dark = clamp((depth - height * 0.55) / (height * 0.5), 0, 1); if (dark > 0) { g.globalAlpha = dark; g.fillStyle = '#14131f'; g.fillRect(0, 0, width, height); g.globalAlpha = 1; }
    }

    // ---------- 世界圖層 ----------
    let lc = null, lightIm = null, lightCv = null, sx0 = 0, sy0 = 0, sw = 0, sh = 0;
    let linked = null;
    function initLinked() { linked = new Uint8Array(TILE_IDS); for (const k in BLOCKS) { const d = BLOCKS[k]; if (d.solid && !d.platform && MAT[k]) linked[+k] = 1; } linked[IDS.TNT] = linked[IDS.FURNACE] = 1; }
    const link = (x, y) => (x < 0 || x >= CHUNK_W || y < 0 || y >= CHUNK_H) ? 1 : linked[tiles[y * CHUNK_W + x]];
    // 自己和四周都完全沒光，畫了也看不到：整排塗黑，不逐格畫。露天的空格不算
    const isDark = (x, y) => { if (x < 1 || y < 1 || x >= CHUNK_W - 1 || y >= CHUNK_H - 1) return false; const i = y * CHUNK_W + x; if (tiles[i] === IDS.AIR && walls[i] === IDS.AIR) return false; for (let a = -CHUNK_W; a <= CHUNK_W; a += CHUNK_W) if (lightMap[i + a] > 0 || lightMap[i + a - 1] > 0 || lightMap[i + a + 1] > 0) return false; return true; };
    function begin(x0, y0, x1, y1) {
        if (!lightCv) lightCv = cv(1, 1); lc = canvas.getContext('2d'); lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalAlpha = 1; lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, width, height); lc.imageSmoothingEnabled = false; sx0 = x0; sy0 = y0; sw = x1 - x0; sh = y1 - y0;
        lc.save(); lc.translate(-Math.floor(camera.x), -Math.floor(camera.y));
        lc.fillStyle = 'rgb(6,7,20)'; for (let y = y0; y < y1; y++) { let from = -1; for (let x = x0; x <= x1; x++) { const k = x < x1 && isDark(x, y); if (k && from < 0) from = x; else if (!k && from >= 0) { lc.fillRect(from * S, y * S, (x - from) * S, S); from = -1; } } }
        return lc;
    }
    function drawWall(g, id, x, y, px, py) {
        if (id === IDS.FENCE || id === IDS.GLASS_WALL || BLOCKS[id].wallIcon) { if (BLOCKS[id].icon) g.drawImage(BLOCKS[id].icon, px, py); return; }
        const w = wall(id, hash(x, y) & 3); if (w) g.drawImage(w, px, py); else { g.fillStyle = '#1e1c2a'; g.fillRect(px, py, S, S); }
        // 貼著實心方塊的邊壓暗，牆才像在後面
        g.fillStyle = 'rgba(8,8,20,.34)'; if (link(x, y - 1)) { g.fillRect(px, py, S, 4); g.fillRect(px, py + 4, S, 4); } if (link(x - 1, y)) g.fillRect(px, py, 4, S); if (link(x + 1, y)) g.fillRect(px + S - 4, py, 4, S);
    }
    const lateLeaf = [], lamps = [], GLOW = { 34: '#ff4a72', 36: '#4aa8ff', 39: '#a878ff', 67: '#ffd24a', 68: '#ff6a2a', 106: '#c8a8ff', 141: '#5ab8f6', 142: '#ff9a3c', 143: '#ffc27a', 144: '#ffe28a', 158: '#ffe28a', 164: '#ff9a3c', 166: '#ffe28a', 188: '#5ab8f6', 194: '#ffe28a', 217: '#ffd24a', 224: '#ff9a6a', 226: '#ff5a3a', 229: '#ffe8a8', 234: '#c8f0ff' }; // 生命水晶、蘑菇、洞穴水晶、寶箱
    function drawTile(g, id, x, y, px, py) {
        const h = hash(x, y);
        if (MAT[id] && linked[id]) { const m = (link(x, y - 1) ? 0 : 1) | (link(x + 1, y) ? 0 : 2) | (link(x, y + 1) ? 0 : 4) | (link(x - 1, y) ? 0 : 8); g.drawImage(tile(id, m, h & 3), px, py); return; }
        if (id === IDS.WOOD) { const L = getTile(x - 1, y) === id, R = getTile(x + 1, y) === id, solo = L || R; g.drawImage(trunk(h % 5, !!link(x, y + 1), solo), px, py); if (leafy(x, y)) lateLeaf.push(x, y); return; }
        if (id === IDS.LEAVES) { lateLeaf.push(x, y); return; }
        if (id === IDS.TORCH || id === IDS.LANTERN || id === IDS.CAMPFIRE || id === IDS.FIREFLY_IN_A_BOTTLE || id === IDS.MOONGLOW || GLOW[id]) lamps.push(px + 16, py + (id === IDS.TORCH ? 9 : 16), id);
        if (id === IDS.FLOWER || id === IDS.DAYBLOOM || id === IDS.MOONGLOW) { flower(g, id, h, px, py); return; }
        if (BLOCKS[id].anim) { g.drawImage(BLOCKS[id].anim[(frameCount >> 3) & 1], px, py); return; }
        if (BLOCKS[id].icon) g.drawImage(BLOCKS[id].icon, px, py);
    }
    function flower(g, id, h, px, py) {
        const c = id === IDS.DAYBLOOM ? ['#f6c93a', '#fff0a0', '#c8702a'] : id === IDS.MOONGLOW ? ['#5ab8f6', '#d0f2ff', '#eafcff'] : [['#f07a9c', '#ffc2d4', '#ffe28a'], ['#f2f0ff', '#ffffff', '#ffd75e'], ['#b48af0', '#e0ccff', '#ffe28a']][h % 3];
        const sway = Math.round(Math.sin(frameCount * 0.03 + px * 0.02)) * 2, x = px + 14 + sway, y = py + 8 + (h >>> 3) % 3 * 2;
        g.fillStyle = '#2f7a3a'; g.fillRect(px + 14, y + 14, 2, py + S - y - 14); g.fillRect(x, y + 8, 2, 8); g.fillStyle = '#6cc458'; g.fillRect(px + 16, y + 16, 4, 2); g.fillRect(px + 10, y + 18, 4, 2);
        g.fillStyle = c[0]; g.fillRect(x - 6, y, 14, 6); g.fillRect(x - 2, y - 4, 6, 14); g.fillStyle = c[1]; g.fillRect(x - 4, y - 2, 4, 4); g.fillRect(x + 2, y - 2, 4, 4); g.fillStyle = c[2]; g.fillRect(x - 1, y + 1, 4, 4);
    }
    // 草地上的小草：只是畫的，不是方塊
    function foliage(g, x, y, px, py) {
        const u = y + 1 < CHUNK_H ? tiles[(y + 1) * CHUNK_W + x] : 0; if (u !== IDS.GRASS && u !== IDS.JUNGLE_GRASS) return; const h = hash(x, y * 3); if (h % 4 === 0) return;
        const c = MAT[u].top, s = Math.sin(frameCount * 0.025 + x * 0.7) * 1.6;
        for (let i = 0; i < 5; i++) { const a = (h >>> (i * 3)) & 7, bx = px + 2 + i * 6 + (a & 1) * 2, H = 4 + a; g.fillStyle = c[1 + (a % 3)]; g.fillRect(bx, py + S - H, 2, H); g.fillRect(bx + (Math.round(s / 2) * 2), py + S - H - 2, 2, 4); }
    }
    function liquid(g, id, x, y, px, py) {
        const top = getTile(x, y - 1) !== id, t = frameCount * 0.05;
        if (id === IDS.WATER) {
            let d = 0; while (d < 6 && getTile(x, y - 1 - d) === id) d++; g.fillStyle = ['rgba(70,160,226,.62)', 'rgba(58,144,214,.66)', 'rgba(48,128,202,.7)', 'rgba(40,112,188,.74)', 'rgba(34,98,172,.78)', 'rgba(28,84,156,.82)', 'rgba(24,74,142,.84)'][d]; const o = top ? 4 : 0; g.fillRect(px, py + o, S, S - o);
            if (top) for (let i = 0; i < 16; i++) { const k = Math.round(Math.sin(t + (px + i * 2) * 0.09)) * 2; g.fillStyle = 'rgba(214,244,255,.85)'; g.fillRect(px + i * 2, py + 3 + k, 2, 3); }
            else if ((hash(x, y) + (frameCount >> 5)) % 7 === 0) { g.fillStyle = 'rgba(210,240,255,.25)'; g.fillRect(px + 8, py + 12, 12, 2); }
        } else {
            g.fillStyle = '#d8401c'; g.fillRect(px, py + (top ? 4 : 0), S, S - (top ? 4 : 0)); const h = hash(x, y); g.fillStyle = '#f5782a'; for (let i = 0; i < 4; i++) { const a = (h >>> (i * 5)) & 31; g.fillRect(px + (a & 14) * 1.6, py + 6 + ((a * 5 + (frameCount >> 3) + i * 9) % 24), 8, 4); }
            if (top) for (let i = 0; i < 16; i++) { const k = Math.round(Math.sin(t * 0.6 + (px + i * 2) * 0.07)) * 2; g.fillStyle = '#ffd35a'; g.fillRect(px + i * 2, py + 3 + k, 2, 4); }
        }
    }
    const CRACK = [[16, 16, 10, 8], [16, 16, 24, 10], [16, 16, 20, 26], [10, 8, 4, 10], [24, 10, 28, 4], [20, 26, 12, 30], [16, 16, 6, 22], [24, 10, 30, 16], [6, 22, 2, 28], [20, 26, 28, 28]];
    function crack(g, px, py, k) { g.strokeStyle = 'rgba(14,10,20,.85)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < Math.ceil(clamp(k, 0, 1) * CRACK.length); i++) { const c = CRACK[i]; g.moveTo(px + c[0], py + c[1]); g.lineTo(px + c[2], py + c[3]); } g.stroke(); }
    const leafy = (x, y) => { const t = getTile(x, y); return t === IDS.LEAVES || (t === IDS.WOOD && getTile(x - 1, y) === IDS.LEAVES && getTile(x + 1, y) === IDS.LEAVES); };
    // 樹葉最後疊上去，再把整層壓上平滑的光影
    function end() {
        const g = lc;
        for (let i = 0; i < lateLeaf.length; i += 2) { const x = lateLeaf[i], y = lateLeaf[i + 1], up = !leafy(x, y - 1), dn = !leafy(x, y + 1); g.drawImage(leaf(hash(x, y) % 6, up ? 2 : dn ? 0 : 1), x * S - 12, y * S - 12 + Math.round(Math.sin(frameCount * 0.02 + x * 0.6) * 0.6)); const p = tiles[y * CHUNK_W + x] === IDS.LEAVES ? tileColors[y * CHUNK_W + x] : 0; if (p > 0 && PAINT_COLORS[p]) { g.fillStyle = PAINT_COLORS[p]; g.fillRect(x * S, y * S, S, S); } }
        lateLeaf.length = 0; g.restore();
        // 每格一個像素，放大時自動漸層；source-atop 只蓋到畫過的地方，不會弄髒天空
        if (lightCv.width !== sw || lightCv.height !== sh) { lightCv.width = sw; lightCv.height = sh; }
        const k = lightCv.getContext('2d'), im = lightIm && lightIm.width === sw && lightIm.height === sh ? lightIm : (lightIm = k.createImageData(sw, sh)), d = im.data;
        for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const i = (y * sw + x) * 4, v = lightMap[(sy0 + y) * CHUNK_W + sx0 + x]; d[i] = 6; d[i + 1] = 7; d[i + 2] = 20; d[i + 3] = 255 * (1 - Math.min(1, Math.pow(v, 0.62))); }
        k.putImageData(im, 0, 0); g.save(); g.globalCompositeOperation = 'source-atop'; g.imageSmoothingEnabled = true; g.drawImage(lightCv, sx0 * S - Math.floor(camera.x), sy0 * S - Math.floor(camera.y), sw * S, sh * S);
        g.globalCompositeOperation = 'lighter'; g.translate(-Math.floor(camera.x), -Math.floor(camera.y));
        for (let i = 0; i < lamps.length; i += 3) { const id = lamps[i + 2], f = 0.2 + Math.sin(frameCount * 0.13 + lamps[i]) * 0.025, R = id === IDS.CAMPFIRE ? 210 : id === IDS.MOONGLOW ? 60 : GLOW[id] ? (BLOCKS[id].light > 11 ? 170 : 90) : 170, c = GLOW[id] ? GLOW[id] : id === IDS.FIREFLY_IN_A_BOTTLE ? '#b8ff4a' : id === IDS.MOONGLOW ? '#6ac8ff' : '#ff9a3c'; g.globalAlpha = f; g.drawImage(glow(c), lamps[i] - R / 2, lamps[i + 1] - R / 2, R, R); }
        lamps.length = 0; g.restore();
    }
    function drop(g, d) {
        const y = d.y + Math.sin(frameCount * 0.06 + d.x) * 2 - 2; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(Math.round(d.x) + 1, Math.round(d.y) + 12, 14, 2);
        if (BLOCKS[d.id].icon) g.drawImage(BLOCKS[d.id].icon, Math.round(d.x) - 2, Math.round(y) - 4, 20, 20); else { g.fillStyle = BLOCKS[d.id].color; g.fillRect(d.x, y, 16, 16); }
    }
    function playerShade() { const el = document.getElementById('adv-gif-player'); if (!el) return; let b = Math.max(0.5, Math.min(1, lightAt(player.x + 10, player.y + 20) + 0.12)); b = (Math.round(b * 10) / 10).toFixed(2); if (el._b !== b) { el._b = b; el.style.filter = b === '1.00' ? '' : 'brightness(' + b + ')'; } }
    function cursor(g, tx, ty, ok) { const x = tx * S, y = ty * S, c = ok ? 'rgba(255,240,170,.95)' : 'rgba(255,255,255,.35)'; g.fillStyle = c; [[0, 0, 8, 2], [0, 0, 2, 8], [24, 0, 8, 2], [30, 0, 2, 8], [0, 30, 8, 2], [0, 24, 2, 8], [24, 30, 8, 2], [30, 24, 2, 8]].forEach(k => g.fillRect(x + k[0], y + k[1], k[2], k[3])); }
    function pointer(g, x, y) { if (!SP.ptr) SP.ptr = art(['oo.......', 'owo......', 'owwo.....', 'owwwo....', 'owwwwo...', 'owwwwwo..', 'owwwoooo.', 'owowo....', 'oo.owo...', '....oo...'], { o: OUT, w: '#ffffff' }); g.drawImage(SP.ptr, x, y); }

    // ---------- 介面圖 ----------
    function initUi() {
        const H = ['.oo...oo..', 'ohmo.ommo.', 'ohmmommmo.', 'ommmmmmmo.', '.ommmmso..', '..ommso...', '...oso....', '....o.....'], M = ['....oo....', '...ohmo...', 'oooohmoooo', 'ohhmmmmmmo', '.ommmmmso.', '..ommmso..', '..omoomo..', '.oso..oso.', '.oo....oo.'], r = document.documentElement.style, u = (c) => 'url(' + c.toDataURL() + ')';
        r.setProperty('--heart', u(art(H, { o: OUT, h: '#ffc2c8', m: '#e63950', s: '#9c1c38' }))); r.setProperty('--heart-gold', u(art(H, { o: OUT, h: '#fff6b8', m: '#ffc42e', s: '#c87a1a' }))); r.setProperty('--heart-off', u(art(H, { o: OUT, h: '#5a5468', m: '#403a4c', s: '#332e3e' })));
        r.setProperty('--mana', u(art(M, { o: OUT, h: '#d8ecff', m: '#4a90f6', s: '#2a55b8' }))); r.setProperty('--mana-off', u(art(M, { o: OUT, h: '#5a5468', m: '#403a4c', s: '#332e3e' })));
    }
    // 新內容的圖在 adventure_content_art.js。先畫它，材質和圖示才會一起進表
    const EXTRA = {}; let extraIds = [];
    const setIcon = (id, name, pal) => { const c = art(TOOL[name], pal), t = cv(S, S); t.getContext('2d').drawImage(c, (S - Math.min(S, c.width)) >> 1, (S - Math.min(S, c.height)) >> 1); BLOCKS[id].icon = t; return id; };
    function init() { if (ITEM_DONE) return; ITEM_DONE = true; initMat(); extraIds = ADV_ART({ set: setIcon, art, metal, paint, rng, shade, OUT, MAT, SP, TOOL, EXTRA }); ADV_ART2({ set: setIcon, art, metal, paint, OUT, MAT, SP, TOOL, EXTRA, GRID, shade }, extraIds); ADV_ART3({ set: setIcon, art, metal, paint, OUT, MAT, SP, TOOL, EXTRA, GRID, shade }, extraIds); initLinked(); initItems(); initMobs(); initUi(); }
    // 小地圖用的顏色：跟畫面上的材質同一套
    const mapColor = (id) => { const m = MAT[id]; if (m) return m.ore ? m.ore[1] : m.top ? m.top[1] : m.c[1]; return id === IDS.WOOD ? '#5c3a26' : id === IDS.LEAVES ? '#2f7d3d' : null; };
    // 第二批的飛行物：炸彈和飛刀用道具圖，其他用色塊
    const SHOT = { comet: ['#ffffff', '#ff6ad0', 26, 8], void: ['#ffffff', '#a05af0', 30, 16], snowball: ['#ffffff', '#d8ecfa', 12, 12], bullet: ['#fff2a0', '#d8b050', 14, 4], frost: ['#ffffff', '#8ad8ff', 16, 8], ember: ['#fff2a0', '#ff7a2a', 20, 8] };
    const shotLook = (g, p) => { const q = SHOT[p.type]; if (!q) { const im = BLOCKS[p.type === 'bomb' ? IDS.BOMB : IDS.KNIFE].icon; g.rotate(p.type === 'bomb' ? frameCount * 0.2 : 0.78); g.drawImage(im, -11, -11, 22, 22); return; } g.fillStyle = q[1]; g.fillRect(-q[2] / 2, -q[3] / 2, q[2], q[3]); g.fillStyle = q[0]; g.fillRect(0, -q[3] / 4, q[2] / 2, q[3] / 2); };
    const fireball = (g) => { const im = SP.fireball; g.drawImage(im, -im._cx, -im._cy); g.fillStyle = 'rgba(255,138,42,.6)'; g.fillRect(-20, -3, 10, 6); };
    // 坐騎畫在人的下面。人往上抬多少看 mountLift
    function mount(g) { const m = player.mount && SP.mount[player.mount]; if (!m) return; const im = m[Math.abs(player.vx) > 0.4 ? (frameCount >> 2) & 1 : 0]; g.save(); g.translate(Math.round(player.x + 10), Math.round(player.y + player.h + stepLift + 2)); if (!player.facingRight) g.scale(-1, 1); g.drawImage(im, -im.width / 2, -im.height); g.restore(); }
    return { init, mount, shotLook, fireball, mapColor, sky, begin, end, drawWall, drawTile, foliage, liquid, crack, mob, pet, drop, playerShade, cursor, pointer, lightWindow, isDark, isLinked: (id) => linked[id] === 1 };
})();
