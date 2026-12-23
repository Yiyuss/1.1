// ==========================================
// 8. 交互 (Interaction)
// ==========================================
function getTile(x, y) { if(x<0||x>=CHUNK_W||y<0||y>=CHUNK_H) return IDS.BEDROCK; return tiles[y*CHUNK_W+x]; }
// 地圖外的格子讀不到。直接拿編號去對，油漆和錘子會被扣掉。
function cursorInsideMap(tx, ty) {
    return tx >= 0 && ty >= 0 && tx < CHUNK_W && ty < CHUNK_H;
}
function getBlock(x, y) { return BLOCKS[getTile(x, y)] || BLOCKS[IDS.AIR]; }
function setTile(x, y, id) { 
    if(x<0||x>=CHUNK_W||y<0||y>=CHUNK_H) return; 
    tiles[y*CHUNK_W+x] = id;
    if (id === IDS.AIR) clearPaintIfBare(x, y); 
    // 完全按照备份文件的方式：如果放置的是光源，设置lightMap为1.0
    if(BLOCKS[id] && BLOCKS[id].light > 0) lightMap[y*CHUNK_W+x] = 1.0; 
    // 无论放置什么方块，都将周围区域加入lightQueue并传播光照（参考备份）
    // 这样当移除方块时，周围的光照会自动重新传播，不会有黑色残留
    for(let i=-3; i<=3; i++) {
        for(let j=-3; j<=3; j++) {
            let nx = x + i;
            let ny = y + j;
            // 确保在边界内
            if (nx >= 0 && nx < CHUNK_W && ny >= 0 && ny < CHUNK_H) {
                let nIdx = ny * CHUNK_W + nx;
                // 限制lightQueue大小
                if (lightQueue.length < 50000) {
                    lightQueue.push(nIdx);
                }
            }
        }
    }
    propagateLight();
}
function setWall(x, y, id) {
    if(x<0||x>=CHUNK_W||y<0||y>=CHUNK_H) return; 
    walls[y*CHUNK_W+x] = id;
    if (id === IDS.AIR) clearPaintIfBare(x, y);
}

// 油漆只留在還有方塊或牆的格子。兩邊都空了還留著，下一塊會白拿這個顏色。
function clearPaintIfBare(x, y) {
    if (x < 0 || x >= CHUNK_W || y < 0 || y >= CHUNK_H) return;
    let idx = y * CHUNK_W + x;
    if (tiles[idx] === IDS.AIR && walls[idx] === IDS.AIR) tileColors[idx] = 0;
}
// 油漆要跟著水走。水一流走，顏色留在空格上，下一輪就清掉。
function carryPaint(fromIdx, toIdx) {
    if (!tileColors[fromIdx] || tileColors[toIdx]) return;
    tileColors[toIdx] = tileColors[fromIdx];
}

// 用身體中間算距離。左上角會讓右邊和腳邊差一格。
function playerCenterTx() {
    return Math.floor((player.x + player.w / 2) / TILE_SIZE);
}
function playerCenterTy() {
    return Math.floor((player.y + player.h / 2) / TILE_SIZE);
}

function isNearStation(stationID) {
    let px = playerCenterTx(); let py = playerCenterTy();
    for(let y = py - 2; y <= py + 2; y++) for(let x = px - 2; x <= px + 2; x++) if(getTile(x, y) === stationID) return true;
    return false;
}

// 這下沒補到、沒換上。告示牌、墓碑、床自己有右鍵，不要擋掉。
// 魔力不夠就不要空轉。按住時每幀都說，字會疊成一堆。
function sayNeedMana() {
    if (frameCount - manaMsgFrame < 30) return;
    manaMsgFrame = frameCount;
    spawnFloatText(player.x, player.y, "魔力不足!", "#2979ff");
}
function failedUseLeavesTile(tileId) {
    return tileId === IDS.SIGN || tileId === IDS.TOMBSTONE || tileId === IDS.BED;
}
// 右鍵真的會吃、會放、會用的東西。劍和鎬右鍵本來就沒有作用，遠近都不要唸。
function rightClickAims(item) {
    if (!item || !(item.count > 0) || !BLOCKS[item.id]) return false;
    let def = BLOCKS[item.id];
    let id = item.id;
    if (def.consumable || def.isArmor || def.isWall || def.value > 0 || def.isPetItem) return true;
    if (id === IDS.HOE || id === IDS.PAINT_BRUSH) return true;
    if (id === IDS.WOOD_PICK || id === IDS.STONE_PICK || id === IDS.IRON_PICK || id === IDS.GOLD_PICK || id === IDS.DIAMOND_PICK
        || id === IDS.WOOD_SWORD || id === IDS.STONE_SWORD || id === IDS.IRON_SWORD || id === IDS.GOLD_SWORD || id === IDS.DIAMOND_SWORD
        || id === IDS.SAPPHIRE || id === IDS.EMERALD || id === IDS.ARROW || id === IDS.EYE_SUMMON || (bagOnly(id) && !def.slot)
        || id === IDS.GRAPPLING_HOOK || id === IDS.BOOMERANG || id === IDS.BLADE_OF_GRASS || id === IDS.WOOD_BOW
        || def.toolSpeed || def.durability || def.isNet || def.isPaint || def.passive
        || def.isTool || def.isBow || def.isMagic || def.isFishingRod) return false;
    return true;
}

function updateInteraction() {
    // 箱子和商人打開以後走遠，介面還開著，人可以在別的地方繼續拿。
    closeChestIfFar();
    closeMerchantIfFar();
    mouse.worldX = camera.x + mouse.x;
    mouse.worldY = camera.y + mouse.y;
    let handItem = player.inventory[player.hotbarSlot];
    let handDef = handItem ? BLOCKS[handItem.id] : null;
    
    // 計算滑鼠指向的方塊座標（左右鍵都需要）
    let tx = Math.floor(mouse.worldX / TILE_SIZE);
    let ty = Math.floor(mouse.worldY / TILE_SIZE);
    let dx = (player.x + player.w / 2) - (tx * TILE_SIZE + TILE_SIZE / 2);
    let dy = (player.y + player.h / 2) - (ty * TILE_SIZE + TILE_SIZE / 2);
    let inRange = Math.sqrt(dx * dx + dy * dy) < MINING_RANGE * TILE_SIZE;
    
    // 左鍵：攻擊與挖掘（不處理任何互動 UI）
    if (mouse.left) {
        // --- 召喚 BOSS 邏輯 ---
        if (handItem && handItem.count > 0 && (handItem.id === IDS.EYE_SUMMON || (handDef && handDef.summon))) {
            BOSS.use(handItem); mouse.left = false; return;
        }

        if (handDef && handDef.gun && handItem.count > 0) { useGun(handItem, handDef); return; } // 第二批的遠程武器
        // 1. 星怒 (Starfury)
        if (handItem && handItem.id === IDS.STARFURY) {
            if (player.mana >= 8) { // 消耗 8
                // 點一下也要射得出。冷卻從這一發算起，間隔仍是 30 幀。
                if (frameCount - starShotFrame >= 30) {
                    starShotFrame = frameCount;
                    player.mana -= 8;
                    if (player.mana < 0) player.mana = 0; // 防止魔力变成负数
                    updateHealthUI();
                    
                    // 消耗星怒耐久度
                    if (consumeDurability(handItem, 1)) {
                        updateUI();
                        mouse.left = false;
                    }
                    
                    let sx = mouse.worldX + (Math.random()-0.5)*150;
                    let sy = camera.y - 50; 
                    let angle = Math.atan2(mouse.worldY - sy, mouse.worldX - sx);
                    let svx = Math.cos(angle) * 14;
                    let svy = Math.sin(angle) * 14;
                    // 出生在石頭裡會立刻消失。沿著準星走到第一格空氣。整段都是石頭就從人身上射出。
                    let birthTx = Math.floor(sx / TILE_SIZE);
                    let birthTy = Math.floor(sy / TILE_SIZE);
                    let birthInside = birthTx >= 0 && birthTx < CHUNK_W && birthTy >= 0 && birthTy < CHUNK_H;
                    let birthDef = birthInside ? BLOCKS[getTile(birthTx, birthTy)] : null;
                    if (birthDef && birthDef.solid) {
                        let foundAir = false;
                        for (let step = 0; step < 100; step++) {
                            let toMx = mouse.worldX - sx;
                            let toMy = mouse.worldY - sy;
                            if (toMx * svx + toMy * svy <= 0) break;
                            sx += svx;
                            sy += svy;
                            let tx = Math.floor(sx / TILE_SIZE);
                            let ty = Math.floor(sy / TILE_SIZE);
                            if (tx < 0 || tx >= CHUNK_W || ty < 0 || ty >= CHUNK_H) break;
                            let def = BLOCKS[getTile(tx, ty)];
                            if (!def || !def.solid) { foundAir = true; break; }
                        }
                        if (!foundAir) {
                            sx = player.x + player.w / 2;
                            sy = player.y + player.h / 2;
                            angle = Math.atan2(mouse.worldY - sy, mouse.worldX - sx);
                            svx = Math.cos(angle) * 14;
                            svy = Math.sin(angle) * 14;
                        }
                    }
                    projectiles.push({ 
                        x:sx, y:sy, 
                        vx:svx, vy:svy, 
                        damage:15, type:'star', color:'#ff4081', angle:angle 
                    });
                    playSound('shoot');
                }
            } else sayNeedMana();
            return; // 星怒不挖地
        }
        // 2. 魔法法杖 (Magic Staff)
        else if (handItem && handItem.id === IDS.MAGIC_STAFF) {
            if (player.mana >= 5) { // 消耗 5
                // 點一下也要射得出。冷卻從這一發算起，間隔仍是 20 幀。
                if (frameCount - staffShotFrame >= 20) {
                    staffShotFrame = frameCount;
                    player.mana -= 5; // 扣除魔力
                    if (player.mana < 0) player.mana = 0; // 防止魔力变成负数
                    updateHealthUI(); // 更新 UI
                    
                    // 消耗魔法法杖耐久度
                    if (consumeDurability(handItem, 1)) {
                        updateUI();
                        mouse.left = false;
                    }
                    
                    let angle = Math.atan2(mouse.worldY - (player.y+20), mouse.worldX - (player.x+10));
                    projectiles.push({ 
                        x:player.x+10, y:player.y+20, 
                        vx:Math.cos(angle)*8, vy:Math.sin(angle)*8, 
                        damage:6, type:'magic', color:'#e040fb', angle:angle 
                    });
                    playSound('shoot');
                }
            } else sayNeedMana();
            return; // 法杖不挖地
        }
        // 弓箭射擊
        else if (handItem && handDef && handDef.isBow) {
            let arrowIdx = player.inventory.findIndex(i => i.id === IDS.ARROW && i.count > 0);
            if (arrowIdx !== -1) {
                // 消耗弓耐久度
                if (consumeDurability(handItem, 1)) {
                    updateUI();
                    mouse.left = false;
                }
                
                let angle = Math.atan2(mouse.worldY - (player.y + 20), mouse.worldX - (player.x + 10));
                projectiles.push({
                    x: player.x + 10,
                    y: player.y + 20,
                    vx: Math.cos(angle) * 12,
                    vy: Math.sin(angle) * 12,
                    damage: handDef.damage,
                    type: 'arrow',
                    angle: angle
                });
                player.inventory[arrowIdx].count--;
                // 如果箭矢数量为0，清空槽位
                if (player.inventory[arrowIdx].count <= 0) {
                    player.inventory[arrowIdx].id = IDS.AIR;
                    player.inventory[arrowIdx].count = 0;
                }
                playSound('shoot');
                updateUI();
                mouse.left = false;
            } else {
                // 沒有箭就不要空轉。點了弓沒有射出，也沒說要箭。
                spawnFloatText(player.x, player.y, "沒有箭!", "#ff5252");
                mouse.left = false;
            }
            return; // 弓不近戰也不挖地
        }

        // 專用左鍵不走近戰：鉤爪、釣竿、迴旋鏢、捕蟲網、錘子有自己的左鍵
        let ownLeftClick = handItem && (handItem.id === IDS.GRAPPLING_HOOK || handItem.id === IDS.BOOMERANG || handItem.id === IDS.HAMMER || (handDef && (handDef.isFishingRod || handDef.isNet)));
        if (!ownLeftClick) {
        // 近戰攻擊 (修復了重複變數的問題)
        let range = (handDef && handDef.range) ? handDef.range : 60;
        for (let i = mobs.length - 1; i >= 0; i--) {
            let m = mobs[i];
            if (!mobCanBeHurt(m)) continue;
            let dist = m.boss ? distToRect(player.x + 10, player.y + 19, m) : Math.sqrt(Math.pow(player.x - m.x, 2) + Math.pow(player.y - m.y, 2));
            if (dist < range && mouse.worldX > m.x - 20 && mouse.worldX < m.x + m.w + 20 && mouse.worldY > m.y - 20 && mouse.worldY < m.y + m.h + 20) {
                if (!BOSS.swingOk(m)) return;
                m.vx = (player.x < m.x ? 5 : -5);
                m.vy = -3;
                let dmg = Math.round(((handDef && handDef.damage) ? handDef.damage : 1) * gearMelee());
                m.hp -= dmg; if (handDef && handDef.chill) m.chill = handDef.chill;
                if (handDef && handDef.vamp && player.hp < player.maxHp && Math.random() < handDef.vamp) { player.hp++; updateHealthUI(); spawnFloatText(player.x, player.y, '♥', '#ff5252'); }
                
                // --- 加入這行：怪物受傷飄黃字 ---
                if (dmg && !isNaN(dmg)) {
                    spawnFloatText(m.x + m.w / 2, m.y, String(Math.floor(dmg)), "#ffeb3b");
                }

                // 打怪只扣劍。鑽石鎬的編號在木劍和鑽石劍中間，不能用範圍判斷。
                if (handItem && (handItem.id === IDS.WOOD_SWORD || handItem.id === IDS.STONE_SWORD || handItem.id === IDS.IRON_SWORD || handItem.id === IDS.GOLD_SWORD || handItem.id === IDS.DIAMOND_SWORD ||
                    handItem.id === IDS.MAGIC_STAFF || handItem.id === IDS.STARFURY ||
                    handItem.id === IDS.BLADE_OF_GRASS || handItem.id === IDS.BOOMERANG || (handDef && handDef.melee))) {
                    if (consumeDurability(handItem, 1)) {
                        updateUI();
                        mouse.left = false;
                    }
                }
                
                playSound('hit');
                createParticle(m.x + m.w / 2, m.y + m.h / 2, m.color, 0.5);
                if (m.hp <= 0) {
                    defeatMob(m);
                    mobs.splice(i, 1);
                    createParticle(m.x + m.w / 2, m.y + m.h / 2, m.color, 1.0);
                }
                mouse.left = false;
                return;
            }
        }
        }
    }

    // 以下是原本的挖掘與放置邏輯 (tx, ty, dx, dy, inRange 已在函數開頭定義)

    // 鉤爪、釣竿、迴旋鏢瞄準的地方可以比挖礦遠。準星超出挖礦距離就沒有射出。
    let aimLeft = handItem && (handItem.id === IDS.GRAPPLING_HOOK || handItem.id === IDS.BOOMERANG || (handDef && handDef.isFishingRod));
    if (mouse.left && (inRange || aimLeft)) {
        let id = getTile(tx, ty);
        
        // 使用捕蟲網
        if (handItem && BLOCKS[handItem.id] && BLOCKS[handItem.id].isNet) {
            // 檢測是否抓到生物
            for (let i = mobs.length - 1; i >= 0; i--) {
                let m = mobs[i];
                // 碰撞檢測 (簡單版：滑鼠點擊位置周圍)
                let dist = Math.sqrt(Math.pow(mouse.worldX - (m.x + m.w/2), 2) + Math.pow(mouse.worldY - (m.y + m.h/2), 2));
                
                if (dist < 40 && m.passive) {
                    mobs.splice(i, 1); // 移除生物
                    playSound('shoot'); // 揮網聲
                    
                    // 給予物品
                    if (m.type === 'bunny') {
                        if (!addToInventory(IDS.ITEM_BUNNY, 1)) {
                            spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
                            spawnDrop(player.x, player.y, IDS.ITEM_BUNNY); // 掉落物品
                        }
                    }
                    if (m.type === 'firefly') {
                        if (!addToInventory(IDS.ITEM_FIREFLY, 1)) {
                            spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
                            spawnDrop(player.x, player.y, IDS.ITEM_FIREFLY); // 掉落物品
                        }
                    }
                    
                    // 消耗捕蟲網耐久度
                    if (consumeDurability(handItem, 1)) {
                        updateUI();
                    }
                    
                    spawnFloatText(player.x, player.y, "抓到了!", "#4caf50");
                    mouse.left = false;
                    return;
                }
            }
            // 捕蟲網點空了，沒抓到也不說。
            let aimedMob = false;
            for (let m of mobs) {
                if (!m || m.w === undefined || m.h === undefined) continue;
                let dist = Math.sqrt(Math.pow(mouse.worldX - (m.x + m.w/2), 2) + Math.pow(mouse.worldY - (m.y + m.h/2), 2));
                if (dist < 40) aimedMob = true;
            }
            spawnFloatText(player.x, player.y, aimedMob ? "只能抓兔子或螢火蟲!" : "沒抓到!", "#ff5252");
            mouse.left = false;
            return; // 捕蟲網不挖地
        }
        
        // 1. 鉤爪 (Grappling Hook)
        if (handItem && handItem.id === IDS.GRAPPLING_HOOK) {
            // 只有當鉤爪未啟用時發射
            if (!player.hook.active) {
                // 消耗鉤爪耐久度（每次發射時）
                if (consumeDurability(handItem, 1)) {
                    updateUI();
                    mouse.left = false;
                }
                
                let angle = Math.atan2(mouse.worldY - (player.y+20), mouse.worldX - (player.x+10));
                player.hook.active = true;
                player.hook.state = 1; // 射出
                player.hook.x = player.x + 10;
                player.hook.y = player.y + 20;
                player.hook.vx = Math.cos(angle) * 15;
                player.hook.vy = Math.sin(angle) * 15;
                playSound('shoot');
            } else {
                // 鉤爪或迴旋鏢還在外面，再點一次沒有用，也不說。
                spawnFloatText(player.x, player.y, "鉤爪還在外面!", "#ff5252");
            }
            mouse.left = false; 
            return;
        }
        
        // 2. 迴旋鏢 (Boomerang)
        // --- 釣魚 (左鍵使用釣竿) ---
        if (handItem && BLOCKS[handItem.id] && BLOCKS[handItem.id].isFishingRod) {
            if (!player.fishing.active) {
                // 1. 拋竿
                let angle = Math.atan2(mouse.worldY - (player.y+20), mouse.worldX - (player.x+10));
                player.fishing.active = true;
                player.fishing.x = player.x + 10;
                player.fishing.y = player.y + 20;
                player.fishing.vx = Math.cos(angle) * 8 + player.vx; // 繼承玩家速度
                player.fishing.vy = Math.sin(angle) * 8 - 2;
                player.fishing.inWater = false;
                player.fishing.biteTimer = 100 + Math.floor(Math.random() * 200); // 隨機等待時間
                player.fishing.catchWindow = 0;
                playSound('shoot');
            } else {
                // 2. 收竿
                if (player.fishing.inWater && player.fishing.catchWindow > 0) {
                    // 成功釣起！
                    let lootId = IDS.RAW_FISH; // 種類最後由 fishLoot 看地點換
                    let rand = Math.random();
                    if (rand < 0.1) lootId = IDS.GOLDEN_CARP; // 10% 黃金魚
                    else if (rand < 0.2) lootId = IDS.TRASH; // 10% 垃圾
                    else if (rand < 0.23) lootId = IDS.LIFE_CRYSTAL; // 3% 好東西
                    else if (rand < 0.25) lootId = IDS.DIAMOND;
                    
                    lootId = fishLoot(lootId); spawnDrop(player.x, player.y - 10, lootId);
                    spawnFloatText(player.x, player.y, "釣到了!", "#4caf50"); progress('fish', lootId);
                    playSound('drink');
                    
                    // 消耗釣竿耐久度（成功釣到時）
                    if (consumeDurability(handItem, 1)) {
                        updateUI();
                    }
                } else {
                    // 沒釣到或單純收回
                }
                player.fishing.active = false;
            }
            mouse.left = false; 
            return;
        }
        
        if (handItem && handItem.id === IDS.BOOMERANG) {
            // 限制一次只能丟一個
            if (!projectiles.some(p => p.type === 'boomerang')) {
                // 消耗迴旋鏢耐久度
                if (consumeDurability(handItem, 1)) {
                    updateUI();
                    mouse.left = false;
                }
                
                let angle = Math.atan2(mouse.worldY - (player.y+20), mouse.worldX - (player.x+10));
                projectiles.push({
                    x: player.x+10, y: player.y+20,
                    vx: Math.cos(angle)*12, vy: Math.sin(angle)*12,
                    damage: 8, type: 'boomerang', angle: angle,
                    returnState: false, // 是否正在飛回
                    timer: 0
                });
                playSound('shoot');
            } else {
                spawnFloatText(player.x, player.y, "迴旋鏢還在飛!", "#ff5252");
            }
            mouse.left = false;
            return;
        }
        
        // 錘子模式：拆除背景牆 (Wall) 和非放置類物品 - 放在最前面，優先處理
        if (handItem && handItem.id === IDS.HAMMER && cursorInsideMap(tx, ty)) {
            let idx = ty * CHUNK_W + tx;
            // 先處理背景牆
            // 基岩拆不掉。點上去會把看不見的背景牆拆掉，錘子耐久也扣了。
            if (walls[idx] !== IDS.AIR && id !== IDS.BEDROCK) {
                // 檢查是否有覆蓋方塊 (通常要先把前景挖掉才能拆牆，這裡簡化為直接拆)
                let wallId = walls[idx];
                setWall(tx, ty, IDS.AIR); // 拆除
                playSound('mine');
                createParticle(tx*TILE_SIZE, ty*TILE_SIZE, "#555", 0.5);
                
                // 消耗錘子耐久度
                if (consumeDurability(handItem, 1)) {
                    updateUI();
                    mouse.left = false;
                }
                
                // 可放置的牆拆了要掉回來。柵欄也是牆，不能只寫四種。天然石牆沒有 isWall，拆了不掉。
                if (BLOCKS[wallId] && BLOCKS[wallId].isWall) spawnDrop(tx*TILE_SIZE, ty*TILE_SIZE, wallId);
                
                mouse.left = false;
                return;
            }
            // 處理非放置類物品（寶石、橡實、鑽石等）
            if (id !== IDS.AIR && id !== IDS.BEDROCK && id !== IDS.LAVA && id !== IDS.WATER) {
                let blockDef = BLOCKS[id];
                // 陶罐、蜘蛛網、小麥後面有自己的掉落。這裡直接掉這格，會把那些結果蓋掉。
                let hammerHasOwnDrop = id === IDS.POT || id === IDS.COBWEB || id === IDS.WHEAT_CROP || id === IDS.WHEAT_RIPE;
                // 檢查是否為非放置類物品（沒有 solid 或 hardness 很低，且不是工具/武器）
                if (!hammerHasOwnDrop && blockDef && !blockDef.solid && (blockDef.breakInstantly || (blockDef.hardness && blockDef.hardness <= 1))) {
                    // 排除工具、武器、裝備等不應該被錘子拆除的物品
                    if (!(id >= 20 && id < 40) && // 工具
                        id !== IDS.WOOD_BOW && id !== IDS.ARROW && // 武器
                        id !== IDS.HELMET_WOOD && id !== IDS.HELMET_IRON && id !== IDS.HELMET_MINER && // 裝備
                        id !== IDS.GRAPPLING_HOOK && id !== IDS.BOOMERANG && id !== IDS.BLADE_OF_GRASS && // 其他工具
                        id !== IDS.MAGIC_STAFF && id !== IDS.STARFURY && // 武器
                        id !== IDS.WOOD_FISHING_ROD && id !== IDS.BUG_NET && // 工具
                        id !== IDS.HAMMER && id !== IDS.PAINT_BRUSH) { // 工具本身
                        playSound('mine');
                        setTile(tx, ty, IDS.AIR);
                        spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, id);
                        createParticle(tx*TILE_SIZE, ty*TILE_SIZE, blockDef.color || "#555", 0.5);
                        
                        // 消耗錘子耐久度（拆除非放置類物品時）
                        if (consumeDurability(handItem, 1)) {
                            updateUI();
                        }
                        
                        mouse.left = false;
                        return;
                    }
                }
            }
        }
        
        if (id === IDS.TNT) {
            explode(tx, ty);
            mouse.left = false;
            return;
        }
        // 門的破壞：只有用錘子才能破壞門
        if ((id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) && (!handItem || handItem.id !== IDS.HAMMER)) {
            // 沒有錘子就不要空轉。左鍵點門沒有拆掉，也沒說要錘子。
            spawnFloatText(player.x, player.y, "需要錘子才能拆門!", "#ff5252");
            mouse.left = false;
            return;
        }
        // 如果有錘子，繼續到挖掘邏輯處理（會正常挖掘並掉落門）

        // LOOT_CHEST / SKYWARE_CHEST 不能被挖掘，只能右鍵互動（在右鍵區塊處理）
        if (id === IDS.LOOT_CHEST || id === IDS.SKYWARE_CHEST || id === IDS.GOLD_CHEST || id === IDS.SHADOW_CHEST || id === IDS.LOCKED_CHEST) {
            // 左鍵點探索寶箱或天域寶箱不會開。不說的話，會以為箱子是壞的。
            spawnFloatText(player.x, player.y, "要右鍵打開!", "#ff5252");
            mouse.left = false;
            return;
        }
        
        // --- 砸罐子 (陶罐) ---
        if (id === IDS.POT) {
            playSound('hit'); // 破裂聲
            setTile(tx, ty, IDS.AIR);
            createParticle(tx*TILE_SIZE, ty*TILE_SIZE, "#8d6e63", 1.0);
            
            // 隨機掉落
            let rand = Math.random();
            if (rand < 0.4) spawnDrop(tx*TILE_SIZE, ty*TILE_SIZE, IDS.COIN); // 錢
            else if (rand < 0.7) spawnDrop(tx*TILE_SIZE, ty*TILE_SIZE, IDS.ARROW); // 箭矢
            else if (rand < 0.9) { 
                // 掉落治療藥水
                spawnDrop(tx*TILE_SIZE, ty*TILE_SIZE, IDS.HEALTH_POTION); 
            }
            else spawnDrop(tx*TILE_SIZE, ty*TILE_SIZE, IDS.TORCH);
            
            mouse.left = false;
            return;
        }
        
        // --- 拆除傳送門 ---
        if (id === IDS.TELEPORTER) {
            // 從陣列中移除
            let index = teleporters.findIndex(t => t.x === tx && t.y === ty);
            if (index !== -1) {
                let removedName = teleporters[index].name;
                teleporters.splice(index, 1); // 移除
                spawnFloatText(tx*TILE_SIZE, ty*TILE_SIZE, "移除: " + removedName, "#ff5252");
            }
            
            // 執行原本的挖掘掉落邏輯
            playSound('mine');
            setTile(tx, ty, IDS.AIR);
            spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.TELEPORTER);
            mouse.left = false;
            return;
        }
        
        // 砍蜘蛛網
        if (id === IDS.COBWEB) {
            playSound('mine'); // 其實應該是割斷的聲音
            setTile(tx, ty, IDS.AIR);
            createParticle(tx*TILE_SIZE, ty*TILE_SIZE, "#e0e0e0", 0.5);
            if (Math.random() < 0.5) spawnDrop(tx*TILE_SIZE, ty*TILE_SIZE, IDS.COBWEB); // 50% 機率掉落
            mouse.left = false;
            return;
        }

        if (id !== IDS.AIR && id !== IDS.BEDROCK && id !== IDS.LAVA && id !== IDS.WATER) {
            if (pickTooWeak(id, handDef)) { mining.active = false; mining.progress = 0; return; }
            // 這一格換成別的方塊就重新挖。進度留著的話，剛放下去或剛掉下來的沙子會被上一塊的進度直接挖掉。
            if (mining.x !== tx || mining.y !== ty || mining.tile !== id) {
                mining.x = tx;
                mining.y = ty;
                mining.tile = id;
                mining.progress = 0;
                mining.active = true;
            }
            let speed = 1.0;
            if (handDef && handDef.toolSpeed) speed = handDef.toolSpeed;
            mining.progress += speed;
            if (Math.random() > 0.5 && BLOCKS[id] && BLOCKS[id].color) createParticle(mouse.worldX, mouse.worldY, BLOCKS[id].color);
            // 沒寫硬度的方塊也要挖得掉。有定義卻沒寫數字時，進度永遠比不過 undefined，孢子這種材料會留在地上。
            let mineHardness = (BLOCKS[id] && typeof BLOCKS[id].hardness === 'number') ? BLOCKS[id].hardness : 10;
            if (mining.progress >= mineHardness || (BLOCKS[id] && BLOCKS[id].breakInstantly)) {
                playSound('mine');
                
                // 鎬和錘子挖到才扣耐久。劍的編號夾在木鎬和鑽石鎬中間，不能用範圍判斷。
                if (handItem && (handItem.id === IDS.WOOD_PICK || handItem.id === IDS.STONE_PICK || handItem.id === IDS.IRON_PICK || handItem.id === IDS.GOLD_PICK || handItem.id === IDS.DIAMOND_PICK || handItem.id === IDS.HAMMER || (handDef && handDef.pick))) {
                    if (consumeDurability(handItem, 1)) {
                        updateUI();
                        mouse.left = false;
                    }
                }
                
                // 特殊掉落邏輯
                if (id === IDS.GRASS) {
                    // 挖草必掉草地方块（变成泥土）
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.DIRT);
                    if (Math.random() < 0.04) spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, oneOf([IDS.SEED_PUMPKIN, IDS.SEED_BERRY, IDS.SEED_TOMATO]));
                    if (Math.random() < 0.2) { // 20% 掉種子
                        spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.SEEDS);
                    }
                }
                else if (id === IDS.LEAVES) { // 樹葉：必掉樹葉，15%機率額外掉橡實，10%機率額外掉樹苗
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.LEAVES); // 必掉樹葉
                    if (Math.random() < 0.15) { // 15% 機率掉橡實
                        spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.ACORN);
                    }
                    if (Math.random() < 0.1) { // 10% 機率掉樹苗
                        spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.SAPLING);
                    }
                }
                else if (id === IDS.SAPLING) { // 樹苗：必掉樹苗
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.SAPLING);
                }
                else if (id === IDS.WHEAT_CROP) { // 收割小麥
                    spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.WHEAT);
                    if(Math.random() < 0.5) spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.SEEDS); // 有機率回收種子
                }
                else if (id === IDS.WHEAT_RIPE) { 
                    spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.WHEAT); // 掉小麥
                    spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.SEEDS); // 必掉種子
                }
                else if (id === IDS.WOOD) { // 砍樹：必掉原木，30%機率額外掉橡實
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.WOOD); // 必掉原木
                    if (Math.random() < 0.3) { // 30% 機率掉橡實
                        spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.ACORN);
                    }
                }
                // 寶石礦掉落寶石
                else if (id === IDS.RUBY_ORE) {
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.RUBY);
                }
                else if (id === IDS.SAPPHIRE_ORE) {
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.SAPPHIRE);
                }
                else if (id === IDS.CAVE_CRYSTAL) { dropN(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, oneOf([IDS.RUBY, IDS.SAPPHIRE, IDS.EMERALD, IDS.FALLEN_STAR]), 1); }
                else if (id === IDS.GATE_OFF || id === IDS.SLAMP_ON) { spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, id === IDS.GATE_OFF ? IDS.GATE_ON : IDS.SLAMP_OFF); } // 開著的機關挖下來是原本那個
                else if (CROPS[id]) harvest(id, tx, ty);
                else if (id === IDS.MUSH_GRASS) { spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.MUD); }
                else if (id === IDS.EMERALD_ORE) {
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.EMERALD);
                }
                // 門的掉落（破壞時掉落門本身）- 兩格高的門需要同時破壞
                else if (id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) {
                    // 檢查上方是否有門
                    let aboveId = (ty > 0) ? getTile(tx, ty - 1) : IDS.AIR;
                    let belowId = (ty < CHUNK_H - 1) ? getTile(tx, ty + 1) : IDS.AIR;
                    
                    // 如果上方是門，這是門的下半部分，同時破壞上方
                    if (aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN) {
                        setTile(tx, ty - 1, IDS.AIR);
                    }
                    // 如果下方是門，這是門的上半部分，同時破壞下方
                    if (belowId === IDS.DOOR_CLOSED || belowId === IDS.DOOR_OPEN) {
                        setTile(tx, ty + 1, IDS.AIR);
                    }
                    
                    // 只掉落一個門（避免重複掉落）
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.DOOR_CLOSED); // 掉落關閉的門
                }
                // --- 箱子破壞處理（必須在 setTile 之前）---
                else if (id === IDS.CHEST) {
                    // 檢查箱子內是否有物品
                    let chestKey = `${tx}_${ty}`;
                    let chestItems = chestData[chestKey];
                    if (chestItems && Array.isArray(chestItems)) {
                        spillChest(chestItems, tx * TILE_SIZE + 10, ty * TILE_SIZE + 10);
                        delete chestData[chestKey];
                    }
                    closeChestAt(tx, ty);
                    // 掉落箱子本身
                    spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, IDS.CHEST);
                }
                // 原本的掉落邏輯 (確保其他方塊還會掉東西)
                // 排除：
                // - GRASS(不是方块，只掉种子), LEAVES(已處理), SAPLING(已處理), WHEAT_CROP/WHEAT_RIPE(特殊掉落), WOOD(已處理)
                // - POT(已處理，提前return), TELEPORTER(已處理，提前return), COBWEB(已處理，提前return)
                // - DOOR_CLOSED/DOOR_OPEN(已處理，上面已處理), LOOT_CHEST(已處理，提前return), SKYWARE_CHEST(已處理，提前return)
                // - CHEST(已處理，上面已處理), SIGN(右鍵讀取，但左鍵挖掘應該掉落)
                // - AIR, BEDROCK, WATER, LAVA(不應該掉落)
                else if (id !== IDS.GRASS && id !== IDS.LEAVES && id !== IDS.SAPLING && id !== IDS.WHEAT_CROP && id !== IDS.WHEAT_RIPE && id !== IDS.WOOD && id !== IDS.POT && id !== IDS.TELEPORTER && id !== IDS.COBWEB && id !== IDS.DOOR_CLOSED && id !== IDS.DOOR_OPEN && id !== IDS.LOOT_CHEST && id !== IDS.SKYWARE_CHEST && id !== IDS.CHEST && id !== IDS.AIR && id !== IDS.BEDROCK && id !== IDS.WATER && id !== IDS.LAVA) {
                spawnDrop(tx * TILE_SIZE + 10, ty * TILE_SIZE + 10, id);
                }
                
                // 挖掉告示牌要清文字。爆炸和墓碑已經清，挖掘沒清，下一塊會讀到舊字。
                if (id === IDS.SIGN) delete signData[tx + '_' + ty];
                setTile(tx, ty, IDS.AIR); progress('mine', id); popAbove(tx, ty);
                if (id === IDS.WOOD) fellTree(tx, ty);
                mining.active = false;
                mining.progress = 0;
                mining.tile = IDS.AIR;
            }
        }
    } else mining.active = false;

    // 準星太遠，右鍵沒有用到手上的東西，也不說。
    if (mouse.right && !inRange && rightClickAims(handItem)) {
        spawnFloatText(player.x, player.y, "太遠了!", "#ff5252");
        mouse.right = false;
    }
    if (mouse.right && inRange) {
        // 先取得目標方塊ID（所有右鍵邏輯都需要）
        let id = getTile(tx, ty);

        // --- 商人互動（右鍵） ---
        // 說明：將原本在函式開頭處理商人的區塊搬到這裡，
        // 統一所有「互動元素」都由右鍵觸發。
        let clickedMerchant = null;
        for(let m of mobs) {
            if (m.friendly && m.x !== undefined && m.y !== undefined && m.w !== undefined && m.h !== undefined) {
                // 檢查玩家與商人的距離（使用圓形距離）
                let merchantCenterX = m.x + m.w / 2;
                let merchantCenterY = m.y + m.h / 2;
                let playerCenterX = player.x + player.w / 2;
                let playerCenterY = player.y + player.h / 2;
                let distX = merchantCenterX - playerCenterX;
                let distY = merchantCenterY - playerCenterY;
                let distToMerchant = Math.sqrt(distX * distX + distY * distY);
                if (distToMerchant > MINING_RANGE * TILE_SIZE) continue;
                let clickRange = 10;
                if (mouse.worldX >= m.x - clickRange && mouse.worldX <= m.x + m.w + clickRange && 
                    mouse.worldY >= m.y - clickRange && mouse.worldY <= m.y + m.h + clickRange) {
                    clickedMerchant = m;
                    break;
                }
            }
        }
        if (clickedMerchant) {
            // 商人站在箱子或門上，點的是那一格，卻開成商店。
            let tileFirst = id === IDS.CHEST || id === IDS.LOOT_CHEST || id === IDS.SKYWARE_CHEST || id === IDS.GOLD_CHEST || id === IDS.SHADOW_CHEST
                || id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN
                || id === IDS.SIGN || id === IDS.TOMBSTONE || id === IDS.BED;
            if (!tileFirst) {
            isMerchantOpen = !(isMerchantOpen && shopOwner === clickedMerchant.type); shopOwner = clickedMerchant.type; currentMerchantItem = null;
            updateMerchantUI();
            playSound('drink');
            mouse.right = false; 
            return;
            }
        }

        // 互動：箱子 / 天域寶箱 / 野外寶箱（LOOT_CHEST / SKYWARE_CHEST）
        if (id === IDS.CHEST) {
            toggleChest(tx, ty);
            mouse.right = false;
            return;
        }
        if (id === IDS.SKYWARE_CHEST) {
            playSound('mine');
            setTile(tx, ty, IDS.AIR);
            createParticle(tx * TILE_SIZE, ty * TILE_SIZE, "#0288d1", 1.0);
            spawnDrop(tx * TILE_SIZE, ty * TILE_SIZE, IDS.STARFURY);
            dropN(tx * TILE_SIZE, ty * TILE_SIZE, IDS.GOLD_BAR, rnd(3, 6)); dropN(tx * TILE_SIZE, ty * TILE_SIZE, IDS.FALLEN_STAR, rnd(2, 4)); progress('chest', id);
            mouse.right = false;
            return;
        }
        if (id === IDS.LOOT_CHEST || id === IDS.GOLD_CHEST || id === IDS.SHADOW_CHEST) {
            playSound('mine');
            setTile(tx, ty, IDS.AIR);
            createParticle(tx * TILE_SIZE, ty * TILE_SIZE, "#ff6f00", 1.0);
            openLoot(id, tx, ty);
            mouse.right = false;
            return;
        }
        
        // 門開關 (右鍵切換) - 兩格高的門需要同時切換
        if (id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) {
            // 檢查上方是否有門（可能是門的上半部分）
            let aboveId = getTile(tx, ty - 1);
            let belowId = getTile(tx, ty + 1);
            
            // 如果上方是門，則這是門的下半部分，切換上方和當前
            if (aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN) {
                if (aboveId === IDS.DOOR_CLOSED) {
                    setTile(tx, ty - 1, IDS.DOOR_OPEN);
                } else {
                    setTile(tx, ty - 1, IDS.DOOR_CLOSED);
                }
                if (id === IDS.DOOR_CLOSED) {
                    setTile(tx, ty, IDS.DOOR_OPEN);
                } else {
                    setTile(tx, ty, IDS.DOOR_CLOSED);
                }
            }
            // 如果下方是門，則這是門的上半部分，切換當前和下方
            else if (belowId === IDS.DOOR_CLOSED || belowId === IDS.DOOR_OPEN) {
                if (id === IDS.DOOR_CLOSED) {
                    setTile(tx, ty, IDS.DOOR_OPEN);
                } else {
                    setTile(tx, ty, IDS.DOOR_CLOSED);
                }
                if (belowId === IDS.DOOR_CLOSED) {
                    setTile(tx, ty + 1, IDS.DOOR_OPEN);
                } else {
                    setTile(tx, ty + 1, IDS.DOOR_CLOSED);
                }
            }
            // 單獨的門（舊存檔兼容），只切換當前
            else {
                if (id === IDS.DOOR_CLOSED) {
                    setTile(tx, ty, IDS.DOOR_OPEN);
                } else {
                    setTile(tx, ty, IDS.DOOR_CLOSED);
                }
            }
            playSound('mine');
            mouse.right = false;
            return;
        }
        
        if (useNewItem(handItem, id, tx, ty)) { mouse.right = false; return; }

        // 使用魔力水晶
        if (handItem && handItem.id === IDS.MANA_CRYSTAL) {
            // 设置魔力上限最大值（例如200），避免无限叠加
            const MAX_MANA_LIMIT = 200;
            if (player.maxMana < MAX_MANA_LIMIT) {
                let oldMax = player.maxMana;
                player.maxMana = Math.min(player.maxMana + 20, MAX_MANA_LIMIT);
                player.mana = Math.min(player.mana + (player.maxMana - oldMax), player.maxMana);
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                }
                spawnFloatText(player.x, player.y, `魔力上限提升! (${player.maxMana}/${MAX_MANA_LIMIT})`, "#2979ff");
                updateHealthUI(); 
                updateUI();
                mouse.right = false;
                return;
            } else if (failedUseLeavesTile(id)) {
                // 沒吃到水晶，留給告示牌、墓碑或床。
            } else {
                spawnFloatText(player.x, player.y, "魔力上限已達最大值!", "#999");
                mouse.right = false;
                return;
            }
        }
        
        // 1. 吃食物 (生魚、麵包、熟魚、魚湯)
        if (handItem && (handItem.id === IDS.RAW_FISH || handItem.id === IDS.BREAD || handItem.id === IDS.COOKED_FISH || handItem.id === IDS.SOUP)) {
            let info = BLOCKS[handItem.id];
            let hasEffect = false;
            
            // 補血（只有未满血时才有效果）
            if (player.hp < player.maxHp && info.heal) {
                player.hp = Math.min(player.hp + info.heal, player.maxHp);
                updateHealthUI();
                hasEffect = true;
            }
            
            // 獲得 Buff (熟魚和魚湯) - 只在新buff时间更长时才更新，避免覆盖更长的buff
            if (info.buffTime) {
                // 如果新buff时间更长，才更新（避免用短buff覆盖长buff）
                if (!player.buffs.wellFed || info.buffTime > player.buffs.wellFed) {
                    player.buffs.wellFed = info.buffTime;
                    spawnFloatText(player.x, player.y, "美味!", "#ffcc80");
                    hasEffect = true;
                } else if (hasEffect) {
                    // 補到血就不要說飽食沒換上。食物已經吃掉了。
                    spawnFloatText(player.x, player.y, "+" + info.heal + " HP", "#4caf50");
                } else if (!failedUseLeavesTile(id)) {
                    spawnFloatText(player.x, player.y, "已有更長的buff!", "#ffcc80");
                }
            } else if (hasEffect) {
                spawnFloatText(player.x, player.y, "+" + info.heal + " HP", "#4caf50");
            }
            
            // 只有真的補到血或換上更長的飽食才消耗
            if (hasEffect) {
                playSound('drink');
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                }
                updateUI();
                mouse.right = false;
                return;
            } else if (failedUseLeavesTile(id)) {
                // 沒吃成，留給告示牌、墓碑或床。
            } else if (!info.buffTime) {
                spawnFloatText(player.x, player.y, "生命值已滿!", "#999");
                mouse.right = false;
                return;
            } else {
                mouse.right = false;
                return;
            }
        }

        // 有標價的東西右鍵換成錢。黃金鯉魚寫了賣錢，右鍵卻把它放成方塊。
        if (handItem && BLOCKS[handItem.id] && BLOCKS[handItem.id].value > 0) {
            if (failedUseLeavesTile(id)) {
                // 沒賣成，留給告示牌、墓碑或床。
            } else {
            let worth = BLOCKS[handItem.id].value;
            if (!player.coins) player.coins = 0;
            player.coins += worth;
            handItem.count--;
            if (handItem.count <= 0) {
                handItem.id = IDS.AIR;
                handItem.count = 0;
            }
            updateUI();
            spawnFloatText(player.x, player.y, "+" + worth + " 銅幣", "#ffd700");
            playSound('drink');
            mouse.right = false;
            return;
            }
        }
        
        // 1. 放置告示牌 (輸入文字，右鍵互動：視為互動元素的一種)
        if (handItem && handItem.id === IDS.SIGN && (id === IDS.AIR || isGrassGround(id))) {
            let placeX = tx;
            let placeY = ty;
            if (isGrassGround(id)) {
                // 插在草上。換成告示牌會把地面挖一個洞。
                if (ty <= 0 || getTile(tx, ty - 1) !== IDS.AIR) {
                    spawnFloatText(player.x, player.y, "上方空間不足，無法放置!", "#ff5252");
                    mouse.right = false;
                    return;
                }
                placeY = ty - 1;
            }
            let text = prompt("請輸入告示牌文字:", "這裡有寶藏");
            releaseAfterDialog();
            if (text) {
                setTile(placeX, placeY, IDS.SIGN);
                signData[`${placeX}_${placeY}`] = text; // 儲存文字
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                }
                updateUI();
            }
            // 取消輸入不放告示牌。不在這裡停的話，會落到後面的一般放置，牌子照樣被放下去。
            mouse.right = false;
            return;
        }
        
        // 2. 閱讀告示牌 (右鍵互動，不消耗物品)
        if (id === IDS.SIGN) {
            let text = signData[`${tx}_${ty}`] || "空白";
            spawnFloatText(tx*TILE_SIZE, ty*TILE_SIZE, text, "#fff");
            mouse.right = false; 
            return;
        }
        
        // 3. 閱讀墓碑（右鍵互動，不消耗物品）
        if (id === IDS.TOMBSTONE) {
            spawnFloatText(tx*TILE_SIZE, ty*TILE_SIZE, "R.I.P.", "#bdbdbd");
            mouse.right = false;
            return;
        }
        
        // 4. 刷油漆 (Paint Brush，右鍵互動）
        if (handItem && handItem.id === IDS.PAINT_BRUSH) {
            // 檢查背包有沒有油漆
            let paintItem = player.inventory.find(i => BLOCKS[i.id] && BLOCKS[i.id].isPaint);
            let painted = false;
            let paintFail = "";
            if (paintItem && cursorInsideMap(tx, ty)) {
                let colorId = BLOCKS[paintItem.id].isPaint; // 1, 2, 3
                let idx = ty * CHUNK_W + tx;
                // 沒有牆的水和岩漿刷了也不顯示。油漆和刷子會被扣掉。
                let liquidOnly = (tiles[idx] === IDS.WATER || tiles[idx] === IDS.LAVA) && walls[idx] === IDS.AIR;
                if (liquidOnly) paintFail = "水和岩漿不能刷!";
                // 可以染方塊 或 染牆壁
                else if (tiles[idx] !== IDS.AIR || walls[idx] !== IDS.AIR) {
                    if (tileColors[idx] !== colorId) { // 如果顏色不同才染
                        tileColors[idx] = colorId;
                        painted = true;
                        let splash = BLOCKS[paintItem.id].color;
                        paintItem.count--; // 消耗油漆
                        if (paintItem.count <= 0) {
                            paintItem.id = IDS.AIR;
                            paintItem.count = 0;
                        }
                        
                        // 消耗油漆刷耐久度
                        if (consumeDurability(handItem, 1)) {
                            updateUI();
                            mouse.right = false;
                        }
                        
                        createParticle(mouse.worldX, mouse.worldY, splash, 0.5);
                        playSound('slime'); // 濕濕的聲音
                        updateUI();
                    }
                } else paintFail = "這裡沒有東西可刷!";
            } else if (paintItem) paintFail = "這裡沒有東西可刷!";
            if (painted) {
                mouse.right = false;
                return;
            } else if (!failedUseLeavesTile(id)) {
                if (!paintItem) spawnFloatText(player.x, player.y, "需要油漆!", "#fff");
                else if (paintFail) spawnFloatText(player.x, player.y, paintFail, "#fff");
                else spawnFloatText(player.x, player.y, "已經是這個顏色!", "#fff");
                mouse.right = false;
                return;
            }
            // 沒刷上，留給告示牌、墓碑或床。
        }
        
        // --- 在花盆上種花 ---
        if (handItem && handItem.id === IDS.FLOWER) {
            if (id === IDS.CLAY_POT) {
                if (getTile(tx, ty - 1) === IDS.AIR) {
                    setTile(tx, ty - 1, IDS.FLOWER);
                    spawnFloatText(tx * TILE_SIZE, ty * TILE_SIZE, "好香!", "#e91e63");
                    handItem.count--;
                    if (handItem.count <= 0) {
                        handItem.id = IDS.AIR;
                        handItem.count = 0;
                    }
                    updateUI();
                } else {
                    spawnFloatText(player.x, player.y, "上方空間不足，無法種植!", "#ff5252");
                }
                mouse.right = false;
                return;
            }
        }
        
        // 2. 鋤頭 (將泥土/草地 變成 耕地)
        if (handItem && handItem.id === IDS.HOE) {
            if (isPlantSoil(id)) {
                setTile(tx, ty, IDS.TILLED_DIRT);
                playSound('mine');
                createParticle(tx*TILE_SIZE, ty*TILE_SIZE, "#4e342e", 0.5);
                mouse.right = false; 
                return;
            } else if (!failedUseLeavesTile(id)) {
                // 不是草地或泥土就不要空轉。點在石頭上沒有提示，地也不會被鋤開。床留給床自己。
                spawnFloatText(player.x, player.y, "只能鋤草地或泥土!", "#ff5252");
                mouse.right = false;
                return;
            }
        }
        
        // 3. 種種子 (只能種在耕地上)
        if (handItem && handItem.id === IDS.SEEDS) {
            if (id === IDS.TILLED_DIRT) {
                // 確保上方是空氣
                if (getTile(tx, ty-1) === IDS.AIR) {
                    setTile(tx, ty-1, IDS.WHEAT_CROP);
                    handItem.count--;
                    if (handItem.count <= 0) {
                        handItem.id = IDS.AIR;
                        handItem.count = 0;
                    }
                    updateUI();
                    mouse.right = false; 
                    return;
                }
                // 耕地上面不是空氣就說空間不足，右鍵不要空轉。
                spawnFloatText(player.x, player.y, "上方空間不足，無法種植!", "#ff5252");
                mouse.right = false;
                return;
            } else if (!failedUseLeavesTile(id)) {
                // 不是耕地就不要空轉。點在草地或石頭上沒有提示，種子也不會種下去。床留給床自己。
                spawnFloatText(player.x, player.y, "只能種在耕地上!", "#ff5252");
                mouse.right = false;
                return;
            }
        }
        
        // 4. 種橡實 (種樹)
        if (handItem && handItem.id === IDS.ACORN) {
            if (isPlantSoil(id)) {
            // 不是草地或泥土就留給後面，例如床。
            // 檢查目標方塊上方是否為空氣（可以種植）
            if (getTile(tx, ty-1) === IDS.AIR) {
                setTile(tx, ty-1, IDS.SAPLING); // 在土地上方放置樹苗
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                }
                updateUI();
                mouse.right = false; 
                return;
            } else {
                // 上方不是空氣，無法種植
                spawnFloatText(player.x, player.y, "上方空間不足，無法種植!", "#ff5252");
                mouse.right = false;
                return;
            }
            } else if (!failedUseLeavesTile(id)) {
                // 點在石頭上沒有提示，橡實也不會種下去。床留給床自己。
                spawnFloatText(player.x, player.y, "只能種在草地或泥土上!", "#ff5252");
                mouse.right = false;
                return;
            }
        }
        
        // 釋放生物
        if (handItem && (handItem.id === IDS.ITEM_BUNNY || handItem.id === IDS.ITEM_FIREFLY)) {
            if (id === IDS.AIR) {
            // 只能放在空氣。不是空氣就留給後面，例如床。點在方塊裡會把這隻消耗掉；點在空氣格底部，腳會插進地板。
            let type = (handItem.id === IDS.ITEM_BUNNY) ? 'bunny' : 'firefly';
            spawnMob(tx * TILE_SIZE, ty * TILE_SIZE, type);
            handItem.count--;
            if (handItem.count <= 0) {
                handItem.id = IDS.AIR;
                handItem.count = 0;
            }
            updateUI();
            mouse.right = false;
            return;
            } else if (!failedUseLeavesTile(id)) {
                // 點在石頭上沒有提示，兔子和螢火蟲也不會放出來。床留給床自己。
                spawnFloatText(player.x, player.y, "只能放在空氣!", "#ff5252");
                mouse.right = false;
                return;
            }
        }
        
        // 召喚寵物 (胡蘿蔔)
        if (handItem && handItem.id === IDS.CARROT) {
            if (failedUseLeavesTile(id)) {
                // 沒召出來，留給告示牌、墓碑或床。
            } else {
            player.pet.active = !player.pet.active; // 切換開關
            if (player.pet.active) {
                player.pet.x = player.x;
                player.pet.y = player.y;
                player.pet.type = 'bunny';
                spawnFloatText(player.x, player.y, "寵物出來了!", "#ff9800");
            } else {
                spawnFloatText(player.x, player.y, "寵物休息了", "#ccc");
            }
            mouse.right = false;
            return;
            }
        }
        
        // 喝藥水 (敏捷藥水、光芒藥水)
        if (handItem && (handItem.id === IDS.POTION_SWIFTNESS || handItem.id === IDS.POTION_SHINE)) {
            let info = BLOCKS[handItem.id];
            let buffUpdated = false;
            
            // 只在新buff时间更长时才更新，避免覆盖更长的buff
            if (handItem.id === IDS.POTION_SWIFTNESS) {
                if (!player.buffs.swiftness || info.buffTime > player.buffs.swiftness) {
                    player.buffs.swiftness = info.buffTime;
                    buffUpdated = true;
                } else if (!failedUseLeavesTile(id)) {
                    spawnFloatText(player.x, player.y, "已有更長的敏捷buff!", "#76ff03");
                }
            }
            if (handItem.id === IDS.POTION_SHINE) {
                if (!player.buffs.shine || info.buffTime > player.buffs.shine) {
                    player.buffs.shine = info.buffTime;
                    buffUpdated = true;
                } else if (!failedUseLeavesTile(id)) {
                    spawnFloatText(player.x, player.y, "已有更長的光芒buff!", "#ffeb3b");
                }
            }
            
            // 只有buff更新时才消耗物品
            if (buffUpdated) {
                spawnFloatText(player.x, player.y, "藥水生效!", BLOCKS[handItem.id].color);
                playSound('drink');
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                }
                updateUI();
                mouse.right = false;
                return;
            } else if (!failedUseLeavesTile(id)) {
                mouse.right = false;
                return;
            }
            // 沒換上，留給告示牌、墓碑或床。
        }
        
        // 1. 喝藥水 (治療藥水)
        if (handItem && handItem.id === IDS.HEALTH_POTION) {
            if (player.hp < player.maxHp) {
                player.hp = Math.min(player.hp + BLOCKS[IDS.HEALTH_POTION].heal, player.maxHp);
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                }
                updateHealthUI(); 
                updateUI();
                spawnFloatText(player.x, player.y, "+3 HP", "#4caf50");
                playSound('mine'); // 暫用音效
                mouse.right = false;
                return;
            } else if (!failedUseLeavesTile(id)) {
                spawnFloatText(player.x, player.y, "生命值已滿!", "#999");
                mouse.right = false;
                return;
            }
            // 沒喝到，留給告示牌、墓碑或床。
        }
        
        // 5. 裝備頭盔
        if (handItem && BLOCKS[handItem.id] && BLOCKS[handItem.id].isArmor) {
            // 檢查頭盔是否有耐久度且已損壞
            if (handItem.durability !== undefined && handItem.durability <= 0) {
                if (!failedUseLeavesTile(id)) {
                    spawnFloatText(player.x, player.y, "頭盔已損壞!", "#ff5252");
                    mouse.right = false;
                    return;
                }
                // 沒裝上，留給告示牌、墓碑或床。
            } else {
            // 頭盔只消耗一頂。一疊時不能把整疊換掉，也不能把脫下來的那頂變成一整疊。
            let oldHead = player.equip.head;
            let hadOld = oldHead !== 0 && oldHead !== IDS.AIR;
            let newId = handItem.id;
            if (handItem.count > 1 && hadOld && !inventoryCanHold(oldHead, 1)) {
                if (!failedUseLeavesTile(id)) {
                    spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
                    mouse.right = false;
                    return;
                }
                // 沒裝上，留給告示牌、墓碑或床。
            } else {
            let oldHeadDefense = hadOld && BLOCKS[oldHead] ? (BLOCKS[oldHead].defense || 0) : 0;
            let newHeadDefense = BLOCKS[newId] ? (BLOCKS[newId].defense || 0) : 0;
            if (hadOld && newHeadDefense < oldHeadDefense) {
                spawnFloatText(player.x, player.y, "新頭盔防禦力較低", "#ff9800");
            }
            player.equip.head = newId;
            if (!hadOld) {
                handItem.count--;
                if (handItem.count <= 0) {
                    handItem.id = IDS.AIR;
                    handItem.count = 0;
                    handItem.durability = undefined;
                }
            } else if (handItem.count <= 1) {
                handItem.id = oldHead;
                handItem.count = 1;
                handItem.durability = undefined;
                if (BLOCKS[oldHead] && BLOCKS[oldHead].durability) handItem.durability = BLOCKS[oldHead].durability;
            } else {
                handItem.count--;
                addToInventory(oldHead, 1);
            }
            
            updateUI(); 
            playSound('mine');
            mouse.right = false; 
            return;
            }
            }
        }
        
        if (id === IDS.BED) {
            if (!EVT.canSleep()) { mouse.right = false; return; }
            spawnPoint.x = player.x;
            spawnPoint.y = player.y;
            alert("重生點已設置！");
            let time = gameTime / DAY_LEN;
            // 6点~18点是白天（time >= 0.25 && time < 0.75），其他时间是夜晚
            // 如果是夜晚，睡觉会跳到早上
            if (time < 0.25 || time >= 0.75) {
                PROG.day += time >= 0.75 ? 1 : 0;
                gameTime = 18000; // 跳到早上6点（72000 * 0.25 = 18000）
                alert("你睡了一覺，天亮了。");
            }
            releaseAfterDialog();
            mouse.right = false;
            return;
        }
        // 玩家合成的箱子（仓库）- 打开存储界面
        if (id === IDS.CHEST) { 
            toggleChest(tx, ty); 
            mouse.right = false; 
            return; 
        }
        // --- 建造傳送門 ---
        if (handItem && handItem.id === IDS.TELEPORTER) {
            // 只能放在空氣。透明方塊也算的話，玻璃、火把、另一座傳送門會被直接換掉。
            if (id !== IDS.AIR) {
                spawnFloatText(player.x, player.y, "這裡不能放傳送門!", "#ff5252");
                mouse.right = false;
                return;
            }
            if (id === IDS.AIR) {
                // 1. 檢查數量限制
                if (teleporters.length >= 5) {
                    spawnFloatText(player.x, player.y, "傳送門數量已達上限 (5個)！", "#ff5252");
                    mouse.right = false; 
                    return;
                }
                
                // 2. 強制命名
                let name = prompt("請為此傳送點命名 (例如: 家, 礦坑):");
                releaseAfterDialog();
                
                if (name && name.trim() !== "") {
                    name = name.trim();
                    // 檢查名字是否重複
                    if (teleporters.some(t => t.name === name)) {
                        spawnFloatText(player.x, player.y, "名稱已存在，請換一個。", "#ff5252");
                        mouse.right = false;
                        return;
                    }

                    setTile(tx, ty, IDS.TELEPORTER);
                    teleporters.push({ x: tx, y: ty, name: name });
                    handItem.count--;
                    if (handItem.count <= 0) {
                        handItem.id = IDS.AIR;
                        handItem.count = 0;
                    }
                    updateUI();
                    spawnFloatText(tx*TILE_SIZE, ty*TILE_SIZE, "傳送點建立: " + name, "#00e5ff");
                } else {
                    // 取消命名則不建造
                    spawnFloatText(player.x, player.y, "必須命名才能建造！", "#ff5252");
                }
                mouse.right = false; 
                return;
            }
        }

        if (handItem && handItem.count > 0) {
            let def = BLOCKS[handItem.id];
            if (!def) return;
            let targetBlock = BLOCKS[id];
            if (!targetBlock) targetBlock = BLOCKS[IDS.AIR]; // 安全檢查
            
            if (def.isWall) {
                if (id === IDS.AIR || (targetBlock && targetBlock.transparent)) {
                    // 岩漿畫成不透明，卻被當成透空。牆放進去看不見，材料已經扣了。
                    if (id === IDS.LAVA) {
                        spawnFloatText(player.x, player.y, "岩漿後面看不見牆!", "#ff5252");
                        mouse.right = false;
                        return;
                    }
                    // 已經放好的牆再蓋一層，舊的那面直接消失。先拆掉才能換。
                    if (tx >= 0 && tx < CHUNK_W && ty >= 0 && ty < CHUNK_H) {
                        let oldWall = walls[ty * CHUNK_W + tx];
                        if (oldWall !== IDS.AIR && BLOCKS[oldWall] && BLOCKS[oldWall].isWall) {
                            spawnFloatText(player.x, player.y, "這裡已經有牆!", "#ff5252");
                            mouse.right = false;
                            return;
                        }
                    }
                    setWall(tx, ty, handItem.id); progress('place', handItem.id);
                    handItem.count--;
                    if (handItem.count <= 0) {
                        handItem.id = IDS.AIR;
                        handItem.count = 0;
                    }
                    updateUI();
                    mouse.right = false;
                } else {
                    // 實心的地方不能放牆。不說的話，右鍵像沒按到。
                    spawnFloatText(player.x, player.y, "這裡不能放牆!", "#ff5252");
                    mouse.right = false;
                }
            } else {
                // 檢查是否可以放置方塊
                // 規則：1. 目標必須是空氣才能放置（基本規則）
                //       2. 例外：岩漿和水可以互相取代
                let canPlace = false;
                
                if (id === IDS.AIR) {
                    // 目標是空氣，可以放置
                    canPlace = true;
                } else if ((handItem.id === IDS.WATER || handItem.id === IDS.LAVA) && 
                           (id === IDS.WATER || id === IDS.LAVA)) {
                    // 例外：手持岩漿或水時，可以取代目標位置的岩漿或水
                    canPlace = true;
                }
                // 晶火磚可以放。20 到 39 裡還有晶火磚，不能整段都當成工具。
                // 工具和種子不要變成方塊。
                let unplaceable = handItem.id === IDS.WOOD_PICK || handItem.id === IDS.STONE_PICK || handItem.id === IDS.IRON_PICK || handItem.id === IDS.GOLD_PICK || handItem.id === IDS.DIAMOND_PICK
                    || handItem.id === IDS.WOOD_SWORD || handItem.id === IDS.STONE_SWORD || handItem.id === IDS.IRON_SWORD || handItem.id === IDS.GOLD_SWORD || handItem.id === IDS.DIAMOND_SWORD
                    || handItem.id === IDS.SAPPHIRE || handItem.id === IDS.EMERALD;
                // 墓碑挖起來要放得回去。右鍵點在墓碑上會先讀字，不會走到這裡。
                if (unplaceable || bagOnly(handItem.id) ||
                    def.toolSpeed || def.durability || def.isNet || def.isPaint || def.passive || def.consumable || def.isPetItem ||
                    handItem.id === IDS.SEEDS || handItem.id === IDS.EYE_SUMMON ||
                    handItem.id === IDS.WOOD_BOW || 
                    handItem.id === IDS.ARROW ||
                    def.isTool || 
                    def.isBow || 
                    def.isMagic || 
                    def.isFishingRod ||
                    handItem.id === IDS.GRAPPLING_HOOK ||
                    handItem.id === IDS.BOOMERANG ||
                    handItem.id === IDS.BLADE_OF_GRASS ||
                    handItem.id === IDS.ACORN) return; // 橡實只能通過特殊種植邏輯放置，不能直接放置
                if (!canPlace) {
                    // 這一格不是空的就不要空轉。點在石頭上沒有提示，方塊也不會放下去。
                    spawnFloatText(player.x, player.y, "這裡不能放方塊!", "#ff5252");
                    mouse.right = false;
                    return;
                }
                
                if (canPlace) {
                    let bx = tx * TILE_SIZE,
                        by = ty * TILE_SIZE;
                    let collides = false;
                    if (handItem.id === IDS.SAPLING) {
                        let belowId = getTile(tx, ty + 1);
                        // 沒有草地或泥土就不要空轉。
                        if (!isPlantSoil(belowId)) {
                            spawnFloatText(player.x, player.y, "只能種在草地或泥土上!", "#ff5252");
                            mouse.right = false;
                            return;
                        }
                    }
                    if (def.solid) {
                        if (rectIntersect({ x: bx, y: by, w: TILE_SIZE, h: TILE_SIZE }, player)) collides = true;
                        for (let m of mobs)
                            if (rectIntersect({ x: bx, y: by, w: TILE_SIZE, h: TILE_SIZE }, m)) collides = true;
                    }
                    if (!collides) {
                        // 特殊處理：門需要兩格高
                        if (handItem.id === IDS.DOOR_CLOSED) {
                            // 下面不是空氣就改往上長。點在地板那一格也放得了門。
                            let belowId = getTile(tx, ty + 1);
                            let aboveId = getTile(tx, ty - 1);
                            let placeDy = belowId === IDS.AIR ? 1 : (aboveId === IDS.AIR ? -1 : 0);
                            if (placeDy !== 0) {
                                let otherY = ty + placeDy;
                                // 貼著舊門會變成三格。開關會把兩扇的相鄰半扇一起翻。
                                let topY = Math.min(ty, otherY);
                                let bottomY = Math.max(ty, otherY);
                                let abovePair = getTile(tx, topY - 1);
                                let belowPair = getTile(tx, bottomY + 1);
                                let touchesDoor = abovePair === IDS.DOOR_CLOSED || abovePair === IDS.DOOR_OPEN
                                    || belowPair === IDS.DOOR_CLOSED || belowPair === IDS.DOOR_OPEN;
                                if (touchesDoor) {
                                    // 放門失敗按住右鍵會每幀再刷一次。
                                    spawnFloatText(player.x, player.y, "門不能貼著另一扇門!", "#ff5252");
                                    mouse.right = false;
                                } else {
                                let otherCollides = false;
                                let otherBx = tx * TILE_SIZE;
                                let otherBy = otherY * TILE_SIZE;
                                if (rectIntersect({ x: otherBx, y: otherBy, w: TILE_SIZE, h: TILE_SIZE }, player)) otherCollides = true;
                                for (let m of mobs) {
                                    if (rectIntersect({ x: otherBx, y: otherBy, w: TILE_SIZE, h: TILE_SIZE }, m)) otherCollides = true;
                                }
                                if (!otherCollides) {
                                    setTile(tx, ty, IDS.DOOR_CLOSED);
                                    setTile(tx, otherY, IDS.DOOR_CLOSED);
                                    handItem.count--;
                                    if (handItem.count <= 0) {
                                        handItem.id = IDS.AIR;
                                        handItem.count = 0;
                                    }
                                    updateUI();
                                    mouse.right = false;
                                } else if (placeDy > 0) {
                                    spawnFloatText(player.x, player.y, "門下方有障礙物!", "#ff5252");
                                    mouse.right = false;
                                } else {
                                    spawnFloatText(player.x, player.y, "門上方有障礙物!", "#ff5252");
                                    mouse.right = false;
                                }
                                }
                            } else {
                                spawnFloatText(player.x, player.y, "門需要兩格高的空間!", "#ff5252");
                                mouse.right = false;
                            }
                        } else {
                            // 其他方塊正常放置
                            setTile(tx, ty, handItem.id); progress('place', handItem.id);
                            handItem.count--;
                            if (handItem.count <= 0) {
                                handItem.id = IDS.AIR;
                                handItem.count = 0;
                            }
                            updateUI();
                            mouse.right = false;
                        }
                    } else {
                        // 人還站在這一格就不要空轉。放不下去也不說，會以為右鍵壞了。
                        spawnFloatText(player.x, player.y, "這裡站著人或怪物!", "#ff5252");
                        mouse.right = false;
                    }
                }
            }
        }
    }
}
