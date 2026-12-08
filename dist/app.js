import { marketData, marketSnapshotDate } from "./market-data.js";
import { boards, companies, consumerBoards, cycleBoards, financeBoards, manufacturingBoards, opticsTracks, sectorTracks, techBoards, tracks } from "./companies.js";
import { compareLeaders, compareTwo, rankBoard, scoreScale, scoreWeights } from "./ranking.js";
import { flowNodes, mountChainMap, mountOpticsChainMap, mountSectorChainMap, opticsFlowNodes, renderChainMap, renderOpticsChainMap, renderSectorChainMap, sectorChainConfigs } from "./chain-map.js";

const WATCHLIST_KEY = "a-share-watchlist-v1";
const NOTES_KEY = "a-share-notes-v1";
const NAV_GROUPS_KEY = "a-share-nav-groups-v1";

const find = selector => document.querySelector(selector);
const macroLink = find("[data-macro]");
const screenerLink = find("[data-screener]");
const watchlistLink = find("[data-watchlist]");
const navWatchCount = find("#nav-watch-count");
const navLinks = [...document.querySelectorAll("[data-board]")];
const chainLinks = [...document.querySelectorAll("[data-chain]")];
const body = find("#ranking-body");
const leaders = find("#leader-cards");
const compareButton = find("#leader-compare");
const scoreModeSwitch = find("#score-mode-switch");
const quadrantToggle = find("#quadrant-toggle");
const quadrantSection = find("#quadrant-section");
const tracksNav = find("#track-nav");
const filterBar = find("#filter-bar");
const sortSelect = find("#sort-select");
const search = find("#company-search");
const pkBar = find("#pk-bar");
const dialog = find("#details");
const dialogContent = find("#panel-content");
const macroContent = find("#macro-content");
const screenerContent = find("#screener-content");
const watchlistContent = find("#watchlist-content");
const chainContent = find("#chain-content");
const chainReturn = find("#chain-return");
const rankingSections = [find(".leaders"), find(".rankings")];

const aggregateBoards = new Set(["all-market", "tech", "semiconductor-total", "consumer-total", "finance-total", "manufacturing-total", "cycle-total"]);
const HIGH_SCORE = 850;
const chainBoards = new Set(["semiconductor-total", ...flowNodes.map(node => node.board ?? "equipment")]);
const latestQuarter = Object.values(marketData).reduce((latest, row) =>
  row.qReportDate && (!latest || row.qReportDate > latest.qReportDate) ? row : latest, null);
const quarterLabel = latestQuarter?.qPeriod ?? "季报";
const pendingMarket = "待核验";
const drawdownMethod = "距 52 周高点＝（当日收盘价 ÷ 区间内最高价 − 1）×100%。区间含收盘日在内共 364 个自然日，取前复权日 K 线的盘中高低点。上市不足 52 周时使用已有交易日。";
const amount = value => value.toFixed(2);
const percent = value => (value * 100).toFixed(1) + "%";
const names = { technology: "技术", production: "量产", finance: "经营" };
const consumerNames = { technology: "品牌与壁垒", production: "渠道与动销", finance: "经营" };
const financeNames = { technology: "牌照与风控", production: "资本与回报", finance: "经营" };
const isConsumerScope = board => board === "consumer-total" || consumerBoards.has(board);
const isFinanceScope = board => board === "finance-total" || financeBoards.has(board);
const dimNamesFor = board => (isFinanceScope(board) ? financeNames : isConsumerScope(board) ? consumerNames : names);

// Real upstream/downstream board-or-track cross-reference map for instant navigation from company detail drawer
const relationMap = {
  equipment: { up: [{ label: "半导体材料", board: "materials" }], down: [{ label: "晶圆代工", board: "foundry" }, { label: "封装测试", board: "packaging" }] },
  materials: { up: [{ label: "有色与矿产", board: "resources", track: "res-metal" }], down: [{ label: "晶圆代工", board: "foundry" }, { label: "封装测试", board: "packaging" }] },
  computing: { up: [{ label: "晶圆代工", board: "foundry" }, { label: "封装测试", board: "packaging" }], down: [{ label: "数据中心服务器", board: "servers" }, { label: "机器人与自动化", board: "robotics" }] },
  memory: { up: [{ label: "晶圆代工", board: "foundry" }, { label: "封装测试", board: "packaging" }], down: [{ label: "数据中心服务器", board: "servers" }, { label: "高端 PCB", board: "pcb" }] },
  "analog-power": { up: [{ label: "半导体材料", board: "materials" }, { label: "晶圆代工", board: "foundry" }], down: [{ label: "电力电网与储能", board: "power-grid" }, { label: "机器人与自动化", board: "robotics" }] },
  foundry: { up: [{ label: "半导体设备", board: "equipment" }, { label: "半导体材料", board: "materials" }], down: [{ label: "封装测试", board: "packaging" }, { label: "算力芯片", board: "computing" }] },
  packaging: { up: [{ label: "晶圆代工", board: "foundry" }, { label: "测试设备", board: "equipment", track: "testing" }], down: [{ label: "高端 PCB", board: "pcb" }, { label: "数据中心服务器", board: "servers" }] },
  optics: { up: [{ label: "光芯片与元件", board: "optics", track: "optical-chip" }, { label: "光器件与配套设备", board: "optics", track: "optical-device" }], down: [{ label: "交换机与光网络", board: "optics", track: "optical-switch" }, { label: "数据中心服务器", board: "servers" }] },
  pcb: { up: [{ label: "封装测试", board: "packaging" }], down: [{ label: "数据中心服务器", board: "servers" }, { label: "光通信", board: "optics" }] },
  servers: { up: [{ label: "算力芯片", board: "computing" }, { label: "光通信", board: "optics" }, { label: "高端 PCB", board: "pcb" }, { label: "AI 电源与液冷", board: "power-grid", track: "ai-power" }], down: [] },
  "power-grid": { up: [{ label: "功率半导体", board: "analog-power" }, { label: "能源与高股息", board: "resources", track: "res-dividend" }], down: [{ label: "数据中心服务器", board: "servers" }] },
  robotics: { up: [{ label: "核心零部件", board: "robotics", track: "robo-parts" }, { label: "模拟与功率", board: "analog-power" }, { label: "算力芯片", board: "computing" }], down: [{ label: "机器人本体", board: "robotics", track: "robo-body" }] },
  healthcare: { up: [{ label: "CXO 研发制造", board: "healthcare", track: "hc-cxo" }], down: [{ label: "创新药", board: "healthcare", track: "hc-pharma" }, { label: "高端医疗器械", board: "healthcare", track: "hc-device" }] },
  resources: { up: [], down: [{ label: "电力电网与储能", board: "power-grid" }, { label: "半导体材料", board: "materials" }, { label: "黄金珠宝与零售", board: "retail-gold" }] },
  liquor: { up: [{ label: "农牧与出行文旅", board: "agri-travel" }], down: [{ label: "黄金珠宝与零售", board: "retail-gold" }, { label: "饮料乳品与啤酒", board: "beverage-dairy" }] },
  "beverage-dairy": { up: [{ label: "农牧与出行文旅", board: "agri-travel" }], down: [{ label: "黄金珠宝与零售", board: "retail-gold" }, { label: "食品调味与零食", board: "food-snack" }] },
  "food-snack": { up: [{ label: "农牧与出行文旅", board: "agri-travel" }], down: [{ label: "黄金珠宝与零售", board: "retail-gold" }] },
  appliances: { up: [{ label: "模拟与功率", board: "analog-power" }, { label: "有色与矿产", board: "resources", track: "res-metal" }], down: [{ label: "家居轻工与纺服", board: "home-apparel" }, { label: "黄金珠宝与零售", board: "retail-gold" }] },
  "home-apparel": { up: [{ label: "家电与消费出海", board: "appliances" }], down: [{ label: "黄金珠宝与零售", board: "retail-gold" }] },
  "beauty-pet": { up: [{ label: "医药与高端器械", board: "healthcare" }], down: [{ label: "黄金珠宝与零售", board: "retail-gold" }] },
  "retail-gold": { up: [{ label: "有色与矿产", board: "resources", track: "res-metal" }, { label: "食品调味与零食", board: "food-snack" }, { label: "美妆医美与宠物", board: "beauty-pet" }], down: [] },
  "agri-travel": { up: [], down: [{ label: "食品调味与零食", board: "food-snack" }, { label: "白酒", board: "liquor" }, { label: "饮料乳品与啤酒", board: "beverage-dairy" }] },
  banks: { up: [{ label: "红利与资源周期", board: "resources" }], down: [{ label: "券商与金融科技", board: "brokers" }, { label: "保险", board: "insurance" }, { label: "建材与基建央企", board: "building" }] },
  brokers: { up: [{ label: "银行", board: "banks" }], down: [{ label: "保险", board: "insurance" }, { label: "科技总榜", board: "tech" }] },
  insurance: { up: [{ label: "银行", board: "banks" }, { label: "券商与金融科技", board: "brokers" }], down: [{ label: "红利与资源周期", board: "resources" }, { label: "交运物流与公用红利", board: "transport-util" }] },
  "auto-ev": { up: [{ label: "电力电网与储能", board: "power-grid", track: "energy-storage" }, { label: "模拟与功率", board: "analog-power" }, { label: "化工与新材料", board: "chemicals" }], down: [{ label: "机器人与自动化", board: "robotics" }, { label: "交运物流与公用红利", board: "transport-util" }] },
  defense: { up: [{ label: "有色与战略矿产", board: "resources", track: "res-metal" }, { label: "化工与新材料", board: "chemicals" }, { label: "算力芯片", board: "computing" }], down: [{ label: "工程机械与轨交装备", board: "machinery" }] },
  machinery: { up: [{ label: "电力电网与储能", board: "power-grid" }, { label: "机器人与自动化", board: "robotics" }], down: [{ label: "建材与基建央企", board: "building" }, { label: "交运物流与公用红利", board: "transport-util" }] },
  chemicals: { up: [{ label: "红利与资源周期", board: "resources" }], down: [{ label: "汽车整车与智能驾驶", board: "auto-ev" }, { label: "建材与基建央企", board: "building" }, { label: "大消费总榜", board: "consumer-total" }] },
  building: { up: [{ label: "化工与新材料", board: "chemicals" }, { label: "工程机械与轨交装备", board: "machinery" }, { label: "银行", board: "banks" }], down: [{ label: "交运物流与公用红利", board: "transport-util" }, { label: "家居轻工与纺服", board: "home-apparel" }] },
  "transport-util": { up: [{ label: "建材与基建央企", board: "building" }, { label: "红利与资源周期", board: "resources" }], down: [{ label: "大消费总榜", board: "consumer-total" }, { label: "黄金珠宝与零售", board: "retail-gold" }] },
  "telecom-ai": { up: [{ label: "数据中心服务器", board: "servers" }, { label: "光通信", board: "optics" }, { label: "算力芯片", board: "computing" }], down: [{ label: "传媒游戏与数字营销", board: "media-game" }, { label: "券商与金融科技", board: "brokers" }] },
  "consumer-elec": { up: [{ label: "高端 PCB", board: "pcb" }, { label: "模拟与功率", board: "analog-power" }, { label: "光通信", board: "optics" }], down: [{ label: "汽车整车与智能驾驶", board: "auto-ev" }, { label: "机器人与自动化", board: "robotics" }] },
  "media-game": { up: [{ label: "电信运营商与 AI 软件", board: "telecom-ai" }, { label: "算力芯片", board: "computing" }], down: [{ label: "大消费总榜", board: "consumer-total" }] },
};

const opticsSubRelations = {
  "optical-chip": { up: [], down: [{ label: "光器件与配套设备", board: "optics", track: "optical-device" }, { label: "高速光模块", board: "optics", track: "optical-module" }] },
  "optical-device": { up: [{ label: "光芯片与元件", board: "optics", track: "optical-chip" }], down: [{ label: "高速光模块", board: "optics", track: "optical-module" }] },
  "optical-module": { up: [{ label: "光芯片与元件", board: "optics", track: "optical-chip" }, { label: "光器件与配套设备", board: "optics", track: "optical-device" }, { label: "光纤与空芯光纤", board: "optics", track: "optical-fiber" }], down: [{ label: "交换机与光网络", board: "optics", track: "optical-switch" }, { label: "数据中心服务器", board: "servers" }] },
  "optical-fiber": { up: [], down: [{ label: "高速光模块", board: "optics", track: "optical-module" }, { label: "交换机与光网络", board: "optics", track: "optical-switch" }] },
  "optical-switch": { up: [{ label: "高速光模块", board: "optics", track: "optical-module" }, { label: "高端 PCB", board: "pcb" }], down: [{ label: "数据中心服务器", board: "servers" }] },
};

let active;
let activeFilter = "all"; // all | dip | growth | watchlist
let activeSort = "score";
let scoreMode = "absolute"; // absolute | relative
let showQuadrant = false;
let quadrantBoardFilter = "all";
let pkSelection = []; // array of stock codes (max 2)
let macroSort = "revYoy";
let macroXAxis = "drawdown"; // drawdown | pe
let macroDipEngine = "all";
let screenerState = {
  preset: "all",
  scoreMode: "relative",
  minScore: "",
  maxPe: "",
  maxPb: "",
  minDrawdown: "",
  minDivYield: "",
  maxPct3y: "",
  minRevYoy: "",
  minProfitYoy: "",
  minCap: "",
  positiveOcf: false,
  engines: new Set(["tech", "manufacturing", "consumer", "finance", "cycle", "healthcare"]),
  sort: "score",
};
let watchlistTab = "all"; // all | starred | noted
let watchlistSort = "score";
let currentBriefBuilder = null;

function loadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch {
    return false;
  }
}

let watchlist = new Set(loadJson(WATCHLIST_KEY, []));
let userNotes = loadJson(NOTES_KEY, {});

function trackedCodes() {
  const set = new Set(watchlist);
  for (const [code, text] of Object.entries(userNotes)) {
    if (String(text || "").trim()) set.add(code);
  }
  return set;
}

function updateWatchBadge() {
  if (!navWatchCount) return;
  const n = trackedCodes().size;
  navWatchCount.textContent = String(n);
  navWatchCount.hidden = n === 0;
}

function safe(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function marketOf(code) {
  return marketData[code] ?? null;
}

function fmtCap(val) {
  return val == null ? pendingMarket : `${val.toLocaleString("zh-CN", { maximumFractionDigits: 1 })} 亿元`;
}

function fmtSigned(val, suffix = "%") {
  if (val == null) return pendingMarket;
  return `${val > 0 ? "+" : ""}${val.toFixed(1)}${suffix}`;
}

function fmtUnit(val, unit, digits = 2) {
  return val == null ? pendingMarket : `${val.toFixed(digits)} ${unit}`;
}

function fmtPe(val) {
  return val != null && val <= 0 ? "亏损／不适用" : fmtUnit(val, "倍");
}

function fmtYield(val) {
  return val == null ? pendingMarket : `${val.toFixed(2)}%`;
}

function pct3yMeta(pct) {
  if (pct == null) return { label: pendingMarket, cls: "thermo-mid" };
  if (pct <= 30) return { label: "低位偏便宜", cls: "thermo-low" };
  if (pct <= 70) return { label: "中位均衡", cls: "thermo-mid" };
  return { label: "高位偏贵", cls: "thermo-high" };
}

function fmtCompactYi(val) {
  if (val == null || !Number.isFinite(val)) return "";
  const a = Math.abs(val);
  if (a >= 10000) return `${(val / 10000).toFixed(2)}万`;
  if (a >= 100) return `${Math.round(val)}`;
  return val.toFixed(1);
}

function quoteStamp(market) {
  if (!market?.tradeDate) return pendingMarket;
  return [market.tradeDate, market.quoteTime].filter(Boolean).join(" ");
}

function quarterPeriod(market) {
  if (!market?.qReportDate) return pendingMarket;
  const month = Number(market.qReportDate.slice(5, 7));
  return `${market.qPeriod} · 1–${month} 月累计`;
}

function comparableGrowth(market) {
  return market?.qReportDate && market.qReportDate === latestQuarter?.qReportDate ? market.qRevYoy : null;
}

function trackMapFor(board) {
  if (board === "equipment") return tracks;
  if (board === "optics") return opticsTracks;
  return sectorTracks[board] ?? null;
}

function readRoute() {
  const [boardName, trackName] = window.location.hash.slice(1).split("/");
  if (!boardName || boardName === "macro") return { macro: true, screener: false, watchlistView: false, chain: null, board: null, track: null };
  if (boardName === "screener") return { macro: false, screener: true, watchlistView: false, chain: null, board: null, track: null };
  if (boardName === "watchlist") return { macro: false, screener: false, watchlistView: true, chain: null, board: null, track: null };
  if (boardName === "semiconductor") return { macro: false, screener: false, watchlistView: false, chain: "semiconductor", board: null, track: null };
  if (boardName === "optics-chain") return { macro: false, screener: false, watchlistView: false, chain: "optics", board: null, track: null };
  if (boardName === "power-chain") return { macro: false, screener: false, watchlistView: false, chain: "power", board: null, track: null };
  if (boardName === "robotics-chain") return { macro: false, screener: false, watchlistView: false, chain: "robotics", board: null, track: null };
  if (boardName === "healthcare-chain") return { macro: false, screener: false, watchlistView: false, chain: "healthcare", board: null, track: null };
  if (boardName === "consumer-chain") return { macro: false, screener: false, watchlistView: false, chain: "consumer", board: null, track: null };
  if (boardName === "finance-chain") return { macro: false, screener: false, watchlistView: false, chain: "finance", board: null, track: null };
  if (boardName === "manufacturing-chain") return { macro: false, screener: false, watchlistView: false, chain: "manufacturing", board: null, track: null };
  if (boardName === "cycle-chain") return { macro: false, screener: false, watchlistView: false, chain: "cycle", board: null, track: null };
  const board = Object.hasOwn(boards, boardName) ? boardName : "all-market";
  const tmap = trackMapFor(board);
  const track = tmap && Object.hasOwn(tmap, trackName) ? trackName : null;
  return { macro: false, screener: false, watchlistView: false, chain: null, board, track };
}

function setCurrent(link, selected) {
  if (!link) return;
  if (selected) {
    link.setAttribute("aria-current", "page");
    const group = link.closest(".nav-group");
    if (group?.classList.contains("is-collapsed")) {
      group.classList.remove("is-collapsed");
      group.querySelector(".nav-group-toggle")?.setAttribute("aria-expanded", "true");
    }
  } else {
    link.removeAttribute("aria-current");
  }
}

function routeName(board, track) {
  const tmap = trackMapFor(board);
  return track && tmap?.[track] ? tmap[track].title : boards[board].title;
}

function renderWeights(weights, board = null) {
  const parts = Object.entries(weights);
  const labels = dimNamesFor(board);
  return `
    <p class="weight-title">评分权重（满分 ${scoreScale} 分）</p>
    <div class="weight-bar" aria-hidden="true">
      ${parts.map(([part, weight]) => `<span class="${part}" style="flex-grow:${weight}"></span>`).join("")}
    </div>
    <div class="weight-key">
      ${parts.map(([part, weight]) => `<span><i class="${part}" aria-hidden="true"></i>${labels[part]} ${weight} 分</span>`).join("")}
    </div>`;
}

function renderTracks(board, selected) {
  const tmap = trackMapFor(board);
  tracksNav.hidden = !tmap;
  if (tracksNav.hidden) return;

  const tabs = [[null, "综合实力"], ...Object.entries(tmap).map(([key, item]) => [key, item.title])];
  tracksNav.innerHTML = tabs.map(([key, title]) => {
    const href = key ? `#${board}/${key}` : `#${board}`;
    const current = key === selected ? ' aria-current="page"' : "";
    return `<a href="${href}"${current}>${safe(title)}</a>`;
  }).join("");
}

function renderLeaders() {
  const top = active.entries.filter(entry => entry.rank <= 3);
  find("#leaders-heading").textContent = top.length < 3 ? "领先样本" : "榜单前三";
  const caption = find("#leader-caption");
  caption.textContent = active.track ? "技术与量产" : "综合实力";
  caption.hidden = Boolean(active.comparison);
  compareButton.hidden = !active.comparison;
  compareButton.textContent = active.comparison?.tied ? "对比并列第一" : "和第二名比";
  quadrantToggle.hidden = active.entries.length < 3;
  quadrantToggle.classList.toggle("is-active", showQuadrant);
  leaders.innerHTML = top.map(entry => {
    const m = marketOf(entry.company.code);
    const mLine = m?.marketCap != null
      ? `<span class="leader-market">${fmtCap(m.marketCap)} · PE ${fmtPe(m.pe)} · 回撤 ${fmtSigned(m.drawdown)}</span>`
      : "";
    return `
      <button type="button" class="leader-card" data-code="${entry.company.code}" aria-haspopup="dialog">
        <span class="rank-badge${entry.rank === 1 ? " first" : ""}" aria-label="第 ${entry.rank} 名">${entry.rank}</span>
        <span>
          <span class="leader-name">${safe(entry.company.name)}${watchlist.has(entry.company.code) ? ' <span class="star-mark">★</span>' : ""}</span>
          <span class="leader-meta">${safe(boards[entry.company.board].title)} · ${entry.company.code}</span>
          ${mLine}
        </span>
        <span class="leader-score">${entry.total}<small>分</small></span>
        <span class="leader-reason">${safe(entry.scope.reason)}</span>
      </button>`;
  }).join("");
}

function filteredEntriesForView() {
  const query = search.value.trim().normalize("NFKC").toLowerCase();
  return active.entries.filter(entry => {
    const { company } = entry;
    const m = marketOf(company.code);
    if (activeFilter === "dip" && !(entry.total >= HIGH_SCORE && m?.drawdown != null && m.drawdown <= -20)) return false;
    if (activeFilter === "growth" && !(comparableGrowth(m) >= 30)) return false;
    if (activeFilter === "watchlist" && !watchlist.has(company.code)) return false;
    if (!query) return true;
    const boardTitle = boards[company.board].title.toLowerCase();
    return company.name.toLowerCase().includes(query)
      || company.formerName?.toLowerCase().includes(query)
      || company.code.includes(query)
      || (aggregateBoards.has(active.board) && boardTitle.includes(query));
  });
}

function renderQuadrant() {
  if (!active || !showQuadrant || active.entries.length < 3) {
    quadrantSection.hidden = true;
    return;
  }
  quadrantSection.hidden = false;

  const baseEntries = filteredEntriesForView();
  const isAgg = aggregateBoards.has(active.board);
  const availBoards = isAgg
    ? [...new Set(baseEntries.map(e => e.company.board))]
    : [];
  if (quadrantBoardFilter !== "all" && !availBoards.includes(quadrantBoardFilter)) {
    quadrantBoardFilter = "all";
  }

  const scoped = quadrantBoardFilter === "all"
    ? baseEntries
    : baseEntries.filter(e => e.company.board === quadrantBoardFilter);

  const pts = scoped.map(e => {
    const m = marketOf(e.company.code);
    return { entry: e, m, score: e.total, growth: comparableGrowth(m), drawdown: m?.drawdown, mcap: m?.marketCap };
  }).filter(p => p.growth != null);

  const boardSelectHtml = isAgg
    ? `<select id="quadrant-board-select" class="sort-select" aria-label="按板块聚焦四象限">
         <option value="all">全部板块 (${baseEntries.length})</option>
         ${availBoards.map(b => `<option value="${safe(b)}"${quadrantBoardFilter === b ? " selected" : ""}>${safe(boards[b].title)}</option>`).join("")}
       </select>`
    : "";

  if (!pts.length) {
    quadrantSection.innerHTML = `
      <div class="quadrant-card">
        <div class="quadrant-head">
          <div><h3>产业实力 × ${safe(quarterLabel)}营收增速</h3><p class="caption">当前筛选条件下暂无同期季报增速数据。</p></div>
          <div class="quadrant-controls">${boardSelectHtml}<button type="button" class="button outline" id="quadrant-close">收起</button></div>
        </div>
      </div>`;
    return;
  }

  // Adaptive non-clamping axes (1000-point scale):
  // X: expand dense 760–1000 score region across 76% of width.
  // Y: linear below +60%; when extreme high-growth outliers (>85%) exist, log-compress +60%..yTop so NO dot hits a flat ceiling.
  const W = 860, H = 430, padL = 58, padR = 26, padT = 28, padB = 44;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const splitXFrac = 0.24; // score 380..760 -> 24% width; score 760..1005 -> 76% width
  const xOf = s => {
    const v = Math.max(380, Math.min(1005, s));
    const frac = v <= 760
      ? ((v - 380) / (760 - 380)) * splitXFrac
      : splitXFrac + ((v - 760) / (1005 - 760)) * (1 - splitXFrac);
    return padL + frac * plotW;
  };

  const rawMinG = Math.min(...pts.map(p => p.growth));
  const rawMaxG = Math.max(...pts.map(p => p.growth));
  const yMin = Math.min(-35, Math.floor((rawMinG - 5) / 10) * 10);
  const useLogUpper = rawMaxG > 85;
  const yTop = useLogUpper
    ? Math.max(160, Math.ceil((rawMaxG + 20) / 50) * 50)
    : Math.max(50, Math.ceil((rawMaxG + 10) / 10) * 10);
  const splitYFrac = 0.62;
  const logK = 50;
  const logDenom = useLogUpper ? Math.log(1 + (yTop - 60) / logK) : 1;

  const yOf = g => {
    const v = Math.max(yMin, Math.min(yTop, g));
    let frac;
    if (!useLogUpper) {
      frac = (v - yMin) / (yTop - yMin);
    } else if (v <= 60) {
      frac = ((v - yMin) / (60 - yMin)) * splitYFrac;
    } else {
      frac = splitYFrac + (Math.log(1 + (v - 60) / logK) / logDenom) * (1 - splitYFrac);
    }
    return H - padB - frac * plotH;
  };

  const midX = xOf(HIGH_SCORE);
  const midY = yOf(20);

  // Compute screen positions + tiny deterministic jitter ONLY for near-identical (score, growth) dots
  const seenCoords = new Map();
  const plotted = pts.map(p => {
    let cx = xOf(p.score);
    let cy = yOf(p.growth);
    const key = `${Math.round(cx / 4)},${Math.round(cy / 4)}`;
    const count = seenCoords.get(key) ?? 0;
    seenCoords.set(key, count + 1);
    if (count > 0) {
      const angle = count * 2.39996;
      const dist = Math.min(11, 4.5 + count * 2.2);
      cx = Math.max(padL + 8, Math.min(W - padR - 8, cx + Math.cos(angle) * dist));
      cy = Math.max(padT + 8, Math.min(H - padB - 8, cy + Math.sin(angle) * dist));
    }
    const r = p.mcap >= 2000 ? 7.2 : p.mcap >= 500 ? 5.8 : 4.6;
    const isDip = p.drawdown != null && p.drawdown <= -20 && p.score >= HIGH_SCORE;
    const fill = p.score >= HIGH_SCORE && p.growth >= 20 ? "#1f5cd1" : p.score >= HIGH_SCORE ? "#17807c" : p.growth >= 20 ? "#7c52cc" : "#7e91ab";
    const priority = (watchlist.has(p.entry.company.code) ? 500 : 0)
      + (p.entry.rank <= 3 ? 220 : 0)
      + (p.mcap >= 2000 ? 130 : p.mcap >= 800 ? 70 : 0)
      + (p.growth >= 120 ? 90 : 0)
      + p.score / 10;
    return { ...p, cx, cy, r, isDip, fill, priority };
  });

  // Collision-free greedy label placement (0 label overlaps and 0 border clips guaranteed)
  const placedBoxes = [
    { x1: W - padR - 180, y1: padT, x2: W - padR, y2: padT + 22 },
    { x1: W - padR - 190, y1: H - padB - 22, x2: W - padR, y2: H - padB },
    { x1: padL, y1: padT, x2: padL + 95, y2: padT + 22 },
    { x1: padL, y1: H - padB - 22, x2: padL + 95, y2: H - padB },
  ];
  const overlaps = (a, b) => !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
  const maxLabels = plotted.length <= 24 ? plotted.length : 24;
  const labelMap = new Map();

  const sortedForLabels = [...plotted].sort((a, b) => b.priority - a.priority);
  for (const p of sortedForLabels) {
    if (labelMap.size >= maxLabels) break;
    const text = p.entry.company.name;
    const lw = text.length * 10.6 + 6;
    const lh = 14;
    const nearRight = p.cx + p.r + 5 + lw > W - padR - 4;
    const candidates = nearRight
      ? [
          { x: p.cx - p.r - 4, y: p.cy + 3.5, anchor: "end", box: { x1: p.cx - p.r - 4 - lw, y1: p.cy - 8, x2: p.cx - p.r - 2, y2: p.cy + 7 } },
          { x: p.cx, y: p.cy - p.r - 4, anchor: "middle", box: { x1: p.cx - lw / 2, y1: p.cy - p.r - 4 - lh, x2: p.cx + lw / 2, y2: p.cy - p.r - 2 } },
          { x: p.cx, y: p.cy + p.r + 12, anchor: "middle", box: { x1: p.cx - lw / 2, y1: p.cy + p.r + 1, x2: p.cx + lw / 2, y2: p.cy + p.r + 15 } },
        ]
      : [
          { x: p.cx + p.r + 4, y: p.cy + 3.5, anchor: "start", box: { x1: p.cx + p.r + 2, y1: p.cy - 8, x2: p.cx + p.r + 4 + lw, y2: p.cy + 7 } },
          { x: p.cx - p.r - 4, y: p.cy + 3.5, anchor: "end", box: { x1: p.cx - p.r - 4 - lw, y1: p.cy - 8, x2: p.cx - p.r - 2, y2: p.cy + 7 } },
          { x: p.cx, y: p.cy - p.r - 4, anchor: "middle", box: { x1: p.cx - lw / 2, y1: p.cy - p.r - 4 - lh, x2: p.cx + lw / 2, y2: p.cy - p.r - 2 } },
          { x: p.cx, y: p.cy + p.r + 12, anchor: "middle", box: { x1: p.cx - lw / 2, y1: p.cy + p.r + 1, x2: p.cx + lw / 2, y2: p.cy + p.r + 15 } },
        ];
    for (const cand of candidates) {
      const b = cand.box;
      if (b.x1 < padL + 2 || b.x2 > W - padR - 2 || b.y1 < padT + 2 || b.y2 > H - padB - 2) continue;
      if (placedBoxes.some(existing => overlaps(b, existing))) continue;
      placedBoxes.push({ x1: b.x1 - 2.5, y1: b.y1 - 2, x2: b.x2 + 2.5, y2: b.y2 + 2 });
      labelMap.set(p.entry.company.code, cand);
      break;
    }
  }

  // Render all dots first, then all static labels in a dedicated top layer so circles never obscure labels
  const dotsSvg = plotted.map(p => `
      <g class="q-dot" data-code="${p.entry.company.code}" data-cx="${p.cx.toFixed(1)}" data-cy="${p.cy.toFixed(1)}" data-r="${p.r}" tabindex="0" role="button" aria-label="${safe(p.entry.company.name)}，实力 ${p.score} 分，营收同比 ${fmtSigned(p.growth)}">
        <circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="${p.r}" fill="${p.fill}" fill-opacity="0.86" stroke="${p.isDip ? "#d97706" : "#fff"}" stroke-width="${p.isDip ? "2.1" : "1.2"}"></circle>
      </g>`).join("");

  const labelsSvg = plotted.map(p => {
    const lbl = labelMap.get(p.entry.company.code);
    return lbl
      ? `<text class="q-label" x="${lbl.x.toFixed(1)}" y="${lbl.y.toFixed(1)}" text-anchor="${lbl.anchor}" font-size="10.4" font-weight="650" fill="#1b2d4a">${safe(p.entry.company.name)}</text>`
      : "";
  }).join("");

  const xTicks = [450, 600, 760, HIGH_SCORE, 900, 950, 1000];
  const yTicks = useLogUpper
    ? [yMin <= -30 ? -30 : yMin, 0, 20, 60, 150, ...(yTop >= 350 ? [400] : [yTop])]
    : [-30, 0, 20, 40, 60, 80].filter(t => t >= yMin && t <= yTop);

  quadrantSection.innerHTML = `
    <div class="quadrant-card">
      <div class="quadrant-head">
        <div>
          <h3>产业实力 × ${safe(quarterLabel)}营收增速 <span class="caption">（当前显示 ${plotted.length} 家，标注 ${labelMap.size} 家）</span></h3>
          <p>实力中线 ${HIGH_SCORE} 分（满分 ${scoreScale}）、增速中线 +20%；高分与高增区间平滑展宽，自动避让重影标签。橙圈为实力 ≥${HIGH_SCORE} 且距 52 周高点回撤 ≥20%，<strong>悬停任意圆点浮现名称与明细，点击看年报详情</strong>。</p>
        </div>
        <div class="quadrant-controls">
          ${boardSelectHtml}
          <button type="button" class="button outline" id="quadrant-close">收起</button>
        </div>
      </div>
      <div class="quadrant-inspect" id="quadrant-inspect" role="status">
        <span class="caption">把鼠标移到任意圆点上查看：公司简称 · 板块 · 实力分 · ${safe(quarterLabel)}营收/净利同比 · 总市值 · PE · 52 周回撤</span>
      </div>
      <div class="quadrant-svg-wrap">
        <svg viewBox="0 0 ${W} ${H}" class="quadrant-svg" role="img" aria-label="产业实力与业绩增速四象限散点图">
          <rect x="${midX}" y="${padT}" width="${W - padR - midX}" height="${midY - padT}" fill="#eef5ff" fill-opacity="0.7"></rect>
          <rect x="${midX}" y="${midY}" width="${W - padR - midX}" height="${H - padB - midY}" fill="#eefaf8" fill-opacity="0.6"></rect>
          <rect x="${padL}" y="${padT}" width="${midX - padL}" height="${midY - padT}" fill="#f6f3fe" fill-opacity="0.5"></rect>
          <rect x="${padL}" y="${midY}" width="${midX - padL}" height="${H - padB - midY}" fill="#f8f9fc"></rect>
          ${yTicks.map(t => `<line x1="${padL}" y1="${yOf(t).toFixed(1)}" x2="${W - padR}" y2="${yOf(t).toFixed(1)}" stroke="${t === 20 ? "#8da7cf" : "#e7edf6"}" stroke-dasharray="${t === 20 ? "4 4" : t === 60 && useLogUpper ? "2 3" : ""}" />`).join("")}
          ${xTicks.map(t => `<line x1="${xOf(t).toFixed(1)}" y1="${padT}" x2="${xOf(t).toFixed(1)}" y2="${H - padB}" stroke="${t === HIGH_SCORE ? "#8da7cf" : "#e7edf6"}" stroke-dasharray="${t === HIGH_SCORE ? "4 4" : t === 760 ? "2 3" : ""}" />`).join("")}
          <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#c2d0e3"></line>
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#c2d0e3"></line>
          <text x="${W - padR - 8}" y="${padT + 16}" text-anchor="end" font-size="11" font-weight="760" fill="#1c4fb0">强实力 + 高成长（核心进攻）</text>
          <text x="${W - padR - 8}" y="${H - padB - 8}" text-anchor="end" font-size="11" font-weight="760" fill="#12686c">强实力 + 稳健/筑底（龙头防御）</text>
          <text x="${padL + 8}" y="${padT + 16}" font-size="11" font-weight="720" fill="#6444a8">高成长黑马</text>
          <text x="${padL + 8}" y="${H - padB - 8}" font-size="10.5" fill="#71839c">观察/承压区</text>
          ${xTicks.map(t => `<text x="${xOf(t).toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" font-size="10" font-weight="${t === HIGH_SCORE ? "750" : "500"}" fill="${t === HIGH_SCORE ? "#1c4fb0" : "#6d7f97"}">${t}</text>`).join("")}
          <text x="${(padL + W - padR) / 2}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#52647c">产业实力分（满分 ${scoreScale}，760–1000 区间展宽，${HIGH_SCORE} 分为基准线） →</text>
          ${yTicks.map(t => `<text x="${padL - 7}" y="${(yOf(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="${t === 20 ? "750" : "500"}" fill="${t === 20 ? "#1c4fb0" : "#6d7f97"}">${t > 0 ? "+" + t : t}%</text>`).join("")}
          <text x="14" y="${(padT + H - padB) / 2}" text-anchor="middle" font-size="10.5" fill="#52647c" transform="rotate(-90 14 ${(padT + H - padB) / 2})">累计营收同比${useLogUpper ? "（+60% 以上对数压缩）" : ""} →</text>
          <g class="q-dots-layer">${dotsSvg}</g>
          <g class="q-labels-layer" aria-hidden="true">${labelsSvg}</g>
          <g class="q-hover-layer" id="q-hover-layer" pointer-events="none"></g>
        </svg>
      </div>
    </div>`;
}

function renderFilterBar() {
  if (!active) return;
  const total = active.entries.length;
  const dipCount = active.entries.filter(e => {
    const m = marketOf(e.company.code);
    return e.total >= HIGH_SCORE && m?.drawdown != null && m.drawdown <= -20;
  }).length;
  const growthCount = active.entries.filter(e => {
    return comparableGrowth(marketOf(e.company.code)) >= 30;
  }).length;
  const watchCount = active.entries.filter(e => watchlist.has(e.company.code)).length;

  const filters = [
    ["all", `全部 (${total})`],
    ["dip", `退潮淘金 · 实力≥${HIGH_SCORE} & 回撤≥20% (${dipCount})`],
    ["growth", `${quarterLabel}营收同比 ≥30% (${growthCount})`],
    ["watchlist", `★ 我的自选 (${watchCount})`],
  ];

  const backupBtns = activeFilter === "watchlist" || watchlist.size > 0
    ? `<div class="filter-tools">
         <button type="button" class="filter-tool-btn" id="export-notes-btn" title="导出自选与笔记 JSON">导出笔记</button>
         <button type="button" class="filter-tool-btn" id="import-notes-btn" title="导入自选与笔记 JSON">导入</button>
       </div>`
    : "";

  filterBar.innerHTML = `
    <div class="filter-pills" role="group" aria-label="快捷筛选">
      ${filters.map(([id, label]) => `<button type="button" class="filter-pill${activeFilter === id ? " active" : ""}" data-filter="${id}">${safe(label)}</button>`).join("")}
    </div>
    ${backupBtns}`;
}

function pkPoolEntries() {
  return active?.entries ?? rankBoard("all-market", null, screenerState.scoreMode);
}

function renderPkBar() {
  if (pkSelection.length === 0) {
    pkBar.hidden = true;
    return;
  }
  const pool = pkPoolEntries();
  const picked = pkSelection.map(code => pool.find(e => e.company.code === code)).filter(Boolean);
  if (!picked.length) {
    pkSelection = [];
    pkBar.hidden = true;
    return;
  }
  pkBar.hidden = false;
  pkBar.innerHTML = `
    <div class="pk-bar-inner">
      <span class="pk-bar-label">自由 PK（${picked.length}/2）</span>
      <div class="pk-chips">
        ${picked.map(e => `<span class="pk-chip">${safe(e.company.name)} <b>${e.total}分</b><button type="button" data-pk-remove="${e.company.code}" aria-label="移除 ${safe(e.company.name)}">×</button></span>`).join("")}
        ${picked.length === 1 ? '<span class="pk-hint">再勾选 1 家即可对比</span>' : ""}
      </div>
      <div class="pk-actions">
        <button type="button" class="button compare-button" id="pk-go" ${picked.length < 2 ? "disabled" : ""}>开始 PK</button>
        <button type="button" class="button outline" id="pk-clear">清空</button>
      </div>
    </div>`;
}

function financeMetricSummary(company) {
  const fm = company.financeMetrics;
  if (!fm) return "";
  if (company.board === "banks") {
    return [fm.nim ? `息差 ${fm.nim}` : "", fm.npl ? `不良 ${fm.npl}` : "", fm.roe ? `ROE ${fm.roe}` : ""].filter(Boolean).slice(0, 2).join(" · ");
  }
  if (company.board === "brokers") {
    return [fm.roe ? `ROE ${fm.roe}` : "", fm.netCapital ? `净资本 ${fm.netCapital}` : fm.brokerageRev ? `经纪 ${fm.brokerageRev}` : ""].filter(Boolean).slice(0, 2).join(" · ");
  }
  if (company.board === "insurance") {
    return [fm.nbvYoy ? `NBV ${fm.nbvYoy}` : "", fm.cor ? `COR ${fm.cor}` : fm.roe ? `ROE ${fm.roe}` : ""].filter(Boolean).slice(0, 2).join(" · ");
  }
  return "";
}

function renderTable() {
  const query = search.value.trim().normalize("NFKC").toLowerCase();
  let entries = filteredEntriesForView();

  if (activeSort !== "score") {
    entries = [...entries].sort((a, b) => {
      const ma = marketOf(a.company.code) ?? {};
      const mb = marketOf(b.company.code) ?? {};
      if (activeSort === "mcap") return (mb.marketCap ?? -1) - (ma.marketCap ?? -1);
      if (activeSort === "drawdown") return (ma.drawdown ?? 999) - (mb.drawdown ?? 999);
      if (activeSort === "growth") return (comparableGrowth(mb) ?? -Infinity) - (comparableGrowth(ma) ?? -Infinity);
      if (activeSort === "pe") {
        const pa = ma.pe > 0 ? ma.pe : Infinity;
        const pb = mb.pe > 0 ? mb.pe : Infinity;
        return pa - pb;
      }
      return 0;
    });
  }

  const count = (query || activeFilter !== "all") ? `${entries.length} / ${active.entries.length} 家` : `${entries.length} 家`;
  find("#result-count").textContent = count;
  find("#ranking-table").hidden = entries.length === 0;
  find("#no-results").hidden = entries.length !== 0;

  body.innerHTML = entries.map(entry => {
    const { company, scope, rank, total } = entry;
    const m = marketOf(company.code);
    const metric = active.track ? scope.facts[0][1] : amount(company.financials[0]);
    const isStar = watchlist.has(company.code);
    const hasNote = Boolean(userNotes[company.code]?.trim());
    const isPk = pkSelection.includes(company.code);

    const mcapText = `<strong>${fmtCap(m?.marketCap)}</strong>`;
    const isFinRow = financeBoards.has(company.board);
    const valLine = isFinRow
      ? `PB ${fmtUnit(m?.pb, "x", 2)} · PE ${fmtPe(m?.pe)}`
      : `PE ${fmtPe(m?.pe)}`;
    const peDdText = m?.tradeDate
      ? `<div class="company-meta">${valLine} · <span class="${m.drawdown <= -20 ? "dd-deep" : ""}">回撤 ${fmtSigned(m.drawdown)}</span>${m.tradeDate !== marketSnapshotDate ? ` · ${safe(m.tradeDate)}` : ""}</div>`
      : "";
    const finHint = !active.track && isFinRow ? financeMetricSummary(company) : "";
    const growthHtml = m?.qRevYoy != null
      ? `<span class="growth-val ${m.qRevYoy >= 0 ? "pos" : "neg"}">${fmtSigned(m.qRevYoy)}</span><div class="company-meta">归母净利 ${fmtSigned(m.qProfitYoy)}${m.qReportDate !== latestQuarter?.qReportDate ? ` · ${safe(m.qPeriod)}` : ""}</div>`
      : `<span class="company-meta">${pendingMarket}</span>`;

    return `
      <tr data-code="${company.code}" class="${isPk ? "is-pk-picked" : ""}">
        <td><span class="rank-badge${rank === 1 ? " first" : ""}">${rank}</span></td>
        <td class="company-cell">
          <button type="button" class="company-button" data-code="${company.code}" aria-label="查看${safe(company.name)}的评分依据" aria-haspopup="dialog">${safe(company.name)}${isStar ? ' <span class="star-mark" title="已关注">★</span>' : ""}${hasNote ? ' <span class="note-dot" title="已有笔记"></span>' : ""}</button>
          <span class="company-meta">${company.code}${aggregateBoards.has(active.board) ? " · " + safe(boards[company.board].title) : ""}</span>
        </td>
        <td class="position-column">${safe(scope.reason)}</td>
        <td class="metric-column">${safe(metric)}${active.track ? `<div class="company-meta">${safe(scope.facts[0][0])}</div>` : finHint ? `<div class="company-meta">${safe(finHint)}</div>` : ""}</td>
        <td class="market-column">${mcapText}${peDdText}</td>
        <td class="growth-column">${growthHtml}</td>
        <td class="score-column"><span class="score">${total}</span><div class="score-rail" aria-hidden="true"><span style="width:${(total / scoreScale * 100).toFixed(1)}%"></span></div>${entry.calibrated && entry.absoluteTotal !== total ? `<div class="company-meta">绝对 ${entry.absoluteTotal}</div>` : ""}</td>
        <td class="action-column">
          <button type="button" class="pk-toggle-btn${isPk ? " picked" : ""}" data-pk-toggle="${company.code}" aria-pressed="${isPk}" title="勾选两家自由 PK">${isPk ? "已选" : "+比"}</button>
        </td>
      </tr>`;
  }).join("");
}

const MACRO_ENGINES = [
  {
    id: "tech",
    title: "硬科技与 TMT",
    subtitle: "半导体、光通信、运营商 AI 软件、消费电子与传媒",
    boards: techBoards,
    color: "#1f5cd1",
    badgeClass: "eng-tech",
    boardHref: "#tech",
    boardLabel: "科技与 TMT 总榜",
    chainHref: "#semiconductor",
    chainLabel: "半导体链",
  },
  {
    id: "manufacturing",
    title: "高端制造出海",
    subtitle: "汽车智驾、军工、工程机械、储能机器人",
    boards: manufacturingBoards,
    color: "#127a78",
    badgeClass: "eng-cycle",
    boardHref: "#manufacturing-total",
    boardLabel: "制造总榜",
    chainHref: "#manufacturing-chain",
    chainLabel: "制造全景",
  },
  {
    id: "consumer",
    title: "大消费内需与出海",
    subtitle: "白酒食饮、家电出海、美妆宠物与零售",
    boards: consumerBoards,
    color: "#d97706",
    badgeClass: "eng-consumer",
    boardHref: "#consumer-total",
    boardLabel: "消费总榜",
    chainHref: "#consumer-chain",
    chainLabel: "消费全景",
  },
  {
    id: "finance",
    title: "大金融压舱石",
    subtitle: "银行、券商金融科技与五大险企",
    boards: financeBoards,
    color: "#b8324f",
    badgeClass: "eng-finance",
    boardHref: "#finance-total",
    boardLabel: "金融总榜",
    chainHref: "#finance-chain",
    chainLabel: "金融全景",
  },
  {
    id: "cycle",
    title: "顺周期与资源基建",
    subtitle: "化工新材、建材基建、交运公用与资源",
    boards: cycleBoards,
    color: "#6d4fc2",
    badgeClass: "eng-dividend",
    boardHref: "#cycle-total",
    boardLabel: "顺周期总榜",
    chainHref: "#cycle-chain",
    chainLabel: "宏观传导",
  },
  {
    id: "healthcare",
    title: "医药与高端器械",
    subtitle: "CXO、创新药出海 BD 与高端影像耗材",
    boards: new Set(["healthcare"]),
    color: "#166534",
    badgeClass: "eng-health",
    boardHref: "#healthcare",
    boardLabel: "医药器械榜",
    chainHref: "#healthcare-chain",
    chainLabel: "医药链",
  },
];

function median(values) {
  const arr = values.filter(v => Number.isFinite(v)).sort((a, b) => a - b);
  if (!arr.length) return null;
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
}

function fmtMacroCap(yi) {
  if (!Number.isFinite(yi) || yi <= 0) return pendingMarket;
  return yi >= 10000
    ? `${(yi / 10000).toFixed(2)} 万亿`
    : `${Math.round(yi).toLocaleString("zh-CN")} 亿`;
}

function growthHeatClass(val) {
  if (val == null) return "heat-flat";
  if (val >= 25) return "heat-hot";
  if (val >= 8) return "heat-warm";
  if (val >= 0) return "heat-flat";
  return "heat-cool";
}

function engineOfBoard(boardId) {
  return MACRO_ENGINES.find(e => e.boards.has(boardId)) ?? MACRO_ENGINES[0];
}

function computeMacroSnapshot() {
  const allEntries = rankBoard("all-market");
  const leafBoards = Object.keys(boards).filter(b => !aggregateBoards.has(b));
  const statsOf = list => {
    const markets = list.map(e => marketOf(e.company.code)).filter(Boolean);
    const totalCap = markets.reduce((sum, m) => sum + (m.marketCap ?? 0), 0);
    const revYoy = median(markets.map(m => comparableGrowth(m)));
    const profitYoy = median(markets.map(m => (m.qReportDate === latestQuarter?.qReportDate ? m.qProfitYoy : null)));
    const pe = median(markets.map(m => (m.pe > 0 ? m.pe : null)));
    const pb = median(markets.map(m => (m.pb > 0 ? m.pb : null)));
    const drawdown = median(markets.map(m => m.drawdown));
    const avgScore = list.length ? list.reduce((s, e) => s + e.total, 0) / list.length : 0;
    const dips = list.filter(e => {
      const m = marketOf(e.company.code);
      return e.total >= HIGH_SCORE && m?.drawdown != null && m.drawdown <= -20;
    });
    return { count: list.length, totalCap, revYoy, profitYoy, pe, pb, drawdown, avgScore, dipCount: dips.length, dips };
  };

  const engines = MACRO_ENGINES.map(eng => {
    const list = allEntries.filter(e => eng.boards.has(e.company.board));
    return { ...eng, ...statsOf(list) };
  });

  const sectors = leafBoards.map(boardId => {
    const list = rankBoard(boardId);
    const eng = engineOfBoard(boardId);
    return {
      board: boardId,
      title: boards[boardId].title,
      engine: eng,
      leaders: list.slice(0, 2),
      ...statsOf(list),
    };
  });

  const allStats = statsOf(allEntries);
  const allDips = [...allStats.dips].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return (marketOf(a.company.code)?.drawdown ?? 0) - (marketOf(b.company.code)?.drawdown ?? 0);
  });

  return { allEntries, allStats, engines, sectors, allDips };
}

function renderMacroBubbleSvg(sectors) {
  const pts = sectors.filter(s => s.revYoy != null && (macroXAxis === "drawdown" ? s.drawdown != null : s.pe != null));
  const W = 860, H = 395, padL = 58, padR = 26, padT = 26, padB = 44;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const usePe = macroXAxis === "pe";
  const rawMaxPe = usePe ? Math.max(...pts.map(p => p.pe), 60) : 0;
  const peCap = Math.min(120, Math.ceil((rawMaxPe + 10) / 20) * 20);
  const xMin = usePe ? 5 : Math.min(-42, Math.floor((Math.min(...pts.map(p => p.drawdown), -35) - 3) / 5) * 5);
  const xMax = usePe ? peCap : 0;
  const xOf = val => {
    if (!usePe) {
      const v = Math.max(xMin, Math.min(0, val));
      return padL + ((v - xMin) / (0 - xMin)) * plotW;
    }
    const v = Math.max(5, Math.min(peCap, val));
    const split = 0.65; // 5..45x gets 65% width; 45..peCap gets right 35%
    const frac = v <= 45
      ? ((v - 5) / 40) * split
      : split + (Math.log(1 + (v - 45) / 25) / Math.log(1 + Math.max(1, peCap - 45) / 25)) * (1 - split);
    return padL + frac * plotW;
  };

  const rawMinY = Math.min(...pts.map(p => p.revYoy), -10);
  const rawMaxY = Math.max(...pts.map(p => p.revYoy), 40);
  const yMin = Math.min(-15, Math.floor((rawMinY - 4) / 5) * 5);
  const useLogY = rawMaxY > 55;
  const yTop = useLogY ? Math.ceil((rawMaxY + 10) / 20) * 20 : Math.ceil((rawMaxY + 6) / 10) * 10;
  const yOf = g => {
    const v = Math.max(yMin, Math.min(yTop, g));
    let frac;
    if (!useLogY) frac = (v - yMin) / (yTop - yMin);
    else if (v <= 35) frac = ((v - yMin) / (35 - yMin)) * 0.64;
    else frac = 0.64 + (Math.log(1 + (v - 35) / 25) / Math.log(1 + (yTop - 35) / 25)) * 0.36;
    return H - padB - frac * plotH;
  };

  const midX = xOf(usePe ? 30 : -20);
  const midY = yOf(15);

  const plotted = pts.map(s => {
    const xv = usePe ? s.pe : s.drawdown;
    const cx = xOf(xv);
    const cy = yOf(s.revYoy);
    const r = Math.max(6.5, Math.min(18, Math.sqrt(s.totalCap / 180) + 5));
    return { ...s, cx, cy, r, xv };
  });

  // Collision-free labels for sector bubbles
  const boxes = [
    { x1: W - padR - 155, y1: padT, x2: W - padR, y2: padT + 20 },
    { x1: padL, y1: padT, x2: padL + 155, y2: padT + 20 },
    { x1: padL, y1: H - padB - 20, x2: padL + 135, y2: H - padB },
    { x1: W - padR - 135, y1: H - padB - 20, x2: W - padR, y2: H - padB },
  ];
  const ov = (a, b) => !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
  const labelMap = new Map();
  for (const p of [...plotted].sort((a, b) => b.totalCap - a.totalCap)) {
    const lw = p.title.length * 10.6 + 6;
    const lh = 14;
    const cands = [
      { x: p.cx + p.r + 4, y: p.cy + 3.5, anchor: "start", box: { x1: p.cx + p.r + 2, y1: p.cy - 7, x2: p.cx + p.r + 4 + lw, y2: p.cy + 7 } },
      { x: p.cx - p.r - 4, y: p.cy + 3.5, anchor: "end", box: { x1: p.cx - p.r - 4 - lw, y1: p.cy - 7, x2: p.cx - p.r - 2, y2: p.cy + 7 } },
      { x: p.cx, y: p.cy - p.r - 4, anchor: "middle", box: { x1: p.cx - lw / 2, y1: p.cy - p.r - 4 - lh, x2: p.cx + lw / 2, y2: p.cy - p.r - 2 } },
      { x: p.cx, y: p.cy + p.r + 12, anchor: "middle", box: { x1: p.cx - lw / 2, y1: p.cy + p.r + 1, x2: p.cx + lw / 2, y2: p.cy + p.r + 15 } },
    ];
    for (const c of cands) {
      const b = c.box;
      if (b.x1 < padL + 2 || b.x2 > W - padR - 2 || b.y1 < padT + 2 || b.y2 > H - padB - 2) continue;
      if (boxes.some(e => ov(b, e))) continue;
      boxes.push({ x1: b.x1 - 2, y1: b.y1 - 2, x2: b.x2 + 2, y2: b.y2 + 2 });
      labelMap.set(p.board, c);
      break;
    }
  }

  const xTicks = usePe
    ? [10, 20, 30, 45, 70, peCap].filter((v, i, a) => v <= peCap && a.indexOf(v) === i)
    : (xMin <= -55
        ? [xMin, -60, -40, -20, 0]
        : [xMin, -30, -20, -10, 0]).filter((v, i, a) => v >= xMin && a.indexOf(v) === i);
  const yTicks = useLogY
    ? [-10, 0, 15, 35, 70, yTop].filter((v, i, a) => v >= yMin && v <= yTop && a.indexOf(v) === i)
    : [-10, 0, 15, 30, 45].filter(v => v >= yMin && v <= yTop);

  const qTL = usePe ? "高增低估（GARP 甜区）" : "高景气 + 深回撤（黄金坑）";
  const qTR = usePe ? "高景气 + 高估值（趋势进攻）" : "高景气 + 近新高（强势主线）";
  const qBL = usePe ? "稳健低估（红利/筑底）" : "低增速 + 深回撤（左侧磨底）";
  const qBR = usePe ? "低增速 + 偏高估值" : "低增速 + 稳健抗跌（防卫）";

  return `
    <svg viewBox="0 0 ${W} ${H}" class="quadrant-svg" role="img" aria-label="${sectors.length} 个细分板块宏观景气度与估值回撤气泡图">
      <rect x="${padL}" y="${padT}" width="${midX - padL}" height="${midY - padT}" fill="#eef7f4" fill-opacity="0.72"></rect>
      <rect x="${midX}" y="${padT}" width="${W - padR - midX}" height="${midY - padT}" fill="#eef4ff" fill-opacity="0.72"></rect>
      <rect x="${padL}" y="${midY}" width="${midX - padL}" height="${H - padB - midY}" fill="#fef9ee" fill-opacity="0.65"></rect>
      <rect x="${midX}" y="${midY}" width="${W - padR - midX}" height="${H - padB - midY}" fill="#f7f9fc"></rect>
      ${yTicks.map(t => `<line x1="${padL}" y1="${yOf(t).toFixed(1)}" x2="${W - padR}" y2="${yOf(t).toFixed(1)}" stroke="${t === 15 ? "#8da7cf" : "#e7edf6"}" stroke-dasharray="${t === 15 ? "4 4" : ""}" />`).join("")}
      ${xTicks.map(t => `<line x1="${xOf(t).toFixed(1)}" y1="${padT}" x2="${xOf(t).toFixed(1)}" y2="${H - padB}" stroke="${(usePe ? t === 30 : t === -20) ? "#8da7cf" : "#e7edf6"}" stroke-dasharray="${(usePe ? t === 30 : t === -20) ? "4 4" : ""}" />`).join("")}
      <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#c2d0e3"></line>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#c2d0e3"></line>
      <text x="${padL + 8}" y="${padT + 16}" font-size="10.8" font-weight="750" fill="#0f7058">${qTL}</text>
      <text x="${W - padR - 8}" y="${padT + 16}" text-anchor="end" font-size="10.8" font-weight="750" fill="#1c4fb0">${qTR}</text>
      <text x="${padL + 8}" y="${H - padB - 8}" font-size="10.5" font-weight="680" fill="#9a5600">${qBL}</text>
      <text x="${W - padR - 8}" y="${H - padB - 8}" text-anchor="end" font-size="10.5" fill="#637690">${qBR}</text>
      ${xTicks.map(t => `<text x="${xOf(t).toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" font-size="10" fill="#5e7089">${usePe ? t + "x" : t + "%"}</text>`).join("")}
      <text x="${(padL + W - padR) / 2}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#52647c">${usePe ? "板块 PE(TTM) 中位数（低估在左，高估在右） →" : "板块距 52 周高点回撤中位数（深回撤在左，近新高在右） →"}</text>
      ${yTicks.map(t => `<text x="${padL - 7}" y="${(yOf(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#5e7089">${t > 0 ? "+" + t : t}%</text>`).join("")}
      <text x="14" y="${(padT + H - padB) / 2}" text-anchor="middle" font-size="10.5" fill="#52647c" transform="rotate(-90 14 ${(padT + H - padB) / 2})">${safe(quarterLabel)}营收同比中位数 →</text>
      <g class="q-dots-layer">
        ${plotted.map(p => `
          <g class="q-dot macro-bubble" data-macro-board="${safe(p.board)}" data-cx="${p.cx.toFixed(1)}" data-cy="${p.cy.toFixed(1)}" data-r="${p.r.toFixed(1)}" tabindex="0" role="button" aria-label="${safe(p.title)}，营收同比中位数 ${fmtSigned(p.revYoy)}">
            <circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="${p.r.toFixed(1)}" fill="${p.engine.color}" fill-opacity="0.74" stroke="#fff" stroke-width="1.6"></circle>
          </g>`).join("")}
      </g>
      <g class="q-labels-layer" aria-hidden="true">
        ${plotted.map(p => {
          const l = labelMap.get(p.board);
          return l ? `<text class="q-label" x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" text-anchor="${l.anchor}" font-size="10.4" font-weight="680" fill="#17263e">${safe(p.title)}</text>` : "";
        }).join("")}
      </g>
      <g id="macro-hover-layer" pointer-events="none"></g>
    </svg>`;
}

function renderMacro() {
  active = null;
  pkSelection = [];
  pkBar.hidden = true;
  quadrantSection.hidden = true;
  tracksNav.hidden = true;
  find("#weight-summary").hidden = true;
  find("#weight-summary").innerHTML = "";

  const snap = computeMacroSnapshot();
  find("#board-title").textContent = "A 股宏观全景驾驶舱";
  find("#board-description").textContent = `自上而下透视六大核心引擎与 ${snap.sectors.length} 个细分赛道的景气度、估值水位与 52 周回撤，一眼定位全市场主线与退潮黄金坑。`;
  find("#board-meta").innerHTML = `
    <span>全市场 ${snap.allStats.count} 家核心龙头 · 合计总市值 ${fmtMacroCap(snap.allStats.totalCap)}（含 A+H 总股本口径）</span>
    <span>${safe(quarterLabel)}营收中位数 ${fmtSigned(snap.allStats.revYoy)}</span>
    <span>PE 中位数 ${fmtUnit(snap.allStats.pe, "倍", 1)}</span>
    <span>退潮淘金 ${snap.allStats.dipCount} 家</span>
    <a class="intro-link" href="#all-market">进全市场总榜</a>`;
  find("#breadcrumb").textContent = "宏观全景驾驶舱";
  document.title = "A 股宏观全景驾驶舱 · A 股产业实力榜";

  const engineCardsHtml = snap.engines.map(eng => `
    <article class="macro-engine-card" style="--eng-color:${eng.color}">
      <div class="macro-eng-head">
        <h2>${safe(eng.title)}</h2>
        <span class="macro-eng-cap">${fmtMacroCap(eng.totalCap)}</span>
      </div>
      <p class="macro-eng-sub">${safe(eng.subtitle)} · ${eng.count} 家</p>
      <dl class="macro-eng-stats">
        <div><dt>营收同比中位</dt><dd class="${eng.revYoy >= 0 ? "pos" : "neg"}">${fmtSigned(eng.revYoy)}</dd></div>
        <div><dt>净利同比中位</dt><dd class="${eng.profitYoy >= 0 ? "pos" : "neg"}">${fmtSigned(eng.profitYoy)}</dd></div>
        <div><dt>PE(TTM) 中位</dt><dd>${fmtUnit(eng.pe, "倍", 1)}</dd></div>
        <div><dt>52 周回撤中位</dt><dd class="${eng.drawdown <= -20 ? "dd-deep" : ""}">${fmtSigned(eng.drawdown)}</dd></div>
      </dl>
      <div class="macro-eng-foot">
        <span class="caption">退潮淘金 <b>${eng.dipCount}</b> 家</span>
        <div class="macro-eng-links">
          <a href="${eng.boardHref}">${safe(eng.boardLabel)} →</a>
          ${eng.chainHref ? `<a href="${eng.chainHref}">${safe(eng.chainLabel)}</a>` : ""}
        </div>
      </div>
    </article>`).join("");

  const sortedSectors = [...snap.sectors].sort((a, b) => {
    if (macroSort === "revYoy") return (b.revYoy ?? -999) - (a.revYoy ?? -999);
    if (macroSort === "profitYoy") return (b.profitYoy ?? -999) - (a.profitYoy ?? -999);
    if (macroSort === "mcap") return b.totalCap - a.totalCap;
    if (macroSort === "pe") return (a.pe ?? 999) - (b.pe ?? 999);
    if (macroSort === "drawdown") return (a.drawdown ?? 0) - (b.drawdown ?? 0);
    if (macroSort === "dipCount") return b.dipCount - a.dipCount || b.totalCap - a.totalCap;
    return b.avgScore - a.avgScore;
  });

  const matrixRowsHtml = sortedSectors.map(s => `
    <tr>
      <td>
        <a class="macro-board-link" href="#${safe(s.board)}">${safe(s.title)}</a>
        <span class="eng-badge ${s.engine.badgeClass}">${safe(s.engine.title.slice(0, 3))}</span>
      </td>
      <td>${s.count} 家</td>
      <td><strong>${fmtMacroCap(s.totalCap)}</strong></td>
      <td><span class="heat-pill ${growthHeatClass(s.revYoy)}">${fmtSigned(s.revYoy)}</span></td>
      <td><span class="heat-pill ${growthHeatClass(s.profitYoy)}">${fmtSigned(s.profitYoy)}</span></td>
      <td>${fmtUnit(s.pe, "x", 1)}</td>
      <td>${fmtUnit(s.pb, "x", 2)}</td>
      <td><span class="heat-pill ${s.drawdown <= -20 ? "heat-deep" : "heat-flat"}">${fmtSigned(s.drawdown)}</span></td>
      <td>${s.dipCount ? `<strong>${s.dipCount} 家</strong>` : '<span class="caption">0</span>'}</td>
      <td>
        <div class="macro-leaders-cell">
          ${s.leaders.map((e, i) => `<button type="button" class="chain-leader-pill${i === 0 ? " top" : ""}" data-macro-company="${e.company.code}" data-board="${safe(s.board)}"><i>${e.rank}</i>${safe(e.company.name)}</button>`).join("")}
        </div>
      </td>
    </tr>`).join("");

  const filteredDips = macroDipEngine === "all"
    ? snap.allDips
    : snap.allDips.filter(e => engineOfBoard(e.company.board).id === macroDipEngine);

  const dipCardsHtml = filteredDips.slice(0, 16).map(e => {
    const m = marketOf(e.company.code);
    const eng = engineOfBoard(e.company.board);
    return `
      <button type="button" class="macro-dip-card" data-macro-company="${e.company.code}" data-board="${safe(e.company.board)}">
        <div class="macro-dip-top">
          <strong>${safe(e.company.name)}</strong>
          <span class="macro-dip-score">${e.total} 分</span>
        </div>
        <div class="macro-dip-meta">${safe(boards[e.company.board].title)} · <span class="eng-badge ${eng.badgeClass}" style="margin-left:0">${safe(eng.title.slice(0, 3))}</span> · ${fmtCap(m?.marketCap)}</div>
        <div class="macro-dip-nums">
          <span class="dd-deep">回撤 ${fmtSigned(m?.drawdown)}</span>
          <span>PE ${fmtPe(m?.pe)}</span>
          <span class="${comparableGrowth(m) >= 0 ? "pos" : "neg"}">营收 ${fmtSigned(comparableGrowth(m))}</span>
        </div>
      </button>`;
  }).join("");

  macroContent.innerHTML = `
    <section class="macro-engines" aria-label="六大宏观风格引擎">${engineCardsHtml}</section>

    <section class="macro-card" aria-labelledby="macro-bubble-title">
      <div class="macro-card-head">
        <div>
          <h2 id="macro-bubble-title">${snap.sectors.length} 个细分板块「景气度 × ${macroXAxis === "pe" ? "估值" : "回撤水位"}」气泡图</h2>
          <p>纵轴为 ${safe(quarterLabel)}营收同比中位数，气泡面积对应板块总市值体量；悬停查看板块全指标，<strong>点击气泡直达板块榜单</strong>。</p>
        </div>
        <div class="chain-view-switch" role="group" aria-label="切换横轴维度">
          <button type="button" class="chain-lens-btn${macroXAxis === "drawdown" ? " active" : ""}" data-macro-xaxis="drawdown">横轴：52 周回撤</button>
          <button type="button" class="chain-lens-btn${macroXAxis === "pe" ? " active" : ""}" data-macro-xaxis="pe">横轴：PE 估值</button>
        </div>
      </div>
      <div class="macro-legend">
        ${MACRO_ENGINES.map(e => `<span><i style="background:${e.color}"></i>${safe(e.title)}</span>`).join("")}
      </div>
      <div class="quadrant-inspect" id="macro-bubble-inspect" role="status">
        <span class="caption">把鼠标移到任意板块气泡上查看：板块名称 · 样本数 · 合计总市值 · 营收/净利同比中位数 · PE/PB 中位数 · 52 周回撤中位数</span>
      </div>
      <div class="quadrant-svg-wrap">${renderMacroBubbleSvg(snap.sectors)}</div>
    </section>

    <section class="macro-card" aria-labelledby="macro-matrix-title">
      <div class="macro-card-head">
        <div>
          <h2 id="macro-matrix-title">${snap.sectors.length} 个细分板块景气 × 估值 × 回撤热力矩阵</h2>
          <p>基于 ${marketSnapshotDate} 收盘行情与 ${safe(quarterLabel)}累计业绩自动聚合（PE 中位数仅统计盈利公司），点击龙头胶囊直接查 2025 年报原文。</p>
        </div>
        <select id="macro-sort-select" class="sort-select" aria-label="板块矩阵排序">
          <option value="revYoy"${macroSort === "revYoy" ? " selected" : ""}>按营收同比中位降序</option>
          <option value="profitYoy"${macroSort === "profitYoy" ? " selected" : ""}>按净利同比中位降序</option>
          <option value="mcap"${macroSort === "mcap" ? " selected" : ""}>按总市值体量降序</option>
          <option value="pe"${macroSort === "pe" ? " selected" : ""}>按 PE 中位从低到高</option>
          <option value="drawdown"${macroSort === "drawdown" ? " selected" : ""}>按回撤最深优先</option>
          <option value="dipCount"${macroSort === "dipCount" ? " selected" : ""}>按退潮淘金家数降序</option>
          <option value="avgScore"${macroSort === "avgScore" ? " selected" : ""}>按平均实力分降序</option>
        </select>
      </div>
      <div class="macro-table-wrap">
        <table class="macro-table">
          <thead>
            <tr>
              <th>细分板块</th>
              <th>样本</th>
              <th>合计市值</th>
              <th>${safe(quarterLabel)}营收中位</th>
              <th>净利同比中位</th>
              <th>PE 中位</th>
              <th>PB 中位</th>
              <th>回撤中位</th>
              <th>退潮淘金</th>
              <th>榜首龙头（点击查详情）</th>
            </tr>
          </thead>
          <tbody>${matrixRowsHtml}</tbody>
        </table>
      </div>
    </section>

    <section class="macro-card" aria-labelledby="macro-dips-title">
      <div class="macro-card-head">
        <div>
          <h2 id="macro-dips-title">全市场「退潮淘金池」速览（实力 ≥ ${HIGH_SCORE} 分 & 距 52 周高点回撤 ≥ 20%）</h2>
          <p>全库共筛出 ${snap.allDips.length} 家高实力回撤标的（当前显示 ${Math.min(16, filteredDips.length)} / ${filteredDips.length} 家），按实力分与回撤深度排序，点击直看年报详情。</p>
        </div>
        <div class="filter-pills" role="group" aria-label="按风格引擎筛选淘金池">
          <button type="button" class="filter-pill${macroDipEngine === "all" ? " active" : ""}" data-macro-dip="all">全部 (${snap.allDips.length})</button>
          ${snap.engines.map(e => `<button type="button" class="filter-pill${macroDipEngine === e.id ? " active" : ""}" data-macro-dip="${e.id}">${safe(e.title.slice(0, 4))} (${e.dipCount})</button>`).join("")}
        </div>
      </div>
      <div class="macro-dips-grid">${dipCardsHtml || `<p class="caption">该引擎下当前无回撤超过 20% 的 ${HIGH_SCORE} 分以上龙头。</p>`}</div>
    </section>`;
}

const SCREENER_PRESETS = {
  all: {
    label: "全部样本",
    patch: { scoreMode: "relative", minScore: "", maxPe: "", maxPb: "", minDrawdown: "", minDivYield: "", maxPct3y: "", minRevYoy: "", minProfitYoy: "", minCap: "", positiveOcf: false, engines: ["tech", "manufacturing", "consumer", "finance", "cycle", "healthcare"], sort: "score" },
  },
  dip: {
    label: "退潮淘金 · 核心错杀",
    patch: { scoreMode: "relative", minScore: "850", maxPe: "", maxPb: "", minDrawdown: "20", minDivYield: "", maxPct3y: "", minRevYoy: "0", minProfitYoy: "", minCap: "", positiveOcf: true, engines: ["tech", "manufacturing", "consumer", "finance", "cycle", "healthcare"], sort: "drawdown" },
  },
  garp: {
    label: "GARP 成长性价比",
    patch: { scoreMode: "relative", minScore: "800", maxPe: "30", maxPb: "", minDrawdown: "", minDivYield: "", maxPct3y: "", minRevYoy: "15", minProfitYoy: "15", minCap: "100", positiveOcf: true, engines: ["tech", "manufacturing", "consumer", "finance", "cycle", "healthcare"], sort: "revYoy" },
  },
  highDiv: {
    label: "高股息低位红利",
    patch: { scoreMode: "absolute", minScore: "800", maxPe: "", maxPb: "", minDrawdown: "", minDivYield: "3.5", maxPct3y: "65", minRevYoy: "", minProfitYoy: "", minCap: "200", positiveOcf: true, engines: ["tech", "manufacturing", "consumer", "finance", "cycle", "healthcare"], sort: "divYield" },
  },
  value: {
    label: "低估红利压舱",
    patch: { scoreMode: "absolute", minScore: "820", maxPe: "15", maxPb: "2.0", minDrawdown: "", minDivYield: "2.5", maxPct3y: "", minRevYoy: "", minProfitYoy: "", minCap: "500", positiveOcf: true, engines: ["finance", "cycle", "consumer", "manufacturing"], sort: "pe" },
  },
  accel: {
    label: "高增景气黑马",
    patch: { scoreMode: "relative", minScore: "700", maxPe: "", maxPb: "", minDrawdown: "", minDivYield: "", maxPct3y: "", minRevYoy: "30", minProfitYoy: "30", minCap: "", positiveOcf: false, engines: ["tech", "manufacturing", "consumer", "finance", "cycle", "healthcare"], sort: "revYoy" },
  },
};

function parseNumOpt(val) {
  const s = String(val ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function runScreenerEntries() {
  const base = rankBoard("all-market", null, screenerState.scoreMode);
  const minScore = parseNumOpt(screenerState.minScore);
  const maxPe = parseNumOpt(screenerState.maxPe);
  const maxPb = parseNumOpt(screenerState.maxPb);
  const minDd = parseNumOpt(screenerState.minDrawdown); // e.g. 20 means drawdown <= -20%
  const minDiv = parseNumOpt(screenerState.minDivYield);
  const maxP3y = parseNumOpt(screenerState.maxPct3y);
  const minRev = parseNumOpt(screenerState.minRevYoy);
  const minProf = parseNumOpt(screenerState.minProfitYoy);
  const minCap = parseNumOpt(screenerState.minCap);

  let list = base.filter(e => {
    const c = e.company;
    const m = marketOf(c.code);
    const eng = engineOfBoard(c.board);
    if (!screenerState.engines.has(eng.id)) return false;
    if (minScore != null && e.total < minScore) return false;
    if (maxPe != null && !(m?.pe > 0 && m.pe <= maxPe)) return false;
    if (maxPb != null && !(m?.pb > 0 && m.pb <= maxPb)) return false;
    if (minDd != null && !(m?.drawdown != null && m.drawdown <= -Math.abs(minDd))) return false;
    if (minDiv != null && !(m?.divYield != null && m.divYield >= minDiv)) return false;
    if (maxP3y != null && !(m?.pct3y != null && m.pct3y <= maxP3y)) return false;
    if (minRev != null && !(comparableGrowth(m) != null && comparableGrowth(m) >= minRev)) return false;
    if (minProf != null && !(m?.qReportDate === latestQuarter?.qReportDate && m?.qProfitYoy != null && m.qProfitYoy >= minProf)) return false;
    if (minCap != null && !(m?.marketCap != null && m.marketCap >= minCap)) return false;
    if (screenerState.positiveOcf && !(c.financials[2] > 0)) return false;
    return true;
  });

  if (screenerState.sort !== "score") {
    list = [...list].sort((a, b) => {
      const ma = marketOf(a.company.code) ?? {};
      const mb = marketOf(b.company.code) ?? {};
      if (screenerState.sort === "mcap") return (mb.marketCap ?? -1) - (ma.marketCap ?? -1);
      if (screenerState.sort === "drawdown") return (ma.drawdown ?? 999) - (mb.drawdown ?? 999);
      if (screenerState.sort === "divYield") return (mb.divYield ?? -1) - (ma.divYield ?? -1);
      if (screenerState.sort === "pct3y") return (ma.pct3y ?? 999) - (mb.pct3y ?? 999);
      if (screenerState.sort === "revYoy") return (comparableGrowth(mb) ?? -999) - (comparableGrowth(ma) ?? -999);
      if (screenerState.sort === "profitYoy") return (mb.qProfitYoy ?? -999) - (ma.qProfitYoy ?? -999);
      if (screenerState.sort === "pe") return (ma.pe > 0 ? ma.pe : Infinity) - (mb.pe > 0 ? mb.pe : Infinity);
      if (screenerState.sort === "pb") return (ma.pb > 0 ? ma.pb : Infinity) - (mb.pb > 0 ? mb.pb : Infinity);
      return 0;
    });
  }
  return { list, totalCount: base.length };
}

function buildScreenerMarkdown(list) {
  const modeLbl = screenerState.scoreMode === "relative" ? "跨行业校准分" : "绝对实力分";
  const lines = [
    `# A 股多因子选股筛选结果（${marketSnapshotDate} · 共命中 ${list.length} 家）`,
    "",
    `- **评分口径**：${modeLbl}（满分 ${scoreScale}） · **覆盖引擎**：${MACRO_ENGINES.filter(e => screenerState.engines.has(e.id)).map(e => e.title).join(" / ")}`,
    "",
    `| # | 公司 | 代码 | 板块 | ${modeLbl} | 总市值 | PE(TTM) | PB | 股息率 | 52 周回撤 | 近 3 年水位 | ${quarterLabel}营收同比 | 归母净利同比 |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
  ];
  list.slice(0, 60).forEach((e, idx) => {
    const m = marketOf(e.company.code) ?? {};
    lines.push(`| ${idx + 1} | ${e.company.name} | ${e.company.code} | ${boards[e.company.board].title} | **${e.total}** | ${fmtCap(m.marketCap)} | ${fmtPe(m.pe)} | ${fmtUnit(m.pb, "x", 2)} | ${fmtYield(m.divYield)} | ${fmtSigned(m.drawdown)} | ${m.pct3y != null ? `${m.pct3y}%` : pendingMarket} | ${fmtSigned(comparableGrowth(m))} | ${fmtSigned(m.qProfitYoy)} |`);
  });
  return lines.join("\n");
}

function renderScreener() {
  active = null;
  quadrantSection.hidden = true;
  tracksNav.hidden = true;
  find("#weight-summary").hidden = true;
  find("#weight-summary").innerHTML = "";

  const { list, totalCount } = runScreenerEntries();
  find("#board-title").textContent = "全市场多因子选股筛子";
  find("#board-description").textContent = `在全库 ${totalCount} 家 A 股核心龙头中自由组合产业实力、PE/PB 估值、股息率、52 周回撤、近 3 年水位与 ${quarterLabel} 增速，一键筛出符合策略框架的目标池。`;
  find("#board-meta").innerHTML = `
    <span>当前命中 ${list.length} / ${totalCount} 家</span>
    <span>行情快照 ${marketSnapshotDate}</span>
    <a class="intro-link" href="#macro">返回宏观驾驶舱</a>`;
  find("#breadcrumb").textContent = "多因子选股筛子";
  document.title = "多因子选股筛子 · A 股产业实力榜";

  const presetBtns = Object.entries(SCREENER_PRESETS).map(([id, cfg]) =>
    `<button type="button" class="screener-preset-btn${screenerState.preset === id ? " active" : ""}" data-sc-preset="${id}">${safe(cfg.label)}</button>`
  ).join("");

  const engChips = MACRO_ENGINES.map(e => `
    <button type="button" class="screener-eng-chip${screenerState.engines.has(e.id) ? " active" : ""}" style="--chip-color:${e.color}" data-sc-engine="${e.id}">
      <i></i>${safe(e.title)}
    </button>`).join("");

  const rowsHtml = list.map((e, idx) => {
    const c = e.company;
    const m = marketOf(c.code);
    const eng = engineOfBoard(c.board);
    const isStar = watchlist.has(c.code);
    const isPk = pkSelection.includes(c.code);
    const scoreSub = screenerState.scoreMode === "relative" && e.absoluteTotal !== e.total
      ? `<div class="company-meta">绝对 ${e.absoluteTotal}</div>`
      : "";
    const pctSub = m?.pct3y != null ? `3年 ${m.pct3y}%` : "3年 —";
    const divSub = m?.divYield != null ? `息 ${m.divYield.toFixed(2)}%` : "息 —";
    return `
      <tr class="${isPk ? "is-pk-picked" : ""}">
        <td><span class="rank-badge${idx === 0 ? " first" : ""}">${idx + 1}</span></td>
        <td class="company-cell">
          <button type="button" class="company-button" data-sc-company="${c.code}" data-board="${safe(c.board)}">${safe(c.name)}${isStar ? ' <span class="star-mark">★</span>' : ""}</button>
          <span class="company-meta">${c.code} · ${safe(boards[c.board].title)} <span class="eng-badge ${eng.badgeClass}" style="margin-left:2px">${safe(eng.title.slice(0, 3))}</span></span>
        </td>
        <td><strong>${fmtCap(m?.marketCap)}</strong><div class="company-meta">PB ${fmtUnit(m?.pb, "x", 2)} · PE ${fmtPe(m?.pe)}</div></td>
        <td>
          <span class="heat-pill ${m?.drawdown <= -20 ? "heat-deep" : "heat-flat"}">${fmtSigned(m?.drawdown)}</span>
          <div class="company-meta">${pctSub} · <span class="${m?.divYield >= 3.5 ? "pos" : ""}">${divSub}</span></div>
        </td>
        <td><span class="growth-val ${comparableGrowth(m) >= 0 ? "pos" : "neg"}">${fmtSigned(comparableGrowth(m))}</span><div class="company-meta">净利 ${fmtSigned(m?.qProfitYoy)}</div></td>
        <td class="score-column"><span class="score">${e.total}</span>${scoreSub}</td>
        <td class="action-column">
          <button type="button" class="star-inline-btn${isStar ? " active" : ""}" data-sc-star="${c.code}" title="加入/移出自选">${isStar ? "★" : "☆"}</button>
          <button type="button" class="pk-toggle-btn${isPk ? " picked" : ""}" data-sc-pk="${c.code}" title="勾选两家自由 PK">${isPk ? "已选" : "+比"}</button>
        </td>
      </tr>`;
  }).join("");

  screenerContent.innerHTML = `
    <section class="macro-card" aria-label="策略模板与因子设置">
      <div class="screener-presets" role="group" aria-label="一键策略模板">
        <span class="caption" style="font-weight:700">快捷策略：</span>
        ${presetBtns}
      </div>
      <div class="screener-engines" role="group" aria-label="限定风格引擎">
        <span class="caption" style="font-weight:700">风格引擎：</span>
        ${engChips}
      </div>
      <div class="screener-grid">
        <div class="screener-field">
          <label for="sc-mode">评分口径</label>
          <select id="sc-mode" data-sc-field="scoreMode">
            <option value="relative"${screenerState.scoreMode === "relative" ? " selected" : ""}>跨行业校准分（推荐）</option>
            <option value="absolute"${screenerState.scoreMode === "absolute" ? " selected" : ""}>绝对实力分</option>
          </select>
        </div>
        <div class="screener-field">
          <label for="sc-min-score">实力分 ≥（满分 ${scoreScale}）</label>
          <input id="sc-min-score" type="number" step="10" placeholder="如 800" value="${safe(screenerState.minScore)}" data-sc-field="minScore">
        </div>
        <div class="screener-field">
          <label for="sc-max-pe">PE (TTM) ≤（倍）</label>
          <input id="sc-max-pe" type="number" step="1" placeholder="如 30" value="${safe(screenerState.maxPe)}" data-sc-field="maxPe">
        </div>
        <div class="screener-field">
          <label for="sc-max-pb">PB ≤（倍）</label>
          <input id="sc-max-pb" type="number" step="0.1" placeholder="如 2.5" value="${safe(screenerState.maxPb)}" data-sc-field="maxPb">
        </div>
        <div class="screener-field">
          <label for="sc-min-div">股息率 (TTM) ≥（%）</label>
          <input id="sc-min-div" type="number" step="0.5" placeholder="如 3.5" value="${safe(screenerState.minDivYield)}" data-sc-field="minDivYield">
        </div>
        <div class="screener-field">
          <label for="sc-min-dd">距 52 周高点回撤 ≥（%）</label>
          <input id="sc-min-dd" type="number" step="5" placeholder="如 20（即 ≤-20%）" value="${safe(screenerState.minDrawdown)}" data-sc-field="minDrawdown">
        </div>
        <div class="screener-field">
          <label for="sc-max-pct3y">近 3 年股价水位 ≤（%）</label>
          <input id="sc-max-pct3y" type="number" step="5" placeholder="如 40（低位区间）" value="${safe(screenerState.maxPct3y)}" data-sc-field="maxPct3y">
        </div>
        <div class="screener-field">
          <label for="sc-min-rev">${safe(quarterLabel)}营收同比 ≥（%）</label>
          <input id="sc-min-rev" type="number" step="5" placeholder="如 15" value="${safe(screenerState.minRevYoy)}" data-sc-field="minRevYoy">
        </div>
        <div class="screener-field">
          <label for="sc-min-prof">${safe(quarterLabel)}净利同比 ≥（%）</label>
          <input id="sc-min-prof" type="number" step="5" placeholder="如 15" value="${safe(screenerState.minProfitYoy)}" data-sc-field="minProfitYoy">
        </div>
        <div class="screener-field">
          <label for="sc-min-cap">总市值 ≥（亿元）</label>
          <input id="sc-min-cap" type="number" step="50" placeholder="如 200" value="${safe(screenerState.minCap)}" data-sc-field="minCap">
        </div>
      </div>
      <div class="screener-bar">
        <label class="screener-check">
          <input type="checkbox" id="sc-pos-ocf"${screenerState.positiveOcf ? " checked" : ""}>
          仅看 2025 经营现金流为正
        </label>
        <div class="screener-actions">
          <select id="sc-sort" class="sort-select" aria-label="筛选结果排序">
            <option value="score"${screenerState.sort === "score" ? " selected" : ""}>按当前实力分降序</option>
            <option value="divYield"${screenerState.sort === "divYield" ? " selected" : ""}>按股息率降序</option>
            <option value="pct3y"${screenerState.sort === "pct3y" ? " selected" : ""}>按近 3 年水位从低到高</option>
            <option value="drawdown"${screenerState.sort === "drawdown" ? " selected" : ""}>按回撤最深优先</option>
            <option value="revYoy"${screenerState.sort === "revYoy" ? " selected" : ""}>按营收同比降序</option>
            <option value="profitYoy"${screenerState.sort === "profitYoy" ? " selected" : ""}>按净利同比降序</option>
            <option value="pe"${screenerState.sort === "pe" ? " selected" : ""}>按 PE 升序</option>
            <option value="pb"${screenerState.sort === "pb" ? " selected" : ""}>按 PB 升序</option>
            <option value="mcap"${screenerState.sort === "mcap" ? " selected" : ""}>按总市值降序</option>
          </select>
          <button type="button" class="copy-brief-btn" id="sc-copy-md" ${list.length ? "" : "disabled"}>复制筛选结果 (${list.length})</button>
        </div>
      </div>
    </section>

    <section class="macro-card" aria-label="筛选命中列表">
      <div class="macro-card-head">
        <div>
          <h2>命中结果：${list.length} 家 <span class="caption">（点击公司看 2025 年报原文与 4 年趋势图，支持勾选两家自由 PK）</span></h2>
        </div>
      </div>
      ${list.length
        ? `<div class="macro-table-wrap">
             <table class="macro-table">
               <thead>
                 <tr><th>#</th><th>公司与板块</th><th>市值 / PB / PE</th><th>回撤 / 水位 / 股息</th><th>${safe(quarterLabel)}同比</th><th class="score-column">${screenerState.scoreMode === "relative" ? "校准分" : "实力分"}</th><th class="action-column">操作</th></tr>
               </thead>
               <tbody>${rowsHtml}</tbody>
             </table>
           </div>`
        : '<p class="no-results">当前因子组合下没有命中的公司，试着放宽 PE/回撤/股息率条件或点选上方快捷策略模板。</p>'}
    </section>`;
  renderPkBar();
}

function buildWatchlistMarkdown(entries) {
  const lines = [
    `# 我的 A 股自选与跟踪研究复盘（${marketSnapshotDate} · 共 ${entries.length} 家）`,
    "",
    `| 公司 | 代码 | 板块 | 绝对分 / 校准分 | 总市值 | PE(TTM) | PB | 52 周回撤 | ${quarterLabel}营收 / 净利同比 |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
  ];
  for (const e of entries) {
    const m = marketOf(e.company.code) ?? {};
    lines.push(`| ${e.company.name} | ${e.company.code} | ${boards[e.company.board].title} | ${e.absoluteTotal} / ${e.relativeTotal} | ${fmtCap(m.marketCap)} | ${fmtPe(m.pe)} | ${fmtUnit(m.pb, "x", 2)} | ${fmtSigned(m.drawdown)} | ${fmtSigned(comparableGrowth(m))} / ${fmtSigned(m.qProfitYoy)} |`);
  }
  const noted = entries.filter(e => userNotes[e.company.code]?.trim());
  if (noted.length) {
    lines.push("", "## 个人跟踪笔记汇总", "");
    for (const e of noted) {
      lines.push(`### ${e.company.name}（${e.company.code} · ${boards[e.company.board].title}）`, "", userNotes[e.company.code].trim(), "");
    }
  }
  return lines.join("\n");
}

function renderWatchlistView() {
  active = null;
  pkSelection = [];
  pkBar.hidden = true;
  quadrantSection.hidden = true;
  tracksNav.hidden = true;
  find("#weight-summary").hidden = true;
  find("#weight-summary").innerHTML = "";

  const allEntries = rankBoard("all-market", null, "relative");
  const allTracked = allEntries.filter(e => watchlist.has(e.company.code) || Boolean(userNotes[e.company.code]?.trim()));
  const starredCount = allTracked.filter(e => watchlist.has(e.company.code)).length;
  const notedCount = allTracked.filter(e => Boolean(userNotes[e.company.code]?.trim())).length;

  let shown = allTracked.filter(e => {
    if (watchlistTab === "starred") return watchlist.has(e.company.code);
    if (watchlistTab === "noted") return Boolean(userNotes[e.company.code]?.trim());
    return true;
  });

  if (watchlistSort !== "score") {
    shown = [...shown].sort((a, b) => {
      const ma = marketOf(a.company.code) ?? {};
      const mb = marketOf(b.company.code) ?? {};
      if (watchlistSort === "drawdown") return (ma.drawdown ?? 999) - (mb.drawdown ?? 999);
      if (watchlistSort === "revYoy") return (comparableGrowth(mb) ?? -999) - (comparableGrowth(ma) ?? -999);
      if (watchlistSort === "pe") return (ma.pe > 0 ? ma.pe : Infinity) - (mb.pe > 0 ? mb.pe : Infinity);
      return 0;
    });
  }

  find("#board-title").textContent = "我的自选与研究库";
  find("#board-description").textContent = "集中跟踪你加自选或写过笔记的核心标的，支持卡片内直接编辑笔记、自动本机持久化与一键导出整套 Markdown 复盘报告。";
  find("#board-meta").innerHTML = `
    <span>已跟踪 ${allTracked.length} 家（自选 ${starredCount} · 笔记 ${notedCount}）</span>
    <span>行情快照 ${marketSnapshotDate}</span>
    <a class="intro-link" href="#screener">去多因子筛子挑股</a>`;
  find("#breadcrumb").textContent = "自选与研究库";
  document.title = "我的自选与研究库 · A 股产业实力榜";

  if (!allTracked.length) {
    watchlistContent.innerHTML = `
      <div class="watch-empty">
        <h3>你的研究库还是空的</h3>
        <p>在任意榜单或公司详情点击「☆ 加自选」或随手记下一句跟踪逻辑，公司就会自动汇聚到这里，方便日常复盘与面试整理。</p>
        <div class="watch-empty-actions">
          <a class="button compare-button" href="#screener">去多因子筛子挑股</a>
          <a class="button outline" href="#macro">去宏观驾驶舱看退潮淘金</a>
          <button type="button" class="button outline" id="wl-import-btn">导入已有 JSON 备份</button>
        </div>
      </div>`;
    return;
  }

  const markets = shown.map(e => marketOf(e.company.code)).filter(Boolean);
  const totalCap = markets.reduce((s, m) => s + (m.marketCap ?? 0), 0);
  const avgScore = shown.length ? Math.round(shown.reduce((s, e) => s + e.relativeTotal, 0) / shown.length) : 0;
  const medPe = median(markets.map(m => (m.pe > 0 ? m.pe : null)));
  const medDd = median(markets.map(m => m.drawdown));
  const boardNum = new Set(shown.map(e => e.company.board)).size;

  const cardsHtml = shown.map(e => {
    const c = e.company;
    const m = marketOf(c.code);
    const eng = engineOfBoard(c.board);
    const isStar = watchlist.has(c.code);
    const note = userNotes[c.code] ?? "";
    return `
      <article class="watch-card">
        <div class="watch-card-head">
          <div>
            <div class="watch-card-title">
              <button type="button" data-wl-company="${c.code}" data-board="${safe(c.board)}">${safe(c.name)}</button>
              <span class="company-meta">${c.code}</span>
              <span class="eng-badge ${eng.badgeClass}" style="margin-left:0">${safe(boards[c.board].title)}</span>
            </div>
            <p class="company-meta" style="margin-top:3px">${safe(c.reason.slice(0, 62))}${c.reason.length > 62 ? "…" : ""}</p>
          </div>
          <div class="watch-card-score">
            <strong>${e.relativeTotal}</strong>
            <span>校准分 · 绝对 ${e.absoluteTotal}</span>
          </div>
        </div>
        <dl class="watch-card-metrics">
          <div><dt>总市值</dt><dd>${fmtCap(m?.marketCap)}</dd></div>
          <div><dt>PE / PB</dt><dd>${fmtPe(m?.pe)} / ${fmtUnit(m?.pb, "x", 2)}</dd></div>
          <div><dt>52 周回撤</dt><dd class="${m?.drawdown <= -20 ? "dd-deep" : ""}">${fmtSigned(m?.drawdown)}</dd></div>
          <div><dt>${safe(quarterLabel)}营收</dt><dd class="${comparableGrowth(m) >= 0 ? "pos" : "neg"}">${fmtSigned(comparableGrowth(m))}</dd></div>
        </dl>
        <textarea class="company-note" data-wl-note="${c.code}" rows="2" placeholder="记录你的核心逻辑、估值锚点或待验证催化剂...">${safe(note)}</textarea>
        <div class="watch-card-foot">
          <span class="caption" data-wl-status="${c.code}">${note.trim() ? "笔记已自动保存" : "支持直接在此编辑笔记"}</span>
          <div class="screener-actions">
            <button type="button" class="filter-tool-btn" data-wl-company="${c.code}" data-board="${safe(c.board)}">年报详情</button>
            <button type="button" class="filter-tool-btn" data-wl-copy="${c.code}" data-board="${safe(c.board)}">复制单股简报</button>
            <button type="button" class="star-inline-btn${isStar ? " active" : ""}" data-wl-star="${c.code}">${isStar ? "★ 已自选" : "☆ 加自选"}</button>
          </div>
        </div>
      </article>`;
  }).join("");

  watchlistContent.innerHTML = `
    <dl class="watch-stats-bar">
      <div class="watch-stat"><dt>当前池内公司</dt><dd>${shown.length} 家（${boardNum} 板块）</dd></div>
      <div class="watch-stat"><dt>合计总市值</dt><dd>${fmtMacroCap(totalCap)}</dd></div>
      <div class="watch-stat"><dt>平均校准实力分</dt><dd>${avgScore} 分</dd></div>
      <div class="watch-stat"><dt>PE (TTM) 中位</dt><dd>${fmtUnit(medPe, "倍", 1)}</dd></div>
      <div class="watch-stat"><dt>52 周回撤中位</dt><dd class="${medDd <= -20 ? "dd-deep" : ""}">${fmtSigned(medDd)}</dd></div>
    </dl>

    <section class="macro-card">
      <div class="macro-card-head" style="margin-bottom:0">
        <div class="filter-pills" role="group" aria-label="研究库筛选">
          <button type="button" class="filter-pill${watchlistTab === "all" ? " active" : ""}" data-wl-tab="all">全部 (${allTracked.length})</button>
          <button type="button" class="filter-pill${watchlistTab === "starred" ? " active" : ""}" data-wl-tab="starred">★ 我的自选 (${starredCount})</button>
          <button type="button" class="filter-pill${watchlistTab === "noted" ? " active" : ""}" data-wl-tab="noted">已有笔记 (${notedCount})</button>
        </div>
        <div class="screener-actions">
          <select id="wl-sort" class="sort-select" aria-label="自选排序">
            <option value="score"${watchlistSort === "score" ? " selected" : ""}>按校准实力分</option>
            <option value="drawdown"${watchlistSort === "drawdown" ? " selected" : ""}>按回撤最深</option>
            <option value="revYoy"${watchlistSort === "revYoy" ? " selected" : ""}>按营收同比</option>
            <option value="pe"${watchlistSort === "pe" ? " selected" : ""}>按 PE 升序</option>
          </select>
          <button type="button" class="copy-brief-btn" id="wl-copy-all" ${shown.length ? "" : "disabled"}>复制整套复盘报告</button>
          <button type="button" class="filter-tool-btn" id="wl-export-btn">导出 JSON</button>
          <button type="button" class="filter-tool-btn" id="wl-import-btn">导入</button>
        </div>
      </div>
    </section>

    <section class="watch-grid" aria-label="自选与跟踪笔记卡片">
      ${cardsHtml || '<p class="no-results">当前标签页下暂无记录。</p>'}
    </section>`;
}

function renderChain(kind) {
  active = null;
  pkSelection = [];
  pkBar.hidden = true;
  quadrantSection.hidden = true;
  find("#weight-summary").innerHTML = "";
  find("#weight-summary").hidden = true;
  tracksNav.hidden = true;

  if (kind === "semiconductor") {
    find("#board-title").textContent = "半导体产业链";
    find("#board-description").textContent = "按真实供需流向串联芯片设计、晶圆制造、封测与下游算力硬件，支持视角聚焦、龙头直达与自由增删环节。";
    find("#board-meta").innerHTML = `<span>${flowNodes.length} 个内置环节 · 支持自定义增删</span><a class="intro-link" href="#semiconductor-total">查看半导体总榜</a>`;
    find("#breadcrumb").textContent = "半导体产业链";
    chainContent.innerHTML = renderChainMap();
    mountChainMap(chainContent, { onSelectCompany: showCompanyFromBoard });
    document.title = "半导体产业链 · A 股产业实力榜";
  } else if (kind === "optics") {
    find("#board-title").textContent = "光通信产业链";
    find("#board-description").textContent = "沿「光芯片 → 光器件 → 高速光模块 → 交换机与服务器」串联光互联全链条，含 CPO 封装设备与空芯光纤支撑。";
    find("#board-meta").innerHTML = `<span>${opticsFlowNodes.length} 个内置环节 · 支持自定义增删</span><a class="intro-link" href="#optics">查看光通信总榜</a>`;
    find("#breadcrumb").textContent = "光通信产业链";
    chainContent.innerHTML = renderOpticsChainMap();
    mountOpticsChainMap(chainContent, { onSelectCompany: showCompanyFromBoard });
    document.title = "光通信产业链 · A 股产业实力榜";
  } else {
    const cfg = sectorChainConfigs[kind];
    find("#board-title").textContent = cfg.title;
    find("#board-description").textContent = cfg.description;
    find("#board-meta").innerHTML = `<span>${cfg.main.length + cfg.support.length} 个核心环节 · 支持自定义增删</span><a class="intro-link" href="${cfg.totalHref}">${cfg.totalLabel}</a>`;
    find("#breadcrumb").textContent = cfg.title;
    chainContent.innerHTML = renderSectorChainMap(kind);
    mountSectorChainMap(chainContent, kind, { onSelectCompany: showCompanyFromBoard });
    document.title = `${cfg.title} · A 股产业实力榜`;
  }
}

function chainShortcutFor(board) {
  if (isConsumerScope(board)) return '<a class="intro-link" href="#consumer-chain">查看大消费全景图</a>';
  if (isFinanceScope(board)) return '<a class="intro-link" href="#finance-chain">查看大金融全景图</a>';
  if (board === "manufacturing-total" || board === "auto-ev" || board === "defense" || board === "machinery") {
    return '<a class="intro-link" href="#manufacturing-chain">查看高端制造全景图</a>';
  }
  if (board === "cycle-total" || cycleBoards.has(board)) {
    return '<a class="intro-link" href="#cycle-chain">查看顺周期传导总图</a>';
  }
  const map = {
    equipment: ["#semiconductor", "查看半导体流程总图"],
    optics: ["#optics-chain", "查看光通信流程总图"],
    "power-grid": ["#power-chain", "查看电力与储能流程总图"],
    robotics: ["#robotics-chain", "查看机器人流程总图"],
    healthcare: ["#healthcare-chain", "查看医药与器械流程总图"],
  };
  return map[board] ? `<a class="intro-link" href="${map[board][0]}">${map[board][1]}</a>` : "";
}

function renderBoard() {
  const { macro, screener, watchlistView, chain, board, track } = readRoute();
  const isMacro = Boolean(macro);
  const isScreener = Boolean(screener);
  const isWatch = Boolean(watchlistView);
  const isChain = Boolean(chain);
  const isSpecial = isMacro || isScreener || isWatch || isChain;
  setCurrent(macroLink, isMacro);
  setCurrent(screenerLink, isScreener);
  setCurrent(watchlistLink, isWatch);
  chainLinks.forEach(link => setCurrent(link, link.dataset.chain === chain));
  navLinks.forEach(link => setCurrent(link, link.dataset.board === board));
  macroContent.hidden = !isMacro;
  screenerContent.hidden = !isScreener;
  watchlistContent.hidden = !isWatch;
  chainContent.hidden = !isChain;
  rankingSections.forEach(section => { section.hidden = isSpecial; });

  const returnMap = {
    optics: ["#optics-chain", "光通信流程总图"],
    "power-grid": ["#power-chain", "电力与储能链"],
    robotics: ["#robotics-chain", "机器人产业链"],
    healthcare: ["#healthcare-chain", "医药与器械链"],
    "manufacturing-total": ["#manufacturing-chain", "高端制造全景图"],
    "auto-ev": ["#manufacturing-chain", "高端制造全景图"],
    defense: ["#manufacturing-chain", "高端制造全景图"],
    machinery: ["#manufacturing-chain", "高端制造全景图"],
    "cycle-total": ["#cycle-chain", "顺周期传导总图"],
    chemicals: ["#cycle-chain", "顺周期传导总图"],
    building: ["#cycle-chain", "顺周期传导总图"],
    "transport-util": ["#cycle-chain", "顺周期传导总图"],
    resources: ["#cycle-chain", "顺周期传导总图"],
  };
  if (board && isConsumerScope(board)) {
    chainReturn.href = "#consumer-chain";
    chainReturn.textContent = "大消费全景图";
    chainReturn.hidden = false;
  } else if (board && isFinanceScope(board)) {
    chainReturn.href = "#finance-chain";
    chainReturn.textContent = "大金融全景图";
    chainReturn.hidden = false;
  } else if (board && returnMap[board]) {
    chainReturn.href = returnMap[board][0];
    chainReturn.textContent = returnMap[board][1];
    chainReturn.hidden = false;
  } else {
    chainReturn.href = "#semiconductor";
    chainReturn.textContent = "半导体产业链";
    chainReturn.hidden = !chainBoards.has(board);
  }
  find("#breadcrumb-root").hidden = !chainReturn.hidden;

  if (isMacro) {
    renderMacro();
    return;
  }
  if (isScreener) {
    renderScreener();
    return;
  }
  if (isWatch) {
    renderWatchlistView();
    return;
  }
  if (isChain) {
    renderChain(chain);
    return;
  }

  find("#weight-summary").hidden = false;
  const isAggBoard = aggregateBoards.has(board) && !track;
  const effectiveMode = isAggBoard ? scoreMode : "absolute";
  const tmap = trackMapFor(board);
  const entries = rankBoard(board, track, effectiveMode);
  const name = routeName(board, track);
  const weights = track ? scoreWeights.track : scoreWeights.overall;
  active = { board, track, mode: effectiveMode, entries, weights, name, comparison: compareLeaders(entries, track) };
  if (scoreModeSwitch) {
    scoreModeSwitch.hidden = !isAggBoard;
    scoreModeSwitch.querySelectorAll("[data-score-mode]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.scoreMode === scoreMode);
    });
  }
  activeFilter = "all";
  activeSort = "score";
  quadrantBoardFilter = "all";
  sortSelect.value = "score";
  pkSelection = [];
  renderPkBar();

  search.value = "";
  search.placeholder = aggregateBoards.has(board) ? "公司名、代码或板块" : "公司名或代码";
  find("#breadcrumb").textContent = track ? boards[board].title : name;
  find("#board-title").textContent = name;
  find("#board-description").textContent = track && tmap?.[track] ? tmap[track].description : boards[board].description;
  document.title = `${name} · A 股产业实力榜`;

  const scopeCount = aggregateBoards.has(board) ? new Set(entries.map(entry => entry.company.board)).size : 0;
  const shortcut = !track ? chainShortcutFor(board) : "";
  const coreLabel = isFinanceScope(board) ? "牌照与资本" : isConsumerScope(board) ? "品牌与渠道" : "技术与量产";
  find("#board-meta").innerHTML = `
    <span>${scopeCount ? `${scopeCount} 个板块 · ` : ""}${entries.length} 家样本</span>
    <span>满分 ${scoreScale} 分 · ${coreLabel}占 ${Math.round((weights.technology + weights.production) / scoreScale * 100)}%</span>${shortcut}`;
  find("#weight-summary").innerHTML = renderWeights(weights, board);

  renderTracks(board, track);
  renderLeaders();
  renderQuadrant();
  renderFilterBar();
  find("#table-metric").textContent = track ? "关键披露" : "25年营收(亿)";
  find("#growth-heading").textContent = `${quarterLabel}同比`;
  find("#table-note").textContent = `行情快照 ${marketSnapshotDate}（北京时间），来自腾讯自选股。市值为人民币亿元，PE 为滚动市盈率，回撤基于前复权日 K。季报累计同比来自东方财富业绩报表。公司详情列出各自的数据日期。`;
  renderTable();
}

function sourceLink(company, page, label) {
  const report = company.reportKind ?? "2025 年报";
  const url = company.report + "#page=" + page;
  return `<a class="source" href="${safe(url)}" target="_blank" rel="noopener noreferrer">${safe(label ?? `${report} · PDF 第 ${page} 页`)}</a>`;
}

function reportFor({ company, scope }) {
  return scope.report ? { report: scope.report } : company;
}

function renderFinanceEvidence(company, finance, entry = null) {
  const page = company.financialPage;
  const c2p = finance.cashToProfit != null ? `，净现比 ${finance.cashToProfit.toFixed(2)}x 得 ${finance.ocfProfitScore}/20` : "";
  const calNote = entry?.calibrated
    ? `<strong>跨行业校准经营分 ${entry.relativeFinance}/250</strong>（45% 绝对经营分 ${finance.total} ＋ 55% 板块内相对位次，本板块峰值 ${entry.boardPeakFinance}）。`
    : "";
  return `
    <p class="comparison-detail">${calNote}规模 ${finance.scale}/100（营收 ${finance.revScore}/50 + 利润体量 ${finance.profitScore}/50）。归母净利率 ${percent(finance.margin)}（${finance.profitability}/100）。现金流 ${finance.cash}/50（收现比 ${percent(finance.cashRatio)} 得 ${finance.ocfRevScore}/30${c2p}）。</p>
    ${sourceLink(company, page, `财务原表第 ${page} 页`)}`;
}

function evidenceLine(company, [level, text, page], label) {
  return `<p><strong>${safe(label)} · ${level}/5</strong> ${safe(text)}</p><p>${sourceLink(company, page)}</p>`;
}

function breakdownItem(key, points, max, evidence, labels = names) {
  return `
    <div class="score-item ${key}">
      <dt><span>${labels[key]}</span><span>${points} / ${max} 分</span></dt>
      <dd><div class="score-rail" aria-hidden="true"><span style="width:${points / max * 100}%"></span></div></dd>
      <dd class="item-evidence">${evidence}</dd>
    </div>`;
}

function showPanel(label, content, wide = false) {
  dialog.classList.toggle("comparison-panel", wide);
  find("#panel-label").textContent = label;
  dialogContent.innerHTML = content;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function renderProfileSection(company) {
  const m = marketOf(company.code) ?? {};
  const symbol = (company.code.startsWith("6") ? "sh" : "sz") + company.code;
  const qBlock = m.qReportDate
    ? `
      <div class="profile-q-bar">
        <span class="profile-q-tag">${safe(quarterPeriod(m))}</span>
        <span>营收 <b>${fmtUnit(m.qRev, "亿元")}</b>（同比 <em class="${m.qRevYoy >= 0 ? "pos" : "neg"}">${fmtSigned(m.qRevYoy)}</em>）</span>
        <span>归母净利 <b>${fmtUnit(m.qProfit, "亿元")}</b>（同比 <em class="${m.qProfitYoy >= 0 ? "pos" : "neg"}">${fmtSigned(m.qProfitYoy)}</em>）</span>
        ${m.grossMargin != null ? `<span>毛利率 <b>${m.grossMargin.toFixed(1)}%</b></span>` : ""}
      </div>`
    : `<div class="profile-q-bar">季报累计数据${pendingMarket}</div>`;
  const range52 = m.low52 != null && m.high52 != null
    ? `${m.low52.toFixed(2)}–${m.high52.toFixed(2)} 元`
    : pendingMarket;
  const priceLabel = m.quoteTime >= "15:00:00" ? "收盘价" : "快照价";
  const tMeta = pct3yMeta(m.pct3y);
  const thermoTitle = m.weeks3y && m.weeks3y < 130 ? `上市以来股价水位（${m.weeks3y} 周）` : "近 3 年股价水位温度计";
  const thermoBlock = m.pct3y != null && m.low3y != null && m.high3y != null
    ? `
      <div class="thermo-box">
        <div class="thermo-head">
          <span class="thermo-title">${safe(thermoTitle)}</span>
          <span class="thermo-badge ${tMeta.cls}">${m.pct3y}% 分位 · ${tMeta.label}</span>
        </div>
        <div class="thermo-track" aria-label="当前股价位于近 3 年前复权周收盘价的 ${m.pct3y}% 分位">
          <span class="thermo-thumb" style="left:${m.pct3y}%"></span>
        </div>
        <div class="thermo-ticks">
          <span>3 年低点 ${m.low3y.toFixed(2)} 元</span>
          <span>52 周 ${range52}</span>
          <span>3 年高点 ${m.high3y.toFixed(2)} 元</span>
        </div>
      </div>`
    : `<p class="fine-print">52 周股价区间：${range52}。</p>`;

  return `
    <section class="panel-section profile-section" aria-labelledby="profile-title">
      <div class="profile-head">
        <h3 id="profile-title">行情与估值快照</h3>
        <span class="caption">${safe(quoteStamp(m))}${m.tradeDate ? "（北京时间）" : ""}</span>
      </div>
      <div class="profile-tags">
        <span class="cap-band-badge">市值区间 ${safe(m.capBand ?? pendingMarket)}</span>
        ${m.exchange ? `<span class="profile-tag">${safe(m.exchange)}</span>` : ""}
      </div>
      <dl class="profile-grid">
        <div><dt>总市值</dt><dd>${fmtCap(m.marketCap)}</dd></div>
        <div><dt>${priceLabel}</dt><dd>${fmtUnit(m.price, "元／股")}</dd></div>
        <div><dt>滚动市盈率 PE (TTM)</dt><dd>${fmtPe(m.pe)}</dd></div>
        <div><dt>市净率 PB</dt><dd>${fmtUnit(m.pb, "倍")}</dd></div>
        <div><dt>股息率 (TTM)</dt><dd class="${m.divYield >= 3.5 ? "pos" : ""}">${fmtYield(m.divYield)}</dd></div>
        <div><dt>距 52 周高点</dt><dd class="${m.drawdown <= -20 ? "dd-deep" : ""}">${fmtSigned(m.drawdown)}</dd></div>
      </dl>
      ${thermoBlock}
      <p class="fine-print">${drawdownMethod} 近 3 年水位基于前复权周收盘价分位统计${m.start3y ? `（起点 ${safe(m.start3y)}）` : ""}。
        <a class="source" href="https://gu.qq.com/${symbol}" target="_blank" rel="noopener noreferrer">腾讯自选股行情</a>
      </p>
      ${qBlock}
      <p class="fine-print">报告期末 ${safe(m.qReportDate ?? pendingMarket)} · 披露日 ${safe(m.qDisclosureDate ?? pendingMarket)}。
        <a class="source" href="https://datapc.eastmoney.com/emdatacenter/profit/detail?code=${company.code}" target="_blank" rel="noopener noreferrer">东方财富业绩报表</a>
      </p>
    </section>`;
}

function renderTrendSection(company) {
  const m = marketOf(company.code);
  const hist = m?.hist;
  if (!Array.isArray(hist) || hist.length < 2) return "";

  const years = hist.map(r => r[0]);
  const n = hist.length;

  // Left chart: Revenue & Net Profit grouped bars
  const W = 284, H = 160, padL = 10, padR = 10, padT = 22, padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const barVals = hist.flatMap(r => [r[1], r[2]]).filter(v => v != null && Number.isFinite(v));
  const rawMax = Math.max(0, ...barVals);
  const rawMin = Math.min(0, ...barVals);
  const span = Math.max(1, rawMax - rawMin);
  const yMax = rawMax > 0 ? rawMax + span * 0.12 : 0;
  const yMin = rawMin < 0 ? rawMin - span * 0.16 : 0;
  const yOfBar = v => padT + ((yMax - v) / Math.max(1e-6, yMax - yMin)) * plotH;
  const y0 = yOfBar(0);
  const slotW = plotW / n;
  const bw = Math.min(20, slotW * 0.3);
  const gap = 4;

  const firstRev = hist[0][1], lastRev = hist[n - 1][1];
  const revCagr = firstRev > 0 && lastRev > 0 && n >= 2
    ? (Math.pow(lastRev / firstRev, 1 / (n - 1)) - 1) * 100
    : null;

  const barsSvg = hist.map((r, i) => {
    const cx = padL + slotW * (i + 0.5);
    const rev = r[1], prof = r[2];
    let g = `<text x="${cx.toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10.2" font-weight="650" fill="#52647c">${r[0]}</text>`;
    if (rev != null) {
      const x1 = cx - bw - gap / 2;
      const yTop = rev >= 0 ? yOfBar(rev) : y0;
      const bh = Math.max(2, Math.abs(yOfBar(rev) - y0));
      const lblY = rev >= 0 ? Math.max(11, yTop - 4) : Math.min(H - 25, y0 + bh + 10);
      g += `<rect x="${x1.toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="#2b65d9"></rect>`;
      g += `<text x="${(x1 + bw / 2).toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" font-size="9.2" font-weight="680" fill="#1b4ca8">${fmtCompactYi(rev)}</text>`;
    }
    if (prof != null) {
      const x2 = cx + gap / 2;
      const yTop = prof >= 0 ? yOfBar(prof) : y0;
      const bh = Math.max(2, Math.abs(yOfBar(prof) - y0));
      const fill = prof >= 0 ? "#0f9d76" : "#d64550";
      const lblY = prof >= 0 ? Math.max(11, yTop - 4) : Math.min(H - 25, y0 + bh + 10);
      g += `<rect x="${x2.toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${fill}"></rect>`;
      g += `<text x="${(x2 + bw / 2).toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" font-size="9.2" font-weight="680" fill="${prof >= 0 ? "#0b7557" : "#b82834"}">${fmtCompactYi(prof)}</text>`;
    }
    return g;
  }).join("");

  // Right chart: Gross Margin & Weighted ROE lines
  const gms = hist.map(r => r[3]);
  const roes = hist.map(r => r[4]);
  const hasGm = gms.some(v => v != null && Number.isFinite(v));
  const hasRoe = roes.some(v => v != null && Number.isFinite(v));
  const rateVals = [...(hasGm ? gms : []), ...(hasRoe ? roes : [])].filter(v => v != null && Number.isFinite(v));
  let rateChartHtml = "";
  if (rateVals.length >= 2) {
    const rMaxRaw = Math.max(...rateVals);
    const rMinRaw = Math.min(...rateVals, 0);
    const rSpan = Math.max(6, rMaxRaw - rMinRaw);
    const rMax = rMaxRaw + rSpan * 0.22;
    const rMin = rMinRaw < 0 ? rMinRaw - rSpan * 0.2 : Math.max(0, rMinRaw - rSpan * 0.14);
    const rPadL = 16, rPadR = 16, rPadT = 22, rPadB = 24;
    const rPlotW = W - rPadL - rPadR;
    const rPlotH = H - rPadT - rPadB;
    const xOfIdx = i => rPadL + (n === 1 ? rPlotW / 2 : (i / (n - 1)) * rPlotW);
    const yOfRate = v => rPadT + ((rMax - v) / Math.max(1e-6, rMax - rMin)) * rPlotH;

    const polyPoints = arr => arr
      .map((v, i) => (v != null && Number.isFinite(v) ? `${xOfIdx(i).toFixed(1)},${yOfRate(v).toFixed(1)}` : null))
      .filter(Boolean)
      .join(" ");

    const zeroLine = rMin < 0 && rMax > 0
      ? `<line x1="${rPadL}" y1="${yOfRate(0).toFixed(1)}" x2="${W - rPadR}" y2="${yOfRate(0).toFixed(1)}" stroke="#cbd7e8" stroke-dasharray="3 3"></line>`
      : "";

    let dotsAndLabels = "";
    for (let i = 0; i < n; i++) {
      const x = xOfIdx(i);
      const gm = gms[i], roe = roes[i];
      const yGm = gm != null ? yOfRate(gm) : null;
      const yRoe = roe != null ? yOfRate(roe) : null;
      let gmDy = -7, roeDy = -7;
      if (yGm != null && yRoe != null && Math.abs(yGm - yRoe) < 16) {
        if (yGm <= yRoe) { gmDy = -8; roeDy = 13; }
        else { roeDy = -8; gmDy = 13; }
      }
      if (yGm != null) {
        const ly = Math.max(11, Math.min(H - 26, yGm + gmDy));
        dotsAndLabels += `<circle cx="${x.toFixed(1)}" cy="${yGm.toFixed(1)}" r="3.4" fill="#3b6de0" stroke="#fff" stroke-width="1.4"></circle>`;
        dotsAndLabels += `<text x="${x.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="9.2" font-weight="680" fill="#2554c4">${gm.toFixed(1)}%</text>`;
      }
      if (yRoe != null) {
        const ly = Math.max(11, Math.min(H - 26, yRoe + roeDy));
        dotsAndLabels += `<circle cx="${x.toFixed(1)}" cy="${yRoe.toFixed(1)}" r="3.4" fill="#d97706" stroke="#fff" stroke-width="1.4"></circle>`;
        dotsAndLabels += `<text x="${x.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="9.2" font-weight="680" fill="#b45309">${roe.toFixed(1)}%</text>`;
      }
      dotsAndLabels += `<text x="${x.toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10.2" font-weight="650" fill="#52647c">${years[i]}</text>`;
    }

    const rateLegend = hasGm
      ? `<span><i style="background:#3b6de0"></i>毛利率</span><span><i style="background:#d97706"></i>加权 ROE</span>`
      : `<span><i style="background:#d97706"></i>加权 ROE（金融不适用毛利率）</span>`;

    rateChartHtml = `
      <div class="trend-card">
        <div class="trend-card-head">
          <strong>盈利质量走势（%）</strong>
          <div class="trend-legend">${rateLegend}</div>
        </div>
        <svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="${safe(company.name)} 4 年毛利率与加权 ROE 趋势">
          <line x1="${rPadL}" y1="${H - rPadB}" x2="${W - rPadR}" y2="${H - rPadB}" stroke="#dce5f2"></line>
          ${zeroLine}
          ${hasGm ? `<polyline fill="none" stroke="#3b6de0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints(gms)}"></polyline>` : ""}
          ${hasRoe ? `<polyline fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints(roes)}"></polyline>` : ""}
          ${dotsAndLabels}
        </svg>
      </div>`;
  }

  return `
    <section class="panel-section trend-section" aria-labelledby="trend-title">
      <div class="profile-head">
        <h3 id="trend-title">${n} 年财报趋势（${years[0]}–${years[n - 1]} 年报）</h3>
        ${revCagr != null ? `<span class="trend-cagr ${revCagr >= 0 ? "pos" : "neg"}">营收 ${n - 1} 年 CAGR ${fmtSigned(revCagr)}</span>` : ""}
      </div>
      <div class="trend-charts-grid">
        <div class="trend-card">
          <div class="trend-card-head">
            <strong>营收与归母净利（亿元）</strong>
            <div class="trend-legend">
              <span><i style="background:#2b65d9"></i>营收</span>
              <span><i style="background:#0f9d76"></i>归母净利</span>
            </div>
          </div>
          <svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="${safe(company.name)} 4 年营业收入与归母净利润柱状图">
            <line x1="${padL}" y1="${y0.toFixed(1)}" x2="${W - padR}" y2="${y0.toFixed(1)}" stroke="#c8d5e8"></line>
            ${barsSvg}
          </svg>
        </div>
        ${rateChartHtml}
      </div>
      <p class="fine-print">口径：东方财富 ${years[0]}–${years[n - 1]} 年报财务摘要（亿元 / %），与下方 2025 年报原表溯源交叉对照。</p>
    </section>`;
}

function renderRelatedChains(company) {
  const rel = (company.board === "optics" ? opticsSubRelations[company.opticsTrack] : null) ?? relationMap[company.board];
  if (!rel || (!rel.up.length && !rel.down.length)) return "";

  const renderGroup = (title, list) => {
    if (!list.length) return "";
    return `
      <div class="rel-group">
        <span class="rel-label">${title}</span>
        <div class="rel-links">
          ${list.map(item => {
            const top = rankBoard(item.board, item.track ?? null).filter(e => e.company.code !== company.code).slice(0, 3);
            if (!top.length) return "";
            const trackAttr = item.track ? ` data-track="${safe(item.track)}"` : "";
            return `
              <div class="rel-row">
                <a class="rel-board" href="${item.track ? `#${item.board}/${item.track}` : `#${item.board}`}">${safe(item.label)}</a>
                <div class="rel-pills">
                  ${top.map(e => `<button type="button" class="chain-leader-pill" data-jump-company="${e.company.code}" data-board="${safe(item.board)}"${trackAttr}>${safe(e.company.name)} <i>${e.total}</i></button>`).join("")}
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;
  };

  return `
    <section class="panel-section" aria-labelledby="rel-title">
      <h3 id="rel-title">产业链上下游串查</h3>
      <div class="rel-box">
        ${renderGroup("关联上游", rel.up)}
        ${renderGroup("关联下游", rel.down)}
      </div>
    </section>`;
}

function copyBriefText(text, btn) {
  const done = () => {
    if (!btn) return;
    const orig = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = orig;
    btn.textContent = "已复制 Markdown ✓";
    btn.classList.add("copied");
    window.setTimeout(() => {
      btn.textContent = orig;
      btn.classList.remove("copied");
    }, 1800);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, cb) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch {}
  ta.remove();
  cb();
}

function buildCompanyMarkdown(entry, weights, boardLabel) {
  const { company, scope, finance } = entry;
  const m = marketOf(company.code) ?? {};
  const isCons = consumerBoards.has(company.board);
  const isFin = financeBoards.has(company.board);
  const labels = dimNamesFor(company.board);
  const rep = reportFor(entry);
  const repTitle = company.reportKind ?? "2025 年报";
  const pdfLink = p => `[${repTitle} PDF 第 ${p} 页](${rep.report}#page=${p})`;
  const { coverage, advanced, production } = scope.assessment;
  const noteVal = userNotes[company.code]?.trim();
  const covLbl = isFin ? "牌照与客群矩阵" : isCons ? "品牌与品类矩阵" : "产品覆盖";
  const advLbl = isFin ? "资产质量与风控壁垒" : isCons ? "壁垒与高端化出海" : "先进应用";
  const prodLbl = isFin ? "资本渠道与股东回报" : isCons ? "渠道掌控与规模动销" : "交付与验证";

  const lines = [
    `# ${company.name}（${company.code}）行研简报`,
    "",
    `- **所属榜单**：${boardLabel}（第 ${entry.rank} 名） · **产业实力评分**：**${entry.total} / ${scoreScale} 分**`,
    `- **核心逻辑**：${company.reason}`,
    "",
    `## 一、行情与估值快照（${quoteStamp(m) || marketSnapshotDate}）`,
    "",
    `| 总市值 | 市值区间 | 最新价 | PE (TTM) | PB | 股息率 (TTM) | 距 52 周高点 | 近 3 年水位 |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
    `| ${fmtCap(m.marketCap)} | ${m.capBand ?? pendingMarket} | ${fmtUnit(m.price, "元")} | ${fmtPe(m.pe)} | ${fmtUnit(m.pb, "倍")} | ${fmtYield(m.divYield)} | ${fmtSigned(m.drawdown)} | ${m.pct3y != null ? `${m.pct3y}%（${pct3yMeta(m.pct3y).label}，3年 ${m.low3y?.toFixed(2)}–${m.high3y?.toFixed(2)} 元）` : pendingMarket} |`,
    "",
    m.qReportDate
      ? `- **${quarterPeriod(m)}**：营收 **${fmtUnit(m.qRev, "亿元")}**（同比 ${fmtSigned(m.qRevYoy)}），归母净利 **${fmtUnit(m.qProfit, "亿元")}**（同比 ${fmtSigned(m.qProfitYoy)}）${m.grossMargin != null ? `，毛利率 ${m.grossMargin.toFixed(1)}%` : ""}${m.roe != null ? `，ROE ${m.roe.toFixed(1)}%` : ""}（披露日 ${m.qDisclosureDate ?? pendingMarket}）`
      : `- **最新季报**：${pendingMarket}`,
    "",
    ...(Array.isArray(m.hist) && m.hist.length >= 2
      ? [
          `### ${m.hist.length} 年年报财务趋势（${m.hist[0][0]}–${m.hist[m.hist.length - 1][0]}，东财口径）`,
          "",
          `| 年度 | 营业收入（亿元） | 归母净利润（亿元） | 毛利率 | 加权 ROE |`,
          `| :--- | :--- | :--- | :--- | :--- |`,
          ...m.hist.map(([yr, rev, prof, gm, roe]) =>
            `| ${yr} | ${rev != null ? rev.toFixed(2) : "—"} | ${prof != null ? prof.toFixed(2) : "—"} | ${gm != null ? `${gm.toFixed(1)}%` : "—"} | ${roe != null ? `${roe.toFixed(1)}%` : "—"} |`),
          "",
        ]
      : []),
    ...(company.financeMetrics && FINANCE_METRIC_LABELS[company.board]
      ? [
          "### 大金融专属核心指标（2025 年报）",
          "",
          ...FINANCE_METRIC_LABELS[company.board]
            .filter(([k]) => company.financeMetrics[k] != null)
            .map(([k, lbl]) => `- **${lbl}**：${company.financeMetrics[k]}`),
          "",
        ]
      : []),
    `## 二、产业实力拆解（2025 年报原页溯源）`,
    "",
    `- **${labels.technology}（${entry.technology} / ${weights.technology} 分）**`,
    `  - ${covLbl}（${coverage[0]}/5）：${coverage[1]}（${pdfLink(coverage[2])}）`,
    `  - ${advLbl}（${advanced[0]}/5）：${advanced[1]}（${pdfLink(advanced[2])}）`,
    `- **${labels.production}（${entry.production} / ${weights.production} 分）**`,
    `  - ${prodLbl}（${production[0]}/5）：${production[1]}（${pdfLink(production[2])}）`,
  ];

  if (finance) {
    lines.push(
      `- **${labels.finance}（${finance.total} / ${weights.finance} 分）**：2025 合并营收 **${amount(company.financials[0])} 亿元**、归母净利润 **${amount(company.financials[1])} 亿元**（规模 ${finance.scale}/100，净利率 ${percent(finance.margin)} 得 ${finance.profitability}/100）、经营现金流 **${amount(company.financials[2])} 亿元**（收现比 ${percent(finance.cashRatio)}，现金流 ${finance.cash}/50）—— [${repTitle}财务原表第 ${company.financialPage} 页](${company.report}#page=${company.financialPage})`,
    );
  }

  lines.push("", "## 三、2025 年报关键经营披露", "");
  for (const [lbl, val, pg] of scope.facts) {
    lines.push(`- **${lbl}**：${val}（${pdfLink(pg)}）`);
  }

  if (noteVal) {
    lines.push("", "## 四、个人跟踪笔记", "", noteVal);
  }

  return lines.join("\n");
}

function buildComparisonMarkdown(comparison, heading) {
  const { pair, rows, gap, tied } = comparison;
  const [a, b] = pair;
  const ma = marketOf(a.company.code) ?? {};
  const mb = marketOf(b.company.code) ?? {};
  const lines = [
    `# ${heading}`,
    "",
    `- **结论**：${tied ? `同分并列（${a.total} 分）` : gap === 0 ? "总分相同" : `${a.company.name} 领先 ${b.company.name} ${gap} 分`}（快照日期：${marketSnapshotDate}）`,
    "",
    `| 对比维度 | ${a.company.name}（${a.company.code}） | ${b.company.name}（${b.company.code}） | 分差 / 备注 |`,
    `| :--- | :--- | :--- | :--- |`,
    `| **产业实力总分** | **${a.total} 分**（第 ${a.rank} 名） | **${b.total} 分**（第 ${b.rank} 名） | ${gap > 0 ? `${a.company.name} +${gap}` : "持平"} |`,
  ];
  for (const r of rows) {
    const pa = a.breakdown[r.key];
    const pb = b.breakdown[r.key];
    const diff = r.gap > 0 ? `${a.company.name} +${r.gap}` : r.gap < 0 ? `${b.company.name} +${Math.abs(r.gap)}` : "持平";
    lines.push(`| ${r.label} | ${pa.points}/${pa.max} | ${pb.points}/${pb.max} | ${diff} |`);
  }
  lines.push(
    `| 2025 营收 / 净利 / 现金流（亿元） | ${amount(a.company.financials[0])} / ${amount(a.company.financials[1])} / ${amount(a.company.financials[2])} | ${amount(b.company.financials[0])} / ${amount(b.company.financials[1])} / ${amount(b.company.financials[2])} | 合并报表 |`,
    `| 总市值 / PE(TTM) / PB | ${fmtCap(ma.marketCap)} / ${fmtPe(ma.pe)} / ${fmtUnit(ma.pb, "倍")} | ${fmtCap(mb.marketCap)} / ${fmtPe(mb.pe)} / ${fmtUnit(mb.pb, "倍")} | ${marketSnapshotDate} |`,
    `| 股息率 (TTM) / 近 3 年水位 | ${fmtYield(ma.divYield)} / ${ma.pct3y != null ? `${ma.pct3y}%` : pendingMarket} | ${fmtYield(mb.divYield)} / ${mb.pct3y != null ? `${mb.pct3y}%` : pendingMarket} | 前复权周 K |`,
    `| 距 52 周高点回撤 | ${fmtSigned(ma.drawdown)} | ${fmtSigned(mb.drawdown)} | 前复权日 K |`,
    `| ${quarterLabel}营收 / 净利同比 | ${fmtSigned(ma.qRevYoy)} / ${fmtSigned(ma.qProfitYoy)} | ${fmtSigned(mb.qRevYoy)} / ${fmtSigned(mb.qProfitYoy)} | 累计同比 |`,
    "",
    `- **年报原文**：[${a.company.name} 2025 年报](${a.company.report}#page=${a.company.financialPage}) ｜ [${b.company.name} 2025 年报](${b.company.report}#page=${b.company.financialPage})`,
  );
  return lines.join("\n");
}

const FINANCE_METRIC_LABELS = {
  banks: [
    ["roe", "加权平均 ROE"],
    ["nim", "净息差 (NIM)"],
    ["npl", "不良贷款率"],
    ["provision", "拨备覆盖率"],
    ["cet1", "核心一级资本充足率"],
    ["dividendRate", "现金分红率"],
  ],
  brokers: [
    ["roe", "加权平均 ROE"],
    ["netCapital", "母公司净资本"],
    ["brokerageRev", "经纪 / 财富管理收入"],
    ["ibRev", "投行业务收入"],
    ["amRev", "资管业务收入"],
    ["dividendRate", "现金分红率"],
  ],
  insurance: [
    ["roe", "加权平均 ROE"],
    ["nbv", "寿险新业务价值 (NBV)"],
    ["nbvYoy", "NBV 同比增速"],
    ["ev", "内含价值 (EV)"],
    ["cor", "财险综合成本率 (COR)"],
    ["invYield", "总投资收益率"],
    ["dividendRate", "现金分红率"],
  ],
};

function renderFinanceMetricsSection(company) {
  const fm = company.financeMetrics;
  const schema = FINANCE_METRIC_LABELS[company.board];
  if (!fm || !schema) return "";
  const rows = schema.filter(([k]) => fm[k] != null);
  if (!rows.length) return "";
  return `
    <section class="panel-section fin-metrics-section" aria-labelledby="fin-metrics-title">
      <h3 id="fin-metrics-title">大金融专属核心指标（2025 年报）</h3>
      <dl class="fin-metrics-grid">
        ${rows.map(([k, label]) => `<div><dt>${safe(label)}</dt><dd>${safe(fm[k])}</dd></div>`).join("")}
      </dl>
    </section>`;
}

function renderCompanyDetails(entry, weights, boardLabel) {
  const { company, scope, finance } = entry;
  const { coverage, advanced, production } = scope.assessment;
  const evidenceReport = reportFor(entry);
  const isCons = consumerBoards.has(company.board);
  const isFin = financeBoards.has(company.board);
  const labels = dimNamesFor(company.board);
  const covLbl = isFin ? "牌照与客群矩阵" : isCons ? "品牌与品类矩阵" : "产品覆盖";
  const advLbl = isFin ? "资产质量与风控壁垒" : isCons ? "壁垒与高端化出海" : "先进应用";
  const prodLbl = isFin ? "资本渠道与股东回报" : isCons ? "渠道掌控与规模动销" : "交付与验证";
  const technicalEvidence = evidenceLine(evidenceReport, coverage, covLbl)
    + evidenceLine(evidenceReport, advanced, advLbl);
  const productionEvidence = evidenceLine(evidenceReport, production, prodLbl);
  const financialEvidence = finance ? renderFinanceEvidence(company, finance, entry) : "";

  const facts = scope.facts.map(([label, value, page]) => `
    <li><span class="panel-meta">${safe(label)}</span><strong>${safe(value)}</strong>${sourceLink(evidenceReport, page)}</li>
  `).join("");
  const metrics = ["营业收入", "归母净利润", "经营现金流"].map((label, i) => `
    <div><dt>${label}</dt><dd>${amount(company.financials[i])}</dd></div>
  `).join("");

  const isStar = watchlist.has(company.code);
  const noteVal = userNotes[company.code] ?? "";
  currentBriefBuilder = () => buildCompanyMarkdown(entry, weights, boardLabel);

  showPanel("公司详情", `
    <div class="panel-title-row">
      <div>
        <h2 id="panel-title">${safe(company.name)}</h2>
        <p class="panel-meta">${company.code} · ${safe(boardLabel)}第 ${entry.rank} 名</p>
      </div>
      <div class="panel-title-right">
        <button type="button" class="copy-brief-btn" id="copy-brief-btn" title="复制带年报页码和估值的 Markdown 行研简报">复制简报</button>
        <button type="button" class="watch-btn${isStar ? " active" : ""}" data-watch-toggle="${company.code}" aria-pressed="${isStar}">
          ${isStar ? "★ 已关注" : "☆ 加自选"}
        </button>
        <p class="panel-score">${entry.total}<small>分</small></p>
      </div>
    </div>
    <section class="panel-section" aria-labelledby="business-title">
      <h3 id="business-title">主营业务与上榜理由</h3>
      <p class="panel-lead">${safe(company.reason)}</p>
      ${scope !== company ? `<p class="fine-print"><strong>本赛道</strong> ${safe(scope.reason)}</p>` : ""}
    </section>
    ${renderProfileSection(company)}
    ${renderFinanceMetricsSection(company)}
    ${renderTrendSection(company)}
    <section class="panel-section" aria-labelledby="breakdown-title">
      <h3 id="breakdown-title">评分依据（2025 年报）</h3>
      <dl class="score-breakdown">
        ${breakdownItem("technology", entry.technology, weights.technology, technicalEvidence, labels)}
        ${breakdownItem("production", entry.production, weights.production, productionEvidence, labels)}
        ${finance ? breakdownItem("finance", finance.total, weights.finance, financialEvidence, labels) : ""}
      </dl>
    </section>
    <section class="panel-section" aria-labelledby="facts-title">
      <h3 id="facts-title">2025 年关键披露</h3>
      <ul class="facts">${facts}</ul>
    </section>
    <section class="panel-section" aria-labelledby="financial-title">
      <h3 id="financial-title">2025 合并财务 · 亿元</h3>
      <dl class="metrics">${metrics}</dl>
      <p class="fine-print">${sourceLink(company, company.financialPage, "打开财务原表")}</p>
    </section>
    ${renderRelatedChains(company)}
    <section class="panel-section" aria-labelledby="note-title">
      <div class="note-head">
        <h3 id="note-title">我的跟踪笔记</h3>
        <span class="caption" id="note-status">自动保存在本机浏览器</span>
      </div>
      <textarea id="company-note" class="company-note" data-note-code="${company.code}" rows="3" placeholder="随手记下你的跟踪逻辑、目标市值或待验证催化剂（如：等 Q4 看新产线放量 / PE 回到 25x 以下关注）...">${safe(noteVal)}</textarea>
    </section>`);
}

function showCompany(code) {
  const entry = active?.entries.find(({ company }) => company.code === code);
  if (entry) {
    renderCompanyDetails(entry, active.weights, active.name);
    return;
  }
  const c = companies.find(x => x.code === code);
  if (c) showCompanyFromBoard(code, c.board, null);
}

function showCompanyFromBoard(code, board, track = null) {
  const entries = rankBoard(board, track);
  const entry = entries.find(({ company }) => company.code === code);
  if (!entry) return;
  const weights = track ? scoreWeights.track : scoreWeights.overall;
  renderCompanyDetails(entry, weights, routeName(board, track));
}

function compareEvidenceCell(entry, key) {
  const { points, max } = entry.breakdown[key];
  const pointsLabel = `<p class="comparison-points">${points}<span> / ${max} 分</span></p>`;
  if (key === "finance") {
    return `<td>${pointsLabel}${renderFinanceEvidence(entry.company, entry.finance)}</td>`;
  }

  const [, evidence, page] = entry.scope.assessment[key];
  const status = key === "production" ? entry.scope.comparison?.stage : null;
  return `
    <td>
      ${pointsLabel}
      ${status ? `<span class="comparison-stage">${safe(status)}</span>` : ""}
      <p class="comparison-detail">${safe(evidence)}</p>
      ${sourceLink(reportFor(entry), page, `原文第 ${page} 页`)}
    </td>`;
}

function compareMetricCell(entry, key) {
  const { value, basis, page } = entry.scope.comparison.metrics[key];
  return `
    <td>
      <strong class="${value === null ? "comparison-pending" : ""}">${safe(value ?? "待核验")}</strong>
      <p class="comparison-detail">${safe(basis)}</p>
      ${sourceLink(reportFor(entry), page, `原文第 ${page} 页`)}
    </td>`;
}

function compareDisclosures(pair, layout) {
  if (layout && pair.every(entry => layout.rows.every(([key]) => entry.scope.comparison?.metrics[key]))) {
    return `
      <tr class="comparison-section-row"><th colspan="3" scope="rowgroup">${safe(layout.heading)}</th></tr>
      ${layout.rows.map(([key, label]) => `
        <tr><th scope="row">${safe(label)}</th>${pair.map(entry => compareMetricCell(entry, key)).join("")}</tr>
      `).join("")}`;
  }

  return `
    <tr class="comparison-section-row"><th colspan="3" scope="rowgroup">业务披露与口径</th></tr>
    <tr>
      <th scope="row">年报披露</th>
      ${pair.map(entry => `<td><ul class="comparison-facts">
        ${entry.scope.facts.map(([label, value, page]) => `
          <li>
            <span class="comparison-detail">${safe(label)}</span>
            <strong>${safe(value)}</strong>
            ${sourceLink(reportFor(entry), page, `原文第 ${page} 页`)}
          </li>
        `).join("")}
      </ul></td>`).join("")}
    </tr>`;
}

function comparisonFinancialRows(pair) {
  if (!pair[0].finance) return "";
  const labels = ["营业收入", "归母净利润", "经营现金流"];
  return `
    <tbody>
      <tr class="comparison-section-row"><th colspan="3" scope="rowgroup">2025 年合并财务（亿元）</th></tr>
      ${labels.map((label, index) => `
        <tr><th scope="row">${label}</th>${pair.map(entry => `<td class="comparison-financial-value">${amount(entry.company.financials[index])}</td>`).join("")}</tr>
      `).join("")}
    </tbody>`;
}

function comparisonMarketRows(pair) {
  const rows = [
    ["行情时间（北京时间）", quoteStamp],
    ["总市值／区间", m => m?.capBand ? `${fmtCap(m.marketCap)}（${m.capBand}）` : fmtCap(m?.marketCap)],
    ["PE (TTM)／PB", m => `${fmtPe(m?.pe)} / ${fmtUnit(m?.pb, "倍")}`],
    ["股息率／近 3 年水位", m => `${fmtYield(m?.divYield)} / ${m?.pct3y != null ? `${m.pct3y}% 分位` : pendingMarket}`],
    ["距 52 周高点", m => fmtSigned(m?.drawdown)],
    ["季报口径", quarterPeriod],
    ["累计营收／同比", m => `${fmtUnit(m?.qRev, "亿元")} / ${fmtSigned(m?.qRevYoy)}`],
    ["累计归母净利／同比", m => `${fmtUnit(m?.qProfit, "亿元")} / ${fmtSigned(m?.qProfitYoy)}`],
  ];
  return `
    <tbody>
      <tr class="comparison-section-row"><th colspan="3" scope="rowgroup">行情及季报快照</th></tr>
      ${rows.map(([label, fn]) => `
        <tr><th scope="row">${label}</th>${pair.map(entry => `<td class="comparison-financial-value">${safe(fn(marketOf(entry.company.code)))}</td>`).join("")}</tr>
      `).join("")}
    </tbody>`;
}

function showComparison(customComparison = null, isCustomPk = false) {
  const comparison = customComparison ?? active?.comparison;
  if (!comparison) return;

  const { pair, rows, gap, tied, tieBreak } = comparison;
  const [first, second] = pair;
  const difference = tied ? `同分并列 · ${first.total} 分` : gap === 0 ? "总分相同" : `${first.company.name}领先 ${gap} 分`;
  const revenueNote = tieBreak === "2025 年合并营收"
    ? pair.map(({ company }) => company.name + " " + amount(company.financials[0]) + " 亿元").join("、")
    : "";
  const tieNote = tieBreak
    ? `<p class="comparison-detail">按 ${safe(tieBreak)} 排序，${safe(first.company.name)}居前。${revenueNote ? safe(revenueNote) + "。" : ""}</p>`
    : "";
  const differences = [...rows].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).map(({ label, gap: change }) => {
    const winner = change > 0 ? pair[0] : pair[1];
    const result = change ? `${winner.company.name} +${Math.abs(change)} 分` : "持平";
    const side = change > 0 ? "first" : change < 0 ? "second" : "tie";
    return `<li class="comparison-delta ${side}"><span>${safe(label)}</span><strong>${safe(result)}</strong></li>`;
  }).join("");
  const columns = pair.map((entry, idx) => {
    const report = reportFor(entry);
    const date = entry.scope.comparison?.reportDate ?? report.report.match(/\/(\d{4}-\d{2}-\d{2})\//)?.[1];
    const reportDate = date ? `年报 ${date}` : "2025 年报";
    return `
      <th scope="col" class="comparison-company${idx === 0 ? " first" : ""}">
        <span class="comparison-rank">${tied ? "并列" : ""}第 ${entry.rank} 名</span>
        <span class="comparison-company-name">${safe(entry.company.name)}</span>
        <span class="comparison-company-score">${entry.total}<small> 分</small></span>
        <span class="comparison-report-date">${safe(reportDate)}</span>
      </th>`;
  }).join("");
  const scoreRows = rows.map(({ key, label }) => `
    <tr><th scope="row">${safe(label)}</th>${pair.map(entry => compareEvidenceCell(entry, key)).join("")}</tr>
  `).join("");
  const disclosureRows = compareDisclosures(pair, tracks[active?.track]?.comparison);
  const deltaClass = first.finance ? " comparison-deltas-four" : "";
  const heading = isCustomPk
    ? `${first.company.name} vs ${second.company.name} 自由 PK`
    : `${active.name}${active.name.endsWith("榜") ? "前两家对照" : "榜首对照"}`;
  currentBriefBuilder = () => buildComparisonMarkdown(comparison, heading);

  showPanel(isCustomPk ? "自由 PK 对照" : "榜首对照", `
    <div class="comparison-head-bar">
      <h2 id="panel-title">${safe(heading)}</h2>
      <button type="button" class="copy-brief-btn" id="copy-brief-btn" title="复制双公司对比 Markdown 表格">复制 PK 简报</button>
    </div>
    <div class="comparison-summary">
      <p class="comparison-result">${safe(difference)}</p>
      ${tieNote}
      <ul class="comparison-deltas${deltaClass}" aria-label="分差来源">${differences}</ul>
    </div>
    <table class="comparison-table" aria-label="两家公司的分项得分、年报披露与估值对比">
      <colgroup><col class="comparison-label-column"><col span="2"></colgroup>
      <thead><tr><th scope="col">维度</th>${columns}</tr></thead>
      <tbody>${scoreRows}</tbody>
      <tbody>${disclosureRows}</tbody>
      ${comparisonFinancialRows(pair)}
      ${comparisonMarketRows(pair)}
    </table>
    <p class="fine-print">行情与前复权日 K 来自腾讯自选股，季报累计数据来自东方财富业绩报表。缺少可核验值时标为待核验。</p>`, true);
}

function showMethod() {
  showPanel("榜单方法", `
    <h2 id="panel-title">评分规则与数据说明</h2>
    <p class="panel-lead">产业实力评分依据 2025 年度报告原页。行情与季报作为独立快照展示。</p>
    <section class="panel-section">
      <h3>综合榜 · 1,000 分制（统一 400 / 350 / 250 权重，精细拉开头部差距）</h3>
      <ul class="method-list">
        <li><strong>技术 / 品牌与壁垒 / 牌照与风控 400 分</strong><p>硬科技与制造业对应「产品覆盖 + 先进应用」各 200 分；大消费映射为「品牌与品类矩阵 + 壁垒与高端化出海」；大金融映射为「牌照与客群矩阵 + 资产质量与风控壁垒」，均以 0–5 档乘以 40 计算。</p></li>
        <li><strong>量产 / 渠道与动销 / 资本与回报 350 分</strong><p>硬科技对应「交付与验证」，大消费对应「渠道掌控与规模动销」，大金融对应「资本渠道与股东回报」，均采用 0–5 档、每档 70 分。</p></li>
        <li><strong>经营 250 分（连续精细打分，彻底告别头部扎堆同分）</strong><p>① <b>规模 100 分</b>：2025 合并营收对数曲线（3 亿→5,000 亿元，0–50 分）＋ 归母净利润体量对数曲线（0.5 亿→1,500 亿元，0–50 分）；② <b>盈利能力 100 分</b>：归母净利率 0–20% 连续升至 65 分，20%–50% 精细拉开至 100 分；③ <b>现金流质量 50 分</b>：收现比（OCF/营收，0–40% 得 0–30 分）＋ 净现比（OCF/净利，0–1.2x 得 0–20 分）。大金融板块详情页另附 PB-ROE、净息差、不良率、拨备、净资本、NBV/EV/COR 等金融原生指标。</p></li>
        <li><strong>跨行业校准分（总榜与筛子可一键切换）</strong><p>不同行业存在天然财务形态差异（如银行业净利率常年 40%+，制造业龙头多在 10%–18%）。切换「跨行业校准」后，经营 250 分按 <code>45% 绝对经营分 ＋ 55% 所属细分板块内相对上限分</code> 折算，既保留跨板块真实利润体量分差，又让制造业/消费/科技冠军与国有大行公平同台对比。</p></li>
      </ul>
    </section>
    <section class="panel-section">
      <h3>细分赛道榜 · 1,000 分制</h3>
      <p class="panel-lead">产品覆盖 200 分（每档 40 分）、先进应用 350 分（每档 70 分）、交付与验证 450 分（每档 90 分）。细分榜覆盖半导体设备、光通信与跨周期四大板块。</p>
    </section>
    <section class="panel-section">
      <h3>行情和季报快照</h3>
      <p class="panel-lead">最近行情日期为 ${safe(marketSnapshotDate)}。腾讯自选股提供人民币股价、总市值、滚动市盈率、市净率、TTM 股息率、52 周前复权日 K 及近 3 年前复权周 K 股价水位分位。东方财富业绩报表提供带报告期和披露日的累计季报数据与 2022–2025 四年年报财务趋势。营收增速排序和四象限使用同一报告期。</p>
      <p class="fine-print">${drawdownMethod}</p>
    </section>
    <section class="panel-section">
      <h3>证据档位</h3>
      <ul class="method-list">
        <li><strong>产品覆盖 / 品牌与品类矩阵</strong><p>0 为资料不足，1–2 为研发或单一小品类，3 为一个成熟主系列，4 为多系列/多价格带布局，5 为覆盖多个关键环节或全国/全球全矩阵龙头。</p></li>
        <li><strong>先进应用 / 壁垒与高端化出海</strong><p>0 为资料不足，1–2 为同质化竞争或原型阶段，3 为常规工艺或大众产品，4 为明确先进应用/品牌溢价或出海突破，5 为关键先进工艺、顶级提价权或全球第一梯队实绩。</p></li>
        <li><strong>交付与验证 / 渠道掌控与规模动销</strong><p>0 为资料不足，1–2 为送样验证或渠道收缩，3 为小批量/区域渠道或转型期，4 为批量供货或全国成熟动销，5 为多产品规模交付、高密度渠道掌控或极强现金流复购证据。</p></li>
      </ul>
    </section>
    <section class="panel-section">
      <h3>样本范围与个人功能</h3>
      <p class="panel-lead">全市场总榜覆盖六大引擎：硬科技与 TMT（半导体全链/光通信/PCB/服务器/运营商与 AI 软件/消费电子光电安防/传媒游戏共 13 个板块）、高端制造出海（汽车智驾/军工/机械/电力储能/机器人 61 家）、大消费（8 个板块 72 家）、大金融（银行/券商/保险 30 家）、顺周期与资源基建（化工/建材基建/交运公用/资源 46 家）及医药与高端器械共 ${rankBoard("all-market").length} 家公司，另含 3 家设备细分专用样本（精测电子、芯源微、先导基电），总计 ${companies.length} 家。支持任意勾选 2 家自由 PK、一键复制 Markdown 行研简报、本地自选与跟踪笔记导出备份。</p>
    </section>`);
}

function exportPersonalData() {
  const payload = { exportedAt: new Date().toISOString(), watchlist: [...watchlist], notes: userNotes };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `a-share-notes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importPersonalData() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.watchlist)) {
        watchlist = new Set(parsed.watchlist.filter(c => typeof c === "string"));
        saveJson(WATCHLIST_KEY, [...watchlist]);
      }
      if (parsed.notes && typeof parsed.notes === "object") {
        userNotes = { ...userNotes, ...parsed.notes };
        saveJson(NOTES_KEY, userNotes);
      }
      if (active) {
        renderLeaders();
        renderFilterBar();
        renderTable();
      } else if (!watchlistContent.hidden) {
        renderWatchlistView();
      } else if (!screenerContent.hidden) {
        renderScreener();
      }
      updateWatchBadge();
    } catch {
      window.alert("导入失败：请确认选择的是之前导出的 JSON 备份文件。");
    }
  });
  input.click();
}

// Event wiring
const reportLabelEl = find("#report-label");
if (reportLabelEl && marketSnapshotDate) {
  reportLabelEl.innerHTML = `<span class="report-dot" aria-hidden="true"></span>2025 年报 · 行情 ${safe(marketSnapshotDate.slice(5))}`;
}

search.addEventListener("input", () => {
  if (active) {
    renderTable();
    if (showQuadrant) renderQuadrant();
  }
});
sortSelect.addEventListener("change", () => {
  activeSort = sortSelect.value;
  if (active) renderTable();
  else if (!watchlistContent.hidden) renderWatchlistView();
  updateWatchBadge();
});
find("#method-button").addEventListener("click", showMethod);
compareButton.addEventListener("click", () => showComparison());
quadrantToggle.addEventListener("click", () => {
  showQuadrant = !showQuadrant;
  quadrantToggle.classList.toggle("is-active", showQuadrant);
  renderQuadrant();
});

quadrantSection.addEventListener("click", event => {
  if (event.target.closest("#quadrant-close")) {
    showQuadrant = false;
    quadrantToggle.classList.remove("is-active");
    quadrantSection.hidden = true;
    return;
  }
  const dot = event.target.closest(".q-dot[data-code]");
  if (dot) showCompany(dot.dataset.code);
});

quadrantSection.addEventListener("change", event => {
  const sel = event.target.closest("#quadrant-board-select");
  if (sel) {
    quadrantBoardFilter = sel.value;
    renderQuadrant();
  }
});

function inspectQuadrantDot(dot) {
  const bar = quadrantSection.querySelector("#quadrant-inspect");
  const hoverLayer = quadrantSection.querySelector("#q-hover-layer");
  if (!dot || !bar || !active) return;
  const entry = active.entries.find(e => e.company.code === dot.dataset.code);
  if (!entry) return;
  const m = marketOf(entry.company.code);
  const g = comparableGrowth(m);
  bar.innerHTML = `
    <strong>${safe(entry.company.name)}</strong>
    <span class="q-tag">${safe(boards[entry.company.board].title)} · ${entry.company.code}</span>
    <span>实力 <b>${entry.total} 分</b></span>
    <span>营收同比 <b class="${g >= 0 ? "pos" : "neg"}">${fmtSigned(g)}</b></span>
    <span>净利同比 <b class="${m?.qProfitYoy >= 0 ? "pos" : "neg"}">${fmtSigned(m?.qProfitYoy)}</b></span>
    <span>总市值 <b>${fmtCap(m?.marketCap)}</b></span>
    <span>PE <b>${fmtPe(m?.pe)}</b></span>
    <span>回撤 <b class="${m?.drawdown <= -20 ? "dd-deep" : ""}">${fmtSigned(m?.drawdown)}</b></span>`;
  if (hoverLayer) {
    const cx = Number(dot.dataset.cx);
    const cy = Number(dot.dataset.cy);
    const r = Number(dot.dataset.r) || 5.5;
    const tag = `${entry.company.name} · ${entry.total}分 / ${fmtSigned(g)}`;
    const cjk = (tag.match(/[\u4e00-\u9fff]/g) || []).length;
    const pillW = Math.max(100, cjk * 11 + (tag.length - cjk) * 6.4 + 20);
    const pillH = 22;
    const flipLeft = cx + r + 10 + pillW > 834;
    const px = flipLeft ? Math.max(60, cx - r - 8 - pillW) : Math.min(834 - pillW, cx + r + 8);
    const py = Math.max(30, Math.min(384 - pillH, cy - pillH / 2));
    hoverLayer.innerHTML = `
      <circle cx="${cx}" cy="${cy}" r="${(r + 3.5).toFixed(1)}" fill="none" stroke="#1f5cd1" stroke-width="2" stroke-opacity="0.85"></circle>
      <rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="6" fill="#0f2544" fill-opacity="0.93"></rect>
      <text x="${(px + pillW / 2).toFixed(1)}" y="${(py + 14.5).toFixed(1)}" text-anchor="middle" font-size="10.8" font-weight="650" fill="#ffffff">${safe(tag)}</text>`;
  }
}

quadrantSection.addEventListener("mouseover", event => {
  const dot = event.target.closest(".q-dot[data-code]");
  if (dot) inspectQuadrantDot(dot);
});

quadrantSection.addEventListener("focusin", event => {
  const dot = event.target.closest(".q-dot[data-code]");
  if (dot) inspectQuadrantDot(dot);
});

quadrantSection.addEventListener("mouseleave", () => {
  const hoverLayer = quadrantSection.querySelector("#q-hover-layer");
  if (hoverLayer) hoverLayer.innerHTML = "";
});

quadrantSection.addEventListener("keydown", event => {
  const dot = event.target.closest(".q-dot[data-code]");
  if (dot && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    showCompany(dot.dataset.code);
  }
});

filterBar.addEventListener("click", event => {
  const pill = event.target.closest("[data-filter]");
  if (pill) {
    activeFilter = pill.dataset.filter;
    renderFilterBar();
    renderTable();
    if (showQuadrant) renderQuadrant();
    return;
  }
  if (event.target.closest("#export-notes-btn")) exportPersonalData();
  if (event.target.closest("#import-notes-btn")) importPersonalData();
});

scoreModeSwitch?.addEventListener("click", event => {
  const btn = event.target.closest("[data-score-mode]");
  if (!btn || !active || btn.dataset.scoreMode === scoreMode) return;
  scoreMode = btn.dataset.scoreMode;
  updateWatchBadge();
renderBoard();
});

screenerContent.addEventListener("click", event => {
  const presetBtn = event.target.closest("[data-sc-preset]");
  if (presetBtn) {
    const id = presetBtn.dataset.scPreset;
    const cfg = SCREENER_PRESETS[id];
    if (cfg) {
      screenerState = { ...screenerState, ...cfg.patch, preset: id, engines: new Set(cfg.patch.engines) };
      renderScreener();
    }
    return;
  }
  const engBtn = event.target.closest("[data-sc-engine]");
  if (engBtn) {
    const id = engBtn.dataset.scEngine;
    if (screenerState.engines.has(id)) {
      if (screenerState.engines.size > 1) screenerState.engines.delete(id);
    } else {
      screenerState.engines.add(id);
    }
    screenerState.preset = "custom";
    renderScreener();
    return;
  }
  const copyBtn = event.target.closest("#sc-copy-md");
  if (copyBtn) {
    const { list } = runScreenerEntries();
    copyBriefText(buildScreenerMarkdown(list), copyBtn);
    return;
  }
  const starBtn = event.target.closest("[data-sc-star]");
  if (starBtn) {
    const code = starBtn.dataset.scStar;
    if (watchlist.has(code)) watchlist.delete(code);
    else watchlist.add(code);
    saveJson(WATCHLIST_KEY, [...watchlist]);
    updateWatchBadge();
    renderScreener();
    return;
  }
  const pkBtn = event.target.closest("[data-sc-pk]");
  if (pkBtn) {
    const code = pkBtn.dataset.scPk;
    if (pkSelection.includes(code)) pkSelection = pkSelection.filter(c => c !== code);
    else if (pkSelection.length >= 2) pkSelection = [pkSelection[1], code];
    else pkSelection.push(code);
    renderScreener();
    return;
  }
  const compBtn = event.target.closest("[data-sc-company]");
  if (compBtn) {
    showCompanyFromBoard(compBtn.dataset.scCompany, compBtn.dataset.board, null);
  }
});

screenerContent.addEventListener("change", event => {
  const field = event.target.closest("[data-sc-field]");
  if (field) {
    screenerState[field.dataset.scField] = field.value;
    screenerState.preset = "custom";
    renderScreener();
    return;
  }
  if (event.target.id === "sc-pos-ocf") {
    screenerState.positiveOcf = event.target.checked;
    screenerState.preset = "custom";
    renderScreener();
    return;
  }
  if (event.target.id === "sc-sort") {
    screenerState.sort = event.target.value;
    renderScreener();
  }
});

watchlistContent.addEventListener("click", event => {
  const tab = event.target.closest("[data-wl-tab]");
  if (tab) {
    watchlistTab = tab.dataset.wlTab;
    renderWatchlistView();
    return;
  }
  if (event.target.closest("#wl-export-btn")) { exportPersonalData(); return; }
  if (event.target.closest("#wl-import-btn")) { importPersonalData(); return; }
  const copyAll = event.target.closest("#wl-copy-all");
  if (copyAll) {
    const allTracked = rankBoard("all-market", null, "relative").filter(e =>
      (watchlistTab === "starred" ? watchlist.has(e.company.code)
        : watchlistTab === "noted" ? Boolean(userNotes[e.company.code]?.trim())
          : watchlist.has(e.company.code) || Boolean(userNotes[e.company.code]?.trim()))
    );
    copyBriefText(buildWatchlistMarkdown(allTracked), copyAll);
    return;
  }
  const copyOne = event.target.closest("[data-wl-copy]");
  if (copyOne) {
    const es = rankBoard(copyOne.dataset.board, null);
    const e = es.find(x => x.company.code === copyOne.dataset.wlCopy);
    if (e) copyBriefText(buildCompanyMarkdown(e, scoreWeights.overall, boards[copyOne.dataset.board].title), copyOne);
    return;
  }
  const starBtn = event.target.closest("[data-wl-star]");
  if (starBtn) {
    const code = starBtn.dataset.wlStar;
    if (watchlist.has(code)) watchlist.delete(code);
    else watchlist.add(code);
    saveJson(WATCHLIST_KEY, [...watchlist]);
    updateWatchBadge();
    renderWatchlistView();
    return;
  }
  const compBtn = event.target.closest("[data-wl-company]");
  if (compBtn) {
    showCompanyFromBoard(compBtn.dataset.wlCompany, compBtn.dataset.board, null);
  }
});

watchlistContent.addEventListener("change", event => {
  if (event.target.id === "wl-sort") {
    watchlistSort = event.target.value;
    renderWatchlistView();
  }
});

watchlistContent.addEventListener("input", event => {
  const ta = event.target.closest("[data-wl-note]");
  if (!ta) return;
  const code = ta.dataset.wlNote;
  const val = ta.value;
  if (val.trim()) userNotes[code] = val;
  else delete userNotes[code];
  const saved = saveJson(NOTES_KEY, userNotes);
  const st = watchlistContent.querySelector(`[data-wl-status="${code}"]`);
  if (st) st.textContent = saved ? "已自动保存 ✓" : "浏览器存储不可用";
  updateWatchBadge();
});

pkBar.addEventListener("click", event => {
  const rm = event.target.closest("[data-pk-remove]");
  if (rm) {
    pkSelection = pkSelection.filter(c => c !== rm.dataset.pkRemove);
    renderPkBar();
    if (active) renderTable();
    else if (!screenerContent.hidden) renderScreener();
    return;
  }
  if (event.target.closest("#pk-clear")) {
    pkSelection = [];
    renderPkBar();
    if (active) renderTable();
    else if (!screenerContent.hidden) renderScreener();
    return;
  }
  if (event.target.closest("#pk-go") && pkSelection.length === 2) {
    const pool = pkPoolEntries();
    const eA = pool.find(e => e.company.code === pkSelection[0]);
    const eB = pool.find(e => e.company.code === pkSelection[1]);
    if (eA && eB) showComparison(compareTwo(eA, eB, active?.track ?? null), true);
  }
});

leaders.addEventListener("click", event => {
  const target = event.target.closest("[data-code]");
  if (target) showCompany(target.dataset.code);
});

body.addEventListener("click", event => {
  const pkBtn = event.target.closest("[data-pk-toggle]");
  if (pkBtn) {
    event.stopPropagation();
    const code = pkBtn.dataset.pkToggle;
    if (pkSelection.includes(code)) {
      pkSelection = pkSelection.filter(c => c !== code);
    } else {
      if (pkSelection.length >= 2) pkSelection = [pkSelection[1], code];
      else pkSelection.push(code);
    }
    renderPkBar();
    renderTable();
    return;
  }
  const target = event.target.closest("[data-code]");
  if (target) showCompany(target.dataset.code);
});

dialogContent.addEventListener("click", event => {
  const copyBtn = event.target.closest("#copy-brief-btn");
  if (copyBtn && currentBriefBuilder) {
    copyBriefText(currentBriefBuilder(), copyBtn);
    return;
  }
  const watchBtn = event.target.closest("[data-watch-toggle]");
  if (watchBtn) {
    const code = watchBtn.dataset.watchToggle;
    if (watchlist.has(code)) watchlist.delete(code);
    else watchlist.add(code);
    saveJson(WATCHLIST_KEY, [...watchlist]);
    const isStar = watchlist.has(code);
    watchBtn.classList.toggle("active", isStar);
    watchBtn.setAttribute("aria-pressed", String(isStar));
    watchBtn.textContent = isStar ? "★ 已关注" : "☆ 加自选";
    if (active) {
      renderLeaders();
      renderFilterBar();
      renderTable();
    } else if (!watchlistContent.hidden) {
      renderWatchlistView();
    } else if (!screenerContent.hidden) {
      renderScreener();
    }
    updateWatchBadge();
    return;
  }
  const jumpBtn = event.target.closest("[data-jump-company]");
  if (jumpBtn) {
    showCompanyFromBoard(jumpBtn.dataset.jumpCompany, jumpBtn.dataset.board, jumpBtn.dataset.track || null);
  }
});

dialogContent.addEventListener("input", event => {
  const ta = event.target.closest("#company-note");
  if (!ta) return;
  const code = ta.dataset.noteCode;
  const val = ta.value;
  if (val.trim()) userNotes[code] = val;
  else delete userNotes[code];
  const saved = saveJson(NOTES_KEY, userNotes);
  const st = dialogContent.querySelector("#note-status");
  if (st) st.textContent = saved ? "已保存 ✓" : "浏览器存储不可用";
  if (active) renderTable();
  else if (!watchlistContent.hidden) renderWatchlistView();
  updateWatchBadge();
});

dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
// Macro panorama dashboard interactive events
macroContent.addEventListener("click", event => {
  const xBtn = event.target.closest("[data-macro-xaxis]");
  if (xBtn) {
    macroXAxis = xBtn.dataset.macroXaxis;
    renderMacro();
    return;
  }
  const dipBtn = event.target.closest("[data-macro-dip]");
  if (dipBtn) {
    macroDipEngine = dipBtn.dataset.macroDip;
    renderMacro();
    return;
  }
  const compBtn = event.target.closest("[data-macro-company]");
  if (compBtn) {
    showCompanyFromBoard(compBtn.dataset.macroCompany, compBtn.dataset.board, null);
    return;
  }
  const bub = event.target.closest(".macro-bubble[data-macro-board]");
  if (bub) {
    window.location.hash = `#${bub.dataset.macroBoard}`;
  }
});

macroContent.addEventListener("change", event => {
  const sel = event.target.closest("#macro-sort-select");
  if (sel) {
    macroSort = sel.value;
    renderMacro();
  }
});

function inspectMacroBubble(bub) {
  const bar = macroContent.querySelector("#macro-bubble-inspect");
  const layer = macroContent.querySelector("#macro-hover-layer");
  if (!bub || !bar) return;
  const boardId = bub.dataset.macroBoard;
  const list = rankBoard(boardId);
  const markets = list.map(e => marketOf(e.company.code)).filter(Boolean);
  const totalCap = markets.reduce((sum, m) => sum + (m.marketCap ?? 0), 0);
  const revYoy = median(markets.map(m => comparableGrowth(m)));
  const profitYoy = median(markets.map(m => (m.qReportDate === latestQuarter?.qReportDate ? m.qProfitYoy : null)));
  const pe = median(markets.map(m => (m.pe > 0 ? m.pe : null)));
  const dd = median(markets.map(m => m.drawdown));
  const eng = engineOfBoard(boardId);
  bar.innerHTML = `
    <strong>${safe(boards[boardId].title)}</strong>
    <span class="eng-badge ${eng.badgeClass}" style="margin-left:0">${safe(eng.title)} · ${list.length} 家</span>
    <span>合计市值 <b>${fmtMacroCap(totalCap)}</b></span>
    <span>营收中位 <b class="${revYoy >= 0 ? "pos" : "neg"}">${fmtSigned(revYoy)}</b></span>
    <span>净利中位 <b class="${profitYoy >= 0 ? "pos" : "neg"}">${fmtSigned(profitYoy)}</b></span>
    <span>PE 中位 <b>${fmtUnit(pe, "倍", 1)}</b></span>
    <span>回撤中位 <b class="${dd <= -20 ? "dd-deep" : ""}">${fmtSigned(dd)}</b></span>
    <span class="caption">（点击气泡进榜单）</span>`;
  if (layer) {
    const cx = Number(bub.dataset.cx);
    const cy = Number(bub.dataset.cy);
    const r = Number(bub.dataset.r) || 8;
    const tag = `${boards[boardId].title} · 营收${fmtSigned(revYoy)} / ${macroXAxis === "pe" ? fmtUnit(pe, "x", 1) : fmtSigned(dd)}`;
    const cjk = (tag.match(/[\u4e00-\u9fff]/g) || []).length;
    const pillW = Math.max(115, cjk * 11 + (tag.length - cjk) * 6.4 + 20);
    const pillH = 22;
    const flipLeft = cx + r + 10 + pillW > 834;
    const px = flipLeft ? Math.max(60, cx - r - 8 - pillW) : Math.min(834 - pillW, cx + r + 8);
    const py = Math.max(28, Math.min(350 - pillH, cy - pillH / 2));
    layer.innerHTML = `
      <circle cx="${cx}" cy="${cy}" r="${(r + 3.5).toFixed(1)}" fill="none" stroke="${eng.color}" stroke-width="2.2"></circle>
      <rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="6" fill="#0f2544" fill-opacity="0.93"></rect>
      <text x="${(px + pillW / 2).toFixed(1)}" y="${(py + 14.5).toFixed(1)}" text-anchor="middle" font-size="10.6" font-weight="650" fill="#ffffff">${safe(tag)}</text>`;
  }
}

macroContent.addEventListener("mouseover", event => {
  const bub = event.target.closest(".macro-bubble[data-macro-board]");
  if (bub) inspectMacroBubble(bub);
});

macroContent.addEventListener("focusin", event => {
  const bub = event.target.closest(".macro-bubble[data-macro-board]");
  if (bub) inspectMacroBubble(bub);
});

macroContent.addEventListener("keydown", event => {
  const bub = event.target.closest(".macro-bubble[data-macro-board]");
  if (bub && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    window.location.hash = `#${bub.dataset.macroBoard}`;
  }
});

macroContent.addEventListener("mouseleave", () => {
  const layer = macroContent.querySelector("#macro-hover-layer");
  if (layer) layer.innerHTML = "";
});

// Collapsible sidebar navigation groups (persisted on desktop, flattened on mobile)
const collapsedGroups = new Set(loadJson(NAV_GROUPS_KEY, []));
document.querySelectorAll(".nav-group[data-group]").forEach(group => {
  const id = group.dataset.group;
  const toggle = group.querySelector(".nav-group-toggle");
  if (collapsedGroups.has(id)) {
    group.classList.add("is-collapsed");
    toggle?.setAttribute("aria-expanded", "false");
  }
  toggle?.addEventListener("click", () => {
    const collapsed = group.classList.toggle("is-collapsed");
    toggle.setAttribute("aria-expanded", String(!collapsed));
    if (collapsed) collapsedGroups.add(id);
    else collapsedGroups.delete(id);
    saveJson(NAV_GROUPS_KEY, [...collapsedGroups]);
  });
});

window.addEventListener("hashchange", () => {
  if (dialog.open) dialog.close();
  updateWatchBadge();
renderBoard();
  window.scrollTo(0, 0);
});
updateWatchBadge();
renderBoard();
