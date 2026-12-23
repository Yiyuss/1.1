// ==========================================
// 7. 光照 & 渲染
// ==========================================
// 平台不算屋頂。木平台為了能站上去被標成實心，陽光卻整條柱子被截斷。
function blocksSun(id) {
    let def = BLOCKS[id];
    return !!(def && def.solid && !def.platform);
}

function fullLightUpdate() {
    lightMap.fill(0); let sunLevel = getSunLevel();
    // 先扫描所有光源（包括火把），不受上方方块影响
    for(let x=0; x<CHUNK_W; x++) for(let y=0; y<CHUNK_H; y++) {
        let idx = y*CHUNK_W + x; let id = tiles[idx];
        if(BLOCKS[id] && BLOCKS[id].light) { lightMap[idx] = BLOCKS[id].light/15; lightQueue.push(idx); }
    }
    // 再处理阳光传播（从上到下，遇到不透光的固体方块停止）
    for(let x=0; x<CHUNK_W; x++) for(let y=0; y<CHUNK_H; y++) {
        let idx = y*CHUNK_W + x; let id = tiles[idx];
        if (BLOCKS[id] && BLOCKS[id].transparent) { lightMap[idx] = Math.max(lightMap[idx], sunLevel); lightQueue.push(idx); }
        if (blocksSun(id)) break;
    }
    propagateLight();
}

function propagateLight() {
    let head = 0;
    // 說明：
    // - 以前的固定上限 10000 在地圖加寬到 2000x300（60 萬格）後，
    //   已經不足以覆蓋整個世界，導致只有左上角少量區域有陽光，其餘區域
    //   即使是白天也完全漆黑，只能靠火把照亮。
    // - 這裡改成依照地圖大小動態計算安全上限，理論上光照傳播次數
    //   上限約為「每個格子被更新數次」，仍然是有界的，不會無限循環。
    const maxIterations = tiles.length * 4; // 對 2000x300 來說約 240 萬步，僅在 fullLightUpdate 時偶爾執行
    let iterations = 0;

    while (head < lightQueue.length && iterations < maxIterations) {
        iterations++;
        let idx = lightQueue[head++];
        let val = lightMap[idx];
        if (val <= 0.05) continue;

        let x = idx % CHUNK_W;
        let dirs = [-1, 1, -CHUNK_W, CHUNK_W];
        for (let d of dirs) {
            let nIdx = idx + d;
            if (nIdx >= 0 && nIdx < tiles.length) {
                let nx = nIdx % CHUNK_W;
                // 橫向鄰居需在同一列，避免跨列錯位
                if (Math.abs(nx - x) > 1) continue;
                let nId = tiles[nIdx];
                if (!BLOCKS[nId]) continue; // 防止未定義方塊

                let decay = (BLOCKS[nId].solid) ? 0.2 : 0.05;
                let newVal = val - decay;
                if (newVal > lightMap[nIdx] && newVal > 0.05) {
                    lightMap[nIdx] = newVal;
                    // 限制 lightQueue 大小，避免極端情況記憶體爆掉
                    if (lightQueue.length < tiles.length * 2) {
                        lightQueue.push(nIdx);
                    }
                }
            }
        }
    }

    if (iterations >= maxIterations) {
        console.warn("[Adventure] Light propagation reached safety limit, result may be slightly truncated");
    }
    lightQueue = [];
}

function getSunLevel() { let time = gameTime / DAY_LEN; let val = Math.sin(time * Math.PI * 2 - Math.PI/2); return Math.max(0.3, Math.min(1.0, val + 0.4)); }

function snapCamera() {
    camera.x = Math.max(0, Math.min(player.x - width/2, CHUNK_W*TILE_SIZE - width));
    camera.y = Math.max(0, Math.min(player.y - height/2, CHUNK_H*TILE_SIZE - height));
}

// 油漆顏色定義
const PAINT_COLORS = [null, "rgba(244, 67, 54, 0.5)", "rgba(76, 175, 80, 0.5)", "rgba(33, 150, 243, 0.5)"];

function drawWorldTiles(ctx, startX, startY, endX, endY) {

    for (let y = startY; y < endY; y++) for (let x = startX; x < endX; x++) {
        if (ART.isDark(x, y)) continue; // 全黑的格子 ART.begin 已經整排塗好
        let idx = y * CHUNK_W + x; let id = tiles[idx]; let px = x * TILE_SIZE, py = y * TILE_SIZE;
        
        let wallId = walls[idx]; // 取得牆壁 ID
        let paint = tileColors[idx]; // 取得顏色 ID
        
        // 1. 繪製牆壁 (Wall)
        if (wallId !== IDS.AIR && !ART.isLinked(id)) {
            ART.drawWall(ctx, wallId, x, y, px, py);
            
            // --- 插入：油漆渲染 (牆壁) ---
            if (paint > 0 && PAINT_COLORS[paint]) {
                ctx.fillStyle = PAINT_COLORS[paint];
                ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            }
            
        }
        if (id !== IDS.AIR) {
            if (id === IDS.WATER || id === IDS.LAVA) ART.liquid(ctx, id, x, y, px, py);
            else if(id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) {
                // 門的特殊繪製：檢查上下是否有門，繪製成兩格高
                let aboveId = (y > 0) ? getTile(x, y - 1) : IDS.AIR;
                let belowId = (y < CHUNK_H - 1) ? getTile(x, y + 1) : IDS.AIR;
                let isDoorAbove = (aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN);
                let isDoorBelow = (belowId === IDS.DOOR_CLOSED || belowId === IDS.DOOR_OPEN);
                
                // 如果這是門的上半部分（下方有門），繪製完整的兩格高門
                if (isDoorBelow) {
                    ctx.save();
                    ctx.translate(px, py);
                    if (id === IDS.DOOR_CLOSED) {
                        ctx.fillStyle = '#5d4037';
                        ctx.fillRect(6, 0, 20, 64); // 兩格高
                        ctx.strokeStyle = '#3e2723';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(6, 0, 20, 64);
                        ctx.fillStyle = '#ffca28';
                        ctx.beginPath();
                        ctx.arc(22, 32, 2, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#3e2723';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(6, 32);
                        ctx.lineTo(26, 32);
                        ctx.stroke();
                    } else {
                        ctx.fillStyle = 'rgba(93, 64, 55, 0.5)';
                        ctx.fillRect(2, 0, 10, 64); // 兩格高
                        ctx.strokeStyle = '#3e2723';
                        ctx.strokeRect(2, 0, 10, 64);
                        ctx.strokeStyle = '#3e2723';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(2, 32);
                        ctx.lineTo(12, 32);
                        ctx.stroke();
                    }
                    ctx.restore();
                }
                // 如果這是門的下半部分（上方有門），不繪製（由上方繪製）
                else if (isDoorAbove) {
                    // 不繪製，由上方繪製完整的門
                }
                // 單獨的門（舊存檔兼容），繪製一格高
                else {
                    ctx.fillStyle = textures[id];
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
                    ctx.restore();
                }
            }
            else ART.drawTile(ctx, id, x, y, px, py);
            
            // --- 插入：油漆渲染 (方塊) ---
            // 注意：不要染水或岩漿，會很怪
            // 門的特殊處理：如果是兩格高的門，需要處理兩格高的油漆
            if (id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) {
                let aboveId = (y > 0) ? getTile(x, y - 1) : IDS.AIR;
                let belowId = (y < CHUNK_H - 1) ? getTile(x, y + 1) : IDS.AIR;
                let isDoorAbove = (aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN);
                let isDoorBelow = (belowId === IDS.DOOR_CLOSED || belowId === IDS.DOOR_OPEN);
                
                // 如果上方是門，這是門的下半部分，跳過油漆處理（由上方處理）
                if (isDoorAbove) {
                    // 跳過油漆處理
                }
                // 如果下方是門，這是門的上半部分，處理兩格高的油漆
                else if (isDoorBelow) {
                    let belowPaint = (y + 1 < CHUNK_H) ? tileColors[(y + 1) * CHUNK_W + x] : 0;
                    // 上下顏色不一樣時，下半扇不能被上半扇蓋住。
                    if (paint > 0 && belowPaint > 0 && paint !== belowPaint && PAINT_COLORS[paint] && PAINT_COLORS[belowPaint]) {
                        ctx.fillStyle = PAINT_COLORS[paint];
                        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                        ctx.fillStyle = PAINT_COLORS[belowPaint];
                        ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, TILE_SIZE);
                    } else {
                    let doorPaint = paint || belowPaint; // 優先使用當前格的顏色
                    if (doorPaint > 0 && PAINT_COLORS[doorPaint]) {
                        ctx.fillStyle = PAINT_COLORS[doorPaint];
                        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE * 2); // 兩格高的油漆
                    }
                    }
                }
                // 單獨的門（舊存檔兼容），正常處理油漆
                else if (paint > 0 && PAINT_COLORS[paint]) {
                    ctx.fillStyle = PAINT_COLORS[paint];
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                }
            }
            // 非門方塊，正常處理油漆
            else if (paint > 0 && PAINT_COLORS[paint] && id !== IDS.WATER && id !== IDS.LAVA && id !== IDS.LEAVES) {
                // 為了保留紋理，我們使用疊加半透明色
                ctx.fillStyle = PAINT_COLORS[paint];
                ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            }
        }
        else ART.foliage(ctx, x, y, px, py);
        // 光照處理：兩格亮度不一樣時，不能拿較暗的那格把亮的半扇塗黑。門的每一格用自己的亮度。
        // 亮度在 ART.end 一次疊上去，每格各算各的。
        if (mining.active && mining.x === x && mining.y === y) ART.crack(ctx, px, py, mining.progress / (BLOCKS[id].hardness || 1));
    }
}

function draw() {
    // 開場、重生、傳送離太遠就直接就位。慢慢飛過去會把沿路沒去過的地方點亮在地圖上。
    if (Math.abs(player.x - width/2 - camera.x) > width || Math.abs(player.y - height/2 - camera.y) > height) snapCamera();
    camera.x += (player.x - width/2 - camera.x) * 0.1; camera.y += (player.y - height/2 - camera.y) * 0.1;
    camera.x = Math.max(0, Math.min(camera.x, CHUNK_W*TILE_SIZE - width)); camera.y = Math.max(0, Math.min(camera.y, CHUNK_H*TILE_SIZE - height));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 天空、遠景、方塊、怪物都由 adventure_art.js 畫。這裡只決定順序。
    ART.sky();
        let startX = Math.floor(camera.x/TILE_SIZE) - 5, endX = startX + Math.floor(width/TILE_SIZE) + 10;
    let startY = Math.floor(camera.y/TILE_SIZE) - 5, endY = startY + Math.floor(height/TILE_SIZE) + 10;
    if (startX < 0) startX = 0; if (endX > CHUNK_W) endX = CHUNK_W; if (startY < 0) startY = 0; if (endY > CHUNK_H) endY = CHUNK_H;
    // 主畫布是透明的，天空在它底下另一張。光影只蓋到畫過的地方，不會弄髒天空。
    const wctx = ART.begin(startX, startY, endX, endY);
    drawWorldTiles(wctx, startX, startY, endX, endY);
    ART.end();
    ART.playerShade();
    ctx.save(); ctx.translate(-Math.floor(camera.x), -Math.floor(camera.y));
    for (let d of drops) ART.drop(ctx, d);

    // 鏡頭已經平移，這裡用世界座標。再減一次會畫到左上方。
    for (let p of projectiles) {
        ctx.save(); 
        ctx.translate(p.x, p.y); 
        ctx.rotate(p.angle);
        if (p.type === 'star') {
            ctx.fillStyle = p.color || '#ff4081'; 
            ctx.beginPath(); 
            for(let k=0; k<5; k++) { 
                ctx.lineTo(Math.cos((18+k*72)/180*Math.PI)*10, Math.sin((18+k*72)/180*Math.PI)*10); 
                ctx.lineTo(Math.cos((54+k*72)/180*Math.PI)*4, Math.sin((54+k*72)/180*Math.PI)*4); 
            } 
            ctx.closePath();
            ctx.fill();
        } else if (p.type === 'magic') {
            ctx.fillStyle = p.color || '#e040fb'; 
            ctx.beginPath(); 
            ctx.arc(0,0,6,0,Math.PI*2); 
            ctx.fill();
            ctx.fillStyle = "#fff"; 
            ctx.beginPath(); 
            ctx.arc(0,0,3,0,Math.PI*2); 
            ctx.fill();
        } else if (p.type === 'boomerang') {
            ctx.fillStyle = p.color || '#ffab91'; 
            ctx.strokeStyle = '#d84315'; 
            ctx.lineWidth = 2;
            ctx.beginPath(); 
            ctx.moveTo(4,28); 
            ctx.quadraticCurveTo(16,4, 28,28); 
            ctx.quadraticCurveTo(16,16, 4,28); 
            ctx.fill(); 
            ctx.stroke();
        } else if (p.look) {
            ART.shotLook(ctx, p);
        } else if (p.type === 'fireball') {
            ART.fireball(ctx);
        } else if (p.type === 'stinger') {
            ctx.fillStyle = "#212121"; 
            ctx.beginPath(); 
            ctx.moveTo(6,0); 
            ctx.lineTo(-6,3); 
            ctx.lineTo(-6,-3); 
            ctx.fill();
        } else {
            // 原本的箭矢繪製
            ctx.fillStyle = "#8d6e63"; 
            ctx.fillRect(-10,-2, 20, 4); // 箭桿
            ctx.fillStyle = "#9e9e9e"; 
            ctx.beginPath(); 
            ctx.moveTo(10,-3); 
            ctx.lineTo(14,0); 
            ctx.lineTo(10,3); 
            ctx.fill(); // 箭頭
        }
        ctx.restore();
    }

    // 繪製鉤爪
    if (player.hook.active) {
        ctx.strokeStyle = "#424242"; 
        ctx.lineWidth = 2;
        ctx.beginPath(); 
        ctx.moveTo(player.x+10, player.y+20); 
        ctx.lineTo(player.hook.x, player.hook.y); 
        ctx.stroke();
        // 畫爪頭
        ctx.fillStyle = "#616161"; 
        ctx.fillRect(player.hook.x - 4, player.hook.y - 4, 8, 8);
    }

    ART.mount(ctx);
    // 繪製怪物
    for (let m of mobs) ART.mob(ctx, m);

    let tx = Math.floor(mouse.worldX / TILE_SIZE), ty = Math.floor(mouse.worldY / TILE_SIZE);
    // 碰得到的格子框是亮的，太遠就變淡
    ART.cursor(ctx, tx, ty, Math.hypot(mouse.worldX - (player.x + 10), mouse.worldY - (player.y + 20)) <= MINING_RANGE * TILE_SIZE);

    // 繪製釣魚線
    if (player.fishing.active) {
        // 線：從釣竿尖端 (假設玩家手中) 到浮標
        let startX = player.x + 10;
        let startY = player.y + 15;
        
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        // 畫一條貝茲曲線，模擬垂墜感
        let midX = (startX + player.fishing.x) / 2;
        let midY = (startY + player.fishing.y) / 2 + 50; // 下垂
        ctx.quadraticCurveTo(midX, midY, player.fishing.x, player.fishing.y);
        
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
        // 浮標
        ctx.fillStyle = "#ff5252"; // 紅色
        ctx.fillRect(player.fishing.x - 3, player.fishing.y - 3, 6, 6);
        ctx.fillStyle = "#fff";
        ctx.fillRect(player.fishing.x - 3, player.fishing.y - 3, 6, 3);
    }
    
    // --- 繪製寵物 ---
    if (player.pet && player.pet.active) {
        ART.pet(ctx);
    }

    // 玩家本體（矩形 → 角色 GIF 立繪）
    // - 若 AdventureGifOverlay 可用且有角色圖，使用 GIF 疊加顯示。
    // - 否則回退為原本的矩形小人繪製（保持完全相容）。
    // 灰妲（player2）、厄倫蒂兒（player7）、白白虹（player8）需根據方向動態切換圖片（參考生存模式）
    let id = (typeof window !== 'undefined' && window.ADVENTURE_SELECTED_CHARACTER_ID) ? String(window.ADVENTURE_SELECTED_CHARACTER_ID) : 'margaret';
    const look = adventureLook(id);
    let imgToUse = playerSpriteImg;
    let imgSrc = playerSpriteImg ? playerSpriteImg.src : null;

    if (look.faceKey && playerSpriteImg2) {
        if (player.facingRight && playerSpriteImg2.complete) {
            imgToUse = playerSpriteImg2;
            imgSrc = playerSpriteImg2.src;
        } else if (!player.facingRight && playerSpriteImg && playerSpriteImg.complete) {
            imgToUse = playerSpriteImg;
            imgSrc = playerSpriteImg.src;
        }
    }

    if (playerSpriteReady && imgToUse && typeof AdventureGifOverlay !== 'undefined' && typeof AdventureGifOverlay.showOrUpdate === 'function') {
        const drawn = adventureDrawSize(look, imgToUse);
        const w = drawn.w;
        const h = drawn.h;
        const screenX = (player.x - camera.x) + playerSpriteOffsetX + w / 2;
        const screenY = (player.y + stepLift - mountLift() - camera.y) + playerSpriteOffsetY + h / 2;
        if (player.invincibleTimer > 0 && Math.floor(Date.now() / 50) % 2 === 0) {
            // 無敵閃爍：簡單處理為暫時隱藏 GIF
            try { AdventureGifOverlay.hide('player'); } catch(_) {}
        } else {
            if (imgSrc) {
                AdventureGifOverlay.showOrUpdate('player', imgSrc, screenX, screenY, { width: w, height: h });
            }
        }
    } else {
        if (player.invincibleTimer > 0 && Math.floor(Date.now() / 50) % 2 === 0) {
            // 無敵閃爍：暫時不畫玩家（沿用原本行為）
        } else {
            // 後備方案：僅在 AdventureGifOverlay 不可用時才使用 Canvas 繪製（會導致畫質降低，應避免）
            // 正常情況下應使用 AdventureGifOverlay 以保持最佳畫質
            ctx.fillStyle = "#1565c0"; ctx.fillRect(player.x+4, player.y+20, 12, 18);
            ctx.fillStyle = "#ef5350"; ctx.fillRect(player.x+2, player.y+8, 16, 12);
            ctx.fillStyle = "#ffcc80"; ctx.fillRect(player.x+2, player.y-4, 16, 14);
        }
        // 繪製頭盔（僅在未使用角色視覺圖時才顯示，避免帽子覆蓋到角色立繪）
        if (!playerSpriteReady && player.equip.head !== 0) {
            let hId = player.equip.head;
            if (BLOCKS[hId] && BLOCKS[hId].icon) {
                ctx.drawImage(BLOCKS[hId].icon, player.x-6, player.y-10, 32, 32);
            }
        }
    }
    
    // 繪製手持物品（無論是否使用角色立繪都要顯示，但頭盔除外）
    let handX = player.x + (player.facingRight ? 14 : -2), handY = player.y + 14;
    
    let item = player.inventory[player.hotbarSlot];
    if (item && item.id !== IDS.AIR && item.id !== 0 && BLOCKS[item.id] && BLOCKS[item.id].icon) {
        if(BLOCKS[item.id].isBow) {
            ctx.save(); ctx.translate(handX, handY);
            let aimAngle = Math.atan2(mouse.worldY - (player.y+20), mouse.worldX - (player.x+10));
            ctx.rotate(aimAngle);
            ctx.drawImage(BLOCKS[item.id].icon, -12, -16);
            ctx.restore();
        } else if((item.id >= 20 && item.id < 40) || BLOCKS[item.id].pick || BLOCKS[item.id].melee || BLOCKS[item.id].gun) { 
            // 工具類（鎬、劍等，ID 20-39）
            ctx.save(); ctx.translate(handX, handY);
            if (mouse.left) ctx.rotate(Math.sin(Date.now()*0.2)*1.5 - 0.5); else ctx.rotate(-0.5);
            ctx.drawImage(BLOCKS[item.id].icon, -8, -24, 24, 24); ctx.restore();
        } else {
            // 其他物品（僅在未使用角色立繪時顯示手部動作）
            if (!playerSpriteReady) {
                if (mouse.left) { handX += Math.sin(Date.now() * 0.05) * 5; handY += Math.cos(Date.now() * 0.05) * 5; }
                ctx.fillRect(handX, handY, 6, 6);
            }
        }
    } else {
        // 空手時（僅在未使用角色立繪時顯示手部動作）
        if (!playerSpriteReady) {
            if (mouse.left) { handX += Math.sin(Date.now() * 0.05) * 5; handY += Math.cos(Date.now() * 0.05) * 5; }
            ctx.fillRect(handX, handY, 6, 6);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i]; 
        p.x += p.vx; 
        p.y += p.vy; 
        p.vy += 0.2; 
        p.life -= 0.05;
        if (p.life <= 0) { 
            particles.splice(i, 1); 
            continue; 
        }
        ctx.fillStyle = p.color; 
        ctx.globalAlpha = p.life; 
        ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1.0;
    
    ctx.restore();
    
    // --- 繪製飄浮文字（在相機轉換外，使用屏幕坐標） ---
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    for (let i = floatTexts.length - 1; i >= 0; i--) {
        let t = floatTexts[i];
        t.life--; // 先減少生命值
        
        // 如果生命值歸零，立即移除，不繪製
        if (t.life <= 0) {
            floatTexts.splice(i, 1);
            continue;
        }
        
        t.y += t.vy; // 往上飄
        t.vy *= 0.9; // 減速
        
        // 計算屏幕坐標
        let screenX = t.x - camera.x;
        let screenY = t.y - camera.y;
        
        // 只繪製在屏幕範圍內的文字
        if (screenX > -50 && screenX < width + 50 && screenY > -50 && screenY < height + 50) {
            // 根據生命值計算透明度（接近消失時變透明）
            let alpha = Math.min(1, t.life / 20);
            ctx.globalAlpha = alpha;
            
            // 畫邊框 (黑色)
            ctx.fillStyle = "black";
            ctx.fillText(t.text, screenX + 2, screenY + 2);
            // 畫本體 (彩色)
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, screenX, screenY);
            
            ctx.globalAlpha = 1; // 恢復透明度
        }
    }
    
    // 繪製物品名稱（使用已宣告的 item 變數）
    item = player.inventory[player.hotbarSlot];
    if (item && item.id !== IDS.AIR && item.id !== 0 && BLOCKS[item.id]) {
        ctx.fillStyle = "white"; ctx.font = "bold 20px monospace"; ctx.textAlign = "center";
        ctx.fillStyle = "black"; ctx.fillText(BLOCKS[item.id].name, width/2 + 2, height - 90 + 2);
        ctx.fillStyle = "white"; ctx.fillText(BLOCKS[item.id].name, width/2, height - 90);
    }

    ART.pointer(ctx, mouse.x, mouse.y);
}
