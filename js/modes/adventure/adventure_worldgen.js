// 新世界的地底（CHG-0370）：大洞穴、地面洞口、礦道、小屋、主題洞穴、金字塔、地獄廢墟、寶箱和生命水晶。
// generateWorld 會叫三次：carveCaves（地形填完）、decorateSurface（種樹前）、buildUnderground（全部長完最後放，才不會被別人挖掉）。
// 這裡直接寫 tiles，不走 setTile：setTile 每次都會重算光。
const WG = (function () {
    const at = (x, y) => y * CHUNK_W + x, inside = (x, y) => x > 2 && y > 2 && x < CHUNK_W - 3 && y < CHUNK_H - 3;
    const HELL = CHUNK_H - 60, EMPTY = (id) => id === IDS.AIR || id === IDS.COBWEB || id === IDS.POT;
    let ground = [];
    const put = (x, y, id, w) => { if (!inside(x, y)) return; tiles[at(x, y)] = id; if (w !== undefined) walls[at(x, y)] = w; };
    const hollow = (x, y) => { if (!inside(x, y)) return; const i = at(x, y), id = tiles[i]; if (id === IDS.WATER || id === IDS.LAVA || id === IDS.LOOT_CHEST) return; tiles[i] = IDS.AIR; if (walls[i] === IDS.AIR) walls[i] = y > ground[x] + 12 ? IDS.STONE : IDS.DIRT; };
    const blob = (cx, cy, rx, ry, fn) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const d = Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2) + noise(x * 0.2, y * 0.2, 77) * 0.35; if (d < 1) fn(x, y, d); } };
    const solid = (x, y) => { const d = BLOCKS[tiles[at(x, y)]]; return !!(d && d.solid && !d.platform); };
    const floorAt = (x, y) => inside(x, y) && EMPTY(tiles[at(x, y)]) && solid(x, y + 1);
    const farFromSpawn = (x, n) => Math.abs(x - CHUNK_W / 2) > n;

    function carveCaves(heights) {
        ground = heights;
        for (let x = 3; x < CHUNK_W - 3; x++) for (let y = heights[x] + 7; y < HELL; y++) {
            if (Math.abs(x - CHUNK_W / 2) < 16 && y < heights[x] + 16) continue; // 出生點腳下要站得住
            const deep = (y - heights[x]) / 120;
            if (Math.abs(noise(x * 0.018, y * 0.042, 7.3)) < 0.03 + deep * 0.016 || noise(x * 0.035, y * 0.06, 21.7) > 0.4 - deep * 0.07) hollow(x, y);
        }
        // 地面洞口：斜斜往下通到洞裡，不用自己挖第一條路
        for (let n = 0; n < 16; n++) {
            let x = 60 + (CHUNK_W - 120) * (n + Math.random() * 0.7) / 16; if (!farFromSpawn(x, 18)) x += 40;
            let y = heights[Math.floor(x)] - 1, dir = Math.random() < 0.5 ? 1 : -1; const len = rnd(35, 60);
            for (let k = 0; k < len; k++) { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 1; b++) if (a * a + b * b < 6) { const X = Math.floor(x) + a, Y = Math.floor(y) + b; if (inside(X, Y) && Y >= heights[X] - 1) { tiles[at(X, Y)] = IDS.AIR; if (Y > heights[X] + 3) walls[at(X, Y)] = IDS.DIRT; } } x += dir * (0.7 + Math.random() * 0.6); y += 0.55 + Math.random() * 0.5; if (Math.random() < 0.05) dir = -dir; }
        }
    }

    // 沙子下面空了會整片塌掉。沙漠底層和懸在洞上的沙改成砂岩
    function holdSand(heights) { for (let x = 0; x < CHUNK_W; x++) for (let y = CHUNK_H - 4; y >= heights[x]; y--) { const i = at(x, y); if (tiles[i] !== IDS.SAND) continue; const d = BLOCKS[tiles[i + CHUNK_W]]; if (y > heights[x] + 3 || !d.solid || d.platform) tiles[i] = IDS.SANDSTONE; } }
    function decorateSurface(heights) {
        ground = heights; holdSand(heights);
        // 小池塘：地面就能釣魚
        let made = 0;
        for (let t = 0; t < 400 && made < 10; t++) {
            const x = rnd(40, CHUNK_W - 40); if (!farFromSpawn(x, 25)) continue; let ok = true, low = 0;
            for (let k = -7; k <= 7; k++) { if (tiles[at(x + k, heights[x + k])] !== IDS.GRASS) ok = false; low = Math.max(low, heights[x + k]); } if (!ok) continue;
            for (let k = -6; k <= 6; k++) { const dep = Math.round(4 * (1 - Math.pow(k / 7, 2))); for (let y = heights[x + k]; y < low + dep; y++) { tiles[at(x + k, y)] = y >= low ? IDS.WATER : IDS.AIR; walls[at(x + k, y)] = IDS.AIR; } for (let y = low + dep; y < low + dep + 2; y++) tiles[at(x + k, y)] = IDS.MUD; }
            for (const k of [-7, 7]) for (let y = low; y < low + 3; y++) tiles[at(x + k, y)] = IDS.DIRT;
            made++;
        }
        for (let x = 8; x < CHUNK_W - 8; x++) { const h = heights[x]; if (x < CHUNK_W * 0.75 && tiles[at(x, h)] === IDS.SAND && Math.random() < 0.05 && farFromSpawn(x, 4)) { const n = rnd(2, 4); for (let k = 1; k <= n; k++) if (tiles[at(x, h - k)] === IDS.AIR) tiles[at(x, h - k)] = IDS.CACTUS; x += 3; } }
    }

    const biomeAt = (x) => x > CHUNK_W * 0.75 ? 'snow' : Math.abs(x - CHUNK_W * 0.15) < 42 ? 'jungle' : noise(x * 0.02, 99, 99) > 0.12 ? 'desert' : 'forest';
    const STYLE = { forest: ['PLANKS', 'WOOD_WALL'], jungle: ['MUD', 'WOOD_WALL'], desert: ['RED_BRICK', 'BRICK_WALL'], snow: ['ICE', 'GLASS_WALL'], deep: ['BRICKS', 'STONE_WALL'], hell: ['HELL_BRICK', 'BRICK_WALL'] };
    // 小屋：找一個有立足點的洞邊，兩側開門並挖通到洞裡
    function cabin(x, y, kind) {
        const w = rnd(9, 13), h = 6, s = STYLE[kind], B = IDS[s[0]], Wl = IDS[s[1]];
        if (!inside(x - 2, y - h - 1) || !inside(x + w + 2, y + 2)) return false;
        for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const t = tiles[at(x + a, y - b)]; if (t === IDS.WATER || t === IDS.LAVA || BLOCKS[t].hardness > 9000) return false; }
        for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const edge = a === 0 || a === w - 1 || b === 0 || b === h - 1; put(x + a, y - b, edge ? B : IDS.AIR, Wl); }
        for (const side of [0, w - 1]) { const dir = side ? 1 : -1; for (const b of [1, 2]) put(x + side, y - b, IDS.AIR, Wl); for (let k = 1; k < 12; k++) { const X = x + side + dir * k; if (!inside(X, y - 1) || (EMPTY(tiles[at(X, y - 1)]) && EMPTY(tiles[at(X, y - 2)]))) break; hollow(X, y - 1); hollow(X, y - 2); hollow(X, y - 3); } }
        const mid = x + (w >> 1);
        put(mid, y - 1, kind === 'hell' ? IDS.SHADOW_CHEST : kind === 'deep' && Math.random() < 0.5 ? IDS.GOLD_CHEST : IDS.LOOT_CHEST);
        put(mid, y - h + 2, IDS.LANTERN); if (kind !== 'hell') { put(x + 2, y - 1, IDS.TABLE); put(x + 3, y - 1, IDS.CHAIR); put(x + w - 3, y - 1, oneOf([IDS.BOOKSHELF, IDS.POT, IDS.WORKBENCH, IDS.BED])); }
        return true;
    }
    function shaft(x, y) { // 廢棄礦道
        const len = rnd(40, 75), dir = Math.random() < 0.5 ? 1 : -1; if (!inside(x + len * dir, y)) return false;
        for (let k = 0; k < len; k++) {
            const X = x + k * dir; for (let b = 0; b < 4; b++) { hollow(X, y - b); if (tiles[at(X, y - b)] === IDS.WATER) put(X, y - b, IDS.AIR); }
            if (!solid(X, y + 1)) put(X, y + 1, IDS.WOOD_PLATFORM);
            if (k % 9 === 4) { for (let b = 0; b < 3; b++) put(X, y - b, IDS.AIR, IDS.FENCE); for (let a = -1; a <= 1; a++) put(X + a, y - 3, IDS.PLANKS); if (k % 18 === 4) put(X + 1, y - 2, IDS.TORCH); }
            if (k % 13 === 7 && Math.random() < 0.6) put(X, y, IDS.POT);
        }
        put(x + (len - 2) * dir, y, IDS.LOOT_CHEST); put(x + (len - 3) * dir, y - 1, IDS.TORCH); return true;
    }
    function mushroomCave(x, y) {
        blob(x, y, 19, 9, (a, b) => hollow(a, b)); blob(x, y, 23, 13, (a, b) => { if (inside(a, b) && solid(a, b) && BLOCKS[tiles[at(a, b)]].hardness < 60) tiles[at(a, b)] = EMPTY(tiles[at(a, b - 1)]) ? IDS.MUSH_GRASS : IDS.MUD; });
        for (let a = x - 22; a <= x + 22; a++) for (let b = y - 10; b < y + 13; b++) if (floorAt(a, b) && tiles[at(a, b + 1)] === IDS.MUSH_GRASS && Math.random() < 0.45) put(a, b, IDS.GLOW_MUSHROOM);
        onFloor(x, y, IDS.GOLD_CHEST);
    }
    function crystalCave(x, y) {
        blob(x, y, 14, 8, (a, b) => hollow(a, b));
        for (let a = x - 16; a <= x + 16; a++) for (let b = y - 10; b <= y + 10; b++) if (inside(a, b) && tiles[at(a, b)] === IDS.AIR && (solid(a, b + 1) || solid(a, b - 1)) && Math.random() < 0.4) put(a, b, IDS.CAVE_CRYSTAL);
        onFloor(x, y, IDS.GOLD_CHEST);
    }
    function spiderNest(x, y) { blob(x, y, 15, 8, (a, b) => { hollow(a, b); if (inside(a, b) && tiles[at(a, b)] === IDS.AIR && Math.random() < 0.42) put(a, b, IDS.COBWEB); }); onFloor(x, y, IDS.LOOT_CHEST); onFloor(x + 6, y, IDS.LIFE_CRYSTAL); }
    function lake(x, y) { blob(x, y, 17, 7, (a, b) => { hollow(a, b); if (b > y + 1) put(a, b, IDS.WATER); }); blob(x, y + 3, 20, 7, (a, b) => { if (b > y + 1 && inside(a, b) && EMPTY(tiles[at(a, b)])) put(a, b, IDS.STONE); }); }
    function onFloor(x, y, id) { for (let r = 0; r < 14; r++) for (const a of [x - r, x + r]) for (let b = y - 8; b < y + 12; b++) if (floorAt(a, b)) { put(a, b, id); return true; } return false; }
    function pyramid(heights) {
        let best = -1; for (let t = 0; t < 600; t++) { const x = rnd(60, CHUNK_W * 0.73), h = heights[x]; if (!farFromSpawn(x, 60)) continue; let ok = 0; for (let k = -18; k <= 18; k++) if (tiles[at(x + k, heights[x + k])] === IDS.SAND) ok++; if (ok > 32) { best = x; break; } } if (best < 0) return false;
        const base = heights[best] + 14, H = 22; for (let r = 0; r < H; r++) for (let a = -r - 1; a <= r + 1; a++) { const X = best + a, Y = base - H + r; put(X, Y, IDS.SUNPLATE, IDS.BRICK_WALL); }
        for (let a = -5; a <= 5; a++) for (let b = 1; b <= 5; b++) put(best + a, base - b, IDS.AIR, IDS.BRICK_WALL); // 墓室
        const side = Math.random() < 0.5 ? 1 : -1; for (let k = 0; k < 26; k++) for (let b = 0; b < 3; b++) { const X = best + side * (5 + k * 0.62 | 0), Y = base - 2 - (k * 0.62 | 0) - b; if (Y > heights[best] - 9) put(X, Y, IDS.AIR); } // 斜坡入口
        put(best, base - 1, IDS.GOLD_CHEST); put(best - 3, base - 1, IDS.LIFE_CRYSTAL); put(best + 3, base - 1, IDS.POT); put(best, base - 5, IDS.LANTERN); return true;
    }
    const tryN = (want, fn) => { let n = 0; for (let t = 0; t < want * 40 && n < want; t++) if (fn()) n++; return n; };
    function buildUnderground(heights) {
        ground = heights; const spot = (a, b) => { const x = rnd(40, CHUNK_W - 40), y = rnd(Math.max(heights[x] + 18, a), b); return [x, y]; }, free = (x) => Math.abs(x - CHUNK_W * 0.15) > 8;
        const used = []; const apart = (x, y, d) => { if (used.some(u => Math.abs(u[0] - x) < d && Math.abs(u[1] - y) < d * 0.6)) return false; used.push([x, y]); return true; };
        const n = {};
        n.mush = tryN(6, () => { const p = spot(160, 225); return apart(p[0], p[1], 60) && (mushroomCave(p[0], p[1]), true); });
        n.crystal = tryN(6, () => { const p = spot(180, 228); return apart(p[0], p[1], 50) && (crystalCave(p[0], p[1]), true); });
        n.nest = tryN(6, () => { const p = spot(150, 225); return apart(p[0], p[1], 50) && (spiderNest(p[0], p[1]), true); });
        n.lake = tryN(6, () => { const p = spot(150, 215); return apart(p[0], p[1], 50) && (lake(p[0], p[1]), true); });
        n.shaft = tryN(8, () => { const p = spot(150, 225); return apart(p[0], p[1], 45) && shaft(p[0], p[1]); });
        n.cabin = tryN(28, () => { const p = spot(140, 228); return free(p[0]) && apart(p[0], p[1], 34) && cabin(p[0], p[1], p[1] > 195 ? 'deep' : biomeAt(p[0])); });
        n.hell = tryN(12, () => { const x = rnd(40, CHUNK_W - 60), y = rnd(HELL + 10, CHUNK_H - 12); return apart(x, y, 40) && cabin(x, y, 'hell'); });
        n.pyramid = pyramid(heights);
        n.chest = tryN(60, () => { const p = spot(130, 235); return floorAt(p[0], p[1]) && (put(p[0], p[1], p[1] > 200 && Math.random() < 0.3 ? IDS.GOLD_CHEST : IDS.LOOT_CHEST), true); });
        let life = 0; for (let t = 0; t < 60000 && life < 45; t++) { const p = spot(135, 236); if (floorAt(p[0], p[1])) { put(p[0], p[1], IDS.LIFE_CRYSTAL); life++; } } n.life = life; holdSand(heights);
        return n;
    }
    return { carveCaves, decorateSurface, buildUnderground, biomeAt, HELL };
})();
