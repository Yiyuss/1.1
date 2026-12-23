// 挑戰模式（Challenge Mode）骨架 - 使用 GameModeManager
// 目標：示範以隔離上下文（ctx）開發新模式，避免污染生存模式或全域狀態。
// 注意：不改動既有生存模式與主程式；此檔僅註冊新模式供未來啟用。

// -------------- 安全播放輔助 --------------
let _needResumeShura = false;          // 被瀏覽器阻擋後，等待使用者互動補播
let _selectedMapId = 'challenge-1';   // 記錄當前選擇的地圖ID
// 守衛：僅在挑戰模式活動且非結束畫面時才允許播放 BGM
function shouldPlayChallengeBGM(){
  try {
    if (Utils.getActiveModeId() !== 'challenge') return false;
    if (typeof UI !== 'undefined' && UI.isScreenVisible) {
      if (UI.isScreenVisible('victory-screen') || UI.isScreenVisible('game-over-screen')) return false;
    }
    // 若存在本地挑戰結束覆蓋層，也不播放
    try { const ceo = document.getElementById('challenge-end-overlay'); if (ceo) return false; } catch(_){}
    return true;
  } catch(_) { return false; }
}
function safePlayShura(ctx) {
  if (!shouldPlayChallengeBGM()) return;
  try {
    // 根據地圖選擇播放不同的BGM
    let musicKey = 'shura_music';
    if (_selectedMapId === 'challenge-2') musicKey = 'boss2_music';
    else if (_selectedMapId === 'challenge-3') musicKey = 'boss3_music';
    else if (_selectedMapId === 'challenge-4') musicKey = 'boss4_music';

    // 統一走模式上下文音訊介面，確保先解除靜音再播放
    ctx.audio.unmuteAndPlay(musicKey, { loop: true });

    _needResumeShura = false;
  } catch (err) {
    // 只處理 AbortError（用戶尚未互動導致）或其他播放錯誤
    if ((err && err.name === 'AbortError') || (err && String(err.message||'').includes('play')) || 
        (err && (err.name === 'NotAllowedError' || err.name === 'NotSupportedError'))) {
      _needResumeShura = true;
    }
    // 其餘錯誤也吃掉，避免中斷遊戲迴圈
  }
}
// -------------- 安全播放結束 --------------
(function(){
  const MODE_ID = 'challenge';

  const ChallengeMode = {
    id: MODE_ID,
    // 宣告該模式需要的資源（僅在進入模式時載入）
    getManifest(){
      return {
        images: [
          { key: 'challenge_bg4', src: 'assets/images/background4.png' },
          { key: 'challenge_bg5', src: 'assets/images/background5.jpg' },
          { key: 'challenge_bg6', src: 'assets/images/background6.jpg' },
          { key: 'challenge_bg7', src: 'assets/images/background7.jpg' },
          { key: 'challenge_player', src: 'assets/images/player.gif' },
          { key: 'challenge_avatar', src: 'assets/images/player1-2.png' },
          { key: 'player2-1', src: 'assets/images/player2-1.png' }, // 灰妲右向圖片
          { key: 'challenge_boss_gif', src: 'assets/images/challengeBOSS-1.gif' },
          { key: 'challenge_boss2_img', src: 'assets/images/challengeBOSS-2.png' },
          { key: 'challenge_boss3_img', src: 'assets/images/challengeBOSS-3.png' },
          { key: 'challenge_boss3_img_2', src: 'assets/images/challengeBOSS-3-2.png' },
          { key: 'challenge_boss3_img_3', src: 'assets/images/challengeBOSS-3-3.png' },
          { key: 'challenge_boss3_img_4', src: 'assets/images/challengeBOSS-3-4.png' },
          { key: 'challenge_boss3_img_5', src: 'assets/images/challengeBOSS-3-5.png' },
          { key: 'challenge_boss3_img_6', src: 'assets/images/challengeBOSS-3-6.png' },
          { key: 'challenge_boss4_img', src: 'assets/images/challengeBOSS-4.gif' },
          { key: 'aperture', src: 'assets/images/aperture.png' }
        ],
        audio: [
          { name: 'shura_music', src: 'assets/audio/Shura.mp3', loop: true },
          { name: 'boss2_music', src: 'assets/audio/BOSS2.mp3', loop: true },
          { name: 'boss3_music', src: 'assets/audio/BOSS3.mp3', loop: true },
          { name: 'boss4_music', src: 'assets/audio/BOSS4.mp3', loop: true },
          { name: 'challenge_laser', src: 'assets/audio/challenge_laser.mp3', loop: false }
        ],
        json: []
      };
    },
    // 進入模式：掛載事件於 ctx.events、計時器於 ctx.timers、音樂透過 ctx.audio
    enter(params, ctx){
      // 維護備註：
      // - 本模式不套用生存模式玩法，只借用全域 AudioManager 與既有 UI 元素（玩家頭像）。
      // - 玩家渲染採用 <img> 覆蓋於 canvas 上，以確保 player.gif 動畫正常顯示；請勿改動 SaveCode 系統。
      const canvas = ctx.dom.canvas;
      const ctx2d = canvas ? canvas.getContext('2d') : null;
      if (!canvas || !ctx2d) return;
      try { ctx2d.imageSmoothingEnabled = false; } catch(_){}
      // 進入挑戰模式前先清除全域 GifOverlay（生存/舞台/防禦）殘留，避免雙重玩家圖污染
      try { if (typeof window !== 'undefined' && window.GifOverlay && typeof window.GifOverlay.hideAll === 'function') window.GifOverlay.hideAll(); } catch(_){}
      try { if (typeof window.TDGifOverlay !== 'undefined' && typeof window.TDGifOverlay.clearAll === 'function') window.TDGifOverlay.clearAll(); } catch(_){}
      // 敵人彈幕上層畫布（分層）：確保敵彈在玩家圖層之上、擦邊特效之下
      let enemyBulletCanvas = null;
      let enemyBulletCtx = null;

      // 顯示遊戲畫面、隱藏選單（保持薄層，不動生存 HUD）
      ctx.dom.show('game-screen');
      ctx.dom.hide('difficulty-select-screen');
      ctx.dom.hide('desert-difficulty-select-screen');
      ctx.dom.hide('map-select-screen');
      ctx.dom.hide('character-select-screen');
      // 專屬防護：隱藏生存 HUD，避免干擾挑戰模式視覺
      try { const gameUI = document.getElementById('game-ui'); if (gameUI) gameUI.style.display = 'none'; } catch(_){}
      // 顯示挑戰 HUD
      try { const cHUD = document.getElementById('challenge-ui'); if (cHUD) cHUD.style.display = ''; } catch(_){}

      // 音樂：先確保停止其他 BGM，再安全播放挑戰 BGM（避免重疊與 AbortError）
      try { 
        if (typeof AudioManager !== 'undefined' && AudioManager.stopAllMusic) {
          AudioManager.stopAllMusic();
        } else if (ctx.audio && ctx.audio.stopAllMusic) {
          ctx.audio.stopAllMusic(); 
        }
      } catch(_){}
      
      // 延遲播放BGM，確保所有資源都載入完成
      setTimeout(() => {
        try {
          safePlayShura(ctx);
        } catch(_) {}
      }, 100);
      // 挑戰模式專用音效動態註冊：避免全域音效清單污染其他模式
      try {
        if (typeof AudioManager !== 'undefined' && AudioManager.sounds && !AudioManager.sounds['challenge_laser']) {
          const a = new Audio();
          a.src = 'assets/audio/challenge_laser.mp3';
          a.volume = (typeof AudioManager.soundVolume === 'number') ? AudioManager.soundVolume : 0.7;
          a.onerror = () => { console.warn('無法加載音效: challenge_laser'); };
          AudioManager.sounds['challenge_laser'] = a;
        }
      } catch(_){}
      // 進入模式時，重置挑戰專屬經驗系統，避免殘留
      try { if (window.ChallengeExperience) window.ChallengeExperience.reset(); } catch(_){}

      // 進入挑戰模式時：執行存檔結構升級（若需要），保持 SaveCode 向下相容
      try {
        if (typeof SaveService !== 'undefined' && typeof SaveService.upgradeSchemaIfNeeded === 'function') {
          SaveService.upgradeSchemaIfNeeded();
        }
      } catch(_){}

      // 畫布採固定基準解析度，交由主程式/UI 等比縮放
      const baseW = (typeof CONFIG !== 'undefined' && CONFIG.CANVAS_WIDTH) ? CONFIG.CANVAS_WIDTH : 1280;
      const baseH = (typeof CONFIG !== 'undefined' && CONFIG.CANVAS_HEIGHT) ? CONFIG.CANVAS_HEIGHT : 720;
      canvas.width = baseW;
      canvas.height = baseH;
      
      // 重要：立即驗證 Canvas 上下文是否有效，並強制觸發一次渲染
      // 這解決了在 GitHub Pages 等環境下，Canvas 上下文可能未就緒的問題
      try {
        // 驗證上下文
        if (!ctx2d) {
          console.warn('[ChallengeMode] Canvas 上下文無效，嘗試重新獲取');
          const newCtx2d = canvas.getContext('2d');
          if (newCtx2d) {
            ctx2d = newCtx2d;
            try { ctx2d.imageSmoothingEnabled = false; } catch(_){}
          } else {
            console.error('[ChallengeMode] 無法獲取 Canvas 上下文');
            return;
          }
        }
        // 立即清除畫布並繪製初始畫面（避免黑屏）
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        ctx2d.fillStyle = '#1a1a2e';
        ctx2d.fillRect(0, 0, canvas.width, canvas.height);
      } catch(e) {
        console.error('[ChallengeMode] Canvas 初始化錯誤:', e);
        return;
      }
      
      // 根據選擇的地圖決定使用哪個BOSS控制器（提前定義，供資源檢查使用）
      const selectedMapId = (params && params.selectedMap && params.selectedMap.id) ? params.selectedMap.id : 'challenge-1';
      let bgKey = 'challenge_bg4';
      if (selectedMapId === 'challenge-2') bgKey = 'challenge_bg5';
      else if (selectedMapId === 'challenge-3') bgKey = 'challenge_bg6';
      else if (selectedMapId === 'challenge-4') bgKey = 'challenge_bg7';
      
      // 資源載入狀態標記（用於避免在資源未載入時啟動遊戲循環）
      let resourcesReady = false;
      
      // 等待關鍵資源載入完成（避免在GitHub Pages等CDN環境下因資源未載入導致黑屏）
      // 使用立即執行的異步函數等待資源載入，不阻塞主流程
      (async () => {
        const maxWait = 3000; // 最多等待3秒，避免無限等待
        const startTime = Date.now();
        while (Date.now() - startTime < maxWait) {
          const bg = ctx.resources.getImage(bgKey);
          const playerImg = ctx.resources.getImage('challenge_player');
          // 檢查背景圖和玩家GIF是否已載入（complete屬性表示圖片已完全載入）
          if (bg && bg.complete && playerImg && playerImg.complete) {
            resourcesReady = true;
            break;
          }
          // 等待下一幀再檢查
          await new Promise(resolve => requestAnimationFrame(resolve));
        }
        // 即使超時也標記為就緒，避免永遠等待
        if (!resourcesReady) resourcesReady = true;
      })();

      // 建立上層彈幕 canvas 並插入 viewport（位置與主 canvas 對齊）
      try {
        const vp = document.getElementById('viewport');
        if (vp) {
          enemyBulletCanvas = document.createElement('canvas');
          enemyBulletCanvas.id = 'challenge-bullets-top';
          enemyBulletCanvas.width = baseW; enemyBulletCanvas.height = baseH;
          const st = enemyBulletCanvas.style;
          st.position = 'absolute'; st.top = '0'; st.left = '0';
          st.width = '100%'; st.height = '100%';
          st.zIndex = '4'; // 層級：BOSS圖(6) > 擦邊(5) > 敵彈(4) > 玩家圖(3) > 玩家彈幕(同層1)
          st.pointerEvents = 'none'; st.imageRendering = 'pixelated';
          vp.appendChild(enemyBulletCanvas);
          enemyBulletCtx = enemyBulletCanvas.getContext('2d');
          try { enemyBulletCtx.imageSmoothingEnabled = false; } catch(_){}
        }
      } catch(_){}

      // 基本玩家狀態（示範：點擊移動）；渲染改為 GIF 圖片覆蓋於 canvas
      const size = (typeof CONFIG !== 'undefined' && CONFIG.PLAYER && CONFIG.PLAYER.SIZE) ? CONFIG.PLAYER.SIZE : 48;
      const visualScale = (typeof CONFIG !== 'undefined' && CONFIG.PLAYER && typeof CONFIG.PLAYER.VISUAL_SCALE === 'number') ? CONFIG.PLAYER.VISUAL_SCALE : 1.0;
      const speedBase = (typeof CONFIG !== 'undefined' && CONFIG.PLAYER && CONFIG.PLAYER.SPEED) ? CONFIG.PLAYER.SPEED : 3;
      const EXTRA_SPEED_SCALE = 1.15; // 小幅提速：+15%
      const player = { x: canvas.width/2, y: canvas.height/2, width: size, height: size, speed: speedBase, facingRight: true }; // facingRight用於player2方向切換
      // 套用天賦的移速倍率（speed_boost），再乘上本模式的小幅提速
      try {
        if (typeof BuffSystem !== 'undefined' && BuffSystem.initPlayerBuffs && BuffSystem.applyBuffsFromTalents) {
          BuffSystem.initPlayerBuffs(player);
          BuffSystem.applyBuffsFromTalents(player); // 會將 player.speed 設為 CONFIG.PLAYER.SPEED * talentMultiplier
          player.speed = (player.speed || speedBase) * EXTRA_SPEED_SCALE;
        } else {
          // 若 BuffSystem 不可用，至少應用額外提速
          player.speed = speedBase * EXTRA_SPEED_SCALE;
        }
      } catch(_) {
        player.speed = speedBase * EXTRA_SPEED_SCALE;
      }
      const perk = window.ChallengeExtra.perk(); // 角色特長，見 docs/ai/CHALLENGE.md
      if (perk.speed) player.speed *= perk.speed;
      let clickTarget = null;
      let waiting = true; // 還在選難度，先不要動
      // 初始化時檢查頁面可見性：如果頁面可見，確保不會被錯誤暫停
      let paused = (document.hidden || document.visibilityState !== 'visible') ? true : false;
      const keys = { up:false, down:false, left:false, right:false, fire:false, dash:false, shift:false };
      let shootAcc = 0;
      const shootRateMs = 90;
      let sfxShootAcc = 0;
      const sfxShootRateMs = 180;

      // 玩家圖片覆蓋：依選角角色決定圖像（預設瑪格麗特為 player.gif，灰妲為 player2.png，森森鈴蘭為 player3.gif，洛可洛斯特為 player4.png）
      let actorSrc;
      try {
        const sc = (typeof Game !== 'undefined') ? Game.selectedCharacter : null;
        let key = 'player';
        if (sc && sc.spriteImageKey) {
          key = sc.spriteImageKey;
        } else if (sc && sc.id === 'dada') {
          key = 'player2';
        } else if (sc && sc.id === 'lilylinglan') {
          key = 'player3';
        } else if (sc && sc.id === 'rokurost') {
          key = 'player4';
        } else if (sc && sc.id === 'rabi') {
          key = 'player5';
        } else if (sc && sc.id === 'pineapple') {
          key = 'player6';
        } else if (sc && sc.id === 'elondier') {
          key = 'player7';
        } else if (sc && sc.id === 'baibaihong') {
          key = 'player8';
        } else if (sc && sc.id === 'cygnus') {
          key = 'player9';
        }
        const imgObj = (Game.images && Game.images[key]) ? Game.images[key] : null;
        if (imgObj && imgObj.src) {
          actorSrc = imgObj.src;
        } else {
          const actorImg = ctx.resources.getImage('challenge_player');
          actorSrc = actorImg ? actorImg.src : 'assets/images/player.gif';
        }
      } catch(_) {
        const actorImg = ctx.resources.getImage('challenge_player');
        actorSrc = actorImg ? actorImg.src : 'assets/images/player.gif';
      }
      // 與生存模式一致：以玩家基準尺寸乘以 VISUAL_SCALE 決定渲染尺寸（避免過大）
      const actorSizeDesired = Math.max(1, Math.floor(size * visualScale));
      const actorSize = (typeof window.CHALLENGE_PLAYER_VISUAL_SIZE_BASE === 'number' && window.CHALLENGE_PLAYER_VISUAL_SIZE_BASE > 0)
        ? Math.floor(window.CHALLENGE_PLAYER_VISUAL_SIZE_BASE)
        : actorSizeDesired;
      try { window.CHALLENGE_PLAYER_VISUAL_SIZE_BASE = actorSize; } catch(_){}
      // 供彈幕系統使用的玩家碰撞回退（圓形近似）：半徑略小於渲染尺寸
      // 玩家受擊判定：比玩家視覺圖小 30%（圓形近似）
      const playerCollisionRadius = Math.max(6, Math.floor(actorSize * 0.10));
      // 掛載全域回退（僅挑戰模式用；不污染其他模式）
      try { window.CHALLENGE_PLAYER = { x: player.x, y: player.y, collisionRadius: playerCollisionRadius }; } catch(_){}
      // 擴充 CHALLENGE_PLAYER 欄位：graze 緩衝與衝刺無敵標記（保持向下相容）
      try {
        const _gb = Math.max(6, Math.floor(actorSize * 0.28));
        window.CHALLENGE_PLAYER = Object.assign({}, window.CHALLENGE_PLAYER||{}, {
          invulnerabilitySource: null,
          grazeBuffer: _gb,
          pickupRangeMultiplier: (player.pickupRangeMultiplier || 1) * (perk.pickup || 1),
          isDashing: false
        });
      } catch(_){}

      // ALT+TAB / 可見性恢復：若因瀏覽器策略導致播放失敗，掛一次性互動恢復
      function ensureShuraPlaying(){
        try {
          // 僅在挑戰模式活動且未顯示結束畫面時恢復 BGM
          if (!shouldPlayChallengeBGM()) return;
          
          let musicKey = 'shura_music';
          if (_selectedMapId === 'challenge-2') musicKey = 'boss2_music';
          else if (_selectedMapId === 'challenge-3') musicKey = 'boss3_music';
          else if (_selectedMapId === 'challenge-4') musicKey = 'boss4_music';
          const track = (typeof AudioManager !== 'undefined' && AudioManager.music) ? AudioManager.music[musicKey] : null;
          
          // 如果音樂正在播放，不需要做任何事
          if (track && typeof track.paused === 'boolean' && !track.paused && track.currentTime > 0) {
            return;
          }
          
          // 否則嘗試播放音樂
          safePlayShura(ctx);
          
          // 若仍未播放，於下一次使用者互動恢復（使用 ctx.events 註冊，確保離開模式時自動清理）
          if (track && typeof track.paused === 'boolean' && track.paused) {
            const onceHandler = function onceHandler(){
              try {
                if (!shouldPlayChallengeBGM()) return;
                safePlayShura(ctx);
              } catch(_){}
            };
            if (ctx && ctx.events && typeof ctx.events.on === 'function') {
              ctx.events.on(document, 'click', onceHandler, { capture: true, once: true });
              ctx.events.on(document, 'touchstart', onceHandler, { capture: true, once: true });
            } else {
              document.addEventListener('click', onceHandler, { capture: true, once: true });
              document.addEventListener('touchstart', onceHandler, { capture: true, once: true });
            }
          }
        } catch(_){}
      }

      // 點擊設定移動目標（使用 ctx.events 以便退出時自動清理）
      ctx.events.on(canvas, 'click', (e) => {
        try {
          const rect = canvas.getBoundingClientRect();
          const rotatedPortrait = document.documentElement.classList.contains('mobile-rotation-active');
          let x, y;
          if (rotatedPortrait) {
            // 與 input.js 一致的直立旋轉映射：CW 90°
            const u = ((e.clientX != null ? e.clientX : e.pageX) - rect.left) / rect.width;  // [0,1]
            const v = ((e.clientY != null ? e.clientY : e.pageY) - rect.top) / rect.height; // [0,1]
            x = v * canvas.width;
            y = (1 - u) * canvas.height;
          } else {
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            x = (((e.clientX != null ? e.clientX : e.pageX) - rect.left) * scaleX);
            y = (((e.clientY != null ? e.clientY : e.pageY) - rect.top) * scaleY);
          }
          clickTarget = { x, y };
          // 若被瀏覽器阻擋，第一次互動補播或已被自動靜音，嘗試恢復
          if (_needResumeShura) { safePlayShura(ctx); } else { ensureShuraPlaying(); }
        } catch(_){}
      }, { capture: true });

      if (window.bindPhoneCanvasTouch) {
        window.bindPhoneCanvasTouch(ctx.events, canvas, (x, y) => {
          const menu = document.getElementById('challenge-menu');
          if (menu && !menu.classList.contains('hidden')) return;
          clickTarget = { x, y };
          const dx = x - player.x;
          const dy = y - player.y;
          const len = Math.hypot(dx, dy) || 1;
          if (len > 8) {
            player.lastMoveX = dx / len;
            player.lastMoveY = dy / len;
          }
        });
        window.phoneModeHooks = {
          mode: 'challenge',
          menu: function () {
            if (!window.ChallengeUI) return;
            const m = document.getElementById('challenge-menu');
            const open = m && !m.classList.contains('hidden');
            if (open) window.ChallengeUI.closeMenu();
            else window.ChallengeUI.openMenu();
          },
          menuOpen: function () {
            const m = document.getElementById('challenge-menu');
            return !!(m && !m.classList.contains('hidden'));
          },
          toggleAuto: function () { keys.fire = !keys.fire; return keys.fire; },
          autoOn: function () { return !!keys.fire; },
          toggleFocus: function () { keys.shift = !keys.shift; return keys.shift; },
          focusOn: function () { return !!keys.shift; },
          dashDown: function () { keys.dash = true; applyDashIfTriggered(); },
          dashUp: function () { keys.dash = false; applyDashIfTriggered(); }
        };
      }

      // 鍵盤移動（WASD / ↑↓←→）
      const setKey = (codeOrKey, val) => {
        const k = String(codeOrKey || '').toLowerCase();
        switch(k){
          case 'keyw': case 'arrowup': case 'w': keys.up = val; break;
          case 'keys': case 'arrowdown': case 's': keys.down = val; break;
          case 'keya': case 'arrowleft': case 'a': keys.left = val; break;
          case 'keyd': case 'arrowright': case 'd': keys.right = val; break;
          case 'keyz': case 'z': keys.fire = val; break;
          case 'keyx': case 'x': keys.dash = val; break;
          case 'shiftleft': case 'shiftright': case 'shift': keys.shift = val; break;
        }
      };
      ctx.events.on(document, 'keydown', (e) => {
        try {
          setKey(e.code || e.key, true);
          // 有鍵盤輸入即取消點擊目標，改為即時位移
          clickTarget = null;
          // 防止方向鍵捲動頁面
          const kk = String(e.key || e.code).toLowerCase();
          if ([ 'arrowup','arrowdown','arrowleft','arrowright','keyz','keyx','z','x','shiftleft','shiftright','shift' ].includes(kk)) e.preventDefault();
        } catch(_){}
      }, { capture: true });
      ctx.events.on(document, 'keyup', (e) => { try { setKey(e.code || e.key, false); } catch(_){} }, { capture: true });

      // 追加一次性衝刺觸發：在原 keydown 之外，專門針對 X 鍵做單次觸發
      ctx.events.on(document, 'keydown', (e) => {
        try {
          const kk = String(e.key || e.code).toLowerCase();
          if ((kk === 'x' || kk === 'keyx') && !e.repeat) {
            applyDashIfTriggered();
          }
        } catch(_){}
      }, { capture: true });

      // 測試功能：CTRL+M 直接獲勝
      ctx.events.on(document, 'keydown', (e) => {
        try {
          if (window.ADMIN_LOCAL === true && (e.ctrlKey || e.metaKey) && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')) {
            if (boss && boss.alive) {
              // 設置 BOSS 為死亡狀態，觸發勝利邏輯
              boss.alive = false;
              e.preventDefault();
              console.log('[測試] CTRL+M 觸發直接獲勝');
            }
          }
        } catch(_){}
      }, { capture: true });

      // 分頁可見性/焦點：隱藏或失焦時暫停主迴圈；回焦/可見時在無菜單與無覆蓋層下恢復
      ctx.events.on(document, 'visibilitychange', () => {
        try {
          if (document.hidden) {
            // 分頁隱藏：暫停主迴圈和音樂
            paused = true;
            // 停止音樂以避免瀏覽器自動暫停造成的問題
            try {
              if (typeof AudioManager !== 'undefined' && AudioManager.stopAllMusic) {
                AudioManager.stopAllMusic();
              } else if (ctx.audio && ctx.audio.stopAllMusic) {
                ctx.audio.stopAllMusic();
              }
            } catch(_){}
          } else {
            // 分頁回可見：僅在未開啟挑戰菜單、未處於勝利/失敗覆蓋層時恢復主迴圈
            const m = document.getElementById('challenge-menu');
            const isOpen = m && !m.classList.contains('hidden');
            if (!isOpen) {
              try {
                if (typeof UI !== 'undefined' && UI.isScreenVisible) {
                  if (!UI.isScreenVisible('victory-screen') && !UI.isScreenVisible('game-over-screen')) {
                    paused = false;
                  }
                } else {
                  paused = false;
                }
              } catch(_) { paused = false; }
              // 重要：分頁重新可見時，**不能**自動播放音樂（瀏覽器限制）
              // 設置標記，等待下一次用戶互動時再播放
              _needResumeShura = true;
              // 立即嘗試恢復音樂（與第一張地圖行為一致）
              ensureShuraPlaying();
            }
          }
        } catch(_){}
      }, { capture: true });
      ctx.events.on(window, 'blur', () => {
        try { 
          paused = true;
          // 視窗失焦時也停止音樂
          try {
            if (typeof AudioManager !== 'undefined' && AudioManager.stopAllMusic) {
              AudioManager.stopAllMusic();
            } else if (ctx.audio && ctx.audio.stopAllMusic) {
              ctx.audio.stopAllMusic();
            }
          } catch(_){}
        } catch(_){}
      }, { capture: true });
      ctx.events.on(window, 'focus', () => {
        try {
          const m = document.getElementById('challenge-menu');
          const isOpen = m && !m.classList.contains('hidden');
          if (!isOpen) {
            try {
              if (typeof UI !== 'undefined' && UI.isScreenVisible) {
                if (!UI.isScreenVisible('victory-screen') && !UI.isScreenVisible('game-over-screen')) {
                  paused = false;
                }
              } else {
                paused = false;
              }
            } catch(_) { paused = false; }
            // 重要：視窗重新獲得焦點時，**不能**自動播放音樂（瀏覽器限制）
            // 設置標記，等待下一次用戶互動時再播放
            _needResumeShura = true;
            // 立即嘗試恢復音樂（與第一張地圖行為一致）
            ensureShuraPlaying(ctx);
          }
        } catch(_){}
      }, { capture: true });

      // 注意：Bars 的暫停交由 ChallengeUI 內管理；此處只控制主迴圈暫停/恢復，避免污染其他模式。

      // BOSS 物件暫存於作用域
      let boss = null;
      // 玩家置頂保持時間戳：玩家與 BOSS 互動時短暫置頂以避免閃爍（僅挑戰模式）
      let _playerTopHoldUntil = 0;
      // 勝利狀態旗標：避免重複觸發勝利流程（僅挑戰模式）
      let _victoryHandled = false;
      // 記錄選擇的地圖ID供BGM選擇使用（已在上面定義）
      _selectedMapId = selectedMapId;

      // 簡易渲染：鋪背景並同步玩家 GIF 位置（不在 canvas 內重畫白方塊）
      function render(){
        ctx2d.clearRect(0,0,canvas.width,canvas.height);
        if (enemyBulletCtx) enemyBulletCtx.clearRect(0,0,baseW,baseH);
        // 根據選擇的地圖使用不同的背景圖片
        const bg = ctx.resources.getImage(bgKey);
        if (bg && bg.complete) {
          // 資源已載入，正常渲染
          ctx2d.drawImage(bg, 0, 0, canvas.width, canvas.height);
        } else {
          // 資源未載入：顯示載入提示而非純黑屏
          ctx2d.fillStyle = '#1a1a2e';
          ctx2d.fillRect(0,0,canvas.width,canvas.height);
          ctx2d.fillStyle = '#ffffff';
          ctx2d.font = '24px Arial';
          ctx2d.textAlign = 'center';
          ctx2d.fillText('載入中...', canvas.width / 2, canvas.height / 2);
        }
        // 分層：先畫玩家彈幕（同層 base canvas，位於玩家圖層下方）
        try { if (window.ChallengeBulletSystem) window.ChallengeBulletSystem.drawFriendly(ctx2d); } catch(_){}
        // 畫經驗球（挑戰模式專屬，不使用 Game.experienceOrbs）
        try {
          if (window.ChallengeExperience) {
            window.ChallengeExperience.draw(ctx2d);
          }
        } catch(_){}
        // 繪製 dash 殘影（同層 base canvas，在玩家彈幕之上）
        try {
          if (player.dash && player.dash.trail && player.dash.trail.length) {
            const r = Math.max(6, Math.floor(actorSize * 0.28));
            for (const t of player.dash.trail) {
              const a = Math.max(0, Math.min(1, t.alpha || 0.5));
              const grd = ctx2d.createRadialGradient(t.x, t.y, r*0.1, t.x, t.y, r);
              grd.addColorStop(0, `rgba(255,255,255,${0.35*a})`);
              grd.addColorStop(1, 'rgba(255,255,255,0)');
              ctx2d.fillStyle = grd;
              ctx2d.beginPath();
              ctx2d.arc(t.x, t.y, r, 0, Math.PI*2);
              ctx2d.fill();
            }
          }
        } catch(_){ }
        // BOSS 血條等（同層 base canvas）；真正的 BOSS 圖用 GifOverlay 疊在最上層
        try { if (boss) boss.draw(ctx2d); } catch(_){}
        // 重疊檢測：玩家與 BOSS 互動時讓玩家圖層暫時置於 BOSS 之上（避免穿插視覺不自然）
        try {
          const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
          let onTop = false;
          if (boss && boss.alive) {
            const prBase = Math.max(6, playerCollisionRadius);
            const gb = (window.CHALLENGE_PLAYER && typeof window.CHALLENGE_PLAYER.grazeBuffer === 'number') ? window.CHALLENGE_PLAYER.grazeBuffer : Math.max(6, Math.floor(actorSize * 0.28));
            const pr = prBase + Math.floor(gb * 0.25); // 擦彈緩衝的 25% 作為互動近似範圍
            const br = Math.max(28, Math.floor((boss.size || 120) * 0.6)); // 以 BOSS 尺寸的 60% 近似半徑
            const dx = player.x - boss.x, dy = player.y - boss.y;
            const d = Math.hypot(dx, dy) || 9999;
            if (d <= (pr + br)) {
              onTop = true;
              _playerTopHoldUntil = now + 140; // 保持 ~140ms，避免邊緣抖動
            }
          }
          if (!onTop && now <= _playerTopHoldUntil) onTop = true;
          try { window.CHALLENGE_PLAYER_ON_TOP = onTop; } catch(_){}
        } catch(_){}
        // 使用 GifOverlay 將玩家 GIF 疊於畫面（依 --ui-scale 自動縮放對位）
        // 特殊處理：player4.png 需要保持 500:627 的寬高比
        // 特殊處理：player5.png 需要保持 500:467 的寬高比
        // 特殊處理：player3.gif 需要保持原比例（與冒險模式一致）
        try {
          if (typeof window.ChallengeGifOverlay !== 'undefined') {
            const sc = (typeof Game !== 'undefined') ? Game.selectedCharacter : null;
            if (sc && (sc.id === 'rokurost' || sc.spriteImageKey === 'player4')) {
              // player4.png 保持寬高比
              const imgObj = (Game.images && Game.images['player4']) ? Game.images['player4'] : null;
              if (imgObj && imgObj.complete) {
                const imgWidth = imgObj.naturalWidth || imgObj.width || 500;
                const imgHeight = imgObj.naturalHeight || imgObj.height || 627;
                const aspectRatio = imgWidth / imgHeight; // 500/627 ≈ 0.798
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'rabi' || sc.spriteImageKey === 'player5')) {
              // player5.png 保持寬高比 (500:467)
              const imgObj = (Game.images && Game.images['player5']) ? Game.images['player5'] : null;
              if (imgObj && imgObj.complete) {
                const imgWidth = imgObj.naturalWidth || imgObj.width || 500;
                const imgHeight = imgObj.naturalHeight || imgObj.height || 467;
                const aspectRatio = imgWidth / imgHeight; // 500/467 ≈ 1.071
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'pineapple' || sc.spriteImageKey === 'player6')) {
              // player6.gif 保持寬高比 (242:320)
              const imgObj = (Game.images && Game.images['player6']) ? Game.images['player6'] : null;
              if (imgObj && imgObj.complete) {
                const imgWidth = imgObj.naturalWidth || imgObj.width || 242;
                const imgHeight = imgObj.naturalHeight || imgObj.height || 320;
                const aspectRatio = imgWidth / imgHeight; // 242/320 ≈ 0.756
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'lilylinglan' || sc.spriteImageKey === 'player3')) {
              // player3.gif 保持原比例（1:1），使用模式原有的尺寸計算
              const imgObj = (Game.images && Game.images['player3']) ? Game.images['player3'] : null;
              if (imgObj && imgObj.complete) {
                const imgWidth = imgObj.naturalWidth || imgObj.width || 320;
                const imgHeight = imgObj.naturalHeight || imgObj.height || 320;
                const aspectRatio = imgWidth / imgHeight; // 320/320 = 1.0
                // 使用模式原有的尺寸計算方式，保持原比例
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'dada' || sc.spriteImageKey === 'player2')) {
              // player2.png / player2-1.png 保持原比例（290x242），使用模式原有的尺寸計算
              // 根據方向切換圖片（參考生存模式）
              const player2Key = player.facingRight ? 'player2-1' : 'player2';
              const imgObj = (Game.images && Game.images[player2Key]) ? Game.images[player2Key] : null;
              let player2Src = actorSrc;
              if (imgObj && imgObj.src) {
                player2Src = imgObj.src;
              } else {
                player2Src = player.facingRight ? 'assets/images/player2-1.png' : 'assets/images/player2.png';
              }
              const baseImgObj = (Game.images && Game.images['player2']) ? Game.images['player2'] : null;
              if (baseImgObj && baseImgObj.complete) {
                const imgWidth = baseImgObj.naturalWidth || baseImgObj.width || 290;
                const imgHeight = baseImgObj.naturalHeight || baseImgObj.height || 242;
                const aspectRatio = imgWidth / imgHeight; // 290/242 ≈ 1.198
                // 使用模式原有的尺寸計算方式，保持原比例
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player2Src, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player2Src, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'elondier' || sc.spriteImageKey === 'player7')) {
              const player7Key = player.facingRight ? 'player7-1' : 'player7';
              const imgObj = (Game.images && Game.images[player7Key]) ? Game.images[player7Key] : null;
              let player7Src = actorSrc;
              if (imgObj && imgObj.src) {
                player7Src = imgObj.src;
              } else {
                player7Src = player.facingRight ? 'assets/images/player7-1.png' : 'assets/images/player7.png';
              }
              const baseImgObj = (Game.images && Game.images['player7']) ? Game.images['player7'] : null;
              if (baseImgObj && baseImgObj.complete) {
                const imgWidth = baseImgObj.naturalWidth || baseImgObj.width || 290;
                const imgHeight = baseImgObj.naturalHeight || baseImgObj.height || 242;
                const aspectRatio = imgWidth / imgHeight;
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player7Src, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player7Src, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'baibaihong' || sc.spriteImageKey === 'player8')) {
              const player8Key = player.facingRight ? 'player8-1' : 'player8';
              const imgObj = (Game.images && Game.images[player8Key]) ? Game.images[player8Key] : null;
              let player8Src = actorSrc;
              if (imgObj && imgObj.src) {
                player8Src = imgObj.src;
              } else {
                player8Src = player.facingRight ? 'assets/images/player8-1.png' : 'assets/images/player8.png';
              }
              const baseImgObj = (Game.images && Game.images['player8']) ? Game.images['player8'] : null;
              if (baseImgObj && baseImgObj.complete) {
                const imgWidth = baseImgObj.naturalWidth || baseImgObj.width || 300;
                const imgHeight = baseImgObj.naturalHeight || baseImgObj.height || 238;
                const aspectRatio = imgWidth / imgHeight;
                const refHeight = 265;
                const renderHeight = Math.max(1, Math.floor(actorSize * (imgHeight / refHeight)));
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player8Src, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player8Src, player.x, player.y, actorSize);
              }
            } else if (sc && (sc.id === 'cygnus' || sc.spriteImageKey === 'player9')) {
              const imgObj = (Game.images && Game.images['player9']) ? Game.images['player9'] : null;
              const player9Src = (imgObj && imgObj.src) ? imgObj.src : actorSrc;
              if (imgObj && imgObj.complete) {
                const imgWidth = imgObj.naturalWidth || imgObj.width || 290;
                const imgHeight = imgObj.naturalHeight || imgObj.height || 242;
                const aspectRatio = imgWidth / imgHeight;
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player9Src, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', player9Src, player.x, player.y, actorSize);
              }
            } else if ((!sc || sc.id === 'margaret' || sc.spriteImageKey === 'player') || /player\.gif$/i.test(actorSrc)) {
              // player.gif 保持原比例（1:1），使用模式原有的尺寸計算
              const imgObj = (Game.images && Game.images['player']) ? Game.images['player'] : null;
              if (imgObj && imgObj.complete) {
                const imgWidth = imgObj.naturalWidth || imgObj.width || 320;
                const imgHeight = imgObj.naturalHeight || imgObj.height || 320;
                const aspectRatio = imgWidth / imgHeight; // 320/320 = 1.0
                // 使用模式原有的尺寸計算方式，保持原比例
                const renderHeight = actorSize;
                const renderWidth = Math.max(1, Math.floor(renderHeight * aspectRatio));
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, { width: renderWidth, height: renderHeight });
              } else {
                window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, actorSize);
              }
            } else {
              window.ChallengeGifOverlay.showOrUpdate('challenge-player', actorSrc, player.x, player.y, actorSize);
            }
          }
        } catch(_){}
        // 上層：敵人彈幕（完全不透明，中心白＋漸層＋深色外框）
        try { if (window.ChallengeBulletSystem && enemyBulletCtx) window.ChallengeBulletSystem.drawEnemy(enemyBulletCtx); } catch(_){}
      }

      // 簡易主迴圈：只跑本模式的 raf，離開時由 ctx.timers 清掉
      // 單次觸發的衝刺（X）：消耗 20 能量，依當前方向短距位移
      function applyDashIfTriggered(){
        try {
          if (!keys || player.dead) return;
          if (keys.dash && !player._dashLatch) {
            player._dashLatch = true;
            const ok = (typeof window.ChallengeUI !== 'undefined' && typeof window.ChallengeUI.trySpendEnergy === 'function')
              ? window.ChallengeUI.trySpendEnergy(perk.dash || 20) : false;
            if (ok) {
              // 方向：有方向鍵用方向鍵，否則用最近移動方向，預設向上
              let dx = 0, dy = -1;
              if (keys.left || keys.right || keys.up || keys.down) {
                dx = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
                dy = (keys.up ? -1 : 0) + (keys.down ? 1 : 0);
                const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
              } else if (typeof player.lastMoveX === 'number' || typeof player.lastMoveY === 'number') {
                const l = Math.hypot(player.lastMoveX || 0, player.lastMoveY || 0) || 1;
                dx = (player.lastMoveX || 0) / l;
                dy = (player.lastMoveY || -1) / l;
              }
              // 改為逐幀衝刺動畫：在固定時間內以速度推進，並產生殘影
              const duration = 180; // 毫秒
              const distance = Math.max(36, Math.floor(actorSize * 0.5));
              const speed = distance / duration; // 每毫秒位移量
              player.dash = {
                active: true,
                time: 0,
                duration,
                vx: dx * speed,
                vy: dy * speed,
                trail: []
              };
              // 衝刺期間給予短暫無敵，僅挑戰模式使用
              try { window.CHALLENGE_PLAYER.invulnerabilitySource = 'dash'; window.CHALLENGE_PLAYER.isDashing = true; } catch(_){}
              // 輕微白閃以提示衝刺開始
              try { if (typeof window.ChallengeGifOverlay !== 'undefined' && typeof window.ChallengeGifOverlay.flash === 'function') { window.ChallengeGifOverlay.flash('challenge-player', { color: '#ffffff', durationMs: 80, opacity: 0.5 }); } } catch(_){}
              // 播音效（若音效系統存在）
              try { if (typeof AudioManager !== 'undefined' && AudioManager.playSound) AudioManager.playSound('button_click2'); } catch(_){ }
            }
          } else if (!keys.dash && player._dashLatch) {
            player._dashLatch = false;
          }
        } catch(_){ }
      }

      let _prevTs = performance.now();
      let _failHandled = false;
      function loop(ts){
        const dt = Math.max(0, (typeof ts === 'number' ? ts : performance.now()) - _prevTs);
        _prevTs = (typeof ts === 'number' ? ts : performance.now());
        // 失敗時：立即停止更新並清理彈幕/發射器（僅執行一次）
        try {
          if (window.ChallengeUI && typeof window.ChallengeUI.isFailed === 'function' && window.ChallengeUI.isFailed()) {
            if (!_failHandled) {
              paused = true;
              try { if (window.ChallengeBulletSystem) window.ChallengeBulletSystem.reset(); } catch(_){}
              try { if (boss && typeof boss.stopAllEmitters === 'function') boss.stopAllEmitters(); } catch(_){}
              try { 
                if (typeof AudioManager !== 'undefined' && AudioManager.stopAllMusic) {
                  AudioManager.stopAllMusic();
                } else {
                  ctx.audio.stopAllMusic();
                }
              } catch(_){}
              try {
                if (typeof window !== 'undefined' && window.ChallengeUI && typeof window.ChallengeUI.showSurvivalSettlement === 'function') {
                  window.ChallengeExtra.finish('failure', boss);
                  window.ChallengeUI.showSurvivalSettlement('failure');
                }
              } catch(_){}
              // 立即停止挑戰模式，清除事件以避免返回選單時誤播 BGM
              // 不在此處停止挑戰模式；讓結算覆蓋層的返回按鈕或影片結束時執行停止與返回主選單，避免覆蓋層被清理
              _failHandled = true;
            }
            // 失敗後停止主迴圈排程；由本地覆蓋層影片或按鈕返回主選單
            return;
          }
        } catch(_){}
        
        // 重要：即使 paused，也要至少渲染一次，避免黑屏
        // 檢查頁面可見性：如果頁面可見但 paused 為 true，可能是初始化時的問題，強制恢復
        try {
          if (paused && !document.hidden && document.visibilityState === 'visible') {
            // 頁面可見但被暫停：檢查是否應該恢復
            const m = document.getElementById('challenge-menu');
            const isOpen = m && !m.classList.contains('hidden');
            if (!isOpen) {
              try {
                if (typeof UI !== 'undefined' && UI.isScreenVisible) {
                  if (!UI.isScreenVisible('victory-screen') && !UI.isScreenVisible('game-over-screen')) {
                    paused = false;
                  }
                } else {
                  paused = false;
                }
              } catch(_) { paused = false; }
            }
          }
        } catch(_) {}
        if (waiting) paused = true;
        
        // 畫面在這一格的最後畫（暫停也會畫）。以前前後各畫一次，白花一倍力氣
        if (!paused) {
          // 電腦或手機跑不到 60 格時補足距離，不然子彈照跑、人卻變慢。60 格以上維持原本手感
          const slow = Math.min(3, Math.max(1, dt / 16.7));
          // 點擊移動（時間校正可依需要加入）
          if (clickTarget) {
            const dx = clickTarget.x - player.x, dy = clickTarget.y - player.y;
            const len = Math.hypot(dx, dy) || 1;
            const s = Math.min(len, player.speed * 0.8 * slow);
            player.x += (dx / len) * s;
            player.y += (dy / len) * s;
            // 根據點擊移動方向更新面向（參考生存模式）
            if (Math.abs(dx) > 0.1) {
              player.facingRight = dx > 0;
            }
            if (Math.hypot(dx, dy) < Math.max(8, size/3)) clickTarget = null;
          }
          // 鍵盤移動（WASD / ↑↓←→）
          {
            let mx = 0, my = 0;
            if (keys.left) mx -= 1; if (keys.right) mx += 1;
            if (keys.up) my -= 1; if (keys.down) my += 1;
            if (mx !== 0 || my !== 0) {
              const len = Math.hypot(mx, my) || 1;
              // Shift 集中模式：降速移動（約 45% 速度）
              const s = keys.shift ? (player.speed * 0.45 * slow) : player.speed * slow;
              player.x += (mx / len) * s;
              player.y += (my / len) * s;
              // 記錄最近移動方向供衝刺使用
              player.lastMoveX = mx / len;
              player.lastMoveY = my / len;
              // 根據水平移動方向更新面向（參考生存模式：優先水平方向）
              if (Math.abs(mx) > 0.1) {
                player.facingRight = mx > 0;
              }
            }
          }
          // 在主迴圈中處理衝刺，確保即時性
          applyDashIfTriggered();
          // 逐幀衝刺位移 + 殘影與淡出
          if (player.dash && player.dash.active) {
            const dtMs = dt;
            player.dash.time += dtMs;
            player.x += (player.dash.vx || 0) * dtMs;
            player.y += (player.dash.vy || 0) * dtMs;
            // trail push（限制段數，alpha 線性淡出）
            const alphaStart = 0.6;
            player.dash.trail = player.dash.trail || [];
            player.dash.trail.push({ x: player.x, y: player.y, alpha: alphaStart });
            if (player.dash.trail.length > 16) player.dash.trail.shift();
            for (const t of player.dash.trail) { t.alpha = Math.max(0, t.alpha - dtMs / 240); }
            if (player.dash.time >= (player.dash.duration || 180)) {
              player.dash.active = false;
              try { window.CHALLENGE_PLAYER.invulnerabilitySource = null; window.CHALLENGE_PLAYER.isDashing = false; } catch(_){}
            }
          } else if (player.dash && player.dash.trail && player.dash.trail.length) {
            // 非衝刺期間逐步清理殘影
            for (const t of player.dash.trail) { t.alpha = Math.max(0, t.alpha - dt / 240); }
            while (player.dash.trail.length && player.dash.trail[0].alpha <= 0.02) player.dash.trail.shift();
          }
          // 邊界限制（避免超出畫布）：以基準解析度為準，配合 GifOverlay 縮放
          const half = actorSize / 2; // 與生存模式一致：以渲染尺寸的一半限制邊界
          player.x = Math.max(half, Math.min(baseW - half, player.x));
          player.y = Math.max(half, Math.min(baseH - half, player.y));
          // 更新全域玩家回退座標與判定半徑、擦彈寬容（供彈幕瞄準與碰撞）
          try {
            window.CHALLENGE_PLAYER.x = player.x;
            window.CHALLENGE_PLAYER.y = player.y;
            window.CHALLENGE_PLAYER.collisionRadius = playerCollisionRadius;
            window.CHALLENGE_PLAYER.grazeBuffer = Math.max(6, Math.floor(actorSize * 0.28));
          } catch(_){}
          // 玩家射擊（Z 持續射擊）：一般雙發；按住 Shift 切換為集中單發（速度略快，顏色不同）
          try {
            if (keys.fire && window.ChallengeBulletSystem) {
              shootAcc += dt;
              while (shootAcc >= shootRateMs) {
                shootAcc -= shootRateMs;
                const BS = window.ChallengeBulletSystem;
                const life = 1600;
                const dmg = BS._defaultDamage * (perk.dmg || 1) * (keys.shift ? (perk.focus || 1) : 1);
                if (keys.shift) {
                  const speedFocus = 12.6;
                  const sizeFocus = 7;
                  const colorFocus = '#66ccff';
                  BS.addFriendlyBullet(player.x, player.y - (actorSize/2), 0, -speedFocus, life, sizeFocus, colorFocus, dmg);
                } else {
                  const speed = 10.8;
                  const sizeFriendly = 7;
                  const colorFriendly = '#99ff99';
                  const offset = Math.max(6, Math.floor(actorSize * 0.14));
                  // 基本兩發（直線）
                  BS.addFriendlyBullet(player.x - offset, player.y - (actorSize/2), 0, -speed, life, sizeFriendly, colorFriendly, dmg);
                  BS.addFriendlyBullet(player.x + offset, player.y - (actorSize/2), 0, -speed, life, sizeFriendly, colorFriendly, dmg);
                  // 依等級擴散：LV2~LV5 每級左右各加一條斜線（最大 4 級擴散）
                  try {
                    const lv = (window.ChallengeUI && typeof window.ChallengeUI.getLevel === 'function') ? window.ChallengeUI.getLevel() : 1;
                    const extraPairs = Math.min(Math.max(0, (lv - 1)), 4);
                    for (let i = 1; i <= extraPairs; i++) {
                      const deg = 10 + (i-1) * 6; // 10°,16°,22°,28°
                      const rad = deg * Math.PI / 180;
                      const vx = Math.sin(rad) * speed;
                      const vy = -Math.cos(rad) * speed;
                      BS.addFriendlyBullet(player.x - offset*1.05, player.y - (actorSize/2), -vx, vy, life, sizeFriendly, colorFriendly, dmg);
                      BS.addFriendlyBullet(player.x + offset*1.05, player.y - (actorSize/2), vx, vy, life, sizeFriendly, colorFriendly, dmg);
                    }
                    // LV4+：中心補兩顆輕度追蹤彈（往 BOSS 漸轉追蹤）
                    if (lv >= 4) {
                      const speedH = 9.8;
                      const sizeH = 6;
                      const colorH = '#aaffdd';
                      const b1 = BS.addFriendlyBullet(player.x, player.y - (actorSize/2), 0, -speedH, life, sizeH, colorH, dmg);
                      const b2 = BS.addFriendlyBullet(player.x, player.y - (actorSize/2), 0, -speedH, life, sizeH, colorH, dmg);
                      if (b1) b1.homing = true;
                      if (b2) b2.homing = true;
                    }
                  } catch(_){ }
                }
              }
              sfxShootAcc += dt;
              if (sfxShootAcc >= sfxShootRateMs) {
                sfxShootAcc -= sfxShootRateMs;
                try {
                  if (typeof AudioManager !== 'undefined' && AudioManager.playSound && !AudioManager.isMuted) {
                    AudioManager.playSound('dagger_shoot');
                  }
                } catch(_){}
              }
            } else {
              shootAcc = 0;
              sfxShootAcc = 0;
            }
          } catch(_){ }
          // BOSS 與彈幕更新
          try { if (boss && boss.alive) boss.update(dt); } catch(_){}
          // 勝利判定：BOSS 死亡時播放勝利影片並顯示結算畫面（邏輯同失敗）
          try {
            if (boss && !boss.alive) {
              if (!_victoryHandled) {
                paused = true;
                try { if (window.ChallengeBulletSystem) window.ChallengeBulletSystem.reset(); } catch(_){}
                try { if (boss && typeof boss.stopAllEmitters === 'function') boss.stopAllEmitters(); } catch(_){}
                try { 
                  if (typeof AudioManager !== 'undefined' && AudioManager.stopAllMusic) {
                    AudioManager.stopAllMusic();
                  } else {
                    ctx.audio.stopAllMusic();
                  }
                } catch(_){}
                _victoryHandled = true;
                window.ChallengeExtra.finish('victory', boss); // 要在給成就之前，才知道是不是第一次過關
                // 檢查是否為銀河系關卡（challenge-1），如果是則解鎖成就
                try {
                  if (window.ChallengeExtra.practice()) { /* 練習不給成就 */ }
                  else if (typeof Achievements !== 'undefined' && typeof Achievements.unlockChallengeClears === 'function') {
                    Achievements.unlockChallengeClears(_selectedMapId);
                  } else if (typeof Achievements !== 'undefined' && Achievements.unlock) {
                    if (_selectedMapId === 'challenge-1') Achievements.unlock('CHALLENGE_GALAXY_CLEAR');
                    if (_selectedMapId === 'challenge-2') Achievements.unlock('CHALLENGE_NEBULA_CLEAR');
                  }
                } catch(_){}
                // 使用挑戰模式的結算覆蓋層，避免與生存模式互相污染
                try {
                  if (typeof window !== 'undefined' && window.ChallengeUI && typeof window.ChallengeUI.showSurvivalSettlement === 'function') {
                    window.ChallengeUI.showSurvivalSettlement('victory');
                  }
                } catch(_){}
                // 立即停止挑戰模式，清除事件以避免返回選單時誤播 BGM
              // 不在此處停止挑戰模式；讓結算覆蓋層掌控返回
              }
              // 停止主迴圈排程；讓 UI 管理返回首頁
              return;
            }
          } catch(_){}
          try { if (window.ChallengeBulletSystem) window.ChallengeBulletSystem.update(dt); } catch(_){}
          // 更新與清理經驗球（挑戰模式專屬）
          try {
            if (window.ChallengeExperience) {
              window.ChallengeExperience.update(dt);
            }
          } catch(_){}
        }
        // 重要：無論是否暫停，都要渲染（避免黑屏）
        // 這確保即使 paused = true，畫面也會顯示，不會永久黑屏
        render();
        // 記錄最後一次渲染時間，供備用渲染檢查使用
        try { window._lastChallengeRender = performance.now(); } catch(_) {}
        // 以 RAF 推進挑戰 HUD 的能量/回血邏輯（與生存模式一致以 dt 計算）
        try {
          if (typeof window.ChallengeUI !== 'undefined' && typeof window.ChallengeUI.advanceBars === 'function') {
            window.ChallengeUI.advanceBars(dt, paused);
          }
        } catch(_) {}
        ctx.timers.requestAnimationFrame(loop);
      }
      
      // 重要：在啟動遊戲循環前，先強制渲染一次，確保畫面顯示
      // 這解決了在 GitHub Pages 等環境下，如果頁面初始不可見導致 RAF 不執行的問題
      // 因為 render 函數在 loop 函數之前定義，所以可以直接調用
      try {
        render();
      } catch(e) {
        console.warn('[ChallengeMode] 初始渲染失敗，將在循環中重試:', e);
      }
      
      // 啟動遊戲循環
      // 如果頁面初始不可見，RAF 可能不會立即執行，但一旦頁面變為可見就會自動恢復
      ctx.timers.requestAnimationFrame(loop);
      
      // 額外保障：使用 setInterval 定期檢查並強制渲染，確保即使 RAF 被暫停也能看到畫面
      // 這解決了"預先切換畫面可以避免黑屏"的問題（因為切換畫面會觸發 visibilitychange，恢復 RAF）
      let renderFallbackInterval = null;
      const startRenderFallback = () => {
        if (renderFallbackInterval) return; // 已啟動
        renderFallbackInterval = setInterval(() => {
          try {
            // 只在頁面可見時強制渲染（避免浪費資源）
            if (!document.hidden && document.visibilityState === 'visible') {
              // 檢查循環是否真的在運行（通過檢查最近一次渲染時間）
              // 如果超過 200ms 沒有渲染，強制渲染一次
              const now = performance.now();
              if (!window._lastChallengeRender || (now - window._lastChallengeRender) > 200) {
                render();
                window._lastChallengeRender = now;
              }
            }
          } catch(_) {}
        }, 100); // 每 100ms 檢查一次
      };
      startRenderFallback();
      
      // 在模式退出時清理備用渲染計時器
      const originalExit = ctx.dispose;
      if (typeof originalExit === 'function') {
        ctx.dispose = function() {
          try {
            if (renderFallbackInterval) {
              clearInterval(renderFallbackInterval);
              renderFallbackInterval = null;
            }
          } catch(_) {}
          if (typeof originalExit === 'function') originalExit.call(this);
        };
      }

      // 視窗尺寸變更時：不改 canvas 解析度（交由 UI/main.js 縮放），此處無需處理

      // 初始化挑戰 UI 模組（音量、天賦清單、計時器）
      try {
        if (typeof window.ChallengeUI !== 'undefined') {
          window.ChallengeUI.init(ctx, {
            onPauseChange: (p) => {
              // ESC 菜單開啟時暫停；關閉時若分頁仍隱藏則保持暫停
              paused = !!p || !!document.hidden || (document.visibilityState !== 'visible');
              if (!p) {
                try {
                  // 勝利/失敗期間或返回主選單時不恢復挑戰 BGM，避免重疊污染
                  if (typeof UI !== 'undefined' && UI.isScreenVisible) {
                    if (UI.isScreenVisible('victory-screen') || UI.isScreenVisible('game-over-screen')) return;
                  }
                  // 分頁仍隱藏時不恢復主迴圈與音樂
                  if (document.hidden || (document.visibilityState !== 'visible')) return;
                  try { const ceo = document.getElementById('challenge-end-overlay'); if (ceo) return; } catch(_){}
                  ensureShuraPlaying();
                } catch(_){}
              }
            }
          });
          window.ChallengeUI.refreshTalentsList();
        }
      } catch(_){}

      // 初始化挑戰彈幕系統與 BOSS（獨立於生存模式）。選好難度才呼叫
      const beginRun = (pick) => {
      const EX = window.ChallengeExtra;
      EX.run = { map: selectedMapId, diff: EX.DIFFS[pick.diff] ? pick.diff : 'normal', start: Math.max(0, Math.min(9, Math.floor(pick.start) || 0)) };
      EX.done = false;
      try {
        if (typeof window.ChallengeBulletSystem !== 'undefined') {
          // 根據地圖設置不同的子彈傷害值
          let bulletDamage = 20; // 預設：銀河系地圖 (challenge-1)
          if (selectedMapId === 'challenge-2') {
            bulletDamage = 25; // 星雲地圖
          } else if (selectedMapId === 'challenge-3') {
            bulletDamage = 30; // 星軌地圖
          } else if (selectedMapId === 'challenge-4') {
            bulletDamage = 35; // 黑洞地圖
          }
          window.ChallengeBulletSystem.init({ canvas, defaultDamage: bulletDamage, speedMul: EX.diff().bullet });
        }
        const boss1Img = ctx.resources.getImage('challenge_boss_gif');
        const baseW = boss1Img && boss1Img.naturalWidth ? boss1Img.naturalWidth : 223;
        const baseH = boss1Img && boss1Img.naturalHeight ? boss1Img.naturalHeight : 320;
        const baseHalfH = Math.floor(baseH * 0.5);
        const baseHalfW = Math.floor(baseW * 0.5);
        const halfGifSize = { width: baseHalfW, height: baseHalfH };
        
        // 根據選擇的地圖使用不同的BOSS控制器
        if (selectedMapId === 'challenge-4') {
          // 使用第4張地圖的BOSS控制器（瑪格麗特） - 改用動態 GIF challengeBOSS-4.gif
          const img4 = ctx.resources.getImage('challenge_boss4_img');
          const nW4 = img4 && img4.naturalWidth ? img4.naturalWidth : 290;
          const nH4 = img4 && img4.naturalHeight ? img4.naturalHeight : 242;
          const scale4 = baseHalfH / nH4;
          const size4 = { width: Math.floor(nW4 * scale4), height: Math.floor(nH4 * scale4) };
          boss = (typeof window.ChallengeBoss4 !== 'undefined' && window.ChallengeBoss4.create)
            ? window.ChallengeBoss4.create(ctx, { maxHealth: 200000, gifUrl: (img4 ? img4.src : 'assets/images/challengeBOSS-4.gif'), gifSize: size4 })
            : null;
        } else if (selectedMapId === 'challenge-3') {
          // 使用第3張地圖的BOSS控制器（灰妲）
          const img3 = ctx.resources.getImage('challenge_boss3_img');
          const nW3 = img3 && img3.naturalWidth ? img3.naturalWidth : 290;
          const nH3 = img3 && img3.naturalHeight ? img3.naturalHeight : 242;
          const scale3 = baseHalfH / nH3;
          const size3 = { width: Math.floor(nW3 * scale3), height: Math.floor(nH3 * scale3) };
          boss = (typeof window.ChallengeBoss3 !== 'undefined' && window.ChallengeBoss3.create)
            ? window.ChallengeBoss3.create(ctx, { maxHealth: 160000, gifUrl: (img3 ? img3.src : 'assets/images/challengeBOSS-3.png'), gifSize: size3 })
            : null;
        } else if (selectedMapId === 'challenge-2') {
          // 使用第2張地圖的BOSS控制器（洛可洛斯特）
          const img2 = ctx.resources.getImage('challenge_boss2_img');
          const nW2 = img2 && img2.naturalWidth ? img2.naturalWidth : 267;
          const nH2 = img2 && img2.naturalHeight ? img2.naturalHeight : 300;
          const scale2 = baseHalfH / nH2;
          const size2 = { width: Math.floor(nW2 * scale2), height: Math.floor(nH2 * scale2) };
          boss = (typeof window.ChallengeBoss2 !== 'undefined' && window.ChallengeBoss2.create)
            ? window.ChallengeBoss2.create(ctx, { maxHealth: 130000, gifUrl: (img2 ? img2.src : 'assets/images/challengeBOSS-2.png'), gifSize: size2 })
            : null;
        } else {
          // 使用第1張地圖的BOSS控制器（森森鈴蘭）
          boss = (typeof window.ChallengeBoss !== 'undefined' && window.ChallengeBoss.create)
            ? window.ChallengeBoss.create(ctx, { maxHealth: 100000, gifUrl: boss1Img ? boss1Img.src : 'assets/images/challengeBOSS-1.gif', gifSize: halfGifSize })
            : null;
        }
        
        // 生成於畫面「中間的上方」
        if (boss) {
          boss.x = canvas.width * 0.5;
          boss.y = canvas.height * 0.25;
          boss.beamX = boss.x;
          // 測試用：公開挑戰模式 BOSS 參考以便於 Console 切換階段驗證彈幕
          try { window.CHALLENGE_BOSS = boss; } catch(_){}
          window.ChallengeUI.applyDifficulty();
          EX.startAim();
          // 練習：血量、階段、等級直接給到該有的（正常打到這裡，每階段的經驗球剛好升一級）
          if (EX.run.start) {
            const n = EX.run.start;
            boss.phase = n; boss._lastOrbSpawnPhase = n; boss.health = boss.maxHealth * (100 - n * 10) / 100;
            window.ChallengeUI._state.level = Math.min(5, n + 1);
            window.CHALLENGE_PLAYER.level = window.ChallengeUI._state.level;
          }
          // 立即建立第一階段的發射器
          try { boss.onPhaseChanged(); } catch(_){}
        }
      } catch(_){}
      try {
        window.ChallengeUI._startTs = performance.now();
        window.ChallengeUI._timerPauseStart = document.hidden ? performance.now() : 0;
        window.ChallengeUI._timerPaused = !!document.hidden;
        EX.initHud();
      } catch(_){}
      clickTarget = null;
      waiting = false;
      };
      window.ChallengeExtra.mapCfg = (params && params.selectedMap) || {};
      if (params && params.challengeDifficulty) beginRun({ diff: params.challengeDifficulty, start: params.challengeStart });
      else window.ChallengeExtra.pick(Object.assign({ id: selectedMapId }, params && params.selectedMap), beginRun);
    },
    // 退出模式：主要依靠 ctx.dispose 清理事件與計時器；可選擇 UI 還原
    exit(ctx){
      try { if (window.clearPhoneModeHooks) window.clearPhoneModeHooks('challenge'); } catch (_) {}
      try { window.ChallengeExtra.closePick(); window.ChallengeExtra.clearResult(); } catch (_) {}
      try { if (ctx && typeof ctx.dispose === 'function') ctx.dispose(); } catch(_){ }
      // 清理 GIF 覆蓋元素（避免殘留）
      try { if (typeof window.ChallengeGifOverlay !== 'undefined') window.ChallengeGifOverlay.clearAll(); } catch(_){}
      try { if (typeof window.TDGifOverlay !== 'undefined' && typeof window.TDGifOverlay.clearAll === 'function') window.TDGifOverlay.clearAll(); } catch(_){}
      try { if (typeof window.ChallengeBulletSystem !== 'undefined') window.ChallengeBulletSystem.reset(); } catch(_){}
      // 移除上層彈幕 canvas
      try {
        const c = document.getElementById('challenge-bullets-top');
        if (c && c.parentNode) c.parentNode.removeChild(c);
      } catch(_){}
      // 清理全局變量（避免跨模式污染）
      try {
        if (typeof window.CHALLENGE_PLAYER !== 'undefined') delete window.CHALLENGE_PLAYER;
        if (typeof window.CHALLENGE_PLAYER_VISUAL_SIZE_BASE !== 'undefined') delete window.CHALLENGE_PLAYER_VISUAL_SIZE_BASE;
        if (typeof window.CHALLENGE_PLAYER_ON_TOP !== 'undefined') delete window.CHALLENGE_PLAYER_ON_TOP;
        if (typeof window.CHALLENGE_BOSS !== 'undefined') delete window.CHALLENGE_BOSS;
      } catch(_){}
      // 清理挑戰模式專用音效（從AudioManager中移除）
      try {
        if (typeof AudioManager !== 'undefined' && AudioManager.sounds && AudioManager.sounds['challenge_laser']) {
          try {
            const sound = AudioManager.sounds['challenge_laser'];
            if (sound && typeof sound.pause === 'function') sound.pause();
          } catch(_){}
          delete AudioManager.sounds['challenge_laser'];
        }
      } catch(_){}
      // 清理挑戰模式專用經驗系統
      try { if (typeof window.ChallengeExperience !== 'undefined' && typeof window.ChallengeExperience.reset === 'function') window.ChallengeExperience.reset(); } catch(_){}
      // 清理DOM元素（結算覆蓋層等）
      try {
        const ceo = document.getElementById('challenge-end-overlay');
        if (ceo && ceo.parentNode) ceo.parentNode.removeChild(ceo);
      } catch(_){}
      try {
        const cfo = document.getElementById('challenge-failure-overlay');
        if (cfo && cfo.parentNode) cfo.parentNode.removeChild(cfo);
      } catch(_){}
      // 清理生存模式的結算畫面（避免殘留）
      try {
        const vs = document.getElementById('victory-screen');
        const gos = document.getElementById('game-over-screen');
        if (vs) vs.classList.add('hidden');
        if (gos) gos.classList.add('hidden');
        const vv = document.getElementById('victory-video');
        const gv = document.getElementById('game-over-video');
        if (vv) { try { vv.pause(); vv.currentTime = 0; } catch(_){} }
        if (gv) { try { gv.pause(); gv.currentTime = 0; } catch(_){} }
        const vo = document.getElementById('victory-overlay');
        const go = document.getElementById('game-over-overlay');
        if (vo) vo.classList.add('hidden');
        if (go) go.classList.add('hidden');
      } catch(_){}
      // 恢復UI顯示
      try { const gameUI = document.getElementById('game-ui'); if (gameUI) gameUI.style.display = ''; } catch(_){}
      try { if (typeof window.ChallengeUI !== 'undefined') window.ChallengeUI.dispose(); } catch(_){}
      try { const cHUD = document.getElementById('challenge-ui'); if (cHUD) cHUD.style.display = 'none'; } catch(_){}
    }
  };

  // 註冊到 GameModeManager（不影響既有 ModeManager）
  if (typeof window !== 'undefined' && window.GameModeManager && typeof window.GameModeManager.register === 'function') {
    window.GameModeManager.register(ChallengeMode.id, ChallengeMode);
  } else {
    console.warn('[ChallengeMode] GameModeManager 尚未就绪，无法注册挑战模式');
  }
})();
