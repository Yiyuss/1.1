// 闖關的 ESC 選單：音量、操作說明、重來、選關、回大廳。遊戲中的血量等資訊在 stage_game.js。
// 選單外殼由 js/content/mode_hud.js 產生（#stage-menu），這裡只改闖關自己的那一份。
(function () {
    const $ = s => document.querySelector(s);
    const put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
    const vol = v => Math.max(0, Math.min(1, parseFloat(v) || 0));
    const StageUI = {
        init(ctx, cb) {
            this.cb = cb || {}; const m = $('#stage-menu'); if (!m) return; m.classList.add('hidden'); m.style.display = '';
            put(m.querySelector('.skills-title'), '闖關選單');
            [['music', 'setMusicVolume', 'musicVolume'], ['sound', 'setSoundVolume', 'soundVolume']].forEach(([k, fn, now]) => {
                const i = $('#stage-' + k + '-volume'), t = $('#stage-' + k + '-volume-text'), show = () => put(t, Math.round(vol(i.value) * 100) + '%'); if (!i) return;
                i.value = AudioManager[now]; show(); ctx.events.on(i, 'input', () => { AudioManager[fn](vol(i.value)); show(); });
            });
            const phone = document.documentElement.classList.contains('phone-play');
            put(m.querySelector('.talents-title'), '操作方式');
            $('#stage-talents-list').innerHTML = (phone ? ['左下 ◀ ▶ 走路', '「跳」按久跳更高', '「招式」放角色招式', '站在馬桶前按「坐下」沖到別的地方'] : ['← → 或 A D 走路', '空白鍵、W 或 ↑ 跳，按久跳更高', 'X、J 或 Shift 放招式', '↓ 或 S 坐馬桶，沖到別的地方', 'R 整關重來']).concat('天賦在這個模式沒有作用，靠的是跳躍和招式').map(t => `<li>${t}</li>`).join('');
            let row = $('#stage-menu-btns'); if (row) row.remove(); row = document.createElement('div'); row.id = 'stage-menu-btns'; row.style.cssText = 'display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap';
            [['繼續', () => 0], ['整關重來', () => this.cb.onRestart()], ['選關卡', () => this.cb.onPick()], ['回到大廳', () => this.cb.onHome()]].forEach(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sg-btn'; b.textContent = t; b.style.cssText = 'font-size:16px;padding:10px 18px'; b.onclick = () => { this.closeMenu(); f(); }; row.appendChild(b); });
            m.appendChild(row);
            ctx.events.on(document, 'keydown', e => { if (e.key !== 'Escape') return; e.preventDefault(); if (m.classList.contains('hidden')) this.openMenu(); else this.closeMenu(); }, { capture: true });
            // 切走就暫停，不然回來人已經倒了。音樂由 js/audio.js 的 AudioResume 接回去
            const away = () => { if (this.cb.playing && this.cb.playing()) this.openMenu(); };
            ctx.events.on(document, 'visibilitychange', () => { if (document.hidden) away(); }); ctx.events.on(window, 'blur', away);
        },
        openMenu() { const m = $('#stage-menu'); if (!m || !m.classList.contains('hidden')) return; m.classList.remove('hidden'); try { AudioManager.playSound('button_click'); } catch (_) { } if (this.cb.onPauseChange) this.cb.onPauseChange(true); },
        closeMenu() { const m = $('#stage-menu'); if (!m || m.classList.contains('hidden')) return; m.classList.add('hidden'); try { AudioManager.playSound('button_click'); } catch (_) { } if (this.cb.onPauseChange) this.cb.onPauseChange(false); },
        dispose() { const m = $('#stage-menu'); if (m) { m.classList.add('hidden'); } this.cb = {}; }
    };
    window.StageUI = StageUI;
})();
