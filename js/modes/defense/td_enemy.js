/**
 * 防禦塔TD敵人系統
 * 
 * 文件說明：
 * - 管理敵人的生成、移動、戰鬥和掉落
 * - 包含TDEnemy類（單個敵人）和TDEnemyManager類（敵人管理器）
 * 
 * 維護指南：
 * 1. 敵人屬性調整：修改TD_CONFIG.ENEMIES中的配置
 *    - hp: 生命值
 *    - speed: 移動速度（像素/秒）
 *    - reward: 擊殺獎勵（消波塊）
 *    - size: 敵人尺寸（像素）
 * 
 * 2. 敵人移動邏輯：在move()方法中
 *    - 使用assignedPath進行路徑跟隨
 *    - 支持減速效果（slowEffect）
 *    - 到達主堡時觸發reachEnd()
 * 
 * 3. 敵人難度調整：在TDEnemyManager.spawnEnemy()中
 *    - 波次難度遞增：每波增加10%血量（最多300%），再乘難度倍率，公式在 td_rules.js 的 hpMul
 * 
 * 4. 敵人特效：在render()和renderSlowEffect()中
 *    - 減速效果：藍色光環和粒子
 *    - 受擊閃爍：hitFlashTime控制
 * 
 * 5. 添加新敵人類型：
 *    - 在TD_CONFIG.ENEMIES中添加配置
 *    - 確保sprite路徑正確
 *    - 可選：添加特殊能力（在update()中實現）
 */

class TDEnemy {
    constructor(type, x, y, path, config) {
        this.type = type;
        this.enemyConfig = config.ENEMIES[type]; // 敵人類型配置
        this.fullConfig = config; // 保存完整的TD_CONFIG以便訪問BASE等配置
        this.x = x;
        this.y = y;
        this.path = path;
        this.pathIndex = 0;
        
        // 唯一ID（用於傷害數字節流）
        this.id = `td_enemy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // 基礎屬性
        this.maxHp = this.enemyConfig.hp;
        this.hp = this.maxHp;
        this.speed = this.enemyConfig.speed;
        this.baseSpeed = this.enemyConfig.speed;
        this.size = this.enemyConfig.size;
        this.reward = this.enemyConfig.reward;
        
        // 特殊屬性
        this.isBoss = type.includes('BOSS'); // BOSS類型
        // 能力（數值在 td_rules.js）
        const k = this.enemyConfig;
        this.isKing = !!k.king;
        this.baseDamage = k.dmg || 1;
        this.armor = k.armor || 0;
        this.regen = 0;
        this.freezeUntil = 0;
        this.pushUntil = 0; // 守城大招把怪往回推到這個時間
        this.burnUntil = 0;
        this.burnDps = 0;
        this.shieldUntil = 0;
        this.raged = false;
        this.skillAt = 0;
        this.assignedPath = null; // 分配的路徑
        
        // 狀態
        this.isAlive = true;
        this.isSlowed = false;
        this.slowEndTime = 0;
        this.slowEffect = 1.0;
        
        // 視覺效果
        this.sprite = null;
        this.animationTime = 0;
        this.hitFlashTime = 0;
        
        // 音效
        this.deathSound = 'enemy_death';
        
        this.loadSprite();
    }
    
    // 載入精靈圖
    loadSprite() {
        // 這裡使用現有的殭屍圖片作為佔位符
        // 實際遊戲中會根據敵人類型載入不同的圖片
        if (this.isBoss) {
            // 舊的長方形圖才用得到；現在畫的是 TDArt.enemy 的圓形頭像
            const bossAspect = 123 / 160; // 寬高比
            this.sprite = {
                src: this.enemyConfig.sprite,
                width: Math.round(this.size * bossAspect),
                height: this.size
            };
        } else {
            this.sprite = {
                src: this.enemyConfig.sprite,
                width: this.size,
                height: this.size
            };
        }
        
    }
    
    // 更新敵人狀態
    update(deltaTime, currentTime) {
        if (!this.isAlive) return;
        
        // 更新減速效果
        if (this.isSlowed && currentTime > this.slowEndTime) {
            this.isSlowed = false;
            this.slowEffect = 1.0;
            this.speed = this.baseSpeed;
        }
        
        // 更新動畫
        this.animationTime += deltaTime;
        
        // 更新受擊閃爍
        if (this.hitFlashTime > 0) {
            this.hitFlashTime -= deltaTime;
        }
        
        if (this.regen && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.regen * deltaTime / 1000);
        if (this.burnUntil > currentTime) {
            if (this.shieldUntil <= currentTime) this.hp -= this.burnDps * deltaTime / 1000;
            if (this.hp <= 0) { this.hp = 0; this.die(); return; }
        }
        if (this.skill) this.skill(this, currentTime);
        if (this.pushUntil > currentTime) { this.moveBack(deltaTime); return; }
        if (this.freezeUntil > currentTime) return;
        
        // 移動（移動邏輯中已包含到達終點檢測）
        this.move(deltaTime);
    }
    
    // 移動邏輯
    /**
     * 敵人移動邏輯
     * 
     * 維護說明：
     * - 沿著分配的固定路徑移動
     * - 支持減速效果（冰凍塔）
     * - 持續檢查與主堡的距離，確保能正確觸發碰撞
     * - 如果路徑走完但未到達主堡，直接朝主堡移動
     * 
     * @param {number} deltaTime - 時間差（毫秒）
     */
    move(deltaTime) {
        // 使用分配的特定路徑，如果有的話
        const activePath = this.assignedPath ? this.assignedPath.path : this.path.path;
        
        // 檢查是否已經到達主堡（在移動過程中持續檢查，確保能正確觸發）
        const baseX = this.fullConfig.BASE.X;
        const baseY = this.fullConfig.BASE.Y;
        // 如果距離主堡足夠近（小於主堡尺寸的一半），立即觸發到達終點
        if (TDDist.within(this.x, this.y, baseX, baseY, this.fullConfig.BASE.SIZE / 2)) {
            this.reachEnd();
            return;
        }
        
        if (this.pathIndex >= activePath.length) {
            // 路徑已走完，但還沒到達主堡，直接朝主堡移動
            const dx = baseX - this.x;
            const dy = baseY - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 0) {
                const moveSpeed = this.speed; // speed 已經含減速，不要再乘一次 slowEffect
                const moveDistance = moveSpeed * (deltaTime / 1000);
                
                if (distance <= moveDistance) {
                    this.x = baseX;
                    this.y = baseY;
                    this.reachEnd();
                } else {
                    this.x += (dx / distance) * moveDistance;
                    this.y += (dy / distance) * moveDistance;
                }
            }
            return;
        }
        
        const cellData = activePath[this.pathIndex];
        const targetCell = this.path.grid[cellData.row][cellData.col];
        if (!targetCell) {
            this.pathIndex++;
            return;
        }
        
        const targetX = targetCell.centerX;
        const targetY = targetCell.centerY;
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const distSq = dx * dx + dy * dy;
        
        if (distSq < 25) {
            // 到達當前路徑點，移動到下一個
            this.pathIndex++;
        } else {
            // 向目標移動。方向仍用實際長度，速度不變。
            const distance = Math.sqrt(distSq);
            const moveSpeed = this.speed;
            const moveDistance = moveSpeed * (deltaTime / 1000);
            
            if (distance <= moveDistance) {
                this.x = targetX;
                this.y = targetY;
                this.pathIndex++;
            } else {
                this.x += (dx / distance) * moveDistance;
                this.y += (dy / distance) * moveDistance;
            }
        }
    }
    
    /**
     * 敵人受到傷害
     * 
     * 維護說明：
     * - 扣除生命值並觸發閃爍效果
     * - 生命值歸零時觸發死亡
     * - 顯示傷害數字特效（防禦模式專用）
     * - 護甲：每一下固定少受 armor 點，至少吃三成；source.pierceArmor 可無視
     * 
     * @param {number} damage - 傷害值
     * @param {Object} source - 傷害來源（可選，包含攻擊方向等信息）
     * @returns {boolean} 是否死亡
     */
    takeDamage(damage, source = null) {
        if (!this.isAlive) return false;
        
        // 如果 source 已經包含計算好的傷害和爆擊信息，直接使用
        let finalDamage = damage;
        let isCrit = false;
        
        if (source && typeof source.isCrit === 'boolean' && typeof source.finalDamage === 'number') {
            // 已經在 TDProjectile.hit 中計算過，直接使用
            finalDamage = source.finalDamage;
            isCrit = source.isCrit;
        } else {
            // 需要重新計算（兼容舊代碼）
            try {
                if (typeof DamageSystem !== 'undefined' && DamageSystem.computeHit) {
                    const result = DamageSystem.computeHit(damage, this, {
                        weaponType: source && source.weaponType ? source.weaponType : 'TOWER_ATTACK',
                        critChanceBonusPct: source && source.critChanceBonusPct ? source.critChanceBonusPct : 0
                    });
                    finalDamage = result.amount;
                    isCrit = result.isCrit;
                }
            } catch (_) {}
        }
        
        if (this.shieldUntil > TDClock.now()) return false;
        if (this.armor && !(source && source.pierceArmor)) finalDamage = Math.max(finalDamage * 0.3, finalDamage - this.armor);
        
        this.hp = Math.max(0, this.hp - finalDamage);
        this.hitFlashTime = 200; // 200ms 閃爍效果
        
        // 顯示傷害數字（防禦模式專用）
        try {
            if (typeof window !== 'undefined' && window.TDDamageNumbers && typeof window.TDDamageNumbers.show === 'function') {
                const dirX = source && typeof source.dirX === 'number' ? source.dirX : 0;
                const dirY = source && typeof source.dirY === 'number' ? source.dirY : -1;
                const enemyId = this.id || `${this.type}_${this.x}_${this.y}`;
                const camera = source && source.camera ? source.camera : null;
                
                window.TDDamageNumbers.show(
                    Math.round(finalDamage),
                    this.x,
                    this.y - (this.sprite && this.sprite.height ? this.sprite.height / 2 : this.size / 2),
                    isCrit,
                    {
                        dirX,
                        dirY,
                        enemyId,
                        camera
                    }
                );
            }
        } catch (e) {
            console.warn('顯示傷害數字失敗:', e);
        }
        
        if (this.hp <= 0) {
            this.die();
            return true; // 死亡
        }
        
        return false; // 未死亡
    }
    
    /**
     * 應用減速效果（冰凍塔）
     * 
     * 維護說明：
     * - effect: 剩下幾成速度（0.25 = 剩 25%）
     * - duration: 持續時間（毫秒）
     * - 減速期間敵人會顯示藍色光環效果
     * 
     * @param {number} effect - 減速係數（0-1）
     * @param {number} duration - 持續時間（毫秒）
     * @param {number} currentTime - 當前時間戳
     */
    applySlow(effect, duration, currentTime) {
        if (this.enemyConfig.noSlow) return;
        if (this.isKing) effect = 1 - (1 - effect) * 0.4; // 大魔王只吃四成減速
        this.isSlowed = true;
        this.slowEffect = effect;
        this.slowEndTime = currentTime + duration;
        this.speed = this.baseSpeed * effect;
    }
    
    // 沿著來的路往回退，退到出怪口為止
    moveBack(deltaTime) {
        const path = this.assignedPath ? this.assignedPath.path : this.path.path;
        let left = TDRules.ULT.speed * deltaTime / 1000;
        while (left > 0 && this.pathIndex > 0) {
            const p = path[this.pathIndex - 1], c = this.path.grid[p.row][p.col];
            const dx = c.centerX - this.x, dy = c.centerY - this.y, d = Math.sqrt(dx * dx + dy * dy);
            if (d <= left) { this.x = c.centerX; this.y = c.centerY; left -= d; if (this.pathIndex === 1) break; this.pathIndex--; }
            else { this.x += dx / d * left; this.y += dy / d * left; left = 0; }
        }
    }
    
    // 到達終點
    reachEnd() {
        this.isAlive = false;
        // 通知遊戲主堡受到傷害
        if (this.onReachEnd) {
            this.onReachEnd(this);
        }
    }
    
    // 死亡
    die() {
        this.isAlive = false;
        
        // 播放死亡音效
        if (this.onDeath) {
            this.onDeath(this);
        }
        
        // 掉落獎勵
        if (this.onReward) {
            this.onReward(this.reward);
        }
        
        // 播放死亡音效
        if (typeof AudioManager !== 'undefined' && AudioManager.playSound) {
            AudioManager.playSound(TD_CONFIG.SOUNDS.ENEMY_DEATH);
        }
    }
    
    // 渲染敵人
    render(ctx, resources) {
        if (!this.isAlive) return;
        
        const src = this.sprite.src;
        const image = TDArt.enemy(this.type, src ? resources.getImage(src.replace('assets/images/', '').replace('.png', '')) : null);
        
        if (!image) {
            // 如果圖片未載入，使用備用渲染
            this.renderFallback(ctx);
            return;
        }
        
        ctx.save();
        const now = TDClock.now(), w = image.artW, h = image.artH;
        const X = Math.round(this.x), Y = Math.round(this.y);
        const still = this.freezeUntil > now;
        const hop = still ? 0 : Math.round(Math.abs(Math.sin(this.animationTime * (this.isKing ? 0.004 : 0.009) + this.bob)) * (this.isKing ? 6 : 4));
        this.sprite.width = w; this.sprite.height = h; // 血條和傷害數字跟著實際大小
        
        // 影子
        const sh = TDArt.shadow(w);
        ctx.drawImage(sh, X - (sh.width >> 1), Math.round(Y + h / 2 - 2 - sh.height / 2));
        
        this.renderEnemyAura(ctx);
        if (this.isSlowed) this.renderSlowEffect(ctx);
        if (this.elite) { ctx.strokeStyle = this.elite; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(X, Y + h / 2 - 2, w * 0.5, w * 0.2, 0, 0, Math.PI * 2); ctx.stroke(); }
        
        if (this.hitFlashTime > 0) ctx.globalAlpha = this.isKing ? 0.93 : 0.7;
        if (this.type === 'GHOST') ctx.globalAlpha *= 0.82;
        ctx.drawImage(image, X - w / 2, Y - h / 2 - hop, w, h);
        ctx.globalAlpha = 1;
        
        if (still) { ctx.fillStyle = 'rgba(170, 225, 255, 0.55)'; ctx.fillRect(X - w / 2, Y - h / 2, w, h); ctx.strokeStyle = '#e8faff'; ctx.lineWidth = 2; ctx.strokeRect(X - w / 2, Y - h / 2, w, h); }
        if (this.burnUntil > now) { for (let i = 0; i < 3; i++) { const t = (now / 260 + i / 3 + this.bob) % 1; ctx.fillStyle = i % 2 ? '#ffd04a' : '#ff7a3c'; ctx.fillRect(X - w / 3 + i * w / 3 - 2, Y + h / 4 - t * h * 0.7, 5, 6); } }
        if (this.shieldUntil > now) { ctx.strokeStyle = 'rgba(140, 220, 255, 0.9)'; ctx.fillStyle = 'rgba(140, 220, 255, 0.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X, Y, w * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        
        // 繪製血條
        this.renderHealthBar(ctx);
        
        // 繪製特殊狀態指示器
        if (this.isBoss) {
            this.renderBossIndicator(ctx);
        }
        
        ctx.restore();
    }
    
    // 備用渲染（當圖片未載入時）
    renderFallback(ctx) {
        ctx.save();
        
        // 繪製敵人光環效果
        this.renderEnemyAura(ctx);
        
        // 繪製基本形狀
        ctx.fillStyle = this.getEnemyColor();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
        ctx.fill();
        
        // 繪製邊框
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // 繪製血條
        this.renderHealthBar(ctx);
        
        // 繪製減速效果
        if (this.isSlowed) {
            this.renderSlowEffect(ctx);
        }
        
        // 繪製特殊狀態指示器
        if (this.isBoss) {
            this.renderBossIndicator(ctx);
        }
        
        ctx.restore();
    }
    
    // 根據敵人類型獲取顏色
    getEnemyColor() {
        const colors = {
            'ZOMBIE': '#8B4513',
            'FAST_ZOMBIE': '#FF6347',
            'TANK_ZOMBIE': '#696969',
            'BOSS_ZOMBIE': '#8B0000'
        };
        return colors[this.type] || '#8B4513';
    }
    
    // 渲染血條
    renderHealthBar(ctx) {
        if (this.hp >= this.maxHp && !this.isBoss && !this.isKing) return; // 滿血的小怪不畫，畫面才不會一片綠線
        // 使用實際渲染高度來計算血條位置
        const drawHeight = this.sprite.height || this.size;
        const barWidth = this.sprite.width || this.size;
        const barHeight = 4;
        const barY = this.y - drawHeight / 2 - 8;
        
        // 背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth, barHeight);
        
        // 血量
        const healthPercent = this.hp / this.maxHp;
        let healthColor;
        if (healthPercent > 0.6) {
            healthColor = '#00ff00';
        } else if (healthPercent > 0.3) {
            healthColor = '#ffff00';
        } else {
            healthColor = '#ff0000';
        }
        
        ctx.fillStyle = healthColor;
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
        
    }
    
    // 減速：藍色光環加冰晶。先烤成小圖，不然幾百隻一起被減速時光畫圓就會掉格
    renderSlowEffect(ctx) {
        const c = TDArt.slowRing(this.sprite.width), now = TDClock.now();
        const a = ctx.globalAlpha;
        ctx.globalAlpha = a * (0.6 + 0.3 * Math.sin(now * 0.008 + this.bob));
        ctx.drawImage(c, Math.round(this.x - c.width / 2), Math.round(this.y - c.height / 2));
        ctx.globalAlpha = a;
    }
    
    // 渲染敵人光環效果
    renderEnemyAura(ctx) {
        if (!this.isBoss) return;
        
        const pulseIntensity = 0.2 + 0.3 * Math.sin(Date.now() * 0.003);
        ctx.strokeStyle = `rgba(255, 0, 0, ${pulseIntensity})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size + 8, 0, Math.PI * 2);
        ctx.stroke();
        
        // 內層光環
        ctx.strokeStyle = `rgba(255, 100, 0, ${pulseIntensity * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size + 12, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    // 渲染Boss指示器
    renderBossIndicator(ctx) {
        // 使用實際渲染高度來計算指示器位置（BOSS 為 123x160 比例）
        const drawHeight = this.sprite.height || this.size;
        ctx.fillStyle = '#FF0000';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS', this.x, this.y - drawHeight / 2 - 12);
    }
    
    // 離主堡還有幾格（給「最快到主堡」用）
    stepsLeft() {
        return (this.assignedPath ? this.assignedPath.path.length : 0) - this.pathIndex;
    }
    
    // 獲取碰撞半徑
    getCollisionRadius() {
        return this.size / 2;
    }
    
    // 檢查是否與某點碰撞
    isCollidingWith(x, y, radius = 0) {
        return TDDist.within(this.x, this.y, x, y, this.getCollisionRadius() + radius);
    }
}

/**
 * 敵人管理器（TDEnemyManager）
 *
 * 維護說明：
 * - 依據 `TD_CONFIG.WAVES` 生成波次佇列，每個項目定義 `type / count / interval`
 *   ‣ 要調整波次數量或組成，只需修改 `td_config.js` 中的 WAVES 陣列
 * - `spawnEnemy()` 會從 `this.map.paths` 中挑路並套用 `hpMultiplier`（每波 +10%，上限 300%）
 *   ‣ 若要調整難度成長，可修改 `hpMultiplier` 計算式
 * - `enemy.assignedPath` 為單格寬路線；路線來自 `TDMap.generatePath`，若需要特殊地圖邏輯請改該檔
 * - 管理器透過 `onEnemyDeath / onEnemyReachEnd / onGoldReward` 對外回報事件，可在 TDGame 綁定統計或音效
 */
class TDEnemyManager {
    constructor(config, map, gameState) {
        this.config = config;
        this.map = map;
        this.gameState = gameState;
        this.enemies = [];
        this.spawnQueue = [];
        this.lastSpawnTime = 0;
        this.fx = []; // 補血、跺腳、召喚的圓圈
        
        // 綁定回調
        this.onEnemyDeath = null;
        this.onEnemyReachEnd = null;
        this.onGoldReward = null;
    }
    
    // 更新所有敵人
    update(deltaTime, currentTime) {
        // 暫停時不生成或更新敵人
        if (this.gameState && this.gameState.isPaused) {
            return;
        }
        
        // 生成新敵人
        this.spawnEnemies(currentTime);
        
        // 更新現有敵人
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(deltaTime, currentTime);
            
            if (!enemy.isAlive) {
                this.enemies.splice(i, 1);
                
                // 檢查波次是否完成
                this.checkWaveCompletion();
            }
        }
    }
    
    // 生成敵人
    spawnEnemies(currentTime) {
        if (!this.gameState.isWaveActive) return;
        // 準備時間內絕對不生成敵人：只在 wavePrepTimer <= 0（準備結束之後）才開始依時間軸生怪
        if (this.gameState.wavePrepTimer > 0) return;
        
        const spawnQueue = this.gameState.waveSpawnQueue;
        // 使用波次生成經過時間（毫秒），不直接依賴真實時間，確保暫停不會「補生」敵人
        const elapsed = this.gameState.waveSpawnElapsed || 0;
        // 根據預先排好的 spawnTime，在 0~10 秒內把整個隊列生完
        for (let i = spawnQueue.length - 1; i >= 0; i--) {
            const spawnData = spawnQueue[i];
            // 依據累積生成時間判斷是否應該生成（允許同一幀多隻，只要時間到了）
            if (!spawnData.spawned && elapsed >= spawnData.spawnTime) {
                this.spawnEnemy(spawnData.type, spawnData.pathIndex);
                spawnData.spawned = true;
                spawnQueue.splice(i, 1);
            }
        }
    }

    /**
     * 生成單個敵人
     *
     * 維護說明：
     * - 使用指定的路徑索引，確保敵人平均分配到4條路徑
     * - 血量、難度、變異、能力在 prepare()
     */
    spawnEnemy(type, pathIndex = null) {
        // 如果沒有指定路徑索引，則隨機選擇（向後兼容）
        if (pathIndex === null || pathIndex === undefined) {
            pathIndex = Math.floor(Math.random() * this.map.paths.length);
        } else {
            // 確保路徑索引在有效範圍內
            pathIndex = Math.max(0, Math.min(pathIndex, this.map.paths.length - 1));
        }
        
        const selectedPath = this.map.paths[pathIndex];
        const spawnPoint = this.map.grid[selectedPath.start.row][selectedPath.start.col];
        
        if (!spawnPoint) {
            console.error('無法找到敵人出生點');
            return;
        }
        
        // 創建敵人。一律從出怪口開始走
        const enemy = new TDEnemy(type, spawnPoint.centerX, spawnPoint.centerY, this.map, this.config);
        
        // 為敵人分配特定的路徑
        enemy.assignedPath = selectedPath;
        this.prepare(enemy);
        this.enemies.push(enemy);
        return enemy;
    }
    
    // 套用波次血量、難度、變異和能力，並接上死亡與到達主堡的處理
    prepare(enemy) {
        const waveIndex = this.gameState.wave || 0, cfg = this.config, k = enemy.enemyConfig;
        const hpMultiplier = cfg.hpMul ? cfg.hpMul(waveIndex) : Math.min(3.0, 1.0 + (waveIndex * 0.1));
        enemy.maxHp = Math.floor(enemy.maxHp * hpMultiplier);
        enemy.hp = enemy.maxHp;
        enemy.bob = this._bob = ((this._bob || 0) + 1.7) % 6.28;
        const affix = this.gameState.getWave(waveIndex).affix;
        let speed = enemy.baseSpeed * (cfg.DIFF ? cfg.DIFF.speed : 1);
        if (affix && !enemy.isKing) {
            enemy.elite = affix.color;
            if (affix.id === 'swift') speed *= 1.15;
            if (affix.id === 'iron') enemy.armor += 6;
            if (affix.id === 'regen') enemy.regen = 0.02;
        }
        enemy.speed = enemy.baseSpeed = speed;
        if (k.heal || k.king) enemy.skill = (e, now) => this.useSkill(e, now);
        
        
        // 綁定回調
        enemy.onDeath = (enemy) => {
            this.gameState.enemiesKilled++;
            if (this.onEnemyDeath) {
                this.onEnemyDeath(enemy);
            }
            if (this.onGoldReward) {
                this.onGoldReward(enemy.reward);
            }
            
            if (k.split) for (let i = 0; i < k.split; i++) this.spawnAt('MINI', enemy, i ? 14 : -14);
            const coins = cfg.coinsFor ? cfg.coinsFor(waveIndex, enemy) : 5;
            if (coins <= 0) return;
            // 每擊敗1隻敵人固定+5通用金幣（用於購買天賦系統；無盡 30 波後 1 枚、召喚出來的 0 枚）
            // 參考生存模式的實現方式
            try {
                if (typeof window !== 'undefined' && window.Game && typeof window.Game.addCoins === 'function') {
                    window.Game.addCoins(coins);
                    // Game.addCoins 會自動觸發 COINS_CHANGED 事件並更新 UI
                    // 但為了確保即時更新，我們也直接調用 DefenseUI.updateCoins()
                    if (typeof window !== 'undefined' && window.DefenseUI && typeof window.DefenseUI.updateCoins === 'function') {
                        window.DefenseUI.updateCoins();
                    }
                } else if (typeof Game !== 'undefined' && typeof Game.addCoins === 'function') {
                    Game.addCoins(coins);
                    if (typeof DefenseUI !== 'undefined' && typeof DefenseUI.updateCoins === 'function') {
                        DefenseUI.updateCoins();
                    }
                }
            } catch (e) {
                console.warn('增加通用金幣失敗:', e);
            }
        };
        
        enemy.onReachEnd = (enemy) => {
            this.gameState.damageBase(enemy.baseDamage); // 小怪 1、BOSS 5、大魔王 20 以上
            if (this.onEnemyReachEnd) {
                this.onEnemyReachEnd(enemy);
            }
            
            // 播放敵人到達終點音效
            if (typeof AudioManager !== 'undefined' && AudioManager.playSound) {
                AudioManager.playSound(TD_CONFIG.SOUNDS.ENEMY_REACH_BASE);
            }
        };
        
    }
    
    // 在某隻怪旁邊生出另一隻（分裂、召喚），沿同一條路繼續走
    spawnAt(type, from, dx) {
        const e = new TDEnemy(type, from.x + dx, from.y + (dx ? 6 : 0), this.map, this.config);
        e.assignedPath = from.assignedPath;
        e.pathIndex = from.pathIndex;
        this.prepare(e);
        this.enemies.push(e);
        return e;
    }
    
    // 補血菇和大魔王的招式
    useSkill(e, now) {
        const k = e.enemyConfig;
        if (!e.skillAt) e.skillAt = now + (k.heal ? 800 : 3000);
        if (k.rage && !e.raged && e.hp < e.maxHp / 2) {
            e.raged = true;
            e.shieldUntil = now + 3000;
            e.speed = e.baseSpeed = e.baseSpeed * 1.5;
            this.fx.push({ x: e.x, y: e.y, r: 200, c: '#ff8a4c', t: now });
            if (this.onNotice) this.onNotice(k.name + '生氣了！護盾 3 秒，之後變快');
        }
        if (now < e.skillAt || e.freezeUntil > now) return;
        if (k.heal) {
            e.skillAt = now + 1500;
            let n = 0;
            for (const o of this.enemies) if (o !== e && o.isAlive && !o.isKing && o.hp < o.maxHp && TDDist.within(o.x, o.y, e.x, e.y, 130)) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * k.heal); n++; }
            if (n) this.fx.push({ x: e.x, y: e.y, r: 130, c: '#7be08a', t: now });
        }
        if (k.stomp) {
            e.skillAt = now + k.stomp;
            this.fx.push({ x: e.x, y: e.y, r: 260, c: '#ffd04a', t: now });
            if (this.onStomp) this.onStomp(e.x, e.y, 260, 2000);
        }
        if (k.summon) {
            e.skillAt = now + k.summon;
            for (let i = 0; i < 4; i++) this.spawnAt('MINI', e, (i - 1.5) * 26);
            this.fx.push({ x: e.x, y: e.y, r: 110, c: '#ff9fcf', t: now });
        }
    }
    
    // 檢查波次是否完成
    checkWaveCompletion() {
        if (this.gameState.isWaveActive && 
            this.gameState.waveSpawnQueue.length === 0 && 
            this.enemies.length === 0) {
            this.gameState.completeWave();
        }
    }
    
    // 獲取範圍內的敵人
    getEnemiesInRange(x, y, range) {
        return this.enemies.filter(enemy => TDDist.within(enemy.x, enemy.y, x, y, range));
    }
    
    // 獲取最近的敵人
    getNearestEnemy(x, y, range = Infinity) {
        let nearest = null;
        let nearestDistSq = TDDist.limitSq(range);
        
        this.enemies.forEach(enemy => {
            const distSq = TDDist.sq(enemy.x, enemy.y, x, y);
            if (distSq < nearestDistSq) {
                nearest = enemy;
                nearestDistSq = distSq;
            }
        });
        
        return nearest;
    }
    
    // 渲染所有敵人
    render(ctx, resources) {
        const v = this.view, now = TDClock.now();
        this.fx = this.fx.filter(f => now - f.t < 500);
        for (const f of this.fx) {
            const t = Math.max(0, (now - f.t) / 500);
            ctx.save(); ctx.globalAlpha = (1 - t) * 0.8; ctx.strokeStyle = f.c; ctx.lineWidth = 6 * (1 - t) + 1;
            ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.2 + 0.8 * t), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        // 畫面外的不畫
        this.enemies.forEach(enemy => {
            if (v && (enemy.x < v.x - 80 || enemy.x > v.x + v.w + 80 || enemy.y < v.y - 80 || enemy.y > v.y + v.h + 80)) return;
            enemy.render(ctx, resources);
        });
    }
    
    // 清除所有敵人
    clear() {
        this.enemies = [];
        this.spawnQueue = [];
        this.lastSpawnTime = 0;
        this.fx = [];
    }
    
    // 獲取敵人數量
    getEnemyCount() {
        return this.enemies.length;
    }
}

// 導出類別
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TDEnemy, TDEnemyManager };
} else {
    window.TDEnemy = TDEnemy;
    window.TDEnemyManager = TDEnemyManager;
}
