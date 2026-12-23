// ==========================================
// 4. 美術生成
// ==========================================
function createTexture(id, colorHex) {
    const cvs = document.createElement('canvas'); cvs.width = TILE_SIZE; cvs.height = TILE_SIZE;
    const c = cvs.getContext('2d');

// 箱子與寶箱
    if (id === IDS.CHEST || id === IDS.LOOT_CHEST) { 
        c.clearRect(0,0,32,32); 
        c.fillStyle = (id === IDS.LOOT_CHEST) ? '#ff6f00' : '#ffb300'; // 野生深橘色，玩家黃色
        c.fillRect(2,12,28,20); 
        c.fillStyle = '#3e2723'; 
        c.fillRect(2,12,28,4); // 蓋子陰影
        c.fillRect(14,18,4,6); // 鎖頭
        c.strokeStyle = '#3e2723'; c.lineWidth=2; c.strokeRect(2,12,28,20);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs; 
        return ctx.createPattern(cvs, 'repeat'); 
    }
    // 門 (關) - 繪製成兩格高（64像素）
    if (id === IDS.DOOR_CLOSED) { 
        c.clearRect(0,0,32,64); // 清除兩格高的區域
        c.fillStyle = '#5d4037'; c.fillRect(6,0,20,64); // 兩格高的門板
        c.strokeStyle = '#3e2723'; c.lineWidth=2; c.strokeRect(6,0,20,64); 
        // 門把手（在中間位置）
        c.fillStyle = '#ffca28'; c.beginPath(); c.arc(22,32,2,0,Math.PI*2); c.fill(); 
        // 門的橫向分隔線（視覺效果）
        c.strokeStyle = '#3e2723'; c.lineWidth=1;
        c.beginPath(); c.moveTo(6,32); c.lineTo(26,32); c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs; 
        return ctx.createPattern(cvs, 'repeat'); 
    }
    // 門 (開) - 繪製成兩格高（64像素）
    if (id === IDS.DOOR_OPEN) { 
        c.clearRect(0,0,32,64); // 清除兩格高的區域
        c.fillStyle = 'rgba(93, 64, 55, 0.5)'; c.fillRect(2,0,10,64); // 兩格高的半透明門板
        c.strokeStyle = '#3e2723'; c.strokeRect(2,0,10,64); 
        // 門的橫向分隔線（視覺效果）
        c.strokeStyle = '#3e2723'; c.lineWidth=1;
        c.beginPath(); c.moveTo(2,32); c.lineTo(12,32); c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs; 
        return ctx.createPattern(cvs, 'repeat'); 
    }
    // BOSS 召喚物 (怪異眼球)
    if (id === IDS.EYE_SUMMON) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(16, 16, 14, 0, Math.PI*2);
        c.fill();
        c.fillStyle = '#2196f3';
        c.beginPath();
        c.arc(20, 16, 8, 0, Math.PI*2);
        c.fill();
        c.fillStyle = '#000';
        c.beginPath();
        c.arc(22, 16, 4, 0, Math.PI*2);
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 腐化與新道具 ---
    if (id === IDS.EBONSTONE) {
        c.fillStyle = '#6a1b9a'; 
        c.fillRect(0,0,32,32); // 深紫
        c.fillStyle = '#4a148c'; 
        for(let i=0; i<5; i++) c.fillRect(Math.random()*28, Math.random()*28, 4, 10); // 垂直紋理
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.MANA_CRYSTAL) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#2979ff'; 
        c.beginPath(); // 畫五角星
        for(let k=0; k<5; k++) {
             c.lineTo(16 + Math.cos((18+k*72)/180*Math.PI)*12, 16 + Math.sin((18+k*72)/180*Math.PI)*12);
             c.lineTo(16 + Math.cos((54+k*72)/180*Math.PI)*5, 16 + Math.sin((54+k*72)/180*Math.PI)*5);
        }
        c.closePath();
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.CLOUD_IN_BOTTLE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = 'rgba(255,255,255,0.5)'; 
        c.fillRect(10,8,12,16); // 瓶子
        c.strokeStyle = '#fff'; 
        c.strokeRect(10,8,12,16);
        c.fillStyle = '#e0f7fa'; 
        c.beginPath(); 
        c.arc(16,16,4,0,Math.PI*2); 
        c.fill(); // 雲
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 農耕與生活 ---
    if (id === IDS.HOE) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.fillStyle = '#8d6e63'; 
        c.fillRect(14,2,4,22); // 把手
        c.fillStyle = '#b0bec5'; 
        c.fillRect(12,2,10,4); // 鋤頭頭部
        c.setTransform(1,0,0,1,0,0); // 重置变换
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.TILLED_DIRT) {
        c.fillStyle = '#4e342e'; 
        c.fillRect(0,0,32,32);
        c.fillStyle = '#3e2723'; // 畫出耕地的溝槽
        c.fillRect(0,4,32,2); 
        c.fillRect(0,12,32,2); 
        c.fillRect(0,20,32,2); 
        c.fillRect(0,28,32,2);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.WHEAT_CROP) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#8bc34a'; // 綠色幼苗
        c.fillRect(8, 20, 2, 12); 
        c.fillRect(16, 16, 2, 16); 
        c.fillRect(24, 22, 2, 10);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.WHEAT_RIPE) {
        c.clearRect(0,0,32,32); 
        c.fillStyle = '#fdd835'; 
        c.fillRect(8, 10, 4, 22); 
        c.fillRect(16, 6, 4, 26); 
        c.fillRect(24, 12, 4, 20); // 長得比較高且金黃
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.ACORN) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#5d4037'; 
        c.beginPath(); 
        c.arc(16,20,6,0,Math.PI*2); 
        c.fill(); // 果實
        c.fillStyle = '#8d6e63'; 
        c.fillRect(14,12,4,4); // 梗
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.BREAD) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#d7ccc8'; 
        c.beginPath(); 
        c.ellipse(16, 16, 10, 6, 0, 0, Math.PI*2); 
        c.fill();
        c.strokeStyle = '#8d6e63'; 
        c.lineWidth=2; 
        c.beginPath(); 
        c.moveTo(10,14); 
        c.lineTo(14,18); 
        c.moveTo(16,14); 
        c.lineTo(20,18); 
        c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 建築裝飾 ---
    else if (id === IDS.FENCE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#795548'; // 垂直木條
        c.fillRect(4,0,6,32); 
        c.fillRect(22,0,6,32);
        c.fillStyle = '#5d4037'; // 橫向木條
        c.fillRect(0,6,32,4); 
        c.fillRect(0,22,32,4);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.LANTERN) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#37474f'; 
        c.fillRect(14,0,4,4); // 掛鉤
        c.fillStyle = '#ff9800'; 
        c.fillRect(10,4,12,14); // 燈罩
        c.fillStyle = 'rgba(255, 235, 59, 0.8)'; 
        c.fillRect(12,6,8,10); // 亮光
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.CAMPFIRE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#5d4037'; // 木柴
        c.save(); 
        c.translate(16,28); 
        c.rotate(0.2); 
        c.fillRect(-10,-2,20,4); 
        c.rotate(-0.4); 
        c.fillRect(-10,-2,20,4); 
        c.restore();
        c.fillStyle = '#ff5722'; // 火焰
        c.beginPath(); 
        c.moveTo(10,24); 
        c.lineTo(16,10); 
        c.lineTo(22,24); 
        c.fill();
        c.fillStyle = 'rgba(255, 152, 0, 0.5)'; 
        c.beginPath(); 
        c.arc(16,18,8,0,Math.PI*2); 
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 經濟與裝備 ---
    if (id === IDS.COIN) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ff9800'; 
        c.beginPath(); 
        c.arc(16,16,8,0,Math.PI*2); 
        c.fill(); // 金屬圓
        c.fillStyle = '#ffe0b2'; 
        c.beginPath(); 
        c.arc(16,16,6,0,Math.PI*2); 
        c.fill(); // 反光
        c.fillStyle = '#e65100'; 
        c.font = "bold 10px sans-serif"; 
        c.fillText("$", 13, 19);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.HELMET_WOOD) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#8d6e63'; 
        c.fillRect(8,8,16,16); // 頭盔主體
        c.fillStyle = '#5d4037'; 
        c.fillRect(10,12,12,4); // 護目處
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.HELMET_IRON) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#b0bec5'; 
        c.beginPath(); 
        c.arc(16,16,10,Math.PI,0); 
        c.fill(); 
        c.fillRect(6,16,20,8);
        c.fillStyle = '#78909c'; 
        c.fillRect(14,10,4,14); // 鼻樑防護
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.HELMET_MINER) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffca28'; 
        c.beginPath(); 
        c.arc(16,16,10,Math.PI,0); 
        c.fill(); 
        c.fillRect(6,16,20,6);
        c.fillStyle = '#fff'; 
        c.beginPath(); 
        c.arc(16,10,4,0,Math.PI*2); 
        c.fill(); // 頭燈
        c.fillStyle = 'rgba(255,255,255,0.5)'; 
        c.beginPath(); 
        c.arc(16,10,6,0,Math.PI*2); 
        c.fill(); // 光暈
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 天空生態與寶箱 ---
    if (id === IDS.CLOUD) {
        c.fillStyle = '#f5f5f5'; 
        c.fillRect(0,0,32,32);
        c.fillStyle = '#e0e0e0'; 
        c.beginPath(); 
        c.arc(10,10,6,0,Math.PI*2); 
        c.fill(); 
        c.beginPath(); 
        c.arc(22,20,8,0,Math.PI*2); 
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.SUNPLATE) {
        c.fillStyle = '#ffd54f'; 
        c.fillRect(0,0,32,32);
        c.strokeStyle = '#fff9c4'; 
        c.lineWidth=2; 
        c.strokeRect(2,2,28,28); 
        c.fillStyle = '#ffca28'; 
        c.fillRect(6,6,20,20);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.SKYWARE_CHEST) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#0288d1'; 
        c.fillRect(2,12,28,20); // 藍身
        c.fillStyle = '#ffeb3b'; 
        c.fillRect(2,12,28,4);  // 金邊
        c.fillStyle = '#fff'; 
        c.fillRect(14,18,4,6);      // 鎖
        c.strokeStyle = '#01579b'; 
        c.lineWidth=2; 
        c.strokeRect(2,12,28,20);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs; 
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 新物品 ---
    else if (id === IDS.HEALTH_POTION) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#f44336'; 
        c.beginPath(); 
        c.arc(16,20,10,0,Math.PI*2); 
        c.fill(); // 瓶身
        c.fillStyle = '#fff'; 
        c.fillRect(14,6,4,6); // 瓶頸
        c.fillStyle = 'rgba(255,255,255,0.4)'; 
        c.beginPath(); 
        c.arc(14,18,3,0,Math.PI*2); 
        c.fill(); // 反光
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.MAGIC_STAFF) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.fillStyle = '#8d6e63'; 
        c.fillRect(14,10,4,20); // 杖身
        c.fillStyle = '#e040fb'; 
        c.beginPath(); 
        c.arc(16,8,6,0,Math.PI*2); 
        c.fill(); // 寶石
        c.setTransform(1,0,0,1,0,0); // 重置变换
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.STARFURY) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.fillStyle = '#ff4081'; 
        c.fillRect(14,2,4,22); // 粉紅劍身
        c.fillStyle = '#ffd54f'; 
        c.fillRect(10,24,12,4); // 護手
        c.fillStyle = '#ffff00'; 
        c.beginPath(); 
        c.arc(16,24,3,0,Math.PI*2); 
        c.fill(); // 星星裝飾
        c.setTransform(1,0,0,1,0,0); // 重置变换
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs; 
        return ctx.createPattern(cvs, 'repeat'); 
    }
    
    if (id === IDS.TORCH) { c.clearRect(0,0,32,32); c.fillStyle = '#5d4037'; c.fillRect(14, 12, 4, 14); c.fillStyle = '#ffeb3b'; c.fillRect(12, 6, 8, 8); c.fillStyle = 'rgba(255, 152, 0, 0.6)'; c.fillRect(10, 4, 12, 12); } 
    else if (id === IDS.SAND) { c.fillStyle = colorHex; c.fillRect(0,0,32,32); for(let i=0;i<50;i++){ c.fillStyle='rgba(0,0,0,0.1)'; c.fillRect(Math.random()*32, Math.random()*32, 2, 2); } }
    else if (id === IDS.SNOW) { c.fillStyle = '#fff'; c.fillRect(0,0,32,32); for(let i=0;i<20;i++){ c.fillStyle='rgba(200,200,255,0.3)'; c.fillRect(Math.random()*32, Math.random()*32, 2, 2); } }
    else if (id === IDS.ICE) { c.fillStyle = '#b3e5fc'; c.fillRect(0,0,32,32); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(0,32); c.lineTo(32,0); c.stroke(); }
    else if (id === IDS.TNT) { c.fillStyle = '#d32f2f'; c.fillRect(0,0,32,32); c.fillStyle = '#fff'; c.fillRect(0,10,32,12); c.fillStyle = '#000'; c.font='bold 10px sans-serif'; c.fillText("TNT", 6, 20); c.fillStyle = '#555'; c.fillRect(14, 0, 4, 4); }
    else if (id === IDS.GLASS) { c.fillStyle = 'rgba(129, 212, 250, 0.3)'; c.fillRect(0,0,32,32); c.fillStyle = 'rgba(255, 255, 255, 0.6)'; c.fillRect(4,4,8,4); c.fillRect(6,8,4,4); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth=2; c.strokeRect(0,0,32,32); }
    else if (id === IDS.WOOD_WALL) { c.fillStyle = '#3e2723'; c.fillRect(0,0,32,32); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(0,0,32,2); c.fillRect(0,30,32,2); }
    else if (id === IDS.STONE_WALL) { c.fillStyle = '#424242'; c.fillRect(0,0,32,32); c.fillStyle = 'rgba(0,0,0,0.2)'; for(let i=0;i<5;i++) c.fillRect(Math.random()*28, Math.random()*28, 4, 4); }
    else if (id === IDS.STONE) { c.fillStyle = colorHex; c.fillRect(0,0,32,32); for(let i=0; i<10; i++) { c.fillStyle = Math.random()>0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.2)'; c.fillRect(Math.random()*28, Math.random()*28, 4, 4); } c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 2; c.strokeRect(0,0,32,32); }
    else if (id === IDS.SAPLING) { c.clearRect(0,0,32,32); c.fillStyle = '#4caf50'; c.fillRect(14, 10, 4, 10); c.beginPath(); c.arc(12, 10, 4, 0, Math.PI*2); c.fill(); c.beginPath(); c.arc(20, 14, 3, 0, Math.PI*2); c.fill(); }
    else if (id === IDS.TABLE) { c.clearRect(0,0,32,32); c.fillStyle = '#8d6e63'; c.fillRect(2, 8, 28, 6); c.fillRect(6, 14, 4, 18); c.fillRect(22, 14, 4, 18); }
    else if (id === IDS.CHAIR) { c.clearRect(0,0,32,32); c.fillStyle = '#8d6e63'; c.fillRect(10, 16, 12, 4); c.fillRect(10, 20, 4, 12); c.fillRect(18, 20, 4, 12); c.fillRect(10, 4, 4, 12); }
    else if (id === IDS.FURNACE) { c.fillStyle = '#424242'; c.fillRect(0,0,32,32); c.fillStyle = '#212121'; c.fillRect(4,4,24,10); c.fillStyle = '#ff5722'; c.fillRect(8,20,16,8); c.strokeStyle = '#000'; c.lineWidth = 2; c.strokeRect(0,0,32,32); }
    else if (id === IDS.IRON_BAR || id === IDS.GOLD_BAR) { c.clearRect(0,0,32,32); c.fillStyle = colorHex; c.fillRect(6, 12, 20, 10); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.strokeRect(6,12,20,10); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(6,12,20,2); }
    else if (id === IDS.BED) { c.clearRect(0,0,32,32); c.fillStyle = '#8d6e63'; c.fillRect(2,16,28,8); c.fillRect(2,24,4,4); c.fillRect(26,24,4,4); c.fillStyle = '#ef5350'; c.fillRect(2,14,28,4); c.fillStyle = '#fff'; c.fillRect(4,12,8,4); }
    else if (id === IDS.CHEST) { c.clearRect(0,0,32,32); c.fillStyle = '#ffb300'; c.fillRect(2,12,28,20); c.fillStyle = '#ff6f00'; c.fillRect(2,12,28,4); c.fillRect(14,18,4,6); c.strokeStyle = '#3e2723'; c.lineWidth=2; c.strokeRect(2,12,28,20); }
    else if (id === IDS.WOOD_PLATFORM) { c.clearRect(0,0,32,32); c.fillStyle = '#8d6e63'; c.fillRect(0,0,32,8); c.fillStyle = '#5d4037'; c.fillRect(0,8,32,2); }
    else if (id === IDS.GLASS_WALL) { c.fillStyle = 'rgba(129, 212, 250, 0.2)'; c.fillRect(0,0,32,32); c.strokeStyle = 'rgba(255,255,255,0.1)'; c.strokeRect(0,0,32,32); }
    else if (id === IDS.BRICK_WALL) { c.fillStyle = '#424242'; c.fillRect(0,0,32,32); c.fillStyle = '#757575'; c.fillRect(0,0,30,14); c.fillRect(2,16,30,14); }
    else if (id === IDS.BOOKSHELF) { c.clearRect(0,0,32,32); c.fillStyle = '#5d4037'; c.fillRect(4,0,24,32); c.fillStyle = '#f44336'; c.fillRect(6,4,4,8); c.fillStyle = '#2196f3'; c.fillRect(12,4,4,8); c.fillStyle = '#4caf50'; c.fillRect(18,20,4,8); c.fillStyle = '#ffeb3b'; c.fillRect(6,20,4,8); }
    else if (id === IDS.WOOD_BOW) { c.clearRect(0,0,32,32); c.strokeStyle = '#8d6e63'; c.lineWidth = 3; c.beginPath(); c.arc(10, 16, 14, -Math.PI/2, Math.PI/2); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(10, 2); c.lineTo(10, 30); c.stroke(); }
    else if (id === IDS.ARROW) { c.clearRect(0,0,32,32); c.strokeStyle = '#8d6e63'; c.lineWidth = 2; c.beginPath(); c.moveTo(4, 28); c.lineTo(28, 4); c.stroke(); c.fillStyle = '#9e9e9e'; c.beginPath(); c.moveTo(28, 4); c.lineTo(22, 4); c.lineTo(28, 10); c.fill(); }
    else if (id === IDS.ASH) { c.fillStyle = '#424242'; c.fillRect(0,0,32,32); for(let i=0;i<50;i++){ c.fillStyle='rgba(0,0,0,0.3)'; c.fillRect(Math.random()*32, Math.random()*32, 2, 2); } }
    else if (id === IDS.HELLSTONE) { c.fillStyle = '#b71c1c'; c.fillRect(0,0,32,32); for(let i=0;i<15;i++){ c.fillStyle='#212121'; c.fillRect(Math.random()*28, Math.random()*28, 4, 4); } }
    else if (id === IDS.HELL_BRICK) { c.fillStyle = '#5d4037'; c.fillRect(0,0,32,32); c.strokeStyle = '#3e2723'; c.strokeRect(0,0,32,32); }
    else if (id === IDS.DIAMOND_ORE) { c.fillStyle = '#5d4037'; c.fillRect(0,0,32,32); c.fillStyle = '#29b6f6'; c.fillRect(8,8,6,6); c.fillRect(20,20,6,6); }
    else if (id === IDS.DIAMOND) { c.clearRect(0,0,32,32); c.fillStyle = '#29b6f6'; c.beginPath(); c.moveTo(16,4); c.lineTo(24,12); c.lineTo(16,28); c.lineTo(8,12); c.fill(); }
    // --- 工藝與裝飾 ---
    else if (id === IDS.CLAY) {
        c.fillStyle = '#bcaaa4'; 
        c.fillRect(0,0,32,32); // 淺褐色
        c.fillStyle = '#a1887f'; 
        for(let i=0; i<10; i++) c.fillRect(Math.random()*28, Math.random()*28, 4, 4);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.RED_BRICK) {
        c.fillStyle = '#b71c1c'; 
        c.fillRect(0,0,32,32); // 深紅
        c.fillStyle = '#e57373'; // 磚紋
        c.fillRect(0,0,14,14); 
        c.fillRect(16,0,16,14);
        c.fillRect(0,16,6,16); 
        c.fillRect(8,16,14,16); 
        c.fillRect(24,16,8,16);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.WORKBENCH) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#8d6e63'; 
        c.fillRect(2,10,28,6); // 桌面
        c.fillRect(4,16,4,16); 
        c.fillRect(24,16,4,16); // 桌腳
        c.fillStyle = '#b0bec5'; 
        c.fillRect(6,6,6,4); // 槌子頭
        c.fillStyle = '#5d4037'; 
        c.fillRect(10,8,6,2); // 把手
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.ANVIL) {
        c.clearRect(0,0,32,32);
        // 鐵砧主體 - 使用更深的鐵灰色，避免與背景融合
        c.fillStyle = '#263238'; // 深鐵灰色
        c.beginPath(); 
        c.moveTo(2,14); 
        c.lineTo(30,14); 
        c.lineTo(26,20); 
        c.lineTo(24,20); 
        c.lineTo(22,28); 
        c.lineTo(26,32); 
        c.lineTo(6,32); 
        c.lineTo(10,28); 
        c.lineTo(8,20); 
        c.lineTo(6,20); 
        c.closePath();
        c.fill();
        // 添加高光效果，增加金屬質感和可見度
        c.fillStyle = 'rgba(255,255,255,0.15)';
        c.beginPath();
        c.moveTo(2,14);
        c.lineTo(16,14);
        c.lineTo(12,20);
        c.lineTo(8,20);
        c.closePath();
        c.fill();
        // 添加邊緣高光
        c.strokeStyle = 'rgba(255,255,255,0.2)';
        c.lineWidth = 1;
        c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.POT || id === IDS.CLAY_POT) {
        c.clearRect(0,0,32,32);
        c.fillStyle = (id === IDS.CLAY_POT) ? '#d84315' : '#8d6e63'; // 花盆較紅，野外罐子較暗
        c.beginPath(); 
        c.moveTo(8,28); 
        c.lineTo(24,28); 
        c.lineTo(28,12); 
        c.lineTo(24,8); 
        c.lineTo(8,8); 
        c.lineTo(4,12); 
        c.fill();
        c.fillStyle = 'rgba(0,0,0,0.2)'; 
        c.fillRect(8,10,16,2); // 陰影裝飾
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 攀爬與材料 ---
    else if (id === IDS.COBWEB) {
        c.clearRect(0,0,32,32);
        c.strokeStyle = 'rgba(255,255,255,0.6)'; 
        c.lineWidth = 1;
        c.beginPath(); 
        c.moveTo(0,0); c.lineTo(32,32); 
        c.moveTo(32,0); c.lineTo(0,32);
        c.moveTo(16,0); c.lineTo(16,32); 
        c.moveTo(0,16); c.lineTo(32,16);
        c.stroke();
        c.beginPath(); 
        c.arc(16,16,8,0,Math.PI*2); 
        c.arc(16,16,14,0,Math.PI*2); 
        c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.SILK) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#fafafa'; 
        c.beginPath(); 
        c.arc(16,16,10,0,Math.PI*2); 
        c.fill();
        c.strokeStyle = '#bdbdbd'; 
        c.lineWidth=1; 
        c.beginPath(); 
        c.arc(16,16,10,0,Math.PI*2); 
        c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.ROPE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#8d6e63'; // 棕色繩子
        c.fillRect(14, 0, 4, 32); 
        c.fillStyle = '#6d4c41'; // 繩結
        c.fillRect(13, 4, 6, 4); 
        c.fillRect(13, 20, 6, 4);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.CHAIN) {
        c.clearRect(0,0,32,32);
        c.strokeStyle = '#424242'; 
        c.lineWidth = 3;
        // 畫幾個環
        c.beginPath(); 
        c.ellipse(16, 6, 4, 6, 0, 0, Math.PI*2); 
        c.stroke();
        c.beginPath(); 
        c.ellipse(16, 18, 4, 6, 0, 0, Math.PI*2); 
        c.stroke();
        c.beginPath(); 
        c.ellipse(16, 30, 4, 6, 0, 0, Math.PI*2); 
        c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 裝修與工具 ---
    else if (id === IDS.HAMMER) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.fillStyle = '#5d4037'; 
        c.fillRect(14,4,4,24); // 把手
        c.fillStyle = '#8d6e63'; 
        c.fillRect(8,2,16,8); // 錘頭
        c.setTransform(1,0,0,1,0,0);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.PAINT_BRUSH) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.fillStyle = '#e0e0e0'; 
        c.fillRect(14,14,4,14); // 把手
        c.fillStyle = '#8d6e63'; 
        c.fillRect(12,8,8,6); // 刷毛座
        c.fillStyle = '#fff'; 
        c.fillRect(12,2,8,6); // 刷毛 (白色)
        c.setTransform(1,0,0,1,0,0);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.PAINT_RED || id === IDS.PAINT_GREEN || id === IDS.PAINT_BLUE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = BLOCKS[id].color; // 油漆顏色
        c.fillRect(10,10,12,14); 
        c.fillStyle = '#9e9e9e'; 
        c.fillRect(8,8,16,2); // 罐蓋
        c.fillRect(12,4,8,4); // 提把
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.SIGN) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#8d6e63'; 
        c.fillRect(4,4,24,16); // 牌面
        c.fillStyle = '#5d4037'; 
        c.fillRect(14,20,4,12); // 支柱
        c.fillStyle = '#4e342e'; // 假文字
        c.fillRect(6,8,20,2); 
        c.fillRect(6,12,16,2);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 缺失的繪製（已移至下方，避免重复定义） ---
    else if (id === IDS.SEEDS) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#a5d6a7'; // 淺綠色
        c.beginPath();
        c.arc(16, 16, 4, 0, Math.PI*2);
        c.fill();
        c.fillStyle = '#66bb6a'; // 深綠色點
        c.beginPath();
        c.arc(16, 16, 2, 0, Math.PI*2);
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.WHEAT) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffeb3b'; // 金黃色
        c.fillRect(14, 8, 4, 24); // 麥稈
        c.fillStyle = '#fdd835'; // 麥穗
        c.beginPath();
        c.arc(16, 8, 6, 0, Math.PI*2);
        c.fill();
        c.fillStyle = '#f9a825';
        c.beginPath();
        c.arc(16, 8, 4, 0, Math.PI*2);
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 叢林與新武器 ---
    else if (id === IDS.MUD) {
        c.fillStyle = '#4e342e'; 
        c.fillRect(0,0,32,32); // 深褐色
        c.fillStyle = '#3e2723'; 
        for(let i=0;i<8;i++) c.fillRect(Math.random()*28, Math.random()*28, 4, 4);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.JUNGLE_GRASS) {
        c.fillStyle = '#4e342e'; 
        c.fillRect(0,0,32,32); // 泥土基底
        c.fillStyle = '#2e7d32'; 
        c.fillRect(0,0,32,8); // 頂部草皮
        c.fillRect(4,8,4,4); 
        c.fillRect(12,8,4,6); 
        c.fillRect(24,8,4,5); // 垂下來的草
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.JUNGLE_SPORES) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#76ff03'; // 發光的綠色孢子
        c.beginPath(); 
        c.arc(16,16,6,0,Math.PI*2); 
        c.fill();
        c.fillStyle = 'rgba(118, 255, 3, 0.5)'; 
        c.beginPath(); 
        c.arc(16,16,10,0,Math.PI*2); 
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.VINE) {
        c.clearRect(0,0,32,32);
        c.strokeStyle = '#2e7d32'; 
        c.lineWidth = 2;
        c.beginPath(); 
        c.moveTo(16,0); 
        c.lineTo(16,32); 
        c.stroke();
        c.fillStyle = '#1b5e20'; 
        c.fillRect(14,4,4,4); 
        c.fillRect(14,12,4,4); 
        c.fillRect(14,20,4,4); // 葉子
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.STINGER) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#212121'; 
        c.beginPath(); 
        c.moveTo(16,8); 
        c.lineTo(20,24); 
        c.lineTo(12,24); 
        c.fill(); // 三角形毒刺
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.GRAPPLING_HOOK) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#616161'; // 爪子
        c.beginPath(); 
        c.moveTo(16,10); 
        c.lineTo(24,6); 
        c.lineTo(26,14); 
        c.lineTo(16,16); 
        c.lineTo(6,14); 
        c.lineTo(8,6); 
        c.fill();
        c.fillStyle = '#bdbdbd'; 
        c.fillRect(14,16,4,10); // 鎖鏈頭
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.BOOMERANG) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffab91'; 
        c.strokeStyle = '#d84315'; 
        c.lineWidth = 2;
        c.beginPath(); 
        c.moveTo(4,28); 
        c.quadraticCurveTo(16,4, 28,28); 
        c.quadraticCurveTo(16,16, 4,28); 
        c.fill(); 
        c.stroke();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.BLADE_OF_GRASS) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.fillStyle = '#2e7d32'; 
        c.fillRect(14,2,6,24); // 寬劍身
        c.fillStyle = '#76ff03'; 
        c.beginPath(); 
        c.moveTo(14,2); 
        c.lineTo(20,2); 
        c.lineTo(17,26); 
        c.fill(); // 毒刃
        c.fillStyle = '#1b5e20'; 
        c.fillRect(12,26,10,4); // 護手
        c.setTransform(1,0,0,1,0,0);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 傳送門 ---
    else if (id === IDS.TELEPORTER) {
        c.clearRect(0,0,32,32);
        // 底座
        c.fillStyle = '#424242'; 
        c.fillRect(2, 28, 28, 4);
        // 邊框
        c.fillStyle = '#bdbdbd'; 
        c.fillRect(4, 4, 4, 24); 
        c.fillRect(24, 4, 4, 24);
        c.fillRect(8, 2, 16, 4);
        // 能量力場 (畫一些隨機線條或漸層)
        c.fillStyle = 'rgba(0, 229, 255, 0.3)'; 
        c.fillRect(8, 6, 16, 22);
        c.strokeStyle = '#00e5ff'; 
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(8, 10); 
        c.lineTo(24, 10);
        c.moveTo(8, 16); 
        c.lineTo(24, 16);
        c.moveTo(8, 22); 
        c.lineTo(24, 22);
        c.stroke();
        // 中心能量點
        c.fillStyle = '#00e5ff'; 
        c.beginPath();
        c.arc(16, 16, 3, 0, Math.PI*2);
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 釣魚與烹飪 ---
    else if (id === IDS.WOOD_FISHING_ROD) {
        c.clearRect(0,0,32,32); 
        c.translate(16,16); 
        c.rotate(45*Math.PI/180); 
        c.translate(-16,-16);
        c.strokeStyle = '#8d6e63'; 
        c.lineWidth = 3; 
        c.beginPath(); 
        c.moveTo(4,28); 
        c.lineTo(28,4); 
        c.stroke(); // 竿身
        c.strokeStyle = '#fff'; 
        c.lineWidth = 1;
        c.beginPath(); 
        c.moveTo(28,4); 
        c.lineTo(28,20); 
        c.stroke(); // 釣線(示意)
        c.setTransform(1,0,0,1,0,0);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.RAW_FISH) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#90caf9'; 
        c.beginPath(); 
        c.ellipse(16, 16, 10, 5, 0, 0, Math.PI*2); 
        c.fill();
        c.beginPath(); 
        c.moveTo(26,16); 
        c.lineTo(30,12); 
        c.lineTo(30,20); 
        c.fill(); // 尾巴
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.COOKED_FISH) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffab91'; 
        c.beginPath(); 
        c.ellipse(16, 16, 9, 4, 0, 0, Math.PI*2); 
        c.fill();
        c.fillStyle = '#d84315'; 
        c.fillRect(12,14,2,4); 
        c.fillRect(16,14,2,4); // 烤痕
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.GOLDEN_CARP) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffd700'; 
        c.beginPath(); 
        c.ellipse(16, 16, 10, 5, 0, 0, Math.PI*2); 
        c.fill();
        c.fillStyle = '#ffeb3b'; 
        c.beginPath(); 
        c.moveTo(26,16); 
        c.lineTo(30,12); 
        c.lineTo(30,20); 
        c.fill(); // 金色尾巴
        c.fillStyle = '#fff'; 
        c.beginPath(); 
        c.arc(12, 14, 2, 0, Math.PI*2); 
        c.fill(); // 眼睛
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.TRASH) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#616161'; 
        c.beginPath(); 
        c.moveTo(10,20); 
        c.lineTo(22,20); 
        c.lineTo(20,28); 
        c.lineTo(12,28); 
        c.fill(); // 破鞋形狀
        c.fillStyle = '#424242'; 
        c.fillRect(14,16,4,4); // 鞋帶
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.SOUP) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffe0b2'; 
        c.beginPath(); 
        c.ellipse(16, 20, 8, 6, 0, 0, Math.PI*2); 
        c.fill(); // 湯碗
        c.fillStyle = '#ffab91'; 
        c.fillRect(10,18,12,2); // 魚肉
        c.fillStyle = '#8bc34a'; 
        c.fillRect(12,16,2,2); // 蔬菜
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.COOKING_POT) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#424242'; 
        c.beginPath(); 
        c.arc(16, 20, 10, 0, Math.PI, false); 
        c.fill(); // 鍋底
        c.fillRect(6, 14, 20, 6); // 鍋身
        c.fillStyle = '#616161'; 
        c.fillRect(6, 12, 20, 2); // 鍋緣
        c.fillStyle = '#fff'; 
        c.globalAlpha = 0.5;
        c.fillRect(10, 10, 12, 8); // 蒸汽
        c.globalAlpha = 1.0;
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 自然與生物 ---
    else if (id === IDS.BUG_NET) {
        c.clearRect(0,0,32,32);
        c.translate(16,16);
        c.rotate(45*Math.PI/180);
        c.translate(-16,-16);
        c.fillStyle = '#8d6e63';
        c.fillRect(14,14,4,14); // 把手
        c.strokeStyle = '#bdbdbd';
        c.lineWidth = 2;
        c.strokeRect(10,4,12,10); // 網框
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.fillRect(10,4,12,10); // 網子
        c.setTransform(1,0,0,1,0,0);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.CARROT) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ff9800';
        c.beginPath();
        c.moveTo(16,28);
        c.lineTo(24,8);
        c.lineTo(8,8);
        c.fill(); // 蘿蔔身
        c.fillStyle = '#4caf50';
        c.fillRect(12,4,8,4); // 葉子
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.ITEM_BUNNY) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(16,18,8,0,Math.PI*2);
        c.fill(); // 頭
        c.fillRect(12,4,2,8);
        c.fillRect(18,4,2,8); // 耳朵
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.ITEM_FIREFLY) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#76ff03';
        c.beginPath();
        c.arc(16,16,6,0,Math.PI*2);
        c.fill(); // 發光腹部
        c.fillStyle = '#212121';
        c.fillRect(14,10,4,4); // 頭
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.DAYBLOOM) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#ffeb3b';
        c.beginPath();
        c.arc(16,12,6,0,Math.PI*2);
        c.fill(); // 花
        c.fillStyle = '#4caf50';
        c.fillRect(14,18,4,14); // 莖
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.MOONGLOW) {
        c.clearRect(0,0,32,32);
        c.strokeStyle = '#4caf50';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(16,32);
        c.quadraticCurveTo(24,16, 12,8);
        c.stroke(); // 彎曲莖
        c.fillStyle = '#29b6f6';
        c.beginPath();
        c.arc(12,8,5,0,Math.PI*2);
        c.fill(); // 藍花
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.POTION_SWIFTNESS || id === IDS.POTION_SHINE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = BLOCKS[id].color;
        c.beginPath();
        c.moveTo(16,8);
        c.lineTo(24,24);
        c.lineTo(8,24);
        c.fill(); // 三角瓶
        c.fillStyle = '#fff';
        c.fillRect(14,6,4,2); // 塞子
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 容器與燈具 ---
    else if (id === IDS.BOTTLE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = 'rgba(224, 247, 250, 0.5)';
        c.fillRect(12,12,8,12); // 瓶身
        c.fillRect(14,8,4,4); // 瓶頸
        c.strokeStyle = 'rgba(255,255,255,0.8)';
        c.strokeRect(12,12,8,12);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (id === IDS.FIREFLY_IN_A_BOTTLE) {
        c.clearRect(0,0,32,32);
        c.strokeStyle = '#8d6e63';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(16,0);
        c.lineTo(16,8);
        c.stroke(); // 掛繩
        c.fillStyle = 'rgba(224, 247, 250, 0.3)';
        c.fillRect(10,8,12,16);
        c.strokeStyle = '#fff';
        c.lineWidth = 1;
        c.strokeRect(10,8,12,16);
        // 螢火蟲
        c.fillStyle = '#76ff03';
        c.beginPath();
        c.arc(16,16,4,0,Math.PI*2);
        c.fill();
        c.fillStyle = 'rgba(118, 255, 3, 0.5)';
        c.beginPath();
        c.arc(16,16,8,0,Math.PI*2);
        c.fill();
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 寶石礦 ---
    else if (id === IDS.RUBY_ORE || id === IDS.SAPPHIRE_ORE || id === IDS.EMERALD_ORE) {
        c.fillStyle = '#5d4037';
        c.fillRect(0,0,32,32); // 石頭底
        c.fillStyle = BLOCKS[id].color; // 寶石顏色
        c.fillRect(8,8,6,6);
        c.fillRect(20,16,4,4);
        c.fillRect(6,22,6,6);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 寶石物品 ---
    else if (id === IDS.RUBY || id === IDS.SAPPHIRE || id === IDS.EMERALD) {
        c.clearRect(0,0,32,32);
        c.fillStyle = BLOCKS[id].color;
        c.beginPath();
        c.moveTo(16,4);
        c.lineTo(26,14);
        c.lineTo(16,28);
        c.lineTo(6,14);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.4)';
        c.beginPath();
        c.moveTo(16,4);
        c.lineTo(22,14);
        c.lineTo(16,24);
        c.lineTo(10,14);
        c.fill(); // 反光
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 晶火磚 ---
    else if (id === IDS.GEMSPARK_RED || id === IDS.GEMSPARK_BLUE || id === IDS.GEMSPARK_GREEN) {
        c.fillStyle = BLOCKS[id].color;
        c.fillRect(0,0,32,32); // 底色
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.strokeRect(2,2,28,28); // 發光邊框感
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.fillRect(8,8,16,16); // 中心亮光
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    // --- 墓碑 ---
    else if (id === IDS.TOMBSTONE) {
        c.clearRect(0,0,32,32);
        c.fillStyle = '#bdbdbd';
        c.beginPath();
        c.arc(16,16,12,Math.PI,0);
        c.lineTo(28,32);
        c.lineTo(4,32);
        c.fill(); // 墓碑形狀
        c.fillStyle = '#757575';
        c.font = "bold 10px monospace";
        c.textAlign = "center";
        c.fillText("R.I.P", 16, 22);
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else if (BLOCKS[id].toolSpeed) { 
        let name = BLOCKS[id].name;
        c.clearRect(0,0,32,32); c.translate(16,16); c.rotate(45 * Math.PI/180); c.translate(-16,-16); 
        c.fillStyle = '#5d4037'; 
        if (name.includes("鎬")) { c.fillRect(14, 10, 4, 20); c.fillStyle = colorHex; c.beginPath(); c.arc(16, 10, 12, Math.PI, 0); c.lineTo(16,14); c.fill(); } 
        else { c.fillRect(14, 24, 4, 8); c.fillRect(10, 24, 12, 2); c.fillStyle = colorHex; c.fillRect(14, 2, 4, 22); c.beginPath(); c.moveTo(14,2); c.lineTo(16,0); c.lineTo(18,2); c.fill(); }
    }
    // --- 小花 ---
    else if (id === IDS.FLOWER) {
        c.clearRect(0,0,32,32);
        c.strokeStyle = '#4caf50';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(16,32);
        c.quadraticCurveTo(20,20, 16,12);
        c.stroke(); // 茎
        c.fillStyle = colorHex || '#ff69b4';
        c.beginPath();
        c.arc(16,12,6,0,Math.PI*2);
        c.fill(); // 花瓣
        c.fillStyle = '#ffd700';
        c.beginPath();
        c.arc(16,12,3,0,Math.PI*2);
        c.fill(); // 花心
        if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
        return ctx.createPattern(cvs, 'repeat');
    }
    else { 
        c.fillStyle = colorHex; c.fillRect(0,0,32,32);
        for(let i=0; i<15; i++) { c.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'; c.fillRect(Math.random()*32, Math.random()*32, 2, 2); }
        if (id === IDS.BRICKS || id === IDS.PLANKS || id === IDS.STONE) { c.strokeStyle = "rgba(0,0,0,0.15)"; c.lineWidth = 2; c.strokeRect(0,0,32,32); }
        if(id === IDS.COAL_ORE) { c.fillStyle='#111'; c.fillRect(8,8,10,10); c.fillRect(20,18,6,6); }
        if(id === IDS.IRON_ORE) { c.fillStyle='#d7ccc8'; c.fillRect(10,5,8,8); c.fillRect(5,20,10,6); }
        if(id === IDS.GOLD_ORE) { c.fillStyle='#ffecb3'; c.fillRect(12,12,8,8); c.fillRect(4,4,6,6); }
    }
    
    if(!BLOCKS[id].icon) BLOCKS[id].icon = cvs;
    return ctx.createPattern(cvs, 'repeat');
}

function initTextures() {
    for(let key in BLOCKS) {
        // 为所有有color或icon的方块创建纹理
        if(BLOCKS[key].color || BLOCKS[key].icon) {
            textures[key] = createTexture(parseInt(key), BLOCKS[key].color || '#fff');
        }
    }
    // 确保特殊方块（如FLOWER）的纹理和icon被创建，即使它们没有color或icon
    if (!textures[IDS.FLOWER]) {
        textures[IDS.FLOWER] = createTexture(IDS.FLOWER);
    }
    if (!textures[IDS.DAYBLOOM]) {
        textures[IDS.DAYBLOOM] = createTexture(IDS.DAYBLOOM);
    }
    if (!textures[IDS.MOONGLOW]) {
        textures[IDS.MOONGLOW] = createTexture(IDS.MOONGLOW);
    }
}
