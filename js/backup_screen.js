// 「手動備份」畫面：存成檔案、讀取檔案、文字引繼碼。
// 檔案裡裝的就是兩組引繼碼（主體＋冒險世界），驗證和寫入都交給 SaveCode、AdventureSaveCode，這裡不自己碰存檔格式。
(function () {
    const APP = 'toilet-sit-save', $ = id => document.getElementById(id);
    const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
    const click = () => { try { AudioManager.playSound('button_click'); } catch (_) { } };
    const phone = () => document.documentElement.classList.contains('phone-play');
    let undo = null; // 套用前的進度，留在這一頁，給「復原」用

    const HTML = `
<div class="bk-head"><h1>備份與引繼碼</h1><button id="backup-back" type="button">返回</button></div>
<p id="bk-now" class="bk-now"></p>
<section class="bk-main">
  <h2>用檔案備份<em>推薦</em></h2>
  <p>一個檔案裝下全部進度，包含冒險世界。電腦和手機可以互通。</p>
  <div class="bk-row"><button id="bk-save" type="button" class="go">存成檔案</button><button id="bk-load" type="button" class="go alt">讀取檔案</button><button id="bk-share" type="button" hidden>分享檔案</button></div>
  <input id="bk-file" type="file" hidden>
</section>
<p id="bk-msg" class="bk-msg" role="status" aria-live="polite"></p>
<div id="bk-ask" class="bk-ask" hidden><p></p><div class="bk-row"><button type="button" class="go" data-a="1">確定換成這份</button><button type="button" data-a="0">取消</button></div></div>
<details id="bk-text"><summary>改用文字引繼碼</summary>
  <div class="bk-tabs"><button type="button" data-k="" class="on">主體遊戲</button><button type="button" data-k="adventure-">冒險世界</button></div>
  <p id="bk-hint"></p>
  <div class="bk-two">
    <div><b>1. 在舊裝置</b><button id="bk-gen" type="button">產生並複製</button><textarea id="backup-code-output" readonly rows="2" placeholder="產生後會出現在這裡" aria-label="產生的引繼碼"></textarea></div>
    <div><b>2. 在新裝置</b><button id="backup-apply" type="button">套用</button><textarea id="backup-code-input" rows="2" placeholder="把引繼碼貼在這裡" aria-label="貼上引繼碼"></textarea></div>
  </div>
</details>
<p class="bk-note">讀取或套用會換掉這台現在的進度。檔案和引繼碼不要給別人。</p>`;

    let kind = ''; // '' 主體、'adventure-' 冒險
    const mod = () => kind ? AdventureSaveCode : SaveCode;
    function say(t, bad, withUndo) {
        const m = $('bk-msg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad);
        if (withUndo && undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '復原成剛剛的進度'; b.onclick = putBack; m.appendChild(b); }
        if (t) m.scrollIntoView({ block: 'nearest' });
    }
    // 這台現在有什麼。讀完檔案看這行就知道有沒有成功
    function now() {
        const chars = get('unlocked_characters', []), st = get('stage_record_v1', {}), star = Object.values(st).reduce((a, r) => a + (r && Array.isArray(r.s) ? r.s.filter(Boolean).length : 0), 0);
        const n = new Set(['margaret'].concat(Array.isArray(chars) ? chars : [])).size;
        $('bk-now').textContent = `這台現在：金幣 ${(parseInt(localStorage.getItem('game_coins'), 10) || 0).toLocaleString()}　角色 ${n}／${CONFIG.CHARACTERS.length}　闖關 ★${star}　冒險世界 ${localStorage.getItem('terraria_save') ? '有' : '沒有'}`;
    }

    async function makeFile() {
        const d = new Date(), p = v => String(v).padStart(2, '0');
        const o = { app: APP, v: 1, at: d.toISOString(), main: await SaveCode.generate(), adv: localStorage.getItem('terraria_save') ? await AdventureSaveCode.generate() : null };
        // 用 .txt：手機的分享功能不收 .json
        return new File([JSON.stringify(o)], `馬桶坐坐存檔_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.txt`, { type: 'text/plain' });
    }
    async function save() {
        click();
        try {
            const f = await makeFile(), a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
            say('已存成「' + f.name + '」，在下載資料夾裡。' + (phone() ? '找不到的話，改用「分享檔案」。' : ''));
        } catch (e) { console.error('存檔案失敗', e); say('存檔案失敗，請改用下面的文字引繼碼。', true); }
    }
    async function share() {
        click();
        try { const f = await makeFile(); await navigator.share({ files: [f], title: '馬桶坐坐存檔' }); say('已分享。換裝置時用「讀取檔案」選它就好。'); }
        catch (e) { if (e && e.name !== 'AbortError') say('這個瀏覽器不能分享檔案，請用「存成檔案」。', true); }
    }

    // 套用之前先全部檢查過，有一個不對就整份不動
    async function check(d) {
        for (const [c, m, n] of [[d.main, SaveCode, '主體進度'], [d.adv, AdventureSaveCode, '冒險世界']]) if (c) { const r = await m.read(c); if (r.error) return n + '讀不出來（' + r.error + '），進度沒有變動。'; }
        return d.main || d.adv ? '' : '檔案裡沒有存檔資料。';
    }
    async function snapshot() { return { main: await SaveCode.generate(), adv: localStorage.getItem('terraria_save') }; }
    async function put(d) {
        undo = await snapshot();
        // 冒險最大，最可能放不下，所以先寫它；失敗就什麼都不動
        if (d.adv && !await AdventureSaveCode.apply(d.adv, { quiet: true })) { undo = null; return false; }
        if (d.main && !await SaveCode.apply(d.main, { quiet: true })) return false;
        now(); return true;
    }
    async function putBack() {
        const u = undo; undo = null; if (!u) return;
        try { if (u.adv == null) localStorage.removeItem('terraria_save'); else localStorage.setItem('terraria_save', u.adv); await SaveCode.apply(u.main, { quiet: true }); now(); say('已經復原。'); } catch (e) { say('復原失敗。', true); }
    }
    const ask = text => new Promise(ok => { const a = $('bk-ask'); a.querySelector('p').textContent = text; a.hidden = false; say(''); a.scrollIntoView({ block: 'nearest' }); a.querySelectorAll('button').forEach(b => b.onclick = () => { a.hidden = true; ok(b.dataset.a === '1'); }); });

    async function load(file) {
        if (!file) return; let t = '';
        try { t = (await file.text()).replace(/^\uFEFF/, '').trim(); } catch (_) { return say('檔案打不開。', true); }
        let d = null;
        if (/^MC\d+-/.test(t)) d = { main: t }; else if (/^ADV\d+-/.test(t)) d = { adv: t }; // 有人會把引繼碼存成文字檔
        else try { const o = JSON.parse(t); if (o && o.app === APP) d = { main: typeof o.main === 'string' ? o.main : '', adv: typeof o.adv === 'string' ? o.adv : '', at: o.at }; } catch (_) { }
        if (!d) return say('這不是馬桶坐坐的存檔檔案，進度沒有變動。', true);
        const bad = await check(d); if (bad) return say(bad, true);
        const at = d.at && !isNaN(new Date(d.at)) ? new Date(d.at).toLocaleString('zh-TW', { hour12: false }) + ' 存的' : '這個檔案', has = [d.main && '主體進度', d.adv && '冒險世界'].filter(Boolean).join('和');
        if (!await ask(`${at}，裡面有${has}。這台現在的${has}會被換掉。`)) return say('已取消，進度沒有變動。');
        await put(d) ? say('讀取成功！', false, true) : say('寫入失敗，瀏覽器的空間可能不夠。', true);
    }

    function tab(k) {
        kind = k; document.querySelectorAll('.bk-tabs button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); $('backup-code-output').value = $('backup-code-input').value = ''; say('');
        $('bk-hint').textContent = k ? '只有異世界的地圖和道具。大約 40 萬字，聊天軟體傳不完，建議用上面的檔案。' : '冒險世界以外的全部進度。以前的舊引繼碼也能用。';
    }
    async function gen() {
        click(); const out = $('backup-code-output'); let code = '';
        try { code = await mod().generate(); } catch (e) { return say(kind ? '還沒有冒險世界，先進去玩一次再來。' : '產生失敗。', true); }
        out.value = code;
        try { await navigator.clipboard.writeText(code); say('已複製，貼到新裝置的「2. 在新裝置」就好。'); } catch (_) { out.focus(); out.select(); say('請自己複製框框裡的文字。'); }
    }
    async function apply() {
        click(); const c = $('backup-code-input').value.trim(); if (!c) return say('先把引繼碼貼上來。', true);
        const d = /^ADV/.test(c) ? { adv: c } : { main: c }, bad = await check(d); // 貼錯分頁也認得
        if (bad) return say(bad, true); if (!await ask(`這台現在的${d.adv ? '冒險世界' : '主體進度'}會被換掉。`)) return say('已取消，進度沒有變動。');
        if (await put(d)) { $('backup-code-input').value = ''; say('套用成功！', false, true); } else say('寫入失敗，瀏覽器的空間可能不夠。', true);
    }

    window.BackupScreen = {
        init() {
            const host = $('backup-host'); if (!host || host.firstChild) return; host.innerHTML = HTML; tab('');
            $('bk-save').onclick = save; $('bk-share').onclick = share; $('bk-load').onclick = () => { click(); $('bk-file').value = ''; $('bk-file').click(); }; $('bk-file').onchange = e => load(e.target.files[0]);
            $('bk-gen').onclick = gen; $('backup-apply').onclick = apply; document.querySelectorAll('.bk-tabs button').forEach(b => b.onclick = () => { click(); tab(b.dataset.k); });
            try { $('bk-share').hidden = !(phone() && navigator.canShare && navigator.canShare({ files: [new File(['a'], 'a.txt', { type: 'text/plain' })] })); } catch (_) { }
        },
        open() { undo = null; $('bk-ask').hidden = true; $('bk-text').open = false; tab(''); now(); },
        makeFile, load
    };
})();
