// 冒險村莊：以後新增的村民都寫在這裡，一位一筆，其他檔案不用改。
// 寫法和欄位說明：docs/ai/VILLAGE_NEW_NPC.md。enabled 不是 true 就完全不會出現（圖也不會載）。
(function () {
    const PEOPLE = [
        /* 範本：複製這一筆、改內容、enabled 改成 true
        {
            enabled: false,
            id: 'newone',                       // 英文代號，不能跟別人重複，之後不要改（進度用它記）
            name: '名字',
            sprite: 'assets/images/NPC11.png',  // 村裡走動的小圖
            portrait: 'assets/images/NPC11-2.png', // 對話立繪
            size: [52, 60],                     // 小圖在畫面上的寬、高（高固定 60 左右）
            slot: 'forest1',                    // 住進哪間空屋：forest1 forest2 beach1 farm1 snow1；不住空屋就改寫 map、x、y
            intro: ['第一句', '第二句', '第三句', '第四句'], // 第一次見面
            channel: { url: '影片網址', id: '頻道 ID', name: '○○ YouTube 頻道', link: '頻道網址' }, // 沒有就整行刪掉
            code: '序號',                        // 沒有就整行刪掉；要先加進 js/redeem_code.js
            quest: { title: '任務名', goal: '一句目標', type: 'item', items: [['東西', 'cone', 'forest', 980, 1140]], offer: ['…', '…'], wait: '…', done: ['…', '…'] },
            chat: ['剛認識說的', '熟一點', '很熟'], gift: '收到小禮物', cake: '收到鬆餅', invite: '被邀請參加聚會', party: '聚會當天說的'
        } */
    ];
    const on = () => PEOPLE.filter(p => p && p.enabled === true && p.id);
    const slotOf = (p) => { for (const k in window.VillageMaps.AREAS) { const s = window.VillageMaps.AREAS[k].slots.find(s => s.id === p.slot); if (s) return { map: k, x: s.x + (s.small ? 210 : 270), y: s.y + 190 }; } return { map: p.map || 'outdoor', x: p.x || 1900, y: p.y || 1300 }; };
    const images = () => on().map(p => ({ key: 'npc_' + p.id, src: p.sprite }));
    const has = (id) => on().some(p => p.id === id), isYT = (id) => on().some(p => p.id === id && p.channel);
    // 開村莊時把每一筆攤進原本的設定
    function install(NPC_CONFIG, sync) {
        const D = window.VillageData; for (const p of on()) {
            const b = [], c = p.channel; if (c) b.push({ id: 'main-dialogue-youtube-' + p.id, text: '進入頻道', action: 'youtube' }); if (p.code) b.push({ id: 'main-dialogue-code-' + p.id, text: '領取序號', action: 'code', disabled: !!c }); b.push({ id: 'main-dialogue-exit', text: '離開', action: 'exit' });
            NPC_CONFIG[p.id] = { type: 'npc', imageKey: 'npc_' + p.id, portraitImage: p.portrait, portraitAlt: p.name, spriteSheetKey: 'npc_sprite', triggerDistance: 55, targetDistance: 45, dialogue: { messages: p.intro, finalButtons: b, code: p.code || '', youtubeUrl: c && c.url, channelId: c && c.id, channelName: c && c.name, channelLink: c && c.link, onFinalState: c ? () => sync(p.id) : null } };
        }
        return D;
    }
    // 台詞和任務要在 village.js 讀名單之前就放進去
    const D = window.VillageData; for (const p of on()) { D.QUESTS[p.id] = p.quest; D.CHAT[p.id] = p.chat; D.GIFT[p.id] = p.gift; D.CAKE[p.id] = p.cake; D.INVITE[p.id] = p.invite; D.PARTY.lines[p.id] = p.party; }
    window.VillagePeople = { PEOPLE, on, slotOf, images, has, isYT, install };
})();
