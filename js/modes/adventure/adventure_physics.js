// ==========================================
// 6. 物理與邏輯
// ==========================================
// 走路遇到一格高的階梯直接跨上去，不用一直按跳。兩格以上仍然擋住。
let stepLift = 0;   // 畫面上慢慢抬高，不要瞬移
let jumpBuffer = 0;
function bodyBlocked(x, y) {
    let minX = Math.floor(x / TILE_SIZE), maxX = Math.floor((x + player.w - 0.01) / TILE_SIZE);
    let minY = Math.floor(y / TILE_SIZE), maxY = Math.floor((y + player.h - 0.01) / TILE_SIZE);
    for (let ty = minY; ty <= maxY; ty++) for (let tx = minX; tx <= maxX; tx++) {
        let d = BLOCKS[getTile(tx, ty)];
        if (d && d.solid && !d.platform) return true;
    }
    return false;
}
function stepUpOne() {
    if (!player.grounded || player.hook.active || player.vy < 0 || keys['Space']) return false;
    if (!bodyBlocked(player.x, player.y)) return false;
    let feet = player.y + player.h;
    let top = (Math.ceil(feet / TILE_SIZE - 0.001) - 1) * TILE_SIZE;
    let ny = top - player.h;
    let rise = player.y - ny;
    if (rise <= 0 || rise > TILE_SIZE + 0.5) return false;
    if (bodyBlocked(player.x, ny) || bodyBlocked(player.x - player.vx, ny)) return false;
    player.y = ny;
    stepLift = rise;
    return true;
}
function updatePhysics() {
    // 傳送選單只停住玩家。怪物、掉落、藥水和無敵時間要繼續走。
    let moving = !isTeleportMenuOpen;
    if (!moving) {
        player.vx = 0;
        player.vy = 0;
    }
    
    // --- 傳送門觸發檢查 (在鉤爪邏輯之前) ---
    // 檢查腳下是否有傳送門
    let centerTx = Math.floor((player.x + player.w/2) / TILE_SIZE);
    let centerTy = Math.floor((player.y + player.h/2) / TILE_SIZE);
    
    // 判定 W 鍵 (且單次觸發，避免長按)
    if (moving && keys['KeyW'] && getTile(centerTx, centerTy) === IDS.TELEPORTER) {
        if (!player.wKeyLocked) { // 鎖定標記，防止連續觸發
            openTeleportUI(centerTx, centerTy);
            player.wKeyLocked = true;
            // 強制停止移動，避免 W 鍵同時觸發爬繩子
            player.vx = 0;
            player.vy = 0;
            moving = false; // 這一幀不要接著爬繩或跳躍
        }
    } else if (moving) {
        player.wKeyLocked = false;
    }
    
    if (moving) {
    // --- 釣魚浮標物理 ---
    if (player.fishing.active) {
        // 確保釣魚狀態屬性已定義
        if (!player.fishing.vx) player.fishing.vx = 0;
        if (!player.fishing.vy) player.fishing.vy = 0;
        if (!player.fishing.biteTimer) player.fishing.biteTimer = 0;
        if (!player.fishing.catchWindow) player.fishing.catchWindow = 0;
        
        // 1. 移動與重力
        // 浮標下落也有上限。太快的話一幀會跳過水面，魚不會咬。
        if (player.fishing.vy > MAX_FALL) player.fishing.vy = MAX_FALL;
        player.fishing.x += player.fishing.vx;
        player.fishing.y += player.fishing.vy;
        player.fishing.vy += 0.2; // 浮標重力較輕
        
        // 防止浮標位置溢出
        if (player.fishing.x < 0) player.fishing.x = 0;
        if (player.fishing.x > CHUNK_W*TILE_SIZE) player.fishing.x = CHUNK_W*TILE_SIZE;
        if (player.fishing.y < 0) player.fishing.y = 0;
        if (player.fishing.y > CHUNK_H*TILE_SIZE) {
            player.fishing.active = false; // 超出边界，停止钓鱼
            spawnFloatText(player.x, player.y, "線斷了!", "#999");
        }
        
        // 2. 檢測是否入水
        let fx = Math.floor(player.fishing.x / TILE_SIZE);
        let fy = Math.floor(player.fishing.y / TILE_SIZE);
        let tile = getTile(fx, fy);
        
        if (tile === IDS.WATER) {
            if (!player.fishing.inWater) {
                // 剛入水，濺起水花
                createParticle(player.fishing.x, player.fishing.y, "#2196f3", 0.5);
                playSound('slime');
            }
            player.fishing.inWater = true;
            player.fishing.vx *= 0.9; // 水中阻力
            player.fishing.vy *= 0.5;
            
            // 浮力：讓它浮在水面上
            if (player.fishing.vy > 1) player.fishing.vy = 0.5;
            
            // 3. 等待魚上鉤
            if (player.fishing.biteTimer > 0) {
                player.fishing.biteTimer--;
                
                // 魚咬鉤震動特效
                if (player.fishing.biteTimer < 60 && Math.random() < 0.1) {
                    player.fishing.y += 2; // 浮標下沉
                }
                
                // 咬鉤提示
                if (player.fishing.biteTimer === 0) {
                    spawnFloatText(player.fishing.x, player.fishing.y - 10, "!", "#ffeb3b");
                    playSound('mine'); // 提示音
                    // 給玩家一段時間反應 (60 幀)，錯過就跑了
                    player.fishing.catchWindow = 60; 
                }
            } else if (player.fishing.catchWindow > 0) {
                player.fishing.catchWindow--;
                if (player.fishing.catchWindow <= 0) {
                    // 魚跑了
                    spawnFloatText(player.fishing.x, player.fishing.y - 10, "跑了...", "#999");
                    player.fishing.inWater = false; // 重置狀態需重新拋竿
                    player.fishing.active = false;
                }
            }
            // 浮標停在水裡，不要沉進湖底。沉進土裡就不算入水，魚不會咬。
            let sitFy = Math.floor(player.fishing.y / TILE_SIZE);
            let sitBelow = getTile(fx, sitFy + 1);
            if (getTile(fx, sitFy) === IDS.WATER && sitBelow !== IDS.WATER && BLOCKS[sitBelow] && BLOCKS[sitBelow].solid) {
                player.fishing.vy = 0;
                let floorY = (sitFy + 1) * TILE_SIZE;
                if (player.fishing.y > floorY - 8) player.fishing.y = floorY - 8;
            }
        } else {
            // 不在水中
            player.fishing.inWater = false;
            // 碰到地面反彈或停止。上面是水的話拉回水裡。
            if (BLOCKS[tile] && BLOCKS[tile].solid) {
                let aboveTile = getTile(fx, fy - 1);
                if (aboveTile === IDS.WATER) {
                    player.fishing.y = fy * TILE_SIZE - 8;
                    player.fishing.vy = 0;
                    player.fishing.inWater = true;
                } else {
                    player.fishing.vx = 0;
                    player.fishing.vy = 0;
                }
            }
        }
        
        // 距離限制 (線太長會斷)
        let dist = Math.sqrt(Math.pow(player.fishing.x - player.x, 2) + Math.pow(player.fishing.y - player.y, 2));
        if (dist > 400) {
            player.fishing.active = false;
            spawnFloatText(player.x, player.y, "線斷了!", "#999");
        }
    }
    
    // --- 鉤爪物理 ---
    if (player.hook.active) {
        // 確保鉤爪屬性已定義
        if (!player.hook.vx) player.hook.vx = 0;
        if (!player.hook.vy) player.hook.vy = 0;
        if (player.hook.state === undefined) player.hook.state = 0;
        
        if (player.hook.state === 1) { // 射出
            player.hook.x += player.hook.vx;
            player.hook.y += player.hook.vy;
            
            // 防止鉤爪位置溢出
            if (player.hook.x < 0 || player.hook.x > CHUNK_W*TILE_SIZE || 
                player.hook.y < 0 || player.hook.y > CHUNK_H*TILE_SIZE) {
                player.hook.state = 2; // 超出边界，拉回
            }
            // 碰撞檢測 (碰到方塊)
            let tx = Math.floor(player.hook.x/TILE_SIZE);
            let ty = Math.floor(player.hook.y/TILE_SIZE);
            if (tx >= 0 && tx < CHUNK_W && ty >= 0 && ty < CHUNK_H) {
                let block = BLOCKS[getTile(tx, ty)];
                // 工作台站得上去，卻不是實心。鉤爪穿過去，耐久已經扣了。
                if (block && (block.solid || block.platform)) {
                    player.hook.state = 3; // 鉤住
                    playSound('hit');
                    player.grounded = true; 
                    player.jumpCount = 0; // 重置跳躍
                }
            }
            // 射程限制。已經鉤到的那一下不要又改成收回。
            if (player.hook.state === 1) {
                let dist = Math.sqrt(Math.pow(player.hook.x-player.x, 2) + Math.pow(player.hook.y-player.y, 2));
                if (dist > 300) player.hook.state = 2; // 太遠拉回
            }
        }
        else if (player.hook.state === 2) { // 拉回 (沒鉤中)
            let angle = Math.atan2((player.y+20) - player.hook.y, (player.x+10) - player.hook.x);
            player.hook.x += Math.cos(angle) * 20;
            player.hook.y += Math.sin(angle) * 20;
            let dist = Math.sqrt(Math.pow(player.hook.x-(player.x+10), 2) + Math.pow(player.hook.y-(player.y+20), 2));
            if (dist < 20) releaseHook();
        }
        else if (player.hook.state === 3) {
            let hx = Math.floor(player.hook.x / TILE_SIZE);
            let hy = Math.floor(player.hook.y / TILE_SIZE);
            let held = (hx >= 0 && hx < CHUNK_W && hy >= 0 && hy < CHUNK_H) ? BLOCKS[getTile(hx, hy)] : null;
            // 鉤住的方塊不見了，人還被拉在原地。
            if (!held || !(held.solid || held.platform)) releaseHook();
        }
        // 勾住時不在這裡跳。這裡先跳會把次數清掉，鬆開空白鍵沒有瓶中雲也能再跳一次。
    }
    
    // 檢查是否有二段跳飾品
    let hasCloud = player.inventory.some(i => i.id === IDS.CLOUD_IN_BOTTLE);
    player.maxJumps = hasCloud ? 2 : 1;
    
    // 1. 左右移動
    let move = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) move = -1;
    if (keys['KeyD'] || keys['ArrowRight']) move = 1;
    player.vx += move * ACCEL * gearSpeed(); 
    player.vx *= FRICTION;
    // 防止速度溢出（设置最大水平速度）
    const MAX_HORIZONTAL_SPEED = 8;
    if (player.vx > MAX_HORIZONTAL_SPEED) player.vx = MAX_HORIZONTAL_SPEED;
    if (player.vx < -MAX_HORIZONTAL_SPEED) player.vx = -MAX_HORIZONTAL_SPEED;
    
    // 2. 檢測環境 (水、岩漿、梯子)
    let cx = Math.floor((player.x + player.w / 2) / TILE_SIZE);
    let cy = Math.floor((player.y + player.h / 2) / TILE_SIZE);
    let currentTile = getTile(cx, cy);
    let def = BLOCKS[currentTile];
    
    let inWater = currentTile === IDS.WATER;
    let inLava = currentTile === IDS.LAVA;
    let inWeb = (def && def.slow); // 蜘蛛網減速
    let onRope = (def && def.climbable); // 是否在繩索/鐵鍊上
    if (!onRope) player.leavingRope = false;
    else if (player.leavingRope && (cx !== leavingRopeX || cy !== leavingRopeY)) player.leavingRope = false;
    // 跳開繩子後不要又被黏住。人還沒離開那一格時，不要把往上的速度清掉。
    // 離開的是這一格。下一截繩子還在的話，不能整條一起放掉。
    let climbingRope = onRope && !player.leavingRope;
    
    // --- 蜘蛛網效果 ---
    if (inWeb) { 
        player.vx *= 0.5; 
        player.vy *= 0.5; 
    }
    
    // --- 繩索攀爬邏輯 (新增) ---
    if (climbingRope) {
        player.grounded = true; // 視為著地，可以隨時跳躍離開
        player.jumpCount = 0;   // 重置跳躍次數
        player.vx *= 0.8;       // 在繩子上左右移動變慢
        player.vy = 0;          // **取消重力**
        
        // W/S 上下爬行 (如果按下 W 且沒按 Space，則往上爬)
        if ((keys['KeyW'] || keys['ArrowUp']) && !keys['Space']) {
            player.vy = -3;
        }
        if (keys['KeyS'] || keys['ArrowDown']) {
            player.vy = 3;
        }
    }
    
    // --- 液體物理 (保持不變) ---
    if (inWater || inLava) { 
        player.vx *= (inLava ? 0.4 : 0.6); 
        if (player.vy > 2) player.vy = 2; 
        if (inLava && !hasAcc(IDS.ACC_LAVA)) takeDamage(2); 
    }

    // 3. 應用 X 軸移動
    player.x += player.vx; 
    if (!(move !== 0 && stepUpOne())) handleCollisions(player, true);
    stepLift *= 0.7; if (stepLift < 0.5) stepLift = 0;
    
    // 4. 重力應用 (如果不在繩子上且沒被鉤爪拉住)
    player.lastVy = player.vy; 
    if (!climbingRope && !(player.hook.active && player.hook.state === 3)) { // 只有還勾著時才不掉下去
        player.vy += GRAVITY; 
        if (player.vy > MAX_FALL) player.vy = MAX_FALL;
    }
    
    // 跳躍鬆開鉤爪。勾著的時候跳一下就放開，不要把人拉回去。
    if (player.hook.active && keys['Space'] && !player.jumpKeyHeld) {
        let wasLatched = player.hook.state === 3;
        releaseHook();
        if (wasLatched) player.grounded = true;
    }

    // 鉤爪拉玩家 (在重力之後處理)
    if (player.hook.active && player.hook.state === 3) {
        player.jumpCount = 0; // 重置跳躍計數（鉤爪鉤住時視為著地）
        let angle = Math.atan2(player.hook.y - (player.y+20), player.hook.x - (player.x+10));
        // 將玩家拉向鉤子
        let speed = 8;
        let dist = Math.sqrt(Math.pow(player.hook.x-(player.x+10), 2) + Math.pow(player.hook.y-(player.y+20), 2));
        if (dist > 10) {
            // 分別計算X和Y方向的移動，並分別進行碰撞檢測
            // 這樣可以避免在狹窄空間卡牆或彈飛
            let moveX = Math.cos(angle) * speed;
            let moveY = Math.sin(angle) * speed;
            // 拉的方向要留給碰撞。先把速度清成零，撞進牆時不會把人推出去。
            player.vx = moveX;
            player.vy = moveY;
            
            // 先移動X軸，檢查碰撞
            let oldX = player.x;
            player.x += moveX;
            handleCollisions(player, true); // X軸碰撞檢測
            
            // 如果X軸被阻擋，嘗試只移動Y軸
            if (player.x === oldX && Math.abs(moveX) > 0.1) {
                // X軸無法移動，只移動Y軸
                let oldY = player.y;
                player.y += moveY;
                handleCollisions(player, false); // Y軸碰撞檢測
                
                // 如果Y軸也被阻擋，可能卡在狹窄空間，取消鉤爪
                if (player.y === oldY && Math.abs(moveY) > 0.1) {
                    releaseHook();
                }
            } else {
                // X軸可以移動，繼續移動Y軸
                let oldY = player.y;
                player.y += moveY;
                handleCollisions(player, false); // Y軸碰撞檢測
            }
            player.vx = 0;
            player.vy = 0;
            
            // 防止位置溢出
            if (player.x < 0) player.x = 0;
            if (player.x > CHUNK_W*TILE_SIZE - player.w) player.x = CHUNK_W*TILE_SIZE - player.w;
            if (player.y < 0) player.y = 0;
            if (player.y > CHUNK_H*TILE_SIZE - player.h) {
                releaseHook(); // 超出边界，取消钩爪
                takeDamage(999);
            }
        } else {
            // 距離太近，自動取消鉤爪
            player.vx = 0;
            player.vy = 0;
            releaseHook();
        }
    }
    
    // 5. 跳躍處理 (Space 鍵優先判定為跳躍)
    if (keys['Space']) { // 只用 Space 跳躍，W 留給爬梯子
        // 落地前一點點就按跳，落地時照樣跳得起來
        if (player.jumpKeyHeld && jumpBuffer > 0 && player.grounded && !onRope) player.jumpKeyHeld = false;
        if (!player.jumpKeyHeld) { 
            jumpBuffer = (player.grounded || climbingRope) ? 0 : 7;
            if (player.grounded || climbingRope) { // 在繩子上也可以跳。跳開之後這格不再當地板。
                if (onRope) player.leavingRope = true;
                if (player.leavingRope) { leavingRopeX = cx; leavingRopeY = cy; }
                player.vy = -JUMP_FORCE * gearJump(); 
                player.grounded = false; 
                player.jumpCount = 1;
                playSound('jump');
            }
            else if (player.jumpCount < player.maxJumps) { // 二段跳
                player.vy = -JUMP_FORCE * gearJump();
                player.jumpCount++;
                jumpBuffer = 0;
                createParticle(player.x+10, player.y+30, "#fff", 0.5);
                playSound('jump');
            }
            else if (inWater || inLava) { 
                player.vy = -3; 
            }
            player.jumpKeyHeld = true;
        }
    } else {
        player.jumpKeyHeld = false;
    }
    
    if (jumpBuffer > 0) jumpBuffer--;

    // 6. 應用 Y 軸移動
    player.y += player.vy; 
    player.grounded = false; 
    handleCollisions(player, false);
    
    // 如果落地，重置跳躍計數
    if (player.grounded) {
        player.jumpCount = 0;
    }
    
    if (player.lastVy > 0 && player.vy === 0 && player.grounded && !onRope) { // 下繩子不扣血
        if (player.lastVy > 11 && !softLanding()) takeDamage(1);
    }
    }
    if (player.invincibleTimer > 0) player.invincibleTimer--;
    
    player.regenTimer++;
    // 滿了也要把計時歸零。不然被打掉的第一點，下一幀就補回來。
    if (player.regenTimer > (hasAcc(IDS.ACC_RING) ? 300 : 600)) {
        player.regenTimer = 0;
        if (player.hp < player.maxHp) {
            player.hp++;
            // 防止HP溢出
            if (player.hp > player.maxHp) player.hp = player.maxHp;
            updateHealthUI();
        }
    }
    
    // 魔力回復
    player.manaTimer++;
    if (player.manaTimer > 60) { // 每秒回魔
        player.manaTimer = 0;
        if (player.mana < player.maxMana) {
            player.mana += 1; // 回復速度
            // 防止魔力溢出
            if (player.mana > player.maxMana) player.mana = player.maxMana;
            updateHealthUI(); // 更新介面顯示
        }
    }
    
    // --- 寵物 AI ---
    if (player.pet && player.pet.active) {
        // 簡單跟隨：向玩家移動
        let speed = 2;
        if (player.pet.x < player.x - 30) player.pet.x += speed;
        if (player.pet.x > player.x + 30) player.pet.x -= speed;
        
        // 處理高度：簡單平滑移動
        player.pet.y += (player.y - player.pet.y) * 0.1;
        
        // 如果距離太遠，直接傳送
        let dist = Math.sqrt(Math.pow(player.pet.x-player.x, 2) + Math.pow(player.pet.y-player.y, 2));
        if (dist > 400) {
            player.pet.x = player.x;
            player.pet.y = player.y;
        }
    }
    
    // 飽食跟敏捷、光芒一樣，選單開著也要繼續走。
    if (player.buffs.wellFed > 0) {
        player.buffs.wellFed--;
        // 防止buff时间变成负数
        if (player.buffs.wellFed < 0) player.buffs.wellFed = 0;
        // 屬性加成：回血變快，跑得變快
        if (player.buffs.wellFed > 0 && player.buffs.wellFed % 60 === 0 && player.hp < player.maxHp) {
            player.hp += 1; // 額外回血
            // 防止HP溢出
            if (player.hp > player.maxHp) player.hp = player.maxHp;
            updateHealthUI();
        }
    }

    // 敏捷藥水 (加速)
    if (player.buffs && player.buffs.swiftness > 0) {
        player.buffs.swiftness--;
        // 防止buff时间变成负数
        if (player.buffs.swiftness < 0) player.buffs.swiftness = 0;
        // 簡單增加移動速度：如果是跑步狀態，額外加一點位移
        if (player.buffs.swiftness > 0 && Math.abs(player.vx) > 0.5) {
            let extraMove = (player.vx > 0 ? 0.5 : -0.5);
            player.x += extraMove;
            // 防止位置溢出
            if (player.x < 0) player.x = 0;
            if (player.x > CHUNK_W*TILE_SIZE) player.x = CHUNK_W*TILE_SIZE;
        }
    }
    
    // 光芒藥水 (發光)
    if (player.buffs && player.buffs.shine > 0) {
        player.buffs.shine--;
        // 防止buff时间变成负数
        if (player.buffs.shine < 0) player.buffs.shine = 0;
        if (player.buffs.shine > 0 && frameCount % 5 === 0) {
            createParticle(player.x+10, player.y+20, "rgba(255,255,0,0.5)", 1.0);
        }
        // 實際光照邏輯需要修改 lightMap，這裡僅用粒子特效模擬視覺
    }
    
    // 檢查附近是否有營火
    let nearCampfire = false;
    let campfireCx = playerCenterTx();
    let campfireCy = playerCenterTy();
    for(let ry=-5; ry<=5; ry++) {
        for(let rx=-5; rx<=5; rx++) {
            if(getTile(campfireCx+rx, campfireCy+ry) === IDS.CAMPFIRE) { 
                nearCampfire = true; 
                break; 
            }
        }
        if (nearCampfire) break;
    }
    
    if (nearCampfire) {
        if (player.hp < player.maxHp && frameCount % 60 === 0) { // 每秒回1血
            player.hp++;
            // 防止HP溢出
            if (player.hp > player.maxHp) player.hp = player.maxHp;
            updateHealthUI();
            spawnFloatText(player.x, player.y, "♥", "#ff5252"); // 飄愛心
        }
    }
    
    // 裝備屬性更新
    if (!player.defense) player.defense = 0;
    if (!player.equip) player.equip = { head: 0 };
    
    player.defense = 0;
    if (player.equip.head !== 0 && player.equip.head !== IDS.AIR) {
        let def = BLOCKS[player.equip.head];
        if (def && def.defense) {
            player.defense += def.defense;
            // 礦工頭盔光照
            if (def.light && frameCount % 10 === 0) {
                createParticle(player.x+10, player.y, "rgba(255, 235, 59, 0.3)", 0.5);
            }
        }
    }

    player.defense += gearDefense();

    if(player.x < 0) player.x = 0;
    // 右緣要留出身體的寬度。左上角貼著邊界時，往左走會被地圖外的牆再往外推。
    if (player.x > CHUNK_W*TILE_SIZE - player.w) player.x = CHUNK_W*TILE_SIZE - player.w;
    if(player.y > CHUNK_H*TILE_SIZE) takeDamage(999);
    if(Math.abs(player.vx) > 0.1) { player.facingRight = player.vx > 0; player.anim += 0.2; }

    moveExtras();
    updateMobs();
    updateDrops();
    // 飛行物只在主迴圈走一次。這裡再走，箭、刺、法術、迴旋鏢的速度和計時都會變兩倍。
}

function updateDrops() {
    // 掉落物按自己的時間消失。整批清空會把剛掉的也清掉。
    for (let i = drops.length - 1; i >= 0; i--) {
        let d = drops[i];
        
        // 記錄掉落時間（如果還沒有記錄）
        if (!d.spawnTime) d.spawnTime = frameCount;
        
        // 檢查是否超過5分鐘（18000幀）
        if (frameCount - d.spawnTime >= 18000) {
            drops.splice(i, 1);
            continue;
        }
        
        d.vx *= 0.9;
        d.vy += GRAVITY;
        // 掉落物下落也有上限。太快的話一幀超過一格，會穿過地板。
        if (d.vy > MAX_FALL) d.vy = MAX_FALL;
        // 吸過來的速度也算進移動。左右或往上超過一格，會穿牆。
        if (d.vx > TILE_SIZE - 1) d.vx = TILE_SIZE - 1;
        if (d.vx < 1 - TILE_SIZE) d.vx = 1 - TILE_SIZE;
        if (d.vy < 1 - TILE_SIZE) d.vy = 1 - TILE_SIZE;
        d.x += d.vx; handleCollisions(d, true); d.y += d.vy; handleCollisions(d, false);
        let dist = Math.sqrt(Math.pow(player.x - d.x, 2) + Math.pow(player.y - d.y, 2));
        
        // 檢查是否為剛丟出的物品（60幀 = 約1秒內不吸引，讓它飛出去）
        let isJustThrown = d.justThrown && (frameCount - d.throwTime) < 60;
        let canPull = d.id === IDS.COIN || inventoryCanHold(d.id, 1);
        
        // 放得進才吸過來。剛丟出的先讓它飛出去。
        if (dist < gearPull() && canPull && !isJustThrown) {
            d.vx += (player.x - d.x) * 0.05;
            d.vy += (player.y - d.y) * 0.05;
        }
        
        // 60幀後清除剛丟出標記，恢復正常吸引
        if (d.justThrown && (frameCount - d.throwTime) >= 60) {
            d.justThrown = false;
        }
        
        // 往牆邊丟東西，東西立刻回到背包。看起來沒丟出去。
        if (dist < 20 && !isJustThrown) {
            let n = (typeof d.count === 'number' && d.count > 0) ? d.count : 1;
            if (d.id === IDS.COIN) { // 特殊撿取邏輯：直接加錢，不進背包
                if (!player.coins) player.coins = 0;
                player.coins += n;
                updateUI(); // 更新UI顯示
                playSound('drink'); // 撿錢音效
                drops.splice(i, 1); continue;
            } else {
                let room = inventoryRoom(d.id);
                let take = Math.min(n, room);
                if (take > 0 && addToInventory(d.id, take, d.durability)) {
                    if (take >= n) { drops.splice(i, 1); continue; }
                    d.count = n - take;
                } else {
                    // 背包已滿，不移除掉落物，讓它繼續存在
                    // 使用標記來記錄是否已經顯示過提示，避免每幀觸發
                    if (!d.inventoryFullNotified) {
                        d.inventoryFullNotified = true; // 標記已通知
                        spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
                    }
                    // 停止吸引效果：給掉落物一個反向速度，讓它遠離玩家
                    let angle = Math.atan2(d.y - player.y, d.x - player.x);
                    d.vx = Math.cos(angle) * 2; // 給一個遠離玩家的速度
                    d.vy = Math.sin(angle) * 2;
                    // 掉落物會繼續存在，玩家可以稍後再撿
                }
            }
        }
    }
}

function mobCanBeHurt(m) {
    return !!(m && !m.friendly && !m.passive);
}

function defeatMob(m) {
    if (!m || m._defeated) return;
    m._defeated = true;
    if (m.boss) { BOSS.defeated(m); return; }
    mobLoot(m);
    if (m.type === 'zombie' || m.type === 'skeleton') spawnDrop(m.x, m.y, IDS.IRON_ORE);
    if (m.type === 'demon_eye') spawnDrop(m.x, m.y, IDS.TORCH);
    if (m.type === 'eater') spawnDrop(m.x, m.y, IDS.EBONSTONE);
    if (m.type === 'hornet' && Math.random() < 0.3) spawnDrop(m.x, m.y, IDS.STINGER);
}

function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        let p = projectiles[i]; if (!p) continue;
        // 确保投射物属性已定义
        if (!p.damage) p.damage = 1; // 默认伤害
        if (!p.vx) p.vx = 0;
        if (!p.vy) p.vy = 0;
        
        // 只有箭要下墜。刺、法術、星星、迴旋鏢是瞄準射出去的。
        if (p.type === 'arrow') {
            p.vy += GRAVITY * 0.5;
            // 箭的下落也有上限。太快的話一幀超過一格，會穿過地板。
            if (p.vy > MAX_FALL) p.vy = MAX_FALL;
        }
        shotStep(p);
        p.x += p.vx;
        p.y += p.vy;
        p.angle = Math.atan2(p.vy, p.vx);
        let tx = Math.floor(p.x / TILE_SIZE);
        let ty = Math.floor(p.y / TILE_SIZE);
        let hit = false;
        // 畫面外不是基岩。星星從鏡頭上方生出來，出界被當成撞牆，立刻消失。
        if (tx >= 0 && tx < CHUNK_W && ty >= 0 && ty < CHUNK_H) {
            let block = BLOCKS[tiles[ty * CHUNK_W + tx]];
            if (block && block.solid && !p.ghost) hit = true;
        }
        if (p.life !== undefined && --p.life <= 0) hit = true;

        if (!hit) {
            if (p.hostile || p.type === 'stinger') {
                if (p.x > player.x && p.x < player.x + player.w && p.y > player.y && p.y < player.y + player.h) {
                    takeDamage(tierDmg(p.damage));
                    hit = true;
                }
            } else for (let j = mobs.length - 1; j >= 0; j--) {
                let m = mobs[j];
                if (p.x > m.x && p.x < m.x + m.w && p.y > m.y && p.y < m.y + m.h) {
                    if (!mobCanBeHurt(m) || (p.pierce && p._hitMobs && p._hitMobs.indexOf(m) !== -1)) continue;
                    shotHit(p, m);
                    if (p.type === 'boomerang') {
                        if (!p._hitMobs) p._hitMobs = [];
                        if (p._hitMobs.indexOf(m) !== -1) continue;
                        p._hitMobs.push(m);
                    }
                    // 确保伤害有效
                    if (p.damage && !isNaN(p.damage) && p.damage > 0) {
                        // 確保怪物HP屬性已定義
                        if (m.hp === undefined) m.hp = m.maxHp || 3;
                        if (m.maxHp === undefined) m.maxHp = m.hp || 3;
                        
                        m.hp -= p.damage;
                        // 防止HP變成負數
                        if (m.hp < 0) m.hp = 0;
                        // 防止HP超過maxHp（雖然不應該發生，但作為安全措施）
                        if (m.hp > m.maxHp) m.hp = m.maxHp;
                        
                        // --- 加入這行：弓箭傷害飄字 ---
                        spawnFloatText(m.x + m.w / 2, m.y, String(Math.floor(p.damage)), "#ffeb3b");
                    }

                    // 確保怪物速度屬性已定義
                    if (m.vx === undefined) m.vx = 0;
                    if (m.vy === undefined) m.vy = 0;
                    m.vx = (p.vx > 0 ? 3 : -3);
                    m.vy = -2;
                    createParticle(m.x + m.w / 2, m.y + m.h / 2, m.color, 0.5);
                    if (m.hp <= 0) {
                        defeatMob(m);
                        mobs.splice(j, 1);
                        createParticle(m.x + m.w / 2, m.y + m.h / 2, m.color, 1.0);
                    }
                    hit = !(p.pierce && --p.pierce > 0);
                    playSound('hit');
                    break;
                }
            }
        }
        // 迴旋鏢邏輯
        if (p.type === 'boomerang') {
            if (!p.timer) p.timer = 0; // 初始化timer
            if (p.angle === undefined) p.angle = 0; // 初始化angle
            p.timer++;
            p.angle += 0.5; // 旋轉
            if (p.returnState === undefined) p.returnState = false; // 初始化returnState
            if (!p.returnState) {
                // 飛出階段
                if (p.timer > 30 || hit) { // 飛一段時間或撞牆後返回
                    p.returnState = true;
                    hit = false; // 迴旋鏢撞牆不消失，而是返回
                }
            } else {
                // 飛回階段
                let angleToPlayer = Math.atan2((player.y+20) - p.y, (player.x+10) - p.x);
                let speed = 12;
                p.vx = Math.cos(angleToPlayer) * speed;
                p.vy = Math.sin(angleToPlayer) * speed;
                
                // 接住看有沒有回到身上。飛向身體中間，卻用左上角量，距離差超過 20，鏢會停在身上再也丟不出去。
                if (distToRect(p.x, p.y, player) < 12) {
                    projectiles.splice(i, 1);
                    continue;
                }
            }
        }
        
        if (hit && p.type !== 'boomerang') {
            shotEnd(p);
            createParticle(p.x, p.y, "#fff", 0.3);
            projectiles.splice(i, 1);
            continue; // 這一發已經刪了。再刪一次會把旁邊那發清掉。
        }
        // 往外飛才算離開。剛生在地圖外、還往裡面飛的不要清掉。往上飛出地圖也要清，不然法術和刺會一直留著。
        let flewOut = (p.x < 0 && p.vx <= 0) || (p.x > CHUNK_W * TILE_SIZE && p.vx >= 0) || (p.y < 0 && p.vy <= 0) || p.y > CHUNK_H * TILE_SIZE;
        if (flewOut) {
            if (p.type !== 'boomerang') projectiles.splice(i, 1);
            else if (p.returnState) projectiles.splice(i, 1); // 迴旋鏢飛回時才消失
        }
    }
}

function updateMobs() {
    let time = gameTime / DAY_LEN;
    // 6点~18点是白天（time >= 0.25 && time < 0.75），其他时间是夜晚
    let isDay = time >= 0.25 && time < 0.75;
    for (let i = mobs.length - 1; i >= 0; i--) {
        let m = mobs[i]; if (!m) continue;
        let dist = Math.sqrt(Math.pow(player.x - m.x, 2) + Math.pow(player.y - m.y, 2));
        
        if (m.boss) { BOSS.update(m, i); continue; } // 魔王都在 adventure_boss.js
        if (m.npc) { NPC.walk(m); continue; }
        // --- 普通怪物邏輯 ---
        // 確保怪物基本屬性已定義
        if (m.hp === undefined) m.hp = m.maxHp || 3;
        if (m.maxHp === undefined) m.maxHp = m.hp || 3;
        if (m.vx === undefined) m.vx = 0;
        if (m.vy === undefined) m.vy = 0;
        if (m.grounded === undefined) m.grounded = false;
        
        // 防止HP變成負數或超過maxHp
        if (m.hp < 0) m.hp = 0;
        if (m.hp > m.maxHp) m.hp = m.maxHp;
        
        if (m.type === 'zombie' && isDay) {
            let tx = Math.floor((m.x + m.w/2) / TILE_SIZE); let ty = Math.floor(m.y / TILE_SIZE);
            let exposed = tx >= 0 && tx < CHUNK_W;
            if (exposed) {
                for (let y = ty - 1; y >= 0; y--) {
                    if (blocksSun(tiles[y * CHUNK_W + tx])) { exposed = false; break; }
                }
            }
            if (exposed && Math.random()<0.01) { 
                m.hp--; 
                if (m.hp < 0) m.hp = 0; // 防止HP變成負數
                createParticle(m.x+Math.random()*m.w, m.y, "#ff5722", 0.5); 
            }
        }
        if (m.hp <= 0) {
            // 這幀已經沒血。再往下走還會撞到玩家。
            defeatMob(m);
            mobs.splice(i, 1);
            continue;
        }
        if (dist < 400) {
            // --- 惡魔眼 (飛行) ---
            if (ADV_AI[m.type]) ADV_AI[m.type](m, dist);
            else if (m.type === 'demon_eye') {
                let angle = Math.atan2((player.y-20) - m.y, player.x - m.x);
                m.vx += Math.cos(angle) * 0.15; 
                m.vy += Math.sin(angle) * 0.15;
                if(m.vx > 3) m.vx = 3; if(m.vx < -3) m.vx = -3;
                if(m.vy > 3) m.vy = 3; if(m.vy < -3) m.vy = -3;
            }
            // --- 靈魂吞噬者 AI (類似惡魔眼，但衝刺速度更快) ---
            else if (m.type === 'eater') {
                let angle = Math.atan2((player.y) - m.y, player.x - m.x);
                m.vx += Math.cos(angle) * 0.25; // 加速度更快
                m.vy += Math.sin(angle) * 0.25;
                if(m.vx > 5) m.vx = 5; if(m.vx < -5) m.vx = -5;
                if(m.vy > 5) m.vy = 5; if(m.vy < -5) m.vy = -5;
            }
            // --- 黃蜂 AI (飛行，保持距離，射擊) ---
            else if (m.type === 'hornet') {
                // 保持距離
                let dist = Math.sqrt(Math.pow(player.x - m.x, 2) + Math.pow(player.y - m.y, 2));
                if (dist < 100) {
                    // 太近，後退
                    let angle = Math.atan2(m.y - player.y, m.x - player.x);
                    m.vx += Math.cos(angle) * 0.2;
                    m.vy += Math.sin(angle) * 0.2;
                } else if (dist > 200) {
                    // 太遠，靠近
                    let angle = Math.atan2((player.y) - m.y, player.x - m.x);
                    m.vx += Math.cos(angle) * 0.15;
                    m.vy += Math.sin(angle) * 0.15;
                }
                if(m.vx > 4) m.vx = 4; if(m.vx < -4) m.vx = -4;
                if(m.vy > 4) m.vy = 4; if(m.vy < -4) m.vy = -4;
                
                // 射擊邏輯
                if (!m.shootTimer) m.shootTimer = 0;
                m.shootTimer++;
                if (m.shootTimer > 60 && dist < 300) { // 每60幀射一次
                    let angle = Math.atan2((player.y+20) - (m.y+m.h/2), (player.x+10) - (m.x+m.w/2));
                    projectiles.push({
                        x: m.x + m.w/2, y: m.y + m.h/2,
                        vx: Math.cos(angle) * 8, vy: Math.sin(angle) * 8,
                        damage: 3, type: 'stinger', color: '#212121', angle: angle
                    });
                    m.shootTimer = 0;
                    playSound('shoot');
                }
            }
            // --- 兔子：隨機跳躍 ---
            else if (m.type === 'bunny') {
                if (Math.random() < 0.02 && m.grounded) {
                    m.vx = (Math.random() - 0.5) * 4;
                    m.vy = -4;
                }
            }
            // --- 螢火蟲：隨機飛行 ---
            else if (m.type === 'firefly') {
                if (Math.random() < 0.1) {
                    m.vx += (Math.random() - 0.5) * 0.5;
                    m.vy += (Math.random() - 0.5) * 0.5;
                    // 晚上發光效果
                    if (Math.random() < 0.1) createParticle(m.x, m.y, "#76ff03", 0.5);
                }
                // 限制範圍
                if(m.vx > 1) m.vx=1; if(m.vx < -1) m.vx=-1;
                if(m.vy > 1) m.vy=1; if(m.vy < -1) m.vy=-1;
            }
            // --- 地面怪物 (殭屍/史萊姆/骷髏) ---
            // 商人不跟殭屍一起跳。前面有牆時這段會把往上的速度設好，後面只清左右速度，商人就會自己跳起來。
            else if (m.type !== 'merchant') {
                let speed = (m.type === 'skeleton') ? 0.25 : (m.type === 'zombie' ? 0.15 : 0.2);
                if (player.x > m.x + 10) m.vx += speed; else if (player.x < m.x - 10) m.vx -= speed;
                
                if (m.grounded) { // 跳躍邏輯
                    let frontX = m.x + (m.vx > 0 ? m.w + 5 : -5);
                    let frontTx = Math.floor(frontX / TILE_SIZE);
                    let headTy = Math.floor(m.y / TILE_SIZE);
                    let footTy = Math.floor((m.y + m.h - 1) / TILE_SIZE);
                    let blocked = false;
                    // 一格高的階梯在腳邊。只看頭頂那一列會以為前面是空的。
                    for (let ty = headTy; ty <= footTy; ty++) {
                        let id = getTile(frontTx, ty);
                        if (BLOCKS[id] && BLOCKS[id].solid && !BLOCKS[id].platform) blocked = true;
                    }
                    if (blocked || ((m.type === 'slime' || m.type === 'lavaslime' || m.type === 'iceslime') && Math.random() < 0.02)) {
                        m.vy = -6;
                    }
                }
            }
        }
        // --- 商人行為 ---
        if (m.type === 'merchant') {
            m.vx = 0; // 暫時讓他站著不動，或者只在白天走動
            let time = gameTime / DAY_LEN;
            // 6点~18点是白天（time >= 0.25 && time < 0.75），其他时间是夜晚
            let isDay = time >= 0.25 && time < 0.75;
            if (isDay && Math.random() < 0.01) m.vx = (Math.random()-0.5)*2;
            m.vy += GRAVITY;
        m.x += m.vx; handleCollisions(m, true);
        m.y += m.vy; m.grounded = false; handleCollisions(m, false);
            continue; // 跳過攻擊邏輯
        }
        
        // 重力與阻力
        m.vx *= m.chill > 0 ? (m.chill--, 0.6) : 0.9;
        if (!m.fly) m.vy += GRAVITY; else m.vy *= 0.95; // 飛行怪無重力
        
        // 防止怪物速度溢出（设置最大速度）
        const MAX_MOB_SPEED = 10;
        if (m.vx > MAX_MOB_SPEED) m.vx = MAX_MOB_SPEED;
        if (m.vx < -MAX_MOB_SPEED) m.vx = -MAX_MOB_SPEED;
        if (m.vy > MAX_FALL) m.vy = MAX_FALL;
        if (m.vy < -MAX_MOB_SPEED) m.vy = -MAX_MOB_SPEED;
        
        m.x += m.vx; 
        if (!m.ghost) handleCollisions(m, true); // 幽靈會穿牆
        m.y += m.vy; 
        m.grounded = false; 
        if (!m.ghost) handleCollisions(m, false);
        
        // 防止怪物位置溢出
        if (m.x < 0) m.x = 0;
        if (m.x > CHUNK_W*TILE_SIZE) m.x = CHUNK_W*TILE_SIZE;
        if (m.y < 0) m.y = 0;
        if (m.y > CHUNK_H * TILE_SIZE) { mobs.splice(i, 1); continue; }
        // 被动生物（firefly, bunny）和友好NPC（merchant）不会造成伤害
        if (player.invincibleTimer <= 0 && !m.passive && !m.friendly && rectIntersect(player, m)) {
            // 確保怪物傷害屬性已定義
            let mobDamage = (m.dmg !== undefined && m.dmg > 0) ? m.dmg : 1;
            // 死掉重生之後不要再被這一擊彈飛。
            if (!takeDamage(mobDamage)) {
                player.vx = (player.x < m.x ? -5 : 5);
                player.vy = -3;
            }
        }
        if (m.hp <= 0) {
            defeatMob(m);
            mobs.splice(i, 1);
        }
    }
}

function updateMobSpawning() {
    let playerTileX = Math.floor(player.x / TILE_SIZE);
    let playerTileY = Math.floor(player.y / TILE_SIZE);
    let viewRange = 40; // 视野范围（格数）- 使用圆形距离
    
    // 计算玩家视野范围内各类生物的数量（使用圆形距离）
    let nearbyHostileMobs = 0;
    let nearbyBunnies = 0;  // 兔子数量（独立统计）
    let nearbyFireflies = 0; // 萤火虫数量（独立统计）
    for (let m of mobs) {
        let mobTileX = Math.floor(m.x / TILE_SIZE);
        let mobTileY = Math.floor(m.y / TILE_SIZE);
        let distX = mobTileX - playerTileX;
        let distY = mobTileY - playerTileY;
        let dist = Math.sqrt(distX * distX + distY * distY); // 圆形距离
        if (dist <= viewRange) {
            if (!m.friendly && !m.passive) {
                nearbyHostileMobs++; // 敌对怪物
            } else if (m.passive) {
                // 分别统计兔子和萤火虫
                if (m.type === 'bunny') nearbyBunnies++;
                else if (m.type === 'firefly') nearbyFireflies++;
            }
        }
    }
    
    // 清理远处的怪物（无论数量多少都要清理）
    for (let i = mobs.length - 1; i >= 0; i--) {
        let m = mobs[i];
        // 商人不会被清理（应该一直存在）
        if (m.friendly) continue;
        // 魔王不會因為跑遠被清掉。召喚道具已經用掉，清掉就沒有戰利品。
        if (m.boss) continue;
        let mobTileX = Math.floor(m.x / TILE_SIZE);
        let mobTileY = Math.floor(m.y / TILE_SIZE);
        let distX = mobTileX - playerTileX;
        let distY = mobTileY - playerTileY;
        let dist = Math.sqrt(distX * distX + distY * distY);
        // 被动生物和敌对怪物都会在距离太远时被清理
        if (dist > viewRange * 1.5) mobs.splice(i, 1);
    }
    
    // 生怪概率：調低至 8%（原本 15%）
    if (Math.random() > 0.08) return;
    
    // 生成位置：玩家左右10-20格
    let dist = 10 + Math.floor(Math.random() * 10); 
    let dir = Math.random() > 0.5 ? 1 : -1; 
    let spawnX = playerTileX + (dist * dir);

    if (spawnX < 0 || spawnX >= CHUNK_W) return;

    let time = gameTime / DAY_LEN;
    // 6点~18点是白天（time >= 0.25 && time < 0.75），其他时间是夜晚
    let isNight = time < 0.25 || time >= 0.75;

    // 生怪只抽一層實心地面。雲和蓋的地板不算，沒抽中就這次不生。
    let floors = [];
    for (let y = 0; y < CHUNK_H - 1; y++) {
        if (tiles[y * CHUNK_W + spawnX] === IDS.AIR && Math.abs(y - playerTileY) <= 20 && isSpawnGround(tiles[(y + 1) * CHUNK_W + spawnX])) floors.push(y);
    }
    if (floors.length === 0) return;
    let surfaceY = playerTileY;
    for (let testY = Math.max(0, playerTileY - 50); testY < Math.min(CHUNK_H - 1, playerTileY + 50); testY++) {
        if (tiles[testY * CHUNK_W + spawnX] === IDS.AIR && isSpawnGround(tiles[(testY + 1) * CHUNK_W + spawnX])) {
            surfaceY = testY;
            break;
        }
    }
    let y = floors[Math.floor(Math.random() * floors.length)];
    let idx = y * CHUNK_W + spawnX;
    let belowIdx = (y + 1) * CHUNK_W + spawnX;
    let groundId = tiles[belowIdx];
            // 被動生物生成 (只在地表附近，使用找到的surfaceY)
            // 兔子和萤火虫有独立的数量限制，互不影响
            if (Math.abs(y - surfaceY) < 10) {
                let isDay = !isNight;
                // 兔子：白天，在草地或泥土上生成，独立限制最多5只
                if (isDay && nearbyBunnies < 5 && isPlantSoil(tiles[belowIdx]) && Math.random() < 0.01) { // 調低：10% -> 1%
                    spawnMob(spawnX * TILE_SIZE, y * TILE_SIZE, 'bunny');
                    return;
                }
                // 萤火虫：夜晚，在空中生成，独立限制最多5只
                if (isNight && nearbyFireflies < 5 && tiles[idx] === IDS.AIR && Math.random() < 0.01) { // 調低：10% -> 1%
                    spawnMob(spawnX * TILE_SIZE, y * TILE_SIZE, 'firefly');
                    return;
                }
            }
            
            const type = tierSwap(pickHostile(spawnX, y, groundId, isNight, nearbyHostileMobs), spawnX, y);
            if (!type) return;
            spawnMob(spawnX * TILE_SIZE, y * TILE_SIZE - (NEW_MOBS[type] && NEW_MOBS[type].h > 32 ? 8 : 0), type);
            createParticle(spawnX * TILE_SIZE, y * TILE_SIZE, "#fff", 1.0);
}

function explode(tileX, tileY) {
    playSound('explode');
    let radius = 4;
    for(let y = tileY - radius; y <= tileY + radius; y++) {
        for(let x = tileX - radius; x <= tileX + radius; x++) {
            if (x >= 0 && x < CHUNK_W && y >= 0 && y < CHUNK_H) {
                let dist = Math.sqrt(Math.pow(x-tileX, 2) + Math.pow(y-tileY, 2));
                if (dist <= radius) {
                    let id = tiles[y*CHUNK_W+x];
                    // 野外寶箱和天域寶箱挖不掉，炸藥也不該直接清掉。清掉不會掉原本的戰利品。
                    if (id !== IDS.BEDROCK && id !== IDS.AIR && id !== IDS.LOOT_CHEST && id !== IDS.SKYWARE_CHEST && id !== IDS.GOLD_CHEST && id !== IDS.SHADOW_CHEST && id !== IDS.LOCKED_CHEST && !(BLOCKS[id].need >= 4)) {
                        // --- 箱子破壞處理（必須在 setTile 之前）---
                        if (id === IDS.CHEST) {
                            // 檢查箱子內是否有物品
                            let chestKey = `${x}_${y}`;
                            let chestItems = chestData[chestKey];
                            if (chestItems && Array.isArray(chestItems)) {
                                spillChest(chestItems, x * TILE_SIZE + 10, y * TILE_SIZE + 10);
                                delete chestData[chestKey];
                            }
                            closeChestAt(x, y);
                        }
                        // 爆炸清掉傳送點。門的另一格一起拆，只留一扇關著的門可撿。
                        let salvageId = id;
                        if (id === IDS.TELEPORTER) {
                            let ti = teleporters.findIndex(t => t.x === x && t.y === y);
                            if (ti !== -1) teleporters.splice(ti, 1);
                        }
                        if (id === IDS.SIGN) delete signData[x + '_' + y];
                        if (id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) {
                            let aboveId = y > 0 ? tiles[(y - 1) * CHUNK_W + x] : IDS.AIR;
                            let belowId = y < CHUNK_H - 1 ? tiles[(y + 1) * CHUNK_W + x] : IDS.AIR;
                            if (aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN) setTile(x, y - 1, IDS.AIR);
                            if (belowId === IDS.DOOR_CLOSED || belowId === IDS.DOOR_OPEN) setTile(x, y + 1, IDS.AIR);
                            salvageId = IDS.DOOR_CLOSED;
                        }
                        setTile(x, y, IDS.AIR);
                        createParticle(x*TILE_SIZE, y*TILE_SIZE, "#555", 1.0);
                        if (Math.random() < 0.3) spawnDrop(x*TILE_SIZE, y*TILE_SIZE, salvageId);
                    }
                }
            }
        }
    }
    let worldX = tileX * TILE_SIZE; let worldY = tileY * TILE_SIZE;
    let expRadius = radius * TILE_SIZE;
    // 爆炸看身體有沒有進到範圍。用左上角的話，人站在右下方會沒受傷。
    let distP = distToRect(worldX, worldY, player);
    if (distP < expRadius) takeDamage(3);
    for(let i=mobs.length-1; i>=0; i--) {
        let m = mobs[i];
        let distM = distToRect(worldX, worldY, m);
        if(distM < expRadius && mobCanBeHurt(m)) { 
            m.hp -= 5; 
            spawnFloatText(m.x + m.w/2, m.y, String(5), "#ffeb3b");
            createParticle(m.x, m.y, m.color, 1.0); 
            if(m.hp <= 0) {
                defeatMob(m);
                mobs.splice(i, 1);
            } 
        }
    }
}

function isPlacedBuild(id) {
    // 玻璃、紅磚、炸藥也是人鋪的。沒算進去的話，上面會生怪，旁邊會長蜘蛛網。
    return id === IDS.FURNACE || id === IDS.WORKBENCH || id === IDS.ANVIL ||
        id === IDS.CHEST || id === IDS.BED || id === IDS.CAMPFIRE ||
        id === IDS.TELEPORTER || id === IDS.TABLE || id === IDS.CHAIR ||
        id === IDS.BOOKSHELF || id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN ||
        id === IDS.SIGN || id === IDS.LANTERN || id === IDS.FENCE ||
        id === IDS.COOKING_POT || id === IDS.CLAY_POT || id === IDS.TORCH ||
        id === IDS.SAPLING || id === IDS.WHEAT_CROP || id === IDS.WHEAT_RIPE ||
        id === IDS.BRICKS || id === IDS.PLANKS || id === IDS.WOOD || id === IDS.WOOD_PLATFORM ||
        id === IDS.GLASS || id === IDS.RED_BRICK || id === IDS.TNT || id === IDS.TOMBSTONE ||
        id === IDS.GEMSPARK_RED || id === IDS.GEMSPARK_BLUE || id === IDS.GEMSPARK_GREEN ||
        id === IDS.ROPE || id === IDS.CHAIN || !!(BLOCKS[id] && BLOCKS[id].build) || !!CROPS[id];
}

function isSpawnGround(id) {
    let block = BLOCKS[id];
    return !!(block && block.solid && !isPlacedBuild(id));
}

// 叢林草也是草地。鋤地、種樹、告示牌、樹苗和再生的花都要認它。
function isGrassGround(id) {
    return id === IDS.GRASS || id === IDS.JUNGLE_GRASS;
}
function isPlantSoil(id) {
    return id === IDS.DIRT || isGrassGround(id);
}

function nearPlacedBuild(x, y) {
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (isPlacedBuild(getTile(x + dx, y + dy))) return true;
        }
    }
    return false;
}

function buriedForOre(x, y) {
    let dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let d of dirs) {
        let nid = getTile(x + d[0], y + d[1]);
        let block = BLOCKS[nid];
        if (!block || !block.solid || isPlacedBuild(nid)) return false;
    }
    return true;
}

// 下面是火把、花、繩子這類不實心的東西時，液體不能掉進去，但也不能卡死。
// 同一輪不要連走。剛流過去的那格再算一次，水會在一次更新裡橫越整個畫面。
function flowLiquidSideways(x, y, id, arrived) {
    let flowDir = Math.random() > 0.5 ? 1 : -1;
    let targetX = x + flowDir;
    if (targetX < 0 || targetX >= CHUNK_W) return;
    let targetIdx = y * CHUNK_W + targetX;
    if (tiles[targetIdx] !== IDS.AIR) return;
    carryPaint(y * CHUNK_W + x, targetIdx);
    tiles[targetIdx] = id;
    tiles[y * CHUNK_W + x] = IDS.AIR;
    clearPaintIfBare(x, y);
    if (arrived) arrived.add(targetIdx);
}

function updateWorldLogic() {
    // 召喚商人 (如果沒有商人 且 玩家有錢 > 50)
    // 或者商人離玩家太遠時，在玩家附近重新生成
    if (frameCount % 1200 === 0) { // 每20秒檢查一次，避免太頻繁
        let existingMerchant = mobs.find(m => m.type === 'merchant');
        const MERCHANT_MAX_DISTANCE_TILES = 300; // 商人最大距離（格數），超過此距離會重新生成
        const MERCHANT_MAX_DISTANCE = MERCHANT_MAX_DISTANCE_TILES * TILE_SIZE; // 轉換為像素
        
        // 檢查現有商人是否離玩家太遠
        if (existingMerchant) {
            let distX = existingMerchant.x - player.x;
            let distY = existingMerchant.y - player.y;
            let dist = Math.sqrt(distX * distX + distY * distY);
            
            // 如果商人離玩家太遠（超過500格），移除舊商人並在玩家附近重新生成
            if (dist > MERCHANT_MAX_DISTANCE && player.coins >= 50) {
                // 移除舊商人
                let merchantIndex = mobs.indexOf(existingMerchant);
                if (merchantIndex !== -1) {
                    mobs.splice(merchantIndex, 1);
                }
                existingMerchant = null; // 標記為沒有商人，讓下面的邏輯重新生成
            }
        }
        
        // 如果沒有商人（或剛被移除）且玩家有錢 >= 50，生成新商人
        if (!existingMerchant && player.coins >= 50) {
            // 在玩家附近寻找安全位置生成商人（左右200-400像素范围内）
            let spawnOffset = (Math.random() > 0.5 ? 1 : -1) * (200 + Math.random() * 200);
            let merchantX = player.x + spawnOffset;
            let merchantTileX = Math.floor(merchantX / TILE_SIZE);
            
            // 确保在地图范围内
            if (merchantTileX < 0) merchantTileX = 0;
            if (merchantTileX >= CHUNK_W) merchantTileX = CHUNK_W - 1;
            
            // 商人站在離玩家最近的地面。從最上面向下找到的第一塊，常常是樹葉或天空島。
            let groundY = null;
            let bestDist = Infinity;
            let playerTileY = Math.floor(player.y / TILE_SIZE);
            for (let y = 0; y < CHUNK_H - 1; y++) {
                let idx = y * CHUNK_W + merchantTileX;
                let belowIdx = (y + 1) * CHUNK_W + merchantTileX;
                let belowId = tiles[belowIdx];
                if (tiles[idx] === IDS.AIR && belowId !== IDS.AIR &&
                    belowId !== IDS.WATER && belowId !== IDS.LAVA &&
                    BLOCKS[belowId] && BLOCKS[belowId].solid) {
                    let d = Math.abs(y - playerTileY);
                    if (d < bestDist) {
                        bestDist = d;
                        groundY = y * TILE_SIZE;
                    }
                }
            }
            
            // 如果找到地面，生成商人
            if (groundY !== null) {
                spawnMob(merchantTileX * TILE_SIZE, groundY, 'merchant');
                spawnFloatText(merchantTileX * TILE_SIZE, groundY, "商人到達!", "#ffd700");
            }
        }
    }
    
    // 從下往上掃描，讓水流更自然（只掃描玩家視野範圍內，性能優化）
    let playerTileX = Math.floor(player.x / TILE_SIZE);
    let playerTileY = Math.floor(player.y / TILE_SIZE);
    let viewRangeX = Math.floor(width / TILE_SIZE) + 10; // 視野範圍X
    let viewRangeY = Math.floor(height / TILE_SIZE) + 10; // 視野範圍Y
    let startX = Math.max(0, playerTileX - viewRangeX);
    let endX = Math.min(CHUNK_W, playerTileX + viewRangeX);
    let startY = Math.max(0, playerTileY - viewRangeY);
    let endY = Math.min(CHUNK_H, playerTileY + viewRangeY);
    let liquidArrived = new Set();
    
    for (let y = endY - 1; y >= startY; y--) {
        // 隨機掃描方向，避免水流偏一邊
        let scanStartX = Math.random() > 0.5 ? startX : endX - 1;
        let dir = scanStartX === startX ? 1 : -1;
        
        for (let i = 0; i < (endX - startX); i++) {
            let x = scanStartX + (i * dir);
            if (x < startX || x >= endX) continue;
            let idx = y * CHUNK_W + x;
            if (liquidArrived.has(idx)) continue;
            let id = tiles[idx];
            // 1. 小麥生長邏輯
            // 小麥沒有耕地就不熟。種子只能種在耕地上，土挖掉以後不能懸空變熟。
            // 耕地沒了，麥子不能懸在空中。掉落跟收割一樣。
            if ((id === IDS.WHEAT_CROP || id === IDS.WHEAT_RIPE) && getTile(x, y + 1) !== IDS.TILLED_DIRT) {
                setTile(x, y, IDS.AIR);
                spawnDrop(x * TILE_SIZE, y * TILE_SIZE, IDS.WHEAT);
                if (id === IDS.WHEAT_RIPE || Math.random() < 0.5) spawnDrop(x * TILE_SIZE, y * TILE_SIZE, IDS.SEEDS);
            } else if (id === IDS.WHEAT_CROP && getTile(x, y + 1) === IDS.TILLED_DIRT && Math.random() < (PROG.rain ? 0.01 : 0.005)) {
                setTile(x, y, IDS.WHEAT_RIPE);
            }
            
            if (CROPS[id]) cropStep(id, x, y);
            if (DEVICE[id]) deviceStep(id, x, y);
            // 2. 樹木生長
            if (id === IDS.SAPLING) {
                // 土沒了，樹苗不能懸在空中。掉回樹苗。
                let belowId = getTile(x, y + 1);
                if (!isPlantSoil(belowId)) {
                    setTile(x, y, IDS.AIR);
                    spawnDrop(x * TILE_SIZE, y * TILE_SIZE, IDS.SAPLING);
                } else if (Math.random() < 0.005) {
                let treeH = 5 + Math.floor(Math.random() * 5);
                let canGrow = true;
                // 檢查上方空間：需要足夠的空間讓樹木生長
                for(let h=1; h<=treeH+2; h++) {
                    if (y-h < 0 || tiles[(y-h)*CHUNK_W+x] !== IDS.AIR) canGrow = false;
                }
                if (canGrow) {
                    // 人還站在樹苗上就先不長。長出來會把人關進樹幹。
                    let bodyInTree = false;
                    let treeCells = [];
                    for (let h = 0; h < treeH; h++) treeCells.push([x, y - h]);
                    let topY = y - treeH;
                    for (let ly = -3; ly <= 1; ly++) for (let lx = -3; lx <= 3; lx++) {
                        if (lx * lx + ly * ly <= 8) {
                            let wx = x + lx, wy = topY + ly;
                            if (wx >= 0 && wx < CHUNK_W && wy >= 0 && wy < CHUNK_H && tiles[wy * CHUNK_W + wx] === IDS.AIR) {
                                treeCells.push([wx, wy]);
                            }
                        }
                    }
                    for (let cell of treeCells) {
                        if (tileOverlapsBody(cell[0], cell[1])) bodyInTree = true;
                    }
                    if (!bodyInTree) {
                    for(let h=0; h<treeH; h++) { 
                        setTile(x, y-h, IDS.WOOD); 
                        // 樹長大不拆背景牆。原木不透明，牆會被擋住，砍掉樹還在。
                    }
                    for(let ly=-3; ly<=1; ly++) for(let lx=-3; lx<=3; lx++) { 
                        if(lx*lx + ly*ly <= 8) { 
                            let wx = x+lx, wy = topY+ly;
                            if(wx>=0 && wx<CHUNK_W && wy>=0 && wy<CHUNK_H) {
                                let tidx = wy*CHUNK_W+wx;
                                if(tiles[tidx] === IDS.AIR) setTile(wx, wy, IDS.LEAVES);
                            }
                        }
                    }
                    }
                }
                }
            }
            // 2. 簡易水流物理
            if (id === IDS.WATER) {
                let belowIdx = (y + 1) * CHUNK_W + x;
                if (y < CHUNK_H - 1) {
                    let belowId = tiles[belowIdx];
                    // 向下流
                    if (belowId === IDS.AIR) {
                        carryPaint(idx, belowIdx);
                        tiles[belowIdx] = IDS.WATER;
                        tiles[idx] = IDS.AIR;
                        clearPaintIfBare(x, y);
                        continue;
                    }
                    // 遇岩漿變石頭。人還在這兩格就先不變，免得被關進石頭。
                    else if (belowId === IDS.LAVA) {
                        if (!tileOverlapsBody(x, y) && !tileOverlapsBody(x, y + 1)) {
                        tiles[belowIdx] = IDS.STONE;
                        tiles[idx] = IDS.STONE;
                        createParticle(x*TILE_SIZE, y*TILE_SIZE, "#555", 1.0);
                        playSound('mine');
                        }
                        continue;
                    }
                }
                // 向左右流
                if (y < CHUNK_H - 1) flowLiquidSideways(x, y, IDS.WATER, liquidArrived);
            }
            // 2.5. 岩漿流動物理 (比照水流)
            if (id === IDS.LAVA) {
                let belowIdx = (y + 1) * CHUNK_W + x;
                if (y < CHUNK_H - 1) {
                    let belowId = tiles[belowIdx];
                    // 向下流
                    if (belowId === IDS.AIR) {
                        carryPaint(idx, belowIdx);
                        tiles[belowIdx] = IDS.LAVA;
                        tiles[idx] = IDS.AIR;
                        clearPaintIfBare(x, y);
                        continue;
                    }
                    // 遇水變石頭。人還在這兩格就先不變，免得被關進石頭。
                    else if (belowId === IDS.WATER) {
                        if (!tileOverlapsBody(x, y) && !tileOverlapsBody(x, y + 1)) {
                        tiles[belowIdx] = IDS.STONE;
                        tiles[idx] = IDS.STONE;
                        createParticle(x*TILE_SIZE, y*TILE_SIZE, "#555", 1.0);
                        playSound('mine');
                        }
                        continue;
                    }
                }
                // 向左右流 (岩浆流动速度稍慢，70%概率)
                if (y < CHUNK_H - 1 && Math.random() < 0.7) flowLiquidSideways(x, y, IDS.LAVA, liquidArrived);
            }
            // 3. 沙子下落 (保留原有逻辑)
            if (id === IDS.SAND) { 
                let belowIdx = idx + CHUNK_W; 
                if (y < CHUNK_H - 1) { 
                    let belowId = tiles[belowIdx]; 
                    if (belowId === IDS.AIR || belowId === IDS.WATER || belowId === IDS.LAVA) {
                        // 下面有人或怪物就先停。沙子是實心的，掉進去會把人關住。
                        if (!tileOverlapsBody(x, y + 1)) {
                        let sandPaint = tileColors[idx];
                        let belowPaint = tileColors[belowIdx];
                        tiles[belowIdx] = IDS.SAND; 
                        tiles[idx] = (belowId === IDS.WATER || belowId === IDS.LAVA) ? belowId : IDS.AIR;
                        if (sandPaint) tileColors[belowIdx] = sandPaint;
                        else if (belowId !== IDS.AIR) tileColors[belowIdx] = 0;
                        if (belowId === IDS.WATER || belowId === IDS.LAVA) tileColors[idx] = belowPaint;
                        else if (tiles[idx] === IDS.AIR) clearPaintIfBare(x, y);
                        }
                    } 
                } 
            }
        }
    }
    
    // ==========================================
    // 资源再生系统（在玩家视野外但不太远的地方再生，避免消耗大量资源）
    // ==========================================
    if (frameCount % 1200 === 600) regrowSpores();
    if (frameCount % 300 === 0) { // 每5秒检查一次再生
        let playerTileX = Math.floor(player.x / TILE_SIZE);
        let playerTileY = Math.floor(player.y / TILE_SIZE);
        let safeDistance = 30; // 距离玩家至少30格才再生
        let maxDistance = 100; // 距离玩家最多100格，避免在太远的地方消耗资源
        
        // 在玩家周围30-100格的范围内随机选择位置（使用圆形距离）
        for (let attempt = 0; attempt < 10; attempt++) {
            let angle = Math.random() * Math.PI * 2;
            let dist = safeDistance + Math.random() * (maxDistance - safeDistance);
            let rx = Math.floor(playerTileX + Math.cos(angle) * dist);
            let ry = Math.floor(playerTileY + Math.sin(angle) * dist);
            
            // 确保在地图范围内
            if (rx < 0 || rx >= CHUNK_W || ry < 0 || ry >= CHUNK_H) continue;
            
            let idx = ry * CHUNK_W + rx;
            let id = tiles[idx];
            
            // 再生不吃玩家建築。露出來的石頭、貼著房子的石頭不變成礦。
            if (id === IDS.STONE && ry > CHUNK_H * 0.1 && ry < CHUNK_H * 0.9 && buriedForOre(rx, ry)) {
                if (Math.random() < 0.001) {
                    // 宝石优先级更高（更稀有），如果生成宝石就不生成普通矿石
                    let hasGem = false;
                    if (ry > CHUNK_H * 0.5) {
                        let gemRand = Math.random();
                        if (gemRand < 0.33) {
                            tiles[idx] = IDS.RUBY_ORE;
                            hasGem = true;
                        } else if (gemRand < 0.66) {
                            tiles[idx] = IDS.SAPPHIRE_ORE;
                            hasGem = true;
                        } else if (gemRand < 0.99) {
                            tiles[idx] = IDS.EMERALD_ORE;
                            hasGem = true;
                        }
                    }
                    
                    // 如果没有生成宝石，再检查钻石和普通矿石
                    if (!hasGem) {
                        let oreRand = Math.random();
                        if (ry > CHUNK_H * 0.7 && oreRand < 0.05) {
                            tiles[idx] = IDS.DIAMOND_ORE;
                        } else {
                            if (oreRand < 0.4) tiles[idx] = IDS.COAL_ORE;
                            else if (oreRand < 0.7) tiles[idx] = IDS.IRON_ORE;
                            else tiles[idx] = IDS.GOLD_ORE;
                        }
                    }
                }
            }
            
            // 2. 花朵再生（在草地上，地表）- 大幅提高概率，避免覆盖已有花朵和玩家建筑
            if (isGrassGround(id) && ry < CHUNK_H * 0.5) {
                if (ry > 0) {
                    let aboveIdx = (ry-1)*CHUNK_W+rx;
                    let aboveId = tiles[aboveIdx];
                    // 检查上方是否是空气或已有花朵（避免覆盖）
                    let isFlower = (aboveId === IDS.FLOWER || aboveId === IDS.DAYBLOOM || aboveId === IDS.MOONGLOW);
                    // 检查是否是玩家建筑（避免覆盖）
                    let isPlayerStructure = (aboveId === IDS.FURNACE || aboveId === IDS.WORKBENCH || aboveId === IDS.ANVIL || 
                                            aboveId === IDS.CHEST || aboveId === IDS.BED || aboveId === IDS.CAMPFIRE || 
                                            aboveId === IDS.TELEPORTER || aboveId === IDS.TABLE || aboveId === IDS.CHAIR || 
                                            aboveId === IDS.BOOKSHELF || aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN ||
                                            aboveId === IDS.SIGN || aboveId === IDS.LANTERN || aboveId === IDS.FENCE ||
                                            aboveId === IDS.COOKING_POT || aboveId === IDS.CLAY_POT || aboveId === IDS.TORCH ||
                                            aboveId === IDS.SAPLING || aboveId === IDS.WHEAT_CROP || aboveId === IDS.WHEAT_RIPE);
                    if (aboveId === IDS.AIR && !isFlower && !isPlayerStructure && Math.random() < 0.01) {
                        let flowerRand = Math.random();
                        if (flowerRand < 0.3) setTile(rx, ry-1, IDS.FLOWER);
                        else if (flowerRand < 0.5) {
                            // 根据时间决定生成Daybloom或Moonglow
                            let time = gameTime / DAY_LEN;
                            // 6点~18点是白天（time >= 0.25 && time < 0.75），其他时间是夜晚
                            let isDay = time >= 0.25 && time < 0.75;
                            setTile(rx, ry-1, isDay ? IDS.DAYBLOOM : IDS.MOONGLOW);
                        }
                    }
                }
            }
            
            if (id === IDS.AIR && ry > CHUNK_H * 0.3 && ry < CHUNK_H * 0.8 && !nearPlacedBuild(rx, ry)) {
                let hasStone = false;
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        if (rx + dx >= 0 && rx + dx < CHUNK_W && ry + dy >= 0 && ry + dy < CHUNK_H) {
                            let checkId = tiles[(ry + dy) * CHUNK_W + (rx + dx)];
                            if (checkId === IDS.STONE || checkId === IDS.DIRT) hasStone = true;
                        }
                    }
                }
                if (hasStone && Math.random() < 0.001) setTile(rx, ry, IDS.COBWEB);
            }

            if (id === IDS.AIR && ry > CHUNK_H * 0.2 && ry < CHUNK_H * 0.7 && !nearPlacedBuild(rx, ry)) {
                if (ry < CHUNK_H - 1) {
                    let belowId = tiles[(ry + 1) * CHUNK_W + rx];
                    if ((belowId === IDS.STONE || belowId === IDS.DIRT) && Math.random() < 0.0005) {
                        setTile(rx, ry, IDS.POT);
                    }
                }
            }
        }
    }
}

function rectIntersect(r1, r2) { return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x && r1.y < r2.y + r2.h && r1.y + r1.h > r2.y; }
function distToRect(px, py, r) {
    let cx = Math.max(r.x, Math.min(px, r.x + r.w));
    let cy = Math.max(r.y, Math.min(py, r.y + r.h));
    let dx = px - cx;
    let dy = py - cy;
    return Math.sqrt(dx * dx + dy * dy);
}
// 實心格子裡還有人或怪物就先別動。沙子掉下去、水和岩漿變石頭，都會把人關進去。
function tileOverlapsBody(tx, ty) {
    let rect = { x: tx * TILE_SIZE, y: ty * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE };
    if (rectIntersect(rect, player)) return true;
    for (let m of mobs) if (rectIntersect(rect, m)) return true;
    return false;
}
function handleCollisions(obj, isX) {
    let minX = Math.floor(obj.x / TILE_SIZE), maxX = Math.floor((obj.x + obj.w) / TILE_SIZE);
    let minY = Math.floor(obj.y / TILE_SIZE), maxY = Math.floor((obj.y + obj.h) / TILE_SIZE);
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        let id = getTile(x, y);
        // 跳过打开的门（非实体）
        if (id === IDS.DOOR_OPEN) continue;
        // 檢查關閉的門：如果是門的下半部分，檢查上方是否也是關閉的門
        if (id === IDS.DOOR_CLOSED) {
            let aboveId = (y > 0) ? getTile(x, y - 1) : IDS.AIR;
            // 如果上方也是關閉的門，這是兩格高的門，需要碰撞檢測
            // 如果上方不是門，這是單獨的門（舊存檔兼容），也需要碰撞檢測
            // 所以繼續執行碰撞檢測
        }
        if (BLOCKS[id] && (BLOCKS[id].solid || BLOCKS[id].platform)) {
            let bx = x * TILE_SIZE, by = y * TILE_SIZE;
            // 平台逻辑（工作台和木平台）
            if(BLOCKS[id].platform) { 
                if(isX) continue; 
                // 平台也要看上一幀的腳。下落比 8 像素快，這一幀會穿過去。
                let prevBottom = obj.y + obj.h - obj.vy;
                if(obj.vy > 0 && prevBottom <= by + 8) { 
                    obj.y = by - obj.h; 
                    obj.grounded = true; 
                    obj.vy = 0; 
                } 
                continue; 
            }
            if (obj.x < bx + TILE_SIZE && obj.x + obj.w > bx && obj.y < by + TILE_SIZE && obj.y + obj.h > by) {
                if (isX) { if (obj.vx > 0) obj.x = bx - obj.w; else if (obj.vx < 0) obj.x = bx + TILE_SIZE; obj.vx = 0; return; }
                // 頭擦到天花板時不能把它當成地板。往下才站上去，往上才撞到頂。
                let prevBottom = obj.y + obj.h - obj.vy;
                let prevTop = obj.y - obj.vy;
                if (obj.vy > 0 && prevBottom <= by + 8) {
                    obj.y = by - obj.h; obj.grounded = true; obj.vy = 0;
                    return;
                }
                if (obj.vy < 0 && prevTop >= by + TILE_SIZE - 8) {
                    obj.y = by + TILE_SIZE; obj.vy = 0;
                    return;
                }
            }
        }
    }
}
