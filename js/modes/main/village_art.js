// 冒險村莊美術：全部用程式畫，不用圖檔。一個美術像素＝畫面 2px，跟原本的樹和房子接近。
// 地面烤成一張 1920×1080 的透明圖，疊在原本的草地上。
(function () {
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s | 0, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    function noise(x, y, s) { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(X, Y, s) * (1 - u) + h2(X + 1, Y, s) * u) * (1 - v) + (h2(X, Y + 1, s) * (1 - u) + h2(X + 1, Y + 1, s) * u) * v; }
    const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

    // 小圖：畫完自動描深色外框
    function sprite(w, h, draw, line) {
        const c = cv(w, h), g = c.getContext('2d');
        const p = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
        const o = (cx, cy, rx, ry, col) => { g.fillStyle = col; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) g.fillRect(x, y, 1, 1); };
        draw(p, o, g);
        if (line !== false) {
            const d = g.getImageData(0, 0, w, h), a = d.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200, out = [];
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push(x, y);
            g.fillStyle = line || '#3a2a22'; for (let i = 0; i < out.length; i += 2) g.fillRect(out[i], out[i + 1], 1, 1);
        }
        return c;
    }
    const FL = ['#f27a9b', '#f6d35b', '#ffffff', '#b48be8', '#f39a4c'];
    const flower = (p, x, y, c) => { p(x, y + 2, 1, 4, '#3c8a34'); p(x - 2, y - 1, 5, 3, c); p(x - 1, y - 2, 3, 5, c); p(x, y, 1, 1, c === '#f6d35b' ? '#d9861d' : '#ffe98a'); };

    // 名字: [寬, 高, 畫法]
    const DEF = {
        lamp: [18, 46, (p) => { p(8, 14, 2, 28, '#4c5566'); p(7, 40, 4, 4, '#3b4353'); p(5, 43, 8, 2, '#3b4353'); p(5, 4, 8, 9, '#ffe9a0'); p(7, 5, 3, 7, '#fff7d6'); p(4, 2, 10, 2, '#4c5566'); p(7, 1, 4, 1, '#4c5566'); p(4, 13, 10, 1, '#4c5566'); }],
        bench: [38, 20, (p) => { for (let i = 0; i < 3; i++) { p(2, 2 + i * 3, 34, 2, i % 2 ? '#b27a45' : '#c48a52'); } p(1, 11, 36, 3, '#d39a5f'); p(1, 14, 36, 1, '#8c5c33'); p(4, 15, 3, 4, '#7a4f2c'); p(31, 15, 3, 4, '#7a4f2c'); }],
        sign: [26, 30, (p) => { p(12, 8, 3, 21, '#7a4f2c'); p(2, 3, 20, 7, '#c48a52'); p(22, 4, 2, 5, '#c48a52'); p(2, 9, 20, 1, '#8c5c33'); p(5, 5, 12, 1, '#6b4426'); p(5, 7, 9, 1, '#6b4426'); p(6, 13, 18, 6, '#b27a45'); p(4, 14, 2, 4, '#b27a45'); p(9, 15, 11, 1, '#6b4426'); }],
        signNew: [26, 30, (p) => { p(12, 8, 3, 21, '#8a5a33'); p(2, 3, 20, 7, '#efc07f'); p(22, 4, 2, 5, '#efc07f'); p(2, 3, 20, 1, '#ffe0ae'); p(5, 5, 12, 1, '#7a4a26'); p(5, 7, 9, 1, '#7a4a26'); p(6, 13, 18, 6, '#e2ab68'); p(4, 14, 2, 4, '#e2ab68'); p(9, 15, 11, 1, '#7a4a26'); p(19, 1, 1, 3, '#ffffff'); p(18, 2, 3, 1, '#ffffff'); }],
        board: [48, 42, (p) => { p(5, 8, 3, 33, '#7a4f2c'); p(40, 8, 3, 33, '#7a4f2c'); p(3, 8, 42, 22, '#a86f3d'); p(5, 10, 38, 18, '#c9925a'); p(1, 3, 46, 4, '#8f3f3a'); p(3, 1, 42, 2, '#b5534b'); p(8, 12, 9, 11, '#fff6dd'); p(10, 14, 5, 1, '#8a7a66'); p(10, 16, 5, 1, '#8a7a66'); p(20, 11, 10, 8, '#dff0ff'); p(22, 13, 6, 1, '#6b86a0'); p(33, 13, 8, 12, '#ffe0e6'); p(35, 15, 4, 1, '#a06b78'); p(35, 17, 4, 1, '#a06b78'); p(12, 11, 1, 1, '#d23b3b'); p(25, 10, 1, 1, '#3b6fd2'); p(37, 12, 1, 1, '#d23b3b'); }],
        fountain: [72, 58, (p, o) => { o(36, 42, 34, 14, '#9aa3b2'); o(36, 40, 34, 14, '#c9d0db'); o(36, 40, 29, 11, '#3f8fc9'); o(36, 41, 25, 8, '#5fb0e2'); p(32, 16, 8, 26, '#b3bbc8'); p(32, 16, 3, 26, '#d8dee7'); o(36, 17, 15, 5, '#9aa3b2'); o(36, 15, 15, 5, '#d8dee7'); o(36, 15, 11, 3, '#6fbdec'); p(34, 5, 4, 9, '#c9d0db'); p(35, 2, 2, 4, '#e8f6ff'); p(20, 40, 8, 1, '#a9dcf7'); p(42, 44, 10, 1, '#a9dcf7'); p(27, 46, 6, 1, '#a9dcf7'); }],
        stallA: [66, 60, (p) => { p(5, 14, 3, 42, '#7a4f2c'); p(58, 14, 3, 42, '#7a4f2c'); p(4, 36, 58, 20, '#a86f3d'); p(4, 36, 58, 3, '#d39a5f'); for (let i = 0; i < 6; i++) p(9 + i * 9, 40, 1, 16, '#8c5c33'); for (let i = 0; i < 8; i++) { p(1 + i * 8, 6, 8, 13, i % 2 ? '#fff3e2' : '#d9534f'); p(2 + i * 8, 19, 6, 2, i % 2 ? '#fff3e2' : '#d9534f'); } p(3, 3, 60, 3, '#b23f3c'); const F = ['#e8443a', '#f6a63b', '#8bc34a']; for (let k = 0; k < 3; k++) { p(8 + k * 17, 32, 14, 5, '#c48a52'); for (let i = 0; i < 4; i++) p(9 + k * 17 + i * 3, 30 + (i % 2), 3, 3, F[k]); } }],
        stallB: [66, 60, (p) => { p(5, 14, 3, 42, '#7a4f2c'); p(58, 14, 3, 42, '#7a4f2c'); p(4, 36, 58, 20, '#b27a45'); p(4, 36, 58, 3, '#e0ab70'); for (let i = 0; i < 6; i++) p(9 + i * 9, 40, 1, 16, '#8c5c33'); for (let i = 0; i < 8; i++) { p(1 + i * 8, 6, 8, 13, i % 2 ? '#f2fbff' : '#4b93c9'); p(2 + i * 8, 19, 6, 2, i % 2 ? '#f2fbff' : '#4b93c9'); } p(3, 3, 60, 3, '#356f9c'); p(9, 27, 7, 9, '#f2c14e'); p(10, 25, 5, 2, '#a86f3d'); p(20, 28, 8, 8, '#fff'); p(21, 30, 6, 1, '#4b93c9'); for (let i = 0; i < 3; i++) flower(p, 36 + i * 8, 29, FL[i]); p(33, 34, 22, 3, '#8c5c33'); }],
        fence: [32, 18, (p) => { p(0, 6, 32, 2, '#c9925a'); p(0, 11, 32, 2, '#b27a45'); for (const x of [3, 14, 25]) { p(x, 3, 4, 13, '#d9a669'); p(x + 1, 2, 2, 1, '#d9a669'); p(x + 3, 4, 1, 12, '#a86f3d'); } }],
        bed: [38, 20, (p) => { p(1, 11, 36, 8, '#a5633f'); p(1, 11, 36, 1, '#cf8a60'); for (let i = 0; i < 6; i++) p(6 + i * 6, 12, 1, 7, '#7e4527'); p(2, 8, 34, 4, '#4f9d3f'); for (let i = 0; i < 6; i++) flower(p, 5 + i * 6, 4 + (i % 2) * 2, FL[i % 5]); }],
        bush: [30, 24, (p, o) => { o(9, 15, 8, 7, '#2f7d33'); o(21, 15, 8, 7, '#2f7d33'); o(15, 11, 10, 9, '#3f9a3f'); o(13, 8, 6, 4, '#62bb55'); for (const [x, y] of [[8, 13], [20, 11], [15, 17], [24, 16], [12, 9]]) p(x, y, 2, 2, '#f7b5c9'); }],
        bell: [76, 84, (p, o) => { p(8, 74, 60, 8, '#9aa3b2'); p(8, 74, 60, 2, '#c9d0db'); p(4, 79, 68, 4, '#7f8898'); for (const x of [13, 58]) { p(x, 30, 5, 45, '#a24a3c'); p(x, 30, 2, 45, '#c8685a'); } p(13, 34, 50, 4, '#8c3a30'); for (let i = 0; i < 9; i++) p(33 - i * 4, 8 + i * 2, 10 + i * 8, 3, i % 2 ? '#3d4454' : '#4c5566'); p(0, 26, 76, 3, '#343a48'); p(35, 3, 6, 6, '#e6b84a'); p(37, 38, 2, 5, '#5c5140'); o(38, 50, 9, 9, '#c79a3a'); p(29, 50, 18, 10, '#c79a3a'); p(31, 45, 4, 14, '#efcf74'); p(27, 59, 22, 3, '#8f6a22'); p(36, 62, 4, 3, '#5c5140'); }],
        barrel: [18, 22, (p) => { p(2, 3, 14, 17, '#b27a45'); p(1, 7, 16, 9, '#b27a45'); p(4, 3, 3, 17, '#cf9a62'); p(1, 6, 16, 2, '#5b6474'); p(1, 15, 16, 2, '#5b6474'); p(3, 2, 12, 2, '#8c5c33'); }],
        crate: [20, 20, (p) => { p(1, 2, 18, 17, '#c48a52'); p(1, 2, 18, 2, '#e0ab70'); p(3, 6, 14, 1, '#8c5c33'); p(3, 11, 14, 1, '#8c5c33'); p(3, 16, 14, 1, '#8c5c33'); p(1, 2, 2, 17, '#a86f3d'); p(17, 2, 2, 17, '#a86f3d'); }],
        scope: [30, 40, (p) => { p(14, 20, 2, 10, '#5b6474'); for (let i = 0; i < 9; i++) { p(13 - i, 29 + i, 2, 1, '#8c5c33'); p(15 + i, 29 + i, 2, 1, '#8c5c33'); p(14, 29 + i, 2, 1, '#6b4426'); } for (let i = 0; i < 16; i++) p(5 + i, 22 - i, 6, 5, i > 12 ? '#e6b84a' : i > 3 ? '#4a5fa8' : '#e6b84a'); }],
        stand: [22, 34, (p) => { p(10, 14, 2, 17, '#5b6474'); p(5, 31, 12, 2, '#5b6474'); p(2, 3, 18, 12, '#6b4426'); p(4, 4, 7, 9, '#fffaf0'); p(12, 4, 7, 9, '#fffaf0'); for (let i = 0; i < 3; i++) { p(5, 6 + i * 2, 5, 1, '#9a8f80'); p(13, 6 + i * 2, 5, 1, '#9a8f80'); } p(6, 5, 1, 2, '#333'); p(15, 7, 1, 2, '#333'); }],
        pancake: [22, 18, (p, o) => { o(11, 13, 10, 4, '#e8eef4'); o(11, 11, 7, 3, '#c9863c'); o(11, 9, 7, 3, '#e6ad5c'); o(11, 7, 7, 3, '#c9863c'); o(11, 5, 7, 3, '#f0c078'); p(9, 3, 5, 3, '#fff3b0'); p(5, 6, 2, 5, '#b8651f'); p(15, 6, 2, 6, '#b8651f'); }],
        vase: [16, 24, (p, o) => { flower(p, 4, 4, FL[0]); flower(p, 8, 2, FL[1]); flower(p, 12, 4, FL[3]); p(4, 8, 9, 2, '#3c8a34'); o(8, 16, 5, 6, '#7fb4dc'); p(5, 10, 6, 2, '#a9d2ef'); p(5, 14, 2, 5, '#c5e4f8'); }],
        // 撿的東西
        sheet: [16, 16, (p) => { p(2, 1, 11, 14, '#fffaf0'); p(11, 1, 2, 2, '#d8cdb8'); for (let i = 0; i < 4; i++) p(4, 4 + i * 3, 7, 1, '#b3a894'); p(5, 3, 1, 3, '#333'); p(8, 6, 1, 3, '#333'); p(6, 9, 1, 3, '#333'); }],
        feather: [16, 16, (p) => { for (let i = 0; i < 11; i++) { p(2 + i, 12 - i, 3, 3, i > 7 ? '#8d97a8' : '#c3cbd8'); p(3 + i, 13 - i, 1, 1, '#ffffff'); } p(1, 14, 2, 1, '#8d97a8'); p(11, 2, 3, 2, '#d65a5a'); }],
        flowers: [16, 16, (p) => { flower(p, 4, 5, FL[0]); flower(p, 8, 3, FL[2]); flower(p, 12, 5, FL[3]); p(6, 9, 5, 2, '#3c8a34'); p(6, 11, 5, 2, '#f2e3b8'); p(7, 13, 3, 2, '#3c8a34'); }],
        flour: [16, 16, (p) => { p(3, 4, 10, 11, '#f3ead6'); p(4, 2, 8, 2, '#e0d2b2'); p(3, 4, 2, 11, '#fffaf0'); p(5, 8, 6, 4, '#d9a441'); p(7, 7, 2, 6, '#d9a441'); }],
        egg: [16, 16, (p, o) => { o(8, 12, 7, 3, '#b98a4e'); p(2, 11, 12, 1, '#8c5c33'); o(5.5, 8, 2.6, 3.6, '#fff3e2'); o(10.5, 8, 2.6, 3.6, '#f5dcc0'); }],
        honey: [16, 16, (p) => { p(3, 5, 10, 10, '#f0a72e'); p(4, 6, 2, 8, '#ffd879'); p(4, 2, 8, 3, '#a86f3d'); p(5, 9, 6, 3, '#fff3d0'); p(7, 10, 2, 1, '#d9861d'); }],
        pillow: [16, 16, (p) => { p(2, 4, 12, 8, '#cfe0ff'); p(1, 3, 2, 2, '#cfe0ff'); p(13, 3, 2, 2, '#cfe0ff'); p(1, 11, 2, 2, '#cfe0ff'); p(13, 11, 2, 2, '#cfe0ff'); p(3, 5, 9, 2, '#eef4ff'); p(7, 8, 2, 2, '#8fa9dd'); }],
        blanket: [16, 16, (p) => { p(2, 3, 12, 11, '#e58aa6'); p(2, 3, 12, 2, '#f9c3d1'); p(2, 7, 12, 1, '#fff0f4'); p(2, 11, 12, 1, '#fff0f4'); p(6, 3, 1, 11, '#d06d8b'); }],
        milk: [16, 16, (p) => { p(3, 5, 8, 10, '#6fa8dc'); p(4, 5, 6, 2, '#fffdf6'); p(11, 7, 3, 1, '#6fa8dc'); p(13, 7, 1, 5, '#6fa8dc'); p(11, 11, 3, 1, '#6fa8dc'); p(4, 8, 2, 6, '#a7cdf0'); p(5, 1, 1, 3, '#ffffff'); p(8, 2, 1, 2, '#ffffff'); }],
        leaves: [16, 16, (p, o) => { o(8, 11, 7, 4, '#b9692c'); const r = rng(7); for (let i = 0; i < 16; i++) p(2 + Math.floor(r() * 11), 7 + Math.floor(r() * 6), 2, 1, ['#e89a3c', '#d9682f', '#f2c14e', '#a3521f'][i % 4]); }],
        wild: [16, 16, (p) => { flower(p, 6, 5, FL[1]); flower(p, 10, 7, FL[4]); p(5, 10, 7, 2, '#3c8a34'); p(6, 12, 4, 2, '#3c8a34'); }],
        cone: [16, 16, (p, o) => { o(8, 9, 5, 6, '#8a5a33'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p(4 + j * 3 + (i % 2), 5 + i * 3, 2, 1, '#c48a52'); p(7, 2, 2, 2, '#4f7d33'); }],
        shroom: [16, 16, (p, o) => { p(6, 8, 4, 6, '#f6ead2'); o(8, 6, 6, 4, '#d9534f'); p(5, 4, 2, 2, '#fff'); p(10, 5, 2, 2, '#fff'); p(8, 7, 1, 1, '#fff'); }],
        pebble: [16, 16, (p, o) => { o(8, 10, 6, 4, '#7fb0b8'); o(7, 9, 4, 2, '#b8dde2'); p(5, 8, 2, 1, '#ffffff'); }],
        // 節日、聚會、釣魚
        xtree: [56, 80, (p) => { p(25, 66, 6, 12, '#7a4f2c'); for (let k = 0; k < 4; k++) for (let i = 0; i < 16; i++) { const w = 6 + i * 2 + k * 5; p(28 - w / 2, 8 + k * 14 + i, w, 1, i > 12 ? '#24693a' : (i + k) % 5 === 0 ? '#ffffff' : '#2f8a4a'); } const C = ['#ff5d5d', '#ffd84d', '#6fc3ff', '#ff9ad5']; for (let i = 0; i < 18; i++) p(28 + Math.round(Math.sin(i * 2.4) * (4 + i * .95)), 16 + i * 2.7 | 0, 3, 3, C[i % 4]); p(26, 2, 4, 8, '#ffe36b'); p(24, 4, 8, 3, '#ffe36b'); }],
        gifts: [40, 22, (p) => { p(2, 8, 14, 13, '#d9534f'); p(8, 8, 2, 13, '#ffe36b'); p(6, 5, 6, 3, '#ffe36b'); p(18, 11, 11, 10, '#4b93c9'); p(23, 11, 2, 10, '#fff'); p(30, 6, 9, 15, '#5fae5a'); p(34, 6, 2, 15, '#ffd0e0'); }],
        snowman: [28, 40, (p, o) => { o(14, 30, 11, 9, '#f4f9ff'); o(14, 16, 8, 8, '#ffffff'); p(7, 8, 14, 2, '#3b4353'); p(10, 2, 8, 6, '#3b4353'); p(10, 14, 2, 2, '#333'); p(16, 14, 2, 2, '#333'); p(14, 17, 5, 2, '#f39a4c'); p(6, 22, 16, 3, '#d9534f'); p(18, 25, 3, 7, '#d9534f'); }],
        redlan: [14, 26, (p, o) => { p(6, 0, 2, 4, '#7a4f2c'); p(4, 3, 6, 2, '#e6b84a'); o(7, 11, 6, 7, '#d8342f'); p(4, 5, 1, 12, '#ff7a5c'); p(4, 17, 6, 2, '#e6b84a'); p(6, 19, 2, 6, '#e6b84a'); }],
        paperlan: [14, 26, (p, o) => { p(6, 0, 2, 4, '#7a4f2c'); p(4, 3, 6, 2, '#8c5c33'); o(7, 11, 6, 7, '#ffcf6b'); p(4, 6, 2, 9, '#fff0b8'); p(4, 17, 6, 2, '#8c5c33'); p(6, 19, 2, 5, '#c8803a'); }],
        lanpole: [14, 26, (p) => { p(6, 4, 2, 21, '#8c5c33'); p(3, 4, 8, 2, '#8c5c33'); p(4, 23, 6, 2, '#6b4426'); }],
        couplet: [44, 38, (p) => { p(4, 8, 3, 29, '#7a4f2c'); p(37, 8, 3, 29, '#7a4f2c'); p(2, 2, 40, 8, '#c62f2b'); p(9, 12, 8, 23, '#d8342f'); p(27, 12, 8, 23, '#d8342f'); for (let i = 0; i < 4; i++) { p(11, 14 + i * 5, 4, 3, '#ffd84d'); p(29, 14 + i * 5, 4, 3, '#ffd84d'); p(9 + i * 7, 4, 4, 4, '#ffd84d'); } }],
        moontable: [40, 30, (p, o) => { p(3, 13, 34, 5, '#c48a52'); p(3, 18, 34, 2, '#8c5c33'); p(6, 20, 3, 9, '#7a4f2c'); p(31, 20, 3, 9, '#7a4f2c'); o(13, 11, 6, 3, '#e8eef4'); p(9, 7, 4, 3, '#c9863c'); p(14, 7, 4, 3, '#c9863c'); p(11, 4, 4, 3, '#d9a050'); o(28, 8, 5, 5, '#c5d95a'); p(27, 2, 2, 2, '#5c8a34'); }],
        pumpkin: [18, 18, (p, o) => { o(9, 11, 8, 6, '#ee8a2c'); p(5, 6, 1, 10, '#c96a18'); p(12, 6, 1, 10, '#c96a18'); p(8, 2, 2, 4, '#4f7d33'); p(5, 9, 2, 2, '#fff2a0'); p(11, 9, 2, 2, '#fff2a0'); p(5, 13, 8, 1, '#fff2a0'); p(7, 14, 2, 1, '#fff2a0'); }],
        feast: [60, 34, (p, o) => { p(2, 12, 56, 10, '#fff6e6'); p(2, 12, 56, 2, '#ffffff'); p(2, 20, 56, 2, '#e58a7a'); p(6, 22, 3, 11, '#7a4f2c'); p(51, 22, 3, 11, '#7a4f2c'); o(12, 11, 7, 3, '#dfe7ed'); p(8, 7, 8, 3, '#e08a4a'); o(30, 11, 7, 3, '#dfe7ed'); p(26, 4, 8, 2, '#f0c078'); p(26, 6, 8, 2, '#c9863c'); p(26, 8, 8, 2, '#f0c078'); o(48, 11, 6, 3, '#dfe7ed'); p(45, 7, 3, 3, '#e8443a'); p(48, 6, 3, 4, '#8bc34a'); p(19, 5, 3, 7, '#7fb4dc'); p(39, 5, 3, 7, '#7fb4dc'); }],
        garland: [120, 22, (p) => { for (let x = 0; x < 120; x++) p(x, 2 + Math.round(Math.sin(x / 120 * 3.14) * 9), 1, 1, '#8c5c33'); const C = ['#e58a7a', '#ffd84d', '#8bc34a', '#7fb4dc', '#d9a0e0']; for (let i = 0; i < 11; i++) { const x = 5 + i * 11, y = 3 + Math.round(Math.sin(x / 120 * 3.14) * 9); p(x - 3, y, 7, 2, C[i % 5]); p(x - 2, y + 2, 5, 2, C[i % 5]); p(x - 1, y + 4, 3, 2, C[i % 5]); } }],
        fish_crucian: [28, 16, (p, o) => { o(12, 8, 9, 5, '#9fb0b8'); o(12, 6, 8, 3, '#c5d2d8'); p(20, 5, 5, 7, '#7f929b'); p(6, 6, 2, 2, '#222'); }], fish_loach: [30, 12, (p, o) => { o(14, 6, 12, 3.4, '#8a6f45'); for (let i = 0; i < 6; i++) p(8 + i * 3, 4, 1, 2, '#5f4a2b'); p(25, 3, 4, 6, '#6f5836'); p(4, 5, 1, 1, '#222'); p(1, 7, 2, 1, '#5f4a2b'); }],
        fish_willow: [30, 12, (p, o) => { o(14, 6, 11, 3.5, '#a9c9b0'); p(5, 4, 18, 1, '#e6f3e6'); p(24, 3, 5, 7, '#7fa68a'); p(6, 5, 1, 1, '#222'); }], fish_koi: [32, 18, (p, o) => { o(14, 9, 11, 6, '#f6f1ea'); o(10, 7, 5, 3, '#e2512f'); o(18, 8, 4, 4, '#e2512f'); p(24, 5, 6, 9, '#f0b8a2'); p(6, 8, 2, 2, '#222'); }],
        fish_gold: [32, 18, (p, o) => { o(14, 9, 11, 6, '#f0b429'); o(13, 7, 9, 3, '#ffe38a'); p(24, 4, 6, 11, '#d98f1a'); p(6, 8, 2, 2, '#222'); p(12, 1, 6, 3, '#d98f1a'); }], fish_moonfish: [30, 22, (p, o) => { o(13, 11, 9, 8, '#7f8fe0'); o(12, 9, 7, 5, '#c3ccff'); p(21, 7, 6, 9, '#5a68b8'); p(6, 9, 2, 2, '#222'); p(14, 13, 2, 2, '#fff6b0'); p(17, 9, 1, 1, '#fff6b0'); }],
        fish_twig: [30, 14, (p) => { p(2, 7, 25, 3, '#8c5c33'); p(10, 3, 2, 5, '#8c5c33'); p(18, 9, 2, 4, '#8c5c33'); p(11, 2, 5, 2, '#5aa843'); p(2, 7, 25, 1, '#b27a45'); }],
        // 頭上的泡泡
        bubNew: [18, 20, (p, o) => { o(9, 8, 8, 7.5, '#fffdf4'); p(7, 14, 3, 3, '#fffdf4'); p(8, 4, 3, 6, '#f0a01e'); p(8, 11, 3, 2, '#f0a01e'); }],
        bubDone: [18, 20, (p, o) => { o(9, 8, 8, 7.5, '#fffdf4'); p(7, 14, 3, 3, '#fffdf4'); p(4, 8, 2, 2, '#3a9d4c'); p(6, 10, 2, 2, '#3a9d4c'); p(8, 8, 2, 2, '#3a9d4c'); p(10, 6, 2, 2, '#3a9d4c'); p(12, 4, 2, 2, '#3a9d4c'); }],
        bubDots: [18, 20, (p, o) => { o(9, 8, 8, 7.5, '#fffdf4'); p(7, 14, 3, 3, '#fffdf4'); p(4, 8, 2, 2, '#8a8f9c'); p(8, 8, 2, 2, '#8a8f9c'); p(12, 8, 2, 2, '#8a8f9c'); }],
        spark: [12, 12, (p) => { p(5, 0, 2, 12, '#fff6b0'); p(0, 5, 12, 2, '#fff6b0'); p(4, 4, 4, 4, '#ffffff'); }, false]
    };
    const cache = {};
    function img(name) {
        if (cache[name]) return cache[name];
        const d = DEF[name]; if (!d) return null;
        const c = sprite(d[0], d[1], d[2], d[3]), i = new Image(); i.src = c.toDataURL(); i.artW = d[0] * 2; i.artH = d[1] * 2; i.canvas = c; return cache[name] = i;
    }

    // ===== 地面 =====
    // 一張地圖的地面由 spec 決定（village_maps.js）：
    //   key, w, h：代號和世界大小　base：底 grass / forest / sand / snow　pave：路面 cobble / dirt / snow
    //   roads：[x1,y1,x2,y2,半寬]　plaza：{x,y,rx,ry}　water(x,y)：<1 是水　wpal：水的顏色　paint(p,flower,rnd,FL)：手畫的細節（美術像素）
    // 石板的線刻意畫得淡、塊刻意畫得大：細又深的線整片移動時會讓人暈（CHG-0378）
    const PAVE = {
        cobble: { set: ['#d2bf9d', '#cbb794', '#d8c6a6', '#c6b18d', '#cfbb99'], line: '#b9a27d', edge: '#a98a5a', cell: 16, tuft: '#4f8f2f' },
        plaza: { set: ['#c6c1ba', '#bfbab3', '#ccc8c1', '#b9b4ad', '#c4beb4'], line: '#aaa49b', cell: 16 },
        dirt: { set: ['#a98459', '#a27d53', '#b08b60'], line: null, edge: '#8a6841', cell: 30, tuft: '#3f7a35' },
        sandpath: { set: ['#d9bf8a', '#d2b780', '#dfc692'], line: '#c4a870', edge: '#cdb27a', cell: 22, tuft: '#d8bd84' },
        snow: { set: ['#c9d3df', '#c1ccd9', '#d1dae5'], line: '#b4c0cf', edge: '#d6e0ea', cell: 20, tuft: '#e6eef6' }
    };
    const WATER = { lake: ['#3b86c4', '#4b9bd6', '#6cb6e6', '#3f7f9c', '#dcc48f'], sea: ['#2f7fc0', '#3f97d2', '#6cc3e2', '#e9f6fa', '#e2cd98'], spring: ['#5fb9c4', '#7cccd2', '#a4e2e2', '#8b919e', '#a9b0bd'], ice: ['#9ccbe6', '#b4daf0', '#cfeaf8', '#8fb6cf', '#dfe9f2'] };
    const POND = { x: 620, y: 1500, rx: 270, ry: 150 };
    function roadDist(sp, x, y) {
        let d = 1e9; for (const r of sp.roads || []) { const dx = r[2] - r[0], dy = r[3] - r[1], t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (y - r[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - r[0] - dx * t, y - r[1] - dy * t) - r[4]); }
        const P = sp.plaza; return P ? Math.min(d, (Math.hypot((x - P.x) / P.rx, (y - P.y) / P.ry) - 1) * (P.rx + P.ry) / 2) : d;
    }
    const grounds = new Map();
    function bakeGround(sp, shadows) {
        if (grounds.has(sp.key)) return grounds.get(sp.key);
        const W = sp.w / 2, H = sp.h / 2, c = cv(W, H), g = c.getContext('2d'), d = g.createImageData(W, H), a = d.data;
        const A = PAVE[sp.pave || 'cobble'], B = PAVE.plaza, sa = A.set.map(hex), sb = B.set.map(hex), la = A.line && hex(A.line), lb = hex(B.line), dirt = hex(A.edge), dk = hex(A.tuft), wp = WATER[sp.wpal || 'lake'].map(hex);
        const put = (i, c, m) => { a[i] = c[0] * m; a[i + 1] = c[1] * m; a[i + 2] = c[2] * m; a[i + 3] = 255; };
        const NW = Math.ceil(W / 20), near = new Uint8Array(NW * Math.ceil(H / 20)); for (let j = 0; j * 20 < H; j++) for (let i = 0; i < NW; i++) near[j * NW + i] = roadDist(sp, i * 40 + 20, j * 40 + 20) < 60 ? 1 : 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const wx = x * 2, wy = y * 2, i = (y * W + x) * 4;
            if (near[Math.floor(y / 20) * NW + Math.floor(x / 20)]) {
                const sd = roadDist(sp, wx, wy) + (noise(x / 9, y / 9, 3) - .5) * 26 + (noise(x / 3, y / 3, 4) - .5) * 8;
                if (sd < 0) {
                    const pl = sp.plaza && Math.hypot((wx - sp.plaza.x) / sp.plaza.rx, (wy - sp.plaza.y) / sp.plaza.ry) < .86, CELL = pl ? B.cell : A.cell, X = Math.floor(x / CELL), Y = Math.floor(y / CELL); let b1 = 99, b2 = 99, id = 0;
                    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const ax = (X + p + .2 + .6 * h2(X + p, Y + q, 1)) * CELL, ay = (Y + q + .2 + .6 * h2(X + p, Y + q, 2)) * CELL, t = Math.hypot((x - ax) * .9, (y - ay) * 1.1); if (t < b1) { b2 = b1; b1 = t; id = h2(X + p, Y + q, 5); } else if (t < b2) b2 = t; }
                    const set = pl ? sb : sa, ln = pl ? lb : la; if (ln && b2 - b1 < 1.4) put(i, ln, 1); else put(i, set[Math.floor(id * set.length)], sd > -7 ? .95 : 1);
                } else if (sd < 6) put(i, dirt, .95 + h2(x, y, 6) * .07); else if (sd < 9 && h2(x >> 1, y >> 1, 9) > .45) put(i, dk, 1);
            }
            if (sp.water) {
                const e = sp.water(wx, wy);
                if (e < 1.25) { const s = e + (noise(x / 14, y / 14, 21) - .5) * .16; if (s < .97) { put(i, wp[s < .55 ? 0 : s < .8 ? 1 : 2], noise(x / 13, y / 4, 22) > .74 ? 1.05 : 1); for (let q = 0; q < 3; q++) a[i + q] = Math.min(255, a[i + q]); } else if (s < 1.0) put(i, wp[3], 1); else if (s < 1.08) put(i, wp[4], .96 + h2(x, y, 23) * .06); }
            }
        }
        g.putImageData(d, 0, 0);
        const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; if (sp.paint) sp.paint(p, flower, rng(99), FL);
        for (const s of shadows || []) { g.fillStyle = sp.base === 'snow' ? 'rgba(60,80,120,.2)' : 'rgba(20,45,20,.26)'; for (let y = -s[3]; y <= s[3]; y++) { const w = Math.floor(s[2] * Math.sqrt(Math.max(0, 1 - (y / s[3]) ** 2))); g.fillRect(Math.round(s[0] - w), Math.round(s[1] + y), w * 2, 1); } }
        if (grounds.size >= 2) grounds.delete(grounds.keys().next().value); grounds.set(sp.key, c); return c;
    }
    // 底圖一律 1280×720，左右上下接得起來
    const bases = {};
    function base(kind, grass) {
        if (kind === 'grass' || !kind) return grass; if (bases[kind]) return bases[kind];
        const c = cv(1280, 720), g = c.getContext('2d');
        if (kind === 'forest') { if (!grass || !grass.complete || !grass.naturalWidth) return null; g.drawImage(grass, 0, 0, 1280, 720); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8fb39a'; g.fillRect(0, 0, 1280, 720); g.globalCompositeOperation = 'source-over'; return bases[kind] = c; }
        const s = cv(640, 360), q = s.getContext('2d'), d = q.createImageData(640, 360), a = d.data, C = { sand: ['#ead6a4', '#e5cf9b', '#efdcae'], snow: ['#eaf1f8', '#e2ebf4', '#f2f7fc'] }[kind].map(hex);
        const wrap = (x, y, k, sd) => { const nx = 640 / k, ny = 360 / k, X = Math.floor(x / k), Y = Math.floor(y / k), f = x / k - X, e = y / k - Y, u = f * f * (3 - 2 * f), v = e * e * (3 - 2 * e), H = (i, j) => h2(i % nx, j % ny, sd); return (H(X, Y) * (1 - u) + H(X + 1, Y) * u) * (1 - v) + (H(X, Y + 1) * (1 - u) + H(X + 1, Y + 1) * u) * v; };
        for (let y = 0; y < 360; y++) for (let x = 0; x < 640; x++) { const n = wrap(x, y, 40, 5) * .7 + wrap(x, y, 8, 6) * .3, k = n < .42 ? 1 : n > .6 ? 2 : 0, i = (y * 640 + x) * 4; a[i] = C[k][0]; a[i + 1] = C[k][1]; a[i + 2] = C[k][2]; a[i + 3] = 255; }
        q.putImageData(d, 0, 0); const r = rng(kind === 'sand' ? 5 : 9);
        for (let i = 0; i < 70; i++) { const x = Math.floor(r() * 630), y = Math.floor(r() * 350); q.fillStyle = kind === 'sand' ? ['#d6bd84', '#f7ecca', '#cfae78'][i % 3] : ['#d3dfeb', '#ffffff', '#c9d7e6'][i % 3]; q.fillRect(x, y, 2 + (i % 3), 1); if (i % 7 === 0) q.fillRect(x + 1, y - 1, 2, 1); }
        g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 1280, 720); return bases[kind] = c;
    }

    // ===== 室內 =====
    const tileCache = {};
    function tile(kind) {
        if (tileCache[kind]) return tileCache[kind];
        const c = cv(48, 48), g = c.getContext('2d'), p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * 2, y * 2, w * 2, h * 2); }, [k, v] = kind.split(':'), r = rng(+v * 77 + 5);
        if (k === 'floor') { const C = ['#c79a68', '#c29463', '#cba06f', '#bf905f']; for (let i = 0; i < 3; i++) { p(0, i * 8, 24, 8, C[(i * 2 + (+v >> 1)) % 4]); p(0, i * 8 + 7, 24, 1, '#b88b5b'); if ((+v + i * 3) % 8 === 0) p(11, i * 8, 1, 7, '#b88b5b'); if (r() < .6) p(Math.floor(r() * 14), i * 8 + 3, 8, 1, '#b88a59'); } }
        else if (k === 'tile') { p(0, 0, 24, 24, '#e9eef2'); for (let i = 0; i < 4; i++) { const x = (i % 2) * 12, y = (i >> 1) * 12; p(x, y, 11, 11, (i + (i >> 1)) % 2 ? '#dfe7ed' : '#f7fafc'); p(x, y, 11, 1, '#ffffff'); p(x + 11, y, 1, 12, '#b9c4cd'); p(x, y + 11, 12, 1, '#b9c4cd'); } }
        else if (k === 'cap') { p(0, 0, 24, 24, '#5b4636'); p(0, 0, 24, 2, '#7a604b'); p(0, 22, 24, 2, '#463427'); }
        else if (k === 'face') { const F = { cream: ['#f1e2c4', '#e6d3ae', '#a8754a'], blue: ['#39446e', '#323c62', '#6b5a86'], green: ['#d3e2c1', '#c5d7b0', '#94714a'], pink: ['#f4d8cd', '#ebc8ba', '#a8644a'], wood: ['#d9b98c', '#cfae80', '#94683e'] }[v] || ['#f1e2c4', '#e6d3ae', '#a8754a']; p(0, 0, 24, 16, F[0]); for (let i = 0; i < 4; i++) p(i * 6 + 2, 2, 2, 14, F[1]); p(0, 0, 24, 2, '#5b4636'); p(0, 15, 24, 9, F[2]); p(0, 15, 24, 1, '#ffffff55'); for (let i = 0; i < 3; i++) p(i * 8 + 1, 17, 6, 5, '#00000018'); p(0, 23, 24, 1, '#3e2c1f'); }
        else if (k === 'exit') { p(0, 0, 24, 24, '#8c5c33'); p(0, 2, 24, 20, '#b5534b'); p(0, 4, 24, 1, '#f1c9a0'); p(0, 19, 24, 1, '#f1c9a0'); p(8, 11, 8, 2, '#f1c9a0'); }
        return tileCache[kind] = c;
    }
    function rug(g, x, y, w, h, a, b) { g.fillStyle = b; g.fillRect(x, y, w, h); g.fillStyle = a; g.fillRect(x + 6, y + 6, w - 12, h - 12); g.fillStyle = b; g.fillRect(x + 14, y + 14, w - 28, 2); g.fillRect(x + 14, y + h - 16, w - 28, 2); g.fillRect(x + 14, y + 14, 2, h - 28); g.fillRect(x + w - 16, y + 14, 2, h - 28); for (let i = 4; i < w - 4; i += 8) { g.fillRect(x + i, y - 4, 4, 4); g.fillRect(x + i, y + h, 4, 4); } }
    function win(g, x, y, night) { g.fillStyle = '#6b4426'; g.fillRect(x, y, 56, 30); g.fillStyle = night ? '#1d2a55' : '#a7dcf5'; g.fillRect(x + 4, y + 4, 22, 22); g.fillRect(x + 30, y + 4, 22, 22); g.fillStyle = night ? '#ffe9a0' : '#ffffff'; if (night) [[8, 8], [18, 16], [36, 10], [46, 18], [42, 8]].forEach(q => g.fillRect(x + q[0], y + q[1], 2, 2)); else { g.fillRect(x + 8, y + 8, 8, 2); g.fillRect(x + 34, y + 12, 12, 2); } }

    window.VillageArt = { img, bakeGround, base, tile, rug, win, POND, DEF, FL, sprite };
})();
