// ==========================================
// 5. 世界生成 & 怪物
// ==========================================
function spawnMob(x, y, type) {
    let mob = { x: x, y: y, w: 24, h: 24, vx: 0, vy: 0, hp: 3, type: type, grounded: false, maxHp: 3 };
    
    if (type === 'slime') { mob.h = 18; mob.color = '#76ff03'; mob.hp = 3; mob.dmg = 1; } 
    else if (type === 'zombie') { mob.w = 22; mob.h = 38; mob.color = '#388e3c'; mob.hp = 6; mob.dmg = 2; }
    // --- 新增怪物類型 ---
    else if (type === 'demon_eye') {
        mob.w = 24; mob.h = 24; mob.color = '#b71c1c'; 
        mob.hp = 4; mob.maxHp = 4; mob.dmg = 2; mob.fly = true;
    }
    else if (type === 'skeleton') {
        mob.w = 20; mob.h = 36; mob.color = '#e0e0e0';
        mob.hp = 8; mob.maxHp = 8; mob.dmg = 3;
    }
    else if (type === 'eater') {
        mob.w = 28; mob.h = 20; mob.color = '#7b1fa2'; // 紫色
        mob.hp = 6; mob.maxHp = 6; mob.dmg = 4; mob.fly = true;
    }
    else if (type === 'merchant') {
        mob.w = 20; mob.h = 38; mob.color = '#795548'; 
        mob.hp = 20; mob.maxHp = 20; mob.friendly = true; // 友善標記
        mob.name = "商人";
        mob.dmg = 0; // 商人不造成伤害
    }
    else if (type === 'hornet') {
        mob.w = 24; mob.h = 24; mob.color = '#ffeb3b'; // 黃色
        mob.hp = 8; mob.maxHp = 8; mob.dmg = 3; mob.fly = true;
        mob.shootTimer = 0;
    }
    else if (type === 'bunny') {
        mob.w = 20; mob.h = 20; mob.color = '#fff';
        mob.hp = 5; mob.maxHp = 5; mob.passive = true; // 被動生物標記
        mob.dmg = 0; // 兔子不造成伤害
    }
    else if (type === 'firefly') {
        mob.w = 8; mob.h = 8; mob.color = '#76ff03'; // 缩小萤火虫（8x8，比原来10x10小但不会太小）
        mob.hp = 1; mob.maxHp = 1; mob.passive = true; mob.fly = true;
        mob.dmg = 0; // 萤火虫不造成伤害
    }
    
    // 确保所有基本属性都已设置
    if (mob.x === undefined || mob.y === undefined || mob.w === undefined || mob.h === undefined) {
        console.error("spawnMob: 怪物属性不完整", mob);
        return;
    }
    if (NEW_MOBS[type]) Object.assign(mob, NEW_MOBS[type]);
    
    tierUp(mob); // 難度加成和菁英怪
    mob.maxHp = mob.hp; 
    mobs.push(mob);
}

// --- 生成天空島 ---
function generateSkyIslands() {
    let count = 3 + Math.floor(Math.random() * 2); // 3-4 个天空岛
    let existingIslands = []; // 记录已生成的天空岛位置，避免重叠
    
    for(let i=0; i<count; i++) {
        let cx, cy;
        let attempts = 0;
        let tooClose = false;
        
        // 确保天空岛不重叠（至少间隔30格）
        do {
            cx = Math.floor(Math.random() * (CHUNK_W - 40)) + 20;
            cy = Math.floor(Math.random() * 25) + 10; // 高空 (y: 10-35)
            tooClose = false;
            
            // 检查是否与已有天空岛太近
            for (let existing of existingIslands) {
                let dist = Math.sqrt(Math.pow(cx - existing.x, 2) + Math.pow(cy - existing.y, 2));
                if (dist < 30) {
                    tooClose = true;
                    break;
                }
            }
            attempts++;
        } while (tooClose && attempts < 20); // 最多尝试20次
        
        // 记录这个天空岛的位置
        existingIslands.push({ x: cx, y: cy });
        
        // 畫雲
        for(let x = cx - 12; x <= cx + 12; x++) {
            for(let y = cy; y <= cy + 6; y++) {
                if (x >= 0 && x < CHUNK_W && y >= 0 && y < CHUNK_H) {
                    let dist = Math.sqrt(Math.pow(x-cx, 2)*2 + Math.pow(y-cy, 2)*2);
                    if (dist < 10 + Math.random()*3) {
                        setTile(x, y, IDS.CLOUD); 
                        setWall(x, y, IDS.AIR);
                    }
                }
            }
        }
        
        // 畫屋子與寶箱
        for(let hx=-2; hx<=2; hx++) {
            for(let hy=-4; hy<=0; hy++) {
                if (cx+hx >= 0 && cx+hx < CHUNK_W && cy+hy-1 >= 0 && cy+hy-1 < CHUNK_H) {
                    if(hy===0 || hx===-2 || hx===2 || hy===-4) {
                        setTile(cx+hx, cy+hy-1, IDS.SUNPLATE);
                    }
                }
            }
        }
        // 放置天域寶箱
        if (cx >= 0 && cx < CHUNK_W && cy-2 >= 0 && cy-2 < CHUNK_H) {
            setTile(cx, cy-2, IDS.SKYWARE_CHEST);
        }
    }
}

// --- 生成腐化之地 ---
function generateCorruption() {
    // 避免与丛林重叠：丛林在左侧15%处，半径40，所以范围是 0.15*CHUNK_W-40 到 0.15*CHUNK_W+40
    // 腐化之地范围是 corruptionX-20 到 corruptionX+20
    // 确保腐化之地不在丛林范围内
    let jungleCenterX = Math.floor(CHUNK_W * 0.15);
    let jungleRadius = 40;
    let jungleLeft = jungleCenterX - jungleRadius;
    let jungleRight = jungleCenterX + jungleRadius;
    
    let corruptionX;
    let attempts = 0;
    do {
        corruptionX = Math.floor(Math.random() * (CHUNK_W - 100)) + 50; // 隨機位置
        attempts++;
        // 如果腐化之地与丛林重叠，重新生成（最多尝试10次）
    } while (attempts < 10 && corruptionX - 20 < jungleRight && corruptionX + 20 > jungleLeft);
    
        // 1. 地表腐化 (將草地變黑檀石，但避免覆盖丛林生态)
        for(let x = corruptionX - 20; x < corruptionX + 20; x++) {
            if (x < 0 || x >= CHUNK_W) continue;
            for(let y = 0; y < CHUNK_H; y++) {
                if (y < 0 || y >= CHUNK_H) continue;
                let idx = y * CHUNK_W + x;
                // 避免覆盖丛林生态（泥土、丛林草、藤蔓）
                let isJungle = (tiles[idx] === IDS.MUD || tiles[idx] === IDS.JUNGLE_GRASS || tiles[idx] === IDS.VINE);
                if (!isJungle && (tiles[idx] === IDS.GRASS || tiles[idx] === IDS.DIRT || tiles[idx] === IDS.STONE)) {
                    if (Math.random() < 0.8) tiles[idx] = IDS.EBONSTONE; // 80% 機率轉化
                }
            }
        }
    
    // 2. 垂直裂隙 (Chasm)
    // 裂隙從地表挖開。第一格不是空氣可能是樹葉，從下一格挖會把草地留在洞上。
    let groundY = 0;
    while (groundY < CHUNK_H) {
        let gid = tiles[groundY * CHUNK_W + corruptionX];
        if (gid === IDS.GRASS || gid === IDS.DIRT || gid === IDS.SAND || gid === IDS.SNOW || gid === IDS.STONE || gid === IDS.MUD || gid === IDS.JUNGLE_GRASS || gid === IDS.EBONSTONE) break;
        groundY++;
    }
    let chasmW = 6;
    for (let y = groundY; y < CHUNK_H - 20; y++) { // 從地表往下挖
        for (let w = -chasmW / 2; w < chasmW / 2; w++) {
            let wx = corruptionX + w;
            if (wx >= 0 && wx < CHUNK_W && y >= 0 && y < CHUNK_H) {
                // 裂隙不要挖掉探索寶箱。箱子比裂隙先放好，直接挖成空氣，裡面的東西就沒了。
                let dug = getTile(wx, y);
                if (dug !== IDS.LOOT_CHEST) setTile(wx, y, IDS.AIR); // 挖空
                setWall(wx, y, IDS.EBONSTONE); // 背景牆
                // 裂隙邊緣長黑檀石
                if (w === -chasmW / 2 && wx - 1 >= 0 && getTile(wx - 1, y) !== IDS.LOOT_CHEST) setTile(wx - 1, y, IDS.EBONSTONE);
                if (w === Math.floor(chasmW / 2) - 1 && wx + 1 < CHUNK_W && getTile(wx + 1, y) !== IDS.LOOT_CHEST) setTile(wx + 1, y, IDS.EBONSTONE);
            }
        }
    }
}

// --- 生成叢林 ---
function generateJungle() {
    // 叢林生成在世界左側或右側的地下 (避開雪地和沙漠，這裡簡單固定在左側 1/4 處)
    let centerX = Math.floor(CHUNK_W * 0.15);
    let radiusX = 40;
    for (let x = centerX - radiusX; x < centerX + radiusX; x++) {
        if (x < 0 || x >= CHUNK_W) continue;
        for (let y = 0; y < CHUNK_H; y++) {
            if (y < 0 || y >= CHUNK_H) continue;
            let idx = y * CHUNK_W + x;
            // 將範圍內的土和石頭變成泥土
            // 利用 noise 讓邊緣不規則
            // 避免覆盖腐化之地（黑檀石）
            let dist = Math.abs(x - centerX) / radiusX;
            if (Math.random() > dist * dist) {
                // 如果已经是腐化之地（黑檀石），不覆盖
                if (tiles[idx] !== IDS.EBONSTONE && tiles[idx] === IDS.GRASS) {
                    // 地表的草地也要變成叢林草。只轉泥土和石頭的話，人站的那一層還是普通草地。
                    tiles[idx] = IDS.JUNGLE_GRASS;
                } else if (tiles[idx] !== IDS.EBONSTONE && (tiles[idx] === IDS.DIRT || tiles[idx] === IDS.STONE)) {
                    tiles[idx] = IDS.MUD; // 泥土長草 (如果有空位)
                    if (y > 0 && getTile(x, y-1) === IDS.AIR && Math.random() < 0.2) {
                        tiles[idx] = IDS.JUNGLE_GRASS;
                        // 長孢子 (稀有)
                        if (Math.random() < 0.05) {
                            setTile(x, y-1, IDS.JUNGLE_SPORES);
                        }
                    }
                }
            }
        }
    }
    // 生成藤蔓
    for (let x = centerX - radiusX; x < centerX + radiusX; x++) {
        if (x < 0 || x >= CHUNK_W) continue;
        for (let y = 5; y < CHUNK_H - 10; y++) {
            if (y < 0 || y >= CHUNK_H) continue;
            if (tiles[y * CHUNK_W + x] === IDS.AIR && 
                (getTile(x, y-1) === IDS.JUNGLE_GRASS || getTile(x, y-1) === IDS.MUD) && // 藤蔓掛在頂上，不是長在地上
                Math.random() < 0.3) {
                setTile(x, y, IDS.VINE);
            }
        }
    }
    // 叢林孢子。上面那段骰的機率連乘起來不到千分之一，世界裡一顆都沒有，草薙做不出來
    for (let x = centerX - radiusX; x < centerX + radiusX; x++) if (Math.random() < 0.4) growSpore(x);
}
// 在這一直排的叢林草上長一顆孢子。只長在露天那層，不碰玩家蓋的東西
function growSpore(x) {
    for (let y = 1; y < CHUNK_H - 1; y++) {
        const id = getTile(x, y); if (id === IDS.AIR || id === IDS.CLOUD || id === IDS.LEAVES || id === IDS.WOOD) continue;
        if (id !== IDS.JUNGLE_GRASS || getTile(x, y - 1) !== IDS.AIR) return false;
        setTile(x, y - 1, IDS.JUNGLE_SPORES); return true;
    }
    return false;
}
// 每 20 秒補一顆，最多 15 顆。舊世界也會慢慢長出來
function regrowSpores() {
    const cx = Math.floor(CHUNK_W * 0.15), x = cx - 40 + Math.floor(Math.random() * 80); if (Math.abs(x - playerCenterTx()) < 15) return;
    let n = 0; for (let y = 60; y < 180; y++) for (let k = cx - 40; k < cx + 40; k++) if (tiles[y * CHUNK_W + k] === IDS.JUNGLE_SPORES) n++;
    if (n < 15) growSpore(x);
}

function spawnDrop(x, y, id) { drops.push({ x: x, y: y, w: 12, h: 12, vx: (Math.random()-0.5)*4, vy: -3, id: id, life: 3000, spawnTime: frameCount }); }

function spillChest(items, x, y) {
    if (!items || !Array.isArray(items)) return;
    for (let item of items) {
        if (!item || item.id === IDS.AIR || !(item.count > 0)) continue;
        let drop = {
            x: x + (Math.random() - 0.5) * 20,
            y: y + (Math.random() - 0.5) * 20,
            w: 12,
            h: 12,
            vx: (Math.random() - 0.5) * 4,
            vy: -3,
            id: item.id,
            count: item.count,
            life: 3000,
            spawnTime: frameCount
        };
        if (item.durability !== undefined) drop.durability = item.durability;
        drops.push(drop);
    }
}

function generateWorld() {
    try {
        if (loadGame()) return; 
    } catch(e) {
        console.warn("Save corrupted, forcing reset.");
        autoSaveOff = true;
        localStorage.removeItem('terraria_save');
    }

    let heights = [];
    for (let x = 0; x < CHUNK_W; x++) {
        let n = noise(x * 0.02, 0, 0) * 15 + noise(x * 0.1, 0, 0) * 5;
        heights[x] = Math.floor(CHUNK_H * 0.4 + n);
    }
    initClouds();

    for (let x = 0; x < CHUNK_W; x++) {
        let h = heights[x];
        let isDesert = noise(x * 0.02, 99, 99) > 0; 
        let isSnow = x > CHUNK_W * 0.75; 

        for (let y = 0; y < CHUNK_H; y++) {
            let idx = y * CHUNK_W + x;
            if (y >= CHUNK_H - 2) { tiles[idx] = IDS.BEDROCK; walls[idx] = IDS.BEDROCK; continue; }
            
            // 地獄層 (调整到更深的位置，给玩家更多探索空间)
            if (y > CHUNK_H - 60) {  // 从 CHUNK_H - 40 改为 CHUNK_H - 60，地狱层更深
                walls[idx] = IDS.ASH;
                if (noise(x*0.05, y*0.05, 99) > 0.2) { 
                    tiles[idx] = IDS.AIR;
                    if (y > CHUNK_H - 30 && Math.random() > 0.5) tiles[idx] = IDS.LAVA; 
                } else {
                    tiles[idx] = IDS.ASH;
                    if (Math.random() < 0.05) tiles[idx] = IDS.HELLSTONE; 
                }
                continue;
            }

            if (y > h + 5) walls[idx] = IDS.DIRT; else walls[idx] = IDS.AIR;
            if (y < h) { tiles[idx] = IDS.AIR; walls[idx] = IDS.AIR; } 
            else {
                let caveN = noise(x * 0.05, y * 0.05, 0); 
                let waterN = noise(x * 0.08, y * 0.08, 123); 
                if (caveN > 0.4 && y > h + 5) { 
                    tiles[idx] = IDS.AIR; walls[idx] = IDS.STONE; 
                    // 增加水的生成区域，让玩家更容易找到水
                    if (waterN > 0.25 && y > h + 10 && y < CHUNK_H - 80) { 
                        tiles[idx] = IDS.WATER; 
                    }
                    // 深层洞穴可能有岩浆
                    if (y > CHUNK_H - 80 && Math.random() < 0.1) {
                        tiles[idx] = IDS.LAVA;
                    }
                } else {
                    if (y == h) {
                        if (isSnow) tiles[idx] = IDS.SNOW;
                        else tiles[idx] = isDesert ? IDS.SAND : IDS.GRASS;
                    }
                    else if (y < h + 10) {
                        if (isSnow) tiles[idx] = IDS.SNOW;
                        else tiles[idx] = isDesert ? IDS.SAND : IDS.DIRT;
                        // 先寫成泥土再抽黏土。這格還是空氣時抽，黏土永遠生不出來。
                        if (tiles[idx] === IDS.DIRT && Math.random() < 0.05) tiles[idx] = IDS.CLAY;
                    }
                    else {
                        tiles[idx] = IDS.STONE; walls[idx] = IDS.STONE;
                        if (noise(x*0.1, y*0.1, 50) > 0.6) tiles[idx] = IDS.SAND;
                        if (isSnow && Math.random() < 0.1) tiles[idx] = IDS.ICE;

                        // 矿石和宝石生成（避免冲突：先检查宝石，再检查普通矿石）
                        // 宝石优先级更高（更稀有），如果生成宝石就不生成普通矿石
                        let hasGem = false;
                        if (y > CHUNK_H * 0.5) { // 深度 50% 以下
                            let gemRand = Math.random();
                            if (gemRand < 0.004) {
                                tiles[idx] = IDS.RUBY_ORE;
                                hasGem = true;
                            } else if (gemRand < 0.008) {
                                tiles[idx] = IDS.SAPPHIRE_ORE;
                                hasGem = true;
                            } else if (gemRand < 0.012) {
                                tiles[idx] = IDS.EMERALD_ORE;
                                hasGem = true;
                            }
                        }
                        
                        // 如果没有生成宝石，再检查钻石和普通矿石
                        if (!hasGem) {
                            if (y > CHUNK_H * 0.7 && Math.random() < 0.005) {
                                tiles[idx] = IDS.DIAMOND_ORE;
                            } else {
                        let oreN = Math.random();
                        if(oreN > 0.98) tiles[idx] = IDS.GOLD_ORE;
                        else if(oreN > 0.96) tiles[idx] = IDS.IRON_ORE;
                        else if(oreN > 0.94) tiles[idx] = IDS.COAL_ORE;
                            }
                        }
                    }
                }
            }
            
        }
    }

    WG.carveCaves(heights);
    WG.decorateSurface(heights);

    // 陶罐要等下面那格寫完。由上往下填的時候，下面還是空氣。
    for (let x = 0; x < CHUNK_W; x++) {
        let h = heights[x];
        for (let y = h + 16; y < CHUNK_H - 1; y++) {
            let idx = y * CHUNK_W + x;
            if (tiles[idx] !== IDS.AIR) continue;
            let below = tiles[(y + 1) * CHUNK_W + x];
            if ((below === IDS.STONE || below === IDS.DIRT || below === IDS.WOOD_PLATFORM) && Math.random() < 0.015) {
                tiles[idx] = IDS.POT;
            }
        }
    }
    
    mobs = []; drops = [];
    for (let x = 0; x < CHUNK_W; x++) {
        let isDesert = noise(x * 0.02, 99, 99) > 0;
        let isSnow = x > CHUNK_W * 0.75;
        let h = heights[x];
        let groundIdx = h * CHUNK_W + x;
        if (!isDesert && !isSnow && x > 5 && x < CHUNK_W - 5 && x % 5 === 0 && Math.random() < 0.5) {
            if(tiles[groundIdx] === IDS.GRASS) {
                let treeH = 4 + Math.floor(Math.random() * 4);
                for(let i=1; i<=treeH; i++) { let ti = (h-i)*CHUNK_W + x; tiles[ti] = IDS.WOOD; walls[ti] = IDS.AIR; }
                let topY = h - treeH;
                for(let ly = -3; ly <= 1; ly++) for(let lx = -3; lx <= 3; lx++) { 
                    if (lx*lx + ly*ly <= 7) { 
                        let worldX = x + lx, worldY = topY + ly;
                        if(worldX >= 0 && worldX < CHUNK_W && worldY >= 0 && worldY < CHUNK_H) {
                            let tidx = worldY * CHUNK_W + worldX;
                            if(tiles[tidx] === IDS.AIR) tiles[tidx] = IDS.LEAVES;
                        }
                    }
                }
            }
        }
        // 地表長花草（大幅增加密度：每3格检查一次，高概率生成，避免覆盖已有花朵）
        if (x % 3 === 0 && tiles[groundIdx] === IDS.GRASS && h > 0) {
            let aboveIdx = (h-1) * CHUNK_W + x;
            let aboveId = tiles[aboveIdx];
            // 检查上方是否是空气或已有花朵（避免覆盖）
            let isFlower = (aboveId === IDS.FLOWER || aboveId === IDS.DAYBLOOM || aboveId === IDS.MOONGLOW);
            if (aboveId === IDS.AIR && !isFlower && Math.random() < 0.8) {
                let rand = Math.random();
                if (rand < 0.15) setTile(x, h-1, IDS.DAYBLOOM); // 太陽花 15%
                else if (rand < 0.30) setTile(x, h-1, IDS.MOONGLOW); // 月光草 15%
                else if (rand < 0.50) setTile(x, h-1, IDS.FLOWER); // 普通花 20%
            }
        }
        
        if (x % 20 === 0 && Math.abs(x - CHUNK_W / 2) > 45 && Math.random() < 0.2 && tiles[groundIdx] === IDS.GRASS) { // 調低初始生成機率：50% -> 20%
            // 樹幹裡不要生史萊姆。出生那格不是空氣就跳過。
            let spawnTy = h - 2;
            if (spawnTy >= 0 && tiles[spawnTy * CHUNK_W + x] === IDS.AIR) {
                spawnMob(x * TILE_SIZE, spawnTy * TILE_SIZE, 'slime');
            }
        }
        
        // 在地下的洞穴中随机生成探索宝箱
        if (x % 30 === 0 && Math.random() < 0.3) {
            for (let y = h + 10; y < CHUNK_H - 80; y++) {  // 调整宝箱生成范围
                let idx = y * CHUNK_W + x;
                let belowIdx = (y + 1) * CHUNK_W + x;
                // 在洞穴中，地面上生成宝箱
                if (tiles[idx] === IDS.AIR && tiles[belowIdx] === IDS.STONE && Math.random() < 0.1) {
                    tiles[idx] = IDS.LOOT_CHEST;
                    break;
                }
            }
        }
    }
    
    // --- 在洞穴中生成蜘蛛網 (在生成完地形後) ---
    for (let x = 0; x < CHUNK_W; x++) {
        for (let y = 0; y < CHUNK_H; y++) {
            let idx = y * CHUNK_W + x;
            if (tiles[idx] === IDS.AIR && walls[idx] === IDS.STONE) { // 背景是石牆的空地
                // 檢查周圍是否有方塊 (蜘蛛網喜歡黏在牆角)
                let hasSupport = false;
                if (getBlock(x-1, y).solid || getBlock(x+1, y).solid || getBlock(x, y-1).solid || getBlock(x, y+1).solid) {
                    hasSupport = true;
                }
                if (hasSupport && Math.random() < 0.02) {
                    tiles[idx] = IDS.COBWEB;
                }
            }
        }
    }
    
    // 地形填完才長叢林、腐化和天空島。先長會被地表以上的空氣清掉。
    generateJungle(); // 先生成叢林（避免腐化之地覆盖丛林）
    generateCorruption(); // 生成腐化之地（会检查并避免与丛林重叠）
    generateSkyIslands(); // 生成天空岛
    WG.report = WG.buildUnderground(heights); WG2.report = WG2.grow(); // 最後放，才不會被叢林和裂隙挖掉

    // 出生點不要卡在樹裡。人站得下的空氣才停。
    let originX = Math.floor(CHUNK_W / 2);
    let placedSpawn = false;
    for (let dx = 0; dx <= 40 && !placedSpawn; dx++) {
        let dirs = dx === 0 ? [0] : [1, -1];
        for (let dir of dirs) {
            let x = originX + dx * dir;
            if (x < 1 || x >= CHUNK_W - 1) continue;
            let sy = heights[x];
            let ground = BLOCKS[tiles[sy * CHUNK_W + x]];
            if (!ground || !ground.solid) continue;
            let spawnY = sy * TILE_SIZE - player.h;
            if (spawnY < 0) continue;
            let topTile = Math.floor(spawnY / TILE_SIZE);
            let botTile = Math.floor((spawnY + player.h - 1) / TILE_SIZE);
            let clear = true;
            for (let ty = topTile; ty <= botTile; ty++) {
                if (tiles[ty * CHUNK_W + x] !== IDS.AIR) clear = false;
            }
            if (!clear) continue;
            player.x = x * TILE_SIZE;
            player.y = spawnY;
            placedSpawn = true;
            break;
        }
    }
    if (!placedSpawn) {
        player.x = originX * TILE_SIZE;
        player.y = (heights[originX] - 5) * TILE_SIZE;
    }
    spawnPoint.x = player.x; spawnPoint.y = player.y;
    
    startGame();
}

function initClouds() {
    clouds = [];
    let worldPixelWidth = CHUNK_W * TILE_SIZE; 
    for(let i=0; i<40; i++) { 
        clouds.push({ x: Math.random() * worldPixelWidth, y: Math.random() * (CHUNK_H * TILE_SIZE * 0.5), w: 80 + Math.random() * 100, s: 0.2 + Math.random() * 0.3 });
    }
}

function startGame() {
    initTextures();
    ART.init(); // 圖示與方塊換成同一種像素風
    fullLightUpdate();
    snapCamera();
    AMAP.init();
    
    updateUI();
    updateHealthUI();
    const craftTitle = document.querySelector('#crafting-menu h3');
    if(craftTitle) craftTitle.innerText = "合成製作";
    document.getElementById('loading').style.display = 'none';
    // 根據主體遊戲選角初始化玩家視覺圖片（GIF / PNG）
    initPlayerSprite();
    requestAnimationFrame(loop);
}

// ==========================================
// 冒險模式存檔版本管理（只針對 terraria_save）
// ==========================================
//
// 維護備註：
// - 此處的「存檔版本」僅用於冒險模式自己的世界存檔：localStorage['terraria_save']。
// - 不得與主體遊戲的 SaveCode / SCHEMA_VERSION / SALT 混用或共用欄位。
// - 原則：
//   1) 只在這裡與 loadGame / saveGame 中調整冒險模式的欄位結構。
//   2) 任何新欄位一律以「補預設值」方式相容舊存檔，不覆蓋已存在且有效的資料。
//   3) 不改動既有欄位名稱，不刪除玩家資料欄位（除非有嚴重 bug 且有明確遷移邏輯）。
//   4) 若未來需要提升版本，請：
//      - 將 ADVENTURE_SAVE_SCHEMA_VERSION 提升為下一個整數（例如 2）。
//      - 在 upgradeAdventureSaveIfNeeded 中加入「從舊版升級到新版」的補值邏輯。
//      - 保持舊版本存檔可讀：舊檔只會缺少新欄位，但不會無法載入。
//
// 與主體 SaveCode 的關係：
// - 主體遊戲的 SaveCode（js/save_code.js）並不會讀寫 'terraria_save'。
// - 冒險模式的 AdventureSaveCode（js/modes/adventure/adventure_save_code.js）只會封裝 terraria_save 的 JSON 字串。
// - 因此本處版本號與結構調整，只影響冒險模式本身，不會破壞主體遊戲的引繼碼系統。
var ADVENTURE_SAVE_SCHEMA_VERSION = 3; // v3 是大改版：地底整個重做，舊世界沒有新內容，讀到舊檔就開新世界（作者 2026-12-23 同意）

// v2：地圖三張大表改存「連續幾格一樣」再轉成字串。舊寫法一格一個數字，一份存檔就佔掉瀏覽器空間的 75%，那是跟主遊戲共用的。
// 讀取兩種都認得，舊存檔和舊引繼碼照樣能用。
// 'rle:' 編號一個位元組；地圖裡出現 255 以上的編號才改用 'rl2:'（兩個位元組）。沒用到新編號的存檔跟以前一模一樣
function packCells(a) {
    let wide = false; for (let i = 0; i < a.length; i++) if (a[i] > 255) { wide = true; break; }
    const out = [];
    for (let i = 0; i < a.length;) { const v = a[i]; let n = 1; while (i + n < a.length && a[i + n] === v) n++; i += n; out.push(v & 255); if (wide) out.push(v >> 8); while (n > 127) { out.push((n & 127) | 128); n = Math.floor(n / 128); } out.push(n); }
    const b = new Uint8Array(out); let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return (wide ? 'rl2:' : 'rle:') + btoa(s);
}
// 格數對不上就回傳 null，由讀檔那邊當成壞檔
function unpackCells(v) {
    const size = CHUNK_W * CHUNK_H;
    if (Array.isArray(v)) return v.length === size ? new Uint16Array(v) : null;
    const kind = typeof v === 'string' ? v.slice(0, 4) : ''; if (kind !== 'rle:' && kind !== 'rl2:') return null;
    const wide = kind === 'rl2:', s = atob(v.slice(4)), out = new Uint16Array(size); let p = 0, i = 0;
    while (i < s.length) { let id = s.charCodeAt(i++); if (wide) { if (i >= s.length) return null; id += s.charCodeAt(i++) * 256; } let n = 0, m = 1, c; do { if (i >= s.length) return null; c = s.charCodeAt(i++); n += (c & 127) * m; m *= 128; } while (c & 128); if (p + n > size) return null; out.fill(id, p, p + n); p += n; }
    return p === size ? out : null;
}

function upgradeAdventureSaveIfNeeded(raw) {
    // 容錯：若 raw 為 null/非物件，直接原樣返回，後續 loadGame 會拋錯並要求重置世界
    if (!raw || typeof raw !== 'object') return raw;
    var v = (typeof raw.version === 'number') ? raw.version : 0;

    // v0 → v1：
    // - 早期存檔沒有 version 欄位，欄位結構由 loadGame 內的「確保新屬性存在」邏輯處理。
    // - 目前 v1 不新增強制欄位，只是標記 version，為未來擴充預留升級管線。
    if (v < 1) {
        // 未來若新增欄位，請在這裡針對 raw.* 補齊預設值，
        // 範例（僅示意）：
        //   if (!raw.someNewField) raw.someNewField = { ...預設值... };
        v = 1;
    }

    // v1 → v2：只換地圖的寫法，內容一樣，unpackCells 兩種都讀得懂，這裡不用補值。
    raw.version = ADVENTURE_SAVE_SCHEMA_VERSION;
    return raw;
}

function currentBoss() {
    return BOSS.save();
}
// 自動存檔：每 3 分鐘、離開冒險、切走分頁時各存一次。存檔讀壞了就停用，免得新世界把原檔蓋掉。
const AUTOSAVE_MS = 180000;
let autoSaveOff = false;
let lastSaveAt = Date.now();
let quietSave = false;
function autoSave() {
    if (autoSaveOff || player.hp <= 0) return false;
    quietSave = true;
    try { saveGame(); } finally { quietSave = false; }
    return true;
}
function autoSaveTick() { if (Date.now() - lastSaveAt >= AUTOSAVE_MS) autoSave(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && Date.now() - lastSaveAt > 15000) autoSave(); });
window.adventureAutoSave = autoSave;
function saveGame() {
    lastSaveAt = Date.now();
    const data = { 
        // 冒險模式存檔版本（僅限 terraria_save）
        version: ADVENTURE_SAVE_SCHEMA_VERSION,
        player: player, 
        gameTime: gameTime, 
        spawnPoint: spawnPoint, 
        tiles: packCells(tiles), 
        walls: packCells(walls),
        chestData: chestData,  // 保存宝箱数据
        // --- 新增 ---
        tileColors: packCells(tileColors),
        signData: signData,
        teleporters: teleporters, // 保存傳送門數據
        buffs: player.buffs, // 保存Buff狀態
        fishing: player.fishing, // 保存釣魚狀態
        pet: player.pet, // 保存寵物狀態
        boss: currentBoss(),
        prog: PROG, // 目標、成就、統計、村民、天氣
        map: AMAP.save() // 探索過的地圖（新欄位，舊檔沒有就從零開始）
    };
    try { 
        localStorage.setItem('terraria_save', JSON.stringify(data)); 
        if (!quietSave) autoSaveOff = false; // 玩家自己按 F2 存成功，自動存檔就恢復
        const msg = document.getElementById('save-msg'); 
        msg.textContent = quietSave ? '已自動存檔' : '已存檔';
        msg.className = quietSave ? 'quiet' : '';
        msg.style.display = 'block'; 
        setTimeout(() => msg.style.display = 'none', 1500); 
    } catch(e) { 
        if (quietSave) { // 自動存檔失敗不要跳視窗打斷遊戲，改用畫面上的字說一次
            autoSaveOff = true;
            spawnFloatText(player.x + 10, player.y - 20, "自動存檔失敗，請按 F2", "#ff5252");
            return;
        }
        alert("存檔失敗");
        releaseAfterDialog();
    }
}
// 讀不出來的存檔會留著不動。要跟玩家說，不然他以為新世界有在自動存。
function tellBadSave() {
    const msg = document.getElementById('save-msg'); if (!msg) return;
    msg.textContent = '舊存檔讀不出來，自動存檔已停用。按 F2 會改存這個新世界';
    msg.className = 'quiet'; msg.style.display = 'block'; setTimeout(() => msg.style.display = 'none', 12000);
}
function loadGame() {
    const json = localStorage.getItem('terraria_save');
    if (!json) return false;
    try {
        let data = JSON.parse(json);
        const oldVersion = data && typeof data.version === 'number' ? data.version : 0;
        // 冒險模式存檔版本升級：只在本地物件上補欄位與 version，維持向下相容
        data = upgradeAdventureSaveIfNeeded(data);
        const savedTiles = unpackCells(data.tiles);
        if (!savedTiles) throw new Error("Save corrupted");
        // 驗證玩家數據是否存在且為對象
        if (oldVersion < 3) { console.info('冒險大改版：舊世界不沿用'); setTimeout(() => toast('冒險模式大改版', '這是全新的世界。按 J 看目標，按 I 看背包'), 1500); return false; }
        if (!data.player || typeof data.player !== 'object') {
            throw new Error("Player data corrupted");
        }
        player = data.player;
        
        // 確保新屬性存在（向後兼容）
        if (player.coins === undefined) player.coins = 0;
        if (player.defense === undefined) player.defense = 0;
        if (!player.equip) player.equip = { head: 0 };
        if (player.maxMana === undefined) player.maxMana = 20;
        if (player.mana === undefined) player.mana = player.maxMana;
        if (player.manaTimer === undefined) player.manaTimer = 0;
        if (player.jumpCount === undefined) player.jumpCount = 0;
        if (player.maxJumps === undefined) player.maxJumps = 1;
        if (player.jumpKeyHeld === undefined) player.jumpKeyHeld = false;
        if (player.hook === undefined) player.hook = { active: false, x: 0, y: 0, vx: 0, vy: 0, state: 0 };
        if (player.wKeyLocked === undefined) player.wKeyLocked = false;
        if (!player.buffs) player.buffs = { wellFed: 0, swiftness: 0, shine: 0 };
        if (!player.fishing) player.fishing = { active: false, x: 0, y: 0, vx: 0, vy: 0, biteTimer: 0, inWater: false, catchWindow: 0 };
        if (!player.pet) player.pet = { active: false, x: 0, y: 0, type: null };
        
        // 確保背包大小不超過20格（載入存檔時）
        if (player.inventory && Array.isArray(player.inventory)) {
            // 限制背包大小為20格
            if (player.hotbarSlot >= HOTBAR_SLOTS) player.hotbarSlot = 0;
            if (player.inventory.length > MAX_INVENTORY_SLOTS) {
                player.inventory = player.inventory.slice(0, MAX_INVENTORY_SLOTS);
            } else if (player.inventory.length < MAX_INVENTORY_SLOTS) {
                // 如果少於20格，補齊到20格
                while (player.inventory.length < MAX_INVENTORY_SLOTS) {
                    player.inventory.push({id: IDS.AIR, count: 0});
                }
            }
            
            // 確保所有物品的耐久度正確初始化
            player.inventory.forEach(item => {
                if (!item || typeof item !== 'object') return;
                // 驗證物品ID是否有效
                if (item.id === undefined || item.id === null || !BLOCKS[item.id]) {
                    item.id = IDS.AIR;
                    item.count = 0;
                    item.durability = undefined;
                    return;
                }
                // 確保數量不會是負數
                if (item.count === undefined || item.count === null || item.count < 0) {
                    item.count = 0;
                }
                // 如果數量為0，清空物品
                if (item.count === 0 && item.id !== IDS.AIR) {
                    item.id = IDS.AIR;
                    item.durability = undefined;
                }
                if (item && item.id !== IDS.AIR && BLOCKS[item.id] && BLOCKS[item.id].durability) {
                    // 如果物品有耐久度定義但當前物品沒有耐久度值，初始化為最大值
                    if (item.durability === undefined || item.durability === null) {
                        item.durability = BLOCKS[item.id].durability;
                    }
                    // 確保耐久度不超過最大值
                    if (item.durability > BLOCKS[item.id].durability) {
                        item.durability = BLOCKS[item.id].durability;
                    }
                } else if (item && (!BLOCKS[item.id] || !BLOCKS[item.id].durability)) {
                    // 如果物品沒有耐久度定義，清除耐久度屬性
                    item.durability = undefined;
                }
            });
        } else {
            // 如果背包不存在或不是數組，初始化為20格
            player.inventory = Array(MAX_INVENTORY_SLOTS).fill(null).map(() => ({id: IDS.AIR, count: 0}));
        }
        
        // 驗證其他關鍵數據
        if (typeof data.gameTime !== 'number' || data.gameTime < 0) {
            data.gameTime = 0;
        }
        gameTime = data.gameTime; 
        
        if (!data.spawnPoint || typeof data.spawnPoint !== 'object' || 
            typeof data.spawnPoint.x !== 'number' || typeof data.spawnPoint.y !== 'number') {
            data.spawnPoint = { x: CHUNK_W * TILE_SIZE / 2, y: 50 };
        }
        spawnPoint = data.spawnPoint;
        
        tiles = savedTiles;
        walls = unpackCells(data.walls) || new Uint16Array(CHUNK_W * CHUNK_H); // 牆壞了就當作沒有牆
        chestData = data.chestData || {};  // 加载宝箱数据，如果没有则初始化为空对象
        
        // --- 新增 ---
        tileColors = unpackCells(data.tileColors) || new Uint8Array(CHUNK_W * CHUNK_H); // 舊存檔兼容
        
        signData = data.signData || {};
        teleporters = data.teleporters || []; // 載入傳送門數據
        
        // 確保teleporters是數組且每個元素有必要的屬性
        if (!Array.isArray(teleporters)) teleporters = [];
        teleporters = teleporters.filter(t => t && t.x !== undefined && t.y !== undefined && t.name);
        
        if (data.buffs) {
            player.buffs = data.buffs;
            // 確保新Buff存在
            if (player.buffs.swiftness === undefined) player.buffs.swiftness = 0;
            if (player.buffs.shine === undefined) player.buffs.shine = 0;
        }
        if (data.fishing) {
            player.fishing = data.fishing;
            // 確保釣魚狀態屬性完整
            if (!player.fishing.biteTimer) player.fishing.biteTimer = 0;
            if (!player.fishing.catchWindow) player.fishing.catchWindow = 0;
            if (player.fishing.inWater === undefined) player.fishing.inWater = false;
        }
        if (data.pet) {
            player.pet = data.pet;
            // 確保寵物狀態屬性完整
            if (player.pet.active === undefined) player.pet.active = false;
            if (!player.pet.x) player.pet.x = 0;
            if (!player.pet.y) player.pet.y = 0;
        }
        
        // 確保chestData是對象且每個箱子數據格式正確
        if (typeof chestData !== 'object' || chestData === null) chestData = {};
        for (let key in chestData) {
            if (!Array.isArray(chestData[key])) {
                chestData[key] = Array(CHEST_SLOTS).fill().map(() => ({ id: IDS.AIR, count: 0 }));
            } else {
                // 確保每個箱子槽位格式正確（包含耐久度處理）
                chestData[key] = chestData[key].map(item => {
                    if (!item || typeof item !== 'object') return { id: IDS.AIR, count: 0 };
                    if (item.id === undefined || item.id === null) item.id = IDS.AIR;
                    // 驗證物品ID是否有效
                    if (!BLOCKS[item.id]) {
                        item.id = IDS.AIR;
                        item.count = 0;
                        item.durability = undefined;
                        return item;
                    }
                    if (item.count === undefined || item.count === null || item.count < 0) {
                        item.count = 0;
                    }
                    // 如果數量為0，清空物品
                    if (item.count === 0 && item.id !== IDS.AIR) {
                        item.id = IDS.AIR;
                        item.durability = undefined;
                        return item;
                    }
                    // 確保耐久度正確初始化
                    if (item.id !== IDS.AIR && BLOCKS[item.id] && BLOCKS[item.id].durability) {
                        if (item.durability === undefined || item.durability === null) {
                            item.durability = BLOCKS[item.id].durability;
                        }
                        if (item.durability > BLOCKS[item.id].durability) {
                            item.durability = BLOCKS[item.id].durability;
                        }
                    } else {
                        item.durability = undefined;
                    }
                    return item;
                });
                // 確保箱子有10個槽位
                while (chestData[key].length < CHEST_SLOTS) {
                    chestData[key].push({ id: IDS.AIR, count: 0 });
                }
                if (chestData[key].length > CHEST_SLOTS) {
                    chestData[key] = chestData[key].slice(0, CHEST_SLOTS);
                }
            }
        }
        
        initClouds();
        loadProg(data.prog); ensureGear();
        BOSS.restore(data.boss);
        AMAP.load(data.map);
        WG2.report = WG2.grow(); // 舊世界補上第二批的地形，只動沒看過的地方
        startGame(); 
        return true;
    } catch(e) { 
        console.warn("Load failed", e);
        autoSaveOff = true;
        setTimeout(tellBadSave, 1500);
        return false; 
    }
}
function resetGame() {
    let ok = confirm("確定要刪除存檔?");
    releaseAfterDialog();
    if (ok) { autoSaveOff = true; localStorage.removeItem('terraria_save'); location.reload(); }
}
