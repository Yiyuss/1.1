// 消耗工具/武器耐久度
// 最後一點耐久仍算這一下。壞了只更新畫面，呼叫端不要因此直接 return。
function consumeDurability(item, amount = 1) {
    if (!item || item.id === IDS.AIR || !BLOCKS[item.id]) return false;
    let def = BLOCKS[item.id];
    if (!def.durability) return false; // 沒有耐久度的物品不需要消耗
    
    // 初始化耐久度（如果還沒有設置）
    if (item.durability === undefined) {
        item.durability = def.durability;
    }
    
    // 消耗耐久度
    item.durability -= amount;
    // 工具用了，耐久條還是滿的。壞掉之前看不出來。
    updateUI();
    
    // 如果耐久度歸零或以下，將物品設為空氣
    if (item.durability <= 0) {
        item.id = IDS.AIR;
        item.count = 0;
        item.durability = undefined;
        spawnFloatText(player.x, player.y - 20, "工具損壞!", "#ff5252");
        return true; // 返回 true 表示物品已損壞
    }
    
    return false; // 返回 false 表示物品還可以使用
}

function slotIsEmpty(s) {
    return !s || s.id === IDS.AIR || s.id === 0 || !s.count;
}

// 手上是空的就放進選到的那格。從第一格找空位，選了別格也看不到剛拿出的東西。
function preferredEmptyIndex(skip) {
    let order = [];
    if (player.hotbarSlot >= 0 && player.hotbarSlot < player.inventory.length) order.push(player.hotbarSlot);
    for (let i = 0; i < player.inventory.length; i++) if (order.indexOf(i) === -1) order.push(i);
    for (let i of order) {
        if (skip && skip.has(i)) continue;
        let s = player.inventory[i];
        if (s && s.id === IDS.AIR) return i;
    }
    return -1;
}

const ADVENTURE_MAX_STACK = 999;

function roomInSlots(slots, id) {
    if (!id || id === IDS.AIR || !BLOCKS[id]) return 0;
    if (BLOCKS[id].durability) return slots.some(slotIsEmpty) ? 1 : 0;
    let room = 0;
    for (let i = 0; i < slots.length; i++) {
        let s = slots[i];
        if (s.id === id && s.count > 0 && s.count < ADVENTURE_MAX_STACK) room += ADVENTURE_MAX_STACK - s.count;
        else if (slotIsEmpty(s)) room += ADVENTURE_MAX_STACK;
    }
    return room;
}

function inventoryRoom(id) {
    return roomInSlots(player.inventory, id);
}

function slotsAfterCost(costMap) {
    let slots = player.inventory.map(s => ({ id: s.id, count: s.count || 0 }));
    for (let id in costMap) {
        let itemId = parseInt(id);
        let needed = costMap[id];
        let hasDurability = BLOCKS[itemId] && BLOCKS[itemId].durability;
        for (let s of slots) {
            if (needed <= 0) break;
            if (s.id !== itemId || s.count <= 0) continue;
            if (hasDurability) {
                s.id = IDS.AIR;
                s.count = 0;
                needed--;
            } else {
                let consume = Math.min(needed, s.count);
                s.count -= consume;
                needed -= consume;
                if (s.count <= 0) {
                    s.id = IDS.AIR;
                    s.count = 0;
                }
            }
        }
    }
    return slots;
}

function inventoryCanHold(id, count) {
    if (!id || id === IDS.AIR || count <= 0 || !BLOCKS[id]) return false;
    return inventoryRoom(id) >= count;
}

function addToInventory(id, count, durability) {
    if (!inventoryCanHold(id, count)) return false;

    let hasDurability = BLOCKS[id] && BLOCKS[id].durability;
    if (hasDurability) {
        let empty = player.inventory.find(slotIsEmpty);
        if (!empty) return false;
        empty.id = id;
        empty.count = Math.min(count, ADVENTURE_MAX_STACK);
        if (durability !== undefined && durability !== null) empty.durability = durability;
        else empty.durability = BLOCKS[id].durability;
        updateUI();
        return true;
    }

    let remaining = count;
    for (let i = 0; i < player.inventory.length && remaining > 0; i++) {
        let s = player.inventory[i];
        if (s.id === id && s.count > 0 && s.count < ADVENTURE_MAX_STACK) {
            let add = Math.min(ADVENTURE_MAX_STACK - s.count, remaining);
            s.count += add;
            remaining -= add;
        }
    }
    for (let i = 0; i < player.inventory.length && remaining > 0; i++) {
        let s = player.inventory[i];
        if (!slotIsEmpty(s)) continue;
        let add = Math.min(ADVENTURE_MAX_STACK, remaining);
        s.id = id;
        s.count = add;
        s.durability = undefined;
        remaining -= add;
    }
    if (remaining > 0) return false;
    updateUI();
    return true;
}

// UI 
function toggleCrafting() { 
    isCraftingOpen = !isCraftingOpen; 
    if (isCraftingOpen) BOOK.close();
    let menu = document.getElementById('crafting-menu');
    if (menu) menu.style.display = isCraftingOpen ? 'flex' : 'none';
    if (isCraftingOpen) { 
        currentCraftTab = 'basic'; 
        switchTab('basic'); 
    } 
}
// 方便除錯：將函數掛到 window，方便在 Console 直接呼叫
try { if (typeof window !== 'undefined') window.toggleCrafting = toggleCrafting; } catch(_) {}
function switchTab(type) { 
    currentCraftTab = type; 
    const tabs = document.querySelectorAll('#crafting-menu .tab'); 
    tabs.forEach(el => el.classList.remove('active')); 
    if(type === 'basic' && tabs[0]) tabs[0].classList.add('active'); 
    else if(type === 'tool' && tabs[1]) tabs[1].classList.add('active'); 
    else if(type === 'gear' && tabs[2]) tabs[2].classList.add('active'); 
    else if(type === 'build' && tabs[3]) tabs[3].classList.add('active'); 
    else if(type === 'furn' && tabs[4]) tabs[4].classList.add('active'); 
    else if(type === 'auto' && tabs[5]) tabs[5].classList.add('active'); 
    updateRecipeGrid(); 
    let detailIcon = document.getElementById('detail-icon');
    if (detailIcon) detailIcon.innerHTML = '';
    let detailName = document.getElementById('detail-name');
    if (detailName) detailName.innerText = "選擇配方";
    let detailCost = document.getElementById('detail-cost');
    if (detailCost) detailCost.innerHTML = '';
    let craftBtn = document.getElementById('craft-btn');
    if (craftBtn) craftBtn.disabled = true;
    selectedRecipeIdx = -1; 
}
// 「只看做得出來的」。東西多了以後，整頁灰的很難找
let craftOnlyReady = false;
function toggleReadyOnly(on) { craftOnlyReady = on; updateRecipeGrid(); }
function updateRecipeGrid() { 
    const grid = document.getElementById('recipe-grid'); 
    if (!grid) return; // 防止元素不存在
    grid.innerHTML = ''; 
    let filteredRecipes = RECIPES.map((r, i) => ({...r, originalIdx: i})).filter(r => r.type === currentCraftTab && recipeInSeason(r) && (!craftOnlyReady || recipeIsCraftable(r))); 
    if (!filteredRecipes.length) grid.textContent = '現在沒有做得出來的';
    filteredRecipes.forEach(r => { 
        if (!BLOCKS[r.out.id]) return; // 防止未定义的ID
        let div = document.createElement('div'); 
        div.className = 'recipe-slot';
        div.dataset.recipe = r.originalIdx; 
        let cvs = document.createElement('canvas'); 
        cvs.width=32; 
        cvs.height=32; 
        let c = cvs.getContext('2d'); 
        if(BLOCKS[r.out.id] && BLOCKS[r.out.id].icon) c.drawImage(BLOCKS[r.out.id].icon, 0, 0); 
        else { 
            c.fillStyle = (BLOCKS[r.out.id] && BLOCKS[r.out.id].color) || '#fff'; 
            c.fillRect(0,0,32,32); 
        } 
        div.appendChild(cvs); 
        div.title = r.name;
        div.onclick = () => selectRecipe(r.originalIdx); 
        let canCraft = true; 
        if (r.station && !isNearStation(r.station)) canCraft = false; 
        r.cost.forEach(costItem => { 
            if (!BLOCKS[costItem.id]) {
                canCraft = false; // 如果材料ID未定义，标记为无法合成
                return;
            }
            // 檢查材料數量（考慮耐久度物品的特殊情況）
            let hasDurability = BLOCKS[costItem.id] && BLOCKS[costItem.id].durability;
            let has = 0;
            if (hasDurability) {
                // 有耐久度的物品不能疊加，每個都是獨立的
                has = player.inventory.filter(i => i.id === costItem.id && i.count > 0).length;
            } else {
                // 沒有耐久度的物品可以疊加，計算所有格的總數量
                has = player.inventory
                    .filter(i => i.id === costItem.id && i.count > 0)
                    .reduce((sum, i) => sum + i.count, 0);
            }
            if (has < costItem.count) canCraft = false; 
        }); 
        if(!canCraft) div.classList.add('cannot-craft'); 
        if(selectedRecipeIdx === r.originalIdx) div.classList.add('selected'); 
        grid.appendChild(div); 
    }); 
}
function selectRecipe(idx) { 
    selectedRecipeIdx = idx;
    shownRecipeDetail = recipeDetailKey(RECIPES[idx]);
    let r = RECIPES[idx]; 
    if (!r || !BLOCKS[r.out.id]) return; // 防止未定义的ID
    
    
    let iconBox = document.getElementById('detail-icon'); 
    iconBox.innerHTML = ''; 
    let cvs = document.createElement('canvas'); 
    cvs.width=48; 
    cvs.height=48; 
    let c = cvs.getContext('2d'); 
    c.imageSmoothingEnabled = false; 
    if(BLOCKS[r.out.id] && BLOCKS[r.out.id].icon) c.drawImage(BLOCKS[r.out.id].icon, 0, 0, 48, 48); 
    else { 
        c.fillStyle = (BLOCKS[r.out.id] && BLOCKS[r.out.id].color) || '#fff'; 
        c.fillRect(0,0,48,48); 
    } 
    iconBox.appendChild(cvs); 
    let note = ""; 
    if (r.station && BLOCKS[r.station] && !isNearStation(r.station)) note = ` (需${BLOCKS[r.station].name})`; 
    document.getElementById('detail-name').innerText = r.name + note; 
    let costHTML = ""; 
    let canCraft = true; 
    if (r.station && BLOCKS[r.station] && !isNearStation(r.station)) { 
        costHTML += `<div style="color:#ff5252">需在 ${BLOCKS[r.station].name} 旁</div>`; 
        canCraft = false; 
    } 
    r.cost.forEach(costItem => { 
        if (!BLOCKS[costItem.id]) {
            canCraft = false; // 如果材料ID未定义，标记为无法合成
            costHTML += `<div class="cost-item missing"><span>未知材料 (ID: ${costItem.id})</span> <span>0/${costItem.count}</span></div>`;
            return;
        }
        // 檢查材料數量（考慮耐久度物品的特殊情況）
        let hasDurability = BLOCKS[costItem.id] && BLOCKS[costItem.id].durability;
        let has = 0;
        if (hasDurability) {
            // 有耐久度的物品不能疊加，每個都是獨立的
            has = player.inventory.filter(i => i.id === costItem.id && i.count > 0).length;
        } else {
            // 沒有耐久度的物品可以疊加，計算所有格的總數量
            has = player.inventory
                .filter(i => i.id === costItem.id && i.count > 0)
                .reduce((sum, i) => sum + i.count, 0);
        }
        let missing = has < costItem.count ? "missing" : ""; 
        if (has < costItem.count) canCraft = false; 
        costHTML += `<div class="cost-item ${missing}"><span>${BLOCKS[costItem.id].name}</span> <span>${has}/${costItem.count}</span></div>`; 
    }); 
    const od = BLOCKS[r.out.id], facts = [od.damage ? '傷害 ' + od.damage : '', od.defense ? '防禦 ' + od.defense : '', od.desc || ''].filter(Boolean).join('　'); if (facts) costHTML += `<div class="detail-fact">${facts}</div>`;
    document.getElementById('detail-cost').innerHTML = costHTML; 
    let btn = document.getElementById('craft-btn'); 
    btn.disabled = !canCraft; 
    btn.onclick = () => craftSelected(); 
    // 只更新选中状态。看格子自己記的編號，篩選過的格子順序才不會對錯
    document.querySelectorAll('.recipe-slot').forEach(slot => slot.classList.toggle('selected', +slot.dataset.recipe === selectedRecipeIdx));
}
function craftSelected() { 
    if (selectedRecipeIdx === -1) return; 
    let r = RECIPES[selectedRecipeIdx]; if (!recipeInSeason(r)) return;
    // 沒靠近工作台就不要空轉。材料夠也點了合成，人卻不知道要站到旁邊。
    if (r.station && !isNearStation(r.station)) {
        let stationName = (BLOCKS[r.station] && BLOCKS[r.station].name) ? BLOCKS[r.station].name : "工作台";
        spawnFloatText(player.x, player.y, "需要靠近" + stationName + "!", "#ff5252");
        return;
    } 
    
    // 先汇总每种材料的总需求量（处理同一材料出现多次的情况）
    let costMap = {};
    r.cost.forEach(c => {
        if (!costMap[c.id]) costMap[c.id] = 0;
        costMap[c.id] += c.count;
    });
    
    // 检查是否有足够的材料（考慮耐久度物品的特殊情況）
    let can = true;
    for (let id in costMap) {
        let itemId = parseInt(id);
        let needed = costMap[id];
        let hasDurability = BLOCKS[itemId] && BLOCKS[itemId].durability;
        
        if (hasDurability) {
            // 有耐久度的物品不能疊加，每個都是獨立的，需要找到足夠數量的物品
            let foundItems = player.inventory.filter(i => i.id === itemId && i.count > 0);
            if (foundItems.length < needed) {
                can = false;
                break;
            }
        } else {
            // 沒有耐久度的物品可以疊加，計算所有格的總數量
            let totalCount = player.inventory
                .filter(i => i.id === itemId && i.count > 0)
                .reduce((sum, i) => sum + i.count, 0);
            if (totalCount < needed) {
                can = false;
                break;
            }
        }
    }
    if (!can) {
        // 材料不夠就不要空轉。選完才把材料丟了，按鈕還亮著，點了沒有合成。
        spawnFloatText(player.x, player.y, "材料不足!", "#ff5252");
        selectRecipe(selectedRecipeIdx);
        return;
    }
    
    // 合成先算空位：材料用完會空出的格子也算進去，放不下就不扣材料
    if (roomInSlots(slotsAfterCost(costMap), r.out.id) < (r.out.count || 1)) {
        spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
        return;
    }
    
    // 背包有空槽位，開始消耗材料
    // 消耗材料，并清理空槽位（按汇总后的数量消耗）
    // 注意：有耐久度的物品不能疊加，數量固定為1，需要特殊處理
    for (let id in costMap) {
        let itemId = parseInt(id);
        let needed = costMap[id];
        let hasDurability = BLOCKS[itemId] && BLOCKS[itemId].durability;
        
        // 如果有耐久度，每個物品都是獨立的，需要找到多個物品
        if (hasDurability) {
            let foundItems = player.inventory.filter(i => i.id === itemId && i.count > 0);
            if (foundItems.length < needed) {
                // 材料不足（有耐久度的物品不能疊加，每個都是獨立的）
                return;
            }
            // 消耗指定數量的物品
            for (let i = 0; i < needed && i < foundItems.length; i++) {
                foundItems[i].id = IDS.AIR;
                foundItems[i].count = 0;
                foundItems[i].durability = undefined;
            }
        } else {
            // 沒有耐久度的物品可以疊加，從多個格中消耗
            let remaining = needed;
            // 找到所有包含該材料的物品格
            let items = player.inventory.filter(i => i.id === itemId && i.count > 0);
            // 從第一個格開始消耗，直到滿足需求
            for (let item of items) {
                if (remaining <= 0) break;
                let consume = Math.min(remaining, item.count);
                item.count -= consume;
                remaining -= consume;
                // 如果数量为0，清空槽位
                if (item.count <= 0) {
                    item.id = IDS.AIR;
                    item.count = 0;
                    item.durability = undefined;
                }
            }
        }
    }
    
    // 執行合成，添加新物品
    addToInventory(r.out.id, r.out.count); progress('craft', r.out.id, r.out.count);
    updateUI(); 
    selectRecipe(selectedRecipeIdx); 
}
// 有變才寫：每格重寫文字會讓瀏覽器一直重排（CHG-0380）
function setHud(el, t) { if (el._t !== t) { el._t = t; el.textContent = t; } }
function updateInfoUI() {
    // 座標要跟著人走。背包沒變的時候，畫面上的數字會停住。
    let info = document.getElementById('info-container');
    if (!info) return;
    let coins = player.coins || 0;
    let defense = player.defense || 0;
    const html = `
        X: ${Math.floor(player.x/TILE_SIZE)} Y: ${Math.floor(player.y/TILE_SIZE)} <br>
        💰: ${coins} <br>
        🛡️: ${defense}
    `;
    if (info._h !== html) { info._h = html; info.innerHTML = html; } // 有變才寫
}
function updateUI() { 
    const hb = document.getElementById('hotbar-container'); 
    if (!hb) return; // 防止元素不存在
    hb.innerHTML = ''; 
    player.inventory.slice(0, HOTBAR_SLOTS).forEach((item, idx) => { 
        let div = document.createElement('div'); 
        div.className = `slot ${idx === player.hotbarSlot ? 'active' : ''}`; 
        if (item.id !== IDS.AIR && item.count > 0) { 
            let iconCanvas = document.createElement('canvas'); 
            iconCanvas.width=32; 
            iconCanvas.height=32; 
            let iconCtx = iconCanvas.getContext('2d'); 
            if(BLOCKS[item.id] && BLOCKS[item.id].icon) iconCtx.drawImage(BLOCKS[item.id].icon, 0, 0); 
            else { 
                iconCtx.fillStyle = BLOCKS[item.id].color||'#fff'; 
                iconCtx.fillRect(0,0,32,32); 
            } 
            div.appendChild(iconCanvas); 
            
            // 如果有耐久度，顯示耐久度條（不顯示數字）
            if (BLOCKS[item.id] && BLOCKS[item.id].durability && item.durability !== undefined) {
                let maxDurability = BLOCKS[item.id].durability;
                let currentDurability = Math.max(0, item.durability); // 確保不小於0
                let durabilityPercent = currentDurability / maxDurability;
                
                // 創建耐久度條容器
                let durabilityBar = document.createElement('div');
                durabilityBar.style.position = 'absolute';
                durabilityBar.style.bottom = '0';
                durabilityBar.style.left = '0';
                durabilityBar.style.width = '100%';
                durabilityBar.style.height = '3px';
                durabilityBar.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
                durabilityBar.style.borderRadius = '0 0 2px 2px';
                durabilityBar.style.overflow = 'hidden';
                
                // 耐久度填充條
                let durabilityFill = document.createElement('div');
                durabilityFill.style.width = (durabilityPercent * 100) + '%';
                durabilityFill.style.height = '100%';
                // 根據耐久度百分比設置顏色：綠色(>50%) -> 黃色(>25%) -> 紅色(<=25%)
                if (durabilityPercent > 0.5) {
                    durabilityFill.style.backgroundColor = '#4caf50'; // 綠色
                } else if (durabilityPercent > 0.25) {
                    durabilityFill.style.backgroundColor = '#ffeb3b'; // 黃色
                } else {
                    durabilityFill.style.backgroundColor = '#f44336'; // 紅色
                }
                durabilityFill.style.transition = 'width 0.2s';
                durabilityBar.appendChild(durabilityFill);
                div.appendChild(durabilityBar);
            }
            
            // 顯示數量（如果沒有耐久度或數量>1）
            if (!BLOCKS[item.id] || !BLOCKS[item.id].durability || item.count > 1) {
                let count = document.createElement('span'); 
                count.className = 'count'; 
                count.innerText = item.count; 
                div.appendChild(count);
            }
        } 
        if (idx < 10) { let key = document.createElement('b'); key.className = 'key'; key.innerText = (idx + 1) % 10; div.appendChild(key); }
        if (item.id !== IDS.AIR && item.count > 0 && BLOCKS[item.id]) div.title = BLOCKS[item.id].name;
        div.onclick = () => { player.hotbarSlot = idx; updateUI(); }; 
        hb.appendChild(div); 
    }); 
    updateInfoUI();
}
// 魔力容器（使用HTML中的元素）
let manaContainer = document.getElementById('mana-container');
if (!manaContainer) {
    manaContainer = document.createElement('div');
    manaContainer.id = 'mana-container';
    document.getElementById('ui-layer').appendChild(manaContainer);
}

function updateHealthUI() { 
    const container = document.getElementById('hearts-container'); 
    if (!container) return; // 防止元素不存在
    container.innerHTML = ''; 
    // 最多十顆。上限超過 10 的部分把前幾顆變金色，一顆金的算兩點
    let gold = Math.max(0, player.maxHp - 10), left = player.hp;
    for(let i=0; i<Math.min(10, player.maxHp); i++) { 
        let div = document.createElement('div'); 
        let worth = i < gold ? 2 : 1;
        div.className = 'heart' + (left <= 0 ? ' lost' : i < gold && left >= 2 ? ' gold' : ''); left -= worth;
        container.appendChild(div); 
    }
    
    // --- 新增：更新魔力星 ---
    if (manaContainer) {
        manaContainer.innerHTML = '';
        let stars = Math.ceil(player.maxMana / 20); // 每顆星代表 20 魔力
        let currentStars = Math.ceil(player.mana / 20);
        
        for(let i=0; i<stars; i++) {
            let div = document.createElement('div');
            div.className = (i < currentStars) ? 'mana' : 'mana lost';
            manaContainer.appendChild(div);
        }
    }
    
    updateBuffUI();
}
function updateBuffUI() {
    // 藥水時間要繼續倒數。滿血滿魔時畫面不重畫，時間會停住，效果結束了還留著。
    let buffDiv = document.getElementById('buff-container');
    if (!buffDiv) {
        buffDiv = document.createElement('div');
        buffDiv.id = 'buff-container';
        let layer = document.getElementById('ui-layer');
        if (!layer) return;
        layer.appendChild(buffDiv);
    }
    let buffTexts = [];
    if (player.buffs && player.buffs.wellFed > 0) {
        let sec = Math.ceil(player.buffs.wellFed / 60);
        let min = Math.floor(sec / 60);
        let secRemain = sec % 60;
        buffTexts.push(`🍱 吃飽 (${min}m ${secRemain}s)`);
    }
    if (player.buffs && player.buffs.swiftness > 0) {
        let sec = Math.ceil(player.buffs.swiftness / 60);
        let min = Math.floor(sec / 60);
        let secRemain = sec % 60;
        buffTexts.push(`⚡ 敏捷 (${min}m ${secRemain}s)`);
    }
    if (player.buffs && player.buffs.shine > 0) {
        let sec = Math.ceil(player.buffs.shine / 60);
        let min = Math.floor(sec / 60);
        let secRemain = sec % 60;
        buffTexts.push(`✨ 光芒 (${min}m ${secRemain}s)`);
    }
    
    for (const k in NEW_BUFFS) if (player.buffs && player.buffs[k] > 0) { const sec = Math.ceil(player.buffs[k] / 60); buffTexts.push(`${NEW_BUFFS[k][0]} (${Math.floor(sec / 60)}m ${sec % 60}s)`); }
    if (buffTexts.length > 0) {
        buffDiv.innerHTML = buffTexts.join('<br>');
        buffDiv.style.display = 'block';
    } else {
        buffDiv.innerText = "";
        buffDiv.style.display = 'none';
    }
}
function createParticle(x, y, color, life=1.0) { 
    // 限制粒子数量，防止内存溢出
    const MAX_PARTICLES = 500;
    if (particles.length >= MAX_PARTICLES) {
        // 移除最旧的粒子
        particles.shift();
    }
    particles.push({ x: x, y: y, vx: (Math.random()-0.5)*6, vy: (Math.random()-0.5)*6, color: color, life: life, size: Math.random()*4+2 }); 
}
function takeDamage(amount) {
    if (player.invincibleTimer > 0) return false;
    
    // --- 防禦力公式：每 3 點防禦少受 1 點傷害。舊頭盔算出來跟以前一樣 ---
    if (!player.defense) player.defense = 0;
    let defenseReduction = Math.round(player.defense / 3);
    let reducedDamage = Math.max(1, amount - defenseReduction);
    
    if (isNaN(reducedDamage) || reducedDamage <= 0) reducedDamage = 1;
    
    player.hp -= reducedDamage;
    if (player.hp < 0) player.hp = 0;
    updateHealthUI();
    playSound('hit');
    
    // --- 加入這行：玩家受傷飄紅字 ---
    spawnFloatText(player.x + 10, player.y, "-" + String(Math.floor(reducedDamage)), "#ff5252");

    player.vy = -4;
    player.invincibleTimer = 60;
    
    // 檢查死亡（必須在 hp 被扣減後立即檢查）
    if (player.hp <= 0 && phoenix()) return false;
    if (player.hp <= 0) {
        // 檢查是否為自殺（通過 killPlayer 函數調用）
        let isSuicide = player._isSuicide || false;
        player._isSuicide = false; // 重置標記
        
        // 只有非自殺的死亡才生成墓碑
        if (!isSuicide) {
            // --- 墓碑生成邏輯 ---
            // 使用玩家腳下位置（player.y + player.h）而不是頭頂位置（player.y）
            let tx = Math.floor((player.x + player.w / 2) / TILE_SIZE);
            let ty = Math.floor((player.y + player.h) / TILE_SIZE);
            
            // 調試輸出：確認墓碑ID和生成位置
            console.log(`[墓碑生成] IDS.TOMBSTONE = ${IDS.TOMBSTONE}, 玩家位置: (${player.x}, ${player.y}), 計算位置: (${tx}, ${ty})`);
            console.log(`[墓碑生成] 當前方塊ID: ${getTile(tx, ty)}`);
            
            // 尋找最近的地面 (防止懸空)
            // 優先順序：腳下 → 腳下上方一格 → 左側 → 右側
            let placed = false;
            if (ty >= 0 && ty < CHUNK_H && getTile(tx, ty) === IDS.AIR) {
                // 墓碑不懸在天上。人在空中死掉時腳下是空氣，往下放到地面上的那格空氣。
                let placeY = ty;
                for (let y = ty + 1; y < CHUNK_H; y++) {
                    if (getTile(tx, y) !== IDS.AIR) break;
                    placeY = y;
                }
                tiles[placeY * CHUNK_W + tx] = IDS.TOMBSTONE; // 直接設置，不使用 setTile 避免觸發光照更新
                console.log(`[墓碑生成] 直接設置在: (${tx}, ${placeY}), 設置後方塊ID: ${tiles[placeY * CHUNK_W + tx]}`);
                placed = true;
            } else if (ty > 0 && getTile(tx, ty-1) === IDS.AIR) {
                tiles[(ty-1) * CHUNK_W + tx] = IDS.TOMBSTONE;
                console.log(`[墓碑生成] 直接設置在: (${tx}, ${ty-1}), 設置後方塊ID: ${tiles[(ty-1) * CHUNK_W + tx]}`);
                placed = true;
            } else {
                // 如果上方也不行，嘗試左右
                if (tx+1 < CHUNK_W && getTile(tx+1, ty) === IDS.AIR) {
                    tiles[ty * CHUNK_W + (tx+1)] = IDS.TOMBSTONE;
                    console.log(`[墓碑生成] 直接設置在: (${tx+1}, ${ty}), 設置後方塊ID: ${tiles[ty * CHUNK_W + (tx+1)]}`);
                    placed = true;
                } else if (tx > 0 && getTile(tx-1, ty) === IDS.AIR) {
                    tiles[ty * CHUNK_W + (tx-1)] = IDS.TOMBSTONE;
                    console.log(`[墓碑生成] 直接設置在: (${tx-1}, ${ty}), 設置後方塊ID: ${tiles[ty * CHUNK_W + (tx-1)]}`);
                    placed = true;
                }
            }
            
            if (!placed) {
                console.warn(`[墓碑生成] 無法找到合適位置，強制放置在: (${tx}, ${ty})`);
                // 墓碑不吞箱子：先把腳下那格的東西退出來，再蓋墓碑。基岩不蓋。
                if (ty >= 0 && ty < CHUNK_H && releaseCoveredTile(tx, ty)) {
                    tiles[ty * CHUNK_W + tx] = IDS.TOMBSTONE;
                    console.log(`[墓碑生成] 強制設置後方塊ID: ${tiles[ty * CHUNK_W + tx]}`);
                }
            }
        }
        
        // 執行重生邏輯
        respawnPlayer();
        return true;
    }
    return false;
}

function releaseCoveredTile(tx, ty) {
    let id = getTile(tx, ty);
    if (id === IDS.BEDROCK) return false;
    if (id === IDS.AIR) return true;
    let px = tx * TILE_SIZE + 10;
    let py = ty * TILE_SIZE + 10;
    if (id === IDS.CHEST) {
        let key = tx + '_' + ty;
        let items = chestData[key];
        if (items && Array.isArray(items)) {
            spillChest(items, px, py);
            delete chestData[key];
        }
        closeChestAt(tx, ty);
        spawnDrop(px, py, IDS.CHEST);
    } else if (id === IDS.TELEPORTER) {
        let ti = teleporters.findIndex(t => t.x === tx && t.y === ty);
        if (ti !== -1) teleporters.splice(ti, 1);
        spawnDrop(px, py, IDS.TELEPORTER);
    } else if (id === IDS.SIGN) {
        delete signData[tx + '_' + ty];
        spawnDrop(px, py, IDS.SIGN);
    } else if (id === IDS.DOOR_CLOSED || id === IDS.DOOR_OPEN) {
        let aboveId = getTile(tx, ty - 1);
        let belowId = getTile(tx, ty + 1);
        if (aboveId === IDS.DOOR_CLOSED || aboveId === IDS.DOOR_OPEN) {
            tiles[(ty - 1) * CHUNK_W + tx] = IDS.AIR;
            clearPaintIfBare(tx, ty - 1);
        }
        if (belowId === IDS.DOOR_CLOSED || belowId === IDS.DOOR_OPEN) {
            tiles[(ty + 1) * CHUNK_W + tx] = IDS.AIR;
            clearPaintIfBare(tx, ty + 1);
        }
        spawnDrop(px, py, IDS.DOOR_CLOSED);
    } else if (id !== IDS.WATER && id !== IDS.LAVA && id !== IDS.GRASS) {
        spawnDrop(px, py, id);
    }
    return true;
}

// 重生玩家函數（用於死亡和自殺）
// 死掉用畫面上的字說。瀏覽器警告視窗會把整個遊戲停住，還會吃掉放開的按鍵。
function showDeath() {
    let el = document.getElementById('death-msg');
    if (!el) {
        el = document.createElement('div');
        el.id = 'death-msg';
        el.innerHTML = '你倒下了<span>已回到重生點</span>';
        document.body.appendChild(el);
    }
    el.classList.remove('show');
    void el.offsetWidth; // 重新播一次動畫
    el.classList.add('show');
}
const RESPAWN_SAFE = 180; // 重生後 3 秒不受傷
function respawnPlayer() {
    AMAP.died(); BOSS.leave(); progress('death');
    showDeath();
    // 傳送選單開著會死在原地。重生後選單還開著，人動不了。
    closeTeleportMenu();
    player.x = spawnPoint.x;
    player.y = spawnPoint.y;
    player.hp = player.maxHp;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.jumpKeyHeld = false;
    // 清除所有按键状态，防止复活后继续移动
    // 死掉後按確定，人還在挖。確定視窗把放開滑鼠吃掉了。
    releaseAfterDialog();
    // 重置钩子和钓鱼状态
    releaseHook();
    if (player.fishing) player.fishing.active = false;
    player.wKeyLocked = false;
    player.invincibleTimer = RESPAWN_SAFE; // 重生點有怪也不會馬上再死一次
    updateHealthUI();
}

function releaseHook() {
    if (!player.hook) return;
    player.hook.active = false;
    player.hook.state = 0;
}

// 自殺函數（用於K鍵）
function killPlayer() {
    // 剛被打到的閃爍不能擋自殺，否則血歸零卻不會死，吃飽還會把血補回來。
    player._isSuicide = true;
    player.invincibleTimer = 0;
    player.hp = 0;
    takeDamage(0);
}

// 操作說明可以收起來。收起來會記住。
function toggleHelp(force) {
    let el = document.getElementById('tutorial');
    if (!el) return;
    let closed = (typeof force === 'boolean') ? force : !el.classList.contains('closed');
    el.classList.toggle('closed', closed);
    try { localStorage.setItem('adventure_help_closed', closed ? '1' : '0'); } catch (_) {}
}
// 預設收起來。玩家自己展開過，下次就照他的選擇。
try {
    const helpHead = document.querySelector('#tutorial .help-head');
    if (helpHead) helpHead.onclick = () => toggleHelp();
    if (localStorage.getItem('adventure_help_closed') === '0') toggleHelp(false);
} catch (_) {}

window.addEventListener('keydown', e => { 
    keys[e.code] = true; 

    // 極限保險版 E 鍵：
    // - 不只看 e.key / e.code，也一併檢查 keyCode / which
    // - 目標：只要這次按鍵在任何屬性上看起來像是 E，就一律當成「合成表開關」
    const isE =
        e.code === 'KeyE' ||
        e.key === 'e' || e.key === 'E' ||
        e.keyCode === 69 || e.which === 69  ||   // 'E'
        e.keyCode === 101 || e.which === 101;    // 'e'

    if (isE) {
        // 按住會一直重來。合成表會閃，自殺和刪存檔也會連跳視窗。
        if (e.repeat) return;
        try {
            // 若有箱子開著，先關閉
            if (typeof currentChest !== 'undefined' && currentChest) {
                autoSave();
                const chest = document.getElementById('chest-menu');
                if (chest) chest.style.display = 'none';
                currentChest = null;
            }
            // 然後統一切換合成表開 / 關
            if (typeof toggleCrafting === 'function') {
                toggleCrafting();
            }
        } catch(_) {}
        // 避免後續邏輯或其他監聽再次處理這次按鍵導致狀態被反轉
        return;
    }

    if (e.code === 'KeyM' && !e.repeat) { AMAP.toggle(); return; }
    if (e.code === 'KeyI' && !e.repeat) { BOOK.show('bag'); return; }
    if (e.code === 'KeyR' && !e.repeat) { rideKey(); return; }
    if (e.code === 'KeyJ' && !e.repeat) { BOOK.show('quest'); return; }
    if (e.code === 'Escape') {
        // 大地圖蓋在最上面，先關它
        if (AMAP.isOpen()) { AMAP.toggle(); return; }
        if (BOOK.isOpen()) { BOOK.close(); return; }
        // ESC 键关闭商人界面（优先）
        if (isMerchantOpen) {
            isMerchantOpen = false;
            updateMerchantUI();
            return;
        }
        // ESC 键关闭传送菜单
        if (isTeleportMenuOpen) {
            closeTeleportMenu();
            return; // 阻止其他 ESC 邏輯
        }
        // ESC 键关闭宝箱菜单或合成菜单
        if (currentChest) {
            autoSave();
            document.getElementById('chest-menu').style.display = 'none';
            currentChest = null;
        }
        if (isCraftingOpen) {
            toggleCrafting();
        }
    }
    if (e.code === 'F2') saveGame(); 
    if (e.code === 'KeyH' && !e.repeat) toggleHelp();
    if (e.code === 'F4') { if (e.repeat) return; resetGame(); }
    // K鍵自殺（重生到重生點）
    if (e.code === 'KeyK' || e.key === 'k' || e.key === 'K' || e.keyCode === 75 || e.which === 75) {
        if (e.repeat) return;
        killPlayer();
        return;
    } 
    if(e.key >= '1' && e.key <= '9') { 
        let idx = parseInt(e.key)-1;
        if(idx < player.inventory.length) { 
            player.hotbarSlot = idx; 
            updateUI(); 
        } 
    } 
    if(e.key === '0') { 
        if (player.inventory.length >= 10) { 
            player.hotbarSlot = 9; 
            updateUI(); 
        } 
    }
    
    // Q鍵丟出選取到的物品（檢查Q鍵是否已被占用）
    // 目前Q鍵沒有其他功能，可以安全使用
    if (e.code === 'KeyQ' || e.key === 'q' || e.key === 'Q' || e.keyCode === 81 || e.which === 81) {
        // 防止事件繼續傳播，確保 Q 鍵處理不會被其他邏輯影響
        e.preventDefault();
        e.stopPropagation();
        
        // 檢查是否有選取的物品
        let selectedItem = player.inventory[player.hotbarSlot];
        if (selectedItem && selectedItem.id !== IDS.AIR && selectedItem.count > 0) {
            // 丟出物品
            let dropCount = 1; // 每次丟出1個
            
            // 根據滑鼠位置決定丟出方向（如果滑鼠在左側，向左丟；否則向右丟）
            // 使用滑鼠屏幕座標判斷：如果滑鼠在屏幕左半邊，向左丟；在右半邊，向右丟
            // 這樣更簡單直接，不依賴 camera 和世界座標轉換
            let throwRight = player.facingRight; // 默認使用玩家面向
            if (mouse && mouse.x !== undefined) {
                // 獲取屏幕寬度（如果 width 未初始化，使用 window.innerWidth）
                let screenWidth = width || window.innerWidth || canvas.width || 800;
                // 滑鼠在屏幕左半邊，向左丟；在右半邊，向右丟
                throwRight = mouse.x > (screenWidth / 2);
            }
            
            // 創建掉落物（從玩家位置開始，通過物理系統形成拋物線動畫）
            // 從玩家手部位置開始（稍微向上和向前，確保不會立即碰撞）
            // 往右丟：從玩家右側更遠的位置開始；往左丟：從玩家左側更遠的位置開始
            let offsetX = throwRight ? 20 : -20; // 增加偏移距離，避免立即碰撞
            let dropX = player.x + player.w / 2 + offsetX;
            let dropY = player.y + player.h / 2 - 10; // 手部位置
            let drop = { 
                x: dropX, 
                y: dropY, 
                w: 12, 
                h: 12, 
                // 給一個較大的初始速度，讓物品飛出至少200像素
                // 水平速度：根據丟出方向，18-22像素/幀，確保能飛出至少200像素距離
                vx: (throwRight ? 18 : -18) + (Math.random() - 0.5) * 4,
                // 垂直速度：向上拋出，形成拋物線
                vy: -7 - Math.random() * 2, // -7 到 -9 像素/幀，形成明顯的拋物線
                id: selectedItem.id, 
                life: 3000, 
                spawnTime: frameCount,
                justThrown: true, // 標記為剛丟出的物品，防止立即被吸引
                throwTime: frameCount, // 記錄丟出時間
                durability: selectedItem.durability // 保存耐久度，避免撿回來時恢復滿
            };
            drops.push(drop);
            
            // 減少物品數量（確保不會變成負數）
            selectedItem.count = Math.max(0, selectedItem.count - dropCount);
            if (selectedItem.count <= 0) {
                // 如果數量歸零，清空槽位
                selectedItem.id = IDS.AIR;
                selectedItem.count = 0;
                selectedItem.durability = undefined;
            }
            
            updateUI();
            playSound('drink'); // 使用撿取音效
        }
        // 無論是否有物品，都返回，防止其他邏輯影響
        return;
    }
});
// 補強說明：
// - 原本這裡會再用 keypress 觸發一次合成介面，避免部分輸入法環境 keydown 失敗。
// - 但在目前整合主體遊戲的情境下，keydown 已經做了「極限保險」判斷，若再在 keypress
//   裡切換一次，容易造成「開了又關」看起來沒反應的狀況。
// - 因此這裡保留監聽（若未來需要可擴充），但不再對 E 做任何處理。
window.addEventListener('keypress', e => {
    // no-op for now
});
window.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('wheel', e => { 
    if (player.inventory.length === 0) return;
    // 合成表在滾的時候，手上的東西跟著換。關了選單，拿的不是剛才那格。
    if (e.target && e.target.closest && e.target.closest('#crafting-menu, #world-map, #adv-book')) return;
    if (e.deltaY > 0) {
        // 防止inventory为空时出错
        if (player.inventory.length > 0) {
            player.hotbarSlot = (player.hotbarSlot + 1) % HOTBAR_SLOTS;
        } else {
            player.hotbarSlot = 0;
        }
    } else {
        // 防止inventory为空时出错
        if (player.inventory.length > 0) {
            player.hotbarSlot = (player.hotbarSlot - 1 + HOTBAR_SLOTS) % HOTBAR_SLOTS;
        } else {
            player.hotbarSlot = 0;
        }
    }
    updateUI(); 
}, { passive: true });
window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
// 點介面不要挖地。快捷欄、選單、手機按鈕的那一下不該同時打到畫面裡的方塊。
function adventurePointerOnUi(target) {
    return !!(target && target.closest && target.closest('#hotbar-container, #crafting-menu, #chest-menu, #merchant-menu, #teleport-menu, #minimap, #tutorial, #world-map, #adv-book, #adv-menu, #adv-phone-stick, #adv-phone-jump, #adv-phone-actions'));
}
window.addEventListener('mousedown', e => {
    if (adventurePointerOnUi(e.target)) return;
    if(e.button===0)mouse.left=true;
    if(e.button===2)mouse.right=true;
});
window.addEventListener('mouseup', e => { if(e.button===0)mouse.left=false; if(e.button===2)mouse.right=false; });
// 視窗失焦就停步。滑鼠離開視窗就停挖，走路的鍵還留著。
function releaseHeldPointer() {
    mouse.left = false;
    mouse.right = false;
}
function releaseHeldInput() {
    keys = {};
    releaseHeldPointer();
}
// 跳出的視窗會把放開鍵和滑鼠吃掉。回來以後人還在跑、還在挖。
function releaseAfterDialog() {
    releaseHeldInput();
}
window.addEventListener('blur', releaseHeldInput);
document.addEventListener('mouseleave', releaseHeldPointer);
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('resize', () => { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; ctx.imageSmoothingEnabled = false; });

let lastTime = 0;
let frameCount = 0;
let stepDebt = 0;
let fpsShown = 60;
const STEP_MS = 1000 / 60;
// 遊戲固定每秒走 60 步，跟螢幕更新率無關。以前一次更新率走一步，144Hz 的螢幕整個世界快 2.4 倍。
function stepsForFrame(dt) {
    if (!(dt > 0) || dt > 250) { stepDebt = 0; return 1; } // 切走分頁回來不補跑
    if (Math.abs(dt - STEP_MS) < 2.5) { stepDebt = 0; return 1; } // 60Hz 螢幕一格一步，不要忽多忽少
    stepDebt += dt;
    let n = Math.floor(stepDebt / STEP_MS);
    stepDebt -= n * STEP_MS;
    return Math.min(n, 4);
}
function loop(ts) {
    try {
        let dt = ts - lastTime; lastTime = ts;
        let steps = stepsForFrame(dt);
        if (dt > 0) fpsShown += (1000 / dt - fpsShown) * 0.1;
        if (steps === 0) { requestAnimationFrame(loop); return; }
        for (let i = 0; i < steps; i++) {
            frameCount++;
            // 時間更新：每步加一，72000 步 = 1 天（20 分鐘）
            gameTime = (gameTime + 1) % DAY_LEN;
            // 光照只算鏡頭附近，每 3 步一次
            if (frameCount % 3 === 0) { ART.lightWindow(); updateWorldLogic(); }
            updateMobSpawning(); 
            updatePhysics(); updateInteraction(); updateProjectiles();
            AMAP.tick(); EVT.tick(); progressTick(); BOSS.endStep();
        }
        autoSaveTick();
        draw();
        // 更新 FPS 顯示
        let fpsCounter = document.getElementById('fps-counter');
        if (fpsCounter) {
            setHud(fpsCounter, `FPS: ${Math.round(fpsShown)}`);
        }
        
        // 計算時間顯示（0-24000，轉換為小時和分鐘）
        let time = gameTime / DAY_LEN; // 0.0 - 1.0
        let hours = Math.floor(time * 24); // 0-23
        let minutes = Math.floor((time * 24 - hours) * 60); // 0-59
        let timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        // 6点~18点是白天（time >= 0.25 && time < 0.75），其他时间是夜晚
        let isDay = time >= 0.25 && time < 0.75;
        let dayNight = isDay ? "☀️ 白天" : "🌙 夜晚";
        // 更新中間最上方的白天/夜晚顯示
        let daynightEl = document.getElementById('daynight-display');
        if (daynightEl) {
            setHud(daynightEl, `${dayNight} ${timeStr}`);
        }
        updateInfoUI();
        updateBuffUI();
        if (frameCount % 12 === 0) refreshOpenMenuButtons(); // 配方上百個，每格重算會卡
        requestAnimationFrame(loop);
    } catch(e) {
        console.error("Game Loop Error:", e);
        requestAnimationFrame(loop);
    }
}

// --- 新增：產生飄浮文字 ---
function spawnFloatText(x, y, text, color) {
    // 對於"背包已滿"相關提示，添加冷卻時間（120幀 = 約2秒）
    if (text.includes("背包已滿")) {
        const COOLDOWN_FRAMES = 120; // 冷卻時間：120幀（約2秒）
        if (frameCount - lastInventoryFullTime < COOLDOWN_FRAMES) {
            return; // 在冷卻期內，不顯示
        }
        lastInventoryFullTime = frameCount; // 更新最後觸發時間
    }
    
    // 限制浮字数量，防止内存溢出
    const MAX_FLOAT_TEXTS = 20; // 減少最大數量，避免殘影
    if (floatTexts.length >= MAX_FLOAT_TEXTS) {
        // 移除最旧的浮字
        floatTexts.shift();
    }
    
    // 檢查是否已有相同位置和文字的浮字（避免重複）
    let existing = floatTexts.find(t => 
        Math.abs(t.x - x) < 10 && 
        Math.abs(t.y - y) < 10 && 
        t.text === text
    );
    if (existing) {
        // 如果已有相同的浮字，重置它的生命值而不是創建新的
        existing.life = 60;
        existing.vy = -2;
        return;
    }
    
    floatTexts.push({
        x: x, y: y,
        text: text,
        color: color,
        life: 60, // 存在 60 幀 (約1秒)
        vy: -2 // 往上飄的速度
    });
}

// --- 倉庫系統邏輯 ---
let chestData = {}; 
let currentChest = null;
        // --- 傳送門系統 ---
// 格式: { x: tileX, y: tileY, name: "名稱" }
let teleporters = [];
let isTeleportMenuOpen = false; // 控制選單開關

// 建立傳送選單 DOM
const teleportMenu = document.createElement('div');
teleportMenu.id = 'teleport-menu';
teleportMenu.style.cssText = `
    display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
    background: rgba(0, 0, 0, 0.85); border: 2px solid #00e5ff; padding: 20px;
    border-radius: 10px; color: white; flex-direction: column; gap: 10px; min-width: 200px;
    box-shadow: 0 0 20px rgba(0, 229, 255, 0.5); z-index: 1000;
`;
document.body.appendChild(teleportMenu);

// 關閉選單的函數
function closeTeleportMenu() {
    teleportMenu.style.display = 'none';
    isTeleportMenuOpen = false;
}

// 建立或更新傳送門清單並開啟選單（右鍵點擊傳送門）
function openTeleportMenuAt(tileX, tileY) {
    if (!teleporters || teleporters.length === 0) {
        spawnFloatText(tileX * TILE_SIZE, tileY * TILE_SIZE, "尚未設定傳送門目的地", "#00e5ff");
        return;
    }
    // 重建按鈕列表
    teleportMenu.innerHTML = "";
    const title = document.createElement('div');
    title.textContent = "選擇傳送目的地";
    title.style.marginBottom = "10px";
    title.style.fontWeight = "bold";
    teleportMenu.appendChild(title);

    teleporters.forEach((t, idx) => {
        const btn = document.createElement('button');
        btn.textContent = t.name || `目的地 ${idx+1}`;
        btn.style.margin = "4px 0";
        btn.onclick = () => teleportTo(t.x, t.y);
        teleportMenu.appendChild(btn);
    });

    const closeBtn = document.createElement('button');
    closeBtn.textContent = "取消";
    closeBtn.style.marginTop = "8px";
    closeBtn.onclick = () => closeTeleportMenu();
    teleportMenu.appendChild(closeBtn);

    teleportMenu.style.display = 'flex';
    isTeleportMenuOpen = true;
}

// 開啟選單函數
function openTeleportUI(currentX, currentY) {
    if (teleporters.length <= 1) {
        spawnFloatText(player.x, player.y, "沒有其他傳送點", "#999");
        return;
    }

    isTeleportMenuOpen = true;
    teleportMenu.innerHTML = '<h3 style="margin:0 0 10px 0; text-align:center; color:#00e5ff">選擇傳送點</h3>';
    
    // 列出所有傳送點 (排除當前位置)
    teleporters.forEach(t => {
        if (t.x === currentX && t.y === currentY) return; // 不顯示自己
        
        let btn = document.createElement('button');
        btn.innerText = t.name;
        btn.style.cssText = `
            background: #333; color: white; border: 1px solid #555; padding: 10px;
            cursor: pointer; font-size: 16px; width: 100%; text-align: left;
            transition: 0.2s;
        `;
        btn.onmouseover = () => { btn.style.background = '#00e5ff'; btn.style.color = '#000'; };
        btn.onmouseout = () => { btn.style.background = '#333'; btn.style.color = 'white'; };
        
        btn.onclick = () => {
            performTeleport(t.x, t.y);
        };
        teleportMenu.appendChild(btn);
    });
    
    // 關閉按鈕
    let closeBtn = document.createElement('button');
    closeBtn.innerText = "取消 (ESC)";
    closeBtn.style.cssText = "margin-top:10px; background:#444; color:#ccc; border:none; padding:8px; cursor:pointer; width:100%";
    closeBtn.onclick = closeTeleportMenu;
    teleportMenu.appendChild(closeBtn);

    teleportMenu.style.display = 'flex';
}

// 執行傳送
function performTeleport(targetX, targetY) {
    // 確保目標位置有效
    if (targetX < 0 || targetX >= CHUNK_W || targetY < 0 || targetY >= CHUNK_H) {
        spawnFloatText(player.x, player.y, "傳送失敗: 無效位置", "#ff5252");
        closeTeleportMenu();
        return;
    }
    
    // 傳送特效 (原地)
    for(let i=0; i<10; i++) createParticle(player.x, player.y, "#00e5ff", 1.0);
    playSound('magic'); // 播放音效
    
    // 移動玩家
    player.x = targetX * TILE_SIZE;
    player.y = targetY * TILE_SIZE;
    player.vx = 0; 
    player.vy = 0;
    // 重置跳躍計數和鉤爪狀態
    player.jumpCount = 0;
    releaseHook();
    
    // 防止位置溢出
    if (player.x < 0) player.x = 0;
    if (player.x > CHUNK_W*TILE_SIZE - player.w) player.x = CHUNK_W*TILE_SIZE - player.w;
    if (player.y < 0) player.y = 0;
    if (player.y > CHUNK_H*TILE_SIZE) {
        player.y = CHUNK_H*TILE_SIZE;
        takeDamage(999); // 傳送到地圖外會受傷
    }
    
    // 傳送特效 (目的地)
    for(let i=0; i<10; i++) createParticle(player.x, player.y, "#00e5ff", 1.0);
    
    closeTeleportMenu();
    // 稍微重置相機
    camera.x = player.x - width/2;
    camera.y = player.y - height/2;
    // 防止相機溢出
    camera.x = Math.max(0, Math.min(camera.x, CHUNK_W*TILE_SIZE - width));
    camera.y = Math.max(0, Math.min(camera.y, CHUNK_H*TILE_SIZE - height));
}

function closeChestAt(tx, ty) {
    // 箱子拆掉要關介面。東西已經掉出來，介面還開著再拿一次會變兩份。
    if (!currentChest || currentChest.x !== tx || currentChest.y !== ty) return;
    let menu = document.getElementById('chest-menu');
    if (menu) menu.style.display = 'none';
    currentChest = null;
}

function closeChestIfFar() {
    if (!currentChest) return;
    let dx = (player.x + player.w / 2) - (currentChest.x * TILE_SIZE + TILE_SIZE / 2);
    let dy = (player.y + player.h / 2) - (currentChest.y * TILE_SIZE + TILE_SIZE / 2);
    if (Math.sqrt(dx * dx + dy * dy) < MINING_RANGE * TILE_SIZE) return;
    autoSave();
    let menu = document.getElementById('chest-menu');
    if (menu) menu.style.display = 'none';
    currentChest = null;
}

function closeMerchantIfFar() {
    if (!isMerchantOpen) return;
    for (let m of mobs) {
        if (m.type !== shopOwner || m.w === undefined || m.h === undefined) continue;
        let dx = (m.x + m.w / 2) - (player.x + player.w / 2);
        let dy = (m.y + m.h / 2) - (player.y + player.h / 2);
        if (Math.sqrt(dx * dx + dy * dy) <= MINING_RANGE * TILE_SIZE) return;
    }
    isMerchantOpen = false;
    updateMerchantUI();
}

function toggleChest(tileX, tileY) {
    const menu = document.getElementById('chest-menu');
    if (currentChest && currentChest.x === tileX && currentChest.y === tileY) {
        // 关闭宝箱时自动保存。走 autoSave，讀壞的存檔才不會被新世界蓋掉
        autoSave();
        menu.style.display = 'none';
        currentChest = null;
        return;
    }
    // 如果之前有打開其他箱子，先保存之前的箱子數據
    if (currentChest) {
        autoSave();
    }
    let key = `${tileX}_${tileY}`;
    if (!chestData[key]) {
        chestData[key] = Array(CHEST_SLOTS).fill().map(() => ({ id: IDS.AIR, count: 0 }));
    }
    currentChest = { x: tileX, y: tileY, data: chestData[key] };
    updateChestUI();
    menu.style.display = 'flex';
}

function updateChestUI() {
    if (!currentChest) return;
    const grid = document.getElementById('chest-grid');
    if (!grid) return; // 防止元素不存在
    grid.innerHTML = '';
    // 確保箱子數據是數組且長度正確
    if (!Array.isArray(currentChest.data)) {
        currentChest.data = Array(CHEST_SLOTS).fill().map(() => ({ id: IDS.AIR, count: 0 }));
    }
    // 確保有10個槽位
    while (currentChest.data.length < CHEST_SLOTS) {
        currentChest.data.push({ id: IDS.AIR, count: 0 });
    }
    if (currentChest.data.length > CHEST_SLOTS) {
        currentChest.data = currentChest.data.slice(0, CHEST_SLOTS);
    }
    currentChest.data.forEach((item, idx) => {
        // 確保item格式正確
        if (!item || typeof item !== 'object') {
            item = { id: IDS.AIR, count: 0 };
            currentChest.data[idx] = item;
        }
        if (item.id === undefined) item.id = IDS.AIR;
        if (item.count === undefined) item.count = 0;
        let div = document.createElement('div');
        div.className = 'slot';
        // 繪製箱子內容
        if (item && item.id !== IDS.AIR && item.id !== 0 && item.count > 0) {
            let cvs = document.createElement('canvas'); cvs.width=32; cvs.height=32;
            let c = cvs.getContext('2d');
            if(BLOCKS[item.id] && BLOCKS[item.id].icon) c.drawImage(BLOCKS[item.id].icon, 0, 0);
            else if(BLOCKS[item.id]) { c.fillStyle = BLOCKS[item.id].color || '#fff'; c.fillRect(0,0,32,32); }
            div.appendChild(cvs);
            
            // 如果有耐久度，顯示耐久度條（與玩家背包相同）
            if (BLOCKS[item.id] && BLOCKS[item.id].durability && item.durability !== undefined) {
                let maxDurability = BLOCKS[item.id].durability;
                let currentDurability = Math.max(0, item.durability);
                let durabilityPercent = currentDurability / maxDurability;
                
                // 創建耐久度條容器
                let durabilityBar = document.createElement('div');
                durabilityBar.style.position = 'absolute';
                durabilityBar.style.bottom = '0';
                durabilityBar.style.left = '0';
                durabilityBar.style.width = '100%';
                durabilityBar.style.height = '3px';
                durabilityBar.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
                durabilityBar.style.borderRadius = '0 0 2px 2px';
                durabilityBar.style.overflow = 'hidden';
                
                // 耐久度填充條
                let durabilityFill = document.createElement('div');
                durabilityFill.style.width = (durabilityPercent * 100) + '%';
                durabilityFill.style.height = '100%';
                if (durabilityPercent > 0.5) {
                    durabilityFill.style.backgroundColor = '#4caf50'; // 綠色
                } else if (durabilityPercent > 0.25) {
                    durabilityFill.style.backgroundColor = '#ffeb3b'; // 黃色
                } else {
                    durabilityFill.style.backgroundColor = '#f44336'; // 紅色
                }
                durabilityFill.style.transition = 'width 0.2s';
                durabilityBar.appendChild(durabilityFill);
                div.appendChild(durabilityBar);
            }
            
            // 顯示數量（如果沒有耐久度或數量>1）
            if (!BLOCKS[item.id] || !BLOCKS[item.id].durability || item.count > 1) {
                let count = document.createElement('span'); count.className = 'count'; count.innerText = item.count;
                div.appendChild(count);
            }
        }
        div.onclick = () => handleChestClick(idx);
        grid.appendChild(div);
    });
}

function handleChestClick(idx) {
    if (!currentChest) return;
    // 確保索引有效
    if (idx < 0 || idx >= CHEST_SLOTS) return;
    // 確保數據數組存在且長度正確
    if (!Array.isArray(currentChest.data)) {
        currentChest.data = Array(CHEST_SLOTS).fill().map(() => ({ id: IDS.AIR, count: 0 }));
    }
    while (currentChest.data.length < CHEST_SLOTS) {
        currentChest.data.push({ id: IDS.AIR, count: 0 });
    }
    let cItem = currentChest.data[idx];
    // 確保item格式正確
    if (!cItem || typeof cItem !== 'object') {
        cItem = { id: IDS.AIR, count: 0 };
        currentChest.data[idx] = cItem;
    }
    if (cItem.id === undefined) cItem.id = IDS.AIR;
    if (cItem.count === undefined || cItem.count < 0) cItem.count = 0;
    // 驗證箱子物品ID是否有效
    if (!BLOCKS[cItem.id]) {
        cItem.id = IDS.AIR;
        cItem.count = 0;
        cItem.durability = undefined;
    }
    let pItem = player.inventory[player.hotbarSlot];
    
    // 確保玩家物品格式正確
    if (pItem && (pItem.id === undefined || !BLOCKS[pItem.id])) {
        pItem.id = IDS.AIR;
        pItem.count = 0;
        pItem.durability = undefined;
    }
    if (pItem && (pItem.count === undefined || pItem.count < 0)) {
        pItem.count = 0;
    }
    
    // 改进的物品交换逻辑（包含耐久度處理）
    if (pItem && pItem.id !== IDS.AIR && pItem.count > 0) {
        // 手上有物品：存入宝箱
        let pItemHasDurability = BLOCKS[pItem.id] && BLOCKS[pItem.id].durability;
        
        // 如果有耐久度，不能疊加，直接交換或放入空槽
        if (pItemHasDurability) {
            if (cItem.id === IDS.AIR || cItem.id === 0 || cItem.count === 0) {
                // 空槽：直接放入
                cItem.id = pItem.id;
                cItem.count = pItem.count;
                if (pItem.durability !== undefined) {
                    cItem.durability = pItem.durability;
                } else {
                    cItem.durability = BLOCKS[pItem.id].durability;
                }
                pItem.id = IDS.AIR;
                pItem.count = 0;
                pItem.durability = undefined;
            } else {
                // 有物品：交換
                let tempId = pItem.id;
                let tempCount = pItem.count;
                let tempDurability = pItem.durability;
                pItem.id = cItem.id;
                pItem.count = cItem.count;
                pItem.durability = cItem.durability;
                cItem.id = tempId;
                cItem.count = tempCount;
                cItem.durability = tempDurability;
            }
        } else {
            // 沒有耐久度的物品可以疊加
            // 先嘗試疊加到箱子中相同物品的格子上
            let itemToStore = { id: pItem.id, count: pItem.count };
            let foundSameItem = false;
            let exchanged = false;
            
            // 先檢查點擊的槽位是否是相同物品
            if (cItem.id === pItem.id && cItem.count > 0 && cItem.count < 999) {
                // 相同物品，嘗試疊加
                const MAX_STACK_SIZE = 999;
                let canAdd = Math.min(itemToStore.count, MAX_STACK_SIZE - cItem.count);
                if (canAdd > 0) {
                    cItem.count += canAdd;
                    itemToStore.count -= canAdd;
                    foundSameItem = true;
                }
            }
            
            // 如果還有剩餘，繼續找箱子中其他相同物品的格子
            if (itemToStore.count > 0) {
                for (let i = 0; i < currentChest.data.length; i++) {
                    if (i === idx) continue; // 跳過當前點擊的槽位
                    let slot = currentChest.data[i];
                    if (slot.id === itemToStore.id && slot.count > 0 && slot.count < 999) {
                        const MAX_STACK_SIZE = 999;
                        let canAdd = Math.min(itemToStore.count, MAX_STACK_SIZE - slot.count);
                        if (canAdd > 0) {
                            slot.count += canAdd;
                            itemToStore.count -= canAdd;
                            foundSameItem = true;
                            if (itemToStore.count <= 0) break;
                        }
                    }
                }
            }
            
            // 如果還有剩餘，檢查點擊的槽位是否為空或可以繼續疊加
            if (itemToStore.count > 0) {
                if (cItem.id === IDS.AIR || cItem.id === 0 || cItem.count === 0) {
                    // 空槽：放入剩餘物品
                    cItem.id = itemToStore.id;
                    cItem.count = itemToStore.count;
                    cItem.durability = undefined;
                    itemToStore.count = 0;
                } else if (cItem.id === pItem.id && cItem.count < 999) {
                    // 相同物品但還可以疊加（可能是之前疊加後還有剩餘）
                    const MAX_STACK_SIZE = 999;
                    let canAdd = Math.min(itemToStore.count, MAX_STACK_SIZE - cItem.count);
                    if (canAdd > 0) {
                        cItem.count += canAdd;
                        itemToStore.count -= canAdd;
                    }
                } else if (cItem.id !== pItem.id) {
                    // 不同物品：交換（只交換剩餘的部分）
                    let tempId = pItem.id;
                    let tempCount = itemToStore.count;
                    pItem.id = cItem.id;
                    pItem.count = cItem.count;
                    pItem.durability = cItem.durability;
                    cItem.id = tempId;
                    cItem.count = tempCount;
                    cItem.durability = undefined;
                    itemToStore.count = 0;
                    exchanged = true; // 交換過的東西留在手上。不能當成已經全部放進箱子。
                }
            }
            
            // 更新玩家手上的物品。交換過的留著，不要清掉。
            if (!exchanged) {
                if (itemToStore.count > 0) {
                    // 還有剩餘，留在手上
                    pItem.count = itemToStore.count;
                } else {
                    // 全部放入，清空手上
                    pItem.id = IDS.AIR;
                    pItem.count = 0;
                    pItem.durability = undefined;
                }
            }
        }
    } else if (cItem && cItem.id !== IDS.AIR && cItem.id !== 0 && cItem.count > 0 && BLOCKS[cItem.id]) {
        // 手上无物品或空槽：从宝箱取出
        let cItemHasDurability = BLOCKS[cItem.id] && BLOCKS[cItem.id].durability;
        let itemToTake = { id: cItem.id, count: cItem.count, durability: cItem.durability };
        
        // 如果有耐久度，不能疊加，需要空槽位
        if (cItemHasDurability) {
            // 檢查背包是否有空槽位
            let hasEmptySlot = player.inventory.some(s => s.id === IDS.AIR || (s.id === IDS.AIR && s.count === 0));
            if (!hasEmptySlot) {
                spawnFloatText(player.x, player.y, "背包已滿，無法取出!", "#ff5252");
                return;
            }
            
            // 找到空槽位並放入
            // 手上是空的就放進選到的那格。
            let emptyIdx = preferredEmptyIndex();
            let emptySlot = emptyIdx >= 0 ? player.inventory[emptyIdx] : null;
            if (emptySlot) {
                emptySlot.id = itemToTake.id;
                emptySlot.count = itemToTake.count;
                if (itemToTake.durability !== undefined) {
                    emptySlot.durability = itemToTake.durability;
                } else {
                    emptySlot.durability = BLOCKS[itemToTake.id].durability;
                }
                cItem.id = IDS.AIR;
                cItem.count = 0;
                cItem.durability = undefined;
            }
        } else {
            // 沒有耐久度的物品可以疊加，先嘗試疊加到現有物品格
            let existingItem = player.inventory.find(s => s.id === itemToTake.id && s.count > 0 && s.count < 999);
            
            if (existingItem) {
                // 找到相同物品，嘗試疊加
                const MAX_STACK_SIZE = 999;
                let canAdd = Math.min(itemToTake.count, MAX_STACK_SIZE - existingItem.count);
                
                if (canAdd > 0) {
                    existingItem.count += canAdd;
                    itemToTake.count -= canAdd;
                    
                    // 如果還有剩餘，繼續處理
                    if (itemToTake.count > 0) {
                        // 繼續找其他相同物品格或空槽位
                        // 使用已處理的索引列表，避免重複處理同一個物品格
                        let processedIndices = new Set();
                        // 記錄 existingItem 的索引（如果有的話）
                        let existingItemIdx = player.inventory.indexOf(existingItem);
                        if (existingItemIdx >= 0) processedIndices.add(existingItemIdx);
                        
                        while (itemToTake.count > 0) {
                            let nextItem = null;
                            let nextItemIdx = -1;
                            
                            // 找下一個相同物品格（排除已處理的）
                            for (let i = 0; i < player.inventory.length; i++) {
                                if (processedIndices.has(i)) continue;
                                let slot = player.inventory[i];
                                if (slot.id === itemToTake.id && slot.count > 0 && slot.count < MAX_STACK_SIZE) {
                                    nextItem = slot;
                                    nextItemIdx = i;
                                    break;
                                }
                            }
                            
                            if (nextItem) {
                                let addMore = Math.min(itemToTake.count, MAX_STACK_SIZE - nextItem.count);
                                nextItem.count += addMore;
                                itemToTake.count -= addMore;
                                processedIndices.add(nextItemIdx);
                            } else {
                                // 沒有更多相同物品格，找空槽位
                                let emptySlotIdx = preferredEmptyIndex(processedIndices);
                                let emptySlot = emptySlotIdx >= 0 ? player.inventory[emptySlotIdx] : null;
                                if (emptySlot) {
                                    emptySlot.id = itemToTake.id;
                                    emptySlot.count = Math.min(itemToTake.count, MAX_STACK_SIZE);
                                    itemToTake.count -= emptySlot.count;
                                    processedIndices.add(emptySlotIdx);
                                } else {
                                    // 背包已滿，無法完全取出
                                    if (itemToTake.count > 0) {
                                        spawnFloatText(player.x, player.y, "背包已滿，部分物品無法取出!", "#ff9800");
                                    }
                                    break;
                                }
                            }
                        }
                    }
                    
                    // 更新箱子中的物品
                    if (itemToTake.count > 0) {
                        // 還有剩餘，保留在箱子中
                        cItem.count = itemToTake.count;
                    } else {
                        // 全部取出，清空箱子槽位
                        cItem.id = IDS.AIR;
                        cItem.count = 0;
                        cItem.durability = undefined;
                    }
                } else {
                    // 無法疊加（已達上限），找空槽位
                    let hasEmptySlot = player.inventory.some(s => s.id === IDS.AIR || (s.id === IDS.AIR && s.count === 0));
                    if (!hasEmptySlot) {
                        spawnFloatText(player.x, player.y, "背包已滿，無法取出!", "#ff5252");
                        return;
                    }
                    
                    // 手上是空的就放進選到的那格。
            let emptyIdx = preferredEmptyIndex();
            let emptySlot = emptyIdx >= 0 ? player.inventory[emptyIdx] : null;
                    if (emptySlot) {
                        emptySlot.id = itemToTake.id;
                        emptySlot.count = itemToTake.count;
                        cItem.id = IDS.AIR;
                        cItem.count = 0;
                        cItem.durability = undefined;
                    }
                }
            } else {
                // 沒有找到相同物品，找空槽位
                let hasEmptySlot = player.inventory.some(s => s.id === IDS.AIR || (s.id === IDS.AIR && s.count === 0));
                if (!hasEmptySlot) {
                    spawnFloatText(player.x, player.y, "背包已滿，無法取出!", "#ff5252");
                    return;
                }
                
                // 手上是空的就放進選到的那格。
            let emptyIdx = preferredEmptyIndex();
            let emptySlot = emptyIdx >= 0 ? player.inventory[emptyIdx] : null;
                if (emptySlot) {
                    emptySlot.id = itemToTake.id;
                    emptySlot.count = itemToTake.count;
                    cItem.id = IDS.AIR;
                    cItem.count = 0;
                    cItem.durability = undefined;
                }
            }
        }
    }
    
    updateChestUI(); 
    updateUI();
    // 自动保存宝箱数据
    autoSave();
}

// 商人商品列表
const MERCHANT_ITEMS = [
    { id: IDS.HELMET_MINER, name: "礦工頭盔", desc: "戴著會照亮四周，防禦 2", price: 2000 },
    { id: IDS.HEALTH_POTION, name: "治療藥水", desc: "恢復生命值", price: 100 },
    { id: IDS.TNT, name: "炸藥", desc: "爆炸性武器", price: 100, count: 2 },
    { id: IDS.ARROW, name: "箭矢", desc: "弓箭彈藥", price: 100, count: 10 },
    { id: IDS.TORCH, name: "火把", desc: "提供光源", price: 50, count: 10 },
    { id: IDS.ROPE, name: "繩子", desc: "用於攀爬", price: 150, count: 20 },
];

function updateMerchantUI() {
    const menu = document.getElementById('merchant-menu');
    if (!menu) {
        console.error("merchant-menu element not found");
        return;
    }
    
    menu.style.display = isMerchantOpen ? 'flex' : 'none';
    if (!isMerchantOpen) {
        currentMerchantItem = null;
        return;
    }
    
    const grid = document.getElementById('merchant-grid');
    if (!grid) {
        console.error("merchant-grid element not found");
        return;
    }
    grid.innerHTML = '';
    
    const goods = NPC.items(shopOwner), said = document.querySelector('#merchant-menu h3'); if (said) said.textContent = NPC.title(shopOwner);
    goods.forEach((item, idx) => {
        let div = document.createElement('div');
        div.className = 'slot';
        if (currentMerchantItem === idx) div.classList.add('selected');
        
        let cvs = document.createElement('canvas');
        cvs.width = 32;
        cvs.height = 32;
        let c = cvs.getContext('2d');
        if (BLOCKS[item.id] && BLOCKS[item.id].icon) {
            c.drawImage(BLOCKS[item.id].icon, 0, 0);
        } else if (BLOCKS[item.id]) {
            c.fillStyle = BLOCKS[item.id].color || '#fff';
            c.fillRect(0, 0, 32, 32);
        }
        div.appendChild(cvs);
        
        let price = document.createElement('span');
        price.className = 'count';
        price.style.background = '#ffd700';
        price.style.color = '#000';
        price.innerText = item.service ? '服務' : item.price;
        div.appendChild(price);
        
        div.onclick = () => selectMerchantItem(idx);
        grid.appendChild(div);
    });

    // 商人選單不遞迴：這裡只畫畫面，不再回頭呼叫選取。
    let nameEl = document.getElementById('merchant-name');
    let descEl = document.getElementById('merchant-desc');
    let priceEl = document.getElementById('merchant-price');
    let btn = document.getElementById('merchant-buy-btn');
    let iconBox = document.getElementById('merchant-icon');
    if (currentMerchantItem !== null && goods[currentMerchantItem]) {
        let item = goods[currentMerchantItem];
        if (iconBox) {
            iconBox.innerHTML = '';
            let cvs = document.createElement('canvas');
            cvs.width = 48;
            cvs.height = 48;
            let c = cvs.getContext('2d');
            c.imageSmoothingEnabled = false;
            if (BLOCKS[item.id] && BLOCKS[item.id].icon) c.drawImage(BLOCKS[item.id].icon, 0, 0, 48, 48);
            else if (BLOCKS[item.id]) {
                c.fillStyle = BLOCKS[item.id].color || '#fff';
                c.fillRect(0, 0, 48, 48);
            }
            iconBox.appendChild(cvs);
        }
        if (nameEl) nameEl.innerText = item.name;
        if (descEl) descEl.innerText = typeof item.desc === 'function' ? item.desc() : item.desc;
        if (priceEl) priceEl.innerText = item.price ? `價格: ${item.price} 銅幣` : '';
        if (btn) { btn.disabled = !canBuy(item); btn.textContent = item.service ? '好' : '購買'; }
    } else {
        if (iconBox) iconBox.innerHTML = '';
        if (nameEl) nameEl.innerText = "選擇商品";
        if (descEl) descEl.innerText = "";
        if (priceEl) priceEl.innerText = "";
        if (btn) btn.disabled = true;
    }
}

function selectMerchantItem(idx) {
    currentMerchantItem = idx;
    updateMerchantUI();
}

function recipeIsCraftable(r) {
    if (!r || !BLOCKS[r.out.id] || !recipeInSeason(r)) return false;
    if (r.station && BLOCKS[r.station] && !isNearStation(r.station)) return false;
    for (let costItem of r.cost) {
        if (!BLOCKS[costItem.id]) return false;
        let hasDurability = BLOCKS[costItem.id].durability;
        let has = 0;
        if (hasDurability) has = player.inventory.filter(i => i.id === costItem.id && i.count > 0).length;
        else has = player.inventory.filter(i => i.id === costItem.id && i.count > 0).reduce((sum, i) => sum + i.count, 0);
        if (has < costItem.count) return false;
    }
    return true;
}
function recipeDetailKey(r) {
    if (!r || !BLOCKS[r.out.id]) return "";
    let near = (r.station && BLOCKS[r.station] && !isNearStation(r.station)) ? "0" : "1";
    let parts = [near];
    for (let costItem of r.cost) {
        if (!BLOCKS[costItem.id]) {
            parts.push("x");
            continue;
        }
        let hasDurability = BLOCKS[costItem.id].durability;
        let has = 0;
        if (hasDurability) has = player.inventory.filter(i => i.id === costItem.id && i.count > 0).length;
        else has = player.inventory.filter(i => i.id === costItem.id && i.count > 0).reduce((sum, i) => sum + i.count, 0);
        parts.push(String(has));
    }
    return parts.join(",");
}
// 錢和材料是後來才夠的。購買和合成鈕只在點下去時看一次，後來夠了還是按不了。
function refreshOpenMenuButtons() {
    if (isMerchantOpen) {
        let btn = document.getElementById('merchant-buy-btn');
        let item = currentMerchantItem !== null ? NPC.items(shopOwner)[currentMerchantItem] : null;
        if (btn) btn.disabled = !canBuy(item);
        let descEl = document.getElementById('merchant-desc'); if (item && typeof item.desc === 'function' && descEl && descEl.innerText !== item.desc()) descEl.innerText = item.desc();
    }
    if (isCraftingOpen && selectedRecipeIdx !== -1) {
        let btn = document.getElementById('craft-btn');
        if (btn) {
            let can = recipeIsCraftable(RECIPES[selectedRecipeIdx]);
            if (btn.disabled !== !can) selectRecipe(selectedRecipeIdx);
        }
        // 材料數量變了，配方旁邊的數字還是舊的。夠不夠看起來不對。
        let key = recipeDetailKey(RECIPES[selectedRecipeIdx]);
        if (key !== shownRecipeDetail) selectRecipe(selectedRecipeIdx);
    } else shownRecipeDetail = "";
    // 材料後來夠了，合成格還是灰的。灰掉的看起來不能做。
    if (isCraftingOpen) {
        document.querySelectorAll('#recipe-grid .recipe-slot').forEach(slot => {
            let r = RECIPES[parseInt(slot.dataset.recipe, 10)];
            if (!r) return;
            slot.classList.toggle('cannot-craft', !recipeIsCraftable(r));
        });
    }
}
const canBuy = (item) => !!item && (player.coins || 0) >= item.price && (!item.can || item.can());
function buyMerchantItem() {
    if (currentMerchantItem === null) return;
    let item = NPC.items(shopOwner)[currentMerchantItem]; if (!item) return;
    
    if ((player.coins || 0) < item.price) {
        spawnFloatText(player.x, player.y, "金錢不足", "#999");
        return;
    }
    
    if (item.service) { if (!canBuy(item)) return; const pay = item.price; item.service(); player.coins = (player.coins || 0) - pay; playSound('drink'); updateUI(); updateMerchantUI(); return; }
    if (!inventoryCanHold(item.id, item.count || 1)) {
        spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
        return; // 不扣錢，不購買
    }
    
    // 背包有空槽位，執行購買
    player.coins = (player.coins || 0) - item.price;
    if (!addToInventory(item.id, item.count || 1)) {
        // 如果添加失敗（理論上不應該發生，因為已經檢查過了），退還金錢
        player.coins = (player.coins || 0) + item.price;
        spawnFloatText(player.x, player.y, "背包已滿!", "#ff5252");
        return;
    }
    updateUI();
    updateMerchantUI();
    spawnFloatText(player.x, player.y, `購買: ${item.name}`, "#fff");
    playSound('drink');
}

// 啟動
width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; ctx.imageSmoothingEnabled = false;
generateWorld();

// 手機手指：搖桿寫進原來的 WASD，跳躍寫進空白鍵，點畫面寫進左鍵或右鍵。有滑鼠就不進來。
(function initAdventurePhone() {
    function isPhone() {
        try {
            if (!window.matchMedia) return false;
            if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false;
            if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return true;
            if ((navigator.maxTouchPoints || 0) > 1 && window.matchMedia('(hover: none)').matches) return true;
        } catch (_) {}
        return false;
    }
    if (!isPhone() || !canvas) return;
    const style = document.createElement('style');
    style.textContent = [
        '#tutorial{display:none}',
        'html{overflow:hidden}#hotbar-container{gap:1px;padding:3px}.slot{width:min(32px,calc((100vw - 120px) / 20))}.slot canvas{width:24px;height:24px}.slot .key{display:none}',
        '#adv-menu{top:calc(66px + env(safe-area-inset-top))!important;right:calc(150px + env(safe-area-inset-right))!important}#adv-menu button{min-height:40px}#buff-container{top:44px;left:170px}#info-container{top:66px;font-size:11px;line-height:1.5}#quest-track{top:96px!important;left:170px!important;bottom:auto!important;max-width:230px}#daynight-display{font-size:13px;padding:4px 8px}#season-badge{right:calc(50% + 58px);font-size:12px}#tier-badge{top:46px;left:50%;transform:translateX(-50%);font-size:12px}#adv-book{inset:6px 8px!important}',
        '#minimap{top:calc(66px + env(safe-area-inset-top))!important;right:calc(8px + env(safe-area-inset-right))!important;width:132px!important;height:80px!important}',
        '#adv-phone-stick{position:fixed;left:calc(16px + env(safe-area-inset-left));bottom:calc(78px + env(safe-area-inset-bottom));width:128px;height:128px;border-radius:64px;border:2px solid rgba(255,255,255,.85);background:rgba(0,0,0,.35);z-index:40;touch-action:none}',
        '#adv-phone-stick i{position:absolute;left:44px;top:44px;width:40px;height:40px;border-radius:20px;background:rgba(255,255,255,.85);pointer-events:none}',
        '#adv-phone-jump{position:fixed;left:calc(156px + env(safe-area-inset-left));bottom:calc(108px + env(safe-area-inset-bottom));z-index:40}',
        '#adv-phone-actions{position:fixed;top:calc(8px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));display:flex;gap:8px;z-index:40}',
        '#adv-phone-jump,#adv-phone-actions button{min-height:48px;padding:8px 14px;font-size:18px;font-weight:700;color:#fff;background:rgba(0,0,0,.62);border:2px solid rgba(255,255,255,.85);border-radius:14px;touch-action:manipulation}',
        '#adv-phone-actions button.is-on{background:rgba(0,120,220,.92)}',
        '#crafting-menu{width:min(500px,94vw);height:min(380px,70vh)}'
    ].join('');
    document.head.appendChild(style);

    const stick = document.createElement('div');
    stick.id = 'adv-phone-stick';
    const knob = document.createElement('i');
    stick.appendChild(knob);
    document.body.appendChild(stick);
    let stickId = null;
    let stickX = 0;
    let stickY = 0;
    const clearMove = () => {
        keys['KeyA'] = false;
        keys['KeyD'] = false;
        keys['KeyW'] = false;
        keys['KeyS'] = false;
        keys['ArrowLeft'] = false;
        keys['ArrowRight'] = false;
        keys['ArrowUp'] = false;
        keys['ArrowDown'] = false;
        knob.style.left = '44px';
        knob.style.top = '44px';
    };
    const applyStick = (t) => {
        const dx = t.clientX - stickX;
        const dy = t.clientY - stickY;
        const dead = 14;
        keys['KeyA'] = dx < -dead;
        keys['KeyD'] = dx > dead;
        keys['KeyW'] = dy < -dead;
        keys['KeyS'] = dy > dead;
        const clamp = (n) => Math.max(-40, Math.min(40, n));
        knob.style.left = (44 + clamp(dx)) + 'px';
        knob.style.top = (44 + clamp(dy)) + 'px';
    };
    stick.addEventListener('touchstart', (e) => {
        const t = e.changedTouches[0];
        if (!t) return;
        stickId = t.identifier;
        stickX = t.clientX;
        stickY = t.clientY;
        if (e.cancelable) e.preventDefault();
    }, { passive: false });
    stick.addEventListener('touchmove', (e) => {
        const t = Array.prototype.find.call(e.touches, (one) => one.identifier === stickId);
        if (!t) return;
        applyStick(t);
        if (e.cancelable) e.preventDefault();
    }, { passive: false });
    const endStick = (e) => {
        const hit = Array.prototype.some.call(e.changedTouches, (one) => one.identifier === stickId);
        if (!hit) return;
        stickId = null;
        clearMove();
    };
    stick.addEventListener('touchend', endStick);
    stick.addEventListener('touchcancel', endStick);

    const jump = document.createElement('button');
    jump.id = 'adv-phone-jump';
    jump.type = 'button';
    jump.textContent = '跳';
    const holdJump = (down) => { keys['Space'] = down; };
    jump.addEventListener('touchstart', (e) => { holdJump(true); if (e.cancelable) e.preventDefault(); }, { passive: false });
    jump.addEventListener('touchend', () => holdJump(false));
    jump.addEventListener('touchcancel', () => holdJump(false));
    document.body.appendChild(jump);

    let placeMode = false;
    const actions = document.createElement('div');
    actions.id = 'adv-phone-actions';
    const mk = (label, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        let touched = false;
        b.addEventListener('touchend', (e) => {
            touched = true;
            e.preventDefault();
            fn(b);
        });
        b.addEventListener('click', (e) => {
            if (touched) { touched = false; e.preventDefault(); return; }
            fn(b);
        });
        actions.appendChild(b);
        return b;
    };
    const placeBtn = mk('挖掘', (b) => {
        placeMode = !placeMode;
        b.textContent = placeMode ? '放置' : '挖掘';
        b.classList.toggle('is-on', placeMode);
    });
    mk('合成', () => { if (typeof toggleCrafting === 'function') toggleCrafting(); });
    mk('丟', () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', key: 'q', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyQ', key: 'q', bubbles: true }));
    });
    mk('存檔', () => { if (typeof saveGame === 'function') saveGame(); });
    document.body.appendChild(actions);
    placeBtn.classList.remove('is-on');

    const aim = (t, down) => {
        mouse.x = t.clientX;
        mouse.y = t.clientY;
        if (!down) {
            mouse.left = false;
            mouse.right = false;
            return;
        }
        mouse.left = !placeMode;
        mouse.right = placeMode;
    };
    const onDig = (e) => {
        // 搖桿還按著時，畫面上的手指才算挖地。跟著第一根手指，放開了還會一直挖。
        const t = e.targetTouches && e.targetTouches[0];
        if (!t) { mouse.left = false; mouse.right = false; return; }
        aim(t, true);
        if (e.cancelable) e.preventDefault();
    };
    canvas.addEventListener('touchstart', onDig, { passive: false });
    canvas.addEventListener('touchmove', onDig, { passive: false });
    canvas.addEventListener('touchend', (e) => { if (!e.targetTouches.length) aim(e.changedTouches[0], false); });
    canvas.addEventListener('touchcancel', () => { mouse.left = false; mouse.right = false; });
    document.addEventListener('touchmove', (e) => {
        if (e.target && e.target.closest && e.target.closest('#crafting-menu,#chest-menu,#merchant-menu,#world-map,#adv-book,#adv-phone-actions')) return;
        if (e.cancelable) e.preventDefault();
    }, { passive: false });
})();
