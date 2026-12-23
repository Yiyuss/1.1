(function () {
  const $ = (sel) => document.querySelector(sel);
  const flip = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); };
  // 有變才寫。每一格都重寫文字（就算一樣）會讓瀏覽器一直重排，打久了掉到 30 格（CHG-0379 量過）
  const put = (el, text) => { text = String(text); if (el && el._t !== text) { el._t = text; el.textContent = text; } };

  const TDDefenseDomUI = {
    init(game) {
      this.game = game;
      this.root = document.getElementById('defense-ui');
      if (!this.root) return;

      // 上一場的容器如果還在就先拿掉，不然會疊好幾層
      this.dispose();
      // 建立容器
      this.container = document.createElement('div');
      this.container.id = 'td-dom-ui';
      this.container.style.position = 'absolute';
      this.container.style.top = '0';
      this.container.style.left = '0';
      this.container.style.width = '100%';
      this.container.style.height = '100%';
      this.container.style.pointerEvents = 'none';
      this.root.appendChild(this.container);

      this._injectStyles();
      this._buildTopHud();
      this._buildStartButton();
      this._buildTowerBar();
      this._buildTowerPanel();
      this._buildBasePanel();
      TDExtraUI.init(game, this.container);
    },

    dispose() {
      document.querySelectorAll('#td-dom-ui').forEach(e => e.remove());
      TDExtraUI.dispose();
    },

    _injectStyles() {
      if (document.getElementById('td-dom-ui-style')) return;
      const style = document.createElement('style');
      style.id = 'td-dom-ui-style';
      style.textContent = `
      #td-dom-ui { font-family: "Microsoft JhengHei", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      .td-top-hud { position:absolute; top:8px; right:270px; display:flex; gap:6px; pointer-events:none; }
      .td-hud-chip { min-width:88px; height:42px; padding:4px 9px 4px 6px; box-sizing:border-box; border-radius:12px; background:linear-gradient(180deg, rgba(28,32,42,0.95), rgba(22,26,36,0.9)); box-shadow:0 3px 6px rgba(0,0,0,0.5); display:flex; align-items:center; pointer-events:auto; }
      .td-hud-chip-icon { width:26px; height:26px; margin-right:6px; background:center/contain no-repeat; image-rendering:pixelated; display:flex; align-items:center; justify-content:center; font-size:18px; }
      .td-hud-chip-label { font-size:11px; white-space:nowrap; color:#9DB3DA; line-height:1.1; }
      .td-hud-chip-value { font-size:17px; line-height:1.15; white-space:nowrap; color:#FFFFFF; font-weight:700; margin-top:2px; }

      .td-start-btn { position:absolute; top:8px; right:110px; width:150px; height:42px; padding:0; border-radius:8px; border:2px solid rgba(255,255,255,0.7); background:linear-gradient(180deg,#3ad46c,#1f9f47); color:#fff; font-weight:700; font-size:18px; text-shadow:0 0 4px rgba(0,0,0,0.6); box-shadow:0 3px 0 rgba(0,0,0,0.5); cursor:pointer; pointer-events:auto; }
      .td-start-btn.td-disabled { opacity:0.4; cursor:default; }

      .td-build-bar { position:absolute; bottom:18px; left:50%; transform:translateX(-50%); display:flex; gap:9px; pointer-events:none; }
      .td-build-card { position:relative; box-sizing:border-box; width:164px; height:76px; border-radius:12px; background:linear-gradient(180deg,rgba(28,32,42,0.96),rgba(22,26,36,0.9)); box-shadow:0 6px 12px rgba(0,0,0,0.65); display:flex; align-items:center; padding:0 8px; pointer-events:auto; cursor:pointer; position:relative; overflow:hidden; }
      .td-build-card.disabled { filter:grayscale(0.7); opacity:0.5; cursor:default; }
      .td-build-key { position:absolute; right:7px; top:5px; font-size:11px; color:#9fb0c8; }
      .td-build-icon-wrap { flex:0 0 auto; width:54px; height:54px; border-radius:10px; margin-right:9px; padding:4px; box-sizing:border-box; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.25); }
      .td-build-icon-wrap img { width:100%; height:100%; object-fit:cover; border-radius:8px; image-rendering:pixelated; }
      .td-build-main { flex:1; min-width:0; display:flex; flex-direction:column; justify-content:center; }
      .td-build-title { font-size:15px; font-weight:700; color:#FFFFFF; margin-bottom:2px; text-shadow:0 0 3px rgba(0,0,0,0.6); white-space:nowrap; }
      .td-build-desc { font-size:11px; color:rgba(180,200,220,0.9); white-space:nowrap; }
      .td-build-price { position:static; display:inline-flex; align-items:center; gap:4px; align-self:flex-start; margin-top:3px; padding:1px 7px; border-radius:6px; font-size:13px; font-weight:700; color:#fff; background:linear-gradient(180deg,rgba(80,80,80,0.55),rgba(60,60,60,0.5)); box-shadow:0 2px 4px rgba(0,0,0,0.6); line-height:1.2; }
      .td-build-price-unit { display:inline; font-size:12px; font-weight:600; }
      .td-build-card.can-afford .td-build-price { background:linear-gradient(180deg,rgba(46,204,113,0.9),rgba(39,174,96,0.85)); }
      .td-build-card.disabled .td-build-price { background:linear-gradient(180deg,rgba(90,90,90,0.7),rgba(60,60,60,0.6)); }

      .td-tower-panel { position:absolute; top:120px; right:20px; width:390px; min-height:270px; border-radius:14px; background:linear-gradient(180deg,rgba(23,32,42,0.98),rgba(17,24,32,0.98)); box-shadow:0 10px 20px rgba(0,0,0,0.8); padding-bottom:20px; pointer-events:auto; color:#fff; }
      .td-tower-panel.hidden { display:none; }
      .td-aim { min-width:130px; height:34px; border-radius:8px; border:1px solid rgba(255,255,255,.4); background:#33506e; color:#fff; font:700 14px "Microsoft JhengHei",sans-serif; cursor:pointer; pointer-events:auto; }
      .td-branch { display:flex; gap:10px; }
      .td-br { flex:1; min-height:92px; padding:8px; border-radius:10px; border:2px solid #7fe0ff; background:#24435a; color:#fff; font:13px/1.4 "Microsoft JhengHei",sans-serif; cursor:pointer; text-align:left; pointer-events:auto; }
      .td-br[data-b="B"] { border-color:#ff8a6b; background:#5a3329; }
      .td-br b { display:block; font-size:16px; margin-bottom:3px; }
      .td-br:disabled { opacity:.5; cursor:default; }
      .td-tower-panel-header { height:52px; border-radius:14px 14px 0 0; background:linear-gradient(180deg,rgba(46,204,113,0.97),rgba(39,174,96,0.97)); display:flex; align-items:center; padding:0 18px; font-weight:700; font-size:19px; }
      .td-tower-panel-body { padding:18px 20px 14px; font-size:15px; }
      .td-tower-panel-row { display:flex; justify-content:space-between; margin-bottom:12px; color:rgba(200,220,240,0.95); }
      .td-tower-panel-row-label { color:rgba(200,220,240,0.8); }
      .td-tower-panel-row-value { color:#ffffff; }
      .td-tower-panel-footer { display:flex; justify-content:space-between; padding:14px 22px 10px; }
      .td-btn { min-width:165px; height:50px; border-radius:9px; border:2px solid rgba(255,255,255,0.5); font-weight:700; font-size:16px; cursor:pointer; box-shadow:0 3px 0 rgba(0,0,0,0.4); white-space:pre-line; }
      .td-btn-green { background:linear-gradient(180deg,#3ad46c,#1f9f47); color:#fff; }
      .td-btn-red { background:linear-gradient(180deg,#ff6b6b,#e84141); color:#fff; }
      .td-btn.disabled { opacity:0.4; cursor:default; }

      .td-base-panel { position:absolute; top:120px; right:20px; width:390px; min-height:320px; border-radius:14px; background:linear-gradient(180deg,rgba(23,32,42,0.98),rgba(17,24,32,0.98)); box-shadow:0 10px 20px rgba(0,0,0,0.8); padding-bottom:20px; pointer-events:auto; color:#fff; }
      .td-base-panel.hidden { display:none; }
      .td-base-panel-header { height:52px; border-radius:14px 14px 0 0; background:linear-gradient(180deg,rgba(46,204,113,0.97),rgba(39,174,96,0.97)); display:flex; align-items:center; padding:0 18px; font-weight:700; font-size:19px; }
      .td-base-panel-body { padding:18px 20px 14px; font-size:15px; }
      .td-base-panel-row { display:flex; justify-content:space-between; margin-bottom:12px; color:rgba(200,220,240,0.95); }
      .td-base-panel-row-label { color:rgba(200,220,240,0.8); }
      .td-base-panel-row-value { color:#ffffff; }
      .td-base-skills { margin-top:16px; padding-top:16px; border-top:1px solid rgba(255,255,255,0.1); }
      .td-base-skill-item { display:flex; align-items:center; margin-bottom:12px; padding:10px; border-radius:8px; background:rgba(0,0,0,0.2); cursor:pointer; transition:background 0.2s; }
      .td-base-skill-item:hover { background:rgba(0,0,0,0.3); }
      .td-base-skill-item.disabled { opacity:0.5; cursor:not-allowed; }
      .td-base-skill-item.disabled:hover { background:rgba(0,0,0,0.2); }
      .td-base-skill-icon { width:48px; height:48px; border-radius:8px; margin-right:12px; background:rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center; overflow:hidden; }
      .td-base-skill-icon img { width:100%; height:100%; object-fit:cover; }
      .td-base-skill-info { flex:1; }
      .td-base-skill-name { font-weight:700; font-size:16px; margin-bottom:4px; }
      .td-base-skill-desc { font-size:12px; color:rgba(200,220,240,0.7); }
      .td-base-skill-toggle { width:50px; height:28px; border-radius:14px; background:rgba(100,100,100,0.5); position:relative; transition:background 0.2s; }
      .td-base-skill-toggle.active { background:linear-gradient(180deg,#3ad46c,#1f9f47); }
      .td-base-skill-toggle::after { content:''; position:absolute; width:24px; height:24px; border-radius:50%; background:#fff; top:2px; left:2px; transition:transform 0.2s; }
      .td-base-skill-toggle.active::after { transform:translateX(22px); }
      `;
      document.head.appendChild(style);
    },

    _buildTopHud() {
      const wrap = document.createElement('div');
      wrap.className = 'td-top-hud';
      this.container.appendChild(wrap);
      this.topHudEl = wrap;

      const chips = [
        { id: 'gold', label: '消波塊' },
        { id: 'base', label: '主堡' },
        { id: 'wave', label: '波次' },
        { id: 'timer', label: '準備' },
        { id: 'remain', label: '剩餘敵人' }
      ];

      this.chipEls = {};
      chips.forEach(ch => {
        const chip = document.createElement('div');
        chip.className = 'td-hud-chip';
        chip.innerHTML = `
          <div class="td-hud-chip-icon" style="background-image:url(${TDArt.url('i_' + ch.id)})"></div>
          <div>
            <div class="td-hud-chip-label">${ch.label}</div>
            <div class="td-hud-chip-value" data-field="${ch.id}">0</div>
          </div>
        `;
        wrap.appendChild(chip);
        this.chipEls[ch.id] = chip.querySelector('.td-hud-chip-value');
      });
    },

    _buildStartButton() {
      const btn = document.createElement('button');
      btn.id = 'td-start-btn';
      btn.className = 'td-start-btn';
      btn.textContent = '跳過準備';
      btn.onclick = () => {
        if (!this.game) return;
        const label = this._getStartLabel();
        if (label === '跳過準備') {
          if (this.game.skipPreparationPhase) this.game.skipPreparationPhase();
        } else if (label === '開始下一波') {
          if (this.game.startWave) this.game.startWave();
        }
      };
      this.container.appendChild(btn);
      this.startBtn = btn;
    },

    _buildTowerBar() {
      const bar = document.createElement('div');
      bar.className = 'td-build-bar';
      this.container.appendChild(bar);
      this.buildBar = bar;

      const cfg = this.game.config.TOWERS || {};
      const resourceName = (this.game.config.RESOURCES && this.game.config.RESOURCES.RESOURCE_NAME) || '消波塊';
      const ICON = { ARROW: 'sniper2', MAGIC: 'element2', SLOW: 'ICE2' };
      const items = TDRules.TOWER_ORDER.map((type, i) => ({ type, iconKey: ICON[type], art: cfg[type].art, title: cfg[type].name, desc: cfg[type].desc, key: i + 1 }));
      this.buildCards = {};
      items.forEach(it => {
        const card = document.createElement('div');
        card.className = 'td-build-card';
        card.dataset.type = it.type;
        card.innerHTML = `
          <div class="td-build-icon-wrap">
            <img data-role="icon" alt="${it.title}" />
          </div>
          <div class="td-build-main">
            <div class="td-build-title">${it.title}</div>
            <div class="td-build-desc">${it.desc}</div>
            <div class="td-build-price"><span data-role="price">0</span><span class="td-build-price-unit">${resourceName}</span></div>
          </div><span class="td-build-key">${it.key}</span>
        `;
        card.addEventListener('click', () => {
          if (!this.game || this.game.isPaused || this.game.isGameOver || this.game.isGameWon) return;
          const price = this._getTowerCost(it.type);
          if (this.game.gameState && this.game.gameState.gold < price) return;
          if (this.game.enterBuildMode) this.game.enterBuildMode(it.type);
        });
        // 設定圖示
        const img = card.querySelector('[data-role="icon"]');
        if (img && it.art) { img.src = TDArt.url(it.art); img.style.objectFit = 'contain'; }
        else if (img && this.game.resources && this.game.resources.getImage) {
          const res = this.game.resources.getImage(it.iconKey) || this.game.resources.getImage(it.iconKey + '.png');
          if (res) img.src = res.src;
        }
        bar.appendChild(card);
        this.buildCards[it.type] = card;
      });
    },

    _buildTowerPanel() {
      const panel = document.createElement('div');
      panel.className = 'td-tower-panel hidden';
      panel.innerHTML = `
        <div class="td-tower-panel-header" data-role="title"></div>
        <div class="td-tower-panel-body">
          <div class="td-tower-panel-row">
            <span class="td-tower-panel-row-label">傷害</span>
            <span class="td-tower-panel-row-value" data-role="dmg">0</span>
          </div>
          <div class="td-tower-panel-row">
            <span class="td-tower-panel-row-label">射程</span>
            <span class="td-tower-panel-row-value" data-role="range">0</span>
          </div>
          <div class="td-tower-panel-row">
            <span class="td-tower-panel-row-label">射速</span>
            <span class="td-tower-panel-row-value" data-role="rate">0/s</span>
          </div>
          <div class="td-tower-panel-row">
            <span class="td-tower-panel-row-label">效果</span>
            <span class="td-tower-panel-row-value" data-role="extra"></span>
          </div>
          <div class="td-tower-panel-row" data-role="aimrow">
            <span class="td-tower-panel-row-label">先打誰</span>
            <button type="button" class="td-aim" data-role="aim"></button>
          </div>
          <div class="td-branch" data-role="branch">
            <button type="button" class="td-br" data-b="A"></button>
            <button type="button" class="td-br" data-b="B"></button>
          </div>
        </div>
        <div class="td-tower-panel-footer">
          <button class="td-btn td-btn-green" data-role="upgrade"></button>
          <button class="td-btn td-btn-red" data-role="sell"></button>
        </div>
      `;
      this.container.appendChild(panel);
      this.towerPanel = panel;
      this.towerEls = {
        title: panel.querySelector('[data-role="title"]'),
        dmg:   panel.querySelector('[data-role="dmg"]'),
        range: panel.querySelector('[data-role="range"]'),
        rate:  panel.querySelector('[data-role="rate"]'),
        upBtn: panel.querySelector('[data-role="upgrade"]'),
        sellBtn: panel.querySelector('[data-role="sell"]'),
        extra: panel.querySelector('[data-role="extra"]'),
        aim: panel.querySelector('[data-role="aim"]'),
        aimRow: panel.querySelector('[data-role="aimrow"]'),
        branch: panel.querySelector('[data-role="branch"]')
      };
      this.towerEls.aim.addEventListener('click', () => {
        const t = this.game && this.game.selectedTower, P = TDRules.PRIORITY;
        if (t) t.targetPriority = P[(P.findIndex(p => p[0] === t.targetPriority) + 1) % P.length][0];
      });
      this.towerEls.branch.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        const t = this.game && this.game.selectedTower;
        if (t && t.needBranch()) this.game.upgradeTower(t, b.dataset.b);
      }));

      this.towerEls.upBtn.addEventListener('click', () => {
        if (!this.game || !this.game.selectedTower) return;
        const t = this.game.selectedTower;
        const cost = t.getUpgradeCost ? t.getUpgradeCost() : 0;
        if (cost <= 0) return;
        if (this.game.gameState && this.game.gameState.gold < cost) return;
        if (this.game.upgradeTower) this.game.upgradeTower(t);
      });

      this.towerEls.sellBtn.addEventListener('click', () => {
        if (!this.game || !this.game.selectedTower) return;
        const t = this.game.selectedTower;
        if (this.game.sellTower) this.game.sellTower(t);
      });
    },

    _buildBasePanel() {
      const panel = document.createElement('div');
      panel.className = 'td-base-panel hidden';
      panel.innerHTML = `
        <div class="td-base-panel-header" data-role="title">主堡資訊</div>
        <div class="td-base-panel-body">
          <div class="td-base-panel-row">
            <span class="td-base-panel-row-label">生命值</span>
            <span class="td-base-panel-row-value" data-role="health">0/0</span>
          </div>
          <div class="td-base-skills">
            <div class="td-base-skill-item" data-skill="chainLightning">
              <div class="td-base-skill-icon">
                <img data-role="icon" src="assets/images/A4.png" alt="連鎖閃電">
              </div>
              <div class="td-base-skill-info">
                <div class="td-base-skill-name">連鎖閃電</div>
                <div class="td-base-skill-desc">傷害300，距離500，連鎖5隻，冷卻5秒</div>
              </div>
              <div class="td-base-skill-toggle" data-role="toggle"></div>
            </div>
            <div class="td-base-skill-item" data-skill="heal">
              <div class="td-base-skill-icon">
                <img data-role="icon" src="assets/images/A10.png" alt="回復">
              </div>
              <div class="td-base-skill-info">
                <div class="td-base-skill-name">回復</div>
                <div class="td-base-skill-desc">每5秒回復2HP</div>
              </div>
              <div class="td-base-skill-toggle" data-role="toggle"></div>
            </div>
          </div>
        </div>
      `;
      this.container.appendChild(panel);
      this.basePanel = panel;
      this.baseEls = {
        title: panel.querySelector('[data-role="title"]'),
        health: panel.querySelector('[data-role="health"]'),
        chainLightning: panel.querySelector('[data-skill="chainLightning"]'),
        heal: panel.querySelector('[data-skill="heal"]')
      };

      // 綁定技能切換事件
      if (this.baseEls.chainLightning) {
        this.baseEls.chainLightning.addEventListener('click', () => {
          if (!this.game) return;
          const skill = this.game.baseAutoSkills.chainLightning;
          if (this._isSkillUnlocked('chainLightning')) {
            skill.enabled = !skill.enabled;
            if (this.game.saveBaseAutoSkills) {
              this.game.saveBaseAutoSkills();
            }
            this._updateBasePanel();
          }
        });
      }

      if (this.baseEls.heal) {
        this.baseEls.heal.addEventListener('click', () => {
          if (!this.game) return;
          const skill = this.game.baseAutoSkills.heal;
          if (this._isSkillUnlocked('heal')) {
            skill.enabled = !skill.enabled;
            if (this.game.saveBaseAutoSkills) {
              this.game.saveBaseAutoSkills();
            }
            this._updateBasePanel();
          }
        });
      }
    },

    _isSkillUnlocked(skillName) {
      try {
        if (typeof Achievements !== 'undefined' && Achievements.isUnlocked) {
          return Achievements.isUnlocked('DEFENSE_LV1_CLEAR');
        }
      } catch (_) {}
      return false;
    },

    _updateBasePanel() {
      if (!this.basePanel || !this.game) return;
      const game = this.game;
      const gameState = game.gameState || {};
      
      // 更新生命值
      if (this.baseEls.health) {
        put(this.baseEls.health, `${gameState.baseHealth || 0}/${gameState.maxBaseHealth || 0}`);
      }

      // 更新技能狀態
      const chainLightning = game.baseAutoSkills.chainLightning;
      const heal = game.baseAutoSkills.heal;
      const isUnlocked = this._isSkillUnlocked('chainLightning');

      if (this.baseEls.chainLightning) {
        const toggle = this.baseEls.chainLightning.querySelector('[data-role="toggle"]');
        if (toggle) {
          flip(toggle, 'active', chainLightning.enabled);
        }
        flip(this.baseEls.chainLightning, 'disabled', !isUnlocked);
        if (!isUnlocked) {
          this.baseEls.chainLightning.style.filter = 'grayscale(1)';
        } else {
          this.baseEls.chainLightning.style.filter = '';
        }
      }

      if (this.baseEls.heal) {
        const toggle = this.baseEls.heal.querySelector('[data-role="toggle"]');
        if (toggle) {
          flip(toggle, 'active', heal.enabled);
        }
        flip(this.baseEls.heal, 'disabled', !isUnlocked);
        if (!isUnlocked) {
          this.baseEls.heal.style.filter = 'grayscale(1)';
        } else {
          this.baseEls.heal.style.filter = '';
        }
      }
    },

    _getStartLabel() {
      if (!this.game || !this.game.gameState) return '開始下一波';
      const st = this.game.gameState;
      if (st.isGameOver) return '戰鬥結束';
      if (st.isGameWon) return '勝利完成';
      if (!st.isWaveActive) return '開始下一波';
      if (st.wavePrepTimer > 0) return '跳過準備';
      return '波次進行中';
    },

    _getTowerCost(type) {
      const cfg = this.game.config && this.game.config.TOWERS && this.game.config.TOWERS[type];
      return cfg ? (cfg.cost || 0) : 0;
    },

    update(game) {
      if (!this.game) this.game = game || this.game;
      if (!this.game || !this.game.gameState) return;
      const st = this.game.gameState;

      // 更新 HUD
      if (this.chipEls) {
        if (this.chipEls.gold)   put(this.chipEls.gold, String(Math.max(0, Math.floor(st.gold || 0))));
        if (this.chipEls.wave)   put(this.chipEls.wave, this.game.config.DIFF.endless ? `第${(st.wave || 0) + 1}波` : `${Math.min(this.game.config.GAME.MAX_WAVES, (st.wave || 0) + 1)}/${this.game.config.GAME.MAX_WAVES}`);
        const prepSeconds = Math.max(0, Math.ceil(st.wavePrepTimer || 0));
        // 以前開打後固定顯示 90s，那個數字從來沒在倒數
        const countdownValue = st.isWaveActive
          ? (prepSeconds > 0 ? `${prepSeconds}秒` : '戰鬥中')
          : '待命';
        if (this.chipEls.timer)  put(this.chipEls.timer, countdownValue);
        const remain = this.game.enemyManager ? this.game.enemyManager.getEnemyCount() + (st.isWaveActive ? st.waveSpawnQueue.length : 0) : 0;
        if (this.chipEls.remain) put(this.chipEls.remain, String(remain));
        if (this.chipEls.base)   put(this.chipEls.base, String(Math.max(0, Math.ceil(st.baseHealth))));
      }

      // 更新開始/跳過按鈕
      if (this.startBtn) {
        const label = this._getStartLabel();
        put(this.startBtn, label);
        const disabled = this.game.isGameOver || this.game.isGameWon || label === '波次進行中';
        flip(this.startBtn, 'td-disabled', !!disabled);
      }

      // 更新建造卡片金額與可買狀態
      if (this.buildCards) {
        Object.keys(this.buildCards).forEach(type => {
          const card = this.buildCards[type];
          const priceEl = card.querySelector('[data-role="price"]');
          const cost = this._getTowerCost(type);
          if (priceEl) put(priceEl, String(cost));
          const canAfford = st.gold >= cost;
          flip(card, 'can-afford', canAfford);
          flip(card, 'disabled', !canAfford);
        });
      }

      TDExtraUI.update(this.game);
      // 更新防禦塔資訊面板
      this._updateTowerPanel();
      
      // 更新主堡資訊面板
      this._updateBasePanel();
      
      // 顯示/隱藏主堡面板
      if (this.basePanel) {
        if (this.game.selectedBase) {
          this.basePanel.classList.remove('hidden');
        } else {
          this.basePanel.classList.add('hidden');
        }
      }
    },

    _updateTowerPanel() {
      if (!this.towerPanel || !this.game) return;
      const t = this.game.selectedTower;
      if (!t) {
        this.towerPanel.classList.add('hidden');
        return;
      }
      const cfg = t.config || {};
      const lvl = t.level != null ? (t.level + 1) : 1;
      this.towerPanel.classList.remove('hidden');
      if (this.towerEls.title) put(this.towerEls.title, `${cfg.name || ''}${t.branch ? '・' + t.mod.name : ''}（等級 ${lvl}）`);
      if (this.towerEls.dmg)   put(this.towerEls.dmg, t.type === 'SPEAKER' ? '—' : String(t.damage || 0) + (t.boost ? `　+${Math.round(t.boost * 100)}%` : ''));
      if (this.towerEls.range) put(this.towerEls.range, String(t.range || 0));
      if (this.towerEls.rate)  put(this.towerEls.rate, t.type === 'SPEAKER' ? '—' : `${(1000 / (t.fireRate || 1) * (1 + (t.haste || 0))).toFixed(1)}/秒`);
      const more = [];
      if (t.type === 'SPEAKER') more.push(`旁邊的塔傷害 +${Math.round(t.buff * 100)}%`);
      if (t.splashRadius) more.push(`爆炸範圍 ${t.splashRadius}`);
      if (t.slowEffect) more.push(`速度剩 ${Math.round(t.slowEffect * 100)}%，${(t.slowDuration / 1000).toFixed(1)} 秒`);
      put(this.towerEls.extra, more.join('、') || '單體攻擊');
      this.towerEls.aimRow.style.display = t.type === 'SPEAKER' ? 'none' : '';
      put(this.towerEls.aim, (TDRules.PRIORITY.find(p => p[0] === t.targetPriority) || TDRules.PRIORITY[0])[1]);
      const pick = !!(t.needBranch && t.needBranch());
      this.towerEls.branch.style.display = pick ? '' : 'none';
      this.towerEls.upBtn.style.display = pick ? 'none' : '';
      if (pick) this.towerEls.branch.querySelectorAll('button').forEach(b => {
        const m = cfg.branches[b.dataset.b], html = `<b>${m.name} ${b.dataset.b === 'A' ? 'Z' : 'C'}</b>${m.desc}<br>${t.getUpgradeCost()} 消波塊`;
        if (b._h !== html) { b._h = html; b.innerHTML = html; }
        b.disabled = this.game.gameState.gold < t.getUpgradeCost();
      });

      const upCost = t.getUpgradeCost ? t.getUpgradeCost() : 0;
      if (this.towerEls.upBtn) {
        if (upCost > 0) {
          put(this.towerEls.upBtn, `升級Z\n${upCost}${this.game.config.RESOURCES.RESOURCE_NAME}`);
          flip(this.towerEls.upBtn, 'disabled', this.game.gameState.gold < upCost);
        } else {
          put(this.towerEls.upBtn, '已達最高等級');
          this.towerEls.upBtn.classList.add('disabled');
        }
      }
      const sellPrice = t.getSellPrice ? t.getSellPrice() : 0;
      if (this.towerEls.sellBtn) {
        put(this.towerEls.sellBtn, `出售X\n${sellPrice}${this.game.config.RESOURCES.RESOURCE_NAME}`);
      }
    }
  };

  window.TDDefenseDomUI = TDDefenseDomUI;
})();


