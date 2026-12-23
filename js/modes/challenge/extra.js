// 挑戰模式的附加功能：難度、練習階段、紀錄、魔王階段文字、結算補充。
// 角色特長的數值在 js/config.js 的 challengePerk，怎麼用寫在 docs/ai/CHALLENGE.md。
(function (global) {
  const KEY = 'challenge_record_v1'; // 引繼碼會帶走（save_code.js 的 cr）
  const PHASES = 10;
  const DIFFS = {
    normal: { id: 'normal', name: '一般', color: '#3f7fbf', bullet: 1, hurt: 1, heal: true, lines: ['原本的難度'] },
    hard: { id: 'hard', name: '困難', color: '#b8433f', bullet: 1.2, hurt: 1.25, heal: false, lines: ['子彈飛得快 20%', '被打到多扣 25% 血', '血不會自己慢慢回'], need: 'normal' },
    // guard:false＝保命的天賦（生命、防禦、回血、迴避）不生效。防禦強化滿級一下擋 17，不關掉的話練滿的人站著就能贏
    shura: { id: 'shura', name: '修羅', color: '#8a1f6a', bullet: 1.35, hurt: 1.5, heal: false, guard: false, aim: 1500, lines: ['子彈飛得快 35%', '被打到多扣 50% 血', '血不會自己慢慢回', '魔王一直朝你射紅色五連彈', '生命、防禦、回血、迴避天賦沒有作用'], need: 'hard' }
  };
  const el = (cls, html, tag) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const phone = () => document.documentElement.classList.contains('phone-play');
  const put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };

  function records() { try { const r = JSON.parse(localStorage.getItem(KEY) || '{}'); return isObj(r) ? r : {}; } catch (_) { return {}; } }
  // left＝魔王最少打到剩幾 %，ph＝進過的最後階段（0 起算），won、t＝最快秒數，g＝最多擦彈
  function record(mapId, diff) {
    const o = records()[mapId + '/' + diff], n = (v, d) => Number.isFinite(+v) ? +v : d, r = isObj(o) ? o : {};
    return { left: Math.max(0, Math.min(100, n(r.left, 100))), ph: Math.max(0, Math.min(PHASES - 1, Math.floor(n(r.ph, 0)))), won: !!r.won, t: Math.max(0, n(r.t, 0)), g: Math.max(0, n(r.g, 0)) };
  }
  // 以前打贏過（只有成就、還沒有紀錄）也算過關
  function cleared(mapId, diff) {
    if (record(mapId, diff).won) return true;
    const id = { 'challenge-1': 'CHALLENGE_GALAXY_CLEAR', 'challenge-2': 'CHALLENGE_NEBULA_CLEAR' }[mapId];
    try { return diff === 'normal' && !!id && Achievements.isUnlocked(id); } catch (_) { return false; }
  }
  function best(mapId, diff) {
    const r = record(mapId, diff);
    if (r.won && r.t) return '最快 ' + mmss(r.t);
    if (cleared(mapId, diff)) return '打贏過';
    return r.left < 100 ? '最好打到剩 ' + r.left + '%' : '還沒有紀錄';
  }

  const Extra = {
    DIFFS, records, record, cleared,
    run: { map: 'challenge-1', diff: 'normal', start: 0 },
    perk() { const c = (typeof Game !== 'undefined') ? Game.selectedCharacter : null; return (c && c.challengePerk) || {}; },
    diff() { return DIFFS[this.run.diff] || DIFFS.normal; },
    practice() { return this.run.start > 0; },

    // 進場先選難度，或從打到過的階段開始練
    pick(map, done) {
      const box = el('ch-pick', `<h2>${map.name || ''}</h2><div class="ch-cards"></div><button type="button" class="ch-home">回到大廳</button>`), row = box.querySelector('.ch-cards');
      if (map.selectCardSrc) box.style.backgroundImage = `linear-gradient(rgba(10,14,34,.62),rgba(10,14,34,.62)),url(${map.selectCardSrc})`;
      const go = (diff, start) => { this.closePick(); done({ diff, start }); };
      Object.values(DIFFS).forEach(d => {
        const lock = !!d.need && !cleared(map.id, d.need), top = cleared(map.id, d.id) ? PHASES - 1 : record(map.id, d.id).ph;
        const c = row.appendChild(el('ch-card' + (lock ? ' lock' : ''), `<h3>${d.name}<small>${lock ? '' : best(map.id, d.id)}</small></h3><ul>${d.lines.map(t => `<li>${t}</li>`).join('')}</ul>`));
        c.style.setProperty('--c', d.color);
        const b = c.appendChild(el('ch-go', lock ? `先打贏${DIFFS[d.need].name}才會開` : '從頭開始', 'button')); b.type = 'button'; b.disabled = lock; b.dataset.id = d.id; b.onclick = () => go(d.id, 0);
        if (lock) return;
        c.appendChild(el('ch-tip', top ? '練習：直接從這階段開始' : '練習：打到哪就能從哪開始'));
        const g = c.appendChild(el('ch-phases'));
        for (let i = 1; i < PHASES; i++) { const p = g.appendChild(el('', String(i + 1), 'button')); p.type = 'button'; p.disabled = i > top; p.setAttribute('aria-label', '練習第 ' + (i + 1) + ' 階段'); p.onclick = () => go(d.id, i); }
      });
      box.querySelector('.ch-home').onclick = () => global.ChallengeUI._returnToMenu();
      document.documentElement.classList.add('ch-picking'); // 手機的操作鈕先收起來
      document.getElementById('viewport').appendChild(box);
      this.box = box;
    },
    closePick() { if (this.box) this.box.remove(); this.box = null; document.documentElement.classList.remove('ch-picking'); },

    // 左上：特長。右上：難度、最佳、擦彈
    initHud() {
      const energy = document.getElementById('challenge-energy-bar'), left = energy && energy.parentNode.parentNode, right = document.getElementById('challenge-right');
      let p = document.getElementById('challenge-perk'), i = document.getElementById('challenge-info');
      if (!p && left) { p = left.appendChild(el('ch-perk')); p.id = 'challenge-perk'; }
      if (!i && right) { i = right.appendChild(el('ch-info', '<b></b><span></span><span></span>')); i.id = 'challenge-info'; }
      const t = this.perk().text; put(p, t ? '特長：' + t : '');
      if (!i) return;
      const d = this.diff(); put(i.children[0], this.practice() ? d.name + '・練習' : d.name); i.children[0].style.background = d.color;
      put(i.children[1], this.practice() ? '不算紀錄' : best(this.run.map, this.run.diff));
      this.tick();
    },
    tick() { const i = document.getElementById('challenge-info'); if (i) put(i.children[2], '擦彈 ' + (global.ChallengeUI._graze || 0)); },

    // 修羅：魔王固定朝玩家射紅色五連彈，換階段的空檔不射
    startAim() {
      const ms = this.diff().aim, BS = global.ChallengeBulletSystem; if (!ms) return;
      BS.createEmitter({ rateMs: ms, patternFn: (e, S) => {
        const b = global.CHALLENGE_BOSS, p = global.CHALLENGE_PLAYER; if (!b || !b.alive || !p || b._pendingNextPhase != null) return;
        const a = Math.atan2(p.y - b.y, p.x - b.x);
        for (let i = -2; i <= 2; i++) S.addBullet(b.x, b.y, Math.cos(a + i * .22) * 3.6, Math.sin(a + i * .22) * 3.6, 7000, 9, '#ff3030');
      } });
    },

    // 魔王血條上的十格刻度和文字。四隻魔王共用
    drawLabel(c, boss, cx, x, y, w, h) {
      c.fillStyle = 'rgba(20,20,34,.55)';
      for (let i = 1; i < PHASES; i++) c.fillRect(Math.round(x + w * i / PHASES) - 1, y, 2, h);
      const m = /「(.+?)」/.exec((this.mapCfg && this.mapCfg.selectDesc) || ''), pct = Math.ceil(boss.health / boss.maxHealth * 100), next = boss._pendingNextPhase;
      const t = (m ? m[1] + '　' : '') + (next > 0 ? `準備進入第 ${next + 1} 階段` : `第 ${Math.max(0, boss.phase) + 1}／${PHASES} 階段`) + `　剩 ${pct}%`, s = phone() ? 24 : 16;
      c.font = `700 ${s}px "Microsoft JhengHei", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,10,26,.85)'; c.fillStyle = '#fff';
      c.strokeText(t, cx, y + h + s + 4); c.fillText(t, cx, y + h + s + 4);
    },

    // 一場結束（victory／failure／leave）。練習不寫紀錄
    finish(type, boss) {
      if (this.done || !boss) return; this.done = true;
      const R = this.run, d = this.diff(), sec = global.ChallengeUI.getElapsedSeconds(), won = type === 'victory', left = won ? 0 : Math.max(1, Math.ceil(boss.health / boss.maxHealth * 100)), ph = won ? PHASES - 1 : Math.max(0, boss.phase), g = global.ChallengeUI._graze || 0;
      const old = record(R.map, R.diff), was = best(R.map, R.diff);
      this.last = { won, left, ph, g, was, d, up: false };
      if (this.practice()) return;
      this.last.up = won ? (!old.t || sec < old.t) : (!old.won && left < old.left);
      const all = records();
      all[R.map + '/' + R.diff] = { left: Math.min(old.left, left), ph: Math.max(old.ph, ph), won: old.won || won, t: won ? (old.t ? Math.min(old.t, sec) : sec) : old.t, g: Math.max(old.g, g) };
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) { }
    },

    // 結算畫面多一塊：剩幾 %、最佳、再來一次。畫面跟生存共用，離開時要拿掉
    showResult(screen) {
      this.clearResult(); const L = this.last, host = screen && screen.querySelector('.game-over-summary-content, .victory-summary-content'); if (!L || !host) return;
      const P = this.practice(), line = P ? `${L.d.name}・從第 ${this.run.start + 1} 階段練習，不算紀錄` : L.up ? '新紀錄！　之前：' + L.was : L.d.name + '　最佳：' + best(this.run.map, this.run.diff);
      const e = el('ch-result', `<strong>${L.won ? (P ? '練習完成！' : L.d.name + '難度過關！') : `魔王剩 ${L.left}%（第 ${L.ph + 1} 階段）`}</strong><p>${line}</p><p>擦彈 ${L.g} 次</p><div></div>`); e.id = 'challenge-result';
      const open = Object.values(DIFFS).find(d => d.need === this.run.diff);
      if (L.won && !P && open && !/^(最快|打贏過)/.test(L.was)) e.insertBefore(el('', `開放「${open.name}」難度了`, 'p'), e.lastChild);
      const btn = (t, f, c) => { const b = e.lastChild.appendChild(el('mode-menu-btn' + (c || ''), t, 'button')); b.type = 'button'; b.onclick = (ev) => { ev.stopPropagation(); f(); }; };
      btn('再來一次', () => this.again(true), ' is-go'); btn('換難度或階段', () => this.again(false)); btn('回到大廳', () => global.ChallengeUI._returnToMenu());
      screen.classList.add('ch-settle'); host.appendChild(e);
    },
    clearResult() { const e = document.getElementById('challenge-result'); if (e) e.remove(); document.querySelectorAll('.ch-settle').forEach(s => s.classList.remove('ch-settle')); },
    again(same) {
      global.ChallengeUI._dropVideoEnd();
      const p = { selectedCharacter: Game.selectedCharacter, selectedMap: this.mapCfg }; if (same) { p.challengeDifficulty = this.run.diff; p.challengeStart = this.run.start; }
      global.GameModeManager.start('challenge', p);
    }
  };
  global.ChallengeExtra = Extra;
})(window);
