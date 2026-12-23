// 冒險模式地圖：右上角小地圖＋按 M 的大地圖
// - 走過、看得到的地方才會亮出來。探索紀錄寫進世界存檔的新欄位 map，舊檔沒有就從零開始。
// - 整張世界一格一像素畫在離屏畫布，只更新鏡頭附近，不會每次重掃 60 萬格。
const AMAP = (function () {
    'use strict';
    let seen = null, full = null, fctx = null, colors = null, wallColors = null;
    let mini = null, mctx = null, big = null, bcv = null, bctx = null;
    let zoom = 3, cx = 0, cy = 0, follow = true, open = false, death = null, block = null;
    const INK = '#1d1722';
    const pack = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    function parse(c) {
        let m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (m) return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16));
        m = /rgba?\(([^)]+)\)/.exec(c || ''); if (m) return m[1].split(',').slice(0, 3).map(Number); return [140, 130, 150];
    }
    function initColors() {
        colors = new Uint32Array(TILE_IDS); wallColors = new Uint32Array(TILE_IDS);
        for (const k in BLOCKS) { const id = +k; if (bagOnly(id) || id >= TILE_IDS) continue; const c = parse(ART.mapColor(id) || BLOCKS[k].color); colors[id] = pack(c[0], c[1], c[2]); wallColors[id] = pack(c[0] * 0.3 + 10 | 0, c[1] * 0.3 + 10 | 0, c[2] * 0.3 + 18 | 0); }
        colors[IDS.WATER] = pack(58, 130, 210); colors[IDS.LAVA] = pack(245, 110, 40);
    }
    // 天空越高越深
    const skyColor = (y) => { const t = Math.min(1, y / 130); return pack(70 + 60 * t | 0, 130 + 60 * t | 0, 205 + 25 * t | 0); };
    // 花草、火把這種小東西不佔地圖，看它後面是什麼就畫什麼
    const plain = (id) => { const d = BLOCKS[id]; return id === IDS.AIR || !d || (!d.solid && !d.liquid && !MARK.has(id)); };
    let MARK = new Set();
    function colorAt(i, y) { const id = tiles[i]; if (!plain(id)) return colors[id]; const w = walls[i]; return w ? wallColors[w] : skyColor(y); }
    function init() {
        const n = CHUNK_W * CHUNK_H; if (!seen || seen.length !== n) seen = new Uint8Array(n);
        MARK = new Set([IDS.CHEST, IDS.LOOT_CHEST, IDS.SKYWARE_CHEST, IDS.TELEPORTER]); initColors();
        full = document.createElement('canvas'); full.width = CHUNK_W; full.height = CHUNK_H; fctx = full.getContext('2d');
        const im = fctx.createImageData(CHUNK_W, CHUNK_H), px = new Uint32Array(im.data.buffer);
        for (let i = 0; i < n; i++) if (seen[i]) px[i] = colorAt(i, (i / CHUNK_W) | 0); fctx.putImageData(im, 0, 0);
        mini = document.getElementById('minimap'); mctx = mini.getContext('2d'); mini.onclick = toggle;
        big = document.getElementById('world-map'); bcv = document.getElementById('world-map-canvas'); bctx = bcv.getContext('2d');
        document.getElementById('world-map-close').onclick = toggle; document.getElementById('world-map-me').onclick = () => { follow = true; };
        let drag = null;
        bcv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; try { bcv.setPointerCapture(e.pointerId); } catch (_) {} };
        bcv.onpointermove = (e) => { if (!drag) return; follow = false; cx -= (e.clientX - drag[0]) / zoom; cy -= (e.clientY - drag[1]) / zoom; drag = [e.clientX, e.clientY]; limit(); };
        bcv.onpointerup = bcv.onpointercancel = () => { drag = null; };
        const setZoom = (z) => { zoom = Math.max(1, Math.min(10, z)); limit(); };
        bcv.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
        document.getElementById('world-map-in').onclick = () => setZoom(zoom + 1); document.getElementById('world-map-out').onclick = () => setZoom(zoom - 1);
        reveal();
    }
    // 畫面上亮著的格子算看過
    function reveal() {
        const x0 = Math.max(0, Math.floor(camera.x / 32)), y0 = Math.max(0, Math.floor(camera.y / 32)), x1 = Math.min(CHUNK_W, Math.ceil((camera.x + width) / 32)), y1 = Math.min(CHUNK_H, Math.ceil((camera.y + height) / 32)), w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
        if (!block || block.width !== w || block.height !== h) block = fctx.createImageData(w, h); const px = new Uint32Array(block.data.buffer);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * CHUNK_W + x0 + x; if (!seen[i] && lightMap[i] > 0.12) seen[i] = 1; px[y * w + x] = seen[i] ? colorAt(i, y0 + y) : 0; }
        fctx.putImageData(block, x0, y0);
    }
    function limit() { cx = Math.max(0, Math.min(CHUNK_W, cx)); cy = Math.max(0, Math.min(CHUNK_H, cy)); }
    function dot(g, x, y, c, r) { g.fillStyle = INK; g.fillRect(Math.round(x) - r - 1, Math.round(y) - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = c; g.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2, r * 2); }
    function points() {
        const p = [{ x: (spawnPoint.x + 10) / 32, y: (spawnPoint.y + 20) / 32, c: '#6fce3f', n: '重生點' }];
        teleporters.forEach(t => p.push({ x: t.x + 0.5, y: t.y + 0.5, c: '#5fd6ee', n: t.name }));
        for (const m of mobs) if (m.type === 'merchant') p.push({ x: (m.x + 10) / 32, y: (m.y + 20) / 32, c: '#f6c93a', n: '商人' }); else if (m.boss && m.name) p.push({ x: (m.x + 30) / 32, y: (m.y + 30) / 32, c: '#e6404a', n: '魔王' });
        p.push(...NPC.points()); if (PROG.dungeon && seen && seen[Math.floor(PROG.dungeon[1]) * CHUNK_W + PROG.dungeon[0]]) p.push({ x: PROG.dungeon[0] + 0.5, y: PROG.dungeon[1], c: '#5a90f0', n: '地牢' }); if (death) p.push({ x: death[0], y: death[1], c: '#c9c2d8', n: '上次倒下' }); return p;
    }
    function paint(g, W, H, z, ox, oy, names) {
        g.imageSmoothingEnabled = false; g.fillStyle = '#15131c'; g.fillRect(0, 0, W, H);
        g.drawImage(full, 0, 0, CHUNK_W, CHUNK_H, Math.round(-ox * z), Math.round(-oy * z), CHUNK_W * z, CHUNK_H * z);
        for (const p of points()) {
            let x = (p.x - ox) * z, y = (p.y - oy) * z; const inside = x > 3 && y > 3 && x < W - 3 && y < H - 3; if (!inside && names) continue;
            x = Math.max(5, Math.min(W - 5, x)); y = Math.max(5, Math.min(H - 5, y)); g.globalAlpha = inside ? 1 : 0.65; dot(g, x, y, p.c, names ? 4 : inside ? 3 : 2); g.globalAlpha = 1; // 小地圖外的地點貼在邊上，當指路用
            if (names) { g.font = 'bold 13px "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(p.n, x, y - 10); g.fillStyle = '#f4f1fa'; g.fillText(p.n, x, y - 10); }
        }
        const x = ((player.x + 10) / 32 - ox) * z, y = ((player.y + 20) / 32 - oy) * z; dot(g, x, y, (frameCount >> 4) & 1 ? '#ffffff' : '#ff8a5a', names ? 4 : 3);
    }
    function tick() {
        if (!full) return; if (frameCount % 15 === 0) reveal();
        if (frameCount % 4 === 0 && mini.offsetParent !== null) { const W = mini.width, H = mini.height, z = 2, ox = Math.max(0, Math.min(CHUNK_W - W / z, player.x / 32 - W / z / 2)), oy = Math.max(0, Math.min(CHUNK_H - H / z, player.y / 32 - H / z / 2)); paint(mctx, W, H, z, ox, oy, false); }
        if (open && frameCount % 2 === 0) {
            const r = bcv.getBoundingClientRect(), W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height)); if (bcv.width !== W || bcv.height !== H) { bcv.width = W; bcv.height = H; }
            if (follow) { cx = player.x / 32; cy = player.y / 32; }
            const vw = W / zoom, vh = H / zoom, ox = vw >= CHUNK_W ? (CHUNK_W - vw) / 2 : Math.max(0, Math.min(CHUNK_W - vw, cx - vw / 2)), oy = vh >= CHUNK_H ? (CHUNK_H - vh) / 2 : Math.max(0, Math.min(CHUNK_H - vh, cy - vh / 2)); cx = ox + vw / 2; cy = oy + vh / 2; paint(bctx, W, H, zoom, ox, oy, true);
        }
    }
    function toggle() { open = !open; big.style.display = open ? 'flex' : 'none'; if (open) follow = true; }
    // ---- 存檔：一格一位元，再轉成字串
    function save() {
        if (!seen) return undefined; const b = new Uint8Array(Math.ceil(seen.length / 8)); for (let i = 0; i < seen.length; i++) if (seen[i]) b[i >> 3] |= 1 << (i & 7);
        let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return { seen: btoa(s), death: death };
    }
    function load(d) {
        seen = new Uint8Array(CHUNK_W * CHUNK_H); death = null; if (!d || typeof d !== 'object') return;
        try { const s = atob(d.seen || ''); if (s.length === Math.ceil(seen.length / 8)) for (let i = 0; i < seen.length; i++) seen[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch (_) { }
        if (Array.isArray(d.death) && Number.isFinite(d.death[0]) && Number.isFinite(d.death[1])) death = [d.death[0], d.death[1]];
    }
    function died() { death = [(player.x + 10) / 32, Math.min(CHUNK_H - 2, (player.y + 20) / 32)]; }
    return { init, tick, toggle, save, load, died, isOpen: () => open, _seen: () => seen };
})();
