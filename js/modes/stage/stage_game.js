// 闖關主流程：選關、畫面、按鍵、音效、過關結算、紀錄。規則在 stage_core.js，關卡在 stage_levels.js，美術在 stage_art.js。
// 紀錄存在自己的鍵 stage_record_v1，主體引繼碼會一起帶走（save_code.js 的 sr）。
(function () {
    const C = window.StageCore, A = window.StageArt, L = window.StageLevels, T = C.T, W = 1280, H = 720, CH = 10 * T;
    const KEY = 'stage_record_v1', STAR_COIN = 100;
    const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const put = (e, t) => { t = String(t); if (e && e._t !== t) { e._t = t; e.textContent = t; } }; // 有變才寫
    const flip = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); };
    const snd = n => { try { AudioManager.playSound(n); } catch (_) { } };
    const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');

    const rec = {
        all() { try { const r = JSON.parse(localStorage.getItem(KEY) || '{}'); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; } catch (_) { return {}; } },
        of(id) { const r = this.all()[id]; return r && Array.isArray(r.s) ? r : { s: [0, 0, 0], t: 0, p: [0, 0, 0] }; },
        save(id, stars, t, papers) {
            const all = this.all(), o = this.of(id); let fresh = 0; const p = (o.p || [0, 0, 0]).map((v, i) => v || papers[i] ? 1 : 0);
            stars[1] = stars[1] || p.every(Boolean) ? 1 : 0; const s = o.s.map((v, i) => { if (!v && stars[i]) fresh++; return v || stars[i] ? 1 : 0; });
            const best = !o.t || t < o.t; all[id] = { s, t: best ? +t.toFixed(1) : o.t, p }; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) { }
            return { fresh, best };
        }
    };
    const world = l => +l.id[0], WORLD = { 1: '馬桶王國', 2: '泡湯王國' };
    const opened = i => i === 0 || !!rec.of(L[i - 1].id).s[0];

    // 角色圖。沒有朝右專用圖的就左右翻
    const look = sc => { const k = (sc && sc.spriteImageKey) || 'player', src = q => CharacterAssets.srcForKey(q, { forceGuess: true }); return { src: src(k), right: sc && sc.faceRightImageKey ? src(sc.faceRightImageKey) : null, h: k === 'player4' || k === 'player5' ? 78 : k === 'player8' ? 64 : 70 }; };
    const unlocked = () => { let a = []; try { a = JSON.parse(localStorage.getItem('unlocked_characters') || '[]'); } catch (_) { } return new Set(['margaret'].concat(Array.isArray(a) ? a : [])); };

    const G = {
        start(ctx) {
            this.ctx = ctx; this.cv = ctx.dom.canvas; this.g2 = this.cv.getContext('2d'); this.keys = {}; this.g = null; this.paused = false; this.acc = 0; this.last = performance.now(); this.back = {}; A.sprites();
            this.sprites = window.createGifOverlay('stage-gif-overlay-'); this.sprites.clearAll(); this.ui(); this.pick();
            const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyX: 'skill', KeyJ: 'skill', ShiftLeft: 'skill', ShiftRight: 'skill' };
            ctx.events.on(document, 'keydown', e => { const k = map[e.code]; if (!this.g) return; if (k) { this.keys[k] = true; e.preventDefault(); } else if (e.code === 'KeyR' && !e.repeat && !this.paused && !this.done) this.play(this.index); }, { capture: true });
            ctx.events.on(document, 'keyup', e => { const k = map[e.code]; if (k) this.keys[k] = false; }, { capture: true });
            ctx.events.on(window, 'blur', () => { this.keys = {}; });
            const loop = ts => { this.frame(ts); ctx.timers.requestAnimationFrame(loop); }; ctx.timers.requestAnimationFrame(loop);
        },
        stop() { document.getElementById('game-screen').classList.remove('stage-on'); if (this.sprites) this.sprites.clearAll(); ['stage-dom', 'stage-pad'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); this.g = null; this.chunks = null; this.back = {}; },
        pause(p) { this.paused = p; this.keys = {}; this.last = performance.now(); },

        // ===== 網頁介面 =====
        ui() {
            this.w = Game.selectedMap && Game.selectedMap.id === 'stage-2' ? 2 : 1;
            ['stage-dom', 'stage-pad'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
            if (!document.getElementById('stage-style')) { const s = el('style', '', CSS); s.id = 'stage-style'; document.head.appendChild(s); }
            const r = this.root = el('div'); r.id = 'stage-dom'; document.getElementById('viewport').appendChild(r);
            this.hud = r.appendChild(el('div', 'sg-hud hidden', '<div class="sg-l"><img alt=""><div><div class="sg-hearts"></div><div class="sg-skill"><i></i><span></span></div></div></div><div class="sg-c"><b></b><span class="sg-gp"></span></div><div class="sg-r"><span><img src="assets/images/muffin.png" alt="鬆餅"><b></b></span><span class="sg-t"></span></div>'));
            const q = s => this.hud.querySelector(s); this.h = { face: q('.sg-l img'), hearts: q('.sg-hearts'), bar: q('.sg-skill i'), skill: q('.sg-skill span'), name: q('.sg-c b'), gp: q('.sg-gp'), m: q('.sg-r b'), t: q('.sg-t') };
            this.king = r.appendChild(el('div', 'sg-king hidden', '<span></span><div><i></i></div>')); this.say = r.appendChild(el('div', 'sg-say hidden')); this.panel = r.appendChild(el('div', 'sg-panel hidden'));
            if (window.isPhonePlayDevice && window.isPhonePlayDevice()) {
                const pad = this.pad = el('div', 'hidden'); pad.id = 'stage-pad'; document.getElementById('game-screen').appendChild(pad);
                for (const [k, t] of [['left', '◀'], ['right', '▶'], ['down', '坐下'], ['skill', '招式'], ['jump', '跳']]) { const b = pad.appendChild(el('button', 'sp-' + k, t)); b.type = 'button'; const set = v => e => { if (e.cancelable) e.preventDefault(); this.keys[k] = v; flip(b, 'on', v); }; b.addEventListener('touchstart', set(true), { passive: false }); b.addEventListener('touchend', set(false)); b.addEventListener('touchcancel', set(false)); }
            } else this.pad = null;
            document.getElementById('stage-left').style.display = document.getElementById('stage-right').style.display = 'none';
        },
        // 手機按鈕出現時，暫停鈕讓位到左上
        padOn(v) { if (!this.pad) return; flip(this.pad, 'hidden', !v); flip(document.getElementById('game-screen'), 'stage-on', v); this.pad.querySelectorAll('.on').forEach(b => b.classList.remove('on')); },
        sc() { return Game.selectedCharacter || CONFIG.CHARACTERS[0]; },
        // 選關畫面：換角色、五個關卡、星星
        pick() {
            this.g = null; this.sprites.hideAll(); flip(this.hud, 'hidden', true); flip(this.king, 'hidden', true); flip(this.say, 'hidden', true); this.padOn(false); this.music('stage_select');
            const p = this.panel; p.className = 'sg-panel sg-pick'; const sc = this.sc(), c = C.CHARS[sc.id] || C.CHARS.margaret, un = unlocked(), list = L.filter(l => world(l) === this.w), n = list.reduce((a, l) => a + rec.of(l.id).s.reduce((x, y) => x + y, 0), 0);
            p.innerHTML = `<h2>${Object.keys(WORLD).map(w => `<button type="button" class="sg-w${+w === this.w ? ' on' : ''}" data-w="${w}">LV${w}　${WORLD[w]}</button>`).join('')}<small>★ ${n} / ${list.length * 3}</small></h2><div class="sg-chars"></div><div class="sg-who"><img src="assets/images/${sc.hudImageKey}.png" alt=""><div><b>${sc.name}</b><span>${'♥'.repeat(c.hearts)}　${c.feat}</span><p><em>${c.name}</em>${c.tip}</p></div></div><div class="sg-lv"></div><button type="button" class="sg-btn sg-home">回到大廳</button>`;
            const row = p.querySelector('.sg-chars'); CONFIG.CHARACTERS.forEach(o => { const ok = un.has(o.id), b = row.appendChild(el('button', (o.id === sc.id ? 'on' : '') + (ok ? '' : ' lock'), `<img src="${o.selectCardSrc}" alt="${o.name}">`)); b.type = 'button'; b.title = o.name + (ok ? '' : '（還沒解鎖）'); b.disabled = !ok; b.onclick = () => { Game.selectedCharacter = o; snd('button_click2'); this.pick(); }; });
            p.querySelectorAll('.sg-w').forEach(b => b.onclick = () => { this.w = +b.dataset.w; snd('button_click2'); this.pick(); });
            const lv = p.querySelector('.sg-lv'); L.forEach((l, i) => { if (world(l) !== this.w) return; const ok = opened(i), r = rec.of(l.id), th = A.THEME[l.theme], b = lv.appendChild(el('button', ok ? '' : 'lock', `<i style="background:linear-gradient(${th.sky[0]},${th.sky[1]} 62%,${th.top} 62%,${th.top} 70%,${th.body} 70%)"><img src="assets/images/${l.arena ? 'BOX' : 'S2'}.png" alt=""></i><b>${l.id}</b><span>${l.name}</span><u>${r.s.map(v => v ? '★' : '☆').join('')}</u><small>${!ok ? '先過 ' + L[i - 1].id : r.t ? '最快 ' + mmss(r.t) : '還沒過關'}</small>`)); b.type = 'button'; b.disabled = !ok; b.dataset.i = i; b.onclick = () => { snd('button_click'); this.play(i); }; });
            p.querySelector('.sg-home').onclick = () => this.home();
        },
        home() {
            snd('button_click'); try { document.getElementById('game-screen').classList.add('hidden'); document.getElementById('start-screen').classList.remove('hidden'); window.GameModeManager.stop(); if (typeof AudioScene !== 'undefined' && AudioScene.enterMenu) AudioScene.enterMenu(); else AudioManager.playMusic('menu_music'); } catch (e) { console.error('闖關回大廳失敗', e); }
        },
        // 1-1、1-3 一首，1-2、1-4 一首；魔王關先放一般的，魔王出現才換
        tune(lv) { return L.indexOf(lv) % 2 ? 'stage_bgm2' : 'stage_bgm1'; },
        music(n) { if (this.song === n) return; this.song = n; try { this.ctx.audio.stopAllMusic(); this.ctx.audio.unmuteAndPlay(n, { loop: true }); } catch (_) { } },
        play(i) {
            const lv = L[i], sc = this.sc(); this.index = i; this.w = world(lv); this.g = C.create(lv, sc.id); this.done = false; this.keys = {}; this.acc = 0; this.last = performance.now(); this.fx = []; this.pops = []; this.chunks = {}; this.camX = 0; this.blink = 0;
            this.th = A.THEME[lv.theme]; this.back[lv.theme] = this.back[lv.theme] || A.backs(lv.theme); this.me = look(sc);
            // 魔王跟自己選的角色一樣就換一位
            const [one, two, title] = lv.boss === 'bath' ? ['rokurost', 'elondier', '泡湯大魔王　'] : ['lilylinglan', 'cygnus', '馬桶大魔王　'], bs = CONFIG.CHARACTERS.find(c => c.id === (sc.id === one ? two : one)); this.boss = Object.assign(look(bs), { name: title + bs.name });
            this.panel.className = 'sg-panel hidden'; this.panel.innerHTML = ''; flip(this.hud, 'hidden', false); flip(this.king, 'hidden', true); this.padOn(true);
            this.h.face.src = 'assets/images/' + sc.hudImageKey + '.png'; put(this.h.name, lv.id + '　' + lv.name); this.music(this.tune(lv)); this.tell(lv.name, 1.6);
        },
        tell(t, sec) { put(this.say, t); this.sayT = sec; flip(this.say, 'hidden', false); },
        clear() {
            const g = this.g, lv = g.level, t = g.time, stars = [1, g.got.every(Boolean) || lv.arena && g.deaths === 0 ? 1 : 0, t <= lv.par ? 1 : 0], r = rec.save(lv.id, stars, t, g.got), all = rec.of(lv.id).s; this.done = true; if (r.fresh) try { Game.addCoins(r.fresh * STAR_COIN); } catch (_) { }
            flip(this.king, 'hidden', true); this.padOn(false); snd('achievements');
            const next = this.index + 1 < L.length, p = this.panel; p.className = 'sg-panel sg-end';
            p.innerHTML = `<div><h2>${lv.id} 過關！</h2><ul>${[['坐上金馬桶', stars[0]], [lv.arena ? '一次都沒倒下' : '三捲金衛生紙都找到', all[1]], ['在 ' + mmss(lv.par) + ' 內過關', all[2]]].map(a => `<li class="${a[1] ? 'on' : ''}"><i>★</i>${a[0]}</li>`).join('')}</ul><p>時間 ${mmss(t)}${r.best ? '（新紀錄）' : ''}　鬆餅 ${g.muffins}　倒下 ${g.deaths} 次${r.fresh ? `<br>新星星 ${r.fresh} 顆，金幣 +${r.fresh * STAR_COIN}` : ''}</p>${next && world(L[this.index + 1]) === this.w ? '' : `<p>LV${this.w} 全部過關！${next ? '下一站：' + WORLD[this.w + 1] : '謝謝你陪大家玩到這裡！'}</p>`}<div class="sg-row">${next ? '<button type="button" class="sg-btn go" data-a="next">下一關</button>' : ''}<button type="button" class="sg-btn" data-a="again">再玩一次</button><button type="button" class="sg-btn" data-a="pick">選關卡</button></div></div>`;
            p.querySelectorAll('button').forEach(b => b.onclick = () => { snd('button_click'); b.dataset.a === 'pick' ? this.pick() : this.play(this.index + (b.dataset.a === 'next' ? 1 : 0)); });
        },

        // ===== 每一格 =====
        frame(ts) {
            const now = performance.now(), dt = Math.min(.1, Math.max(0, (now - this.last) / 1000)); this.last = now; const g = this.g; if (!g) { this.g2.fillStyle = '#20304a'; this.g2.fillRect(0, 0, W, H); return; }
            const portrait = this.pad && window.innerHeight > window.innerWidth;
            if (!this.paused && !portrait) {
                this.acc += dt; let n = 0; while (this.acc >= C.DT && n++ < 6) { this.acc -= C.DT; C.step(g, this.keys); this.events(g); } if (n > 6) this.acc = 0;
                if (this.sayT > 0 && (this.sayT -= dt) <= 0) flip(this.say, 'hidden', true);
                for (const f of this.fx) { f.t += dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.g) f.vy += f.g * dt; } this.fx = this.fx.filter(f => f.t < f.l);
                if (g.state === 'clear' && !this.done && g.clearT == null) g.clearT = 1.1; if (g.clearT != null && !this.done && (g.clearT -= dt) <= 0) this.clear();
            }
            this.draw(g); this.hudUpdate(g);
        },
        events(g) {
            const puff = (x, y, c, n, v) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(); this.fx.push({ k: 'dot', x, y, vx: Math.cos(a) * v * (.5 + Math.random() * .6), vy: Math.sin(a) * v * (.5 + Math.random() * .6), t: 0, l: .45, r: 4 + Math.random() * 5, c }); } };
            for (const e of g.ev) {
                const k = e.k;
                if (k === 'swim') { snd('ICE'); puff(e.x, e.y, '#d8f4ff', 10, 150); continue; } if (k === 'stroke') { puff(e.x, e.y, 'rgba(230,250,255,.9)', 5, 70); continue; }
                if (k === 'jump' || k === 'air') { snd('dagger_shoot'); if (k === 'air') puff(g.p.x + 15, g.p.y + 42, '#fff', 8, 120); } else if (k === 'muffin') { snd('collect_exp'); this.fx.push({ k: 'txt', s: '+1', x: e.x, y: e.y, vy: -60, t: 0, l: .5, c: '#fff3b0' }); }
                else if (k === 'kill') { snd('enemy_death'); puff(e.x, e.y, '#fff', 9, 170); const s = A.sprites()[e.foe]; if (s) this.fx.push({ k: 'img', i: s[0], x: e.x, y: e.y, vy: -320, vx: 60, g: 1500, t: 0, l: .8 }); }
                else if (k === 'brick') { snd('bo'); for (let i = 0; i < 4; i++) this.fx.push({ k: 'bit', x: e.x + (i % 2 ? 12 : -12), y: e.y + (i > 1 ? 12 : -12), vx: i % 2 ? 130 : -130, vy: i > 1 ? -260 : -430, g: 1500, t: 0, l: .8 }); }
                else if (k === 'box') { snd('button_click2'); this.pops.push({ x: Math.floor(e.x / T), y: e.y / T, t: 0 }); } else if (k === 'paper') { snd('level_up2'); puff(e.x, e.y, '#ffd54a', 14, 210); this.tell(`金衛生紙 ${g.papers} / 3`, 1.4); }
                else if (k === 'item') { snd('level_up2'); this.tell({ heart: '愛心 +1', bubble: '泡泡護身：擋一次傷害', soap: '香皂時間：7 秒無敵！' }[e.it], 1.4); } else if (k === 'heal') this.tell('收集 50 個鬆餅，愛心 +1', 1.4);
                else if (k === 'hurt') { snd('bo'); this.sprites.flash('me', { durationMs: 160 }); } else if (k === 'pop') { snd('ice2'); puff(g.p.x + 15, g.p.y + 20, '#a9e2ff', 14, 200); } else if (k === 'die') { snd('Explosion'); puff(g.p.x + 15, Math.min(H - 30, g.p.y + 20), '#ff8fa5', 16, 240); }
                else if (k === 'spring' || k === 'quack') { snd('invincible_activate'); if (k === 'quack') this.fx.push({ k: 'txt', s: '呱！', x: e.x, y: e.y - 10, vy: -60, t: 0, l: .7, c: '#ffe45c' }); } else if (k === 'check') { snd('level_up'); this.tell('存檔點', 1); } else if (k === 'flush') { snd('ICE'); puff(e.x, e.y, '#6bc4ff', 14, 190); } else if (k === 'warpout') puff(g.p.x + 15, g.p.y + 30, '#6bc4ff', 14, 190);
                else if (k === 'skill') { snd({ beam: 'laser_shoot', hole: 'gravity_collapse', sheep: 'sing_cast', dash: 'knife', slam: 'fireball_shoot', muffin: 'button_click2' }[e.id]); } else if (k === 'boom' || k === 'quake') { snd('Explosion'); this.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.r || 190, t: 0, l: .4, c: k === 'boom' ? '#9be0ff' : '#ffb27a' }); }
                else if (k === 'crash') { snd('bo'); puff(e.x, e.y - 10, '#fff', 8, 170); } else if (k === 'splash') { if (Math.abs(e.x - this.camX - 640) < 700) puff(e.x, e.y - 4, '#8fd2ff', 5, 90); } else if (k === 'flood') this.tell('淹水了！往右跑！', 1.6);
                else if (k === 'boss') { this.music('stage_boss'); flip(this.king, 'hidden', false); this.tell(g.level.boss === 'bath' ? '魔王說：泡湯要先沖澡！' : '小心，魔王要抓你去坐馬桶！', 1.8); } else if (k === 'bosshit') { snd('bo'); this.sprites.flash('boss', { durationMs: 220 }); puff(e.x, e.y, '#ffd54a', 12, 230); }
                else if (k === 'bossdown') { snd('Explosion'); puff(e.x, e.y, '#ffd54a', 26, 340); flip(this.king, 'hidden', true); this.sprites.hide('boss'); this.tell('贏了！去坐金馬桶吧', 2.5); } else if (k === 'clear') { snd('level_up'); puff(e.x, e.y, '#ffd54a', 26, 320); } else if (k === 'respawn') { this.chunks = {}; flip(this.king, 'hidden', true); this.music(this.tune(g.level)); }
            }
            g.ev = []; for (const x of g.dirty) delete this.chunks[Math.floor(x / 10)]; g.dirty = [];
        },
        cam(g) {
            // 只跟著人走，不慢慢追也不震動，比較不會暈
            const z = g.level.zones ? g.level.zones.find(q => g.p.x + 15 >= q[0] * T && g.p.x + 15 < q[1] * T) : null, a = z ? z[0] * T : 0, b = (z ? z[1] : g.w) * T; let x = this.camX; const s = g.p.x + 15 - x;
            if (s > 600) x = g.p.x + 15 - 600; if (s < 480) x = g.p.x + 15 - 480; if (g.bossOn) x = g.level.arena.x0 * T - 8;
            this.camX = Math.max(a, Math.min(b - W, x)); return Math.round(this.camX);
        },
        draw(g) {
            const c = this.g2, S = A.sprites(), cx = this.cam(g), t = g.time, bk = this.back[g.level.theme], fr = Math.floor(t * 7) % 2, img = k => this.ctx.resources.getImage(k);
            c.drawImage(bk.far, 0, 0); const mx = Math.round(cx * .3) % W; c.drawImage(bk.mid, -mx, 0); c.drawImage(bk.mid, W - mx, 0);
            for (let i = Math.floor(cx / CH); i <= Math.floor((cx + W) / CH); i++) { let q = this.chunks[i]; if (!q) q = this.chunks[i] = A.bake(CH + 16, H, k => { k.translate(8 - i * CH, 0); for (let x = i * 10 - 1; x <= i * 10 + 10; x++) for (let y = 0; y < 15; y++) if (x >= 0 && x < g.w) A.drawTile(k, g, x, y, this.th, g.level.theme); }); c.drawImage(q, 8, 0, CH, H, i * CH - cx, 0, CH, H); }
            c.save(); c.translate(-cx, 0); const see = e => e.x + (e.w || 0) > cx - 80 && e.x < cx + W + 80;
            for (const s of g.level.signs) { const x = s.x * T, y = (15 - s.y) * T; if (x < cx - 500 || x > cx + W) continue; const tx = this.pad && s.phone || s.text; c.font = '700 17px "Microsoft JhengHei",sans-serif'; const w = c.measureText(tx).width + 24; c.fillStyle = '#a8744a'; c.fillRect(x + 16, y - 46, 8, 46); A.rr(c, x - 4, y - 84, w, 40, 8); A.fs(c, '#fff4d8', '#6b4a33', 3); c.fillStyle = '#4a3526'; c.textAlign = 'left'; c.fillText(tx, x + 8, y - 58); }
            // 頂箱子時跳一下
            for (const q of this.pops) { q.t += 1 / 60; const o = Math.sin(Math.min(1, q.t / .18) * Math.PI) * 10; if (o > .5) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(q.x * T + 4, q.y * T - o, 40, 4); } } this.pops = this.pops.filter(q => q.t < .2);
            this.flows(c, g, t, cx);
            for (const e of g.ents) {
                if (!see(e) || !e.alive && e.k !== 'fl' || e.k === 'cur' || e.k === 'sh') continue; const mxx = e.x + e.w / 2;
                if (e.k === 'm') { const m = img('muffin'), o = Math.sin(t * 3 + e.x) * 3; if (m) c.drawImage(m, e.x - 2, e.y - 2 + o, 34, 34); }
                else if (e.k === 'gp') c.drawImage(S.gp, e.x - 7, e.y - 7 + Math.sin(t * 2.5) * 4); else if (e.k === 'item') c.drawImage(S.item[e.it], e.x - 7, e.y - 10);
                else if (e.k === 'mv') c.drawImage(S.mv(e.n), Math.round(e.x) - 2, Math.round(e.y) - 2); else if (e.k === 'fl') { if (e.alive) c.drawImage(S.fl(e.n), e.x - 2 + (e.tm > 0 ? Math.sin(t * 60) * 2 : 0), e.y - 6); } else if (e.k === 'mf') { c.globalAlpha = e.life < .8 && fr ? .45 : 1; c.drawImage(S.mf, e.x - 2, e.y - 6); c.globalAlpha = 1; }
                else if (e.k === 'sp') c.drawImage(S.sp[e.tm > 0 ? 1 : 0], e.x - 6, e.y + e.h - 60); else if (e.k === 'ck') c.drawImage(S.ck[e.tm ? 1 : 0], e.x - 8, e.y - 10);
                else if (e.k === 'wc') { const m = img('wc'); if (e.to) { c.globalAlpha = .5 + Math.sin(t * 4) * .2; A.ell(c, mxx, e.y + e.h - 4, 40, 12, null, '#4bb4ff', 4); c.globalAlpha = 1; } if (m) c.drawImage(m, mxx - 38, e.y + e.h - 74, 76, 76); if (e.to && Math.abs(g.p.x + 15 - mxx) < 40 && g.p.ground) { A.rr(c, mxx - 46, e.y - 52, 92, 30, 9); A.fs(c, '#223', '#fff', 2.5); c.fillStyle = '#fff'; c.font = '700 16px "Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.fillText(this.pad ? '按坐下' : '↓ 坐下', mxx, e.y - 31); } }
                else if (e.k === 'goal') { const m = img('gold'); c.globalAlpha = .35 + Math.sin(t * 3) * .12; A.ell(c, mxx, e.y + 40, 62, 62, '#fff0a0'); c.globalAlpha = 1; if (m) c.drawImage(m, mxx - 45, e.y - 10, 90, 90); }
                else if (e.k === 'drip') c.drawImage(S.drip[0], mxx - 20, e.y - 6); else if (e.k !== 'boss' && S[e.k]) { c.save(); c.translate(mxx, e.y + e.h - 24); if (e.k === 'bub') c.translate(0, 3); if (e.dir > 0) c.scale(-1, 1); if (e.stun > 0) c.scale(1.15, .8); if (e.k === 'puff') c.drawImage(S.puff[e.big ? 1 : 0], -48, -48 + 24 - e.h / 2); else if (e.k === 'fish') c.drawImage(S.fish[fr], -36, -26); else c.drawImage(S[e.k][e.k === 'hop' ? (e.floor ? 0 : 1) : fr], -36, -36); c.restore(); }
            }
            for (const s of g.shots) { if (s.k === 'col') { this.column(c, s.x, 0, s.w, 13 * T, s.wait > 0 ? 1 : 2, t); continue; } if (s.wait > 0) { if (s.k === 'wcfall') { c.globalAlpha = .4; A.ell(c, s.x + 25, (15 - 2) * T - 4, 34, 9, '#ff5d73'); c.globalAlpha = 1; } continue; } if (s.k === 'sheep') { c.save(); c.translate(s.x + 17, s.y + 14); if (s.vx < 0) c.scale(-1, 1); c.drawImage(S.sheep, -24, -21); c.restore(); } else if (s.k === 'wave') { c.save(); c.translate(s.x + 16, s.y + 17); if (s.vx < 0) c.scale(-1, 1); c.drawImage(S.wave, -22, -24); c.restore(); } else { const m = img('wc'); A.ell(c, s.x + 25, 13 * T - 4, 34, 9, 'rgba(255,93,115,.45)'); if (m) c.drawImage(m, s.x - 10, s.y - 8, 70, 70); } }
            this.skillFx(c, g, t);
            for (const f of this.fx) { const a = 1 - f.t / f.l; c.globalAlpha = Math.max(0, a); if (f.k === 'dot') A.ell(c, f.x, f.y, f.r * a, f.r * a, f.c); else if (f.k === 'txt') { c.font = '800 20px "Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#33304a'; c.strokeText(f.s, f.x, f.y); c.fillStyle = f.c; c.fillText(f.s, f.x, f.y); } else if (f.k === 'img') { c.save(); c.translate(f.x, f.y); c.scale(1, -1); c.drawImage(f.i, -36, -36); c.restore(); } else if (f.k === 'bit') { c.fillStyle = '#d97e68'; c.fillRect(f.x - 9, f.y - 6, 18, 12); } else if (f.k === 'ring') A.ell(c, f.x, f.y, f.r * (1 - a), f.r * (1 - a) * .5, null, f.c, 8 * a + 1); } c.globalAlpha = 1;
            if (g.flood && g.flood.on) { const x = g.flood.x; c.fillStyle = 'rgba(70,160,235,.8)'; c.beginPath(); c.moveTo(cx - 10, H); c.lineTo(cx - 10, 60); for (let y = 60; y <= H; y += 22) c.lineTo(x + Math.sin(y * .05 + t * 9) * 12 - (y < 160 ? (160 - y) * .5 : 0), y); c.fill(); c.strokeStyle = '#dff4ff'; c.lineWidth = 7; c.beginPath(); for (let y = 60; y <= H; y += 22) c.lineTo(x + Math.sin(y * .05 + t * 9) * 12 - (y < 160 ? (160 - y) * .5 : 0), y); c.stroke(); for (let i = 0; i < 9; i++) A.ell(c, x - 30 - A.hash(i, 1) * 260, 110 + (A.hash(i, 2) * 560 + t * 60 * (1 + i % 3)) % 580, 7 + i % 4 * 3, 7 + i % 4 * 3, 'rgba(230,248,255,.6)'); }
            c.restore(); this.people(g, cx, t);
        },
        // LV2 的水流、蒸氣、輸送帶箭頭、蓮蓬頭
        flows(c, g, t, cx) {
            const S = A.sprites(), a = Math.floor(cx / T), Z = C.K;
            for (let x = a; x <= a + 27; x++) for (let y = 0; y < 15; y++) { const k = C.at(g, x, y); if (k === Z.BR || k === Z.BL) { const o = (t * 110) % 24, d = k === Z.BR ? 1 : -1; c.save(); c.beginPath(); c.rect(x * T, y * T + 5, T, 14); c.clip(); c.strokeStyle = '#ffd95e'; c.lineWidth = 4; for (let i = -1; i < 3; i++) { const X = x * T + i * 24 + (d > 0 ? o : 24 - o); c.beginPath(); c.moveTo(X - 4 * d, y * T + 7); c.lineTo(X + 4 * d, y * T + 12); c.lineTo(X - 4 * d, y * T + 17); c.stroke(); } c.restore(); } }
            for (const e of g.ents) {
                if (e.k !== 'cur' && e.k !== 'sh' || e.x + e.w < cx - 60 || e.x > cx + W + 60) continue;
                if (e.k === 'sh') { this.column(c, e.x, e.y, e.w, e.h, C.shOn(g, e), t); c.drawImage(S.shower, e.x - 6, Math.max(0, e.y) - 2); continue; }
                const on = C.curOn(g, e), n = Math.round(e.w * e.h / 5200);
                if (e.up) { // 蒸氣：停的時候只剩底下一點點
                    c.fillStyle = 'rgba(120,90,110,.85)'; c.fillRect(e.x + 6, Math.min(H, e.y + e.h) - 12, e.w - 12, 12); const gr = c.createLinearGradient(0, e.y, 0, e.y + e.h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${on ? .5 : .12})`); c.fillStyle = gr; c.fillRect(e.x + 8, e.y, e.w - 16, e.h);
                    for (let i = 0; i < (on ? n + 4 : 3); i++) { const q = (A.hash(i, e.id) + t * (on ? .75 : .2)) % 1, h = on ? e.h : 70; c.globalAlpha = Math.sin(q * Math.PI) * .75; A.ell(c, e.x + 22 + A.hash(i, 9) * (e.w - 44) + Math.sin(t * 3 + i) * 6, e.y + e.h - q * h, 15 + q * 14, 11 + q * 9, '#fff'); } c.globalAlpha = 1;
                } else { c.strokeStyle = 'rgba(235,252,255,.7)'; c.lineWidth = 4; const d = Math.sign(e.fx); for (let i = 0; i < n + 3; i++) { const q = (A.hash(i, e.id) + t * Math.abs(e.fx) / 260) % 1, X = d > 0 ? e.x + q * e.w : e.x + e.w - q * e.w, Y = e.y + 12 + A.hash(i, 4) * (e.h - 24); c.globalAlpha = Math.sin(q * Math.PI); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + d * 34, Y); c.moveTo(X + d * 24, Y - 7); c.lineTo(X + d * 35, Y); c.lineTo(X + d * 24, Y + 7); c.stroke(); } c.globalAlpha = 1; }
            }
        },
        // 水柱：1 預告（滴水、地上紅圈）、2 噴水
        column(c, x, y, w, h, on, t) {
            if (!on) return; const m = x + w / 2, foot = y + h; c.globalAlpha = on === 1 ? .35 + Math.sin(t * 20) * .15 : .45; A.ell(c, m, foot - 4, w * .7, 9, '#ff5d73'); c.globalAlpha = 1;
            if (on === 1) { for (let i = 0; i < 3; i++) A.ell(c, m - 10 + i * 10, y + 40 + (t * 420 + i * 130) % Math.max(60, h - 40), 3, 8, 'rgba(90,185,240,.95)'); return; }
            c.fillStyle = 'rgba(95,190,245,.8)'; c.fillRect(x + 5, y, w - 10, h); c.fillStyle = 'rgba(235,250,255,.85)'; for (let i = 0; i < 4; i++) c.fillRect(x + 9 + i * (w - 22) / 3.4, y + (t * 900 + i * 97) % 60 - 60 + 30, 4, h); for (let i = 0; i < 6; i++) A.ell(c, m + Math.sin(t * 30 + i * 2) * w * .7, foot - 8 - (t * 300 + i * 17) % 26, 6, 6, 'rgba(235,250,255,.9)');
        },
        skillFx(c, g, t) {
            const p = g.p, x = p.x + 15, y = p.y + 20;
            if (p.shield) { A.ell(c, x, y, 42 + Math.sin(t * 5) * 2, 44, 'rgba(150,220,255,.25)', 'rgba(90,180,240,.9)', 3); } if (p.star > 0) for (let i = 0; i < 5; i++) { const a = t * 5 + i * 1.257; A.ell(c, x + Math.cos(a) * 44, y + Math.sin(a) * 44, 7, 7, ['#ff9fd0', '#ffe45c', '#9be8c0', '#a9c9ff', '#fff'][i]); }
            if (p.beam > 0) { const w = 540 * p.face; c.globalAlpha = p.beam / .25; c.fillStyle = '#fff'; c.fillRect(Math.min(x, x + w), y - 14, 540, 28); c.fillStyle = 'rgba(190,170,255,.6)'; c.fillRect(Math.min(x, x + w), y - 25, 540, 50); c.globalAlpha = 1; }
            if (p.hole > 0) { for (let i = 0; i < 3; i++) A.ell(c, x, y, 280 * (1 - (t * 1.4 + i / 3) % 1), 280 * (1 - (t * 1.4 + i / 3) % 1), null, `rgba(230,60,70,${.7 * ((t * 1.4 + i / 3) % 1)})`, 5); A.ell(c, x, y, 52, 52, 'rgba(20,6,16,.55)'); }
            if (p.dash > 0) for (let i = 1; i < 5; i++) { c.globalAlpha = .4 - i * .08; A.rr(c, x - p.face * i * 26 - 17, p.y - 6, 34, 46, 14); A.fs(c, '#ffd98a'); } c.globalAlpha = 1; if (p.using) for (let i = 0; i < 3; i++) A.ell(c, x + Math.sin(t * 8 + i * 2) * 20, p.y + 50 + i * 5, 8 - i * 2, 4, 'rgba(255,255,255,.8)');
        },
        // 角色和魔王：網頁圖層，動圖不失真
        people(g, cx, t) {
            const p = g.p, put1 = (id, m, x, foot, h, face, sx, sy, op) => { const dir = m.right && face > 0, src = dir ? m.right : m.src, im = this.size(src), w = im ? h * im[0] / im[1] : h; this.sprites.showOrUpdate(id, src, x, foot - h / 2, { width: w, height: h }); const e = document.getElementById('stage-gif-overlay-' + id); if (!e) return; const tr = `scale(${(!m.right && face < 0 ? -1 : 1) * sx},${sy})`; if (e._tr !== tr) { e._tr = tr; e.style.transformOrigin = '50% 100%'; e.style.transform = tr; } const o = String(op); if (e._op !== o && !e.style.filter) { e._op = o; e.style.opacity = o; } };
            const hid = g.state === 'dead' || p.warp > .35, sit = p.warp > 0; if (hid && !sit) this.sprites.hide('me'); else { const run = p.ground && Math.abs(p.vx) > 40 ? Math.sin(t * 20) * .04 : 0, air = p.ground ? 0 : Math.max(-.1, Math.min(.12, -p.vy / 6000)), s = sit ? Math.max(.05, Math.abs(p.warp - .4) * 2.4) : 1; put1('me', this.me, p.x + 15 - cx, p.y + p.h + 3, this.me.h, p.face, (1 - air) * Math.min(1, s + .1), (1 + air + run) * Math.min(1, s), p.inv > 0 && p.star <= 0 && Math.floor(t * 14) % 2 ? .35 : 1); }
            const b = g.ents.find(e => e.k === 'boss' && e.alive); if (b && b.x > cx - 150 && b.x < cx + W + 100) { const w = /0$/.test(b.mode || ''), sq = w ? .86 + Math.sin(t * 30) * .03 : b.mode === 'dizzy' ? .92 : 1; put1('boss', this.boss, b.x + b.w / 2 - cx, b.y + b.h + 4, 124, b.dir > 0 ? 1 : -1, 2 - sq, sq, b.inv > 0 && Math.floor(t * 14) % 2 ? .5 : 1); } else this.sprites.hide('boss');
        },
        size(src) { const z = this._z || (this._z = {}); if (z[src]) return z[src].naturalWidth ? [z[src].naturalWidth, z[src].naturalHeight] : null; const i = z[src] = new Image(); i.src = src; return null; },
        hudUpdate(g) {
            const p = g.p, h = this.h, c = g.c; put(h.hearts, '♥'.repeat(Math.max(0, p.hp)) + '♡'.repeat(Math.max(0, c.hearts - p.hp))); put(h.skill, (this.pad ? '' : 'X　') + c.name); const w = (c.cd ? Math.round((1 - Math.max(0, p.cd) / c.cd) * 100) : c.skill === 'float' ? Math.round(p.hover / 1.2 * 100) : c.skill === 'air' ? p.air * 100 : 100) + '%'; if (h.bar._w !== w) { h.bar._w = w; h.bar.style.width = w; }
            const gp = g.level.arena ? '' : g.got.map(v => v ? '●' : '○').join(''); if (h.gp._t !== gp) { h.gp._t = gp; h.gp.innerHTML = g.level.arena ? '' : g.got.map(v => `<i class="${v ? 'on' : ''}"></i>`).join(''); } put(h.m, g.muffins); put(h.t, mmss(g.time)); flip(h.t, 'late', g.time > g.level.par);
            if (g.bossOn) { const b = g.ents.find(e => e.k === 'boss'); if (b) { put(this.king.firstChild, this.boss.name); const v = Math.max(0, b.hp / 6 * 100) + '%', i = this.king.lastChild.firstChild; if (i._w !== v) { i._w = v; i.style.width = v; } } }
        }
    };

    const CSS = `
#stage-dom{position:absolute;left:0;top:0;width:1280px;height:720px;transform:scale(var(--ui-scale,1));transform-origin:0 0;z-index:4;pointer-events:none;font-family:"Microsoft JhengHei",system-ui,sans-serif;color:#fff}
#stage-dom .hidden,#stage-pad.hidden{display:none!important}
.sg-hud>div{position:absolute;top:10px;display:flex;align-items:center;gap:10px;padding:6px 14px 6px 8px;border-radius:16px;background:rgba(30,28,52,.78)}
.sg-l{left:12px}.sg-l>img{width:56px;height:56px;object-fit:contain}.sg-hearts{font-size:27px;line-height:30px;color:#ff6b81;letter-spacing:2px}
.sg-skill{position:relative;width:170px;height:22px;border-radius:11px;overflow:hidden;background:rgba(255,255,255,.18);font-size:14px;font-weight:700;text-align:center;line-height:22px}.sg-skill i{position:absolute;inset:0 auto 0 0;background:#4d9fe8}.sg-skill span{position:relative}
.sg-c{left:50%;transform:translateX(-50%);padding:8px 18px!important;font-size:19px}.sg-gp{display:flex;gap:6px}.sg-gp i{width:22px;height:22px;border-radius:6px;border:2.5px solid #d9b34a;box-sizing:border-box}.sg-gp i.on{background:#ffd54a}
.sg-r{right:12px;padding:8px 16px!important;font-size:21px;font-weight:700;gap:18px!important}.sg-r span{display:flex;align-items:center;gap:6px}.sg-r img{width:30px;height:30px}.sg-t{min-width:62px}.sg-t.late{color:#ff9c9c}
.sg-king{position:absolute;left:50%;top:78px;width:460px;transform:translateX(-50%);text-align:center;font-weight:700;font-size:18px;text-shadow:0 1px 4px #000}.sg-king div{height:16px;margin-top:4px;border-radius:9px;background:rgba(20,10,30,.8);border:2px solid #ffd84d;overflow:hidden}.sg-king i{display:block;height:100%;background:linear-gradient(#ff8b9b,#d2375a)}
.sg-say{position:absolute;left:50%;top:150px;transform:translateX(-50%);padding:8px 26px;border-radius:22px;background:rgba(30,28,52,.82);font-size:24px;font-weight:700;white-space:nowrap}
.sg-panel{position:absolute;inset:0;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
.sg-pick{background:linear-gradient(rgba(28,38,70,.72),rgba(28,38,70,.86)),url(assets/images/map_city.jpg) center/cover}
.sg-panel h2{margin:0;font-size:36px;display:flex;align-items:baseline;gap:22px}.sg-panel h2 small{font-size:22px;color:#ffd95e}
.sg-w{border:0;border-radius:16px;padding:8px 22px;font:700 26px "Microsoft JhengHei",sans-serif;color:#dfe6ff;background:rgba(255,255,255,.14);cursor:pointer}.sg-w.on{background:#ffd95e;color:#2f2a1a}.sg-w:hover,.sg-w:focus-visible{outline:3px solid #fff}
.sg-btn{border:0;border-radius:14px;padding:12px 28px;font:700 20px "Microsoft JhengHei",sans-serif;color:#fff;background:#4a5a86;cursor:pointer}.sg-btn.go{background:#f2a531;color:#2f1f04}.sg-btn:hover,.sg-btn:focus-visible{filter:brightness(1.15);outline:3px solid #fff}
.sg-chars{display:flex;gap:9px}.sg-chars button{width:78px;height:78px;padding:0;border:3px solid rgba(255,255,255,.35);border-radius:14px;overflow:hidden;background:#26304f;cursor:pointer}.sg-chars button img{width:100%;height:100%;object-fit:cover;display:block}.sg-chars .on{border-color:#ffd95e;box-shadow:0 0 0 3px rgba(255,217,94,.4)}.sg-chars .lock{filter:grayscale(1) brightness(.55);cursor:default}
.sg-who{display:flex;gap:18px;align-items:center;width:800px;box-sizing:border-box;padding:10px 22px;border-radius:18px;background:rgba(20,24,48,.8);font-size:18px}.sg-who img{width:92px;height:92px;object-fit:contain}.sg-who b{font-size:23px;margin-right:16px}.sg-who span{color:#ffb3c0}.sg-who p{margin:7px 0 0}.sg-who em{font-style:normal;font-weight:700;margin-right:12px;padding:2px 10px;border-radius:9px;background:#3f8ddb}
.sg-lv{display:flex;gap:16px}.sg-lv button{width:176px;padding:0 0 12px;border:3px solid #fff;border-radius:18px;overflow:hidden;background:#fffdf6;color:#3b3454;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px}.sg-lv i{position:relative;width:100%;height:112px;margin-bottom:5px}.sg-lv i img{position:absolute;left:50%;bottom:30px;height:62px;transform:translateX(-50%)}.sg-lv b{font-size:23px;line-height:1}.sg-lv span{font-size:18px;font-weight:700}.sg-lv u{text-decoration:none;color:#f0a21c;font-size:25px;line-height:1.1;letter-spacing:4px}.sg-lv small{font-size:15px;color:#7b7396}.sg-lv button:not(.lock):hover,.sg-lv button:focus-visible{transform:translateY(-5px);outline:4px solid #ffd95e}.sg-lv .lock{filter:grayscale(.9) brightness(.6);cursor:default}
.sg-end{background:rgba(20,18,40,.62)}.sg-end>div{width:560px;padding:26px 34px;border-radius:24px;background:#fffdf6;color:#3b3454;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.4)}.sg-end h2{justify-content:center}.sg-end ul{list-style:none;margin:18px 0;padding:0;text-align:left;font-size:21px}.sg-end li{padding:7px 0 7px 60px;color:#a59fb8}.sg-end li i{font-style:normal;font-size:30px;line-height:24px;margin-right:12px;color:#d9d4e6}.sg-end li.on{color:#3b3454;font-weight:700}.sg-end li.on i{color:#f5ab1f}.sg-end p{font-size:18px;line-height:1.6;margin:8px 0}.sg-row{display:flex;gap:12px;justify-content:center;margin-top:16px}
#stage-pad button{position:absolute;z-index:30;width:66px;height:66px;border-radius:50%;border:2px solid rgba(255,255,255,.75);background:rgba(22,30,44,.6);color:#fff;font-weight:700;font-size:16px;touch-action:none;user-select:none;-webkit-user-select:none;padding:0}
#stage-pad button.on{background:rgba(70,150,230,.9)}
#stage-pad .sp-left{left:calc(14px + env(safe-area-inset-left));bottom:calc(16px + env(safe-area-inset-bottom));font-size:24px}#stage-pad .sp-right{left:calc(94px + env(safe-area-inset-left));bottom:calc(16px + env(safe-area-inset-bottom));font-size:24px}
#stage-pad .sp-jump{right:calc(14px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));width:80px;height:80px;font-size:22px;background:rgba(242,165,49,.85)}#stage-pad .sp-skill{right:calc(108px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom))}#stage-pad .sp-down{right:calc(24px + env(safe-area-inset-right));bottom:calc(110px + env(safe-area-inset-bottom));width:58px;height:58px;font-size:15px}
`;
    window.StageGame = G; G.records = rec;
})();
