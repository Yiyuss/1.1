// 防禦模式 UI 模組：獨立於其他模式 UI，提供 HUD 與 ESC 菜單
// 職責：
// - 顯示左上頭像/HP/EXP/能量、右上時間/金幣
// - ESC 菜單：音量控制（音樂/音效）、顯示目前天賦、暫停/繼續
// - 僅在防禦模式 enter/exit 期間掛載與清理，避免污染其他模式
// 維護守則：
// - 僅使用防禦專用 DOM ID（#defense-...），不得操作其他模式元素
// - 不更動 SaveCode/localStorage 鍵名/資料結構/簽章；相容升級由 SaveService 處理
(function(){
  const $ = (sel) => document.querySelector(sel);

  function clamp01(v){ return Math.max(0, Math.min(1, v)); }
  function fmtTime(sec){
    sec = Math.max(0, Math.floor(sec||0));
    const m = String(Math.floor(sec/60)).padStart(2,'0');
    const s = String(sec%60).padStart(2,'0');
    return `${m}:${s}`;
  }

  const DefenseUI = {
    _ctx: null,
    _callbacks: {},
    _startTs: 0,
    _timerId: null,
    _barsTimer: null,
    _barsPaused: false,
    _hasAdvancedBars: false,
    _lastBarsTs: 0,
    _state: { hp: 0, hpMax: 0, en: 0, enMax: 0 },

    init(ctx, options){
      this._ctx = ctx;
      this._phone = document.documentElement.classList.contains('phone-play');
      this._callbacks = options||{};
      try { this._barsPaused = !!document.hidden; } catch(_) { this._barsPaused = false; }

      try {
        this._setupBars();
        this._state.hp = this._state.hpMax = TD_CONFIG.BASE.MAX_HEALTH;
        this._state.en = 0; this._state.enMax = TDRules.ULT.max;
      } catch(_) {}

      try {
        const avatarEl = $('#defense-avatar');
        if (avatarEl) {
          const sc = (typeof Game !== 'undefined') ? Game.selectedCharacter : null;
          if (sc && sc.hudImageKey) {
            // 使用角色的hudImageKey，如果图片已加载则使用，否则使用后备路径
            const imgObj = (Game.images && Game.images[sc.hudImageKey]) ? Game.images[sc.hudImageKey] : null;
            avatarEl.src = (imgObj && imgObj.src) ? imgObj.src : `assets/images/${sc.hudImageKey}.png`;
          } else if (sc && (sc.id === 'dada' || sc.hudImageKey === 'player2-2')) {
            avatarEl.src = 'assets/images/player2-2.png';
          } else if (sc && (sc.id === 'rokurost' || sc.hudImageKey === 'player4-2')) {
            avatarEl.src = 'assets/images/player4-2.png';
          } else {
            const img = ctx && ctx.resources ? ctx.resources.getImage('defense_avatar') : null;
            avatarEl.src = img ? img.src : 'assets/images/player1-2.png';
          }
        }
      } catch(_) {}

      const music = $('#defense-music-volume');
      const sound = $('#defense-sound-volume');
      if (music) {
        music.value = (typeof AudioManager !== 'undefined' ? AudioManager.musicVolume : 0.5);
        music.addEventListener('input', (e) => {
          const v = clamp01(parseFloat(e.target.value)||0);
          if (typeof AudioManager !== 'undefined' && AudioManager.setMusicVolume) AudioManager.setMusicVolume(v);
        });
      }
      if (sound) {
        sound.value = (typeof AudioManager !== 'undefined' ? AudioManager.soundVolume : 0.7);
        sound.addEventListener('input', (e) => {
          const v = clamp01(parseFloat(e.target.value)||0);
          if (typeof AudioManager !== 'undefined' && AudioManager.setSoundVolume) AudioManager.setSoundVolume(v);
        });
      }

      if (ctx && ctx.events && typeof ctx.events.on === 'function') {
        ctx.events.on(document, 'keydown', (e) => {
          try {
            const key = e.key || e.code;
            if (key === 'Escape') {
              const m = $('#defense-menu');
              const isOpen = m && !m.classList.contains('hidden');
              if (isOpen) this.closeMenu(); else this.openMenu();
              e.preventDefault();
            }
          } catch(_) {}
        }, { capture: true });
      }

      if (ctx && ctx.events && typeof ctx.events.on === 'function') {
        ctx.events.on(document, 'visibilitychange', () => {
          try {
            if (document.hidden) {
              this._barsPaused = true;
            } else {
              const m = $('#defense-menu');
              const isOpen = m && !m.classList.contains('hidden');
              if (!isOpen) this._barsPaused = false;
            }
          } catch(_) {}
        }, { capture: true });
        ctx.events.on(window, 'blur', () => { try { if (this._hasAdvancedBars) this._barsPaused = true; } catch(_) {} }, { capture: true });
        ctx.events.on(window, 'focus', () => {
          try {
            const m = $('#defense-menu');
            const isOpen = m && !m.classList.contains('hidden');
            if (!isOpen) this._barsPaused = false;
          } catch(_) {}
        }, { capture: true });
      }

      try {
        this._menuAct = {
          resume: () => this.closeMenu(),
          home: () => {
            // 中途離開也記下打到第幾波（無盡沒有終點，不記就白打了）
            const g = window.debugTDGame;
            try { if (g && !g.isGameOver && !g.isGameWon && (g.gameState.wave > 0 || g.gameState.isWaveActive)) g.saveRecord(false); } catch(_) {}
            window.TDDefenseSettlement.returnToMenu();
          }
        };
        window.ModeHud.addMenuButtons('defense', this._menuAct);
      } catch(_) {}

      this.showHUD();
      try {
        const m = document.getElementById('defense-menu');
        if (m) { m.classList.add('hidden'); m.style.display = ''; } // dispose 會設 none，第二場要打得開
        this._barsPaused = false;
        this._lastBarsTs = performance.now();
      } catch(_) {}
      this._startTs = performance.now();
      this._startTimer();
      this.updateCoins();
      this._renderBars();
    },

    showHUD(){ const hud = $('#defense-ui'); if (hud) hud.style.display = ''; },
    hideHUD(){ const hud = $('#defense-ui'); if (hud) hud.style.display = 'none'; },

    openMenu(){
      const menu = $('#defense-menu'); if (menu) menu.classList.remove('hidden');
      if (this._menuAct && this._menuAct.reset) this._menuAct.reset();
      try { if (typeof AudioManager !== 'undefined' && AudioManager.playSound) { AudioManager.playSound('button_click'); } } catch(_) {}
      try { this._pauseStart = performance.now(); } catch(_) {}
      try { this.refreshTalentsList(); } catch(_) {}
      this._barsPaused = true;
      if (this._callbacks.onPauseChange) try { this._callbacks.onPauseChange(true); } catch(_) {}
    },
    closeMenu(){
      const menu = $('#defense-menu'); if (menu) menu.classList.add('hidden');
      try { if (typeof AudioManager !== 'undefined' && AudioManager.playSound) { AudioManager.playSound('button_click'); } } catch(_) {}
      try {
        if (this._pauseStart) {
          const now = performance.now();
          const delta = Math.max(0, now - this._pauseStart);
          this._startTs += delta;
          this._pauseStart = 0;
        }
      } catch(_) {}
      this._barsPaused = false;
      if (this._callbacks.onPauseChange) try { this._callbacks.onPauseChange(false); } catch(_) {}
    },

    updateCoins(){
      try {
        const n = (typeof SaveService !== 'undefined' && SaveService.getCoins) ? SaveService.getCoins() : 0;
        const t = $('#defense-coins-text'); if (t) t.textContent = String(n);
      } catch(_) {}
    },

    setBars({ hp, hpMax, en, enMax }){
      if (Number.isFinite(hp)) this._state.hp = hp;
      if (Number.isFinite(hpMax)) this._state.hpMax = hpMax;
      if (Number.isFinite(en)) this._state.en = en;
      if (Number.isFinite(enMax)) this._state.enMax = enMax;
      this._renderBars();
    },

    _renderBars(){
      // 有變才寫，不然每一格都會讓瀏覽器重排
      const put = (e, t) => { if (e && e._t !== t) { e._t = t; e.textContent = t; } };
      const wide = (e, v) => { if (e && e._w !== v) { e._w = v; e.style.width = v; } };
      const s = this._state, full = s.enMax > 0 && s.en >= s.enMax;
      const hpPct = s.hpMax > 0 ? Math.max(0, Math.min(100, Math.round(100 * s.hp / s.hpMax))) : 0;
      const enPct = s.enMax > 0 ? Math.max(0, Math.min(100, Math.round(100 * s.en / s.enMax))) : 0;
      const hf = $('#defense-health-fill'); wide(hf, hpPct + '%');
      const ef = $('#defense-energy-fill'); wide(ef, enPct + '%');
      const ht = $('#defense-health-text'); put(ht, `${Math.max(0, Math.floor(s.hp))}/${Math.max(0, Math.floor(s.hpMax))}`);
      const et = $('#defense-energy-text'); put(et, full ? (this._phone ? '可以放！' : '按 Q 放！') : `${Math.max(0, Math.floor(s.en))}/${Math.max(0, Math.floor(s.enMax))}`);
      if (ef && ef._full !== full) { ef._full = full; ef.style.background = full ? 'linear-gradient(180deg,#ffe27a,#f2a531)' : '#40a9ff'; }
    },

    // 左上角＝主堡血量和大招能量，數字都從 TDGame 拿。防禦沒有角色血量和升級
    advanceBars(){
      const g = window.debugTDGame;
      if (!g || !g.gameState) return;
      const s = this._state, U = TDRules.ULT;
      s.hp = g.gameState.baseHealth; s.hpMax = g.gameState.maxBaseHealth; s.en = g.energy; s.enMax = U.max;
      this._renderBars();
    },

    // 把共用的三條改成防禦用的兩條，加上角色特長
    _setupBars(){
      const row = k => { const e = $('#defense-' + k + '-bar'); return e && e.parentNode; };
      const name = (k, t) => { const r = row(k); if (r) r.querySelector('.cbar-label').textContent = t; };
      const x = row('exp'); if (x) x.style.display = 'none';
      name('health', '主堡'); name('energy', '大招');
      let p = $('#defense-perk');
      const host = row('energy') && row('energy').parentNode;
      if (!p && host) { p = document.createElement('div'); p.id = 'defense-perk'; p.style.cssText = 'max-width:330px;font-size:13px;line-height:1.35;font-weight:700;color:#ffe9a8;text-shadow:0 0 3px #000,0 1px 2px #000'; host.appendChild(p); }
      const sc = (typeof Game !== 'undefined') ? Game.selectedCharacter : null;
      if (p) p.textContent = sc && sc.defensePerk ? '特長：' + sc.defensePerk.text : '';
    },

    _startTimer(){
      const tick = () => {
        try {
          const now = performance.now();
          const sec = Math.floor((now - this._startTs) / 1000);
          const el = $('#defense-timer'); if (el) el.textContent = fmtTime(sec);
        } catch(_) {}
      };
      tick();
      if (this._ctx && this._ctx.timers && typeof this._ctx.timers.setInterval === 'function') {
        this._timerId = this._ctx.timers.setInterval(tick, 250);
      } else {
        this._timerId = setInterval(tick, 250);
      }
    },

    refreshTalentsList(){
      const list = $('#defense-talents-list'); if (!list) return;
      list.innerHTML = '';
      try {
        // 只列在防禦真的有作用的（表在 docs/ai/TALENTS.md）
        const orderedIds = ['damage_boost','damage_specialization','crit_enhance','dodge_enhance','defense_gold_boost'];
        const getLv = (id) => (typeof TalentSystem !== 'undefined' && TalentSystem.getTalentLevel) ? (TalentSystem.getTalentLevel(id) || 0) : 0;
        const getDesc = (id) => {
          if (typeof TalentSystem !== 'undefined' && TalentSystem.getHighestTierDescription) {
            const d = TalentSystem.getHighestTierDescription(id);
            if (d) return d;
          }
          const meta = (typeof TalentSystem !== 'undefined' && TalentSystem.talents) ? TalentSystem.talents : {};
          return (meta[id] && meta[id].description) || id;
        };

        let count = 0;
        orderedIds.forEach(id => {
          const lv = getLv(id);
          if (lv > 0) {
            const li = document.createElement('li');
            const wrapper = document.createElement('div');
            wrapper.className = 'talent-item';
            const row = document.createElement('div');
            row.className = 'talent-row';
            const span = document.createElement('span');
            span.className = 'talent-desc';
            span.textContent = getDesc(id);
            row.appendChild(span);
            wrapper.appendChild(row);
            li.appendChild(wrapper);
            list.appendChild(li);
            count++;
          }
        });

        if (count === 0) {
          const li = document.createElement('li');
          li.textContent = '尚未解鎖天賦';
          list.appendChild(li);
        }
      } catch(_) {
        const li = document.createElement('li'); li.textContent = '天賦資料讀取失敗'; list.appendChild(li);
      }
    },

    dispose(){
      try { this.hideHUD(); } catch(_) {}
      try { const menu = $('#defense-menu'); if (menu) menu.style.display = 'none'; } catch(_) {}
      try { if (this._timerId) { (this._ctx && this._ctx.timers && this._ctx.timers.clearInterval) ? this._ctx.timers.clearInterval(this._timerId) : clearInterval(this._timerId); this._timerId = null; } } catch(_) {}
      try { if (this._barsTimer) { (this._ctx && this._ctx.timers && this._ctx.timers.clearInterval) ? this._ctx.timers.clearInterval(this._barsTimer) : clearInterval(this._barsTimer); this._barsTimer = null; } } catch(_) {}
      this._ctx = null; this._callbacks = {};
    }
  };

  window.DefenseUI = DefenseUI;
})();
