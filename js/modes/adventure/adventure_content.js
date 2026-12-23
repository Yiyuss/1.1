// 冒險大改版的新內容（CHG-0370）：新方塊、道具、裝備、配方、採掘等級、寶箱內容。
// - 編號：0～255 和 500～999 可以放進地圖，300～499 只待在背包、永遠不能放成方塊。256～299 不用。新的方塊從 500 往上編。
// - 只放資料和小工具。行為在 gear／boss／events 各檔，圖在 adventure_content_art.js。
Object.assign(IDS, {
    // 地圖上的
    LIFE_CRYSTAL: 34, GLOW_MUSHROOM: 36, MUSH_GRASS: 37, CACTUS: 38, CAVE_CRYSTAL: 39, SANDSTONE: 79,
    GOLD_CHEST: 67, SHADOW_CHEST: 68, TROPHY_SLIME: 74, TROPHY_EYE: 75, TROPHY_WORM: 76, TROPHY_LORD: 77,
    // 材料與召喚物
    GEL: 300, FALLEN_STAR: 301, HELL_BAR: 302, EYE_LENS: 303, DARK_CORE: 304, SLIME_CROWN: 305, WORM_BAIT: 306, FIRE_OFFERING: 307, SPIDER_FANG: 308,
    // 工具武器
    HELL_PICK: 310, HELL_SWORD: 311, HELL_BOW: 312, IRON_BOW: 313, LORD_BLADE: 314,
    // 護甲
    BODY_WOOD: 320, BODY_IRON: 321, BODY_GOLD: 322, BODY_DIAMOND: 323, BODY_HELL: 324,
    LEGS_WOOD: 325, LEGS_IRON: 326, LEGS_GOLD: 327, LEGS_DIAMOND: 328, LEGS_HELL: 329,
    HELMET_GOLD: 330, HELMET_DIAMOND: 331, HELMET_HELL: 332,
    // 飾品
    ACC_BOOTS: 340, ACC_RING: 341, ACC_GLOVE: 342, ACC_LAVA: 343, ACC_SPRING: 344, ACC_MAGNET: 345, ACC_SHIELD: 346,
    MANA_POTION: 350, BIG_POTION: 351
});
Object.assign(BLOCKS, {
    [IDS.LIFE_CRYSTAL]: { name: '生命水晶', solid: false, transparent: true, hardness: 40, light: 7, color: '#ff4a6a', need: 1, desc: '右鍵使用，血量上限 +1（最多 10）' },
    [IDS.GLOW_MUSHROOM]: { name: '發光蘑菇', solid: false, transparent: true, hardness: 1, breakInstantly: true, light: 7, color: '#5ad0ff', desc: '可以做魔力藥水' },
    [IDS.MUSH_GRASS]: { name: '蘑菇草', solid: true, hardness: 18, color: '#3f6ad0' },
    [IDS.CACTUS]: { name: '仙人掌', solid: false, transparent: true, hardness: 8, color: '#4a9a4a' },
    [IDS.CAVE_CRYSTAL]: { name: '洞穴水晶', solid: false, transparent: true, hardness: 30, light: 6, color: '#b48aff', need: 1 },
    [IDS.SANDSTONE]: { name: '砂岩', solid: true, hardness: 30, color: '#c79a54', need: 1, desc: '不會往下掉的沙子' },
    [IDS.GOLD_CHEST]: { name: '黃金寶箱', solid: false, hardness: 99999, transparent: true, light: 5, color: '#f2bd38' },
    [IDS.SHADOW_CHEST]: { name: '獄炎寶箱', solid: false, hardness: 99999, transparent: true, light: 6, color: '#c83a2a' },
    [IDS.TROPHY_SLIME]: { name: '史萊姆王獎盃', solid: false, transparent: true, hardness: 5, color: '#5ab8f6' },
    [IDS.TROPHY_EYE]: { name: '巨眼獎盃', solid: false, transparent: true, hardness: 5, color: '#e6404a' },
    [IDS.TROPHY_WORM]: { name: '噬地蟲獎盃', solid: false, transparent: true, hardness: 5, color: '#9079b8' },
    [IDS.TROPHY_LORD]: { name: '獄炎魔王獎盃', solid: false, transparent: true, hardness: 5, color: '#f5782a' },
    [IDS.GEL]: { name: '史萊姆凝膠', solid: false, color: '#7ad6ff', sell: 2, desc: '史萊姆掉落。做火把和史萊姆王冠' },
    [IDS.FALLEN_STAR]: { name: '墜落之星', solid: false, color: '#ffe26a', sell: 15, desc: '晚上從天上掉下來，天亮就消失。5 顆做一個魔力水晶' },
    [IDS.HELL_BAR]: { name: '獄石錠', solid: false, color: '#e8502a', sell: 60, desc: '最強裝備的材料' },
    [IDS.EYE_LENS]: { name: '巨眼水晶體', solid: false, color: '#ff8a9a', desc: '打倒巨眼得到。做腐化誘餌' },
    [IDS.DARK_CORE]: { name: '腐化核心', solid: false, color: '#9a5ae0', desc: '打倒噬地蟲得到。做獄火祭品' },
    [IDS.SPIDER_FANG]: { name: '蜘蛛毒牙', solid: false, color: '#c8e06a', sell: 10, desc: '洞穴蜘蛛掉落' },
    [IDS.SLIME_CROWN]: { name: '史萊姆王冠', solid: false, color: '#ffd75e', summon: 'kingslime', desc: '左鍵使用，召喚史萊姆王' },
    [IDS.WORM_BAIT]: { name: '腐化誘餌', solid: false, color: '#7a4ab0', summon: 'worm', desc: '左鍵使用，召喚噬地蟲' },
    [IDS.FIRE_OFFERING]: { name: '獄火祭品', solid: false, color: '#ff6a2a', summon: 'lord', desc: '在最底層的地獄用左鍵，召喚獄炎魔王' },
    [IDS.HELL_PICK]: { name: '獄石鎬', solid: false, toolSpeed: 28, damage: 7, color: '#e8502a', durability: 600, pick: 5 },
    [IDS.HELL_SWORD]: { name: '獄石劍', solid: false, toolSpeed: 1, damage: 16, range: 120, color: '#e8502a', durability: 450, melee: true },
    [IDS.LORD_BLADE]: { name: '魔王之刃', solid: false, toolSpeed: 1, damage: 26, range: 150, color: '#ffb52e', durability: 900, melee: true },
    [IDS.IRON_BOW]: { name: '鐵弓', solid: false, range: 400, damage: 6, color: '#b0bec5', isBow: true, durability: 120 },
    [IDS.HELL_BOW]: { name: '獄石弓', solid: false, range: 400, damage: 12, color: '#e8502a', isBow: true, durability: 300 },
    [IDS.HELMET_GOLD]: { name: '金頭盔', solid: false, defense: 3, color: '#ffeb3b', isArmor: true, set: 'gold' },
    [IDS.HELMET_DIAMOND]: { name: '鑽石頭盔', solid: false, defense: 4, color: '#00bcd4', isArmor: true, set: 'diamond' },
    [IDS.HELMET_HELL]: { name: '獄石頭盔', solid: false, defense: 5, color: '#e8502a', isArmor: true, set: 'hell' },
    [IDS.MANA_POTION]: { name: '魔力藥水', solid: false, color: '#4a90f6', consumable: true, mana: 60 },
    [IDS.BIG_POTION]: { name: '大治療藥水', solid: false, color: '#ff4a6a', consumable: true, heal: 6 }
});
// 護甲：套裝 → [胸甲防禦, 護腿防禦]
[['WOOD', '木', 1, 1, '#8d6e63'], ['IRON', '鐵', 3, 2, '#b0bec5'], ['GOLD', '金', 4, 3, '#ffeb3b'], ['DIAMOND', '鑽石', 5, 4, '#00bcd4'], ['HELL', '獄石', 7, 5, '#e8502a']].forEach(a => {
    BLOCKS[IDS['BODY_' + a[0]]] = { name: a[1] + '胸甲', solid: false, slot: 'body', defense: a[2], color: a[4], set: a[0].toLowerCase() };
    BLOCKS[IDS['LEGS_' + a[0]]] = { name: a[1] + '護腿', solid: false, slot: 'legs', defense: a[3], color: a[4], set: a[0].toLowerCase() };
});
BLOCKS[IDS.HELMET_WOOD].set = 'wood'; BLOCKS[IDS.HELMET_IRON].set = 'iron';
[['BOOTS', '疾風靴', '跑得更快', '#7ed63e'], ['RING', '生命戒指', '回血快一倍', '#ff7a9a'], ['GLOVE', '力量手套', '近戰傷害 +25%', '#e0853a'], ['LAVA', '黑曜石護符', '碰到岩漿不受傷', '#5a4a8a'],
 ['SPRING', '彈簧鞋', '跳得更高，摔下來不受傷', '#5ab8f6'], ['MAGNET', '磁鐵', '從更遠的地方吸東西', '#e6404a'], ['SHIELD', '守護盾', '防禦 +4', '#f2bd38']].forEach(a => {
    BLOCKS[IDS['ACC_' + a[0]]] = { name: a[1], solid: false, slot: 'acc', color: a[3], sell: 100, desc: a[2] };
});
BLOCKS[IDS.ACC_SHIELD].defense = 4;

// ---- 採掘等級：手 0、木 1、石 2、鐵和金 3、鑽石 4、獄石 5 ----
[['WOOD', 1], ['STONE', 2], ['IRON', 3], ['GOLD', 3], ['DIAMOND', 4]].forEach(a => { BLOCKS[IDS[a[0] + '_PICK']].pick = a[1]; });
[['STONE', 1], ['COAL_ORE', 1], ['ICE', 1], ['BRICKS', 1], ['RED_BRICK', 1], ['IRON_ORE', 2], ['SUNPLATE', 2], ['GOLD_ORE', 3], ['RUBY_ORE', 3], ['SAPPHIRE_ORE', 3], ['EMERALD_ORE', 3], ['DIAMOND_ORE', 3], ['EBONSTONE', 3], ['HELL_BRICK', 3], ['HELLSTONE', 4]].forEach(a => { BLOCKS[IDS[a[0]]].need = a[1]; });
const PICK_NAMES = ['', '木鎬', '石鎬', '鐵鎬', '鑽石鎬', '獄石鎬'];
// 賣價（商人收）
[['RUBY', 30], ['SAPPHIRE', 30], ['EMERALD', 30], ['DIAMOND', 60], ['IRON_BAR', 12], ['GOLD_BAR', 25], ['RAW_FISH', 8], ['STINGER', 8], ['WHEAT', 3], ['EBONSTONE', 2]].forEach(a => { BLOCKS[IDS[a[0]]].sell = a[1]; });

(function addRecipes() {
    const R = (id, count, cost, station, type, name) => ({ name: (name || BLOCKS[id].name) + (count > 1 ? ' (' + count + ')' : ''), type: type, out: { id: id, count: count }, cost: cost.map(c => ({ id: c[0], count: c[1] })), station: station });
    const I = IDS, W = IDS.WORKBENCH, A = IDS.ANVIL, F = IDS.FURNACE, P = IDS.COOKING_POT;
    // 魔力水晶以前要拆掉星怒，整個世界只有三四把。改成五顆星
    const mc = RECIPES.find(r => r.out.id === I.MANA_CRYSTAL); mc.cost = [{ id: I.FALLEN_STAR, count: 5 }];
    RECIPES.forEach(r => { if (BLOCKS[r.out.id].isArmor) r.type = 'gear'; });
    RECIPES.push(
        R(I.TORCH, 4, [[I.GEL, 1], [I.WOOD, 1]], undefined, 'basic', '凝膠火把'),
        R(I.HELL_BAR, 1, [[I.HELLSTONE, 4], [I.COAL_ORE, 1]], F, 'basic'),
        R(I.BIG_POTION, 1, [[I.HEALTH_POTION, 2], [I.GLOW_MUSHROOM, 1]], P, 'basic'), R(I.MANA_POTION, 2, [[I.GLASS, 2], [I.GLOW_MUSHROOM, 2]], undefined, 'basic'),
        R(I.SLIME_CROWN, 1, [[I.GEL, 20], [I.GOLD_BAR, 3]], W, 'basic'), R(I.WORM_BAIT, 1, [[I.EBONSTONE, 20], [I.SPIDER_FANG, 3], [I.EYE_LENS, 1]], W, 'basic'), R(I.FIRE_OFFERING, 1, [[I.HELL_BAR, 5], [I.DIAMOND, 5], [I.DARK_CORE, 1]], A, 'basic'),
        R(I.IRON_BOW, 1, [[I.IRON_BAR, 7], [I.SILK, 3]], A, 'tool'), R(I.HELL_PICK, 1, [[I.HELL_BAR, 10], [I.WOOD, 4]], A, 'tool'), R(I.HELL_SWORD, 1, [[I.HELL_BAR, 12], [I.WOOD, 4]], A, 'tool'), R(I.HELL_BOW, 1, [[I.HELL_BAR, 10], [I.SILK, 5]], A, 'tool'),
        R(I.BODY_WOOD, 1, [[I.WOOD, 30]], W, 'gear'), R(I.LEGS_WOOD, 1, [[I.WOOD, 25]], W, 'gear'),
        R(I.BODY_IRON, 1, [[I.IRON_BAR, 8]], A, 'gear'), R(I.LEGS_IRON, 1, [[I.IRON_BAR, 6]], A, 'gear'),
        R(I.HELMET_GOLD, 1, [[I.GOLD_BAR, 5]], A, 'gear'), R(I.BODY_GOLD, 1, [[I.GOLD_BAR, 8]], A, 'gear'), R(I.LEGS_GOLD, 1, [[I.GOLD_BAR, 6]], A, 'gear'),
        R(I.HELMET_DIAMOND, 1, [[I.DIAMOND, 6]], A, 'gear'), R(I.BODY_DIAMOND, 1, [[I.DIAMOND, 10]], A, 'gear'), R(I.LEGS_DIAMOND, 1, [[I.DIAMOND, 8]], A, 'gear'),
        R(I.HELMET_HELL, 1, [[I.HELL_BAR, 8]], A, 'gear'), R(I.BODY_HELL, 1, [[I.HELL_BAR, 14]], A, 'gear'), R(I.LEGS_HELL, 1, [[I.HELL_BAR, 10]], A, 'gear'),
        R(I.ACC_GLOVE, 1, [[I.SPIDER_FANG, 8], [I.SILK, 5], [I.RUBY, 3]], A, 'gear'), R(I.ACC_SHIELD, 1, [[I.GOLD_BAR, 12], [I.EMERALD, 5]], A, 'gear'), R(I.ACC_MAGNET, 1, [[I.IRON_BAR, 15], [I.SAPPHIRE, 3]], A, 'gear')
    );
})();

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const oneOf = (a) => a[Math.floor(Math.random() * a.length)];
// 一疊掉成一個，不要一顆一顆灑滿地
function dropN(x, y, id, count) { if (count > 0) { spawnDrop(x, y, id); drops[drops.length - 1].count = count; } }

// ---- 寶箱內容。越深越好 ----
function openLoot(kind, tx, ty) {
    if (hasAcc(IDS.ACC_CLOVER)) dropN(tx * TILE_SIZE, ty * TILE_SIZE, oneOf([IDS.DIAMOND, IDS.GOLD_BAR, IDS.BIG_POTION, IDS.FALLEN_STAR]), 2); if (Math.random() < 0.25) dropN(tx * TILE_SIZE, ty * TILE_SIZE, oneOf([IDS.BOMB, IDS.KNIFE, IDS.SEED_PUMPKIN, IDS.SEED_BERRY, IDS.SEED_TOMATO]), rnd(3, 6));
    const px = tx * TILE_SIZE + 8, py = ty * TILE_SIZE, give = (id, n) => dropN(px + rnd(-10, 10), py, id, n || 1), I = IDS;
    const accs = [I.ACC_BOOTS, I.ACC_RING, I.ACC_SPRING, I.ACC_MAGNET], few = (list, n) => { list = list.slice(); while (n-- > 0 && list.length) { const e = list.splice(rnd(0, list.length - 1), 1)[0]; give(e[0], rnd(e[1], e[2])); } };
    if (kind === I.SHADOW_CHEST) {
        give(I.COIN, rnd(120, 260)); few([[I.HELL_BAR, 2, 5], [I.DIAMOND, 3, 6], [I.BIG_POTION, 2, 4], [I.MANA_POTION, 2, 4], [I.GOLD_BAR, 5, 10]], 3);
        if (Math.random() < 0.45) give(I.ACC_LAVA); else if (Math.random() < 0.5) give(I.ACC_GLOVE);
    } else if (kind === I.GOLD_CHEST) {
        give(I.COIN, rnd(60, 140)); few([[I.GOLD_BAR, 3, 7], [I.DIAMOND, 1, 3], [I.BIG_POTION, 1, 3], [I.FALLEN_STAR, 2, 4], [I.IRON_BAR, 5, 10], [I.RUBY, 1, 3], [I.EMERALD, 1, 3]], 3);
        if (Math.random() < 0.55) give(oneOf(accs.concat(I.ACC_SHIELD)));
    } else {
        give(I.COIN, rnd(15, 45)); few([[I.TORCH, 5, 12], [I.IRON_BAR, 2, 5], [I.ARROW, 10, 25], [I.HEALTH_POTION, 1, 3], [I.ROPE, 10, 20], [I.TNT, 1, 3], [I.GOLD_BAR, 1, 3], [I.POTION_SHINE, 1, 2], [I.COAL_ORE, 5, 10]], rnd(2, 4));
        if (Math.random() < 0.12) give(oneOf(accs));
    }
    progress('chest', kind);
}
