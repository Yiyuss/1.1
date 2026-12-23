// 防禦模式的附加畫面：開場選難度、下一波預告、小地圖、大魔王血條、提示文字、2 倍速按鈕。
// 都放在 #td-dom-ui 裡，離開模式時整塊拿掉。
(function () {
    const R = window.TDRules, A = window.TDArt, C = TD_CONFIG;
    const el = (cls, html, tag) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const flip = (e, hide) => { if (e.classList.contains('hidden') !== hide) e.classList.toggle('hidden', hide); };
    const PIC = { ZOMBIE: 'zombie.png', FAST_ZOMBIE: 'zombie2.png', TANK_ZOMBIE: 'zombie3.png', BOSS_ZOMBIE: 'mini_boss.png' };
    const RING = { ZOMBIE: '#a98fd0', FAST_ZOMBIE: '#eab13a', TANK_ZOMBIE: '#9fb0c8', BOSS_ZOMBIE: '#d8503f' };
    const face = t => PIC[t] ? `<i class="tx-face" style="border-color:${RING[t]};background-image:url(assets/images/${PIC[t]})"></i>` : `<i class="tx-face tx-art" style="background-image:url(${A.url(t)})"></i>`;

    const CSS = `
    #td-dom-ui .tx-face{display:inline-block;width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-sizing:border-box;background:#f6ead8 center/cover no-repeat;flex:0 0 auto}
    #td-dom-ui .tx-face.tx-art{border:0;border-radius:0;background-color:transparent;background-size:contain;image-rendering:pixelated}
    .tx-next{position:absolute;left:12px;top:108px;width:226px;padding:8px 10px;border-radius:10px;background:rgba(27,24,40,.86);color:#f3eefc;font-size:13px;line-height:1.35;box-shadow:0 3px 8px rgba(0,0,0,.35)}
    .tx-next.hidden,.tx-king.hidden{display:none}
    .tx-next b{font-size:15px}
    .tx-row{display:flex;align-items:center;gap:7px;margin-top:4px}
    .tx-row span{flex:1;min-width:0}.tx-row small{display:block;color:#bdb2d6;font-size:11px}
    .tx-row em{font-style:normal;font-weight:700}
    .tx-af{margin-top:6px;padding:4px 7px;border-radius:7px;color:#2b2140;font-weight:700;font-size:12px}
    .tx-map{position:absolute;left:12px;bottom:12px;width:176px;height:99px;border-radius:8px;border:2px solid rgba(255,255,255,.75);box-shadow:0 3px 8px rgba(0,0,0,.4);background:#333}
    @media (max-width:760px){html.phone-play .tx-map{display:none}} /* 窄手機的暫停鈕會蓋到 */
    .tx-diff{position:absolute;right:218px;top:63px;padding:3px 10px;border-radius:12px;color:#fff;font-weight:700;font-size:13px;box-shadow:0 2px 4px rgba(0,0,0,.35)}
    .tx-speed{position:absolute;right:110px;top:58px;height:34px;min-width:98px;border-radius:8px;border:2px solid rgba(255,255,255,.6);background:rgba(27,24,40,.86);color:#fff;font-weight:700;font-size:15px;cursor:pointer;pointer-events:auto}
    .tx-speed.on{background:#e08a2e}
    .tx-king{position:absolute;left:50%;top:64px;transform:translateX(-50%);width:420px;color:#fff;text-align:center;font-weight:700;font-size:15px;text-shadow:0 1px 3px #000}
    .tx-king div{height:14px;border-radius:7px;background:rgba(20,14,26,.8);border:2px solid #ffd84d;overflow:hidden;margin-top:3px}
    .tx-king i{display:block;height:100%;background:linear-gradient(180deg,#ff7a8c,#c42d4a)}
    .tx-say{position:absolute;left:50%;top:112px;transform:translateX(-50%);text-align:center;color:#fff;font-weight:700;font-size:18px;text-shadow:0 0 4px #000,0 1px 3px #000;white-space:nowrap}
    .tx-pick{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#1c1628 center/cover no-repeat;pointer-events:auto;font-family:"Microsoft JhengHei",system-ui,sans-serif;color:#fff}
    .tx-pick h2{margin:0;font-size:28px;text-shadow:0 2px 4px rgba(0,0,0,.5)}
    .tx-cards{display:flex;gap:14px}
    .tx-perk{display:flex;align-items:center;gap:12px;max-width:760px;padding:8px 18px 8px 10px;border-radius:14px;background:rgba(27,24,40,.88);font-size:16px;line-height:1.45}.tx-perk img{width:56px;height:56px;object-fit:contain}.tx-perk b{display:block;color:#ffe08a}
    .tx-card{width:252px;min-height:250px;padding:0 0 12px;border-radius:14px;border:3px solid var(--c);background:#fffaf2;color:#3f3148;cursor:pointer;text-align:left;font:inherit;display:flex;flex-direction:column;overflow:hidden}
    .tx-card:hover,.tx-card:focus-visible{transform:translateY(-4px);box-shadow:0 8px 18px rgba(0,0,0,.4);outline:none}
    .tx-card h3{margin:0;padding:10px 14px;background:var(--c);color:#fff;font-size:22px}
    .tx-card ul{margin:10px 14px;padding:0 0 0 16px;font-size:14px;line-height:1.6;flex:1}
    .tx-card p{margin:0 14px;padding-top:8px;border-top:1px solid #e4d8c6;font-size:13px;color:#7c6a86}
    `;

    // 開場選難度。選完才開始計時
    function pick(root, mapId, done) {
        style(); const m = R.MAPS[mapId] || R.MAPS['defense-1'], rec = R.records(), box = el('tx-pick', `<h2>${m.name}　選擇難度</h2><div class="tx-cards"></div>`), row = box.lastChild, sc = (typeof Game !== 'undefined' && Game.selectedCharacter) || null;
        if (sc && sc.defensePerk) box.appendChild(el('tx-perk', `<img src="assets/images/${sc.hudImageKey}.png" alt=""><span><b>${sc.name}的特長</b>${sc.defensePerk.text}</span>`)); box.style.backgroundImage = `linear-gradient(rgba(24,18,38,.55),rgba(24,18,38,.55)),url(assets/images/${m.pic})`;
        Object.values(R.DIFFS).forEach(d => {
            const r = rec[m.id + '/' + d.id], b = el('tx-card', `<h3>${d.name}</h3><ul>${d.lines.map(x => `<li>${x}</li>`).join('')}</ul><p>${r && r.wave ? `最佳紀錄：第 ${+r.wave} 波${r.won ? '（已通關）' : ''}` : '還沒有紀錄'}</p>`, 'button');
            b.type = 'button'; b.dataset.id = d.id; b.style.setProperty('--c', d.color); b.onclick = () => { box.remove(); done(d.id); }; row.appendChild(b);
        });
        root.appendChild(box); return box;
    }
    function style() { if (document.getElementById('td-extra-style')) return; const s = el('', CSS, 'style'); s.id = 'td-extra-style'; document.head.appendChild(s); }

    const UI = {
        pick,
        init(game, root) {
            style(); this.game = game; this.wave = -1; this.said = ''; const D = game.config.DIFF;
            this.next = root.appendChild(el('tx-next hidden')); this.map = root.appendChild(el('tx-map', null, 'canvas')); this.map.width = 176; this.map.height = 99;
            this.king = root.appendChild(el('tx-king hidden', '<span></span><div><i></i></div>')); this.say = root.appendChild(el('tx-say'));
            const d = root.appendChild(el('tx-diff', D.name)); d.style.background = D.color;
            this.speed = root.appendChild(el('tx-speed', '1 倍速 F', 'button')); this.speed.type = 'button'; this.speed.onclick = () => { game.toggleSpeed(); this.speed.blur(); };
            const s = document.createElement('canvas'); s.width = 176; s.height = 99; const g = s.getContext('2d'); g.drawImage(A.ground(game.map, game.config), 0, 0, 176, 99); g.fillStyle = 'rgba(190,70,90,.55)'; game.map.path.forEach(c => g.fillRect(c.col * 80 / 21.82, c.row * 80 / 21.82, 3.7, 3.7)); this.bg = s; this.at = 0;
        },
        update(game) {
            if (!this.next || game !== this.game) return; const st = game.gameState, prep = st.isWaveActive && st.wavePrepTimer > 0;
            flip(this.next, !prep);
            if (prep && this.wave !== st.wave) { this.wave = st.wave; this.next.innerHTML = this.forecast(st.getWave(st.wave), st.wave, game); }
            const sp = game.speedMul === 2 ? '2 倍速 F' : '1 倍速 F'; if (this.speed.textContent !== sp) { this.speed.textContent = sp; this.speed.classList.toggle('on', game.speedMul === 2); }
            const k = game.enemyManager.enemies.find(e => e.isKing); flip(this.king, !k); if (k) { this.king.firstChild.textContent = k.enemyConfig.name; this.king.lastChild.firstChild.style.width = Math.max(0, k.hp / k.maxHp * 100) + '%'; }
            const now = Date.now(); game.notices = game.notices.filter(n => now - n.t < 2600); const t = game.notices.map(n => n.text).join('\n'); if (t !== this.said) { this.said = t; this.say.textContent = t; this.say.style.whiteSpace = 'pre'; }
            if (now - this.at > 200) { this.at = now; this.mini(game); }
        },
        forecast(w, i, game) {
            const tip = t => C.ENEMIES[t].tip ? `<small>${C.ENEMIES[t].tip}</small>` : '';
            return `<b>下一波：第 ${i + 1} 波</b>${w.affix ? `<div class="tx-af" style="background:${w.affix.color}">變異波「${w.affix.name}」：${w.affix.desc}</div>` : ''}${w.king ? `<div class="tx-row">${face(w.king)}<span>${C.ENEMIES[w.king].name}${tip(w.king)}</span><em>大魔王</em></div>` : ''}${w.enemies.filter(e => e.count > 0).map(e => `<div class="tx-row">${face(e.type)}<span>${C.ENEMIES[e.type].name}${tip(e.type)}</span><em>×${e.count}</em></div>`).join('')}`;
        },
        mini(game) {
            const g = this.map.getContext('2d'), k = 1 / 21.82, dot = (x, y, r, c) => { g.fillStyle = c; g.fillRect(x * k - r, y * k - r, r * 2, r * 2); };
            g.drawImage(this.bg, 0, 0); game.towerManager.towers.forEach(t => dot(t.x, t.y, 1.5, '#2f6fd6')); game.enemyManager.enemies.forEach(e => dot(e.x, e.y, e.isKing ? 4 : 1.2, e.isKing ? '#ffd400' : '#e0203a'));
            dot(game.config.BASE.X, game.config.BASE.Y, 4, '#ff6fa5'); dot(game.player.x, game.player.y, 2, '#fff'); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.strokeRect(game.camera.x * k + .5, game.camera.y * k + .5, game.canvas.width * k, game.canvas.height * k);
        },
        dispose() { this.game = this.next = null; }
    };
    window.TDExtraUI = UI;
})();
