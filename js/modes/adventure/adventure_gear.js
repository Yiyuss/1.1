// 角色成長與方便功能（CHG-0370）：裝備欄、飾品效果、生命水晶、藥水、砍樹整棵倒、背包整理、箱子一鍵放入。
const HOTBAR_SLOTS = 20;   // 下面那排。背包後 20 格在手冊的「裝備」頁
const MAX_LIFE = 10;
const GEAR_SLOTS = [['head', '頭'], ['body', '身體'], ['legs', '腿'], ['acc1', '飾品'], ['acc2', '飾品']];
const SET_NAME = { wood: '木', iron: '鐵', gold: '金', diamond: '鑽石', hell: '獄石', mithril: '秘銀', star: '星隕' };
function ensureGear() { if (!player.equip) player.equip = { head: 0 }; GEAR_SLOTS.forEach(s => { if (!BLOCKS[player.equip[s[0]]]) player.equip[s[0]] = 0; }); }
const hasAcc = (id) => player.equip.acc1 === id || player.equip.acc2 === id;
function wornSet() { const e = player.equip, a = BLOCKS[e.head], b = BLOCKS[e.body], c = BLOCKS[e.legs]; return e.head && e.body && e.legs && a.set && a.set === b.set && b.set === c.set ? a.set : null; }
// 頭盔的防禦在 updatePhysics 算好了，這裡只加其他部位。整套同材質再 +2
function gearDefense() { const e = player.equip; let d = 0; ['body', 'legs', 'acc1', 'acc2'].forEach(k => { d += (e[k] && BLOCKS[e[k]].defense) || 0; }); return d + (wornSet() ? 2 : 0) + (buffOn('iron') ? 6 : 0); }
const totalDefense = () => ((player.equip.head && BLOCKS[player.equip.head].defense) || 0) + gearDefense();
const gearSpeed = () => (hasAcc(IDS.ACC_BOOTS) ? 1.35 : 1) * mountSpeed();
const gearJump = () => (hasAcc(IDS.ACC_SPRING) ? 1.18 : 1) * mountJump();
const gearMelee = () => (hasAcc(IDS.ACC_GLOVE) ? 1.25 : 1) * powerUp();
const gearPull = () => hasAcc(IDS.ACC_MAGNET) ? 260 : 100;

function takeOne(item) { item.count--; if (item.count <= 0) { item.id = IDS.AIR; item.count = 0; item.durability = undefined; } updateUI(); }
function equipItem(item) {
    const d = BLOCKS[item.id]; let slot = d.isArmor ? 'head' : d.slot; if (!slot) return false; ensureGear(); const id = item.id;
    if (slot === 'acc') { if (hasAcc(id)) { spawnFloatText(player.x, player.y, '已經戴著一個了!', '#ff9800'); return true; } slot = !player.equip.acc1 ? 'acc1' : !player.equip.acc2 ? 'acc2' : 'acc1'; }
    const old = player.equip[slot]; if (old && item.count > 1 && !inventoryCanHold(old, 1)) { spawnFloatText(player.x, player.y, '背包已滿!', '#ff5252'); return true; }
    player.equip[slot] = id; takeOne(item); if (old) addToInventory(old, 1);
    spawnFloatText(player.x, player.y, '裝備 ' + d.name, '#7ed6ff'); playSound('mine'); progress('equip', id); updateUI(); BOOK.refresh(); return true;
}
function unequip(slot) { const id = player.equip[slot]; if (!id) return; if (!addToInventory(id, 1)) { spawnFloatText(player.x, player.y, '背包已滿!', '#ff5252'); return; } player.equip[slot] = 0; playSound('mine'); updateUI(); BOOK.refresh(); }

// 右鍵用新道具。有處理就回傳 true，後面的放置就不跑
function useNewItem(item, tileId, tx, ty) {
    if (touchFurniture(tileId, tx, ty, item)) return true;
    if (!item || !(item.count > 0) || failedUseLeavesTile(tileId)) return false; const id = item.id, d = BLOCKS[id]; if (bagOnly(id) && useItem2(item, tileId, tx, ty)) return true; if (bagOnly(id) && useItem3(item, id, d)) return true;
    if (id === IDS.LIFE_CRYSTAL) {
        if (player.maxHp >= MAX_LIFE) { spawnFloatText(player.x, player.y, '血量上限已經最高!', '#999'); return true; }
        player.maxHp++; player.hp = Math.min(player.maxHp, player.hp + 1); takeOne(item); updateHealthUI(); playSound('magic'); spawnFloatText(player.x, player.y - 10, '血量上限 +1（' + player.maxHp + '/' + MAX_LIFE + '）', '#ff7a9a'); progress('life', player.maxHp); return true;
    }
    if (id === IDS.BIG_POTION) { if (player.hp >= player.maxHp) { spawnFloatText(player.x, player.y, '生命值已滿!', '#999'); return true; } const g = Math.min(d.heal, player.maxHp - player.hp); player.hp += g; takeOne(item); updateHealthUI(); playSound('drink'); spawnFloatText(player.x, player.y, '+' + g + ' HP', '#4caf50'); return true; }
    if (id === IDS.MANA_POTION) { if (player.mana >= player.maxMana) { spawnFloatText(player.x, player.y, '魔力已滿!', '#999'); return true; } player.mana = Math.min(player.maxMana, player.mana + d.mana); takeOne(item); updateHealthUI(); playSound('drink'); spawnFloatText(player.x, player.y, '魔力回復', '#7ab8ff'); return true; }
    if (d.slot) return equipItem(item);
    if (bagOnly(id)) { if (d.desc && !d.gun && !d.melee) { spawnFloatText(player.x, player.y, d.desc, '#ffe2a0'); return true; } return false; }
    return false;
}

// 鎬子不夠硬就說要哪一把
function pickTooWeak(id, handDef) {
    const need = (BLOCKS[id] && BLOCKS[id].need) || 0, have = (handDef && handDef.pick) || 0; if (need <= have) return false;
    if (!pickTooWeak.at || frameCount - pickTooWeak.at > 40 || frameCount < pickTooWeak.at) { pickTooWeak.at = frameCount; spawnFloatText(player.x, player.y, '要用' + PICK_NAMES[need] + (need >= 7 ? '' : '以上') + '!', '#ff9a5a'); } return true;
}

// 腳下那格挖掉，長在上面的東西也要掉下來
function popAbove(x, y) { for (let k = y - 1; k > 0; k--) { const id = getTile(x, k); if (id !== IDS.CACTUS && id !== IDS.GLOW_MUSHROOM && id !== IDS.FLOWER && id !== IDS.DAYBLOOM && id !== IDS.MOONGLOW && id !== IDS.JUNGLE_SPORES) return; setTile(x, k, IDS.AIR); spawnDrop(x * TILE_SIZE + 10, k * TILE_SIZE, id); if (id !== IDS.CACTUS) return; } }
// ---- 砍樹：砍斷哪裡，上面整段倒下來。只認頂端長著樹葉、單獨一根的樹幹，用原木蓋的柱子和牆不會塌 ----
function fellTree(x, y) {
    let top = y - 1; while (top > 0 && getTile(x, top) === IDS.WOOD) { if (getTile(x - 1, top) === IDS.WOOD || getTile(x + 1, top) === IDS.WOOD) return; top--; } const n = y - 1 - top; if (n < 1) return;
    let leaves = 0; for (let b = -3; b <= 2; b++) for (let a = -3; a <= 3; a++) if (getTile(x + a, top + 1 + b) === IDS.LEAVES) leaves++; if (leaves < 5) return;
    for (let k = 1; k <= n; k++) { tiles[(y - k) * CHUNK_W + x] = IDS.AIR; clearPaintIfBare(x, y - k); createParticle(x * TILE_SIZE + 16, (y - k) * TILE_SIZE + 16, '#7a5034', 1); }
    let got = 0; for (let b = -4; b <= 2; b++) for (let a = -4; a <= 4; a++) { const X = x + a, Y = top + 1 + b; if (getTile(X, Y) !== IDS.LEAVES) continue; let other = false; for (let q = -3; q <= 3; q++) if (q + a !== 0 && getTile(X + q, Y) === IDS.WOOD) other = true; if (other) continue; setTile(X, Y, IDS.AIR); got++; if (got % 4 === 0) createParticle(X * TILE_SIZE + 16, Y * TILE_SIZE + 16, '#489c44', 1); }
    const px = x * TILE_SIZE + 10, py = (y - 1) * TILE_SIZE; dropN(px, py, IDS.WOOD, n); dropN(px, py - 20, IDS.LEAVES, Math.floor(got / 3)); dropN(px, py - 20, IDS.ACORN, rnd(1, 2)); if (Math.random() < 0.35) dropN(px, py - 20, IDS.SAPLING, 1);
    progress('mine', IDS.WOOD, n); playSound('explode');
}

// ---- 整理 ----
function sortSlots(list) {
    const kind = (id) => { const d = BLOCKS[id]; return d.pick || d.toolSpeed > 1 ? 0 : d.damage ? 1 : d.slot || d.isArmor ? 2 : d.consumable ? 3 : bagOnly(id) ? 4 : 5; }, pile = {}, out = [];
    list.forEach(s => { if (slotIsEmpty(s)) return; if (BLOCKS[s.id].durability) out.push({ id: s.id, count: s.count, durability: s.durability }); else pile[s.id] = (pile[s.id] || 0) + s.count; });
    for (const k in pile) for (let n = pile[k]; n > 0; n -= ADVENTURE_MAX_STACK) out.push({ id: +k, count: Math.min(n, ADVENTURE_MAX_STACK), durability: undefined });
    out.sort((a, b) => kind(a.id) - kind(b.id) || a.id - b.id); list.forEach((s, i) => { const o = out[i] || { id: IDS.AIR, count: 0 }; s.id = o.id; s.count = o.count; s.durability = o.durability; });
}
// 只整理背包後排，下面那排是玩家自己擺好的
function sortBag() { sortSlots(player.inventory.slice(HOTBAR_SLOTS)); updateUI(); BOOK.refresh(); playSound('drink'); }
function sortChest() { if (!currentChest) return; sortSlots(currentChest.data); updateChestUI(); autoSave(); }
function moveInto(slots, from) { // 能放多少放多少，剩下的留在原格
    if (slotIsEmpty(from)) return 0; const before = from.count;
    if (!BLOCKS[from.id].durability) for (const s of slots) if (s.id === from.id && s.count > 0 && s.count < ADVENTURE_MAX_STACK && from.count > 0) { const n = Math.min(from.count, ADVENTURE_MAX_STACK - s.count); s.count += n; from.count -= n; }
    if (from.count > 0) { const e = slots.find(slotIsEmpty); if (e) { e.id = from.id; e.count = from.count; e.durability = from.durability; from.count = 0; } }
    const moved = before - from.count; if (from.count <= 0) { from.id = IDS.AIR; from.count = 0; from.durability = undefined; } return moved;
}
function chestDeposit() { // 箱子裡已經有的種類，背包裡同樣的全放進去
    if (!currentChest) return; const has = new Set(currentChest.data.filter(s => !slotIsEmpty(s)).map(s => s.id)); let n = 0; player.inventory.forEach(s => { if (!slotIsEmpty(s) && has.has(s.id) && !BLOCKS[s.id].durability) n += moveInto(currentChest.data, s); });
    spawnFloatText(player.x, player.y, n ? '放入 ' + n + ' 個' : '沒有同種類的東西', '#7ed6ff'); updateChestUI(); updateUI(); autoSave();
}
function chestTakeAll() { if (!currentChest) return; currentChest.data.forEach(s => moveInto(player.inventory, s)); if (currentChest.data.some(s => !slotIsEmpty(s))) spawnFloatText(player.x, player.y, '背包已滿!', '#ff5252'); updateChestUI(); updateUI(); autoSave(); }
