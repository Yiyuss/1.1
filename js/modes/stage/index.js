// 闖關模式：進場與離場。玩法在 stage_core.js、stage_levels.js、stage_game.js，說明看 docs/ai/STAGE_DESIGN.md。
(function () {
    const hideLayers = () => {
        // 藏生存層，不拆節點。闖關的角色畫在自己的圖層
        try { if (window.GifOverlay) window.GifOverlay.hideAll(); } catch (_) { }
        ['TDGifOverlay', 'ChallengeGifOverlay'].forEach(n => { try { if (window[n] && window[n].clearAll) window[n].clearAll(); } catch (_) { } });
    };
    const show = (id, v) => { const e = document.getElementById(id); if (e) e.style.display = v; };

    const StageMode = {
        id: 'stage',
        getManifest() {
            return {
                images: [{ key: 'wc', src: 'assets/images/S2.png' }, { key: 'gold', src: 'assets/images/BOX.png' }, { key: 'muffin', src: 'assets/images/muffin.png' }],
                audio: ['stage_select', 'stage_bgm1', 'stage_bgm2', 'stage_boss'].map(n => ({ name: n, src: 'assets/audio/' + n + '.mp3', loop: true })) // 出處見 docs/ai/STAGE_DESIGN.md, json: []
            };
        },
        enter(params, ctx) {
            const canvas = ctx.dom.canvas; if (!canvas) return; hideLayers();
            ctx.dom.show('game-screen'); ['difficulty-select-screen', 'desert-difficulty-select-screen', 'map-select-screen', 'character-select-screen'].forEach(id => ctx.dom.hide(id));
            show('game-ui', 'none'); show('stage-ui', ''); canvas.width = CONFIG.CANVAS_WIDTH || 1280; canvas.height = CONFIG.CANVAS_HEIGHT || 720;
            const G = window.StageGame; G.song = null; G.start(ctx);
            window.StageUI.init(ctx, { onPauseChange: p => { G.pause(p); if (!p && G.song) try { ctx.audio.unmuteAndPlay(G.song, { loop: true }); } catch (_) { } }, onRestart: () => { if (G.g) G.play(G.index); }, onPick: () => G.pick(), onHome: () => G.home(), playing: () => !!G.g });
            // 瀏覽器擋住自動播放時，第一次點擊或按鍵再放一次
            const again = () => { try { if (G.song && !G.paused) ctx.audio.unmuteAndPlay(G.song, { loop: true }); } catch (_) { } };
            ctx.events.on(document, 'pointerdown', again, { once: true, capture: true }); ctx.events.on(document, 'keydown', again, { once: true, capture: true });
            const menuOpen = () => { const m = document.getElementById('stage-menu'); return !!(m && !m.classList.contains('hidden')); };
            window.phoneModeHooks = { mode: 'stage', menuOpen, menu: () => menuOpen() ? window.StageUI.closeMenu() : window.StageUI.openMenu() };
        },
        exit(ctx) {
            try { if (window.clearPhoneModeHooks) window.clearPhoneModeHooks('stage'); } catch (_) { }
            try { window.StageGame.stop(); } catch (_) { } try { ctx.dispose(); } catch (_) { }
            hideLayers(); try { window.StageUI.dispose(); } catch (_) { } show('game-ui', ''); show('stage-ui', 'none');
        }
    };
    if (window.GameModeManager && window.GameModeManager.register) window.GameModeManager.register(StageMode.id, StageMode);
    else console.warn('[StageMode] GameModeManager 尚未就緒，無法註冊闖關模式');
})();
