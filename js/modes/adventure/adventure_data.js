/**
 * 修復：將所有壓縮的單行代碼展開，解決 fullLightUpdate 未定義的錯誤。
 * 包含：地獄、鑽石、弓箭、寶箱、網格合成、存檔系統、完整物理與光照。
 */

// 錯誤攔截
window.onerror = function(msg, url, line) {
    console.error("Error: " + msg + " at line " + line);
};

// ==========================================
// 1. 配置與定義
// ==========================================
const TILE_SIZE = 32;
const CHUNK_W = 2000;  // 增加5倍宽度：400 -> 2000 (容纳所有生态区)
const CHUNK_H = 300;  // 大幅增加高度：100 -> 300 (给更多探索空间) 
const GRAVITY = 0.4;
const MAX_FALL = 12;
const JUMP_FORCE = 7.5;
const ACCEL = 0.5;
const FRICTION = 0.8;
const MINING_RANGE = 5.5; 
const DAY_LEN = 72000; // 增加3倍时间（从24000改为72000）
const MAX_INVENTORY_SLOTS = 40; // 前 20 格是下面那排，後 20 格在手冊的背包頁
const CHEST_SLOTS = 20;
// 編號分三段：0～255 和 500～999 可以放進地圖，300～499 只待在背包。地圖從 2026-12-23 起用 Uint16Array
const TILE_IDS = 1000;
const bagOnly = (id) => id >= 300 && id < 500;

const IDS = {
    AIR: 0, DIRT: 1, GRASS: 2, STONE: 3, WOOD: 4, LEAVES: 5, 
    BEDROCK: 6, TORCH: 7, COAL_ORE: 8, IRON_ORE: 9, GOLD_ORE: 10,
    PLANKS: 11, BRICKS: 12, FLOWER: 13, WATER: 14, SAND: 15,
    FURNACE: 16, IRON_BAR: 17, GOLD_BAR: 18, GLASS: 19, 
    WOOD_PICK: 20, STONE_PICK: 21, IRON_PICK: 22, GOLD_PICK: 23,
    WOOD_SWORD: 30, STONE_SWORD: 31, IRON_SWORD: 32, GOLD_SWORD: 33,
    WOOD_WALL: 40, STONE_WALL: 41, SAPLING: 42, TABLE: 43, CHAIR: 44,
    LAVA: 45, BED: 46, SNOW: 47, ICE: 48, TNT: 49,
    ASH: 50, HELLSTONE: 51, HELL_BRICK: 52, DIAMOND_ORE: 53, DIAMOND: 54,
    DIAMOND_PICK: 55, DIAMOND_SWORD: 56,
    WOOD_PLATFORM: 57, GLASS_WALL: 58, BRICK_WALL: 59, BOOKSHELF: 60,
    CHEST: 61, WOOD_BOW: 62, ARROW: 63,
    LOOT_CHEST: 64, 
    DOOR_CLOSED: 65, 
    DOOR_OPEN: 66,
    // --- 新增 BOSS 召喚物 ID ---
    EYE_SUMMON: 70,
    // --- 天空生態系 ---
    CLOUD: 71, SUNPLATE: 72, SKYWARE_CHEST: 73,
    // --- 新武器與道具 ---
    MAGIC_STAFF: 80, HEALTH_POTION: 81, STARFURY: 82,
    // --- 腐化之地 ---
    EBONSTONE: 100, EATER_OF_SOULS: 101,
    // --- 道具 ---
    MANA_CRYSTAL: 102, // 增加魔力上限
    CLOUD_IN_BOTTLE: 103, // 二段跳飾品
    // --- 農耕與林業 ---
    HOE: 110, TILLED_DIRT: 111, SEEDS: 112, WHEAT_CROP: 113, WHEAT: 114, BREAD: 115,
    ACORN: 116, WHEAT_RIPE: 117,
    // --- 建築與裝飾 ---
    FENCE: 120, LANTERN: 121, CAMPFIRE: 122,
    // --- 經濟與裝備 ---
    COIN: 130, 
    HELMET_WOOD: 131, HELMET_IRON: 132, HELMET_MINER: 133, // 礦工頭盔(會發光)
    NPC_MERCHANT: 140, // 商人實體 ID
    // --- 工藝站與材料 ---
    WORKBENCH: 150, ANVIL: 151,
    CLAY: 152, RED_BRICK: 153, CLAY_POT: 154,
    // --- 環境物件 ---
    POT: 155, // 野外生成的罐子
    // --- 攀爬與材料 ---
    COBWEB: 160, SILK: 161, ROPE: 162, CHAIN: 163,
    // --- 裝修工具 ---
    HAMMER: 170, PAINT_BRUSH: 171,
    PAINT_RED: 172, PAINT_GREEN: 173, PAINT_BLUE: 174,
    // --- 家具 ---
    SIGN: 175,
    // --- 叢林生態 ---
    MUD: 180, JUNGLE_GRASS: 181, JUNGLE_SPORES: 182, VINE: 183,
    STINGER: 184, // 黃蜂掉落物
    // --- 武器與工具 ---
    GRAPPLING_HOOK: 190, 
    BOOMERANG: 191,
    BLADE_OF_GRASS: 192,
    // 怪物 ID (用於標記類型，不作為方塊)
    DEMON_EYE: 90, SKELETON: 91, HORNET: 195,
    // --- 高科技/魔法 ---
    TELEPORTER: 200,
    // --- 釣魚工具與漁獲 ---
    WOOD_FISHING_ROD: 210,
    RAW_FISH: 211, COOKED_FISH: 212,
    TRASH: 213, // 破鞋子之類的
    GOLDEN_CARP: 214, // 值錢的魚
    // --- 烹飪設施 ---
    COOKING_POT: 215,
    SOUP: 216, // 魚湯
    // --- 生物與捕捉 ---
    BUG_NET: 220,
    ITEM_BUNNY: 221, ITEM_FIREFLY: 222, // 物品狀態的生物
    CARROT: 223, // 寵物召喚物
    // --- 花草與藥水 ---
    DAYBLOOM: 230, MOONGLOW: 231,
    POTION_SWIFTNESS: 232, POTION_SHINE: 233,
    // --- 容器與燈具 ---
    BOTTLE: 250, FIREFLY_IN_A_BOTTLE: 251,
    // --- 寶石礦物 (鑽石已有，新增其他) ---
    RUBY_ORE: 252, SAPPHIRE_ORE: 253, EMERALD_ORE: 254,
    RUBY: 255, SAPPHIRE: 25, EMERALD: 26,  // 修正：256->25, 257->26 (Uint8Array只能存0-255)
    // --- 晶火磚 (發光建材) ---
    GEMSPARK_RED: 27, GEMSPARK_BLUE: 28, GEMSPARK_GREEN: 29,  // 修正：260->27, 261->28, 262->29 (Uint8Array只能存0-255)
    // --- 環境物件 ---
    TOMBSTONE: 24  // 使用24（空閒ID），因為Uint8Array只能存0-255，270會溢出成14
};

const BLOCKS = {
    [IDS.AIR]:   { name: "空氣", solid: false, transparent: true },
    [IDS.DIRT]:  { name: "泥土", solid: true, hardness: 15, color: "#5d4037" },
    [IDS.GRASS]: { name: "草地", solid: true, hardness: 18, color: "#388e3c" },
    [IDS.STONE]: { name: "石頭", solid: true, hardness: 40, color: "#9e9e9e" },
    [IDS.WOOD]:  { name: "原木", solid: true, hardness: 20, color: "#5d4037", scale: 0.8 },
    [IDS.LEAVES]:{ name: "樹葉", solid: true, hardness: 5, transparent: true, color: "#2e7d32" },
    [IDS.BEDROCK]:{ name: "基岩", solid: true, hardness: 99999, color: "#000" },
    [IDS.TORCH]: { name: "火把", solid: false, light: 15, transparent: true, hardness: 1, breakInstantly: true, color: "#ffeb3b" },
    [IDS.COAL_ORE]:{ name: "煤礦", solid: true, hardness: 50, color: "#212121" },
    [IDS.IRON_ORE]:{ name: "鐵礦", solid: true, hardness: 60, color: "#a1887f" },
    [IDS.GOLD_ORE]:{ name: "金礦", solid: true, hardness: 70, color: "#ffb300" },
    [IDS.PLANKS]: { name: "木板", solid: true, hardness: 25, color: "#8d6e63" },
    [IDS.BRICKS]: { name: "石磚", solid: true, hardness: 50, color: "#616161" },
    [IDS.FLOWER]: { name: "小花", solid: false, hardness: 1, breakInstantly: true, transparent: true },
    [IDS.WATER]: { name: "水", solid: false, transparent: true, liquid: true, color: "rgba(33, 150, 243, 0.6)" },
    [IDS.SAND]:  { name: "沙子", solid: true, hardness: 10, color: "#fdd835" },
    [IDS.FURNACE]:{ name: "熔爐", solid: true, hardness: 40, color: "#424242" },
    [IDS.IRON_BAR]:{ name: "鐵錠", solid: false, color: "#b0bec5" },
    [IDS.GOLD_BAR]:{ name: "金錠", solid: false, color: "#ffeb3b" },
    [IDS.GLASS]: { name: "玻璃", solid: true, transparent: true, hardness: 2, color: "#81d4fa" },
    [IDS.WOOD_WALL]: { name: "木牆", solid: false, isWall: true, color: "#3e2723" },
    [IDS.STONE_WALL]: { name: "石牆", solid: false, isWall: true, color: "#424242" },
    [IDS.SAPLING]: { name: "樹苗", solid: false, hardness: 1, breakInstantly: true, color: "#4caf50" },
    [IDS.TABLE]: { name: "桌子", solid: true, hardness: 15, transparent: true, color: "#8d6e63" },
    [IDS.CHAIR]: { name: "椅子", solid: false, hardness: 10, transparent: true, color: "#8d6e63" },
    [IDS.LAVA]: { name: "岩漿", solid: false, transparent: true, liquid: true, light: 15, color: "#ff5722" },
    [IDS.BED]: { name: "床", solid: false, hardness: 15, transparent: true, color: "#ef5350" },
    [IDS.SNOW]: { name: "雪塊", solid: true, hardness: 10, color: "#ffffff" },
    [IDS.ICE]: { name: "冰塊", solid: true, transparent: true, hardness: 20, color: "#b3e5fc" },
    [IDS.TNT]: { name: "炸藥", solid: true, hardness: 1, color: "#d32f2f" },
    [IDS.ASH]: { name: "灰燼塊", solid: true, hardness: 15, color: "#424242" },
    [IDS.HELLSTONE]: { name: "獄石", solid: true, hardness: 80, color: "#b71c1c" },
    [IDS.HELL_BRICK]: { name: "獄石磚", solid: true, hardness: 60, color: "#5d4037" },
    [IDS.DIAMOND_ORE]: { name: "鑽石礦", solid: true, hardness: 100, color: "#29b6f6" },
    [IDS.DIAMOND]: { name: "鑽石", solid: false, hardness: 1, breakInstantly: true, color: "#00bcd4" },
    [IDS.WOOD_PLATFORM]: { name: "木平台", solid: true, platform: true, hardness: 5, transparent: true, color: "#8d6e63" },
    [IDS.GLASS_WALL]: { name: "玻璃牆", solid: false, isWall: true, color: "#81d4fa" },
    [IDS.BRICK_WALL]: { name: "磚牆", solid: false, isWall: true, color: "#616161" },
    [IDS.BOOKSHELF]: { name: "書架", solid: true, hardness: 20, transparent: true, color: "#5d4037" },
    [IDS.ARROW]: { name: "箭矢", solid: false, color: "#fff" },
    [IDS.WOOD_BOW]: { name: "木弓", solid: false, range: 400, damage: 3, color: "#8d6e63", isBow: true, durability: 40 },
    [IDS.CHEST]: { name: "箱子", solid: false, hardness: 15, transparent: true, color: "#ffb300" },
    [IDS.LOOT_CHEST]: { name: "寶箱(未開)", solid: false, hardness: 99999, transparent: true, color: "#ff6f00" }, // 探索宝箱不能被挖掘
    [IDS.DOOR_CLOSED]: { name: "門(關)", solid: true, hardness: 15, transparent: true, color: "#5d4037" },
    [IDS.DOOR_OPEN]: { name: "門(開)", solid: false, hardness: 15, transparent: true, color: "#5d4037" },
    // --- 新增 BOSS 召喚物屬性 ---
    [IDS.EYE_SUMMON]: { name: "怪異眼球 (BOSS召喚道具)", solid: false, color: "#b71c1c", scale: 0.6 },
    // --- 天空生態系 ---
    [IDS.CLOUD]: { name: "雲塊", solid: false, hardness: 5, transparent: true, color: "#f5f5f5" }, // 云块不阻挡玩家
    [IDS.SUNPLATE]: { name: "天域磚", solid: true, hardness: 60, color: "#ffd54f" },
    [IDS.SKYWARE_CHEST]: { name: "天域寶箱", solid: false, hardness: 99999, transparent: true, color: "#0288d1" },
    // --- 新武器與道具 ---
    [IDS.MAGIC_STAFF]: { name: "魔法法杖", solid: false, damage: 6, color: "#e040fb", isMagic: true, durability: 60 },
    [IDS.STARFURY]: { name: "星怒", solid: false, damage: 15, range: 250, color: "#ff4081", isMagic: true, durability: 150 },
    [IDS.HEALTH_POTION]: { name: "治療藥水", solid: false, heal: 3, color: "#f44336", consumable: true },
    // --- 腐化之地 ---
    [IDS.EBONSTONE]: { name: "黑檀石", solid: true, hardness: 60, color: "#6a1b9a" },
    // --- 新道具 ---
    [IDS.MANA_CRYSTAL]: { name: "魔力水晶", solid: false, color: "#2979ff", consumable: true },
    [IDS.CLOUD_IN_BOTTLE]: { name: "瓶中雲", solid: false, color: "#e0f7fa", passive: true }, // passive 代表被動飾品
    // --- 農耕與林業 ---
    [IDS.HOE]: { name: "鋤頭", solid: false, toolSpeed: 5, color: "#8d6e63" },
    [IDS.TILLED_DIRT]: { name: "耕地", solid: true, hardness: 10, color: "#4e342e" },
    [IDS.SEEDS]: { name: "種子", solid: false, color: "#a5d6a7" },
    [IDS.WHEAT_CROP]: { name: "小麥作物", solid: false, transparent: true, breakInstantly: true, color: "#dcedc8" },
    [IDS.WHEAT_RIPE]: { name: "成熟小麥", solid: false, transparent: true, breakInstantly: true, color: "#fdd835" }, // 金黃色
    [IDS.WHEAT]: { name: "小麥", solid: false, color: "#ffeb3b" },
    [IDS.BREAD]: { name: "麵包", solid: false, heal: 2, consumable: true, color: "#d7ccc8" },
    [IDS.ACORN]: { name: "橡實", solid: false, hardness: 1, breakInstantly: true, color: "#8d6e63" },
    // --- 裝飾建材 ---
    [IDS.FENCE]: { name: "柵欄", solid: false, isWall: true, color: "#795548" }, // 柵欄視為背景牆的一種，不阻擋移動
    [IDS.LANTERN]: { name: "吊燈", solid: false, light: 15, transparent: true, hardness: 1, breakInstantly: true, color: "#ff9800" },
    [IDS.CAMPFIRE]: { name: "營火", solid: false, light: 14, transparent: true, hardness: 5, color: "#ff5722" },
    // --- 錢幣與裝備 ---
    [IDS.COIN]: { name: "銅幣", solid: false, color: "#ffcc80", scale: 0.6 },
    [IDS.HELMET_WOOD]: { name: "木頭盔", solid: false, defense: 1, color: "#8d6e63", isArmor: true },
    [IDS.HELMET_IRON]: { name: "鐵頭盔", solid: false, defense: 3, color: "#b0bec5", isArmor: true },
    [IDS.HELMET_MINER]: { name: "礦工頭盔", solid: false, defense: 2, light: 10, color: "#ffca28", isArmor: true }, // 自帶光照
    // --- 工藝站 ---
    [IDS.WORKBENCH]: { name: "工作台", solid: false, platform: true, hardness: 15, transparent: true, color: "#8d6e63" }, // 類似平台可跳上去
    [IDS.ANVIL]: { name: "鐵砧", solid: false, hardness: 50, transparent: true, color: "#37474f" },
    // --- 材料與裝飾 ---
    [IDS.CLAY]: { name: "黏土", solid: true, hardness: 10, color: "#bcaaa4" },
    [IDS.RED_BRICK]: { name: "紅磚", solid: true, hardness: 40, color: "#d32f2f" },
    [IDS.CLAY_POT]: { name: "花盆", solid: false, hardness: 5, transparent: true, color: "#d84315" },
    // --- 環境物件 ---
    [IDS.POT]: { name: "陶罐", solid: false, hardness: 1, breakInstantly: true, transparent: true, color: "#8d6e63" },
    // --- 攀爬與材料 ---
    [IDS.COBWEB]: { name: "蜘蛛網", solid: false, hardness: 1, breakInstantly: true, transparent: true, color: "#e0e0e0", slow: true },
    [IDS.SILK]: { name: "絲線", solid: false, color: "#fafafa" },
    [IDS.ROPE]: { name: "繩索", solid: false, climbable: true, transparent: true, hardness: 1, breakInstantly: true, color: "#8d6e63" },
    [IDS.CHAIN]: { name: "鐵鍊", solid: false, climbable: true, transparent: true, hardness: 2, color: "#bdbdbd" },
    // --- 裝修工具 ---
    [IDS.HAMMER]: { name: "錘子 (拆除用)", solid: false, toolSpeed: 4, color: "#795548", durability: 100 }, // 拆牆用
    [IDS.PAINT_BRUSH]: { name: "油漆刷", solid: false, color: "#fff", durability: 40 },
    // --- 油漆 (消耗品) ---
    [IDS.PAINT_RED]: { name: "紅漆", solid: false, color: "#f44336", isPaint: 1 },
    [IDS.PAINT_GREEN]: { name: "綠漆", solid: false, color: "#4caf50", isPaint: 2 },
    [IDS.PAINT_BLUE]: { name: "藍漆", solid: false, color: "#2196f3", isPaint: 3 },
    // --- 家具 ---
    [IDS.SIGN]: { name: "告示牌", solid: false, hardness: 2, transparent: true, color: "#8d6e63" },
    // --- 叢林方塊 ---
    [IDS.MUD]: { name: "泥土", solid: true, hardness: 15, color: "#5d4037" }, // 比土深色
    [IDS.JUNGLE_GRASS]: { name: "叢林草", solid: true, hardness: 20, color: "#2e7d32" }, // 鮮綠色
    [IDS.JUNGLE_SPORES]: { name: "叢林孢子", solid: false, light: 5, color: "#76ff03" }, // 發微光
    [IDS.VINE]: { name: "藤蔓", solid: false, transparent: true, breakInstantly: true, color: "#2e7d32" },
    [IDS.STINGER]: { name: "毒刺", solid: false, color: "#212121" },
    // --- 裝備 ---
    [IDS.GRAPPLING_HOOK]: { name: "鉤爪", solid: false, color: "#616161", isTool: true, durability: 200 },
    [IDS.BOOMERANG]: { name: "迴旋鏢", solid: false, damage: 8, range: 300, color: "#ffab91", durability: 50 },
    [IDS.BLADE_OF_GRASS]: { name: "草薙", solid: false, damage: 15, toolSpeed: 1, range: 120, color: "#76ff03", durability: 120 }, // 範圍大
    // --- 傳送門 ---
    [IDS.TELEPORTER]: { name: "傳送門", solid: false, hardness: 50, transparent: true, color: "#00e5ff" },
    // --- 釣魚工具與漁獲 ---
    [IDS.WOOD_FISHING_ROD]: { name: "木釣竿", solid: false, color: "#8d6e63", isFishingRod: true, durability: 60 },
    [IDS.RAW_FISH]: { name: "生魚", solid: false, heal: 1, consumable: true, color: "#90caf9" },
    [IDS.COOKED_FISH]: { name: "熟魚", solid: false, heal: 5, buffTime: 7200, color: "#ffab91", consumable: true }, // 2分鐘 buff
    [IDS.GOLDEN_CARP]: { name: "黃金鯉魚", solid: false, color: "#ffd700", value: 100 }, // 賣錢用
    [IDS.TRASH]: { name: "破鞋", solid: false, color: "#616161" },
    [IDS.SOUP]: { name: "鮮魚湯", solid: false, heal: 8, buffTime: 10800, color: "#ffe0b2", consumable: true },
    [IDS.COOKING_POT]: { name: "烹飪鍋", solid: false, hardness: 20, transparent: true, color: "#616161" },
    // --- 捕捉工具 ---
    [IDS.BUG_NET]: { name: "捕蟲網", solid: false, color: "#bdbdbd", isNet: true, durability: 80 },
    [IDS.CARROT]: { name: "胡蘿蔔", solid: false, color: "#ff9800", isPetItem: true },
    // --- 生物物品 ---
    [IDS.ITEM_BUNNY]: { name: "兔子", solid: false, color: "#fff" },
    [IDS.ITEM_FIREFLY]: { name: "螢火蟲", solid: false, color: "#76ff03", light: 5 }, // 拿在手上會發光
    // --- 藥草 (可種植，這裡簡化為直接採集) ---
    [IDS.DAYBLOOM]: { name: "太陽花", solid: false, transparent: true, breakInstantly: true, color: "#ffeb3b" },
    [IDS.MOONGLOW]: { name: "月光草", solid: false, transparent: true, breakInstantly: true, color: "#29b6f6", light: 5 },
    // --- 藥水 ---
    [IDS.POTION_SWIFTNESS]: { name: "敏捷藥水", solid: false, color: "#76ff03", consumable: true, buffTime: 3600 }, // 1分鐘加速
    [IDS.POTION_SHINE]: { name: "光芒藥水", solid: false, color: "#ffeb3b", consumable: true, buffTime: 3600 }, // 1分鐘發光
    // --- 容器與燈具 ---
    [IDS.BOTTLE]: { name: "空瓶", solid: false, transparent: true, breakInstantly: true, color: "#e0f7fa" },
    [IDS.FIREFLY_IN_A_BOTTLE]: { name: "螢火蟲瓶", solid: false, transparent: true, light: 12, breakInstantly: true, color: "#76ff03" }, // 提供綠色光照
    // --- 寶石礦 (硬度高) ---
    [IDS.RUBY_ORE]: { name: "紅寶石礦", solid: true, hardness: 80, color: "#ef5350" },
    [IDS.SAPPHIRE_ORE]: { name: "藍寶石礦", solid: true, hardness: 80, color: "#42a5f5" },
    [IDS.EMERALD_ORE]: { name: "翡翠礦", solid: true, hardness: 80, color: "#66bb6a" },
    // --- 寶石物品 ---
    [IDS.RUBY]: { name: "紅寶石", solid: false, hardness: 1, breakInstantly: true, color: "#d50000" },
    [IDS.SAPPHIRE]: { name: "藍寶石", solid: false, hardness: 1, breakInstantly: true, color: "#2962ff" },
    [IDS.EMERALD]: { name: "翡翠", solid: false, hardness: 1, breakInstantly: true, color: "#00c853" },
    // --- 晶火磚 (自體發光，適合蓋房子) ---
    [IDS.GEMSPARK_RED]: { name: "紅晶火磚", solid: true, hardness: 10, light: 15, color: "#ffcdd2" },
    [IDS.GEMSPARK_BLUE]: { name: "藍晶火磚", solid: true, hardness: 10, light: 15, color: "#bbdefb" },
    [IDS.GEMSPARK_GREEN]: { name: "綠晶火磚", solid: true, hardness: 10, light: 15, color: "#c8e6c9" },
    // --- 墓碑 ---
    [IDS.TOMBSTONE]: { name: "墓碑", solid: false, hardness: 10, transparent: true, color: "#bdbdbd" },

    // 工具（添加耐久度）
    [IDS.WOOD_PICK]: { name: "木鎬", solid: false, toolSpeed: 3, damage: 2, color: "#8d6e63", durability: 50 },
    [IDS.STONE_PICK]:{ name: "石鎬", solid: false, toolSpeed: 5, damage: 3, color: "#757575", durability: 80 },
    [IDS.IRON_PICK]: { name: "鐵鎬", solid: false, toolSpeed: 8, damage: 4, color: "#b0bec5", durability: 150 },
    [IDS.GOLD_PICK]: { name: "金鎬", solid: false, toolSpeed: 12, damage: 3, color: "#ffeb3b", durability: 120 },
    [IDS.DIAMOND_PICK]:{ name: "鑽石鎬", solid: false, toolSpeed: 20, damage: 5, color: "#00bcd4", durability: 300 },

    [IDS.WOOD_SWORD]:{ name: "木劍", solid: false, toolSpeed: 1, damage: 4, range: 80, color: "#8d6e63", durability: 30 },
    [IDS.STONE_SWORD]:{ name: "石劍", solid: false, toolSpeed: 1, damage: 5, range: 80, color: "#757575", durability: 50 },
    [IDS.IRON_SWORD]:{ name: "鐵劍", solid: false, toolSpeed: 1, damage: 7, range: 90, color: "#b0bec5", durability: 100 },
    [IDS.GOLD_SWORD]:{ name: "金劍", solid: false, toolSpeed: 1, damage: 6, range: 90, color: "#ffeb3b", durability: 80 },
    [IDS.DIAMOND_SWORD]:{ name: "鑽石劍", solid: false, toolSpeed: 1, damage: 10, range: 110, color: "#00bcd4", durability: 200 }
};

const RECIPES = [
    // 基礎
    { name: "鐵錠", type: "basic", out: { id: IDS.IRON_BAR, count: 1 }, cost: [{ id: IDS.IRON_ORE, count: 3 }], station: IDS.FURNACE },
    { name: "金錠", type: "basic", out: { id: IDS.GOLD_BAR, count: 1 }, cost: [{ id: IDS.GOLD_ORE, count: 3 }], station: IDS.FURNACE },
    { name: "鑽石", type: "basic", out: { id: IDS.DIAMOND, count: 1 }, cost: [{ id: IDS.DIAMOND_ORE, count: 1 }] },
    { name: "炸藥", type: "basic", out: { id: IDS.TNT, count: 1 }, cost: [{ id: IDS.SAND, count: 5 }, { id: IDS.COAL_ORE, count: 3 }] },
    { name: "熔爐", type: "basic", out: { id: IDS.FURNACE, count: 1 }, cost: [{ id: IDS.STONE, count: 20 }, { id: IDS.TORCH, count: 4 }] },
    { name: "床", type: "basic", out: { id: IDS.BED, count: 1 }, cost: [{ id: IDS.PLANKS, count: 5 }, { id: IDS.SILK, count: 5 }] },
    { name: "箱子", type: "basic", out: { id: IDS.CHEST, count: 1 }, cost: [{ id: IDS.PLANKS, count: 8 }, { id: IDS.IRON_BAR, count: 2 }], station: IDS.WORKBENCH },
    { name: "營火", type: "basic", out: { id: IDS.CAMPFIRE, count: 1 }, cost: [{ id: IDS.WOOD, count: 10 }, { id: IDS.TORCH, count: 3 }] },
    // --- 新增製作站配方 ---
    { name: "工作台", type: "basic", out: { id: IDS.WORKBENCH, count: 1 }, cost: [{ id: IDS.WOOD, count: 10 }] },
    { name: "鐵砧", type: "basic", out: { id: IDS.ANVIL, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 5 }], station: IDS.WORKBENCH },
    
    // --- 新增 BOSS 召喚配方 ---
    { name: "怪異眼球 (BOSS召喚道具)", type: "basic", out: { id: IDS.EYE_SUMMON, count: 1 }, cost: [{ id: IDS.GLASS, count: 5 }, { id: IDS.GOLD_ORE, count: 2 }] },
    
    // --- 新武器與道具配方 ---
    { name: "治療藥水", type: "tool", out: { id: IDS.HEALTH_POTION, count: 1 }, cost: [{ id: IDS.GLASS, count: 1 }, { id: IDS.FLOWER, count: 2 }] },
    { name: "魔法法杖", type: "tool", out: { id: IDS.MAGIC_STAFF, count: 1 }, cost: [{ id: IDS.DIAMOND, count: 2 }, { id: IDS.GOLD_BAR, count: 5 }] },
    { name: "魔力水晶", type: "tool", out: { id: IDS.MANA_CRYSTAL, count: 1 }, cost: [{ id: IDS.STARFURY, count: 1 }] }, // 暫時用星怒換
    { name: "瓶中雲", type: "tool", out: { id: IDS.CLOUD_IN_BOTTLE, count: 1 }, cost: [{ id: IDS.CLOUD, count: 10 }, { id: IDS.GLASS, count: 1 }] },
    // --- 材料 ---
    { name: "絲線", type: "basic", out: { id: IDS.SILK, count: 1 }, cost: [{ id: IDS.COBWEB, count: 7 }] },
    // --- 攀爬工具 ---
    { name: "繩索 (10)", type: "tool", out: { id: IDS.ROPE, count: 10 }, cost: [{ id: IDS.SILK, count: 1 }] },
    { name: "鐵鍊 (10)", type: "tool", out: { id: IDS.CHAIN, count: 10 }, cost: [{ id: IDS.IRON_BAR, count: 1 }], station: IDS.ANVIL },
    // --- 裝修工具 ---
    { name: "錘子", type: "tool", out: { id: IDS.HAMMER, count: 1 }, cost: [{ id: IDS.WOOD, count: 8 }, { id: IDS.STONE, count: 2 }] },
    { name: "油漆刷", type: "tool", out: { id: IDS.PAINT_BRUSH, count: 1 }, cost: [{ id: IDS.WOOD, count: 5 }, { id: IDS.SILK, count: 2 }] },
    { name: "告示牌", type: "build", out: { id: IDS.SIGN, count: 1 }, cost: [{ id: IDS.WOOD, count: 6 }] },
    // --- 叢林裝備 ---
    { name: "草薙", type: "tool", out: { id: IDS.BLADE_OF_GRASS, count: 1 }, cost: [{ id: IDS.JUNGLE_SPORES, count: 10 }, { id: IDS.STINGER, count: 10 }], station: IDS.ANVIL },
    { name: "鉤爪", type: "tool", out: { id: IDS.GRAPPLING_HOOK, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 3 }, { id: IDS.CHAIN, count: 3 }] },
    { name: "迴旋鏢", type: "tool", out: { id: IDS.BOOMERANG, count: 1 }, cost: [{ id: IDS.WOOD, count: 10 }, { id: IDS.COBWEB, count: 5 }], station: IDS.WORKBENCH },
    // --- 傳送門 ---
    { name: "傳送門", type: "build", out: { id: IDS.TELEPORTER, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 10 }, { id: IDS.GLASS, count: 5 }, { id: IDS.GOLD_BAR, count: 2 }, { id: IDS.DIAMOND, count: 1 }], station: IDS.ANVIL },
    // --- 油漆 ---
    { name: "紅漆 (5)", type: "basic", out: { id: IDS.PAINT_RED, count: 5 }, cost: [{ id: IDS.FLOWER, count: 1 }, { id: IDS.GLASS, count: 1 }] },
    { name: "綠漆 (5)", type: "basic", out: { id: IDS.PAINT_GREEN, count: 5 }, cost: [{ id: IDS.FLOWER, count: 1 }, { id: IDS.GLASS, count: 1 }] },
    { name: "藍漆 (5)", type: "basic", out: { id: IDS.PAINT_BLUE, count: 5 }, cost: [{ id: IDS.FLOWER, count: 1 }, { id: IDS.GLASS, count: 1 }] },
    // --- 農具 ---
    { name: "鋤頭", type: "tool", out: { id: IDS.HOE, count: 1 }, cost: [{ id: IDS.WOOD, count: 5 }, { id: IDS.STONE, count: 2 }] },
    { name: "麵包", type: "basic", out: { id: IDS.BREAD, count: 1 }, cost: [{ id: IDS.WHEAT, count: 3 }], station: IDS.FURNACE },
    // --- 釣魚工具 ---
    { name: "木釣竿", type: "tool", out: { id: IDS.WOOD_FISHING_ROD, count: 1 }, cost: [{ id: IDS.WOOD, count: 8 }, { id: IDS.COBWEB, count: 2 }], station: IDS.WORKBENCH },
    // --- 料理 ---
    { name: "熟魚", type: "basic", out: { id: IDS.COOKED_FISH, count: 1 }, cost: [{ id: IDS.RAW_FISH, count: 1 }], station: IDS.COOKING_POT },
    // --- 捕捉工具 ---
    { name: "捕蟲網", type: "tool", out: { id: IDS.BUG_NET, count: 1 }, cost: [{ id: IDS.WOOD, count: 10 }, { id: IDS.SILK, count: 5 }], station: IDS.WORKBENCH },
    // --- 煉金術 (需空瓶/玻璃 + 藥草) ---
    { name: "敏捷藥水", type: "basic", out: { id: IDS.POTION_SWIFTNESS, count: 1 }, cost: [{ id: IDS.GLASS, count: 1 }, { id: IDS.DAYBLOOM, count: 1 }], station: IDS.COOKING_POT },
    { name: "光芒藥水", type: "basic", out: { id: IDS.POTION_SHINE, count: 1 }, cost: [{ id: IDS.GLASS, count: 1 }, { id: IDS.MOONGLOW, count: 1 }], station: IDS.COOKING_POT },
    // --- 玻璃製品 ---
    { name: "空瓶 (2)", type: "basic", out: { id: IDS.BOTTLE, count: 2 }, cost: [{ id: IDS.GLASS, count: 1 }], station: IDS.FURNACE },
    // --- 吊燈 (空瓶+螢火蟲) ---
    { name: "螢火蟲瓶", type: "basic", out: { id: IDS.FIREFLY_IN_A_BOTTLE, count: 1 }, cost: [{ id: IDS.BOTTLE, count: 1 }, { id: IDS.ITEM_FIREFLY, count: 1 }] },
    // --- 寶石處理 ---
    { name: "紅寶石", type: "basic", out: { id: IDS.RUBY, count: 1 }, cost: [{ id: IDS.RUBY_ORE, count: 1 }] },
    { name: "藍寶石", type: "basic", out: { id: IDS.SAPPHIRE, count: 1 }, cost: [{ id: IDS.SAPPHIRE_ORE, count: 1 }] },
    { name: "翡翠", type: "basic", out: { id: IDS.EMERALD, count: 1 }, cost: [{ id: IDS.EMERALD_ORE, count: 1 }] },
    // --- 晶火磚 (玻璃+寶石 = 20塊磚) ---
    { name: "紅晶火磚 (20)", type: "build", out: { id: IDS.GEMSPARK_RED, count: 20 }, cost: [{ id: IDS.GLASS, count: 20 }, { id: IDS.RUBY, count: 1 }], station: IDS.WORKBENCH },
    { name: "藍晶火磚 (20)", type: "build", out: { id: IDS.GEMSPARK_BLUE, count: 20 }, cost: [{ id: IDS.GLASS, count: 20 }, { id: IDS.SAPPHIRE, count: 1 }], station: IDS.WORKBENCH },
    { name: "綠晶火磚 (20)", type: "build", out: { id: IDS.GEMSPARK_GREEN, count: 20 }, cost: [{ id: IDS.GLASS, count: 20 }, { id: IDS.EMERALD, count: 1 }], station: IDS.WORKBENCH },
    // --- 寵物召喚 ---
    { name: "胡蘿蔔", type: "basic", out: { id: IDS.CARROT, count: 1 }, cost: [{ id: IDS.ITEM_BUNNY, count: 1 }, { id: IDS.WOOD, count: 5 }] }, // 用抓到的兔子馴化
    { name: "鮮魚湯", type: "basic", out: { id: IDS.SOUP, count: 1 }, cost: [{ id: IDS.RAW_FISH, count: 1 }, { id: IDS.MUD, count: 1 }], station: IDS.COOKING_POT },

    // 工具
    { name: "火把 (4)", type: "basic", out: { id: IDS.TORCH, count: 4 }, cost: [{ id: IDS.COAL_ORE, count: 1 }, { id: IDS.WOOD, count: 1 }] },
    { name: "箭矢 (4)", type: "tool", out: { id: IDS.ARROW, count: 4 }, cost: [{ id: IDS.STONE, count: 1 }, { id: IDS.WOOD, count: 1 }] },
    { name: "木弓", type: "tool", out: { id: IDS.WOOD_BOW, count: 1 }, cost: [{ id: IDS.WOOD, count: 10 }] },
    { name: "木鎬", type: "tool", out: { id: IDS.WOOD_PICK, count: 1 }, cost: [{ id: IDS.WOOD, count: 5 }] },
    { name: "木劍", type: "tool", out: { id: IDS.WOOD_SWORD, count: 1 }, cost: [{ id: IDS.WOOD, count: 7 }] },
    { name: "石鎬", type: "tool", out: { id: IDS.STONE_PICK, count: 1 }, cost: [{ id: IDS.STONE, count: 5 }, { id: IDS.WOOD, count: 2 }] },
    { name: "石劍", type: "tool", out: { id: IDS.STONE_SWORD, count: 1 }, cost: [{ id: IDS.STONE, count: 7 }, { id: IDS.WOOD, count: 2 }] },
    { name: "鐵鎬", type: "tool", out: { id: IDS.IRON_PICK, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 5 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
    { name: "鐵劍", type: "tool", out: { id: IDS.IRON_SWORD, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 7 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
    { name: "金鎬", type: "tool", out: { id: IDS.GOLD_PICK, count: 1 }, cost: [{ id: IDS.GOLD_BAR, count: 5 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
    { name: "金劍", type: "tool", out: { id: IDS.GOLD_SWORD, count: 1 }, cost: [{ id: IDS.GOLD_BAR, count: 7 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
    { name: "鑽石鎬", type: "tool", out: { id: IDS.DIAMOND_PICK, count: 1 }, cost: [{ id: IDS.DIAMOND, count: 5 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
    { name: "鑽石劍", type: "tool", out: { id: IDS.DIAMOND_SWORD, count: 1 }, cost: [{ id: IDS.DIAMOND, count: 7 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
    // --- 防具配方 ---
    { name: "木頭盔", type: "tool", out: { id: IDS.HELMET_WOOD, count: 1 }, cost: [{ id: IDS.WOOD, count: 20 }], station: IDS.WORKBENCH },
    { name: "鐵頭盔", type: "tool", out: { id: IDS.HELMET_IRON, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 5 }], station: IDS.ANVIL },
    { name: "礦工頭盔", type: "tool", out: { id: IDS.HELMET_MINER, count: 1 }, cost: [{ id: IDS.GOLD_BAR, count: 5 }, { id: IDS.TORCH, count: 5 }], station: IDS.ANVIL },

    // 建築
    { name: "木板 (4)", type: "build", out: { id: IDS.PLANKS, count: 4 }, cost: [{ id: IDS.WOOD, count: 1 }] },
    { name: "玻璃", type: "build", out: { id: IDS.GLASS, count: 1 }, cost: [{ id: IDS.SAND, count: 2 }], station: IDS.FURNACE },
    { name: "石磚", type: "build", out: { id: IDS.BRICKS, count: 1 }, cost: [{ id: IDS.STONE, count: 1 }] },
    { name: "紅磚", type: "build", out: { id: IDS.RED_BRICK, count: 1 }, cost: [{ id: IDS.CLAY, count: 1 }], station: IDS.FURNACE },
    { name: "獄石磚", type: "build", out: { id: IDS.HELL_BRICK, count: 1 }, cost: [{ id: IDS.HELLSTONE, count: 1 }, { id: IDS.STONE, count: 1 }] },
    { name: "木平台 (4)", type: "build", out: { id: IDS.WOOD_PLATFORM, count: 4 }, cost: [{ id: IDS.WOOD, count: 1 }] },
    { name: "木牆 (4)", type: "build", out: { id: IDS.WOOD_WALL, count: 4 }, cost: [{ id: IDS.WOOD, count: 1 }] },
    { name: "石牆 (4)", type: "build", out: { id: IDS.STONE_WALL, count: 4 }, cost: [{ id: IDS.STONE, count: 1 }] },
    { name: "玻璃牆 (4)", type: "build", out: { id: IDS.GLASS_WALL, count: 4 }, cost: [{ id: IDS.GLASS, count: 1 }] },
    { name: "磚牆 (4)", type: "build", out: { id: IDS.BRICK_WALL, count: 4 }, cost: [{ id: IDS.BRICKS, count: 1 }] },
    { name: "桌子", type: "build", out: { id: IDS.TABLE, count: 1 }, cost: [{ id: IDS.PLANKS, count: 8 }] },
    { name: "椅子", type: "build", out: { id: IDS.CHAIR, count: 1 }, cost: [{ id: IDS.PLANKS, count: 4 }] },
    { name: "書架", type: "build", out: { id: IDS.BOOKSHELF, count: 1 }, cost: [{ id: IDS.WOOD, count: 10 }, { id: IDS.PLANKS, count: 5 }] },
    { name: "門", type: "build", out: { id: IDS.DOOR_CLOSED, count: 1 }, cost: [{ id: IDS.PLANKS, count: 6 }] },
    { name: "柵欄 (4)", type: "build", out: { id: IDS.FENCE, count: 4 }, cost: [{ id: IDS.WOOD, count: 1 }] },
    { name: "吊燈", type: "build", out: { id: IDS.LANTERN, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 1 }, { id: IDS.TORCH, count: 1 }] },
    { name: "花盆", type: "build", out: { id: IDS.CLAY_POT, count: 1 }, cost: [{ id: IDS.CLAY, count: 3 }], station: IDS.FURNACE },
    // --- 烹飪設施 ---
    { name: "烹飪鍋", type: "basic", out: { id: IDS.COOKING_POT, count: 1 }, cost: [{ id: IDS.IRON_BAR, count: 3 }, { id: IDS.WOOD, count: 2 }], station: IDS.ANVIL },
];

// ==========================================
// 2. 全域變數
// ==========================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d'); // 要透明：天空在底下另一張畫布（ART.sky），設成 alpha:false 天空會全黑
let width, height;

let tiles = new Uint16Array(CHUNK_W * CHUNK_H);
let walls = new Uint16Array(CHUNK_W * CHUNK_H);
let lightMap = new Float32Array(CHUNK_W * CHUNK_H);
let tileColors = new Uint8Array(CHUNK_W * CHUNK_H); // 儲存顏色 ID (0:無, 1:紅, 2:綠, 3:藍)
let signData = {}; // 儲存告示牌文字: key="x_y", value="文字內容"

let camera = { x: 0, y: 0 };
let spawnPoint = { x: 0, y: 0 };
let gameTime = 27000; // 早上9点（72000 * 0.375 = 27000，6点=18000，18点=54000） 
let lightQueue = [];
let textures = {}; 
let clouds = [];
let particles = [];
let floatTexts = []; // 新增這行：用來存飄浮文字
let lastInventoryFullTime = 0; // 記錄最後一次顯示"背包已滿"的時間（幀數）
let mobs = []; 
let drops = [];
let projectiles = [];
let isCraftingOpen = false;
let currentCraftTab = 'basic';
let selectedRecipeIdx = -1;
let shownRecipeDetail = "";
let isMerchantOpen = false;
let currentMerchantItem = null;

let player = { 
    x: 0, y: 0, w: 20, h: 38, 
    vx: 0, vy: 0, lastVy: 0,
    grounded: false, facingRight: true, anim: 0,
    maxHp: 5, hp: 5, invincibleTimer: 0, regenTimer: 0,
    // --- 新增屬性 ---
    maxMana: 20, mana: 20, manaTimer: 0, // 魔力系統
    jumpCount: 0, maxJumps: 1, jumpKeyHeld: false, // 跳躍系統
    coins: 0,        // 持有的錢
    defense: 0,      // 當前防禦力
    equip: { head: 0, body: 0, legs: 0, acc1: 0, acc2: 0 }, // 0 代表沒裝備
    hook: { active: false, x: 0, y: 0, vx: 0, vy: 0, state: 0 }, // state: 0=無, 1=射出, 2=拉回, 3=鉤住
    wKeyLocked: false, // 傳送門W鍵鎖定
    buffs: { wellFed: 0, swiftness: 0, shine: 0 }, // Buff 系統：剩餘時間
    pet: { active: false, x: 0, y: 0, type: null }, // 寵物系統
    fishing: { active: false, x: 0, y: 0, vx: 0, vy: 0, biteTimer: 0, inWater: false, catchWindow: 0 }, // 釣魚狀態
    inventory: Array(MAX_INVENTORY_SLOTS).fill(null).map((_, i) => 
        i === 0 ? {id: IDS.WOOD_PICK, count: 1} :
        i === 1 ? {id: IDS.TORCH, count: 10} :
        {id: IDS.AIR, count: 0}
    ),
    hotbarSlot: 0 
};

let keys = {};
let mouse = { x: 0, y: 0, left: false, right: false, worldX: 0, worldY: 0 };
// 星怒、法杖的冷卻從這一發算起。用全域幀數整除的話，點一下常常對不上。
let starShotFrame = -30;
let staffShotFrame = -20;
let manaMsgFrame = -30;
let mining = { active: false, x: 0, y: 0, progress: 0 };
let leavingRopeX = -1;
let leavingRopeY = -1;

// ==========================================
// 玩家視覺資源（根據主體遊戲選角決定）
// ==========================================
//
// 維護備註：
// - 此處只負責「冒險模式中玩家的外觀」；不改變任何數值、碰撞盒或裝備邏輯。
// - 角色來源：
//   - 瑪格麗特：player.gif（320x320）
//   - 灰妲 DaDa：player2.png（290x242）
//   - 森森鈴蘭：player3.gif（320x320）
//   - 洛可洛斯特：player4.png（500x627）
//   - 艾比 Rabi：player5.png（500x467）
//   - 鳳梨不咬舌：player6.gif（242x320）
// - 主體遊戲在啟動冒險模式時，會在 iframe URL 上附帶 ?char=<id> 參數，
//   並在 js/modes/adventure/index.html 中設置 window.ADVENTURE_SELECTED_CHARACTER_ID。
// - 冒險模式只使用此 ID 來選擇對應圖片，沒有讀寫主體存檔或 SaveCode。
let playerSpriteImg = null;
let playerSpriteImg2 = null; // 朝右圖（灰妲、厄倫蒂兒、白白虹）
let playerSpriteReady = false;
let playerSpriteOffsetX = 0;
let playerSpriteOffsetY = 0;
let playerSpriteScale = 0.16; // 預設縮放（之後依角色微調）

// 冒險人圖只看這張表。縮放是這個模式自己的，不要跟生存或防禦合成一份。
const ADVENTURE_LOOK = {
    margaret: { key: 'player', file: 'player.gif', scale: 0.16 },
    dada: { key: 'player2', file: 'player2.png', scale: 0.18, faceKey: 'player2-1', faceFile: 'player2-1.png', snap: true, fbW: 290, fbH: 242 },
    lilylinglan: { key: 'player3', file: 'player3.gif', scale: 0.16 },
    rokurost: { key: 'player4', file: 'player4.png', scale: 0.08 },
    rabi: { key: 'player5', file: 'player5.png', scale: 0.11 },
    pineapple: { key: 'player6', file: 'player6.gif', scale: 0.16 },
    elondier: { key: 'player7', file: 'player7.png', scale: 0.18, faceKey: 'player7-1', faceFile: 'player7-1.png', snap: true, fbW: 290, fbH: 242 },
    baibaihong: { key: 'player8', file: 'player8.png', scale: 0.18 * (238 / 265), faceKey: 'player8-1', faceFile: 'player8-1.png', snap: true, fbW: 300, fbH: 238 },
    cygnus: { key: 'player9', file: 'player9.png', scale: 0.18, snap: true, fbW: 290, fbH: 242 }
};

function adventureLook(id) {
    return ADVENTURE_LOOK[id] || ADVENTURE_LOOK.margaret;
}

function adventureSpriteSrc(file) {
    return '../../../assets/images/' + file;
}

function adventureDrawSize(look, img) {
    if (!look.snap) {
        return { w: img.width * playerSpriteScale, h: img.height * playerSpriteScale };
    }
    const imgWidth = img.width || look.fbW;
    const imgHeight = img.height || look.fbH;
    const aspectRatio = imgWidth / imgHeight;
    const h = Math.max(1, Math.floor(imgHeight * playerSpriteScale));
    const w = Math.max(1, Math.floor(h * aspectRatio));
    return { w: w, h: h };
}

function adventureLoadFace(look, fromParent) {
    if (!look.faceKey) return;
    if (fromParent) {
        try {
            const parentWin = (window.parent && window.parent !== window) ? window.parent : null;
            if (parentWin && parentWin.Game && parentWin.Game.images && parentWin.Game.images[look.faceKey]) {
                playerSpriteImg2 = parentWin.Game.images[look.faceKey];
                return;
            }
        } catch (_) {}
    }
    const img2 = new Image();
    img2.onload = function () { playerSpriteImg2 = img2; };
    img2.onerror = function () { playerSpriteImg2 = null; };
    img2.src = adventureSpriteSrc(look.faceFile);
}

function initPlayerSprite() {
    try {
        const id = (typeof window !== 'undefined' && window.ADVENTURE_SELECTED_CHARACTER_ID) ? String(window.ADVENTURE_SELECTED_CHARACTER_ID) : 'margaret';
        const look = adventureLook(id);
        playerSpriteScale = look.scale;

        let parentImg = null;
        try {
            const parentWin = (window.parent && window.parent !== window) ? window.parent : null;
            if (parentWin && parentWin.Game && parentWin.Game.images && parentWin.Game.images[look.key]) {
                parentImg = parentWin.Game.images[look.key];
            }
        } catch (_) {}

        if (parentImg && parentImg.complete) {
            playerSpriteImg = parentImg;
            playerSpriteReady = true;
            const w = parentImg.width * playerSpriteScale;
            const h = parentImg.height * playerSpriteScale;
            playerSpriteOffsetY = 38 - h;
            playerSpriteOffsetX = 10 - w / 2;
            if (look.faceKey) adventureLoadFace(look, true);
            return;
        }

        const img = new Image();
        img.onload = function () {
            playerSpriteImg = img;
            playerSpriteReady = true;
            const w = img.width * playerSpriteScale;
            const h = img.height * playerSpriteScale;
            playerSpriteOffsetY = 38 - h;
            playerSpriteOffsetX = 10 - w / 2;
            if (look.faceKey) adventureLoadFace(look, false);
        };
        img.onerror = function () {
            playerSpriteImg = null;
            playerSpriteReady = false;
        };
        img.src = adventureSpriteSrc(look.file);
    } catch (_) {}
}

const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

// ==========================================
// 3. 工具函數 (Noise & Audio)
// ==========================================
function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    if (type === 'jump') { osc.type = 'square'; osc.frequency.setValueAtTime(150, now); osc.frequency.linearRampToValueAtTime(300, now + 0.1); gain.gain.setValueAtTime(0.05, now); gain.gain.linearRampToValueAtTime(0, now + 0.1); osc.start(now); osc.stop(now + 0.1); } 
    else if (type === 'mine') { osc.type = 'triangle'; osc.frequency.setValueAtTime(100 + Math.random()*50, now); gain.gain.setValueAtTime(0.05, now); gain.gain.linearRampToValueAtTime(0, now + 0.05); osc.start(now); osc.stop(now + 0.05); } 
    else if (type === 'explode') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(100, now); osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.5); gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5); osc.start(now); osc.stop(now + 0.5); } 
    else if (type === 'hit') { osc.type = 'square'; osc.frequency.setValueAtTime(150, now); osc.frequency.linearRampToValueAtTime(100, now + 0.1); gain.gain.setValueAtTime(0.1, now); gain.gain.linearRampToValueAtTime(0, now + 0.1); osc.start(now); osc.stop(now + 0.1); }
    else if (type === 'shoot') { osc.type = 'triangle'; osc.frequency.setValueAtTime(400, now); osc.frequency.exponentialRampToValueAtTime(100, now + 0.2); gain.gain.setValueAtTime(0.1, now); gain.gain.linearRampToValueAtTime(0, now + 0.2); osc.start(now); osc.stop(now + 0.2); }
    else if (type === 'slime' || type === 'drink') { osc.type = 'sine'; osc.frequency.setValueAtTime(200, now); osc.frequency.linearRampToValueAtTime(150, now + 0.15); gain.gain.setValueAtTime(0.05, now); gain.gain.linearRampToValueAtTime(0, now + 0.15); osc.start(now); osc.stop(now + 0.15); }
    else if (type === 'magic') { osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.linearRampToValueAtTime(800, now + 0.2); gain.gain.setValueAtTime(0.08, now); gain.gain.linearRampToValueAtTime(0, now + 0.2); osc.start(now); osc.stop(now + 0.2); } // 傳送門音效
}

const Permutation = new Uint8Array(512); const p = new Uint8Array(256); for(let i=0; i<256; i++) p[i] = i; for(let i=255; i>0; i--) { let r = Math.floor(Math.random()*(i+1)); let t = p[i]; p[i] = p[r]; p[r] = t; } for(let i=0; i<512; i++) Permutation[i] = p[i & 255]; function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); } function lerp(t, a, b) { return a + t * (b - a); } function grad(hash, x, y, z) { let h = hash & 15; let u = h<8 ? x : y, v = h<4 ? y : h==12||h==14 ? x : z; return ((h&1) == 0 ? u : -u) + ((h&2) == 0 ? v : -v); } function noise(x, y, z) { let X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z); let u = fade(x), v = fade(y), w = fade(z); let A = Permutation[X]+Y, AA = Permutation[A]+Z, AB = Permutation[A+1]+Z; let B = Permutation[X+1]+Y, BA = Permutation[B]+Z, BB = Permutation[B+1]+Z; return lerp(w, lerp(v, lerp(u, grad(Permutation[AA], x, y, z), grad(Permutation[BA], x-1, y, z)), lerp(u, grad(Permutation[AB], x, y-1, z), grad(Permutation[BB], x-1, y-1, z))), lerp(v, lerp(u, grad(Permutation[AA+1], x, y, z-1), grad(Permutation[BA+1], x-1, y, z-1)), lerp(u, grad(Permutation[AB+1], x, y-1, z-1), grad(Permutation[BB+1], x-1, y-1, z-1)))); }
