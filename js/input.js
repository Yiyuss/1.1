// 輸入控制系統

// 手機：沒有滑鼠懸停的觸控。縮小的電腦視窗、外接滑鼠的觸控筆電不進來。
function isPhonePlayDevice() {
    try {
        if (!window.matchMedia) return false;
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false;
        if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return true;
        if ((navigator.maxTouchPoints || 0) > 1 && window.matchMedia('(hover: none)').matches) return true;
    } catch (_) {}
    return false;
}
window.isPhonePlayDevice = isPhonePlayDevice;

// 管理員快捷鍵只給作者自己的電腦用（開始本地測試.bat 或直接開檔案）。
// 看的是網址，不用記得上傳前關掉；放上網站後自動失效，挑戰和防禦的 Ctrl+M 也看這個。
const ADMIN_LOCAL = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
Object.defineProperty(window, 'ADMIN_LOCAL', { value: ADMIN_LOCAL, writable: false, configurable: false });

// 其他模式的手機鈕會來登記。離開模式要清掉，避免生存誤觸。
function clearPhoneModeHooks(mode) {
    if (!window.phoneModeHooks) return;
    if (!mode || window.phoneModeHooks.mode === mode) window.phoneModeHooks = null;
}
window.clearPhoneModeHooks = clearPhoneModeHooks;

// 手機把手指換成畫布座標。不取代各模式原本的滑鼠點擊。
function bindPhoneCanvasTouch(events, canvas, onPoint, opts) {
    if (!(window.isPhonePlayDevice && window.isPhonePlayDevice())) return;
    if (!events || !canvas || typeof onPoint !== 'function') return;
    const handler = (e) => {
        const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
        if (!t) return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        if (e.cancelable) e.preventDefault();
        onPoint((t.clientX - rect.left) * (canvas.width / rect.width), (t.clientY - rect.top) * (canvas.height / rect.height));
    };
    const listen = { capture: true, passive: false };
    events.on(canvas, 'touchstart', handler, listen);
    if (!opts || opts.move !== false) events.on(canvas, 'touchmove', handler, listen);
}
window.bindPhoneCanvasTouch = bindPhoneCanvasTouch;
try {
    if (isPhonePlayDevice()) document.documentElement.classList.add('phone-play');
} catch (_) {}

const Input = {
    keys: {},
    mousePosition: { x: 0, y: 0 },
    mouseTarget: null,
    isMouseMoving: false,
    
    init: function() {
        // 監聽按鍵按下事件
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;

            // ============================================================================
            // 管理員測試指令（Admin Hotkeys）
            // - Ctrl+P：+99999 金幣（生存模式）
            // - Ctrl+I：+10000 經驗（生存模式；固定值不吃加成）
            // - Ctrl+M：直接勝利（生存模式）
            // - Ctrl+O：清除金幣（全域）
            //
            // 注意：
            // - Ctrl+P / Ctrl+I / Ctrl+O 皆有瀏覽器預設快捷鍵，需 preventDefault。
            // - 使用 e.repeat 防止按住鍵時連續觸發。
            // - 只在作者自己的電腦有效（ADMIN_LOCAL）。網站上這幾組鍵還給瀏覽器。
            // ============================================================================
            const isCtrl = !!(e.ctrlKey || e.metaKey);
            if (ADMIN_LOCAL && isCtrl) {
                const k = (e.key || '').toLowerCase();
                if (k === 'p' || k === 'i' || k === 'm' || k === 'o') {
                    if (e.repeat) return;
                    e.preventDefault();
                    e.stopPropagation();

                    // 僅生存模式可用的指令：用 ModeId 做最嚴格的隔離，避免跨模式污染
                    let activeModeId = null;
                    try {
                        activeModeId = Utils.getActiveModeId();
                    } catch (_) {}
                    const isSurvivalMode = (activeModeId === 'survival') || (typeof Game !== 'undefined' && Game && Game.mode === 'survival');

                    // 防呆：Game 未初始化時不做任何事
                    const G = (typeof Game !== 'undefined') ? Game : null;

                    if (k === 'o') {
                        // 全域：清除金幣
                        try {
                            if (G) {
                                G.coins = 0;
                                if (typeof G.saveCoins === 'function') G.saveCoins();
                                if (typeof UI !== 'undefined' && UI.updateCoinsDisplay) {
                                    UI.updateCoinsDisplay(G.coins);
                                }
                                console.log('[Admin] CTRL+O: 已清除所有金幣');
                            }
                        } catch (_) {}
                        return;
                    }

                    // 其餘指令僅限生存模式
                    if (!isSurvivalMode) return;
                    if (!G || G.isGameOver) return;

                    if (k === 'p') {
                        try {
                            if (!G.isPaused && typeof G.addCoins === 'function') {
                                G.addCoins(99999);
                                console.log('[Admin] CTRL+P: +99999 Coins');
                            }
                        } catch (_) {}
                        return;
                    }

                    if (k === 'i') {
                        try {
                            if (G.player && typeof G.player.gainExperience === 'function') {
                                G.player.gainExperience(10000, { ignoreMultiplier: true });
                                console.log('[Admin] CTRL+I: +10000 EXP');
                            }
                        } catch (_) {}
                        return;
                    }

                    if (k === 'm') {
                        try {
                            if (!G.isPaused && typeof G.victory === 'function') {
                                G.victory();
                                console.log('[Admin] CTRL+M: Victory');
                            }
                        } catch (_) {}
                        return;
                    }
                }
            }
        });
        
        // 監聽按鍵釋放事件
        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
            // 按住 d 時碰到 Shift 或大寫鎖定，放開送來的是 D。大小寫一起放開，否則人會一直走
            if (typeof e.key === 'string' && e.key.length === 1) {
                this.keys[e.key.toLowerCase()] = false;
                this.keys[e.key.toUpperCase()] = false;
            }
        });
        
        // 禁止右鍵與非左鍵點擊（避免觸發瀏覽器選單或異常行為）
        try {
            // 全域關閉右鍵選單（包含遊戲內外）
            window.addEventListener('contextmenu', (e) => {
                e.preventDefault();
            });
            // 畫布層再保險一次關閉右鍵選單與非主鍵點擊
            if (Game && Game.canvas) {
                Game.canvas.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                });
                Game.canvas.addEventListener('mousedown', (e) => {
                    // 只允許左鍵（button === 0），中鍵(1)/右鍵(2)一律阻止
                    if (e.button !== 0) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                });
                // 輔助：阻止非主鍵 click（Chrome/firefox 的 auxclick）
                Game.canvas.addEventListener('auxclick', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                });
            }
        } catch (_) {}

        // 監聽滑鼠點擊事件
        Game.canvas.addEventListener('click', (e) => {
            const rect = Game.canvas.getBoundingClientRect();
            const camX = Game.camera?.x || 0;
            const camY = Game.camera?.y || 0;
            const rotatedPortrait = document.documentElement.classList.contains('mobile-rotation-active');
            if (rotatedPortrait) {
                // 直立旋轉90°：畫面座標→原始畫布座標（CW 映射）
                const u = (e.clientX - rect.left) / rect.width;   // [0,1]
                const v = (e.clientY - rect.top) / rect.height;   // [0,1]
                this.mousePosition.x = v * Game.canvas.width + camX;          // x = v * W
                this.mousePosition.y = (1 - u) * Game.canvas.height + camY;   // y = (1-u) * H
            } else {
                const scaleX = Game.canvas.width / rect.width;
                const scaleY = Game.canvas.height / rect.height;
                // 未旋轉：標準座標換算
                this.mousePosition.x = (e.clientX - rect.left) * scaleX + camX;
                this.mousePosition.y = (e.clientY - rect.top) * scaleY + camY;
            }
            // 將目標點夾限在可到達範圍內，避免卡在邊界
            const halfW = Game.player ? Game.player.width / 2 : 0;
            const halfH = Game.player ? Game.player.height / 2 : 0;
            const worldW = Game.worldWidth || Game.canvas.width;
            const worldH = Game.worldHeight || Game.canvas.height;
            const margin = CONFIG.PLAYER?.BORDER_MARGIN || 0;
            const clampedX = Utils.clamp(this.mousePosition.x, halfW + margin, Math.max(halfW + margin, worldW - halfW - margin));
            const clampedY = Utils.clamp(this.mousePosition.y, halfH + margin, Math.max(halfH + margin, worldH - halfH - margin));
            this.mouseTarget = { x: clampedX, y: clampedY };
            this.isMouseMoving = true;
            // console.log('滑鼠點擊目標(已夾限):', this.mouseTarget); // 已移除：避免刷屏
        });
        
        // 監聽滑鼠移動事件（僅在按住左鍵時拖曳）
        Game.canvas.addEventListener('mousemove', (e) => {
            // 僅在按住左鍵（拖曳）時才更新目標，避免快速點擊後持續跟隨
            if (!this.isMouseMoving || !(e.buttons & 1)) return;
            const rect = Game.canvas.getBoundingClientRect();
            const camX = Game.camera?.x || 0;
            const camY = Game.camera?.y || 0;
            const rotatedPortrait = document.documentElement.classList.contains('mobile-rotation-active');
            if (rotatedPortrait) {
                // 與點擊一致：CW 旋轉的逆映射
                const u = (e.clientX - rect.left) / rect.width;   // [0,1]
                const v = (e.clientY - rect.top) / rect.height;   // [0,1]
                this.mousePosition.x = v * Game.canvas.width + camX;
                this.mousePosition.y = (1 - u) * Game.canvas.height + camY;
            } else {
                const scaleX = Game.canvas.width / rect.width;
                const scaleY = Game.canvas.height / rect.height;
                // 轉為世界座標（加上鏡頭偏移）
                this.mousePosition.x = (e.clientX - rect.left) * scaleX + camX;
                this.mousePosition.y = (e.clientY - rect.top) * scaleY + camY;
            }
            // 夾限更新
            const halfW = Game.player ? Game.player.width / 2 : 0;
            const halfH = Game.player ? Game.player.height / 2 : 0;
            const worldW = Game.worldWidth || Game.canvas.width;
            const worldH = Game.worldHeight || Game.canvas.height;
            const margin = CONFIG.PLAYER?.BORDER_MARGIN || 0;
            const clampedX = Utils.clamp(this.mousePosition.x, halfW + margin, Math.max(halfW + margin, worldW - halfW - margin));
            const clampedY = Utils.clamp(this.mousePosition.y, halfH + margin, Math.max(halfH + margin, worldH - halfH - margin));
            this.mouseTarget = { x: clampedX, y: clampedY };
        });

        this._bindPhoneTouch();
        
        console.log('輸入系統已初始化');
    },

    // 手機生存：手指點與拖走原來的點地。不改滑鼠那段。其他模式不攔截，點擊仍會發生。
    _bindPhoneTouch: function() {
        if (this._phoneTouchBound) return;
        if (!(window.isPhonePlayDevice && window.isPhonePlayDevice())) return;
        if (!Game || !Game.canvas) return;
        this._phoneTouchBound = true;
        const onTouch = (e) => {
            let survival = false;
            try { survival = Utils.isSurvivalModeContext(); } catch (_) {}
            if (!survival) return;
            const levelUp = document.getElementById('level-up-menu');
            const skills = document.getElementById('skills-menu');
            const overlay = document.getElementById('phone-rotate-overlay');
            if (levelUp && !levelUp.classList.contains('hidden')) return;
            if (skills && !skills.classList.contains('hidden')) return;
            if (overlay && !overlay.classList.contains('hidden')) return;
            const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
            if (!t) return;
            if (e.cancelable) e.preventDefault();
            this._setTargetFromClient(t.clientX, t.clientY);
        };
        Game.canvas.addEventListener('touchstart', onTouch, { passive: false });
        Game.canvas.addEventListener('touchmove', onTouch, { passive: false });
        document.addEventListener('touchmove', (e) => {
            const game = document.getElementById('game-screen');
            if (!game || game.classList.contains('hidden')) return;
            if (e.target && e.target.closest && e.target.closest('#level-up-menu, #skills-menu, #phone-rotate-overlay, #challenge-menu, #stage-menu, #defense-menu, #main-mode-menu')) return;
            if (e.cancelable) e.preventDefault();
        }, { passive: false });
    },

    _setTargetFromClient: function(clientX, clientY) {
        const rect = Game.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const camX = Game.camera?.x || 0;
        const camY = Game.camera?.y || 0;
        const scaleX = Game.canvas.width / rect.width;
        const scaleY = Game.canvas.height / rect.height;
        this.mousePosition.x = (clientX - rect.left) * scaleX + camX;
        this.mousePosition.y = (clientY - rect.top) * scaleY + camY;
        const halfW = Game.player ? Game.player.width / 2 : 0;
        const halfH = Game.player ? Game.player.height / 2 : 0;
        const worldW = Game.worldWidth || Game.canvas.width;
        const worldH = Game.worldHeight || Game.canvas.height;
        const margin = CONFIG.PLAYER?.BORDER_MARGIN || 0;
        const clampedX = Utils.clamp(this.mousePosition.x, halfW + margin, Math.max(halfW + margin, worldW - halfW - margin));
        const clampedY = Utils.clamp(this.mousePosition.y, halfH + margin, Math.max(halfH + margin, worldH - halfH - margin));
        this.mouseTarget = { x: clampedX, y: clampedY };
        this.isMouseMoving = true;
    },
    
    // 檢查按鍵是否被按下
    isKeyDown: function(key) {
        return this.keys[key] === true;
    },
    
    // 獲取移動方向
    getMovementDirection: function() {
        const direction = { x: 0, y: 0 };
        
        // ✅ 修復：當玩家按下 WASD/方向鍵時，立即取消滑鼠目標，避免「點擊障礙物後卡住、WASD 失效」的問題
        // 根因：點擊障礙物方向時，玩家被碰撞阻擋無法到達目標，distance 永遠 >= 5，isMouseMoving 恆為 true，
        //       每幀都回傳滑鼠方向並提前 return，導致 WASD 從未被檢查。
        const hasKeyboardInput = this.isKeyDown('ArrowUp') || this.isKeyDown('ArrowDown') || this.isKeyDown('ArrowLeft') || this.isKeyDown('ArrowRight') ||
            this.isKeyDown('w') || this.isKeyDown('W') || this.isKeyDown('s') || this.isKeyDown('S') || this.isKeyDown('a') || this.isKeyDown('A') || this.isKeyDown('d') || this.isKeyDown('D');
        if (hasKeyboardInput && this.isMouseMoving && this.mouseTarget) {
            this.isMouseMoving = false;
            this.mouseTarget = null;
        }
        
        // 處理滑鼠移動
        if (this.isMouseMoving && this.mouseTarget) {
            // 計算玩家到目標點的向量
            const dx = this.mouseTarget.x - Game.player.x;
            const dy = this.mouseTarget.y - Game.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // 如果距離很小，表示已經到達目標點
            if (distance < 5) {
                this.isMouseMoving = false;
                this.mouseTarget = null;
            } else {
                // 標準化方向向量
                direction.x = dx / distance;
                direction.y = dy / distance;
                return direction;
            }
        }
        
        // 上下左右或WASD控制
        if (this.isKeyDown('ArrowUp') || this.isKeyDown('w') || this.isKeyDown('W')) {
            direction.y = -1;
        }
        if (this.isKeyDown('ArrowDown') || this.isKeyDown('s') || this.isKeyDown('S')) {
            direction.y = 1;
        }
        if (this.isKeyDown('ArrowLeft') || this.isKeyDown('a') || this.isKeyDown('A')) {
            direction.x = -1;
        }
        if (this.isKeyDown('ArrowRight') || this.isKeyDown('d') || this.isKeyDown('D')) {
            direction.x = 1;
        }
        
        // 對角線移動時進行標準化，使速度保持一致
        if (direction.x !== 0 && direction.y !== 0) {
            const length = Math.sqrt(direction.x * direction.x + direction.y * direction.y);
            direction.x /= length;
            direction.y /= length;
        }
        
        return direction;
    },

    // 失焦清掉卡住的方向：瀏覽器常常不送放開鍵，人會一直往左跑。單機和組隊同一套輸入。
    releaseHeldKeys: function() {
        this.keys = {};
        this.isMouseMoving = false;
        this.mouseTarget = null;
    }
};
