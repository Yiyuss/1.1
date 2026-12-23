// 遊戲配置
const CONFIG = {
    // 遊戲畫布設置
    CANVAS_WIDTH: 1280,
    CANVAS_HEIGHT: 720,

    // 世界與背景配置（用於滾動背景與邊界）
    WORLD: {
        GRID_X: 3, // 水平方向3格（共9格）
        GRID_Y: 3, // 垂直方向3格
        BORDER_COLOR: '#000',
        BORDER_ALPHA: 0.8
    },

    // 玩家設置
    PLAYER: {
        SPEED: 3, // 降低移動速度
        MAX_HEALTH: 200,
        SIZE: 32,
        COLLISION_RADIUS: 16,
        BORDER_MARGIN: 120, // 玩家與世界邊界的透明牆距離（像素）
        // 視覺放大倍率（不影響碰撞與邏輯尺寸）
        VISUAL_SCALE: 1.25
    },

    // UI 顯示用（不要與 Game.images 預載混為一談）
    // - 這裡的 SKILL_ICONS 是給 UI <img src="..."> 使用的靜態路徑表
    // - 若是 Canvas/特效需要使用 Game.images[key]，請改走 ResourceLoader.getImageList() 預載
    UI: {
        SKILL_ICONS: {
            SING: 'assets/images/A1.png',
            DAGGER: 'assets/images/A2.png',
            SLASH: 'assets/images/A17.png',
            LASER: 'assets/images/A3.png',
            CHAIN_LIGHTNING: 'assets/images/A4.png',
            FRENZY_LIGHTNING: 'assets/images/A15.png',
            FRENZY_SLASH: 'assets/images/A18.png',
            FIREBALL: 'assets/images/A5.png',
            LIGHTNING: 'assets/images/A6.png',
            ORBIT: 'assets/images/A7.png',
            STELLAR_ORBIT: 'assets/images/A50.png',
            AURA_FIELD: 'assets/images/A13.png',
            CYGNUS_ULTIMATE_FIELD: 'assets/images/A13.png', // 圖示沿用守護領域（場域特效用 A70.png）
            INVINCIBLE: 'assets/images/A14.png',
            GRAVITY_WAVE: 'assets/images/A27.png',
            CHICKEN_BLESSING: 'assets/images/A19.png',
            YOUNG_DADA_GLORY: 'assets/images/A20.png',
            BIG_ICE_BALL: 'assets/images/A21.png',
            ABSTRACTION: 'assets/images/A22.png',
            FRENZY_ICE_BALL: 'assets/images/A23.png',
            FRENZY_YOUNG_DADA_GLORY: 'assets/images/A25.png',
            ROTATING_MUFFIN: 'assets/images/A31.png',
            MUFFIN_THROW: 'assets/images/A28.png',
            DEATHLINE_WARRIOR: 'assets/images/A29.png',
            UNCONTROLLABLE_BEAST: 'assets/images/A32.png',
            DEATHLINE_SUPERMAN: 'assets/images/A30.png',
            RADIANT_GLORY: 'assets/images/A33.png',
            HEART_COMPANION: 'assets/images/A34.png',
            HEART_CONNECTION: 'assets/images/A35.png',
            HEART_TRANSMISSION: 'assets/images/A37.png',
            JUDGMENT: 'assets/images/A38.png',
            DIVINE_JUDGMENT: 'assets/images/A40.png',
            SIXTH_SENSE: 'assets/images/A41.png',
            PON: 'assets/images/A52.png',
            STARFALL: 'assets/images/A53.png',
            STELLAR_FIELD: 'assets/images/A49.png',
            INNATE_TEMPERAMENT: 'assets/images/A55.png',
            BAGUETTE_THROW: 'assets/images/A42.png',
            PINEAPPLE_ORBIT: 'assets/images/A44.png',
            GABRIEL_ORBIT: 'assets/images/A57.png',
            WEDDING_CALL_ORBIT: 'assets/images/A72.png',
            RAINBOW_RESONANCE: 'assets/images/A58.png',
            DARK_MATTER: 'assets/images/A75.png',
            BLACK_HOLE_PARTICLE: 'assets/images/A76.png',
            DEVOURING_POWER: 'assets/images/A78.png',
            GRAVITY_COLLAPSE: 'assets/images/A80.png',
            FBI: 'assets/images/A59.png',
            WHITE_NIGHT_BEAM: 'assets/images/A60.png',
            WHITE_RAINBOW_BEAM: 'assets/images/A63.png',
            ADRENALINE: 'assets/images/A46.png',
            PINEAPPLE_SUPPLEMENT: 'assets/images/A47.png',
            SUMMON_AI: 'assets/images/AI.png',
            MIND_MAGIC: 'assets/images/A16.png',
            ATTR_ATTACK: 'assets/images/A8.png',
            ATTR_CRIT: 'assets/images/A9.png',
            ATTR_HEALTH: 'assets/images/A10.png',
            ATTR_DEFENSE: 'assets/images/A11.png',
            ATTR_ATTACK_POWER: 'assets/images/A12.png'
        }
    },

    // 武器設置
    WEAPONS: {
        INVINCIBLE: {
            NAME: "無敵",
            DAMAGE: 0,
            COOLDOWN: 10000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 0,
            // 無敵持續時間：LV1 2.0s，之後每級+0.2s，LV10 3.8s
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵2.0秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵2.2秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵2.4秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵2.6秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵2.8秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵3.0秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵3.2秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵3.4秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵3.6秒" },
                { COUNT: 1, DESCRIPTION: "冷卻10秒：無敵3.8秒" }
            ]
        },
        AURA_FIELD: {
            NAME: "守護領域",
            DAMAGE: 3,
            COOLDOWN: 1000,
            PROJECTILE_SPEED: 0,
            // 場域半徑（以像素計算），升級逐步擴大
            FIELD_RADIUS: 60,
            FIELD_RADIUS_PER_LEVEL: 10,
            // 備註：此武器為常駐型，不依賴 DURATION，到達 LV10 僅提升範圍
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "在腳底生成持續傷害場域（範圍+0px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+10px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+20px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+30px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+40px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+50px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+60px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+70px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+80px）" },
                { COUNT: 1, DESCRIPTION: "場域範圍提升（+90px）" }
            ]
        },
        // 恆星領域（厄倫蒂兒專屬）：常駐場域，與守護領域持續特效邏輯相同，範圍內不造成傷害、僅緩速
        STELLAR_FIELD: {
            NAME: "恆星領域",
            DAMAGE: 0,
            COOLDOWN: 1000,
            PROJECTILE_SPEED: 0,
            FIELD_RADIUS: 100,
            FIELD_RADIUS_PER_LEVEL: 20,
            SLOW_PCT_BASE: 5,
            SLOW_PCT_PER_LEVEL: 5,
            VISUAL_SCALE: 1.95,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "在腳底生成恆星領域，範圍內緩速5%（範圍100）" },
                { COUNT: 1, DESCRIPTION: "範圍+20px、緩速+10%" },
                { COUNT: 1, DESCRIPTION: "範圍+40px、緩速+15%" },
                { COUNT: 1, DESCRIPTION: "範圍+60px、緩速+20%" },
                { COUNT: 1, DESCRIPTION: "範圍+80px、緩速+25%" },
                { COUNT: 1, DESCRIPTION: "範圍+100px、緩速+30%" },
                { COUNT: 1, DESCRIPTION: "範圍+120px、緩速+35%" },
                { COUNT: 1, DESCRIPTION: "範圍+140px、緩速+40%" },
                { COUNT: 1, DESCRIPTION: "範圍+160px、緩速+45%" },
                { COUNT: 1, DESCRIPTION: "範圍+180px、緩速+50%" }
            ]
        },
        // 熙歌專屬大招場域（僅大招時使用）：與守護領域 LV10 相同傷害邏輯，特效圖 A70.png
        CYGNUS_ULTIMATE_FIELD: {
            NAME: "熙歌領域",
            DAMAGE: 12, // 與守護領域 LV10 相同（3 + 9）
            COOLDOWN: 1000,
            PROJECTILE_SPEED: 0,
            FIELD_RADIUS: 150, // 與守護領域 LV10 相同（60 + 10*9）
            FIELD_RADIUS_PER_LEVEL: 0,
            VISUAL_SCALE: 1.95, // 與守護領域相同
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "熙歌專屬大招場域" }
            ]
        },
        SING: {
            NAME: "唱歌",
            DAMAGE: 0,
            COOLDOWN: 5000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 0,
            DURATION: 2000,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復1HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復2HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復3HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復4HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復5HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復6HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復7HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復8HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復9HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次唱歌，恢復10HP" }
            ]
        },
        // 熙歌專屬：吞噬之力（效果與音效同唱歌、幼妲光輝，特效 A79 雪碧圖 1x12 共12幀 128x128）
        DEVOURING_POWER: {
            NAME: "吞噬之力",
            DAMAGE: 0,
            COOLDOWN: 5000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 0,
            DURATION: 2000,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復1HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復2HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復3HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復4HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復5HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復6HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復7HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復8HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復9HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次吞噬之力，恢復10HP" }
            ]
        },
        YOUNG_DADA_GLORY: {
            NAME: "幼妲光輝",
            DAMAGE: 0,
            COOLDOWN: 5000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 0,
            DURATION: 2000,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復1HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復2HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復3HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復4HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復5HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復6HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復7HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復8HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復9HP" },
                { COUNT: 1, DESCRIPTION: "每5秒施放一次幼妲光輝，恢復10HP" }
            ]
        },
        DAGGER: {
            NAME: "應援棒",
            DAMAGE: 10,
            COOLDOWN: 1000, // 毫秒
            PROJECTILE_SPEED: 8,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 3,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每秒發射1支應援棒" },
                { COUNT: 2, DESCRIPTION: "每秒發射2支應援棒" },
                { COUNT: 3, DESCRIPTION: "每秒發射3支應援棒" },
                { COUNT: 4, DESCRIPTION: "每秒發射4支應援棒" },
                { COUNT: 5, DESCRIPTION: "每秒發射5支應援棒" },
                { COUNT: 6, DESCRIPTION: "每秒發射6支應援棒" },
                { COUNT: 7, DESCRIPTION: "每秒發射7支應援棒" },
                { COUNT: 8, DESCRIPTION: "每秒發射8支應援棒" },
                { COUNT: 9, DESCRIPTION: "每秒發射9支應援棒" },
                { COUNT: 10, DESCRIPTION: "每秒發射10支應援棒" }
            ]
        },
        FIREBALL: {
            NAME: "紳士綿羊",
            DAMAGE: 20,
            COOLDOWN: 2000,
            PROJECTILE_SPEED: 6,
            PROJECTILE_SIZE: 28,
            PROJECTILE_SIZE_PER_LEVEL: 4,
            // 新增：命中擴散與緩速效果設定（可自行調整）
            SPLASH_RADIUS_MULTIPLIER: 4.5,   // 擴散半徑倍率（基於投射物半徑）
            SPLASH_MIN_RADIUS: 70,           // 擴散半徑下限（像素）
            SLOW_DURATION_MS: 1000,          // 緩速持續時間（毫秒）
            SLOW_FACTOR: 0.5,                // 緩速係數（0.5 = 50% 速度）
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每2秒發射1隻紳士綿羊" },
                { COUNT: 2, DESCRIPTION: "每2秒發射2隻紳士綿羊" },
                { COUNT: 3, DESCRIPTION: "每2秒發射3隻紳士綿羊" },
                { COUNT: 4, DESCRIPTION: "每2秒發射4隻紳士綿羊" },
                { COUNT: 5, DESCRIPTION: "每2秒發射5隻紳士綿羊" },
                { COUNT: 6, DESCRIPTION: "每2秒發射6隻紳士綿羊" },
                { COUNT: 7, DESCRIPTION: "每2秒發射7隻紳士綿羊" },
                { COUNT: 8, DESCRIPTION: "每2秒發射8隻紳士綿羊" },
                { COUNT: 9, DESCRIPTION: "每2秒發射9隻紳士綿羊" },
                { COUNT: 10, DESCRIPTION: "每2秒發射10隻紳士綿羊" }
            ]
        },
        // 新武器：黑洞粒子（熙歌專屬技能；投射方式與紳士綿羊相同，穿透不消失、無緩速、投射物A77雪碧圖8x8共60幀100x100）
        BLACK_HOLE_PARTICLE: {
            NAME: "黑洞粒子",
            DAMAGE: 20, // 與紳士綿羊相同
            COOLDOWN: 2000, // 與紳士綿羊相同
            PROJECTILE_SPEED: 6, // 與紳士綿羊相同
            PROJECTILE_SIZE: 64, // LV1 起 64px，等級越高體積越大
            PROJECTILE_SIZE_PER_LEVEL: 4, // 每升1級體積+4
            PIERCE: true, // 穿透：碰到怪不消失，一路穿過
            SPRITE_ROWS: 8,
            SPRITE_COLS: 8,
            SPRITE_FRAME_COUNT: 60,
            SPRITE_FRAME_SIZE: 100,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每2秒發射1個黑洞粒子" },
                { COUNT: 2, DESCRIPTION: "每2秒發射2個黑洞粒子" },
                { COUNT: 3, DESCRIPTION: "每2秒發射3個黑洞粒子" },
                { COUNT: 4, DESCRIPTION: "每2秒發射4個黑洞粒子" },
                { COUNT: 5, DESCRIPTION: "每2秒發射5個黑洞粒子" },
                { COUNT: 6, DESCRIPTION: "每2秒發射6個黑洞粒子" },
                { COUNT: 7, DESCRIPTION: "每2秒發射7個黑洞粒子" },
                { COUNT: 8, DESCRIPTION: "每2秒發射8個黑洞粒子" },
                { COUNT: 9, DESCRIPTION: "每2秒發射9個黑洞粒子" },
                { COUNT: 10, DESCRIPTION: "每2秒發射10個黑洞粒子" }
            ]
        },
        LIGHTNING: {
            NAME: "追蹤綿羊",
            DAMAGE: 15,
            COOLDOWN: 1500,
            PROJECTILE_SPEED: 10,
            PROJECTILE_SIZE: 24,
            PROJECTILE_SIZE_PER_LEVEL: 3,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.5秒發射1道追蹤綿羊" },
                { COUNT: 2, DESCRIPTION: "每1.5秒發射2道追蹤綿羊" },
                { COUNT: 3, DESCRIPTION: "每1.5秒發射3道追蹤綿羊" },
                { COUNT: 4, DESCRIPTION: "每1.5秒發射4道追蹤綿羊" },
                { COUNT: 5, DESCRIPTION: "每1.5秒發射5道追蹤綿羊" },
                { COUNT: 6, DESCRIPTION: "每1.5秒發射6道追蹤綿羊" },
                { COUNT: 7, DESCRIPTION: "每1.5秒發射7道追蹤綿羊" },
                { COUNT: 8, DESCRIPTION: "每1.5秒發射8道追蹤綿羊" },
                { COUNT: 9, DESCRIPTION: "每1.5秒發射9道追蹤綿羊" },
                { COUNT: 10, DESCRIPTION: "每1.5秒發射10道追蹤綿羊" }
            ]
        },
        // 新武器：法棍投擲（鳳梨不咬舌專屬技能；圖片/特效/邏輯與追蹤綿羊相同，僅替換投射物圖片）
        BAGUETTE_THROW: {
            NAME: "法棍投擲",
            DAMAGE: 15, // 與追蹤綿羊相同
            COOLDOWN: 1500, // 與追蹤綿羊相同
            PROJECTILE_SPEED: 10, // 與追蹤綿羊相同
            PROJECTILE_SIZE: 24, // 與追蹤綿羊相同
            PROJECTILE_SIZE_PER_LEVEL: 3, // 與追蹤綿羊相同
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.5秒投擲1根法棍" },
                { COUNT: 2, DESCRIPTION: "每1.5秒投擲2根法棍" },
                { COUNT: 3, DESCRIPTION: "每1.5秒投擲3根法棍" },
                { COUNT: 4, DESCRIPTION: "每1.5秒投擲4根法棍" },
                { COUNT: 5, DESCRIPTION: "每1.5秒投擲5根法棍" },
                { COUNT: 6, DESCRIPTION: "每1.5秒投擲6根法棍" },
                { COUNT: 7, DESCRIPTION: "每1.5秒投擲7根法棍" },
                { COUNT: 8, DESCRIPTION: "每1.5秒投擲8根法棍" },
                { COUNT: 9, DESCRIPTION: "每1.5秒投擲9根法棍" },
                { COUNT: 10, DESCRIPTION: "每1.5秒投擲10根法棍" }
            ]
        },
        ORBIT: {
            NAME: "綿羊護體",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6, // 炫球類：每升1級體積增量
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15, // 炫球類：每升1級半徑增量
            DURATION: 3000, // 3秒持續
            ANGULAR_SPEED: 3.683, // 約1圈/秒
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個綿羊護體環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個綿羊護體環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個綿羊護體環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個綿羊護體環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個綿羊護體環繞3秒" }
            ]
        },
        STELLAR_ORBIT: {
            NAME: "星體軌跡",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6,
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15,
            DURATION: 3000,
            ANGULAR_SPEED: 3.683,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個星體軌跡環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個星體軌跡環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個星體軌跡環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個星體軌跡環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個星體軌跡環繞3秒" }
            ]
        },
        // 新武器：鳳梨環繞（鳳梨不咬舌專屬技能；圖片/特效/邏輯與綿羊護體相同，僅替換環繞物圖片）
        PINEAPPLE_ORBIT: {
            NAME: "鳳梨環繞",
            DAMAGE: 12, // 與綿羊護體相同
            COOLDOWN: 4000, // 與綿羊護體相同
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20, // 與綿羊護體相同
            PROJECTILE_SIZE_PER_LEVEL: 6, // 炫球類：每升1級體積增量
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15, // 炫球類：每升1級半徑增量
            DURATION: 3000, // 3秒持續
            ANGULAR_SPEED: 3.683, // 約1圈/秒
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個鳳梨環繞環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個鳳梨環繞環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個鳳梨環繞環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個鳳梨環繞環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個鳳梨環繞環繞3秒" }
            ]
        },
        // 新武器：加百列（白白虹專屬技能；邏輯/傷害/特效與綿羊護體相同，旋球外觀 A56.png 80x80，技能圖 A57.png）
        GABRIEL_ORBIT: {
            NAME: "加百列",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6,
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15,
            DURATION: 3000,
            ANGULAR_SPEED: 3.683,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個加百列環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個加百列環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個加百列環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個加百列環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個加百列環繞3秒" }
            ]
        },
        // 新武器：婚叫（熙歌專屬技能；邏輯/傷害/特效與綿羊護體相同，旋球外觀 A71.png 200x200，技能圖 A72.png）
        WEDDING_CALL_ORBIT: {
            NAME: "婚叫",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6,
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15,
            DURATION: 3000,
            ANGULAR_SPEED: 3.683,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個婚叫環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個婚叫環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個婚叫環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個婚叫環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個婚叫環繞3秒" }
            ]
        },
        HEART_COMPANION: {
            NAME: "心意相隨",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6, // 炫球類：每升1級體積增量
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15, // 炫球類：每升1級半徑增量
            DURATION: 3000, // 3秒持續
            ANGULAR_SPEED: 3.683, // 約1圈/秒
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個心意相隨環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個心意相隨環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個心意相隨環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個心意相隨環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個心意相隨環繞3秒" }
            ]
        },
        HEART_CONNECTION: {
            NAME: "心意相通",
            DAMAGE: 0, // 被動技能，不造成傷害
            COOLDOWN: 0, // 被動技能，無冷卻
            REGEN_SPEED_BOOST_PER_LEVEL: 0.30, // 每級+30%回血速度
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "回血速度+30%" },
                { COUNT: 1, DESCRIPTION: "回血速度+60%" },
                { COUNT: 1, DESCRIPTION: "回血速度+90%" },
                { COUNT: 1, DESCRIPTION: "回血速度+120%" },
                { COUNT: 1, DESCRIPTION: "回血速度+150%" },
                { COUNT: 1, DESCRIPTION: "回血速度+180%" },
                { COUNT: 1, DESCRIPTION: "回血速度+210%" },
                { COUNT: 1, DESCRIPTION: "回血速度+240%" },
                { COUNT: 1, DESCRIPTION: "回血速度+270%" },
                { COUNT: 1, DESCRIPTION: "回血速度+300%" }
            ]
        },
        // 新武器：腎上腺素（鳳梨不咬舌專屬技能；邏輯與心意相通相同）
        ADRENALINE: {
            NAME: "腎上腺素",
            DAMAGE: 0, // 被動技能，不造成傷害
            COOLDOWN: 0, // 被動技能，無冷卻
            REGEN_SPEED_BOOST_PER_LEVEL: 0.30, // 每級+30%回血速度
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "回血速度+30%" },
                { COUNT: 1, DESCRIPTION: "回血速度+60%" },
                { COUNT: 1, DESCRIPTION: "回血速度+90%" },
                { COUNT: 1, DESCRIPTION: "回血速度+120%" },
                { COUNT: 1, DESCRIPTION: "回血速度+150%" },
                { COUNT: 1, DESCRIPTION: "回血速度+180%" },
                { COUNT: 1, DESCRIPTION: "回血速度+210%" },
                { COUNT: 1, DESCRIPTION: "回血速度+240%" },
                { COUNT: 1, DESCRIPTION: "回血速度+270%" },
                { COUNT: 1, DESCRIPTION: "回血速度+300%" }
            ]
        },
        // 新武器：虹光共鳴（白白虹專屬技能；邏輯與心意相通相同）
        RAINBOW_RESONANCE: {
            NAME: "虹光共鳴",
            DAMAGE: 0, // 被動技能，不造成傷害
            COOLDOWN: 0, // 被動技能，無冷卻
            REGEN_SPEED_BOOST_PER_LEVEL: 0.30, // 每級+30%回血速度
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "回血速度+30%" },
                { COUNT: 1, DESCRIPTION: "回血速度+60%" },
                { COUNT: 1, DESCRIPTION: "回血速度+90%" },
                { COUNT: 1, DESCRIPTION: "回血速度+120%" },
                { COUNT: 1, DESCRIPTION: "回血速度+150%" },
                { COUNT: 1, DESCRIPTION: "回血速度+180%" },
                { COUNT: 1, DESCRIPTION: "回血速度+210%" },
                { COUNT: 1, DESCRIPTION: "回血速度+240%" },
                { COUNT: 1, DESCRIPTION: "回血速度+270%" },
                { COUNT: 1, DESCRIPTION: "回血速度+300%" }
            ]
        },
        // 新武器：暗物質（熙歌專屬技能；邏輯與心意相通相同）
        DARK_MATTER: {
            NAME: "暗物質",
            DAMAGE: 0, // 被動技能，不造成傷害
            COOLDOWN: 0, // 被動技能，無冷卻
            REGEN_SPEED_BOOST_PER_LEVEL: 0.30, // 每級+30%回血速度
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "回血速度+30%" },
                { COUNT: 1, DESCRIPTION: "回血速度+60%" },
                { COUNT: 1, DESCRIPTION: "回血速度+90%" },
                { COUNT: 1, DESCRIPTION: "回血速度+120%" },
                { COUNT: 1, DESCRIPTION: "回血速度+150%" },
                { COUNT: 1, DESCRIPTION: "回血速度+180%" },
                { COUNT: 1, DESCRIPTION: "回血速度+210%" },
                { COUNT: 1, DESCRIPTION: "回血速度+240%" },
                { COUNT: 1, DESCRIPTION: "回血速度+270%" },
                { COUNT: 1, DESCRIPTION: "回血速度+300%" }
            ]
        },
        // 新武器：FBI（白白虹專屬；從左右兩側隨機出現車子，邏輯與路口車輛相同，傷害10，LV1冷卻5秒～LV10冷卻1.5秒，LV5兩台/LV10三台）
        FBI: {
            NAME: "FBI",
            DAMAGE: 10,
            COOLDOWN: 5000, // LV1 冷卻 5 秒
            COOLDOWN_LV10: 1500, // LV10 冷卻 1.5 秒（線性縮減）
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "冷卻5秒：召喚1台警車" },
                { COUNT: 1, DESCRIPTION: "冷卻4.6秒：召喚1台警車" },
                { COUNT: 1, DESCRIPTION: "冷卻4.2秒：召喚1台警車" },
                { COUNT: 1, DESCRIPTION: "冷卻3.9秒：召喚1台警車" },
                { COUNT: 2, DESCRIPTION: "冷卻3.5秒：召喚2台警車" },
                { COUNT: 2, DESCRIPTION: "冷卻3.1秒：召喚2台警車" },
                { COUNT: 2, DESCRIPTION: "冷卻2.7秒：召喚2台警車" },
                { COUNT: 2, DESCRIPTION: "冷卻2.3秒：召喚2台警車" },
                { COUNT: 2, DESCRIPTION: "冷卻1.9秒：召喚2台警車" },
                { COUNT: 3, DESCRIPTION: "冷卻1.5秒：召喚3台警車" }
            ]
        },
        // 白夜光束（白白虹專屬）：玩家為中心瞬時範圍傷害，範圍與恆星領域相同，傷害與冷卻與星隕相同
        WHITE_NIGHT_BEAM: {
            NAME: "白夜光束",
            DAMAGE: 15, // 與星隕相同
            COOLDOWN: 2400, // 與星隕相同（2.4秒）
            FIELD_RADIUS: 150,
            FIELD_RADIUS_PER_LEVEL: 20,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "範圍內敵人受到1次傷害（範圍150）" },
                { COUNT: 1, DESCRIPTION: "範圍+20px" },
                { COUNT: 1, DESCRIPTION: "範圍+40px" },
                { COUNT: 1, DESCRIPTION: "範圍+60px" },
                { COUNT: 1, DESCRIPTION: "範圍+80px" },
                { COUNT: 1, DESCRIPTION: "範圍+100px" },
                { COUNT: 1, DESCRIPTION: "範圍+120px" },
                { COUNT: 1, DESCRIPTION: "範圍+140px" },
                { COUNT: 1, DESCRIPTION: "範圍+160px" },
                { COUNT: 1, DESCRIPTION: "範圍+180px" }
            ]
        },
        // 合成技能：白虹光束（雷射LV10 + 白夜光束LV10）
        // - 傷害/冷卻/特效邏輯與白夜光束相同，但打3下（間隔0.2秒），特效僅第1次
        // - LV1範圍330px，每升1級基礎攻擊+2、攻擊範圍+10，最高LV10
        WHITE_RAINBOW_BEAM: {
            NAME: "白虹光束",
            DAMAGE: 30,
            DAMAGE_PER_LEVEL: 2,
            COOLDOWN: 2400,
            FIELD_RADIUS: 330,
            FIELD_RADIUS_PER_LEVEL: 10,
            HIT_COUNT: 3,
            HIT_INTERVAL_MS: 200,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "範圍內敵人受到3次傷害（間隔0.2秒，範圍330）" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+2，範圍+10" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+4，範圍+20" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+6，範圍+30" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+8，範圍+40" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+10，範圍+50" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+12，範圍+60" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+14，範圍+70" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+16，範圍+80" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+18，範圍+90" }
            ]
        },
        HEART_TRANSMISSION: {
            NAME: "心意傳遞",
            DAMAGE: 15, // 與追蹤綿羊相同
            COOLDOWN: 1500, // 與追蹤綿羊相同
            PROJECTILE_SPEED: 10, // 與追蹤綿羊相同
            PROJECTILE_SIZE: 24, // 與追蹤綿羊相同
            PROJECTILE_SIZE_PER_LEVEL: 3, // 與追蹤綿羊相同
            EFFECT_IMAGE_WIDTH: 310, // 效果圖片寬度
            EFFECT_IMAGE_HEIGHT: 290, // 效果圖片高度
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.5秒發射1道心意傳遞" },
                { COUNT: 2, DESCRIPTION: "每1.5秒發射2道心意傳遞" },
                { COUNT: 3, DESCRIPTION: "每1.5秒發射3道心意傳遞" },
                { COUNT: 4, DESCRIPTION: "每1.5秒發射4道心意傳遞" },
                { COUNT: 5, DESCRIPTION: "每1.5秒發射5道心意傳遞" },
                { COUNT: 6, DESCRIPTION: "每1.5秒發射6道心意傳遞" },
                { COUNT: 7, DESCRIPTION: "每1.5秒發射7道心意傳遞" },
                { COUNT: 8, DESCRIPTION: "每1.5秒發射8道心意傳遞" },
                { COUNT: 9, DESCRIPTION: "每1.5秒發射9道心意傳遞" },
                { COUNT: 10, DESCRIPTION: "每1.5秒發射10道心意傳遞" }
            ]
        },
        JUDGMENT: {
            NAME: "裁決",
            DAMAGE: 15, // 基礎傷害
            COOLDOWN: 2400, // 每2.4秒施放一次
            DETECT_RADIUS: 400, // 以玩家為中心向外400範圍
            BASE_AOE_RADIUS: 100, // 基礎傷害範圍100像素
            AOE_RADIUS_PER_LEVEL: 12, // 每一級+12範圍
            SWORD_IMAGE_WIDTH: 83, // 武器圖片寬度
            SWORD_IMAGE_HEIGHT: 200, // 武器圖片高度
            FALL_DURATION_MS: 250, // 劍下落時間（毫秒）
            FADE_OUT_DURATION_MS: 300, // 淡出時間（毫秒）
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每2.4秒在最近敵人上方生成1把劍下落" },
                { COUNT: 2, DESCRIPTION: "每2.4秒在最近敵人上方生成2把劍下落" },
                { COUNT: 3, DESCRIPTION: "每2.4秒在最近敵人上方生成3把劍下落" },
                { COUNT: 4, DESCRIPTION: "每2.4秒在最近敵人上方生成4把劍下落" },
                { COUNT: 5, DESCRIPTION: "每2.4秒在最近敵人上方生成5把劍下落" },
                { COUNT: 6, DESCRIPTION: "每2.4秒在最近敵人上方生成6把劍下落" },
                { COUNT: 7, DESCRIPTION: "每2.4秒在最近敵人上方生成7把劍下落" },
                { COUNT: 8, DESCRIPTION: "每2.4秒在最近敵人上方生成8把劍下落" },
                { COUNT: 9, DESCRIPTION: "每2.4秒在最近敵人上方生成9把劍下落" },
                { COUNT: 10, DESCRIPTION: "每2.4秒在最近敵人上方生成10把劍下落" }
            ]
        },
        // 合成技能：神界裁決（裁決LV10 + 斬擊LV10）
        // - 常駐 5 把劍；命中邏輯/特效與裁決相同，但不會消失
        // - 每級：基礎攻擊 +3、攻擊範圍 +20、傷害範圍 +20，最高10級
        DIVINE_JUDGMENT: {
            NAME: "神界裁決",
            DAMAGE: 20, // 基礎傷害
            DAMAGE_PER_LEVEL: 3, // 每級+3（LV10 累計 +27）
            COOLDOWN: 100, // 0.1秒：不停落下（移動/下落/停留/抬起才是主要節奏）
            // 攻擊範圍（偵測半徑）：LV1=400，每級+20
            DETECT_RADIUS_BASE: 400,
            DETECT_RADIUS_PER_LEVEL: 20,
            // 傷害範圍（AOE 半徑）：LV1=100，每級+20
            AOE_RADIUS_BASE: 100,
            AOE_RADIUS_PER_LEVEL: 20,
            SWORD_COUNT: 5,
            SWORD_IMAGE_WIDTH: 83,
            SWORD_IMAGE_HEIGHT: 200,
            FALL_DURATION_MS: 250, // 與裁決一致：下落時間
            HEAD_WAIT_MS: 100, // 單一目標不移動時：頭上等待0.1秒再落下（形成0.8秒循環）
            HOLD_ON_ENEMY_MS: 200, // 落地後停留 0.2 秒
            MOVE_DURATION_MS: 600, // 移動到下一個目標頭上的時間（加快一些）
            PATROL_SPEED_FACTOR: 0.35, // 無怪巡邏速度（相對於攻擊移動）
            LEVELS: [
                { COUNT: 5, DESCRIPTION: "常駐5把劍巡守，落下裁決（冷卻0.1秒）" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+3，攻擊範圍+20px，傷害範圍+20px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+6，攻擊範圍+40px，傷害範圍+40px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+9，攻擊範圍+60px，傷害範圍+60px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+12，攻擊範圍+80px，傷害範圍+80px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+15，攻擊範圍+100px，傷害範圍+100px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+18，攻擊範圍+120px，傷害範圍+120px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+21，攻擊範圍+140px，傷害範圍+140px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+24，攻擊範圍+160px，傷害範圍+160px" },
                { COUNT: 5, DESCRIPTION: "基礎攻擊+27，攻擊範圍+180px，傷害範圍+180px" }
            ]
        },
        CHICKEN_BLESSING: {
            NAME: "雞腿庇佑",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6, // 炫球類：每升1級體積增量
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15, // 炫球類：每升1級半徑增量
            DURATION: 3000, // 3秒持續
            ANGULAR_SPEED: 3.683, // 約1圈/秒
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個雞腿庇佑環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個雞腿庇佑環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個雞腿庇佑環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個雞腿庇佑環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個雞腿庇佑環繞3秒" }
            ]
        },
        ROTATING_MUFFIN: {
            NAME: "旋轉鬆餅",
            DAMAGE: 12,
            COOLDOWN: 4000,
            PROJECTILE_SPEED: 0,
            PROJECTILE_SIZE: 20,
            PROJECTILE_SIZE_PER_LEVEL: 6, // 炫球類：每升1級體積增量
            ORBIT_RADIUS: 60,
            ORBIT_RADIUS_PER_LEVEL: 15, // 炫球類：每升1級半徑增量
            DURATION: 3000, // 3秒持續
            ANGULAR_SPEED: 3.683, // 約1圈/秒
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "生成1個旋轉鬆餅環繞3秒" },
                { COUNT: 2, DESCRIPTION: "生成2個旋轉鬆餅環繞3秒" },
                { COUNT: 3, DESCRIPTION: "生成3個旋轉鬆餅環繞3秒" },
                { COUNT: 4, DESCRIPTION: "生成4個旋轉鬆餅環繞3秒" },
                { COUNT: 5, DESCRIPTION: "生成5個旋轉鬆餅環繞3秒" }
            ]
        },
        MUFFIN_THROW: {
            NAME: "鬆餅投擲",
            DAMAGE: 15,
            COOLDOWN: 1500,
            PROJECTILE_SPEED: 10,
            PROJECTILE_SIZE: 24,
            PROJECTILE_SIZE_PER_LEVEL: 3,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.5秒發射1個鬆餅投擲" },
                { COUNT: 2, DESCRIPTION: "每1.5秒發射2個鬆餅投擲" },
                { COUNT: 3, DESCRIPTION: "每1.5秒發射3個鬆餅投擲" },
                { COUNT: 4, DESCRIPTION: "每1.5秒發射4個鬆餅投擲" },
                { COUNT: 5, DESCRIPTION: "每1.5秒發射5個鬆餅投擲" },
                { COUNT: 6, DESCRIPTION: "每1.5秒發射6個鬆餅投擲" },
                { COUNT: 7, DESCRIPTION: "每1.5秒發射7個鬆餅投擲" },
                { COUNT: 8, DESCRIPTION: "每1.5秒發射8個鬆餅投擲" },
                { COUNT: 9, DESCRIPTION: "每1.5秒發射9個鬆餅投擲" },
                { COUNT: 10, DESCRIPTION: "每1.5秒發射10個鬆餅投擲" }
            ]
        },
        DEATHLINE_WARRIOR: {
            NAME: "死線戰士",
            DAMAGE: 5, // LV1基礎傷害為5
            DAMAGE_PER_LEVEL: 10, // 每級+10
            COOLDOWN: 3000, // 3秒冷卻
            DETECT_RADIUS: 600, // 偵測範圍600
            TOTAL_HITS: 3, // 總共3次傷害
            TOTAL_DURATION_MS: 1200, // 1.2秒內完成
            MIN_TELEPORT_DISTANCE: 300, // 優先選擇300以上距離的敵人
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊3次敵人（傷害提升10）" }
            ]
        },
        UNCONTROLLABLE_BEAST: {
            NAME: "不獸控制",
            DAMAGE: 0, // 被動技能，不造成直接傷害
            COOLDOWN: 0, // 無冷卻（被動觸發）
            LIFESTEAL_BASE_PCT: 0.001, // LV1 吸血 0.1%
            LIFESTEAL_PER_LEVEL: 0.001, // 每級+0.1%
            LIFESTEAL_COOLDOWN_MS: 200, // 吸血冷卻0.2秒
            MIN_HEAL: 1, // 最低回復1HP
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "傷害吸血0.1%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.2%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.3%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.4%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.5%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.6%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.7%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.8%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血0.9%，冷卻0.2秒，最低回復1HP" },
                { COUNT: 1, DESCRIPTION: "傷害吸血1.0%，冷卻0.2秒，最低回復1HP" }
            ]
        },
        DEATHLINE_SUPERMAN: {
            NAME: "死線超人",
            DAMAGE: 40, // LV1基礎傷害為40
            DAMAGE_PER_LEVEL: 10, // 每級+10
            COOLDOWN: 3000, // 3秒冷卻
            DETECT_RADIUS: 600, // 偵測範圍600
            TOTAL_HITS: 6, // 總共6次傷害（死線戰士是3次）
            TOTAL_DURATION_MS: 1200, // 1.2秒內完成
            MIN_TELEPORT_DISTANCE: 300, // 優先選擇300以上距離的敵人
            AOE_RADIUS: 200, // 範圍傷害半徑200
            DISPLAY_SCALE: 1.0, // 特效大小100%（死線戰士是50%）
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" },
                { COUNT: 1, DESCRIPTION: "每3秒瞬移攻擊6次敵人，範圍傷害，傷害提升10" }
            ]
        },
        LASER: {
            NAME: "雷射",
            DAMAGE: 10,
            COOLDOWN: 5000, // 5秒一次（持續2秒，空檔3秒）
            DURATION: 2000,
            BEAM_WIDTH_BASE: 8,
            BEAM_WIDTH_PER_LEVEL: 2,
            TICK_INTERVAL_MS: 120, // 參考旋球的持續傷害間隔
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒釋放雷射，持續2秒（範圍+0px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+2px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+4px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+6px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+8px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+10px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+12px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+14px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+16px）" },
                { COUNT: 1, DESCRIPTION: "雷射範圍提升（+18px）" }
            ]
        },
        // 近戰斬擊（扇形範圍瞬時傷害）
        SLASH: {
            NAME: "斬擊",
            DAMAGE: 15,
            COOLDOWN: 1200,
            DURATION: 1200, // 斬擊視覺持續（毫秒）
            ARC_DEG_BASE: 365, // 扇形角度（度）
            ARC_DEG_PER_LEVEL: 0, // 角度不隨等級變化
            RADIUS_BASE: 252, // 視覺用半徑
            RADIUS_PER_LEVEL: 12,
            // 新增：視覺縮放倍率（僅影響 GIF 尺寸，不影響傷害邏輯）
            VISUAL_SCALE: 1.8,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.2秒施放斬擊（範圍+0px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+12px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+24px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+36px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+48px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+60px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+72px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+84px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+96px）" },
                { COUNT: 1, DESCRIPTION: "斬擊範圍提升（+108px）" }
            ]
        },
        // 融合斬擊：持有並滿級 應援棒(DAGGER) 與 斬擊(SLASH) 後可獲得
        FRENZY_SLASH: {
            NAME: "狂熱斬擊",
            DAMAGE: 30,
            COOLDOWN: 1200,
            DURATION: 1200,
            ARC_DEG_BASE: 365,
            ARC_DEG_PER_LEVEL: 0,
            RADIUS_BASE: 280,
            RADIUS_PER_LEVEL: 0,
            VISUAL_SCALE: 2.0,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.2秒瞬間施放雙段斬擊，基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+3" }
            ]
        },
        // 融合技能：引力波（守護領域LV10 + 無敵LV10）
        GRAVITY_WAVE: {
            NAME: "引力波",
            DAMAGE: 5,
            COOLDOWN: 1000,
            PROJECTILE_SPEED: 0,
            // 場域半徑：與守護領域LV10相同（60 + 10*9 = 150）
            FIELD_RADIUS: 150,
            FIELD_RADIUS_PER_LEVEL: 0, // 升級不增加範圍
            VISUAL_SCALE: 1.95, // 與守護領域相同
            // 備註：此武器為常駐型，傷害與範圍與守護領域LV10相同，LV1~LV10基礎攻擊+1~+10
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "在腳底生成持續傷害場域，基礎攻擊+1" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+2" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+3" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+4" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+5" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+6" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+7" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+8" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+9" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+10" }
            ]
        },
        // 融合技能：先天氣質（守護領域LV10 + 恆星領域LV10）
        // - 場域效果：恆星領域LV10（緩速50%）完全相同，並額外造成守護領域LV10同款持續傷害
        // - 範圍：與恆星領域LV10相同（100 + 20*9 = 280）
        // - 持續傷害：tick=120ms（與守護領域一致）；每升1級基礎攻擊+1（LV1~LV10）
        INNATE_TEMPERAMENT: {
            NAME: "先天氣質",
            DAMAGE: 3, // 與守護領域基礎傷害一致（再由 weapon.js 對本武器每級+1）
            COOLDOWN: 1000,
            PROJECTILE_SPEED: 0,
            FIELD_RADIUS: 280,
            FIELD_RADIUS_PER_LEVEL: 0,
            SLOW_FACTOR: 0.5, // 緩速50%（恆星領域LV10）
            SLOW_DURATION_MS: 200, // 與恆星領域 applySlow(200ms) 一致
            VISUAL_SCALE: 1.95,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "在腳底生成先天氣質，範圍內緩速50%並造成持續傷害，基礎攻擊+1" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+2" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+3" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+4" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+5" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+6" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+7" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+8" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+9" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+10" }
            ]
        },
        // 融合技能：光芒萬丈（連鎖閃電LV10 + 雷射LV10）
        RADIANT_GLORY: {
            NAME: "光芒萬丈",
            DAMAGE: 15, // 
            COOLDOWN: 5000, // 與LV1雷射相同（5秒）
            DURATION: 2000, // 與LV1雷射相同（持續2秒）
            BEAM_WIDTH_BASE: 8, // 與LV1雷射相同
            TICK_INTERVAL_MS: 120, // 與LV1雷射相同
            BEAM_COUNT: 10, // 向四面八方射出10條雷射
            ROTATION_SPEED: 1.0, // 旋轉速度（弧度/秒）
            DAMAGE_PER_LEVEL: 1, // 每升一級+1基礎攻擊
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "向四面八方射出10條旋轉雷射，基礎攻擊+1" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+2" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+3" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+4" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+5" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+6" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+7" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+8" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+9" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+10" }
            ]
        },
        CHAIN_LIGHTNING: {
            NAME: "連鎖閃電",
            DAMAGE: 15, // 與追蹤綿羊相同
            COOLDOWN: 1500, // 與追蹤綿羊相同
            DURATION: 1000, // 攻擊時間1秒
            CHAIN_RADIUS: 220, // 連鎖搜尋半徑（像素）
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖1次（1秒）" },
                { COUNT: 2, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖2次（1秒）" },
                { COUNT: 3, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖3次（1秒）" },
                { COUNT: 4, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖4次（1秒）" },
                { COUNT: 5, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖5次（1秒）" },
                { COUNT: 6, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖6次（1秒）" },
                { COUNT: 7, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖7次（1秒）" },
                { COUNT: 8, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖8次（1秒）" },
                { COUNT: 9, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖9次（1秒）" },
                { COUNT: 10, DESCRIPTION: "每1.5秒施放連鎖閃電，連鎖10次（1秒）" }
            ]
        },
        FRENZY_LIGHTNING: {
            NAME: "狂熱雷擊",
            DAMAGE: 15,
            COOLDOWN: 1500,
            DURATION: 1000,
            CHAIN_RADIUS: 300,
            LEVELS: [
                { COUNT: 10, DESCRIPTION: "每1.5秒同時釋放10條連鎖閃電，基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" },
                { COUNT: 10, DESCRIPTION: "基礎傷害+3" }
            ]
        },
        // 新武器：心靈魔法（擴散震波環狀傷害）
        MIND_MAGIC: {
            NAME: "心靈魔法",
            DAMAGE: 200,
            COOLDOWN: 5000,
            DURATION: 2000, // 與唱歌相同的演出持續（毫秒）
            WAVE_MAX_RADIUS_BASE: 220,
            WAVE_RADIUS_PER_LEVEL: 25,
            WAVE_THICKNESS: 18,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒補血+12，並施放心靈震波" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+14，震波範圍提升（+25px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+16，震波範圍提升（+50px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+18，震波範圍提升（+75px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+20，震波範圍提升（+100px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+22，震波範圍提升（+120px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+24，震波範圍提升（+150px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+26，震波範圍提升（+175px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+28，震波範圍提升（+200px）" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+30，震波範圍提升（+225px）" }
            ]
        },
        // 新武器：大波球（灰妲專屬技能）
        BIG_ICE_BALL: {
            NAME: "大波球",
            DAMAGE: 2, // 持續傷害為2（可吃到天賦加成）
            COOLDOWN: 5000, // 每5秒
            // 紳士綿羊的擴散半徑約52像素（SPLASH_MIN_RADIUS）
            // LV1範圍：52 * 1.5 = 78
            // LV10範圍：52 * 3 = 156
            // 線性增長：(156 - 78) / 9 = 8.67 每級
            FIELD_RADIUS_BASE: 78, // LV1範圍
            FIELD_RADIUS_PER_LEVEL: 8.67, // 每級增加約8.67，LV10達到156
            // 拋物線飛行時間固定1秒
            PROJECTILE_FLIGHT_TIME: 1000,
            // 地面特效持續時間3秒
            FIELD_DURATION: 3000,
            // 緩速效果（與紳士綿羊相同）
            SLOW_FACTOR: 0.5, // 50%速度
            SLOW_DURATION_MS: 1000, // 緩速持續時間（毫秒）
            // 傷害間隔（與守護領域相同）
            TICK_INTERVAL_MS: 120,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍78px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍87px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍96px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍104px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍113px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍122px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍130px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍139px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍148px" },
                { COUNT: 1, DESCRIPTION: "每5秒丟1顆冰彈，範圍156px" }
            ]
        },
        // 新武器：抽象化（灰妲專屬技能，被動回避）
        ABSTRACTION: {
            NAME: "抽象化",
            DAMAGE: 0, // 被動技能，不造成傷害
            COOLDOWN: 0, // 被動技能，無冷卻
            // 回避率配置（LV1~LV10）
            DODGE_RATES: [0.05, 0.07, 0.09, 0.11, 0.13, 0.15, 0.17, 0.19, 0.21, 0.25],
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "5%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "7%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "9%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "11%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "13%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "15%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "17%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "19%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "21%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "25%迴避傷害" }
            ]
        },
        // 新武器：第六感（鳳梨不咬舌專屬技能，被動回避；邏輯與抽象化相同）
        SIXTH_SENSE: {
            NAME: "第六感",
            DAMAGE: 0, // 被動技能，不造成傷害
            COOLDOWN: 0, // 被動技能，無冷卻
            // 回避率配置（LV1~LV10）— 與抽象化相同
            DODGE_RATES: [0.05, 0.07, 0.09, 0.11, 0.13, 0.15, 0.17, 0.19, 0.21, 0.25],
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "5%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "7%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "9%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "11%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "13%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "15%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "17%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "19%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "21%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "25%迴避傷害" }
            ]
        },
        PON: {
            NAME: "PON",
            DAMAGE: 0,
            COOLDOWN: 0,
            DODGE_RATES: [0.10, 0.13, 0.16, 0.19, 0.22, 0.25, 0.28, 0.31, 0.35, 0.40],
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "10%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "13%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "16%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "19%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "22%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "25%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "28%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "31%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "35%迴避傷害" },
                { COUNT: 1, DESCRIPTION: "40%迴避傷害" }
            ]
        },
        // 新武器：星隕（厄倫蒂兒專屬技能）
        // - 頭頂懸浮月亮 (A54.png)，攻擊邏輯同裁決，使用 A51.png
        STARFALL: {
            NAME: "星隕",
            DAMAGE: 15, // 基礎傷害（同裁決）
            COOLDOWN: 2400, // 冷卻（同裁決）
            DETECT_RADIUS: 400, // 偵測半徑（同裁決）
            BASE_AOE_RADIUS: 100, // 傷害範圍（同裁決）
            AOE_RADIUS_PER_LEVEL: 12, // 每級增加範圍（同裁決）
            SWORD_IMAGE_WIDTH: 30, // A51.png 寬度（縮小以小於月亮）
            SWORD_IMAGE_HEIGHT: 29, // A51.png 高度（保持比例）
            FALL_DURATION_MS: 250, // 下落時間（同裁決）
            FADE_OUT_DURATION_MS: 300, // 淡出時間（同裁決）
            MOON_IMAGE_SCALE: 1.5, // 月亮大小為玩家1.5倍
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "召喚月亮懸浮，每2.4秒降下星隕攻擊敵人" },
                { COUNT: 2, DESCRIPTION: "每2.4秒降下2顆星隕" },
                { COUNT: 3, DESCRIPTION: "每2.4秒降下3顆星隕" },
                { COUNT: 4, DESCRIPTION: "每2.4秒降下4顆星隕" },
                { COUNT: 5, DESCRIPTION: "每2.4秒降下5顆星隕" },
                { COUNT: 6, DESCRIPTION: "每2.4秒降下6顆星隕" },
                { COUNT: 7, DESCRIPTION: "每2.4秒降下7顆星隕" },
                { COUNT: 8, DESCRIPTION: "每2.4秒降下8顆星隕" },
                { COUNT: 9, DESCRIPTION: "每2.4秒降下9顆星隕" },
                { COUNT: 10, DESCRIPTION: "每2.4秒降下10顆星隕" }
            ]
        },
        // 融合技能：重力塌縮（斬擊LV10+黑洞粒子LV10，成就解鎖）
        GRAVITY_COLLAPSE: {
            NAME: "重力塌縮",
            DAMAGE: 2, // 基礎傷害（與大波球LV10相同），每升1級+1
            COOLDOWN: 5000, // 與大波球LV10相同
            MAX_RANGE: 500, // 射程500像素
            DURATION: 3000, // 持續3秒
            // 範圍：大波球LV10的156 * 1.5 * 1.3 = 304（再擴增30%）
            FIELD_RADIUS: 304,
            SLOW_FACTOR: 0.5, // 與大波球LV10相同
            SLOW_DURATION_MS: 1000,
            TICK_INTERVAL_MS: 120,
            // 雪碧圖：A81start(1x8), A81loop(1x5), A81end(1x6)，每張128x128
            SPRITE_START_FRAMES: 8,
            SPRITE_LOOP_FRAMES: 5,
            SPRITE_END_FRAMES: 6,
            SPRITE_FRAME_SIZE: 128,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒射出重力球，範圍304px，緩速+持續傷害，基礎攻擊+1" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+2" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+3" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+4" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+5" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+6" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+7" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+8" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+9" },
                { COUNT: 1, DESCRIPTION: "基礎攻擊+10" }
            ]
        },
        // 融合技能：狂熱大波（持有並滿級 應援棒(DAGGER) 與 大波球(BIG_ICE_BALL) 後可獲得）
        FRENZY_ICE_BALL: {
            NAME: "狂熱大波",
            DAMAGE: 2, // 基礎傷害為2
            COOLDOWN: 5000, // 每5秒
            // 範圍固定為大波球LV10的範圍（156px）
            FIELD_RADIUS: 156,
            // 拋物線飛行時間固定1秒
            PROJECTILE_FLIGHT_TIME: 1000,
            // 地面特效持續時間3秒
            FIELD_DURATION: 3000,
            // 緩速效果（與大波球相同）
            SLOW_FACTOR: 0.5, // 50%速度
            SLOW_DURATION_MS: 1000, // 緩速持續時間（毫秒）
            // 傷害間隔（與守護領域相同）
            TICK_INTERVAL_MS: 120,
            // 一次丟出5顆
            PROJECTILE_COUNT: 5,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒丟5顆冰彈，基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" },
                { COUNT: 1, DESCRIPTION: "基礎傷害+1" }
            ]
        },
        // 通用技能：召喚AI（一次性召喚，持續到遊戲結束）
        SUMMON_AI: {
            NAME: "召喚AI",
            DAMAGE: 0, // 召喚技能，不直接造成傷害（AI會使用連鎖閃電或狂熱雷擊）
            COOLDOWN: 0, // 一次性技能，無冷卻
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "召喚一個AI生命體跟隨玩家，使用LV10連鎖閃電" },
                { COUNT: 1, DESCRIPTION: "召喚一個AI生命體跟隨玩家，使用LV10狂熱雷擊" }
            ]
        },
        // 融合技能：幼妲天使（持有並滿級 應援棒(DAGGER) 與 幼妲光輝(YOUNG_DADA_GLORY) 後可獲得）
        FRENZY_YOUNG_DADA_GLORY: {
            NAME: "幼妲天使",
            DAMAGE: 0, // 補血技能，不造成傷害
            COOLDOWN: 5000, // 每5秒
            DURATION: 3000, // 聖光特效持續時間3秒（比幼妲光輝更長）
            // LV1~LV10 補血量：20, 25, 30, 35, 40, 45, 50, 55, 60, 65
            HEAL_AMOUNTS: [20, 25, 30, 35, 40, 45, 50, 55, 60, 65],
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每5秒補血+20" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+25" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+30" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+35" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+40" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+45" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+50" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+55" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+60" },
                { COUNT: 1, DESCRIPTION: "每5秒補血+65" }
            ]
        },
        PINEAPPLE_SUPPLEMENT: {
            NAME: "鳳梨補品",
            DAMAGE: 0,
            COOLDOWN: 10000,
            LEVELS: [
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+3（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+4（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+5（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+6（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+7（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+8（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+9（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+10（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+11（存在60秒）" },
                { COUNT: 1, DESCRIPTION: "每10秒噴出5顆鳳梨補品，撿取恢復HP+12（存在60秒）" }
            ]
        }
    },

    // 能量與大招設置
    ENERGY: {
        MAX: 100,
        REGEN_PER_SEC: 1
    },
    ULTIMATE: {
        DURATION_MS: 15000,
        PLAYER_SIZE_MULTIPLIER: 2.5, // 變身體型再放大一些
        IMAGE_KEY: 'playerN',
        ULTIMATE_WEAPONS: ['DAGGER', 'FIREBALL', 'LIGHTNING', 'ORBIT', 'LASER', 'SING', 'CHAIN_LIGHTNING', 'AURA_FIELD', 'SLASH'],
        ULTIMATE_LEVEL: 10
    },
    // 角色特定的大招配置（覆蓋 ULTIMATE 預設值）
    CHARACTER_ULTIMATES: {
        'margaret': {
            // 使用預設 ULTIMATE 配置
        },
        'dada': {
            IMAGE_KEY: 'playerN2', // 使用 playerN2.gif 動態圖片
            ULTIMATE_WEAPONS: ['AURA_FIELD'], // 只裝上LV10的守護領域
            EXTRA_DEFENSE: 10, // 大絕期間額外防禦+10
            AUDIO_KEY: 'playerN2', // 大絕期間播放 playerN2.mp3
            PLAYER_SIZE_MULTIPLIER: 3.5 // 大絕期間體型放大倍率（比預設2.5更大）
        },
        'rokurost': {
            IMAGE_KEY: 'playerN3', // 使用 playerN3.png 變身圖片（267x300）
            ULTIMATE_WEAPONS: ['MUFFIN_THROW', 'ROTATING_MUFFIN', 'UNCONTROLLABLE_BEAST'], // LV10的鬆餅投擲、旋轉鬆餅、不獸控制
            EXTRA_HP: 600, // 大絕期間HP暫時+600
            PLAYER_SIZE_MULTIPLIER: 2.5 // 使用預設體型放大倍率
        },
        'rabi': {
            // 艾比大绝：不变身，直接施放全地图爆炸
            IS_EXPLOSION_ULTIMATE: true, // 标记为爆炸大绝
            AUDIO_KEY: 'Explosion' // 使用Explosion.mp3音效
        },
        'baibaihong': {
            // 白白虹專屬大招（按Q）：回滿血 + 15秒無敵 + A64 特效，不變身
            IS_EXCLUSIVE_HEAL_ULTIMATE: true,
            EXCLUSIVE_ULTIMATE_INVINCIBILITY_MS: 15000,
            EXCLUSIVE_ULTIMATE_EFFECT_DURATION_MS: 15000,
            EXCLUSIVE_ULTIMATE_FADE_MS: 1000
        },
        'cygnus': {
            // 熙歌專屬大招（按Q）：原本體積變大（不換圖）+ 守護領域 LV10 同款持續傷害場域，特效圖 A70.png
            KEEP_ORIGINAL_SPRITE: true, // 大招期間維持原本角色圖，僅體型放大（不套用變身圖）
            ULTIMATE_WEAPONS: ['CYGNUS_ULTIMATE_FIELD'],
            PLAYER_SIZE_MULTIPLIER: 3.5 // 與灰妲相同，大絕期間體型放大倍率
        },
        'pineapple': {
            NO_TRANSFORM: true
        },
        'elondier': {
            NO_TRANSFORM: true
        },
        'lilylinglan': {
            NO_TRANSFORM: true
        }
        // lilylinglan 大招尚未製作；NO_TRANSFORM 避免組隊被當成變身
    },

    // 選角列表（margaret / dada / lilylinglan / rokurost / rabi / pineapple / elondier / baibaihong / cygnus）
    // 維護備註：
    // - avatarImageKey   ：角色預覽用圖片鍵（選角右側大圖）
    // - hudImageKey      ：遊戲中 HUD 左上角頭像用圖片鍵
    // - spriteImageKey   ：生存模式中玩家主體使用的圖片鍵（對應 Game.images[key]）
    // - faceRightImageKey：朝右圖（防禦／闖關等）。沒有則不載
    // - selectCardSrc    ：選角格縮圖（playerN-3.png）。格序看 CHAR_SELECT_SLOTS
    // - levelUpBgKey     ：生存模式升級介面左側背景用圖片鍵
    // - hpBonus          ：在基礎血量 CONFIG.PLAYER.MAX_HEALTH 之上額外增加的固定血量
    // - canUseUltimate   ：是否允許使用 Q 鍵大絕（預設 true）
    // - disabledWeapons  ：此角色在生存模式升級時不可見/不可選的武器 type 陣列（通用禁用）
    // - exclusiveWeapons ：此角色的專屬技能，只有該角色可以看到和選擇
    // - survivalPerk     ：生存與組隊的小屬性，只加不減。speed 移動、pickup 撿取範圍、exp 經驗、regen 自然回血（都是比例，0.1＝+10%）、def 每次少受幾點傷害
    // - defensePerk      ：防禦模式的小特長。text 是給玩家看的字，其他是數值（怎麼用見 docs/ai/DEFENSE.md）
    // - challengePerk    ：挑戰模式的小特長，只在進場後左上角顯示，選角頁不放（見 docs/ai/CHALLENGE.md）
    CHARACTERS: [
        {
            id: 'margaret',
            survivalPerk: { exp: 0.10 },
            defensePerk: { text: '瑪格麗特塔的減速多維持四成', tower: { SLOW: { slowTime: 1.4 } } },
            challengePerk: { text: '按住集中射擊時，子彈傷害 +20%', focus: 1.2 },
            name: '瑪格麗特·諾爾絲',
            hpMultiplier: 1.0,
            hpBonus: 0,
            speedMultiplier: 1.0,
            description: `角色介紹：全方面平均，可變身成三角形，穩健新手選擇。\n專屬技能：綿羊護體、紳士綿羊、追蹤綿羊、唱歌`,
            avatarImageKey: 'player1-2',
            hudImageKey: 'player1-2',
            spriteImageKey: 'player',
            selectCardSrc: 'assets/images/player1-3.png',
            levelUpBgKey: 'player1-2',
            canUseUltimate: true,
            disabledWeapons: [],
            // 專屬技能：只有瑪格麗特角色可以看到
            exclusiveWeapons: ['ORBIT', 'FIREBALL', 'LIGHTNING', 'SING']
        },
        {
            id: 'dada',
            survivalPerk: { def: 2 },
            defensePerk: { text: '主堡血量 +20', baseHp: 20 },
            challengePerk: { text: '血量 +60', hp: 60 },
            name: '灰妲DaDa',
            // 第二位角色：初始血量比第一位角色多 100，其餘基礎數值相同
            hpMultiplier: 1.0,
            hpBonus: 100,
            speedMultiplier: 1.0,
            description: `角色介紹：元氣灰鸚鵡，有著卓越體質，特別耐扛！\n專屬技能：雞腿庇佑、幼妲光輝、大波球、抽象化`,
            // 選角預覽圖（下方角色介紹用）：使用 player2-2.png
            avatarImageKey: 'player2-2',
            // 所有模式的 HUD 左上角頭像：使用 player2-2.png
            hudImageKey: 'player2-2',
            // 所有模式進入時的玩家主體形象：使用 player2.png
            spriteImageKey: 'player2',
            faceRightImageKey: 'player2-1',
            selectCardSrc: 'assets/images/player2-3.png',
            // 生存模式升級介面左側底圖：使用 player2-2.png
            levelUpBgKey: 'player2-2',
            // 第二位角色可以使用大絕（Q），使用專屬配置
            canUseUltimate: true,
            // 注意：不再需要在此處禁用 ORBIT、FIREBALL、LIGHTNING、SING
            // 因為這些技能已通過第一位角色的 exclusiveWeapons 機制自動隱藏
            disabledWeapons: [],
            // 專屬技能：只有灰妲角色可以看到雞腿庇佑、幼妲光輝、大波球、抽象化
            exclusiveWeapons: ['CHICKEN_BLESSING', 'YOUNG_DADA_GLORY', 'BIG_ICE_BALL', 'ABSTRACTION'],
            // 解鎖價格（遊戲金幣）；若 <=0 則視為預設解鎖
            unlockCost: 10000
        },
        {
            id: 'lilylinglan',
            survivalPerk: { speed: 0.10 },
            defensePerk: { text: '森森鈴蘭塔的傷害 +15%', tower: { MAGIC: { dmg: 1.15 } } },
            challengePerk: { text: '移動快一成', speed: 1.1 },
            name: '森森鈴蘭',
            // 第三位角色：初始血量比第一位角色多 2000，其餘基礎數值相同
            hpMultiplier: 1.0,
            hpBonus: 2000,
            speedMultiplier: 1.0,
            description: `角色介紹：傳說中的未知信號，被她抓到，就會被馬桶坐坐！\n專屬技能：施工中`,
            // 選角預覽圖（下方角色介紹用）：使用 player3-2.png
            avatarImageKey: 'player3-2',
            // 所有模式的 HUD 左上角頭像：使用 player3-2.png
            hudImageKey: 'player3-2',
            // 所有模式進入時的玩家主體形象：使用 player3.gif
            spriteImageKey: 'player3',
            selectCardSrc: 'assets/images/player3-3.png',
            // 生存模式升級介面左側底圖：使用 player3-2.png
            levelUpBgKey: 'player3-2',
            // 第三位角色暫時不能使用大絕（Q），專屬技能還沒製作
            canUseUltimate: false,
            disabledWeapons: [],
            // 專屬技能：施工中
            exclusiveWeapons: [],
            // 作弊角色：僅顯示以下升級選項，其他一律不出現
            allowedUpgradeTypes: ['MIND_MAGIC', 'GRAVITY_WAVE', 'FRENZY_LIGHTNING', 'FRENZY_SLASH', 'RADIANT_GLORY', 'ATTR_ATTACK', 'ATTR_ATTACK_POWER', 'ATTR_CRIT', 'ATTR_HEALTH', 'ATTR_DEFENSE'],
            // 解鎖價格（遊戲金幣）：100萬金幣
            unlockCost: 1000000
        },
        {
            id: 'rokurost',
            survivalPerk: { regen: 1 },
            defensePerk: { text: '洛可洛斯特塔的射速 +10%', tower: { ARROW: { rate: 1.1 } } },
            challengePerk: { text: '自己慢慢回血的速度快一倍', regen: 2 },
            name: '洛可洛斯特',
            // 第四位角色：初始爆擊率比第一位角色多10%，其他基礎數值與第一位角色完全相同
            hpMultiplier: 1.0,
            hpBonus: 0,
            speedMultiplier: 1.0,
            critChanceBonusPct: 0.10, // 初始爆擊率+10%
            description: `角色介紹：氣質鍊金術師，許多人謠傳她的本體是個鬆餅，可變身成胖貓！\n專屬技能：旋轉鬆餅、鬆餅投擲、死線戰士、不獸控制`,
            // 選角預覽圖（下方角色介紹用）：使用 player4-3.png
            avatarImageKey: 'player4-2',
            // 所有模式的 HUD 左上角頭像：使用 player4-2.png
            hudImageKey: 'player4-2',
            // 所有模式進入時的玩家主體形象：使用 player4.png
            spriteImageKey: 'player4',
            selectCardSrc: 'assets/images/player4-3.png',
            // 生存模式升級介面左側底圖：使用 player4-2.png
            levelUpBgKey: 'player4-2',
            // 第四位角色可以使用大絕（Q）
            canUseUltimate: true,
            disabledWeapons: [],
            // 專屬技能：旋轉鬆餅、鬆餅投擲、死線戰士、不獸控制
            exclusiveWeapons: ['ROTATING_MUFFIN', 'MUFFIN_THROW', 'DEATHLINE_WARRIOR', 'UNCONTROLLABLE_BEAST'],
            // 解鎖價格（遊戲金幣）：1萬金幣
            unlockCost: 10000
        },
        {
            id: 'rabi',
            survivalPerk: { speed: 0.06 },
            defensePerk: { text: '守城大招集氣快四成', charge: 1.4 },
            challengePerk: { text: '能量回得快五成', en: 1.5 },
            name: '艾比Rabi',
            // 第五位角色：初始血量比瑪格麗特多50，其他基礎數值與瑪格麗特完全相同
            hpMultiplier: 1.0,
            hpBonus: 50,
            speedMultiplier: 1.0,
            description: `角色介紹：常常迷路的神界教主，是隻小兔子，偶爾會星爆？\n專屬技能：心意相隨、心意相通、心意傳遞、裁決`,
            // 選角預覽圖（下方角色介紹用）：使用 player5-3.png
            avatarImageKey: 'player5-2',
            // 所有模式的 HUD 左上角頭像：使用 player5-2.png
            hudImageKey: 'player5-2',
            // 所有模式進入時的玩家主體形象：使用 player5.png (500X467)
            spriteImageKey: 'player5',
            selectCardSrc: 'assets/images/player5-3.png',
            // 生存模式升級介面左側底圖：使用 player5-2.png
            levelUpBgKey: 'player5-2',
            // 第五位角色可以使用大絕（Q），但這次先不更新專屬大絕
            canUseUltimate: true,
            disabledWeapons: [],
            // 專屬技能：心意相隨、心意相通、心意傳遞、裁決
            exclusiveWeapons: ['HEART_COMPANION', 'HEART_CONNECTION', 'HEART_TRANSMISSION', 'JUDGMENT'],
            // 解鎖價格（遊戲金幣）：1萬金幣
            unlockCost: 10000
        },
        {
            id: 'pineapple',
            survivalPerk: { speed: 0.08 },
            defensePerk: { text: '蓋塔和升級的時間少四成；主堡 10% 機率不扣血', build: 0.6 },
            challengePerk: { text: '衝刺只要 14 點能量；10% 機率不扣血', dash: 14 },
            name: '鳳梨不咬舌',
            // 第六位角色：初始迴避率 10%，其他基礎數值與瑪格麗特完全相同
            hpMultiplier: 1.0,
            hpBonus: 0,
            speedMultiplier: 1.0,
            dodgeChanceBonusPct: 0.10, // 初始迴避率+10%
            description: `角色介紹：原本是顆鳳梨，經過漫長時光精化成人型，目前在教堂打工。\n專屬技能：第六感、法棍投擲、鳳梨環繞、腎上腺素`,
            // 選角預覽圖（下方角色介紹用）：使用 player6-2.png
            avatarImageKey: 'player6-2',
            // 所有模式的 HUD 左上角頭像：使用 player6-2.png
            hudImageKey: 'player6-2',
            // 所有模式進入時的玩家主體形象：使用 player6.gif（242x320）
            spriteImageKey: 'player6',
            selectCardSrc: 'assets/images/player6-3.png',
            // 生存模式升級介面左側底圖：使用 player6-2.png
            levelUpBgKey: 'player6-2',
            // 第六位角色可以使用大絕（Q），專屬大絕/技能這次先不更新
            canUseUltimate: true,
            disabledWeapons: [],
            // 專屬技能：第六感（邏輯與抽象化相同）
            exclusiveWeapons: ['SIXTH_SENSE', 'BAGUETTE_THROW', 'PINEAPPLE_ORBIT', 'ADRENALINE'],
            // 解鎖價格（遊戲金幣）：1萬金幣
            unlockCost: 10000
        },
        {
            id: 'elondier',
            survivalPerk: { regen: 1 },
            defensePerk: { text: '站在塔旁邊，附近的塔傷害 +12%；主堡 10% 機率不扣血', star: 0.12, starRange: 260 },
            challengePerk: { text: '擦彈拿到的能量多一倍；10% 機率不扣血', graze: 2 },
            name: '厄倫蒂兒',
            hpMultiplier: 1.0,
            hpBonus: 0,
            speedMultiplier: 1.0,
            dodgeChanceBonusPct: 0.10,
            description: `角色介紹：最喜歡地球的恆星精神體，迷路途中被未知訊號吸引而來。\n專屬技能：恆星領域、星體軌跡、PON、星隕`,
            avatarImageKey: 'player7-2',
            hudImageKey: 'player7-2',
            spriteImageKey: 'player7',
            faceRightImageKey: 'player7-1',
            selectCardSrc: 'assets/images/player7-3.png',
            levelUpBgKey: 'player7-2',
            canUseUltimate: true,
            disabledWeapons: [],
            exclusiveWeapons: ['STELLAR_FIELD', 'STELLAR_ORBIT', 'PON', 'STARFALL'],
            unlockCost: 10000
        },
        {
            id: 'baibaihong',
            survivalPerk: { pickup: 0.15 },
            defensePerk: { text: '塔的升級費用少一成', upgradeCost: 0.9 },
            challengePerk: { text: '子彈傷害 +10%', dmg: 1.1 },
            name: '白白虹',
            hpMultiplier: 1.0,
            hpBonus: -50,
            speedMultiplier: 1.0,
            critChanceBonusPct: 0.15,
            description: `角色介紹：怕生的天才社畜工程師，追尋未知信號而來。\n專屬技能：加百列、虹光共鳴、FBI、白夜光束`,
            // 選角預覽圖（下方角色介紹用）：使用 player8-2.png（與其他角色邏輯相同：player7-2、player6-2 等）
            avatarImageKey: 'player8-2',
            // 所有模式的 HUD 左上角頭像：使用 player8-2.png
            hudImageKey: 'player8-2',
            spriteImageKey: 'player8',
            faceRightImageKey: 'player8-1',
            selectCardSrc: 'assets/images/player8-3.png',
            levelUpBgKey: 'player8-2',
            canUseUltimate: true,
            disabledWeapons: [],
            exclusiveWeapons: ['GABRIEL_ORBIT', 'RAINBOW_RESONANCE', 'FBI', 'WHITE_NIGHT_BEAM'],
            unlockCost: 10000
        },
        {
            id: 'cygnus',
            survivalPerk: { pickup: 0.25 },
            defensePerk: { text: '每打倒 50 隻怪，主堡回 1 滴血；主堡 10% 機率不扣血', eat: 50 },
            challengePerk: { text: '撿經驗球的範圍大一倍；10% 機率不扣血', pickup: 2 },
            name: '熙歌Cygnus',
            hpMultiplier: 1.0,
            hpBonus: 0,
            speedMultiplier: 1.0,
            dodgeChanceBonusPct: 0.10,
            description: `角色介紹：好奇心旺盛的黑洞，可以吞噬一切！\n專屬技能：婚叫、暗物質、黑洞粒子、吞噬之力`,
            avatarImageKey: 'player9-2',
            hudImageKey: 'player9-2',
            spriteImageKey: 'player9',
            selectCardSrc: 'assets/images/player9-3.png',
            levelUpBgKey: 'player9-2',
            canUseUltimate: true,
            disabledWeapons: [],
            exclusiveWeapons: ['WEDDING_CALL_ORBIT', 'DARK_MATTER', 'BLACK_HOLE_PARTICLE', 'DEVOURING_POWER'],
            unlockCost: 10000
        }
    ],

    // 選角格視覺順序（含三格空位）。森森鈴蘭固定最後一格。改順序＝改按鈕位置，須操作者點名。
    CHAR_SELECT_SLOTS: ['margaret', 'dada', 'rokurost', 'rabi', 'pineapple', 'elondier', 'baibaihong', 'cygnus', null, null, null, 'lilylinglan'],

    // 序號兌換／3D 密碼殼。文案、輸入型別、按鈕凍結。兌換與密碼流程不合一。序號留在開始畫面內。
    PROMPT_MODALS: [
        {
            hostId: 'redeem-code-host',
            id: 'redeem-code-overlay',
            title: '序號兌換',
            label: '輸入序號：',
            inputId: 'redeem-code-input',
            inputType: 'text',
            placeholder: '請輸入序號',
            messageId: 'redeem-code-message',
            okId: 'redeem-code-submit',
            okLabel: '兌換',
            cancelId: 'redeem-code-close',
            cancelLabel: '關閉'
        },
        {
            hostId: 'password-host',
            id: 'password-overlay',
            title: '輸入密碼',
            label: '請輸入密碼以進入DEMO城市：',
            inputId: 'password-input',
            inputType: 'password',
            placeholder: '請輸入密碼',
            messageId: 'password-message',
            okId: 'password-submit',
            okLabel: '確認',
            cancelId: 'password-close',
            cancelLabel: '取消',
            overlayStyle: 'position: fixed; z-index: 10000; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center;',
            cardStyle: 'width: min(420px, 92vw); padding: 16px; background: var(--panel-bg); border: var(--border-soft); border-radius: 12px; box-shadow: var(--shadow-lg); backdrop-filter: blur(var(--blur-6));'
        }
    ],

    // 角色／天賦解鎖確認殼。標題／預設說明／確認取消凍結。解鎖邏輯不合一。
    CONFIRM_DIALOGS: [
        { prefix: 'character', hostId: 'character-confirm-host', title: '解鎖角色', desc: '使用0金幣解鎖該角色？' },
        { prefix: 'talent', hostId: 'talent-confirm-host', title: '解鎖天賦', desc: '使用500金幣解鎖天賦？' }
    ],

    // 新增：地圖列表（背景鍵）
    MAPS: [
        { id: 'city', name: 'LV1.廁所', backgroundKey: 'background', selectCardSrc: 'assets/images/map_city.jpg', selectCardAlt: '廁所LV.1', selectDesc: '光滑平面的廁所，可使用馬桶障礙物躲避敵人。' },
        { id: 'forest', name: 'LV2.草原', backgroundKey: 'background1-2', selectCardSrc: 'assets/images/map_forest.jpg', selectCardAlt: '草原LV.2', selectDesc: '綠意盎然的草原，卻出現了許多馬桶。' },
        { id: 'desert', name: 'LV3.宇宙', backgroundKey: 'background1-3', selectCardSrc: 'assets/images/map_desert.jpg', selectCardAlt: '宇宙LV.3', selectDesc: '無盡的宇宙星空中，漂浮著許多馬桶。' },
        { id: 'garden', name: 'LV4.花園', backgroundKey: 'background8', selectCardSrc: 'assets/images/background8.png', selectCardAlt: '花園LV.4', selectDesc: '美麗的花園中，花精靈們守護著這片淨土。' },
        { id: 'intersection', name: 'LV5.路口', backgroundKey: 'background12', selectCardSrc: 'assets/images/map_intersection.jpg', selectCardAlt: '路口LV.5', selectDesc: '繁忙的路口，人群正在聚集。' },
        { id: 'branch', name: 'LV6.支部', backgroundKey: 'background13', selectCardSrc: 'assets/images/map_branch.jpg', selectCardAlt: '支部LV.6', selectDesc: '支部據點中，未知信號潛伏於此。' },
        { id: 'challenge-1', name: 'LV1.銀河系', backgroundKey: 'background4', selectCardSrc: 'assets/images/background4.png', selectCardAlt: 'LV1.銀河系', selectDesc: '未知信號所具現化的能量體「森森鈴蘭」。' },
        { id: 'challenge-2', name: 'LV2.星雲', backgroundKey: 'background5', selectCardSrc: 'assets/images/background5.jpg', selectCardAlt: 'LV2.星雲', selectDesc: '星雲深處的神秘存在「洛可洛斯特」，在宇宙中探索著鬆餅。' },
        { id: 'challenge-3', name: 'LV3.星軌', backgroundKey: 'background6', selectCardSrc: 'assets/images/background6.jpg', selectCardAlt: 'LV3.星軌', selectDesc: '宇宙星軌守護者「灰妲」，操控著恆星的運行軌跡，非常愛工作。' },
        { id: 'challenge-4', name: 'LV4.黑洞', backgroundKey: 'background7', selectCardSrc: 'assets/images/background7.jpg', selectCardAlt: 'LV4.黑洞', selectDesc: '黑洞深處的終極存在「瑪格麗特·諾爾絲」，掌控著宇宙最神秘的力量。' },
        { id: 'stage-1', name: 'LV1.馬桶王國', backgroundKey: 'background4', selectCardSrc: 'assets/images/stage_world1.jpg', selectCardAlt: '馬桶王國', selectDesc: '用跑的、用跳的、踩怪、坐馬桶沖到別的地方！共 5 關，最後有魔王。九位角色各有不同招式。' },
        { id: 'stage-2', name: 'LV2.泡湯王國', backgroundKey: 'background4', selectCardSrc: 'assets/images/stage_world2.jpg', selectCardAlt: '泡湯王國', selectDesc: '會游泳、會被蒸氣吹上天、還有滑水道！共 5 關，最後有會飛的魔王。打贏 LV1 的魔王就能進去。' },
        { id: 'defense-1', name: 'LV1.魔法糖果煉金坊', backgroundKey: 'background1-2', selectCardSrc: 'assets/images/defense_map1.jpg', selectCardAlt: '糖果煉金坊', selectDesc: '守護魔法糖果煉金坊，抵抗未知信號的入侵！' },
        { id: 'defense-2', name: 'LV2.薄荷雪鎮', backgroundKey: 'background1-2', selectCardSrc: 'assets/images/defense_map2.jpg', selectCardAlt: '薄荷雪鎮', selectDesc: '雪地裡的小鎮，三條路從左右兩邊過來。東邊那條特別短，要早點準備！' },
        { id: 'main-test', name: '測試用地圖', backgroundKey: 'background3', selectCardSrc: 'assets/images/background10.jpg', selectCardName: '冒險村莊', selectCardAlt: '冒險村莊', selectDesc: '在這裡，你將探索各個角落、與角色互動，並完成小任務來了解每位台V，任務劇情與獎勵皆非官方活動，僅作二次創作娛樂用途。' },
        { id: 'adventure-isekai', name: '異世界', backgroundKey: 'background9', selectCardSrc: 'assets/images/background9.jpg', selectCardAlt: '異世界', selectDesc: '從主體遊戲前往另一個世界，每3分鐘自動存檔，也可以按F2手動存檔。' },
        { id: '3d-demo-city', name: 'DEMO城市', backgroundKey: 'background11', selectCardSrc: 'assets/images/background11.jpg', selectCardAlt: 'DEMO城市', selectDesc: '3D城市探索模式，使用WASD或方向鍵移動，SHIFT跑步，空白鍵跳躍。' }
    ],

    // 選圖格視覺順序（含尚未開放）。闖關一格是一個世界，裡面再選關卡。改順序＝改按鈕位置。
    MAP_SELECT_GRIDS: {
        'grid-survival': [{ id: 'city' }, { id: 'forest' }, { id: 'desert' }, { id: 'garden' }, { id: 'intersection' }, { id: 'branch' }],
        'grid-challenge': [{ id: 'challenge-1' }, { id: 'challenge-2' }, { id: 'challenge-3' }, { id: 'challenge-4' }, { id: 'challenge-5', disabled: true }, { id: 'challenge-6', disabled: true }],
        'grid-stage': [{ id: 'stage-1' }, { id: 'stage-2' }, { id: 'stage-3', disabled: true }, { id: 'stage-4', disabled: true }, { id: 'stage-5', disabled: true }, { id: 'stage-6', disabled: true }],
        'grid-defense': [{ id: 'defense-1' }, { id: 'defense-2' }, { id: 'defense-3', disabled: true }, { id: 'defense-4', disabled: true }, { id: 'defense-5', disabled: true }, { id: 'defense-6', disabled: true }],
        'grid-main': [{ id: 'main-test' }, { id: 'main-2', disabled: true }, { id: 'main-3', disabled: true }, { id: 'main-4', disabled: true }, { id: 'main-5', disabled: true }, { id: 'main-6', disabled: true }],
        'grid-adventure': [{ id: 'adventure-isekai' }, { id: 'adventure-2', disabled: true }, { id: 'adventure-3', disabled: true }, { id: 'adventure-4', disabled: true }, { id: 'adventure-5', disabled: true }, { id: 'adventure-6', disabled: true }],
        'grid-3d': [{ id: '3d-demo-city' }, { id: '3d-2', disabled: true }, { id: '3d-3', disabled: true }, { id: '3d-4', disabled: true }, { id: '3d-5', disabled: true }, { id: '3d-6', disabled: true }]
    },

    // 選圖左側模式鈕。順序與文案凍結（改＝改按鈕位置）。
    MODE_SELECT_BUTTONS: [
        { mode: 'survival', label: '生存模式', primary: true },
        { mode: 'challenge', label: '挑戰模式' },
        { mode: 'stage', label: '闖關模式' },
        { mode: 'defense', label: '防禦模式' },
        { mode: 'main', label: '主線模式' },
        { mode: 'adventure', label: '冒險模式' },
        { mode: '3d', label: '3D模式' }
    ],

    // 開始畫面右側鈕。順序與文案凍結（改＝改按鈕位置）。
    START_MENU_BUTTONS: [
        { id: 'start-button', label: '開始遊戲', primary: true },
        { id: 'achievements-button', label: '成就系統' },
        { target: 'gameplay', label: '遊戲玩法' },
        { target: 'announce', label: '遊戲公告' },
        { target: 'regarding', label: 'Regarding' },
        { target: 'redeem-code', label: '序號輸入' },
        { id: 'backup-button', label: '手動備份' }
    ],

    // Regarding 角色／繪師連結。顯示名與 CHARACTERS.name 可不同（熙歌／鳳梨不咬舌）。順序凍結。
    REGARDING_CHAR_LINKS: [
        { href: 'https://www.youtube.com/@%E7%91%AA%E6%A0%BC%E9%BA%97%E7%89%B9margaretnorth', label: '瑪格麗特' },
        { href: 'https://www.youtube.com/@%E6%A3%AE%E6%A3%AE%E9%88%B4%E8%98%ADLilyLinglan', label: '森森鈴蘭' },
        { href: 'https://www.youtube.com/@ReLiveDaDa', label: '灰妲' },
        { href: 'https://www.youtube.com/@Locolost65', label: '洛可洛斯特' },
        { href: 'https://www.youtube.com/@%E8%89%BE%E6%AF%94Rabi', label: '艾比' },
        { href: 'https://www.youtube.com/channel/UCOuJKc5wDEZmPEx3z6xfvbg', label: '鳳梨不咬舌' },
        { href: 'https://www.youtube.com/@EarendelXDFP', label: '厄倫蒂兒' },
        { href: 'https://www.youtube.com/@xxhacucoxx_Celestial', label: '白白虹' },
        { href: 'https://www.youtube.com/@CygnusXDFP', label: '熙歌' }
    ],
    REGARDING_ARTIST_LINKS: [
        { href: 'https://x.com/Linye274', label: '凜夜 (像素人物)' },
        { href: 'https://x.com/mellow9114', label: '米歐 (像素建築)' },
        { href: 'https://x.com/SlimeHeavy', label: 'HeavyMetalSlime (3D人物)' }
    ],

    // 開始畫面左側文案。badge／字面／連結凍結。Regarding 角色／繪師仍走 REGARDING_*_LINKS。
    START_INFO_PAGES: {
        gameplay: {
            title: '遊戲玩法',
            items: [
                { badge: '建議', html: 'PC 電腦遊玩，使用 1080p 解析度。' },
                { badge: '移動', html: '滑鼠點擊移動，或使用 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd>。' },
                { badge: '暫停', html: '按 <kbd>ESC</kbd> 開啟詳細選單。' },
                { badge: '技能', html: '能量達到 100 時，按 <kbd>Q</kbd> 施放大招。' },
                { badge: '手機', html: '手機端請橫放，點擊或拖曳移動，畫面可選遠近。' },
                { badge: '回報', html: 'BUG 回報：<a href="https://x.com/Yi_yuss" target="blank" rel="noopener">https://x.com/Yi_yuss</a>' }
            ]
        },
        announce: {
            title: '遊戲公告',
            items: [
                { badge: '徵稿', html: '歡迎有興趣的繪師一起參與二創，本作不涉及任何營利。' },
                { badge: '版本', html: '將在V1.2版加入更多的角色、技能、天賦、地圖，以及嘗試角色像素動態化。' },
                { badge: '託管', html: '使用 GitHub 免費空間，常常會非常卡，下午通常會好一點。' },
                { badge: '存檔', html: '遊戲提供自動存檔，若主動清除瀏覽器資料，存檔會丟失，可善用手動備份。' }
            ]
        },
        regarding: {
            title: 'Regarding',
            items: [
                { badge: '聲明', html: '遊戲為非官方之個人二次創作，僅供展示與娛樂，無任何商業用途。' },
                { badge: '角色', host: 'regarding-char-host' },
                { badge: '繪師', host: 'regarding-artist-host', suffix: ' 感謝提供素材。' },
                { badge: '設定', html: '遊戲劇情皆為虛構，與任何VTuber之官方作品、立場或企劃皆無關聯。' },
                { badge: '尊重', html: '若任何權利人有疑慮，請與我聯繫，我將立即配合修改或下架。' },
                { badge: '聯絡', html: '<a href="https://x.com/Yi_yuss" target="blank" rel="noopener">https://x.com/Yi_yuss</a>' }
            ]
        }
    },

    // 挑戰／闖關／防禦 HUD。prefix 凍結。只有挑戰有 legend。
    MODE_HUD_SLOTS: [
        { prefix: 'challenge', legend: 'Z=攻擊\u00a0\u00a0X=衝刺\u00a0\u00a0Shift=集中' },
        { prefix: 'stage' },
        { prefix: 'defense' }
    ],

    // 生存／防禦結算列。標題、標籤、value id、初值凍結。生存與防禦不合一。
    SUMMARY_PANELS: [
        {
            screenId: 'game-over-screen',
            boxClass: 'game-over-summary',
            innerClass: 'game-over-summary-content',
            title: '遊戲結算',
            videoId: 'game-over-video',
            videoSrc: 'assets/videos/game_over.mp4',
            rows: [
                { label: '遊戲時間(秒):', id: 'game-over-time', initial: '00:00' },
                { label: '最終等級:', id: 'game-over-level', initial: '0' },
                { label: '獲得金幣:', id: 'game-over-coins', initial: '0' },
                { label: '最終波數:', id: 'game-over-exp', initial: '0' }
            ],
            achievementsId: 'game-over-achievements'
        },
        {
            screenId: 'victory-screen',
            boxId: 'victory-summary',
            boxClass: 'victory-summary',
            innerClass: 'victory-summary-content',
            title: '遊戲勝利',
            videoId: 'victory-video',
            videoSrc: 'assets/videos/victory.mp4',
            rows: [
                { label: '遊戲時間(秒):', id: 'summary-time', initial: '00:00' },
                { label: '最終等級:', id: 'summary-level', initial: '0' },
                { label: '獲得金幣:', id: 'summary-coins', initial: '0' },
                { label: '最終波數:', id: 'summary-exp', initial: '0' }
            ],
            achievementsId: 'victory-achievements'
        },
        {
            screenId: 'defense-gameover-screen',
            boxClass: 'game-over-summary',
            innerClass: 'game-over-summary-content',
            title: '防禦模式結算',
            videoId: 'defense-gameover-video',
            videoSrc: 'assets/videos/game_over.mp4',
            rows: [
                { label: '遊戲時間:', id: 'defense-failure-time', initial: '00:00' },
                { label: '波次進度:', id: 'defense-failure-wave', initial: '0/30' },
                { label: '獲得金幣:', id: 'defense-failure-gold', initial: '0' },
                { label: '擊殺數:', id: 'defense-failure-kill', initial: '0' },
                { label: '建造塔數:', id: 'defense-failure-tower', initial: '0' },
                { label: '主堡血量:', id: 'defense-failure-base', initial: '0/0' }
            ]
        },
        {
            screenId: 'defense-victory-screen',
            boxClass: 'victory-summary',
            innerClass: 'victory-summary-content',
            title: '防禦模式勝利',
            videoId: 'defense-victory-video',
            videoSrc: 'assets/videos/victory.mp4',
            rows: [
                { label: '遊戲時間:', id: 'defense-victory-time', initial: '00:00' },
                { label: '波次進度:', id: 'defense-victory-wave', initial: '0/30' },
                { label: '獲得金幣:', id: 'defense-victory-gold', initial: '0' },
                { label: '擊殺數:', id: 'defense-victory-kill', initial: '0' },
                { label: '建造塔數:', id: 'defense-victory-tower', initial: '0' },
                { label: '主堡血量:', id: 'defense-victory-base', initial: '0/0' }
            ]
        }
    ],

    // 難度模式倍率（影響生成速度、生成數量、移動速度等）
    // 注意：血量調整已移至 CONFIG.TUNING，不再使用此處的血量倍率
    DIFFICULTY: {
        EASY: {
            NAME: '簡單',
            selectIntro: '世界陷入了奇異的詛咒——<br>所有 VTuber 都被神秘的「信號」控制，只要靠近她們的歌聲，就會忍不住想「坐下」。<br><br>你，唯一仍保持理智的玩家，必須在滿地馬桶迷宮中生存下來！',
            spawnIntervalMultiplier: 1.15,
            spawnCountMultiplier: 0.9,
            enemySpeedMultiplier: 1.0,
            bossRangedEnabled: false,
            maxEnemiesBonusMin: 0,
            maxEnemiesBonusMax: 0
        },
        HARD: {
            NAME: '困難',
            selectIntro: '不斷傳來的詭異聲響，你以為只是廁所鬧鬼？<br>來自深淵的「未知信號」<br>都是在引導你走向那個終極馬桶！<br><br>在這裡，水花會奪命、歌聲會迷惑、<br>每一秒的遲疑，都是墜入「坐下」的開始。',
            spawnIntervalMultiplier: 0.85,
            spawnCountMultiplier: 1.2,
            enemySpeedMultiplier: 1.2,
            bossRangedEnabled: true,
            maxEnemiesBonusMin: 50,   // 比簡單上限多50~100
            maxEnemiesBonusMax: 100
        },
        ASURA: {
            NAME: '修羅',
            selectIntro: '這不是為了生存，而是為了證明。<br>每一個「信號」都將襲來、<br>每一秒的遲疑都是坐下。<br><br>若你能在此地存活，你將不再是玩家，<br>——而是「信號」的支配者！',
            spawnIntervalMultiplier: 0.85,
            spawnCountMultiplier: 1.2,
            enemySpeedMultiplier: 1.7,
            bossRangedEnabled: true,
            maxEnemiesBonusMin: 50,
            maxEnemiesBonusMax: 100
        }
    },

    // 宇宙／支部只出困難＋修羅。兩套畫面不合一（CSS／預設選項不同）。
    DIFFICULTY_HARD_ONLY_MAP_IDS: ['desert', 'branch'],
    DIFFICULTY_SELECT_GRIDS: {
        'difficulty-select-screen': ['EASY', 'HARD'],
        'desert-difficulty-select-screen': ['HARD', 'ASURA']
    },
    // 難度畫面殼。標題／返回 id 凍結。卡仍走 DIFFICULTY_SELECT_GRIDS。兩套畫面不合一。
    DIFFICULTY_SCREENS: [
        { id: 'difficulty-select-screen', backId: 'diff-back', title: '選擇難度' },
        { id: 'desert-difficulty-select-screen', backId: 'diff-back-desert', title: '選擇難度' }
    ],

    // ============================================================================
    // 敵人基礎屬性配置
    // ============================================================================
    // 維護說明：
    // 1. 此處定義所有敵人的基礎屬性（血量、傷害、速度、尺寸等）
    // 2. 實際遊戲中的血量會根據地圖、難度、波次在 CONFIG.TUNING 中調整
    // 3. 敵人按地圖順序排列：第1張（廁所）→ 第2張（草原）→ 第3張（宇宙）→ BOSS類
    // 4. 每個敵人類型包含以下屬性：
    //    - NAME: 顯示名稱
    //    - HEALTH: 基礎血量（實際血量由 CONFIG.TUNING 控制）
    //    - DAMAGE: 攻擊傷害（對玩家造成的傷害）
    //    - SPEED: 移動速度（像素/幀）
    //    - SIZE: 敵人尺寸（像素，用於渲染）
    //    - EXPERIENCE: 擊殺後獲得的經驗值
    //    - COLLISION_RADIUS: 碰撞半徑（用於碰撞檢測）
    //    - RANGED_ATTACK: 遠程攻擊參數（僅BOSS類有）
    // ============================================================================
    ENEMIES: {
        // ========================================================================
        // 第1張地圖：廁所 (city) - 基礎敵人
        // ========================================================================
        ZOMBIE: {
            NAME: "殭屍",
            HEALTH: 30,              // 基礎血量（實際血量由 CONFIG.TUNING 控制）
            DAMAGE: 10,               // 攻擊傷害
            SPEED: 1,                 // 移動速度
            SIZE: 32,                 // 渲染尺寸
            EXPERIENCE: 5,            // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },
        SKELETON: {
            NAME: "骷髏",
            HEALTH: 20,               // 基礎血量
            DAMAGE: 15,               // 攻擊傷害
            SPEED: 1.5,               // 移動速度（比殭屍快）
            SIZE: 32,                 // 渲染尺寸
            EXPERIENCE: 8,            // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },
        GHOST: {
            NAME: "幽靈",
            HEALTH: 15,               // 基礎血量（血量最低但速度快）
            DAMAGE: 20,               // 攻擊傷害（傷害最高）
            SPEED: 2,                 // 移動速度（最快）
            SIZE: 32,                 // 渲染尺寸
            EXPERIENCE: 10,           // 擊殺經驗值（最高）
            COLLISION_RADIUS: 16      // 碰撞半徑
        },

        // ========================================================================
        // 第2張地圖：草原 (forest) - 強化敵人
        // ========================================================================
        ZOMBIE2: {
            NAME: "殭屍",
            HEALTH: 40,               // 基礎血量（比第1張地圖+10）
            DAMAGE: 15,                // 攻擊傷害（比第1張地圖+5）
            SPEED: 1,                  // 移動速度（與第1張相同）
            SIZE: 32,                  // 渲染尺寸
            EXPERIENCE: 5,            // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },
        SKELETON2: {
            NAME: "骷髏",
            HEALTH: 30,                // 基礎血量（比第1張地圖+10）
            DAMAGE: 20,                // 攻擊傷害（比第1張地圖+5）
            SPEED: 1.5,                // 移動速度（與第1張相同）
            SIZE: 32,                  // 渲染尺寸
            EXPERIENCE: 8,             // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },
        GHOST2: {
            NAME: "幽靈",
            HEALTH: 25,                // 基礎血量（比第1張地圖+10）
            DAMAGE: 25,                // 攻擊傷害（比第1張地圖+5）
            SPEED: 2,                  // 移動速度（與第1張相同）
            SIZE: 32,                  // 渲染尺寸
            EXPERIENCE: 10,            // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },

        // ========================================================================
        // 第3張地圖：宇宙 (desert) - 高級敵人
        // ========================================================================
        ZOMBIE3: {
            NAME: "殭屍",
            HEALTH: 50,               // 基礎血量（比第1張地圖+20）
            DAMAGE: 20,                // 攻擊傷害（比第1張地圖+10）
            SPEED: 1,                  // 移動速度（與第1張相同）
            SIZE: 32,                  // 渲染尺寸
            EXPERIENCE: 5,             // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },
        SKELETON3: {
            NAME: "骷髏",
            HEALTH: 40,                // 基礎血量（比第1張地圖+20）
            DAMAGE: 25,                // 攻擊傷害（比第1張地圖+10）
            SPEED: 1.5,                 // 移動速度（與第1張相同）
            SIZE: 32,                   // 渲染尺寸
            EXPERIENCE: 8,              // 擊殺經驗值
            COLLISION_RADIUS: 16       // 碰撞半徑
        },
        GHOST3: {
            NAME: "幽靈",
            HEALTH: 35,                // 基礎血量（比第1張地圖+20）
            DAMAGE: 30,                // 攻擊傷害（比第1張地圖+10）
            SPEED: 2,                   // 移動速度（與第1張相同）
            SIZE: 32,                   // 渲染尺寸
            EXPERIENCE: 10,             // 擊殺經驗值
            COLLISION_RADIUS: 16       // 碰撞半徑
        },

        // ========================================================================
        // 第4張地圖：花園 (garden) - 花精靈系列
        // ========================================================================
        ELF: {
            NAME: "花精靈",
            HEALTH: 60,                // 基礎血量（比第1張地圖+30）
            DAMAGE: 20,                // 攻擊傷害（比第1張地圖+10）
            SPEED: 1,                   // 移動速度
            SIZE: 50,                   // 渲染尺寸（實際圖片100x98，按比例縮放）
            EXPERIENCE: 5,              // 擊殺經驗值
            COLLISION_RADIUS: 16       // 碰撞半徑
        },
        ELF2: {
            NAME: "花精靈2",
            HEALTH: 50,                // 基礎血量（比第1張地圖+30）
            DAMAGE: 25,                // 攻擊傷害（比第1張地圖+10）
            SPEED: 1.5,                 // 移動速度
            SIZE: 50,                   // 渲染尺寸（實際圖片110x101，按比例縮放）
            EXPERIENCE: 8,              // 擊殺經驗值
            COLLISION_RADIUS: 16       // 碰撞半徑
        },
        ELF3: {
            NAME: "花精靈3",
            HEALTH: 45,                // 基礎血量（比第1張地圖+30）
            DAMAGE: 30,                // 攻擊傷害（比第1張地圖+10）
            SPEED: 2,                   // 移動速度
            SIZE: 50,                   // 渲染尺寸（實際圖片100x100，按比例縮放）
            EXPERIENCE: 10,             // 擊殺經驗值
            COLLISION_RADIUS: 16       // 碰撞半徑
        },
        // 第4張地圖專用：花園BOSS系列
        // 維護備註：基礎值與第3張地圖（宇宙）BOSS系列完全相同
        ELF_MINI_BOSS: {
            NAME: "花護衛",
            HEALTH: 600,               // 基礎血量（與MINI_BOSS相同）
            DAMAGE: 35,                // 攻擊傷害（+10）
            SPEED: 0.8,                // 移動速度（與MINI_BOSS相同）
            SIZE: 160,                  // 渲染尺寸（實際圖片200x194，按比例縮放）
            EXPERIENCE: 50,            // 擊殺經驗值（與MINI_BOSS相同）
            COLLISION_RADIUS: 80,      // 碰撞半徑（與MINI_BOSS相同）
            // 遠程攻擊參數（僅在困難模式及以上啟用）
            RANGED_ATTACK: {
                ENABLED: true,         // 是否啟用遠程攻擊
                RANGE: 250,            // 攻擊範圍（像素）
                COOLDOWN: 3500,        // 冷卻時間（毫秒）
                PROJECTILE_DAMAGE: 40, // 投射物傷害
                PROJECTILE_SPEED: 5,   // 投射物速度
                PROJECTILE_SIZE: 18,   // 投射物大小
                HOMING: true,          // 是否追蹤玩家
                TURN_RATE: 2.0         // 追蹤轉向速率（弧度/秒）
            }
        },
        ELF_BOSS: {
            NAME: "花女王",
            HEALTH: 5000,              // 基礎血量（與BOSS相同）
            DAMAGE: 50,                 // 攻擊傷害（+10）
            SPEED: 0.7,                 // 移動速度（與BOSS相同）
            SIZE: 300,                  // 渲染尺寸（實際圖片400x382，按比例縮放）
            EXPERIENCE: 500,            // 擊殺經驗值（與BOSS相同）
            COLLISION_RADIUS: 150,      // 碰撞半徑（與BOSS相同）
            // 遠程攻擊參數（僅在困難模式及以上啟用）
            RANGED_ATTACK: {
                ENABLED: true,          // 是否啟用遠程攻擊
                RANGE: 500,              // 攻擊範圍（像素）
                COOLDOWN: 2500,          // 冷卻時間（毫秒）
                PROJECTILE_DAMAGE: 60,   // 投射物傷害
                PROJECTILE_SPEED: 6,     // 投射物速度
                PROJECTILE_SIZE: 24,     // 投射物大小
                HOMING: true,            // 是否追蹤玩家
                TURN_RATE: 2.5           // 追蹤轉向速率（弧度/秒）
            }
        },

        // ========================================================================
        // 第5張地圖：路口 (intersection) - 人類系列
        // - 小怪基礎生命：相對第1張地圖 +40
        // - 小怪基礎傷害：相對第1張地圖 +15
        // - 小BOSS/大BOSS：基礎生命不變；基礎傷害 +20；投射物傷害 +10
        // - 圖片比例：human(69x100), human2(73x100), human3(64x100), human_mini_boss(169x200), humanboss(300x325)
        // ========================================================================
        // 小怪系列
        HUMAN1: {
            NAME: "人類1",
            HEALTH: 70,               // ZOMBIE(30) + 40
            DAMAGE: 25,               // ZOMBIE(10) + 15
            SPEED: 1,                 // 移動速度
            SIZE: 50,                 // 渲染高度（以高度為基準）
            WIDTH: 35,                // 50 * (69/100) ≈ 35
            HEIGHT: 50,
            EXPERIENCE: 5,            // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },
        HUMAN2: {
            NAME: "人類2",
            HEALTH: 60,               // SKELETON(20) + 40
            DAMAGE: 30,               // SKELETON(15) + 15
            SPEED: 1.5,               // 移動速度
            SIZE: 50,                 // 渲染高度（以高度為基準）
            WIDTH: 37,                // 50 * (73/100) ≈ 37
            HEIGHT: 50,
            EXPERIENCE: 8,            // 擊殺經驗值
            COLLISION_RADIUS: 16,     // 碰撞半徑
            // 遠程投擲（瓶子）：偵測範圍/冷卻時間與小BOSS火彈相同
            // 注意：實際投擲物為拋物線（BottleProjectile），不追蹤玩家
            RANGED_ATTACK: {
                ENABLED: true,
                RANGE: 250,            // 與 MINI_BOSS 相同
                COOLDOWN: 3500,        // 與 MINI_BOSS 相同
                PROJECTILE_DAMAGE: 15,
                PROJECTILE_SPEED: 5    // 與 MINI_BOSS 相同（用於估算飛行時間/彈道）
            }
        },
        HUMAN3: {
            NAME: "人類3",
            HEALTH: 55,               // GHOST(15) + 40
            DAMAGE: 35,               // GHOST(20) + 15
            SPEED: 2,                 // 移動速度
            SIZE: 50,                 // 渲染高度（以高度為基準）
            WIDTH: 32,                // 50 * (64/100) ≈ 32
            HEIGHT: 50,
            EXPERIENCE: 10,           // 擊殺經驗值
            COLLISION_RADIUS: 16      // 碰撞半徑
        },

        // BOSS系列
        HUMAN_MINI_BOSS: {
            NAME: "混混",
            HEALTH: 600,              // 基礎生命不變（同 MINI_BOSS）
            DAMAGE: 45,               // MINI_BOSS(25) + 20
            SPEED: 0.8,               // 移動速度
            SIZE: 160,                // 渲染高度（以高度為基準）
            WIDTH: 135,               // 160 * (169/200) ≈ 135
            HEIGHT: 160,
            EXPERIENCE: 50,           // 擊殺經驗值
            COLLISION_RADIUS: 80,     // 碰撞半徑
            RANGED_ATTACK: {
                ENABLED: true,          // 是否啟用遠程攻擊
                RANGE: 250,             // 攻擊範圍（像素）
                COOLDOWN: 3500,         // 冷卻時間（毫秒）
                PROJECTILE_DAMAGE: 50,  // MINI_BOSS(40) + 10
                PROJECTILE_SPEED: 5,    // 投射物速度
                PROJECTILE_SIZE: 18,    // 投射物大小
                HOMING: true,           // 是否追蹤玩家
                TURN_RATE: 2.0          // 追蹤轉向速率（弧度/秒）
            }
        },
        HUMAN_BOSS: {
            NAME: "資本家",
            HEALTH: 5000,             // 基礎生命不變（同 BOSS）
            DAMAGE: 60,               // BOSS(40) + 20
            SPEED: 0.7,               // 移動速度
            SIZE: 300,                // 渲染高度（以高度為基準）
            WIDTH: 277,               // 300 * (300/325) ≈ 277
            HEIGHT: 300,
            EXPERIENCE: 500,          // 擊殺經驗值
            COLLISION_RADIUS: 150,    // 碰撞半徑
            RANGED_ATTACK: {
                ENABLED: true,          // 是否啟用遠程攻擊
                RANGE: 500,             // 攻擊範圍（像素）
                COOLDOWN: 2500,         // 冷卻時間（毫秒）
                PROJECTILE_DAMAGE: 70,  // BOSS(60) + 10
                PROJECTILE_SPEED: 6,    // 投射物速度
                PROJECTILE_SIZE: 24,    // 投射物大小
                HOMING: true,           // 是否追蹤玩家
                TURN_RATE: 2.5          // 追蹤轉向速率（弧度/秒）
            }
        },

        // ========================================================================
        // 第6張地圖：支部 (branch) - 未知系列
        // 邏輯與花園地圖相同（障礙物/裝飾/尺寸）；難度僅困難/修羅
        // 小怪基礎傷害 100；小BOSS 150、火焰彈 200；大BOSS 200、火焰彈 250
        // 雪碧圖：unknown(2行4列6幀 750x720)、unknown_mini_boss(2行4列6幀 279x320)、unknownboss(1行4列4幀 223x320)
        // ========================================================================
        UNKNOWN1: {
            NAME: "未知1",
            HEALTH: 60,
            DAMAGE: 100,
            SPEED: 1,
            SIZE: 50,
            EXPERIENCE: 8,
            COLLISION_RADIUS: 16
        },
        UNKNOWN2: {
            NAME: "未知2",
            HEALTH: 50,
            DAMAGE: 100,
            SPEED: 1.5,
            // 高度改為 75（比未知1 大 50%）
            // 如果要再微調：改 HEIGHT，然後把 WIDTH 改成 Math.round(HEIGHT * 123 / 160)，SIZE 可跟 HEIGHT 接近
            SIZE: 75,
            WIDTH: 58,   // 75*(123/160) ≈ 58，比例 123x160
            HEIGHT: 75,
            EXPERIENCE: 10,
            COLLISION_RADIUS: 16
        },
        UNKNOWN3: {
            NAME: "未知3",
            HEALTH: 45,
            DAMAGE: 100,
            SPEED: 2,
            // 高度改為 90（比未知1 大 80%）
            // 如果要再微調：改 HEIGHT，然後把 WIDTH 改成 Math.round(HEIGHT * 212 / 300)，SIZE 可跟 HEIGHT 接近
            SIZE: 90,
            WIDTH: 64,   // 90*(212/300) ≈ 64，比例 212x300
            HEIGHT: 90,
            EXPERIENCE: 12,
            COLLISION_RADIUS: 16
        },
        UNKNOWN_MINI_BOSS: {
            NAME: "未知信號A",
            HEALTH: 600,
            DAMAGE: 150,
            SPEED: 0.8,
            SIZE: 160,
            WIDTH: 140,  // 279x320 以高度160縮放
            HEIGHT: 160,
            EXPERIENCE: 100,
            COLLISION_RADIUS: 80,
            RANGED_ATTACK: {
                ENABLED: true,
                RANGE: 250,
                COOLDOWN: 3500,
                PROJECTILE_DAMAGE: 200,
                PROJECTILE_SPEED: 5,
                PROJECTILE_SIZE: 18,
                HOMING: true,
                TURN_RATE: 2.0
            }
        },
        UNKNOWN_BOSS: {
            NAME: "未知信號S",
            HEALTH: 5000,
            DAMAGE: 200,
            SPEED: 0.7,
            SIZE: 300,
            WIDTH: 209,  // 223x320 以高度300縮放
            HEIGHT: 300,
            EXPERIENCE: 500,
            COLLISION_RADIUS: 150,
            RANGED_ATTACK: {
                ENABLED: true,
                RANGE: 500,
                COOLDOWN: 2500,
                PROJECTILE_DAMAGE: 250,
                PROJECTILE_SPEED: 6,
                PROJECTILE_SIZE: 24,
                HOMING: true,
                TURN_RATE: 2.5
            }
        },

        // ========================================================================
        // BOSS類敵人（通用）
        // 放在所有地圖段落之後，讓 CONFIG.ENEMIES 可依地圖順序往下閱讀
        // ========================================================================
        MINI_BOSS: {
            NAME: "小BOSS",
            HEALTH: 600,               // 基礎血量（實際血量由 CONFIG.TUNING 控制）
            DAMAGE: 25,                // 攻擊傷害
            SPEED: 0.8,                // 移動速度（較慢）
            SIZE: 160,                 // 渲染尺寸（較大）
            EXPERIENCE: 50,            // 擊殺經驗值
            COLLISION_RADIUS: 80,     // 碰撞半徑
            // 遠程攻擊參數（僅在困難模式及以上啟用）
            RANGED_ATTACK: {
                ENABLED: true,         // 是否啟用遠程攻擊
                RANGE: 250,            // 攻擊範圍（像素）
                COOLDOWN: 3500,        // 冷卻時間（毫秒）
                PROJECTILE_DAMAGE: 40, // 投射物傷害
                PROJECTILE_SPEED: 5,   // 投射物速度
                PROJECTILE_SIZE: 18,   // 投射物大小
                HOMING: true,          // 是否追蹤玩家
                TURN_RATE: 2.0         // 追蹤轉向速率（弧度/秒）
            }
        },
        BOSS: {
            NAME: "大BOSS",
            HEALTH: 5000,              // 基礎血量（實際血量由 CONFIG.TUNING 控制）
            DAMAGE: 40,                 // 攻擊傷害
            SPEED: 0.7,                 // 移動速度（最慢）
            SIZE: 300,                  // 渲染尺寸（最大）
            EXPERIENCE: 500,            // 擊殺經驗值（最高）
            COLLISION_RADIUS: 150,      // 碰撞半徑
            // 遠程攻擊參數（僅在困難模式及以上啟用）
            RANGED_ATTACK: {
                ENABLED: true,          // 是否啟用遠程攻擊
                RANGE: 500,              // 攻擊範圍（像素）
                COOLDOWN: 2500,          // 冷卻時間（毫秒）
                PROJECTILE_DAMAGE: 60,   // 投射物傷害
                PROJECTILE_SPEED: 6,     // 投射物速度
                PROJECTILE_SIZE: 24,     // 投射物大小
                HOMING: true,            // 是否追蹤玩家
                TURN_RATE: 2.5           // 追蹤轉向速率（弧度/秒）
            }
        }
    },

    // 經驗值設置
    EXPERIENCE: {
        SIZE: 16,
        VALUE: 5,
        LEVEL_UP_BASE: 80,
        LEVEL_UP_MULTIPLIER: 1.12,
        // 升級經驗曲線調整（避免後期指數爆炸）
        // - Lv1~SOFTCAP_LEVEL：沿用舊公式 LEVEL_UP_BASE * LEVEL_UP_MULTIPLIER^(level-1)
        // - Lv(SOFTCAP_LEVEL+1)+：改用較緩的增長（小倍率 + 線性補償），讓後期不會跨太誇張
        SOFTCAP_LEVEL: 20,
        // 目標：20波左右等級由 ~55 拉近到 ~70（降低 20+ 後期成長斜率）
        LEVEL_UP_MULTIPLIER_LATE: 1.055,
        LEVEL_UP_LINEAR_LATE: 0
    },

    // 波次設置
    WAVES: {
        DURATION: 60000, // 每波持續60秒
        MINI_BOSS_INTERVAL: 180000, // 每3分鐘出現小BOSS
        BOSS_WAVE: 20, // 第20波出現大BOSS（玩家可在20波時擊敗大BOSS獲勝）
        TOTAL_WAVES: 30,
        ENEMY_SPAWN_RATE: {
            INITIAL: 2000, // 初始每2秒生成一個敵人
            DECREASE_PER_WAVE: 100, // 每波減少100毫秒
            MINIMUM: 300 // 最低300毫秒，提升整體密度
        },
        // 每次生成的敵人數量隨波次增加
        SPAWN_COUNT: {
            // 敵人數量翻倍（基於原規則），單次生成量提高
            INITIAL: 3,
            INCREASE_PER_WAVE: 0.9, // 前期增幅加大
            MAXIMUM: 12,
            // 第5波後提升增幅與上限（5~30波）
            INCREASE_PER_WAVE_LATE: 1.5,
            MAXIMUM_LATE: 28
        },
        // 敵人血量隨波次的倍率（每波在基礎上乘以此倍率）
        HEALTH_MULTIPLIER_PER_WAVE: 1.05,
        HEALTH_MULTIPLIER_PER_WAVE_LATE: 1.1,
        ENEMY_TYPES: [
            { WAVE: 1, TYPE: "ZOMBIE" },
            { WAVE: 2, TYPE: "SKELETON" },
            { WAVE: 4, TYPE: "GHOST" }
        ]
    },

    // ============================================================================
    // 生存模式敵人血量配置（依地圖、難度、波次）
    // ============================================================================
    // 說明：
    // 1. 所有敵人的基礎屬性（傷害、速度、尺寸等）保持不變
    // 2. 僅調整血量部分，按照簡單(EASY)、困難(HARD)、修羅(ASURA)的方式
    // 3. 小怪血量：第1波使用基礎值，第30波達到最大值，中間按波次遞增
    // 4. 小BOSS血量：第1波使用起始值，第30波達到結束值，中間按波次遞增
    // 5. 大BOSS血量：僅在第30波出現，使用固定值
    // ============================================================================
    TUNING: {
        // 普通小怪血量配置（依地圖與難度）
        // 格式：{ baseHealth: 基礎血量, maxHealthWave30: 第30波最大血量 }
        // 注意：基礎血量會根據地圖自動調整（第1張+0，第2張+10，第3張+20）
        ENEMY_HEALTH: {
            // 第一張地圖：廁所 (city)
            city: {
                // 簡單模式：小怪基礎值~335（第1波基礎值，第30波335）
                EASY: {
                    baseHealth: 0,        // 基礎值加成（第1張地圖為0）
                    maxHealthWave30: 335  // 第30波最大血量
                },
                // 困難模式：小怪(基礎值+10)~5203（第1波基礎值+10，第30波5203）
                HARD: {
                    baseHealth: 10,        // 基礎值加成（基礎值+10）
                    maxHealthWave30: 5203 // 第30波最大血量
                }
            },
            // 第二張地圖：草原 (forest)
            forest: {
                // 簡單模式：小怪(基礎值+10)~1000（第1波基礎值+10，第30波1000）
                EASY: {
                    baseHealth: 10,        // 基礎值加成（基礎值+10）
                    maxHealthWave30: 1000 // 第30波最大血量
                },
                // 困難模式：小怪(基礎值+20)~8000（第1波基礎值+20，第30波8000）
                HARD: {
                    baseHealth: 20,        // 基礎值加成（基礎值+20）
                    maxHealthWave30: 8000 // 第30波最大血量
                }
            },
            // 第三張地圖：宇宙 (desert)
            desert: {
                // 困難模式：小怪(基礎值+15)~10000（第1波基礎值+15，第30波10000）
                HARD: {
                    baseHealth: 15,         // 基礎值加成（基礎值+15）
                    maxHealthWave30: 10000  // 第30波最大血量
                },
                // 修羅模式：小怪(基礎值+20)~12000（第1波基礎值+20，第30波12000）
                ASURA: {
                    baseHealth: 20,         // 基礎值加成（基礎值+20）
                    maxHealthWave30: 12000 // 第30波最大血量
                }
            },
            // 第四張地圖：花園 (garden)
            garden: {
                // 簡單模式：花精靈基礎值~10000（第1波基礎值，第30波10000）
                EASY: {
                    baseHealth: 15,          // 基礎值加成（基礎值+15）
                    maxHealthWave30: 10000  // 第30波最大血量
                },
                // 困難模式：花精靈(基礎值+50)~15000（第1波基礎值+50，第30波15000）
                HARD: {
                    baseHealth: 50,         // 基礎值加成（基礎值+50）
                    maxHealthWave30: 15000  // 第30波最大血量
                }
            }
            ,
            // 第五張地圖：路口 (intersection)
            intersection: {
                // 1~30波 EASY：小怪(基礎值+20)~12000
                EASY: {
                    baseHealth: 20,
                    maxHealthWave30: 12000
                },
                // 1~30波 HARD：小怪(基礎值+80)~18000
                HARD: {
                    baseHealth: 80,
                    maxHealthWave30: 18000
                }
            },
            // 第六張地圖：支部 (branch) - 僅困難/修羅，與宇宙難度選擇一致
            branch: {
                HARD: {
                    baseHealth: 3000,
                    maxHealthWave30: 500000
                },
                ASURA: {
                    baseHealth: 4000,
                    maxHealthWave30: 650000
                }
            }
        },

        // 小BOSS血量配置（依地圖與難度）
        // 格式：{ startWave1: 第1波血量, endWave30: 第30波血量 }
        MINI_BOSS: {
            // 第一張地圖：廁所 (city)
            city: {
                // 簡單模式：小BOSS基礎值~6716（第1波基礎值，第30波6716）
                EASY: {
                    startWave1: 600,      // 第1波血量（使用基礎值600）
                    endWave30: 6716        // 第30波血量
                },
                // 困難模式：小BOSS 1000-20000（第1波1000，第30波20000）
                HARD: {
                    startWave1: 1000,      // 第1波血量
                    endWave30: 20000       // 第30波血量
                }
            },
            // 第二張地圖：草原 (forest)
            forest: {
                // 簡單模式：小BOSS 1000~10000（第1波1000，第30波10000）
                EASY: {
                    startWave1: 1000,      // 第1波血量
                    endWave30: 10000       // 第30波血量
                },
                // 困難模式：小BOSS 2000-40000（第1波2000，第30波40000）
                HARD: {
                    startWave1: 2000,      // 第1波血量
                    endWave30: 40000       // 第30波血量
                }
            },
            // 第三張地圖：宇宙 (desert)
            desert: {
                // 困難模式：小BOSS 3000~60000（第1波3000，第30波60000）
                HARD: {
                    startWave1: 3000,      // 第1波血量
                    endWave30: 60000       // 第30波血量
                },
                // 修羅模式：小BOSS 5000-100000（第1波5000，第30波100000）
                ASURA: {
                    startWave1: 5000,      // 第1波血量
                    endWave30: 100000       // 第30波血量
                }
            },
            // 第四張地圖：花園 (garden)
            garden: {
                // 簡單模式：花護衛小BOSS 3000-50000（第1波3000，第30波50000，提升以確保明顯高於普通小怪）
                EASY: {
                    startWave1: 3000,      // 第1波血量（提升起始值，確保前期就高於普通小怪）
                    endWave30: 50000       // 第30波血量（提升結束值，確保後期明顯高於普通小怪）
                },
                // 困難模式：花護衛小BOSS 5000-300000（第1波5000，第30波300000，提升以確保明顯高於普通小怪）
                HARD: {
                    startWave1: 5000,      // 第1波血量（提升起始值，確保前期就高於普通小怪）
                    endWave30: 300000      // 第30波血量（提升結束值，確保後期明顯高於普通小怪）
                }
            }
            ,
            // 第五張地圖：路口 (intersection)
            intersection: {
                // 1~30波 EASY：小BOSS 5000~100000
                EASY: {
                    startWave1: 5000,
                    endWave30: 100000
                },
                // 1~30波 HARD：小BOSS 5000~300000
                HARD: {
                    startWave1: 5000,
                    endWave30: 300000
                }
            },
            // 第六張地圖：支部 (branch)
            branch: {
                HARD: {
                    startWave1: 50000,
                    endWave30: 1000000
                },
                ASURA: {
                    startWave1: 70000,
                    endWave30: 1700000
                }
            }
        },

        // 大BOSS血量配置（依地圖與難度）
        // 格式：{ wave20: 第20波血量 }
        // 注意：大BOSS僅在第20波出現（原為第30波，已縮短為20波）
        BOSS: {
            // 第一張地圖：廁所 (city)
            city: {
                // 簡單模式：使用基礎值（不調整）
                // EASY: 不設置，使用基礎值5000
                // 困難模式：大BOSS 50000
                HARD: {
                    wave20: 50000         // 第20波血量
                }
            },
            // 第二張地圖：草原 (forest)
            forest: {
                // 簡單模式：大BOSS 35000
                EASY: {
                    wave20: 35000        // 第20波血量
                },
                // 困難模式：大BOSS 100000
                HARD: {
                    wave20: 100000         // 第20波血量
                }
            },
            // 第三張地圖：宇宙 (desert)
            desert: {
                // 困難模式：大BOSS 120000
                HARD: {
                    wave20: 120000         // 第20波血量
                },
                // 修羅模式：大BOSS 150000
                ASURA: {
                    wave20: 150000        // 第20波血量
                }
            },
            // 第四張地圖：花園 (garden)
            garden: {
                // 簡單模式：花女王大BOSS 150000
                EASY: {
                    wave20: 150000         // 第20波血量
                },
                // 困難模式：花女王大BOSS 600000
                HARD: {
                    wave20: 600000        // 第20波血量
                }
            }
            ,
            // 第五張地圖：路口 (intersection)
            intersection: {
                // 1~30波 EASY：大BOSS 200000（實際只在第20波生成）
                EASY: {
                    wave20: 200000
                },
                // 1~30波 HARD：大BOSS 800000（實際只在第20波生成）
                HARD: {
                    wave20: 800000
                }
            },
            // 第六張地圖：支部 (branch)
            branch: {
                HARD: {
                    wave20: 3500000
                },
                ASURA: {
                    wave20: 5000000
                }
            }
        }
    },

    // 優化設置
    OPTIMIZATION: {
        MAX_ENEMIES: 550, // 最大敵人數量，提高密度
        MAX_PROJECTILES: 1200, // 最大投射物數量
        MAX_EXPERIENCE_ORBS: 600, // 最大經驗球數量
        ORB_PULSE_DISABLE_THRESHOLD: 100, // 經驗球超過此數量關閉呼吸閃爍
        CLEANUP_INTERVAL: 1000 // 清理間隔（毫秒）
    },

    // 彈幕系統（骨架開關）：預設關閉，不影響現有遊戲
    BULLET_SYSTEM: {
        ENABLED: true
    }
};
