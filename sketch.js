/**
 * sketch.js
 * 《星際生態守護者：太陽系與地球救援大作戰》
 * 使用 p5.js 圖片精靈 (2D Sprite Sheets) 製作之國小高年級自然科學教學遊戲
 */

const WORLD_W = 1600;
const WORLD_H = 900;
const PATH_Y_MIN = 695;
const PATH_Y_MAX = 785;

// ===== 遊戲場景列舉（共 5 個場景，支援淡入淡出轉場）=====
const SCENES = {
  TITLE: "TITLE",
  INTRO: "INTRO",
  PLAY: "PLAY",
  VICTORY: "VICTORY",
  DEFEAT: "DEFEAT",
};

// ===== 素材與題庫變數 =====
let bgWorldImg;
let spritePlayer, spriteNpc1, spriteNpc2, spriteNpc3, spriteBobo, spriteCrystals;
let questionTable;
let allQuestions = [];

// ===== 場景與轉場狀態 =====
let currentScene = SCENES.TITLE;
let transition = {
  active: false,
  alpha: 0,
  phase: "in", // "in" -> fade to black, "out" -> fade back
  targetScene: null,
  onMidpoint: null,
};

// ===== 鏡頭與特效 =====
let cameraX = 0;
let worldScale = 1;
let worldOffsetY = 0;
let screenShakeTimer = 0;
let flashOverlay = { color: null, alpha: 0 };
let particles = [];
let stars = [];
let fireflies = [];
let clouds = [];

// ===== 遊戲核心數據 =====
let gameState = {
  score: 0,
  shields: 3,
  maxShields: 3,
  combo: 0,
  answeredCount: 0,
  correctCount: 0,
  crystals: [false, false, false],
  wrongLog: [],
  quizActive: false,
  activeNpc: null,
  currentQIndex: 0, // 0 or 1 (每個提問者 2 題)
  hintUsedForCurrentQ: false,
  questionAnswered: false,
  boboCelebrateTimer: 0,
  playerCheerTimer: 0,
  bannerTimer: 0,
};

// ===== 玩家、提問者與提示角色實體 =====
let player = {
  x: 175,
  y: 745,
  vx: 0,
  vy: 0,
  speed: 6.2,
  facing: 1, // 1 = right, -1 = left
  isMoving: false,
  targetX: null,
  targetY: null,
  walkTimer: 0,
};

let bobo = {
  x: 75,
  y: 660,
  hintActive: false,
  hintTimer: 0,
};

let npcs = [];

// ===== 開場劇本（4 幕對話）=====
const INTRO_SCRIPT = [
  {
    speaker: "星際生態警報系統",
    sprite: "assets/sprite_crystals.png",
    spriteCols: 3,
    frame: 0,
    text: "【緊急警報！】連結太陽系觀測站與地球生態系的「星際生態方舟」發生能量失衡，三顆生態能量晶核已經暫時休眠！",
  },
  {
    speaker: "探險員·小星（玩家）",
    sprite: "assets/sprite_player.png",
    spriteCols: 4,
    frame: 0,
    text: "別擔心！我這就出發沿著星際探索步道前進，依序拜訪天文長老「星瞳」、水文精靈「露比」與森林守衛「奧克」，重新啟動三顆晶核！",
  },
  {
    speaker: "智慧貓頭鷹機器人·波波（提示夥伴）",
    sprite: "assets/sprite_helper_bobo.png",
    spriteCols: 4,
    frame: 3,
    text: "咕嚕咕嚕～小星，我會一直飛在你身邊陪你冒險！每位守護者都會從自然科學題庫抽出 2 道題目考驗你。如果遇到不確定的題目，隨時按「H」或點我呼叫提示喔！",
  },
  {
    speaker: "天文長老·星瞳",
    sprite: "assets/sprite_npc1_astro.png",
    spriteCols: 4,
    frame: 2,
    text: "勇敢的小小科學家，我們三位守護者已經在步道前方等候多時。注意保護你的 3 顆生態護盾 ❤️，現在就出發吧！",
  },
];
let introIndex = 0;

// ===== 觸控與初始化狀態 =====
let touchInput = { left: false, right: false };
let p5Ready = false;
let uiBound = false;

// 離線雙擊 index.html (file://) 時的題庫備援（與 data/questions.csv 完全同步；於 http/https 環境會優先讀取 data/questions.csv）
const FALLBACK_QUESTIONS_CSV = `id,npc_id,npc_name,topic,question,option_a,option_b,option_c,option_d,answer,hint,explanation
Q01,1,天文長老·星瞳,太陽系與宇宙,太陽系八大行星中，距離太陽最近的行星是哪一顆？,金星,水星,火星,地球,B,想想八大行星從內到外的口訣：「水金地火木土天海」，排在第一個的就是它！,水星是距離太陽最近的行星，也是八大行星中體積最小的一顆。
Q02,1,天文長老·星瞳,太陽系與宇宙,地球會出現「白天與黑夜」交替的現象，主要是因為什麼原因？,地球繞著太陽公轉,月球繞著地球公轉,地球本身不斷自轉,太陽繞著地球旋轉,C,想像拿著手電筒照一顆旋轉的地球儀，同一顆球轉一圈就會交替被照亮喔！,地球由西向東自轉一圈約需 24 小時，面向太陽的一面是白天，背向太陽的一面是黑夜。
Q03,1,天文長老·星瞳,太陽系與宇宙,太陽系中體積最大、且表面有著名「大紅斑」風暴的行星是哪一顆？,土星,木星,天王星,海王星,B,它是一顆巨大的氣態行星，排在火星的後面、土星的前面，名字和「樹木」有關喔！,木星是太陽系體積與質量最大的行星，其表面著名的「大紅斑」是一個持續數百年的巨型氣旋風暴。
Q04,1,天文長老·星瞳,太陽系與宇宙,我們在地球上會看到四季變化（春夏秋冬），主要是因為地球公轉加上哪個關鍵因素？,地球地軸有傾斜約 23.5 度,月球引力忽大忽小,太陽有時變大有時變小,地球雲層厚度的改變,A,如果地球直直站著轉，陽光直射的地方就不會南北移動了，是因為地球「歪著頭」繞太陽轉喔！,地球自轉軸傾斜約 23.5 度，加上繞太陽公轉，使太陽直射地球的緯度隨時間改變，進而形成四季。
Q05,1,天文長老·星瞳,太陽系與宇宙,月相從「新月」變化到「滿月」再回到「新月」，大約需要幾天？,7 天,15 天,29.5 天,365 天,C,農曆的「一個月」就是根據月亮圓缺週期來訂的，大約接近 30 天喔！,月球繞地球公轉與月相變化週期（朔望月）約為 29.5 天，這也是農曆月份的由來。
Q06,1,天文長老·星瞳,太陽系與宇宙,哪一顆行星因為表面富含氧化鐵，看起來呈現橘紅色，而被稱為「紅色星球」？,水星,金星,火星,土星,C,鐵生鏽的時候會呈現紅褐色，這顆星球的名字聽起來跟「火焰」有關！,火星地表覆蓋大量氧化鐵（鐵鏽成分），因此呈現顯眼的紅褐色，是人類太空探測的重要目標。
Q07,2,水文精靈·露比,大氣氣候與水循環,在大自然的水循環中，海洋和湖泊的水受到太陽照射變成水蒸氣升到空中，這個過程稱為什麼？,凝結,蒸發,降水,滲透,B,想想看把濕衣服曬在太陽下，水分慢慢「消失」跑到空氣裡，這個現象叫什麼？,太陽熱能使液態水轉變為氣態水蒸氣進入大氣層，這個過程稱為「蒸發」。
Q08,2,水文精靈·露比,大氣氣候與水循環,空氣中的水蒸氣上升到高空遇冷，變成小水滴或小冰晶聚集形成雲，這個過程稱為什麼？,蒸發,凝結,融化,昇華,B,就像冰飲料杯外壁會冒出小水珠一樣，水蒸氣遇冷變回小水滴就叫做「凝」什麼呢？,水蒸氣在高空冷卻後會「凝結」成微小的水滴或冰晶，大量聚集便成為我們看到的雲。
Q09,2,水文精靈·露比,大氣氣候與水循環,近年來地球平均氣溫逐漸升高（全球暖化），最主要與人類大量排放哪一種氣體有關？,氧氣,氮氣,二氧化碳,氦氣,C,燃燒煤、石油等化石燃料會產生大量的溫室氣體，植物行光合作用時會吸收它喔！,二氧化碳是主要的溫室氣體之一，過量排放會使大氣留住過多熱量，造成全球暖化與極端氣候。
Q10,2,水文精靈·露比,大氣氣候與水循環,地球表面約有 70% 被水覆蓋，但其中適合人類直接利用的淡水資源佔全部水量的比例大約是多少？,約 50%,約 25%,不到 3%,約 70%,C,地球上絕大部分的水都是又鹹又不能直接喝的海水，淡水其實非常稀少珍貴喔！,地球上的水有約 97% 是海水，淡水僅佔不到 3%，且多數封存在冰川與深層地下水，因此必須珍惜水資源。
Q11,2,水文精靈·露比,大氣氣候與水循環,台灣夏秋兩季常有颱風侵襲，颱風形成最需要哪一種環境條件？,乾燥寒冷的沙漠空氣,溫暖的熱帶海面與充足水氣,高山上的冰雪融水,強烈地震引起的海浪,B,颱風就像一台靠「熱量和水氣」發電的超級引擎，通常誕生在溫暖的赤道附近洋面喔！,颱風通常在海溫高於 26.5°C 的熱帶洋面形成，溫暖海水蒸發提供龐大的水氣與潛熱能量。
Q12,2,水文精靈·露比,大氣氣候與水循環,在天氣預報中，如果看到「高氣壓」中心籠罩台灣附近，通常代表當地天氣會偏向如何？,晴朗穩定,豪雨成災,暴風雪,雷電交加,A,高氣壓中心空氣是「往下沉」的，下沉氣流不容易形成雲雨，所以天氣通常很好喔！,高氣壓區因空氣下沉增溫，不易凝結成雲，因此通常帶來晴朗、乾燥且穩定的天氣。
Q13,3,森林守衛·奧克,生態保育與永續能源,在自然界的食物鏈中，綠色植物能透過光合作用自己製造養分，它們扮演的角色稱為什麼？,消費者,分解者,生產者,掠食者,C,植物自己動手「生產」食物養活整個生態系，是最基礎的能量來源喔！,綠色植物能利用陽光、水與二氧化碳進行光合作用製造有機養分，是生態系中的「生產者」。
Q14,3,森林守衛·奧克,生態保育與永續能源,下列哪一種發電方式屬於「再生能源」，較不會消耗有限資源且碳排放量低？,燃煤發電,燃氣發電,太陽能與風力發電,燃油發電,C,再生能源是指在大自然中會源源不絕補充的能量，像是陽光、風力與水力！,太陽能、風力、水力與地熱皆屬於再生能源，能持續再生並大幅減少溫室氣體排放。
Q15,3,森林守衛·奧克,生態保育與永續能源,為了減少垃圾量與保護海洋生物，在環保 3R 原則中，最優先且最有效的方法是什麼？,大量購買再丟棄,源頭減量（Reduce）與自備環保餐具,把垃圾埋進沙灘,全部改成塑膠袋包裝,B,在「減量 Reduce、重複使用 Reuse、回收 Recycle」中，從一開始就不製造垃圾是最棒的！,減少一次性用品（源頭減量 Reduce）能從根本減少資源浪費與塑膠進入海洋的風險。
Q16,3,森林守衛·奧克,生態保育與永續能源,如果森林裡的黴菌和細菌（分解者）全部消失了，生態系最可能會發生什麼情況？,枯枝落葉與動物遺體堆積，養分無法回歸土壤,所有動物會立刻長出翅膀,太陽會停止發光,海水會全部變成淡水,A,分解者就像大自然的「清道夫與營養回收師」，沒有它們，枯葉和遺體就無法變成肥料回到土裡喔！,分解者負責分解動植物遺體，將養分歸還給土壤供植物吸收，是維持物質循環不可或缺的角色。
Q17,3,森林守衛·奧克,生態保育與永續能源,下列哪一個日常習慣最能落實「節能減碳」，幫助守護地球生態？,冷氣開 18 度再蓋厚棉被,出門多搭乘大眾運輸或騎腳踏車，隨手關燈,電器不用時全天候開機待機,每次購物都拿取多個免費塑膠袋,B,想想看哪一個行為最省電、減少汽機車排氣，而且小朋友每天都能輕鬆做到！,搭乘大眾運輸、步行或騎單車，並養成隨手關燈拔插頭的習慣，能有效減少能源消耗與碳排放。
Q18,3,森林守衛·奧克,生態保育與永續能源,外來入侵種（例如福壽螺、綠鬣蜥）若被隨意放生到野外，為什麼會威脅本土生態？,牠們會幫忙種植台灣原生樹,缺乏天敵而大量繁殖，排擠原生生物生存空間,牠們會讓天氣變涼爽,牠們能淨化所有河川,B,外來種來到新環境如果沒有「天敵」制衡，就會搶走本土動植物的食物和家園喔！,外來入侵種常因適應力強且缺乏自然天敵而大量繁衍，造成農損並威脅台灣原生種的棲地與生存。`;

// 相容 file://（直接雙擊開啟）與 http/https（GitHub Pages）的圖片載入器
function loadSafeImage(src, onLoaded) {
  if (window.location.protocol === "file:") {
    const img = new Image();
    img.onload = () => onLoaded(img);
    img.src = src;
  } else {
    loadImage(
      src,
      (p5Img) => onLoaded(p5Img),
      () => {
        const img = new Image();
        img.onload = () => onLoaded(img);
        img.src = src;
      }
    );
  }
}

function loadAllAssetsAndData() {
  loadSafeImage("assets/bg_world.jpg", (img) => (bgWorldImg = img));
  loadSafeImage("assets/sprite_player.png", (img) => (spritePlayer = img));
  loadSafeImage("assets/sprite_npc1_astro.png", (img) => (spriteNpc1 = img));
  loadSafeImage("assets/sprite_npc2_hydro.png", (img) => (spriteNpc2 = img));
  loadSafeImage("assets/sprite_npc3_forest.png", (img) => (spriteNpc3 = img));
  loadSafeImage("assets/sprite_helper_bobo.png", (img) => (spriteBobo = img));
  loadSafeImage("assets/sprite_crystals.png", (img) => (spriteCrystals = img));

  // 先載入內建同步題庫，確保點擊「開始冒險」瞬間就有題目；在 http/https 環境下自動以 data/questions.csv 覆蓋同步
  parseQuestionsFromCSVText(FALLBACK_QUESTIONS_CSV);
  initNpcs();

  if (window.location.protocol !== "file:") {
    loadTable(
      "data/questions.csv",
      "csv",
      "header",
      (tbl) => {
        questionTable = tbl;
        parseQuestionsFromCSV();
        if (currentScene === SCENES.TITLE || currentScene === SCENES.INTRO) {
          initNpcs();
        }
      },
      () => {
        // 保留備援題庫
      }
    );
  }
}

// =========================================================
// p5.js 生命週期：setup / draw / windowResized
// =========================================================
function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("canvas-holder");
  imageMode(CORNER);
  textFont("Noto Sans TC");

  p5Ready = true;
  initAmbientWorld();
  loadAllAssetsAndData();
  bindUIEvents();
  updateResponsiveLayout();
  applySceneOverlays(currentScene);
}

// 即使 p5 尚未完成初始化，也在 DOM 載入完成瞬間立刻綁定所有按鈕事件
document.addEventListener("DOMContentLoaded", () => {
  bindUIEvents();
});

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  updateResponsiveLayout();
}

function updateResponsiveLayout() {
  const w = typeof width === "number" && width > 0 ? width : window.innerWidth;
  const h = typeof height === "number" && height > 0 ? height : window.innerHeight;
  // 確保背景填滿視窗，窄螢幕時啟用平滑橫向捲動鏡頭
  const scaleH = h / WORLD_H;
  const scaleW = w / WORLD_W;
  worldScale = Math.max(scaleH, scaleW);
  // 若為超高直式手機畫面，稍微限制縮放以避免角色過大裁切
  if (w < 700 && h > w * 1.25) {
    worldScale = Math.max(scaleH * 0.92, w / 920);
  }
  const scaledH = WORLD_H * worldScale;
  worldOffsetY = (h - scaledH) * 0.5;
  if (worldOffsetY > 0) worldOffsetY = 0;

  // 在觸控裝置或窄螢幕顯示虛擬方向控制
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0 || w <= 900;
  const touchEl = document.getElementById("touch-controls");
  if (touchEl) {
    if (currentScene === SCENES.PLAY && !gameState.quizActive && isTouch) {
      touchEl.classList.remove("hidden");
    } else {
      touchEl.classList.add("hidden");
    }
  }
}

// =========================================================
// 解析 data/questions.csv 題庫
// =========================================================
function parseQuestionsFromCSVText(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 1) return;
  const parsed = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length < 12) continue;
    parsed.push({
      id: cols[0].trim(),
      npcId: parseInt(cols[1].trim(), 10),
      npcName: cols[2].trim(),
      topic: cols[3].trim(),
      question: cols[4].trim(),
      options: {
        A: cols[5].trim(),
        B: cols[6].trim(),
        C: cols[7].trim(),
        D: cols[8].trim(),
      },
      answer: cols[9].trim().toUpperCase(),
      hint: cols[10].trim(),
      explanation: cols.slice(11).join(",").trim(),
    });
  }
  if (parsed.length > 0) {
    allQuestions = parsed;
  }
}

function parseQuestionsFromCSV() {
  if (!questionTable || questionTable.getRowCount() === 0) {
    return;
  }
  allQuestions = [];
  for (let r = 0; r < questionTable.getRowCount(); r++) {
    const row = questionTable.getRow(r);
    allQuestions.push({
      id: row.getString("id").trim(),
      npcId: int(row.getString("npc_id").trim()),
      npcName: row.getString("npc_name").trim(),
      topic: row.getString("topic").trim(),
      question: row.getString("question").trim(),
      options: {
        A: row.getString("option_a").trim(),
        B: row.getString("option_b").trim(),
        C: row.getString("option_c").trim(),
        D: row.getString("option_d").trim(),
      },
      answer: row.getString("answer").trim().toUpperCase(),
      hint: row.getString("hint").trim(),
      explanation: row.getString("explanation").trim(),
    });
  }
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function initNpcs() {
  const configs = [
    {
      id: 1,
      name: "天文長老·星瞳",
      roleLabel: "提問者 1",
      topic: "太陽系與宇宙",
      zoneName: "星空觀測台",
      x: 410,
      y: 705,
      sprite: spriteNpc1,
      spritePath: "assets/sprite_npc1_astro.png",
      color: [255, 212, 77],
      greeting: "歡迎來到星空觀測台！讓我用 2 道太陽系奧秘考驗你，解開星辰晶核的力量吧！",
      clearedMsg: "太棒了！星辰晶核已經恢復光芒，快去水文灣找露比吧！",
    },
    {
      id: 2,
      name: "水文精靈·露比",
      roleLabel: "提問者 2",
      topic: "大氣氣候與水循環",
      zoneName: "湛藍水文灣",
      x: 860,
      y: 715,
      sprite: spriteNpc2,
      spritePath: "assets/sprite_npc2_hydro.png",
      color: [94, 230, 255],
      greeting: "嗨小星！海風與雲朵正等著你呢，答對這 2 道大氣與水資源謎題，就能喚醒海洋晶核喔！",
      clearedMsg: "水循環能量穩定了！最後一顆晶核在右側森林的奧克那裡喔！",
    },
    {
      id: 3,
      name: "森林守衛·奧克",
      roleLabel: "提問者 3",
      topic: "生態保育與永續能源",
      zoneName: "永續森林谷",
      x: 1320,
      y: 708,
      sprite: spriteNpc3,
      spritePath: "assets/sprite_npc3_forest.png",
      color: [96, 228, 128],
      greeting: "小星你終於來了！通過這最後 2 道生態保育與綠能試煉，就能修復整個星際生態方舟！",
      clearedMsg: "森林與綠能重新綻放生機！你真是太優秀的自然守護者！",
    },
  ];

  npcs = configs.map((cfg) => {
    const pool = allQuestions.filter((q) => q.npcId === cfg.id);
    const picked = shuffleArray(pool).slice(0, 2); // 每位提問者隨機抽 2 題
    return {
      ...cfg,
      questions: picked,
      completed: false,
      inRange: false,
      triggerCooldown: 0,
      celebrateTimer: 0,
      crystalIndex: cfg.id - 1,
    };
  });
}

function initAmbientWorld() {
  stars = [];
  for (let i = 0; i < 42; i++) {
    stars.push({
      x: random(20, 620),
      y: random(20, 320),
      size: random(2, 5.5),
      phase: random(TWO_PI),
      speed: random(0.03, 0.08),
    });
  }
  fireflies = [];
  for (let i = 0; i < 24; i++) {
    fireflies.push({
      x: random(1040, 1560),
      y: random(380, 760),
      r: random(3, 6),
      phase: random(TWO_PI),
      vx: random(-0.4, 0.4),
      vy: random(-0.3, 0.3),
    });
  }
  clouds = [
    { x: 520, y: 120, scale: 1.0, speed: 0.18 },
    { x: 960, y: 95, scale: 0.85, speed: 0.14 },
    { x: 1320, y: 140, scale: 0.75, speed: 0.12 },
  ];
}

function resetNewGame() {
  gameState = {
    score: 0,
    shields: 3,
    maxShields: 3,
    combo: 0,
    answeredCount: 0,
    correctCount: 0,
    crystals: [false, false, false],
    wrongLog: [],
    quizActive: false,
    activeNpc: null,
    currentQIndex: 0,
    hintUsedForCurrentQ: false,
    questionAnswered: false,
    boboCelebrateTimer: 0,
    playerCheerTimer: 0,
    bannerTimer: 0,
  };
  player.x = 175;
  player.y = 745;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.targetX = null;
  player.targetY = null;
  bobo.x = 75;
  bobo.y = 655;
  bobo.hintActive = false;
  bobo.hintTimer = 0;
  particles = [];
  initNpcs(); // 重新隨機抽題！
  updateHUD();
}

// =========================================================
// 主繪圖迴圈 draw()
// =========================================================
function draw() {
  background(18, 24, 52);

  // 畫面震動（答錯回饋）
  let shakeX = 0;
  let shakeY = 0;
  if (screenShakeTimer > 0) {
    screenShakeTimer--;
    const mag = map(screenShakeTimer, 0, 22, 0, 10);
    shakeX = random(-mag, mag);
    shakeY = random(-mag, mag);
  }

  push();
  translate(shakeX, shakeY);

  if (currentScene === SCENES.TITLE) {
    drawTitleScene();
  } else if (currentScene === SCENES.INTRO) {
    drawIntroScene();
  } else if (currentScene === SCENES.PLAY) {
    updatePlayScene();
    drawPlayScene();
  } else if (currentScene === SCENES.VICTORY) {
    drawEndingScene(true);
  } else if (currentScene === SCENES.DEFEAT) {
    drawEndingScene(false);
  }

  pop();

  // 全畫面閃光回饋（答對綠光 / 答錯紅光）
  if (flashOverlay.alpha > 0 && flashOverlay.color) {
    noStroke();
    fill(flashOverlay.color[0], flashOverlay.color[1], flashOverlay.color[2], flashOverlay.alpha);
    rect(0, 0, width, height);
    flashOverlay.alpha = max(0, flashOverlay.alpha - 9);
  }

  // 場景淡入淡出轉場
  updateAndDrawTransition();
}

// =========================================================
// 通用繪圖輔助：世界背景、環境動畫、精靈圖切片繪製
// =========================================================
function drawWorldBackdrop(camX) {
  push();
  translate(-camX * worldScale, worldOffsetY);
  scale(worldScale);

  // 繪製全景手繪背景（同時相容 p5.Image 與原生 HTMLImageElement）
  if (bgWorldImg) {
    if (bgWorldImg instanceof HTMLImageElement) {
      if (bgWorldImg.complete && bgWorldImg.naturalWidth > 0) {
        drawingContext.drawImage(bgWorldImg, 0, 0, WORLD_W, WORLD_H);
      }
    } else if (bgWorldImg.width > 0) {
      image(bgWorldImg, 0, 0, WORLD_W, WORLD_H);
    }
  }

  // 天文台閃爍星點
  noStroke();
  for (const s of stars) {
    const a = 120 + 135 * sin(frameCount * s.speed + s.phase);
    fill(255, 248, 200, a);
    circle(s.x, s.y, s.size);
  }

  // 緩慢飄動的軟雲
  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > WORLD_W + 140) c.x = 420;
    fill(255, 255, 255, 45);
    ellipse(c.x, c.y, 120 * c.scale, 38 * c.scale);
    ellipse(c.x + 35 * c.scale, c.y - 10 * c.scale, 80 * c.scale, 34 * c.scale);
  }

  // 永續森林谷螢火蟲光點
  for (const f of fireflies) {
    f.x += f.vx + sin(frameCount * 0.03 + f.phase) * 0.35;
    f.y += f.vy + cos(frameCount * 0.04 + f.phase) * 0.3;
    if (f.x < 1030) f.x = 1550;
    if (f.x > 1570) f.x = 1040;
    if (f.y < 360) f.y = 750;
    if (f.y > 780) f.y = 380;
    const glow = 120 + 125 * sin(frameCount * 0.08 + f.phase);
    fill(255, 244, 130, glow * 0.35);
    circle(f.x, f.y, f.r * 3.4);
    fill(255, 252, 185, glow);
    circle(f.x, f.y, f.r);
  }

  pop();
}

/**
 * 繪製 2D 精靈圖 (Sprite Sheet) 指定影格
 * @param {p5.Image} sheet 精靈圖集
 * @param {number} frameIdx 第幾個影格 (0-based)
 * @param {number} totalFrames 總影格數
 * @param {number} cx 世界中心 X
 * @param {number} bottomY 腳底世界 Y
 * @param {number} drawSize 繪製大小 (px in world units)
 * @param {boolean} flipX 是否水平翻轉
 */
function drawSpriteFrame(sheet, frameIdx, totalFrames, cx, bottomY, drawSize, flipX = false) {
  if (!sheet) return;
  const isHtmlImg = sheet instanceof HTMLImageElement;
  const w = isHtmlImg ? sheet.naturalWidth : sheet.width;
  const h = isHtmlImg ? sheet.naturalHeight : sheet.height;
  if (!w || !h) return;

  const fw = w / totalFrames;
  const fh = h;
  const sx = Math.floor(frameIdx % totalFrames) * fw;

  push();
  translate(cx, bottomY - drawSize * 0.5);
  if (flipX) {
    scale(-1, 1);
  }
  if (isHtmlImg) {
    drawingContext.drawImage(sheet, sx, 0, fw, fh, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
  } else {
    imageMode(CENTER);
    image(sheet, 0, 0, drawSize, drawSize, sx, 0, fw, fh);
    imageMode(CORNER);
  }
  pop();
}

// =========================================================
// 場景 1：主畫面 (TITLE)
// =========================================================
function drawTitleScene() {
  const maxCam = Math.max(0, WORLD_W - width / worldScale);
  const autoCam = maxCam > 0 ? (sin(frameCount * 0.004) * 0.5 + 0.5) * maxCam : 0;
  drawWorldBackdrop(autoCam);

  // 在主畫面底部展示 5 位角色生動的精靈圖待機動畫
  push();
  translate(-autoCam * worldScale, worldOffsetY);
  scale(worldScale);

  const bob = sin(frameCount * 0.06) * 5;
  const idleFrame = Math.floor(frameCount / 22) % 2;
  const playerFrame = (Math.floor(frameCount / 18) % 2 === 0) ? 0 : 3;

  drawSpriteFrame(spritePlayer, playerFrame, 4, 240, 815 + bob * 0.3, 150, false);
  drawSpriteFrame(spriteBobo, Math.floor(frameCount / 14) % 3, 4, 345, 720 + sin(frameCount * 0.09) * 10, 96, false);
  drawSpriteFrame(spriteNpc1, idleFrame, 4, 540, 800, 148, false);
  drawSpriteFrame(spriteNpc2, idleFrame, 4, 960, 800, 148, false);
  drawSpriteFrame(spriteNpc3, idleFrame, 4, 1340, 800, 148, false);

  pop();

  // 柔和暗角讓中央標題卡清晰易讀
  noStroke();
  fill(12, 18, 42, 72);
  rect(0, 0, width, height);
}

// =========================================================
// 場景 2：開場劇本動畫 (INTRO)
// =========================================================
function drawIntroScene() {
  const maxCam = Math.max(0, WORLD_W - width / worldScale);
  const targetCam = map(introIndex, 0, INTRO_SCRIPT.length - 1, 0, maxCam);
  cameraX = lerp(cameraX, targetCam, 0.06);
  drawWorldBackdrop(cameraX);

  push();
  translate(-cameraX * worldScale, worldOffsetY);
  scale(worldScale);

  // 演出開場站位動畫
  const boboBob = sin(frameCount * 0.1) * 10;
  const pFrame = introIndex === 1 ? 3 : 0;
  const bFrame = introIndex === 2 ? 3 : Math.floor(frameCount / 14) % 3;
  const n1Frame = introIndex === 3 ? 2 : Math.floor(frameCount / 26) % 2;

  drawSpriteFrame(spritePlayer, pFrame, 4, 175, 755, 148, false);
  drawSpriteFrame(spriteBobo, bFrame, 4, 105, 650 + boboBob, 96, false);
  drawSpriteFrame(spriteNpc1, n1Frame, 4, 410, 715, 148, false);
  drawSpriteFrame(spriteNpc2, Math.floor(frameCount / 26) % 2, 4, 860, 720, 148, false);
  drawSpriteFrame(spriteNpc3, Math.floor(frameCount / 26) % 2, 4, 1320, 715, 148, false);

  // 懸浮的三顆晶核預覽
  for (let i = 0; i < 3; i++) {
    const cx = [410, 860, 1320][i];
    const cy = 535 + sin(frameCount * 0.07 + i * 2) * 8;
    drawSpriteFrame(spriteCrystals, i, 3, cx, cy, 68, false);
  }

  pop();
}

// =========================================================
// 場景 3：探索與問答主關卡 (PLAY)
// =========================================================
function updatePlayScene() {
  if (gameState.playerCheerTimer > 0) gameState.playerCheerTimer--;
  if (bobo.hintTimer > 0) {
    bobo.hintTimer--;
    if (bobo.hintTimer === 0 && !gameState.quizActive) {
      bobo.hintActive = false;
    }
  }

  // 若問答視窗開啟，暫停角色移動
  if (!gameState.quizActive) {
    let moveX = 0;
    let moveY = 0;

    if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || touchInput.left) moveX -= 1;
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || touchInput.right) moveX += 1;
    if (keyIsDown(UP_ARROW) || keyIsDown(87)) moveY -= 1;
    if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      player.targetX = null;
      player.targetY = null;
      const len = Math.hypot(moveX, moveY);
      player.vx = (moveX / len) * player.speed;
      player.vy = (moveY / len) * (player.speed * 0.55);
    } else if (player.targetX !== null) {
      // 點擊地面移動（電腦滑鼠 & 手機單指都超好用）
      const dx = player.targetX - player.x;
      const dy = (player.targetY ?? player.y) - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        player.vx = (dx / d) * player.speed;
        player.vy = (dy / d) * (player.speed * 0.55);
      } else {
        player.vx = 0;
        player.vy = 0;
        player.targetX = null;
        player.targetY = null;
      }
    } else {
      player.vx *= 0.72;
      player.vy *= 0.72;
      if (Math.abs(player.vx) < 0.15) player.vx = 0;
      if (Math.abs(player.vy) < 0.15) player.vy = 0;
    }

    player.x = constrain(player.x + player.vx, 75, WORLD_W - 75);
    player.y = constrain(player.y + player.vy, PATH_Y_MIN, PATH_Y_MAX);
    player.isMoving = Math.abs(player.vx) > 0.35 || Math.abs(player.vy) > 0.35;

    if (player.vx > 0.2) player.facing = 1;
    else if (player.vx < -0.2) player.facing = -1;

    if (player.isMoving) {
      player.walkTimer++;
      // 偶爾冒出可愛的腳步小塵煙
      if (frameCount % 10 === 0) {
        particles.push({
          x: player.x - player.facing * 18,
          y: player.y - 4,
          vx: -player.facing * random(0.4, 1.2),
          vy: random(-0.9, -0.3),
          size: random(6, 12),
          color: [242, 224, 192],
          alpha: 185,
          life: 24,
        });
      }
    }

    // 檢查玩家與 3 位提問者的距離（接近即觸發問答！）
    let nearestReadyNpc = null;
    for (const npc of npcs) {
      if (npc.triggerCooldown > 0) npc.triggerCooldown--;
      if (npc.celebrateTimer > 0) npc.celebrateTimer--;

      const d = dist(player.x, player.y, npc.x, npc.y);
      npc.inRange = d < 125;

      if (!npc.completed && d < 98 && npc.triggerCooldown === 0) {
        nearestReadyNpc = npc;
      }
    }

    if (nearestReadyNpc) {
      player.targetX = null;
      player.targetY = null;
      openQuizForNpc(nearestReadyNpc);
    }
  }

  // 波波平滑跟隨在玩家斜後方（彈簧插值）
  const desiredBoboX = player.x - player.facing * 88;
  const desiredBoboY = player.y - 122 + sin(frameCount * 0.085) * 10;
  bobo.x = lerp(bobo.x, desiredBoboX, 0.09);
  bobo.y = lerp(bobo.y, desiredBoboY, 0.09);

  // 鏡頭平順跟隨玩家
  const viewWorldW = width / worldScale;
  const maxCam = Math.max(0, WORLD_W - viewWorldW);
  const desiredCam = constrain(player.x - viewWorldW * 0.5, 0, maxCam);
  cameraX = lerp(cameraX, desiredCam, 0.1);

  updateParticles();
}

function drawPlayScene() {
  drawWorldBackdrop(cameraX);

  push();
  translate(-cameraX * worldScale, worldOffsetY);
  scale(worldScale);

  // 繪製地面點擊導航目標圓環
  if (player.targetX !== null) {
    noFill();
    stroke(94, 230, 255, 190);
    strokeWeight(3);
    const pulse = 18 + sin(frameCount * 0.2) * 6;
    ellipse(player.targetX, player.targetY ?? player.y, pulse * 2, pulse * 0.8);
  }

  // 區域地標指示牌
  drawZoneSign(265, 650, "🔭 星空觀測台", [255, 212, 77]);
  drawZoneSign(735, 655, "💧 湛藍水文灣", [94, 230, 255]);
  drawZoneSign(1185, 652, "🌿 永續森林谷", [110, 236, 134]);

  // 繪製 3 位提問者（含感應光圈、晶核狀態、頭頂名稱與狀態泡泡）
  for (const npc of npcs) {
    drawNpcInWorld(npc);
  }

  // 繪製玩家「小星」
  let playerFrame = 0;
  if (gameState.playerCheerTimer > 0) {
    playerFrame = 3;
  } else if (player.isMoving) {
    playerFrame = Math.floor(player.walkTimer / 7) % 2 === 0 ? 1 : 2;
  }
  drawSpriteFrame(spritePlayer, playerFrame, 4, player.x, player.y, 148, player.facing < 0);
  drawNameTag(player.x, player.y - 150, "玩家·小星", [94, 230, 255]);

  // 繪製提示角色「智慧貓頭鷹機器人·波波」
  let boboFrame = Math.floor(frameCount / 11) % 3;
  if (bobo.hintActive || gameState.hintUsedForCurrentQ) {
    boboFrame = 3; // 亮起靈感燈泡影格！
  }
  drawSpriteFrame(spriteBobo, boboFrame, 4, bobo.x, bobo.y + 42, 92, player.facing < 0);
  drawNameTag(bobo.x, bobo.y - 54, "提示·波波", [255, 212, 77]);

  // 繪製世界粒子特效（腳步塵土、答對星塵、晶核爆發）
  drawParticles();

  pop();
}

function drawZoneSign(x, y, label, col) {
  push();
  rectMode(CENTER);
  noStroke();
  fill(18, 26, 56, 175);
  rect(x, y, 168, 32, 16);
  stroke(col[0], col[1], col[2], 170);
  strokeWeight(2);
  noFill();
  rect(x, y, 168, 32, 16);
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(15);
  textStyle(BOLD);
  text(label, x, y + 1);
  pop();
}

function drawNpcInWorld(npc) {
  const pulse = sin(frameCount * 0.08 + npc.id) * 6;

  // 腳下感應魔法光圈
  push();
  noFill();
  const ringAlpha = npc.completed ? 95 : npc.inRange ? 240 : 155;
  stroke(npc.color[0], npc.color[1], npc.color[2], ringAlpha);
  strokeWeight(npc.inRange ? 4.5 : 3);
  ellipse(npc.x, npc.y - 6, 130 + pulse, 44 + pulse * 0.35);
  if (!npc.completed) {
    fill(npc.color[0], npc.color[1], npc.color[2], npc.inRange ? 45 : 22);
    noStroke();
    ellipse(npc.x, npc.y - 6, 126 + pulse, 40 + pulse * 0.35);
  }
  pop();

  // 決定 NPC 精靈圖影格
  let npcFrame = Math.floor(frameCount / 26) % 2;
  if (npc.completed || npc.celebrateTimer > 0) {
    npcFrame = 3; // 開心慶祝影格
  } else if (npc.inRange || (gameState.quizActive && gameState.activeNpc && gameState.activeNpc.id === npc.id)) {
    npcFrame = 2; // 舉杖提問影格
  }
  drawSpriteFrame(spriteForNpc(npc.id), npcFrame, 4, npc.x, npc.y, 152, false);

  // 未完成時頭頂浮動驚嘆號/提問氣泡；已完成顯示晶核與打勾
  const badgeY = npc.y - 166 + sin(frameCount * 0.09 + npc.id) * 5;
  if (!npc.completed) {
    push();
    rectMode(CENTER);
    fill(255, 224, 86);
    stroke(46, 35, 56);
    strokeWeight(3);
    rect(npc.x, badgeY - 22, 114, 32, 16);
    noStroke();
    fill(35, 22, 12);
    textAlign(CENTER, CENTER);
    textSize(14);
    textStyle(BOLD);
    text("❗ 2題試煉", npc.x, badgeY - 21);
    pop();
  } else {
    drawSpriteFrame(spriteCrystals, npc.crystalIndex, 3, npc.x, badgeY - 12, 54, false);
    if (npc.inRange) {
      drawSpeechBubble(npc.x, badgeY - 56, "✨ 已收集晶核！");
    }
  }

  drawNameTag(npc.x, npc.y - 148, `${npc.roleLabel}：${npc.name}`, npc.color);
}

function spriteForNpc(id) {
  if (id === 1) return spriteNpc1;
  if (id === 2) return spriteNpc2;
  return spriteNpc3;
}

function drawNameTag(x, y, label, accentColor) {
  push();
  textSize(13);
  textStyle(BOLD);
  const w = textWidth(label) + 22;
  rectMode(CENTER);
  fill(16, 22, 48, 215);
  stroke(accentColor[0], accentColor[1], accentColor[2], 210);
  strokeWeight(2);
  rect(x, y, w, 25, 12);
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  text(label, x, y + 1);
  pop();
}

function drawSpeechBubble(x, y, txt) {
  push();
  textSize(13);
  textStyle(BOLD);
  const w = textWidth(txt) + 24;
  rectMode(CENTER);
  fill(255, 252, 240, 240);
  stroke(46, 35, 56);
  strokeWeight(2.5);
  rect(x, y, w, 30, 14);
  noStroke();
  fill(35, 28, 48);
  textAlign(CENTER, CENTER);
  text(txt, x, y + 1);
  pop();
}

// =========================================================
// 場景 4 & 5：成功結局 (VICTORY) / 失敗結局 (DEFEAT)
// =========================================================
function drawEndingScene(isVictory) {
  const maxCam = Math.max(0, WORLD_W - width / worldScale);
  const centerCam = maxCam * 0.5;
  drawWorldBackdrop(centerCam);

  // 勝利時持續施放五彩星星煙火粒子；失敗時飄落溫柔螢光粒子
  if (isVictory && frameCount % 8 === 0) {
    const cx = random(180, WORLD_W - 180);
    const cy = random(120, 420);
    const palette = [
      [255, 216, 77],
      [94, 230, 255],
      [110, 236, 134],
      [255, 132, 178],
    ];
    const col = random(palette);
    for (let i = 0; i < 8; i++) {
      const ang = (TWO_PI / 8) * i + random(-0.2, 0.2);
      const spd = random(2, 5.2);
      particles.push({
        x: cx,
        y: cy,
        vx: cos(ang) * spd,
        vy: sin(ang) * spd,
        size: random(6, 12),
        color: col,
        alpha: 255,
        life: 48,
      });
    }
  }
  updateParticles();

  push();
  translate(-centerCam * worldScale, worldOffsetY);
  scale(worldScale);

  const bounce = isVictory ? Math.abs(sin(frameCount * 0.12)) * -18 : 0;
  const fChar = isVictory ? 3 : 0;
  const fBobo = isVictory ? 3 : Math.floor(frameCount / 16) % 3;

  // 所有角色齊聚歡呼或鼓勵
  drawSpriteFrame(spriteNpc1, fChar, 4, 480, 815 + bounce * 0.5, 142, false);
  drawSpriteFrame(spritePlayer, fChar, 4, 720, 825 + bounce, 154, false);
  drawSpriteFrame(spriteBobo, fBobo, 4, 835, 730 + sin(frameCount * 0.08) * 10, 96, false);
  drawSpriteFrame(spriteNpc2, fChar, 4, 980, 815 + bounce * 0.5, 142, false);
  drawSpriteFrame(spriteNpc3, fChar, 4, 1180, 815 + bounce * 0.5, 142, false);

  if (isVictory) {
    // 展示三顆閃亮晶核
    for (let i = 0; i < 3; i++) {
      drawSpriteFrame(spriteCrystals, i, 3, 660 + i * 140, 620 + sin(frameCount * 0.09 + i) * 10, 74, false);
    }
  }

  drawParticles();
  pop();

  noStroke();
  if (isVictory) {
    fill(14, 24, 52, 65);
  } else {
    fill(28, 12, 34, 108);
  }
  rect(0, 0, width, height);
}

// =========================================================
// 粒子特效系統
// =========================================================
function spawnBurst(worldX, worldY, colorRgb, count = 24) {
  for (let i = 0; i < count; i++) {
    const ang = random(TWO_PI);
    const spd = random(2.2, 7.5);
    particles.push({
      x: worldX,
      y: worldY,
      vx: cos(ang) * spd,
      vy: sin(ang) * spd - 2,
      size: random(6, 14),
      color: colorRgb,
      alpha: 255,
      life: Math.floor(random(28, 52)),
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    p.life--;
    p.alpha = map(p.life, 0, 45, 0, 255);
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawParticles() {
  noStroke();
  for (const p of particles) {
    fill(p.color[0], p.color[1], p.color[2], constrain(p.alpha, 0, 255));
    circle(p.x, p.y, p.size);
  }
}

// =========================================================
// 場景轉換控制（平滑淡入淡出）
// =========================================================
function changeScene(nextScene, onMidpoint = null) {
  if (!p5Ready) {
    currentScene = nextScene;
    if (onMidpoint) onMidpoint();
    applySceneOverlays(currentScene);
    return;
  }
  if (transition.active) return;
  transition.active = true;
  transition.alpha = 0;
  transition.phase = "in";
  transition.targetScene = nextScene;
  transition.onMidpoint = onMidpoint;
}

function updateAndDrawTransition() {
  if (!transition.active) return;
  if (transition.phase === "in") {
    transition.alpha += 22;
    if (transition.alpha >= 255) {
      transition.alpha = 255;
      currentScene = transition.targetScene;
      if (transition.onMidpoint) transition.onMidpoint();
      applySceneOverlays(currentScene);
      transition.phase = "out";
    }
  } else {
    transition.alpha -= 20;
    if (transition.alpha <= 0) {
      transition.alpha = 0;
      transition.active = false;
    }
  }

  noStroke();
  fill(12, 16, 36, transition.alpha);
  rect(0, 0, width, height);
}

function applySceneOverlays(scene) {
  document.getElementById("overlay-title").classList.toggle("hidden", scene !== SCENES.TITLE);
  document.getElementById("overlay-intro").classList.toggle("hidden", scene !== SCENES.INTRO);
  document.getElementById("overlay-ending").classList.toggle("hidden", scene !== SCENES.VICTORY && scene !== SCENES.DEFEAT);
  document.getElementById("hud").classList.toggle("hidden", scene !== SCENES.PLAY);

  if (scene !== SCENES.PLAY) {
    document.getElementById("overlay-quiz").classList.add("hidden");
    document.getElementById("explore-banner").classList.add("hidden");
  } else {
    showNextObjectiveBanner();
  }
  updateResponsiveLayout();
}

// =========================================================
// 劇本控制 (INTRO SCENE)
// =========================================================
function renderIntroStep() {
  const step = INTRO_SCRIPT[introIndex];
  document.getElementById("story-step-badge").textContent = `序章 ${introIndex + 1} / ${INTRO_SCRIPT.length}`;
  document.getElementById("story-speaker").textContent = step.speaker;
  document.getElementById("story-text").textContent = step.text;

  const portrait = document.getElementById("story-portrait");
  portrait.style.backgroundImage = `url("${step.sprite}")`;
  portrait.style.backgroundSize = `${step.spriteCols * 100}% 100%`;
  const pct = step.spriteCols > 1 ? (step.frame / (step.spriteCols - 1)) * 100 : 0;
  portrait.style.backgroundPosition = `${pct}% 0%`;

  document.getElementById("btn-next-story").textContent =
    introIndex === INTRO_SCRIPT.length - 1 ? "出發冒險！🚀" : "繼續 ▶";
}

function advanceIntro() {
  window.soundFX.playInteract();
  if (introIndex < INTRO_SCRIPT.length - 1) {
    introIndex++;
    renderIntroStep();
  } else {
    changeScene(SCENES.PLAY, () => {
      resetNewGame();
    });
  }
}

// =========================================================
// 問答系統與提示角色「波波」
// =========================================================
function openQuizForNpc(npc) {
  if (!npc || npc.completed || npc.questions.length === 0) return;
  window.soundFX.playInteract();

  gameState.quizActive = true;
  gameState.activeNpc = npc;
  gameState.currentQIndex = 0;
  document.getElementById("explore-banner").classList.add("hidden");
  updateResponsiveLayout();
  renderCurrentQuestion();
  document.getElementById("overlay-quiz").classList.remove("hidden");
}

function renderCurrentQuestion() {
  const npc = gameState.activeNpc;
  const q = npc.questions[gameState.currentQIndex];
  gameState.hintUsedForCurrentQ = false;
  gameState.questionAnswered = false;
  bobo.hintActive = false;

  const card = document.getElementById("quiz-card");
  card.classList.remove("shake", "glow-correct");

  // NPC 頭像精靈圖
  const npcPortrait = document.getElementById("quiz-npc-portrait");
  npcPortrait.style.backgroundImage = `url("${npc.spritePath}")`;
  npcPortrait.style.backgroundSize = "400% 100%";
  npcPortrait.style.backgroundPosition = "66.66% 0%"; // 提問動作 frame 2

  document.getElementById("quiz-npc-name").textContent = `${npc.roleLabel}・${npc.name}`;
  document.getElementById("quiz-topic-tag").textContent = `主題：${q.topic}`;
  document.getElementById("quiz-q-counter").textContent = `試煉第 ${gameState.currentQIndex + 1} / ${npc.questions.length} 題`;
  document.getElementById("quiz-npc-greeting").textContent =
    gameState.currentQIndex === 0 ? `「${npc.greeting}」` : `「準備好迎接第 2 題了嗎？仔細想想喔！」`;
  document.getElementById("quiz-question").textContent = q.question;

  // 重置波波提示區
  const btnBobo = document.getElementById("btn-call-bobo");
  btnBobo.disabled = false;
  btnBobo.innerHTML = '🦉 不知道答案？呼叫波波給提示 <span class="key-cap">H</span>';
  document.getElementById("bobo-hint-box").classList.add("hidden");

  // 設定 4 個選項按鈕
  const optionButtons = document.querySelectorAll("#quiz-options .option-btn");
  optionButtons.forEach((btn) => {
    const key = btn.dataset.opt;
    btn.disabled = false;
    btn.classList.remove("correct", "wrong");
    btn.querySelector(".opt-label").textContent = q.options[key];
  });

  // 隱藏回饋面板
  const fb = document.getElementById("quiz-feedback");
  fb.classList.add("hidden");
  fb.classList.remove("is-correct", "is-wrong");
}

function summonBoboHint() {
  if (!gameState.quizActive || gameState.questionAnswered || gameState.hintUsedForCurrentQ) return;
  const q = gameState.activeNpc.questions[gameState.currentQIndex];

  gameState.hintUsedForCurrentQ = true;
  bobo.hintActive = true;
  window.soundFX.playHint();
  spawnBurst(bobo.x, bobo.y - 30, [255, 232, 92], 18);

  const boboPortrait = document.getElementById("bobo-hint-portrait");
  boboPortrait.style.backgroundImage = 'url("assets/sprite_helper_bobo.png")';
  boboPortrait.style.backgroundSize = "400% 100%";
  boboPortrait.style.backgroundPosition = "100% 0%"; // 亮燈泡 frame 3

  document.getElementById("bobo-hint-text").textContent = q.hint;
  document.getElementById("bobo-hint-box").classList.remove("hidden");

  const btnBobo = document.getElementById("btn-call-bobo");
  btnBobo.disabled = true;
  btnBobo.textContent = "💡 波波已提供解題線索！";
}

function submitAnswer(chosenKey) {
  if (!gameState.quizActive || gameState.questionAnswered) return;
  const npc = gameState.activeNpc;
  const q = npc.questions[gameState.currentQIndex];
  const isCorrect = chosenKey === q.answer;

  gameState.questionAnswered = true;
  gameState.answeredCount++;

  const card = document.getElementById("quiz-card");
  const optionButtons = document.querySelectorAll("#quiz-options .option-btn");
  optionButtons.forEach((btn) => {
    btn.disabled = true;
    const k = btn.dataset.opt;
    if (k === q.answer) btn.classList.add("correct");
    else if (k === chosenKey && !isCorrect) btn.classList.add("wrong");
  });
  document.getElementById("btn-call-bobo").disabled = true;

  const fb = document.getElementById("quiz-feedback");
  const fbTitle = document.getElementById("feedback-title");
  const fbExplain = document.getElementById("feedback-explain");
  const btnNext = document.getElementById("btn-quiz-next");

  if (isCorrect) {
    gameState.correctCount++;
    gameState.combo++;
    const basePts = 100;
    const comboBonus = (gameState.combo - 1) * 20;
    const noHintBonus = gameState.hintUsedForCurrentQ ? 0 : 20;
    const gained = basePts + comboBonus + noHintBonus;
    gameState.score += gained;
    gameState.playerCheerTimer = 60;

    window.soundFX.playCorrect();
    card.classList.add("glow-correct");
    flashOverlay = { color: [74, 222, 128], alpha: 95 };
    spawnBurst(player.x, player.y - 80, [255, 224, 86], 28);
    spawnBurst(npc.x, npc.y - 90, npc.color, 20);

    fb.classList.add("is-correct");
    let bonusDetail = `+${basePts} 分`;
    if (comboBonus > 0) bonusDetail += `｜連擊 +${comboBonus}`;
    if (noHintBonus > 0) bonusDetail += `｜獨立思考 +${noHintBonus}`;
    fbTitle.textContent = `🎉 答對了！（${bonusDetail}）`;
  } else {
    gameState.combo = 0;
    gameState.shields = Math.max(0, gameState.shields - 1);
    gameState.wrongLog.push({
      question: q.question,
      correctText: `${q.answer}. ${q.options[q.answer]}`,
      explanation: q.explanation,
    });

    window.soundFX.playWrong();
    card.classList.add("shake");
    screenShakeTimer = 22;
    flashOverlay = { color: [251, 113, 133], alpha: 115 };

    fb.classList.add("is-wrong");
    fbTitle.textContent = `💥 答錯囉！扣除 1 顆護盾 ❤️（正確答案：${q.answer}）`;
  }

  fbExplain.textContent = `📖 科學小百科：${q.explanation}`;
  fb.classList.remove("hidden");

  // 決定「繼續」按鈕文字
  if (gameState.shields <= 0) {
    btnNext.textContent = "查看任務結果 💔";
  } else if (gameState.currentQIndex < npc.questions.length - 1) {
    btnNext.textContent = "進入第 2 題 ▶";
  } else {
    btnNext.textContent = "領取生態能量晶核 ✨";
  }

  updateHUD();
}

function handleQuizNext() {
  const npc = gameState.activeNpc;

  // 護盾歸零 -> 進入失敗結局場景
  if (gameState.shields <= 0) {
    closeQuizModal();
    triggerEnding(false);
    return;
  }

  // 同一個提問者還有第 2 題
  if (gameState.currentQIndex < npc.questions.length - 1) {
    window.soundFX.playInteract();
    gameState.currentQIndex++;
    renderCurrentQuestion();
    return;
  }

  // 完成該提問者 2 題試煉 -> 獲得能量晶核！
  npc.completed = true;
  npc.celebrateTimer = 110;
  npc.triggerCooldown = 60;
  gameState.crystals[npc.crystalIndex] = true;
  gameState.playerCheerTimer = 95;
  window.soundFX.playCrystal();
  spawnBurst(npc.x, npc.y - 110, npc.color, 42);
  updateHUD();
  closeQuizModal();

  // 檢查是否集滿全部 3 顆晶核 -> 進入成功結局場景
  if (gameState.crystals.every(Boolean)) {
    showExploreBanner("🌟 太神啦！三顆生態能量晶核已全部集齊，正在修復星際生態方舟…");
    setTimeout(() => {
      if (currentScene === SCENES.PLAY) {
        triggerEnding(true);
      }
    }, 1300);
  } else {
    showExploreBanner(`✨ 獲得「${npc.zoneName}晶核」！${npc.clearedMsg}`);
  }
}

function closeQuizModal() {
  gameState.quizActive = false;
  gameState.activeNpc = null;
  bobo.hintActive = false;
  document.getElementById("overlay-quiz").classList.add("hidden");
  updateResponsiveLayout();
}

// =========================================================
// HUD 與探索提示列更新
// =========================================================
function updateHUD() {
  document.getElementById("hud-score").textContent = gameState.score;

  const comboEl = document.getElementById("hud-combo");
  if (gameState.combo >= 2) {
    comboEl.textContent = `Combo x${gameState.combo}`;
    comboEl.classList.remove("hidden");
  } else {
    comboEl.classList.add("hidden");
  }

  let heartsStr = "";
  for (let i = 0; i < gameState.maxShields; i++) {
    heartsStr += i < gameState.shields ? "❤️" : "🖤";
  }
  document.getElementById("hud-hearts").textContent = heartsStr;

  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById(`crystal-${i + 1}`);
    slot.classList.remove("locked", "unlocked-1", "unlocked-2", "unlocked-3");
    if (gameState.crystals[i]) {
      slot.classList.add(`unlocked-${i + 1}`);
    } else {
      slot.classList.add("locked");
    }
  }

  const completedTotal = npcs.reduce((acc, n) => acc + (n.completed ? 2 : 0), 0);
  const shown = Math.max(gameState.answeredCount, completedTotal);
  document.getElementById("hud-progress").textContent = `${Math.min(shown, 6)}/6 題`;
}

function showExploreBanner(msg) {
  const banner = document.getElementById("explore-banner");
  document.getElementById("explore-banner-text").textContent = msg;
  banner.classList.remove("hidden");
}

function showNextObjectiveBanner() {
  const nextNpc = npcs.find((n) => !n.completed);
  if (nextNpc) {
    showExploreBanner(`🦉 波波提示：往「${nextNpc.zoneName}」移動並接近【${nextNpc.name}】，接受「${nextNpc.topic}」2 題試煉！`);
  }
}

function boboExploreTip() {
  if (currentScene !== SCENES.PLAY) return;
  if (gameState.quizActive) {
    summonBoboHint();
    return;
  }
  window.soundFX.playHint();
  bobo.hintActive = true;
  bobo.hintTimer = 140;
  spawnBurst(bobo.x, bobo.y - 24, [255, 228, 92], 18);
  const nextNpc = npcs.find((n) => !n.completed);
  if (nextNpc) {
    const dir = nextNpc.x > player.x ? "右邊" : "左邊";
    showExploreBanner(`🦉 波波：「${nextNpc.name}」就在你${dir}的「${nextNpc.zoneName}」喔！直接走近或點地面就能過去挑戰！`);
  }
}

// =========================================================
// 觸發成功 / 失敗結局場景
// =========================================================
function triggerEnding(isVictory) {
  const targetScene = isVictory ? SCENES.VICTORY : SCENES.DEFEAT;
  changeScene(targetScene, () => {
    const card = document.getElementById("ending-card");
    const badge = document.getElementById("ending-badge");
    const title = document.getElementById("ending-title");
    const story = document.getElementById("ending-story");

    card.classList.toggle("defeat", !isVictory);

    if (isVictory) {
      window.soundFX.playVictory();
      badge.textContent = "🏆 成功結局｜星際生態修復完成";
      title.textContent = "太棒了！星際生態方舟重啟成功！";
      story.textContent =
        "在星瞳、露比與奧克的見證下，小星將三顆生態能量晶核鑲嵌回方舟核心！太陽系觀測網恢復運行，海洋與森林再度綻放生機。波波開心地在空中轉圈：「小星，你已經成為最棒的地球守護科學家啦！」";
    } else {
      window.soundFX.playDefeat();
      badge.textContent = "💔 失敗結局｜生態護盾耗盡";
      title.textContent = "護盾暫時沒電了，別氣餒再來一次！";
      story.textContent =
        "生態護盾的能量歸零，方舟被迫進入安全待機模式。波波飛到小星身旁輕輕拍拍你：「沒關係，每一位偉大的科學家都是在錯誤中成長的！複習一下剛剛的科學筆記，我們重新出發一定能成功！」";
    }

    document.getElementById("end-score").textContent = `${gameState.score} 分`;
    document.getElementById("end-accuracy").textContent = `${gameState.correctCount} / ${gameState.answeredCount} 題`;

    let rank = "見習生態學員 🌱";
    if (isVictory && gameState.score >= 700) rank = "傳奇星際守護神 🌟";
    else if (isVictory && gameState.score >= 520) rank = "黃金自然科學家 🔭";
    else if (isVictory) rank = "優秀生態探險家 🌿";
    document.getElementById("end-rank").textContent = rank;

    // 錯題學習回顧
    const reviewWrap = document.getElementById("ending-review");
    const reviewList = document.getElementById("ending-review-list");
    reviewList.innerHTML = "";
    if (gameState.wrongLog.length > 0) {
      gameState.wrongLog.forEach((item) => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${item.question}</strong><br/>✅ 正解：${item.correctText} — ${item.explanation}`;
        reviewList.appendChild(li);
      });
      reviewWrap.classList.remove("hidden");
    } else {
      reviewWrap.classList.add("hidden");
    }
  });
}

// =========================================================
// 鍵盤、滑鼠點擊移動與按鈕事件綁定
// =========================================================
function mousePressed() {
  window.soundFX.unlock();
  // 僅在 PLAY 場景且沒打開任何彈窗、且點擊位置在畫布（非按鈕）時啟用點擊移動
  if (currentScene !== SCENES.PLAY || gameState.quizActive) return;
  if (!document.getElementById("overlay-howto").classList.contains("hidden")) return;
  if (mouseY < 80 || mouseY > height - 92) return;

  const worldX = mouseX / worldScale + cameraX;
  const worldY = (mouseY - worldOffsetY) / worldScale;
  player.targetX = constrain(worldX, 75, WORLD_W - 75);
  player.targetY = constrain(worldY, PATH_Y_MIN, PATH_Y_MAX);
}

function keyPressed() {
  window.soundFX.unlock();

  // M 鍵隨時開關靜音
  if (key === "m" || key === "M") {
    toggleMuteUI();
    return;
  }

  // TITLE 場景按空白鍵或 Enter 也能直接開始遊戲
  if (currentScene === SCENES.TITLE) {
    if (keyCode === ENTER || key === " ") {
      startAdventureFromTitle();
    }
    return;
  }

  // INTRO 場景按空白鍵或 Enter 繼續劇情
  if (currentScene === SCENES.INTRO) {
    if (keyCode === ENTER || key === " ") {
      advanceIntro();
    }
    return;
  }

  if (currentScene !== SCENES.PLAY) return;

  // H 鍵呼叫提示角色波波
  if (key === "h" || key === "H") {
    if (gameState.quizActive) summonBoboHint();
    else boboExploreTip();
    return;
  }

  // 問答中快捷鍵
  if (gameState.quizActive) {
    if (!gameState.questionAnswered) {
      if (key === "1") submitAnswer("A");
      else if (key === "2") submitAnswer("B");
      else if (key === "3") submitAnswer("C");
      else if (key === "4") submitAnswer("D");
    } else if (keyCode === ENTER || key === " ") {
      handleQuizNext();
    }
    return;
  }

  // 探索中按 E 或空白鍵與最近未完成 NPC 互動
  if (key === "e" || key === "E" || key === " ") {
    triggerNearestNpcManual();
  }
}

function triggerNearestNpcManual() {
  const ready = npcs.find((n) => !n.completed && dist(player.x, player.y, n.x, n.y) < 165);
  if (ready) {
    openQuizForNpc(ready);
  } else {
    boboExploreTip();
  }
}

function toggleMuteUI() {
  const muted = window.soundFX.toggleMute();
  document.getElementById("btn-mute").textContent = muted ? "🔇" : "🔊";
}

function startAdventureFromTitle() {
  window.soundFX.unlock();
  window.soundFX.playInteract();
  introIndex = 0;
  changeScene(SCENES.INTRO, () => {
    renderIntroStep();
  });
}

function bindUIEvents() {
  if (uiBound) return;
  uiBound = true;

  // 主畫面按鈕
  document.getElementById("btn-start-game").addEventListener("click", startAdventureFromTitle);

  document.getElementById("btn-open-howto").addEventListener("click", () => {
    window.soundFX.unlock();
    document.getElementById("overlay-howto").classList.remove("hidden");
  });

  // 劇本按鈕
  document.getElementById("btn-next-story").addEventListener("click", advanceIntro);
  document.getElementById("btn-skip-intro").addEventListener("click", () => {
    window.soundFX.playInteract();
    changeScene(SCENES.PLAY, () => {
      resetNewGame();
    });
  });

  // HUD 按鈕
  document.getElementById("btn-bobo-chat").addEventListener("click", boboExploreTip);
  document.getElementById("btn-mute").addEventListener("click", toggleMuteUI);
  document.getElementById("btn-help").addEventListener("click", () => {
    document.getElementById("overlay-howto").classList.remove("hidden");
  });

  // 說明彈窗關閉
  const closeHowto = () => document.getElementById("overlay-howto").classList.add("hidden");
  document.getElementById("btn-close-howto").addEventListener("click", closeHowto);
  document.getElementById("btn-howto-ok").addEventListener("click", closeHowto);

  // 問答選項與波波提示按鈕
  document.querySelectorAll("#quiz-options .option-btn").forEach((btn) => {
    btn.addEventListener("click", () => submitAnswer(btn.dataset.opt));
  });
  document.getElementById("btn-call-bobo").addEventListener("click", summonBoboHint);
  document.getElementById("btn-quiz-next").addEventListener("click", handleQuizNext);

  // 結局畫面按鈕
  document.getElementById("btn-replay").addEventListener("click", () => {
    window.soundFX.playInteract();
    changeScene(SCENES.PLAY, () => {
      resetNewGame();
    });
  });
  document.getElementById("btn-back-title").addEventListener("click", () => {
    window.soundFX.playInteract();
    changeScene(SCENES.TITLE);
  });

  // 手機虛擬方向控制按鈕（同時支援 touch 與 pointer）
  const bindHold = (elId, dirKey) => {
    const el = document.getElementById(elId);
    const onDown = (e) => {
      e.preventDefault();
      window.soundFX.unlock();
      touchInput[dirKey] = true;
      el.classList.add("pressed");
    };
    const onUp = (e) => {
      e.preventDefault();
      touchInput[dirKey] = false;
      el.classList.remove("pressed");
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("pointerleave", onUp);
  };
  bindHold("btn-move-left", "left");
  bindHold("btn-move-right", "right");

  document.getElementById("btn-touch-action").addEventListener("click", () => {
    window.soundFX.unlock();
    triggerNearestNpcManual();
  });
}
