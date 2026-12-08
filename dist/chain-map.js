import { opticsTracks } from "./companies.js";
import { rankBoard } from "./ranking.js";

const STORAGE_KEY = "a-share-chain-custom-v1";

const mainGroups = [
  {
    id: "design",
    step: "01",
    title: "芯片设计",
    hint: "定义架构与图纸",
    nodes: [
      {
        id: "computing",
        name: "算力芯片",
        subtitle: "CPU、GPU、FPGA 与高速互连",
        board: "computing",
        role: "设计服务器处理器、AI 加速卡与互连芯片，委托晶圆厂流片制造。",
      },
      {
        id: "memory",
        name: "存储芯片",
        subtitle: "闪存、利基 DRAM 与模组主控",
        board: "memory",
        role: "提供数据存储颗粒、主控与企业/端侧模组，与算力芯片协同上板。",
      },
      {
        id: "analog-power",
        name: "模拟与功率",
        subtitle: "信号链、电源管理、IGBT 与 SiC",
        board: "analog-power",
        role: "负责供电、隔离、传感与功率转换，部分厂商兼具自建产线（IDM）。",
      },
    ],
  },
  {
    id: "foundry-stage",
    step: "02",
    title: "晶圆制造",
    hint: "把图纸刻到硅片上",
    nodes: [
      {
        id: "foundry",
        name: "晶圆代工",
        subtitle: "8/12 英寸逻辑与特色工艺",
        board: "foundry",
        role: "向上游采购前道设备与半导体材料，承接设计公司流片代工，成品晶圆交付封测厂。",
      },
    ],
  },
  {
    id: "packaging-stage",
    step: "03",
    title: "封装测试",
    hint: "切割封装与出厂质检",
    nodes: [
      {
        id: "packaging",
        name: "封装测试",
        subtitle: "先进封装、WLP 与独立测试",
        board: "packaging",
        role: "接收制造完成的晶圆，借助后道测试设备与封装基板完成封装质检后交付硬件整机。",
      },
    ],
  },
  {
    id: "hardware",
    step: "04",
    title: "算力与通信硬件",
    hint: "芯片组装成 AI 集群",
    nodes: [
      {
        id: "pcb",
        name: "高端 PCB",
        subtitle: "AI 高多层板、HDI 与封装基板",
        board: "pcb",
        role: "承载芯片互连与供电的物理底座，封装基板直连封测，高多层板交付服务器整机。",
      },
      {
        id: "servers",
        name: "数据中心服务器",
        subtitle: "AI 服务器、液冷整机与超节点",
        board: "servers",
        role: "将算力/存储/电源芯片与高端 PCB 集成为整机算力节点，并通过光模块互联成集群。",
      },
      {
        id: "optics",
        name: "光通信",
        subtitle: "光芯片、光器件、800G/1.6T 模块",
        board: "optics",
        role: "负责 AI 服务器与交换机之间的高速光电转换与光纤互联，涵盖光芯片到交换机全链条。",
      },
    ],
  },
];

const supportNodes = [
  {
    id: "equipment",
    name: "半导体设备",
    subtitle: "前道晶圆制造与后道测试设备",
    board: "equipment",
    badge: "供货晶圆厂 & 封测厂",
    role: "向晶圆厂供应刻蚀、薄膜、涂胶显影、量检测等前道装备，向封测厂供应测试机与分选机。",
  },
  {
    id: "materials",
    name: "半导体材料",
    subtitle: "硅片、光刻胶、靶材、特气与 CMP 耗材",
    board: "materials",
    badge: "产线核心耗材",
    role: "持续消耗于晶圆制造与封测全流程，决定产线良率与国产供应链安全。",
  },
];

const frontTracks = [
  { id: "track:film", name: "薄膜沉积", subtitle: "PVD / PECVD / ALD", track: "film", role: "在晶圆表面沉积介质与金属薄膜，供货晶圆厂前道产线。" },
  { id: "track:lithography", name: "涂胶显影", subtitle: "光刻配套 Track", track: "lithography", role: "与光刻机联机作业，完成光刻胶涂覆与显影。" },
  { id: "track:etch", name: "刻蚀", subtitle: "CCP / ICP 图形转移", track: "etch", role: "将光刻后的微纳图形精确刻入介质或硅材料层。" },
  { id: "track:inspection", name: "检测与量测", subtitle: "光学缺陷与电子束量测", track: "inspection", role: "监控晶圆缺陷与关键尺寸，决定良率爬坡速度。" },
  { id: "track:cleaning", name: "清洗", subtitle: "湿法单片与槽式清洗", track: "cleaning", role: "穿插于多道工艺前后，去除晶圆表面颗粒与残留。" },
  { id: "track:implantation", name: "离子注入", subtitle: "晶圆掺杂改电学特性", track: "implantation", role: "向晶圆注入特定离子以形成晶体管导电沟道。" },
  { id: "track:cmp", name: "CMP 平坦化", subtitle: "抛光设备、抛光液与垫", track: "cmp", role: "打磨晶圆表面使多层布线高度平坦，涵盖设备与耗材。" },
];

const backTracks = [
  { id: "track:testing", name: "测试设备", subtitle: "测试机、分选与存储测试", track: "testing", role: "供货封测厂与芯片厂，用于晶圆 CP 测试、成品 FT 测试与老化修复。" },
];

const builtinMainNodes = [...mainGroups.flatMap(g => g.nodes), ...supportNodes];
const builtinTracks = [...frontTracks, ...backTracks];
const builtinById = new Map([...builtinMainNodes, ...builtinTracks].map(n => [n.id, n]));

const stageTargets = [
  { value: "design", label: "① 芯片设计" },
  { value: "foundry-stage", label: "② 晶圆制造" },
  { value: "packaging-stage", label: "③ 封装测试" },
  { value: "hardware", label: "④ 算力硬件" },
  { value: "support", label: "底层设备与材料支撑" },
];

const lenses = [
  {
    id: "all",
    label: "全景视图",
    summary: "从左到右为「①芯片设计 → ②晶圆制造（含 7 道前道循环工艺）→ ③封装测试 → ④PCB/服务器/光模块」；下方设备、材料与测试设备向上直供对应产线。",
    focus: null,
  },
  {
    id: "ai",
    label: "AI 算力主线",
    summary: "聚焦 AI 算力核心链：算力芯片与存储芯片流片封测后，装入高端 PCB 与 AI 服务器，再通过高速光模块组成万卡集群。",
    focus: new Set(["computing", "memory", "foundry", "packaging", "pcb", "servers", "optics"]),
  },
  {
    id: "domestic",
    label: "国产制造链",
    summary: "聚焦自主可控关键环节：前道设备（7 道核心工序）与半导体材料支撑晶圆代工，配合封装测试与后道测试设备闭环。",
    focus: new Set(["equipment", "materials", "foundry", "packaging", ...builtinTracks.map(t => t.id)]),
  },
];

const edges = [
  ["computing", "foundry", "flow"],
  ["memory", "foundry", "flow"],
  ["analog-power", "foundry", "flow"],
  ["foundry", "packaging", "flow"],
  ["packaging", "pcb", "flow"],
  ["packaging", "optics", "flow"],
  ["pcb", "servers", "flow"],
  ["optics", "servers", "flow"],
  ["equipment", "foundry", "support"],
  ["equipment", "packaging", "support"],
  ["materials", "foundry", "support"],
  ["materials", "packaging", "support"],
  ["track:testing", "packaging", "support"],
];

export const flowNodes = [...builtinMainNodes, ...builtinTracks];

export function rankingHref(node) {
  return node.track ? `#${node.board ?? "equipment"}/${node.track}` : `#${node.board}`;
}

function safe(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { hidden: [], custom: [] };
    const parsed = JSON.parse(raw);
    return {
      hidden: Array.isArray(parsed.hidden) ? parsed.hidden.filter(id => typeof id === "string") : [],
      custom: Array.isArray(parsed.custom) ? parsed.custom.filter(item => item && item.id && item.name && item.group) : [],
    };
  } catch {
    return { hidden: [], custom: [] };
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ hidden: state.hidden, custom: state.custom }));
  } catch {
    // Ignore storage errors
  }
}

function nodeData(node, limit = 3) {
  if (!node || node.custom) return { count: 0, leaders: [] };
  const entries = rankBoard(node.board ?? "equipment", node.track ?? null);
  return { count: entries.length, leaders: entries.slice(0, limit) };
}

function leaderLine(node, limit = 2) {
  const { leaders } = nodeData(node, limit);
  return leaders.map(e => e.company.name).join(" · ");
}

function renderLeaderPills(node, limit = 3) {
  if (node.custom) {
    return '<div class="chain-leaders"><span class="chain-custom-tag">自定义环节 · 待补样本</span></div>';
  }
  const { leaders } = nodeData(node, limit);
  const boardAttr = node.board ?? "equipment";
  const trackAttr = node.track ? ` data-track="${safe(node.track)}"` : "";
  return `
    <div class="chain-leaders">
      ${leaders.map((entry, idx) => `
        <button type="button" class="chain-leader-pill${idx === 0 ? " top" : ""}" data-chain-company="${safe(entry.company.code)}" data-board="${safe(boardAttr)}"${trackAttr} title="查看 ${safe(entry.company.name)} 年报详情">
          <i>${entry.rank}</i>${safe(entry.company.name)}
        </button>`).join("")}
    </div>`;
}

function renderCard(node, { editMode, compact = false }) {
  const info = nodeData(node, compact ? 2 : 3);
  const removeBtn = editMode
    ? `<button type="button" class="chain-remove-btn" data-remove-node="${safe(node.id)}" aria-label="移除 ${safe(node.name)}" title="从导图中移除此环节">×</button>`
    : "";
  const badgeHtml = node.badge ? `<span class="chain-supply-tag">${safe(node.badge)}</span>` : "";
  const countHtml = node.custom
    ? '<span class="chain-node-count custom">自定义</span>'
    : `<span class="chain-node-count">${info.count} 家</span>`;
  const titleHtml = node.custom
    ? `<span class="chain-node-name">${safe(node.name)}</span>`
    : `<a class="chain-node-link" href="${rankingHref(node)}"><span class="chain-node-name">${safe(node.name)}</span></a>`;

  return `
    <article class="chain-card${compact ? " compact" : ""}${node.custom ? " is-custom" : ""}" data-node-id="${safe(node.id)}" tabindex="0">
      ${removeBtn}
      <div class="chain-card-top">
        ${titleHtml}
        ${countHtml}
      </div>
      ${badgeHtml}
      <p class="chain-node-subtitle">${safe(node.subtitle || "自定义研究环节")}</p>
      ${renderLeaderPills(node, compact ? 2 : 3)}
    </article>`;
}

// Unified single-screen SVG master flowchart (viewBox 1200 x 565)
const FLOW_BOXES = {
  computing: { x: 26, y: 68, w: 176, h: 82, accent: "#245ad0" },
  memory: { x: 26, y: 164, w: 176, h: 82, accent: "#245ad0" },
  "analog-power": { x: 26, y: 260, w: 176, h: 82, accent: "#245ad0" },
  foundry: { x: 272, y: 34, w: 424, h: 58, accent: "#146c72", wide: true },
  "track:film": { x: 284, y: 148, w: 92, h: 74, accent: "#2b61d4", mini: true },
  "track:lithography": { x: 388, y: 148, w: 92, h: 74, accent: "#2b61d4", mini: true },
  "track:etch": { x: 492, y: 148, w: 92, h: 74, accent: "#2b61d4", mini: true },
  "track:inspection": { x: 596, y: 148, w: 92, h: 74, accent: "#2b61d4", mini: true },
  "track:cleaning": { x: 284, y: 260, w: 126, h: 72, accent: "#1d7076", mini: true },
  "track:implantation": { x: 421, y: 260, w: 126, h: 72, accent: "#1d7076", mini: true },
  "track:cmp": { x: 558, y: 260, w: 126, h: 72, accent: "#1d7076", mini: true },
  packaging: { x: 766, y: 126, w: 152, h: 142, accent: "#1e5f8a", tall: true },
  pcb: { x: 988, y: 68, w: 186, h: 74, accent: "#55429d" },
  servers: { x: 988, y: 172, w: 186, h: 74, accent: "#55429d" },
  optics: { x: 988, y: 276, w: 186, h: 74, accent: "#55429d" },
  equipment: { x: 258, y: 432, w: 214, h: 108, accent: "#146c72", support: true },
  materials: { x: 496, y: 432, w: 214, h: 108, accent: "#146c72", support: true },
  "track:testing": { x: 754, y: 432, w: 176, h: 108, accent: "#1e5f8a", support: true },
};

const FLOW_LINES = [
  // Main left-to-right stage connectors
  { from: "computing", to: "foundry", kind: "flow", d: "M 214 195 L 254 195", label: "流片代工", lx: 234, ly: 185 },
  { from: "foundry", to: "packaging", kind: "flow", d: "M 710 195 L 750 195", label: "交付封测", lx: 730, ly: 185 },
  { from: "packaging", to: "pcb", kind: "flow", d: "M 930 168 C 954 168, 954 105, 983 105", label: "芯片上板", lx: 954, ly: 96 },
  { from: "packaging", to: "optics", kind: "flow", d: "M 930 226 C 954 226, 954 313, 983 313" },
  // Hardware internal assembly & interconnect
  { from: "pcb", to: "servers", kind: "flow", d: "M 1081 142 L 1081 167", label: "组装整机", lx: 1122, ly: 158 },
  { from: "optics", to: "servers", kind: "flow", d: "M 1081 276 L 1081 251", label: "高速光互联", lx: 1126, ly: 266 },
  // Inner front-end patterning loop arrows
  { from: "track:film", to: "track:lithography", kind: "process", d: "M 376 185 L 385 185" },
  { from: "track:lithography", to: "track:etch", kind: "process", d: "M 480 185 L 489 185" },
  { from: "track:etch", to: "track:inspection", kind: "process", d: "M 584 185 L 593 185" },
  // Loop-back dashed return arc over the 4 patterning steps
  { from: "track:inspection", to: "track:film", kind: "loop", d: "M 642 148 C 642 130, 330 130, 330 144" },
  // Bottom support arrows straight up to the exact factories they supply!
  { from: "equipment", to: "foundry", kind: "support", d: "M 365 432 L 365 376", label: "前道工艺设备", lx: 365, ly: 407 },
  { from: "materials", to: "foundry", kind: "support", d: "M 603 432 L 603 376", label: "硅片/光刻胶/特气/靶材", lx: 603, ly: 407 },
  { from: "materials", to: "packaging", kind: "support", d: "M 668 432 C 668 398, 796 398, 796 300" },
  { from: "track:testing", to: "packaging", kind: "support", d: "M 842 432 L 842 300", label: "测试机与分选机", lx: 842, ly: 392 },
  { from: "equipment", to: "track:testing", kind: "support", d: "M 472 518 C 560 554, 670 554, 749 518", label: "同属设备板块", lx: 610, ly: 554 },
];

function renderFlowNodeSvg(id, node, { hidden, editMode }) {
  const box = FLOW_BOXES[id];
  if (!box || hidden) return "";
  const { count, leaders } = nodeData(node, box.wide ? 3 : box.mini ? 1 : 2);
  const topNames = leaders.map(e => e.company.name).join(" · ");
  const sub = box.mini ? node.subtitle : node.subtitle;

  const removeControl = editMode
    ? `<g class="flow-remove" data-remove-node="${safe(id)}" transform="translate(${box.x + box.w - 3}, ${box.y + 3})">
         <circle r="10" fill="#fff5f5" stroke="#d92d20" stroke-width="1.3"></circle>
         <text x="0" y="4" text-anchor="middle" font-size="13" font-weight="700" fill="#b42323">×</text>
       </g>`
    : "";

  if (box.wide) {
    return `
      <g class="flow-node" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
        <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10" fill="#ffffff" stroke="#a8d8d4" stroke-width="1.4"></rect>
        <rect x="${box.x + 12}" y="${box.y + 15}" width="26" height="26" rx="7" fill="${box.accent}"></rect>
        <text x="${box.x + 25}" y="${box.y + 32}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">02</text>
        <text x="${box.x + 48}" y="${box.y + 27}" font-size="15" font-weight="800" fill="#17263e">${safe(node.name)}</text>
        <text x="${box.x + 122}" y="${box.y + 27}" font-size="12" fill="#52647c">${safe(sub)}</text>
        <rect x="${box.x + box.w - 60}" y="${box.y + 12}" width="48" height="20" rx="5" fill="#e4f4f2"></rect>
        <text x="${box.x + box.w - 36}" y="${box.y + 26}" text-anchor="middle" font-size="11" font-weight="700" fill="#126369">${count} 家</text>
        <text x="${box.x + 48}" y="${box.y + 47}" font-size="11.5" font-weight="650" fill="#1d4fb0">龙头：${safe(topNames)}</text>
        ${removeControl}
      </g>`;
  }

  if (box.mini) {
    return `
      <g class="flow-node flow-node-mini" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
        <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="8" fill="#ffffff" stroke="#c8daf4" stroke-width="1.2"></rect>
        <text x="${box.x + 9}" y="${box.y + 22}" font-size="12.5" font-weight="780" fill="#17263e">${safe(node.name)}</text>
        <rect x="${box.x + box.w - 34}" y="${box.y + 9}" width="26" height="17" rx="4" fill="#e8f0ff"></rect>
        <text x="${box.x + box.w - 21}" y="${box.y + 21}" text-anchor="middle" font-size="10" font-weight="700" fill="#2457b0">${count}家</text>
        <text x="${box.x + 9}" y="${box.y + 41}" font-size="10.2" fill="#5a6d86">${safe(sub.slice(0, box.w > 110 ? 12 : 9))}</text>
        <text x="${box.x + 9}" y="${box.y + 60}" font-size="10.8" font-weight="700" fill="#1b4ca8">${safe(topNames)}</text>
        ${removeControl}
      </g>`;
  }

  if (box.tall) {
    const top3 = leaders.slice(0, 3);
    return `
      <g class="flow-node" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
        <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10" fill="#ffffff" stroke="#bdd6e8" stroke-width="1.4"></rect>
        <text x="${box.x + 12}" y="${box.y + 26}" font-size="14.5" font-weight="800" fill="#17263e">${safe(node.name)}</text>
        <rect x="${box.x + box.w - 50}" y="${box.y + 12}" width="40" height="19" rx="5" fill="#e6f1fa"></rect>
        <text x="${box.x + box.w - 30}" y="${box.y + 25}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e5f8a">${count} 家</text>
        <text x="${box.x + 12}" y="${box.y + 47}" font-size="11" fill="#52647c">先进封装与独立测试</text>
        <line x1="${box.x + 12}" y1="${box.y + 60}" x2="${box.x + box.w - 12}" y2="${box.y + 60}" stroke="#e6eef7" stroke-width="1"></line>
        ${top3.map((e, i) => `
          <text x="${box.x + 12}" y="${box.y + 80 + i * 20}" font-size="11.5" font-weight="${i === 0 ? "780" : "620"}" fill="${i === 0 ? "#16449e" : "#2f4463"}">${e.rank}. ${safe(e.company.name)} (${e.total}分)</text>
        `).join("")}
        ${removeControl}
      </g>`;
  }

  if (box.support) {
    const top3 = nodeData(node, 3).leaders.map(e => e.company.name).join(" · ");
    return `
      <g class="flow-node flow-node-support" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
        <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10" fill="#ffffff" stroke="#9fd0cc" stroke-width="1.4"></rect>
        <rect x="${box.x}" y="${box.y}" width="${box.w}" height="4" rx="2" fill="${box.accent}"></rect>
        <text x="${box.x + 12}" y="${box.y + 28}" font-size="14" font-weight="800" fill="#17263e">${safe(node.name)}</text>
        <rect x="${box.x + box.w - 50}" y="${box.y + 14}" width="38" height="19" rx="5" fill="#e4f4f2"></rect>
        <text x="${box.x + box.w - 31}" y="${box.y + 27}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#126369">${count} 家</text>
        <text x="${box.x + 12}" y="${box.y + 49}" font-size="10.8" fill="#52647c">${safe(sub.slice(0, 16))}</text>
        <line x1="${box.x + 12}" y1="${box.y + 62}" x2="${box.x + box.w - 12}" y2="${box.y + 62}" stroke="#e7f0ef" stroke-width="1"></line>
        <text x="${box.x + 12}" y="${box.y + 82}" font-size="10.5" fill="#4f647d">前三龙头</text>
        <text x="${box.x + 12}" y="${box.y + 98}" font-size="11.3" font-weight="720" fill="#16449e">${safe(top3)}</text>
        ${removeControl}
      </g>`;
  }

  return `
    <g class="flow-node" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
      <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="9" fill="#ffffff" stroke="#cddbf0" stroke-width="1.3"></rect>
      <text x="${box.x + 11}" y="${box.y + 24}" font-size="13.5" font-weight="790" fill="#17263e">${safe(node.name)}</text>
      <rect x="${box.x + box.w - 46}" y="${box.y + 10}" width="36" height="18" rx="5" fill="#e8f0ff"></rect>
      <text x="${box.x + box.w - 28}" y="${box.y + 22.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2457b0">${count} 家</text>
      <text x="${box.x + 11}" y="${box.y + 44}" font-size="10.8" fill="#5a6d86">${safe(sub.slice(0, 15))}</text>
      <text x="${box.x + 11}" y="${box.y + 64}" font-size="11.3" font-weight="700" fill="#1a4aa8">${safe(topNames)}</text>
      ${removeControl}
    </g>`;
}

export function renderChainMap() {
  return '<div id="chain-interactive" class="chain-interactive"></div>';
}

export function mountChainMap(container, { onSelectCompany } = {}) {
  const root = container.querySelector("#chain-interactive");
  if (!root) return;

  const saved = loadState();
  const ui = {
    view: "flowchart", // default: unified end-to-end master flowchart!
    lens: "all",
    activeNode: null,
    editMode: false,
    showProcesses: true,
    showAddForm: false,
    hidden: new Set(saved.hidden),
    custom: saved.custom,
  };

  let resizeObserver = null;

  function visibleNodesOf(groupId, list) {
    const builtins = list.filter(n => !ui.hidden.has(n.id));
    const extras = ui.custom.filter(c => c.group === groupId).map(c => ({ ...c, custom: true }));
    return [...builtins, ...extras];
  }

  function allNodeMeta(id) {
    if (builtinById.has(id)) return builtinById.get(id);
    return ui.custom.find(c => c.id === id) ?? null;
  }

  function neighborSet(nodeId) {
    const set = new Set([nodeId]);
    if (nodeId.startsWith("track:")) {
      set.add("equipment");
      set.add(nodeId === "track:testing" ? "packaging" : "foundry");
      if (nodeId === "track:cmp") set.add("materials");
      return set;
    }
    if (nodeId === "equipment") builtinTracks.forEach(t => set.add(t.id));
    if (nodeId === "foundry") frontTracks.forEach(t => set.add(t.id));
    if (nodeId === "packaging") set.add("track:testing");
    for (const [from, to] of edges) {
      if (from === nodeId) set.add(to);
      if (to === nodeId) set.add(from);
    }
    return set;
  }

  function renderInsight(nodeId = ui.activeNode) {
    const bar = root.querySelector("#chain-insight-text");
    const pillsWrap = root.querySelector("#chain-insight-leaders");
    if (!bar) return;

    if (nodeId) {
      const meta = allNodeMeta(nodeId);
      if (meta) {
        const { count, leaders } = nodeData(meta, 3);
        const up = edges.filter(([, to]) => to === meta.id && !ui.hidden.has(to)).map(([from]) => allNodeMeta(from)?.name).filter(Boolean);
        const down = edges.filter(([from]) => from === meta.id && !ui.hidden.has(from)).map(([, to]) => allNodeMeta(to)?.name).filter(Boolean);
        const relParts = [];
        if (up.length) relParts.push(`上游：${up.join("、")}`);
        if (down.length) relParts.push(`下游：${down.join("、")}`);
        const rel = relParts.length ? ` ｜ ${relParts.join(" → ")}` : "";
        bar.innerHTML = `<strong>${safe(meta.name)}${count ? `（${count} 家）` : ""}</strong>：${safe(meta.role || meta.subtitle || "")}<span class="chain-insight-rel">${safe(rel)}</span>`;

        if (pillsWrap) {
          if (leaders.length) {
            const boardAttr = meta.board ?? "equipment";
            const trackAttr = meta.track ? ` data-track="${safe(meta.track)}"` : "";
            pillsWrap.hidden = false;
            pillsWrap.innerHTML = `
              <span class="chain-insight-quick">快速看龙头：</span>
              ${leaders.map((e, i) => `
                <button type="button" class="chain-leader-pill${i === 0 ? " top" : ""}" data-chain-company="${safe(e.company.code)}" data-board="${safe(boardAttr)}"${trackAttr}>
                  <i>${e.rank}</i>${safe(e.company.name)} ${e.total}分
                </button>`).join("")}
              <a class="chain-insight-go" href="${rankingHref(meta)}">进完整榜 →</a>`;
          } else {
            pillsWrap.hidden = true;
            pillsWrap.innerHTML = "";
          }
        }
        return;
      }
    }

    const lensObj = lenses.find(l => l.id === ui.lens) ?? lenses[0];
    bar.innerHTML = `<strong>${safe(lensObj.label)}</strong>：${safe(lensObj.summary)}`;
    if (pillsWrap) {
      pillsWrap.hidden = true;
      pillsWrap.innerHTML = "";
    }
  }

  function applyHighlight(hoverId = null) {
    const targetId = hoverId ?? ui.activeNode;
    const lensObj = lenses.find(l => l.id === ui.lens) ?? lenses[0];
    const focusSet = targetId ? neighborSet(targetId) : lensObj.focus;

    root.querySelectorAll("[data-node-id]").forEach(el => {
      const id = el.dataset.nodeId;
      const isSelected = id === targetId;
      const isLit = !focusSet || focusSet.has(id);
      el.classList.toggle("is-selected", isSelected);
      el.classList.toggle("is-related", Boolean(focusSet && isLit && !isSelected));
      el.classList.toggle("is-dimmed", Boolean(focusSet && !isLit));
    });

    root.querySelectorAll(".chain-edge, .flow-edge").forEach(path => {
      const { from, to, kind } = path.dataset;
      let lit = true;
      if (targetId) {
        lit = from === targetId || to === targetId || (targetId === "foundry" && (kind === "process" || kind === "loop"));
      } else if (focusSet) {
        lit = focusSet.has(from) && focusSet.has(to);
      }
      const isLit = Boolean((targetId || focusSet) && lit);
      path.classList.toggle("is-lit", isLit);
      path.classList.toggle("is-dimmed", Boolean((targetId || focusSet) && !lit));
      if (kind !== "loop") {
        const prefix = path.classList.contains("flow-edge") ? "flow-arrow" : "chain-arrow";
        const markerKind = kind === "process" ? "flow" : kind;
        path.setAttribute("marker-end", isLit ? `url(#${prefix}-lit)` : `url(#${prefix}-${markerKind})`);
      }
    });

    // Hover highlights the route without moving the node under the pointer.
    if (!hoverId) renderInsight();
  }

  function drawCardConnectors() {
    const canvas = root.querySelector(".chain-canvas");
    const svg = root.querySelector(".chain-svg");
    if (!canvas || !svg) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || window.matchMedia("(max-width: 960px)").matches) {
      svg.innerHTML = "";
      return;
    }

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));

    const canvasRect = canvas.getBoundingClientRect();
    const boxOf = id => {
      const el = canvas.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left - canvasRect.left,
        right: r.right - canvasRect.left,
        top: r.top - canvasRect.top,
        bottom: r.bottom - canvasRect.top,
        cx: r.left - canvasRect.left + r.width / 2,
        cy: r.top - canvasRect.top + r.height / 2,
      };
    };

    const defs = `
      <defs>
        <marker id="chain-arrow-flow" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M1,1.3 L6.8,4 L1,6.7 Z" fill="#89a4c9"></path>
        </marker>
        <marker id="chain-arrow-support" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M1,1.3 L6.8,4 L1,6.7 Z" fill="#3a8d8a"></path>
        </marker>
        <marker id="chain-arrow-lit" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M1,1.3 L6.8,4 L1,6.7 Z" fill="#245ad0"></path>
        </marker>
      </defs>`;

    const paths = [];
    for (const [from, to, kind] of edges) {
      const a = boxOf(from);
      const b = boxOf(to);
      if (!a || !b) continue;
      let d;
      if (kind === "support") {
        const sx = a.cx + (to === "packaging" ? 36 : -24);
        const sy = a.top - 2;
        const tx = b.cx + (from === "materials" ? 20 : -20);
        const ty = b.bottom + 4;
        const midY = (sy + ty) / 2;
        d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${sx.toFixed(1)} ${midY.toFixed(1)}, ${tx.toFixed(1)} ${midY.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
      } else if (Math.abs(a.cx - b.cx) < 60) {
        const goingDown = b.cy > a.cy;
        d = `M ${a.cx.toFixed(1)} ${(goingDown ? a.bottom + 2 : a.top - 2).toFixed(1)} L ${b.cx.toFixed(1)} ${(goingDown ? b.top - 4 : b.bottom + 4).toFixed(1)}`;
      } else {
        const sx = a.right + 2;
        const tx = b.left - 4;
        const dx = Math.max(24, (tx - sx) * 0.48);
        d = `M ${sx.toFixed(1)} ${a.cy.toFixed(1)} C ${(sx + dx).toFixed(1)} ${a.cy.toFixed(1)}, ${(tx - dx).toFixed(1)} ${b.cy.toFixed(1)}, ${tx.toFixed(1)} ${b.cy.toFixed(1)}`;
      }
      paths.push(`<path class="chain-edge ${kind}" data-from="${from}" data-to="${to}" data-kind="${kind}" marker-end="url(#chain-arrow-${kind})" d="${d}" />`);
    }

    svg.innerHTML = defs + paths.join("");
    applyHighlight();
  }

  function renderMasterFlowchart() {
    const customChipsHtml = ui.custom.length
      ? `
        <div class="flow-custom-strip">
          <span class="flow-custom-strip-label">已加入自定义环节：</span>
          ${ui.custom.map(c => {
            const stageName = stageTargets.find(s => s.value === c.group)?.label ?? "";
            return `
              <span class="flow-custom-chip" data-node-id="${safe(c.id)}">
                <strong>${safe(c.name)}</strong><em>${safe(stageName)}</em>
                ${ui.editMode ? `<button type="button" data-remove-node="${safe(c.id)}" aria-label="移除 ${safe(c.name)}">×</button>` : ""}
              </span>`;
          }).join("")}
        </div>`
      : "";

    const linesSvg = FLOW_LINES.map(line => {
      if (ui.hidden.has(line.from) || ui.hidden.has(line.to)) return "";
      const markerAttr = line.kind === "loop" ? "" : ` marker-end="url(#flow-arrow-${line.kind === "process" ? "flow" : line.kind})"`;
      const labelSvg = line.label
        ? `<g class="flow-edge-label">
             <rect x="${line.lx - line.label.length * 5.8 - 6}" y="${line.ly - 11}" width="${line.label.length * 11.6 + 12}" height="16" rx="4" fill="#ffffff" stroke="#e2eaf5" stroke-width="0.9"></rect>
             <text x="${line.lx}" y="${line.ly + 0.5}" text-anchor="middle" font-size="10.2" font-weight="680" fill="${line.kind === "support" ? "#13666c" : "#3a557c"}">${line.label}</text>
           </g>`
        : "";
      return `<path class="flow-edge ${line.kind}" data-from="${line.from}" data-to="${line.to}" data-kind="${line.kind}"${markerAttr} d="${line.d}" />${labelSvg}`;
    }).join("");

    const nodesSvg = Object.keys(FLOW_BOXES)
      .map(id => renderFlowNodeSvg(id, builtinById.get(id), { hidden: ui.hidden.has(id), editMode: ui.editMode }))
      .join("");

    return `
      <div class="flow-viewport">
        <svg class="master-flow-svg" viewBox="0 0 1200 572" role="img" aria-label="半导体与算力硬件端到端产业流程总图">
          <defs>
            <marker id="flow-arrow-flow" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M1,1.2 L7,4 L1,6.8 Z" fill="#5e82b8"></path>
            </marker>
            <marker id="flow-arrow-support" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M1,1.2 L7,4 L1,6.8 Z" fill="#2c8c88"></path>
            </marker>
            <marker id="flow-arrow-lit" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M1,1.2 L7,4 L1,6.8 Z" fill="#245ad0"></path>
            </marker>
          </defs>

          <!-- Stage 1 Container: 芯片设计 -->
          <rect x="14" y="18" width="200" height="354" rx="14" fill="#f3f7ff" stroke="#d5e4fb" stroke-width="1.4"></rect>
          <rect x="26" y="30" width="24" height="24" rx="7" fill="#245ad0"></rect>
          <text x="38" y="46.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">01</text>
          <text x="58" y="43" font-size="14" font-weight="800" fill="#17263e">芯片设计</text>
          <text x="58" y="57" font-size="10.8" fill="#52647c">定义芯片架构与图纸</text>

          <!-- Stage 2 Container: 晶圆制造（内嵌前道循环工艺） -->
          <rect x="258" y="18" width="452" height="354" rx="14" fill="#eef9f8" stroke="#c4e4e1" stroke-width="1.4"></rect>
          <rect x="272" y="102" width="424" height="256" rx="10" fill="#f7fbff" stroke="#c2daf7" stroke-dasharray="5 4" stroke-width="1.2"></rect>
          <text x="284" y="121" font-size="11.3" font-weight="760" fill="#20509e">前道图形加工主循环（每层图形反复执行）</text>
          <text x="686" y="121" text-anchor="end" font-size="10.2" font-weight="650" fill="#4f6d9a">↺ 多层重复循环</text>
          <text x="284" y="246" font-size="11.2" font-weight="740" fill="#146c72">穿插工艺步骤（贯穿每道加工前后）</text>

          <!-- Stage 3 Container: 封装测试（紧凑居中，无多余白框） -->
          <rect x="754" y="84" width="176" height="214" rx="14" fill="#eef7fb" stroke="#c5dfee" stroke-width="1.4"></rect>
          <rect x="766" y="96" width="24" height="24" rx="7" fill="#1e5f8a"></rect>
          <text x="778" y="112.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">03</text>
          <text x="798" y="109" font-size="13.5" font-weight="800" fill="#17263e">封装测试</text>
          <text x="798" y="122" font-size="10.2" fill="#52647c">切割、封装与质检</text>

          <!-- Stage 4 Container: 算力与通信硬件 -->
          <rect x="974" y="18" width="212" height="354" rx="14" fill="#f4f2fc" stroke="#ded8f6" stroke-width="1.4"></rect>
          <rect x="986" y="30" width="24" height="24" rx="7" fill="#55429d"></rect>
          <text x="998" y="46.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">04</text>
          <text x="1018" y="43" font-size="14" font-weight="800" fill="#17263e">算力与通信硬件</text>
          <text x="1018" y="57" font-size="10.8" fill="#52647c">上板成机与集群光互联</text>

          <!-- Bottom Legend Card -->
          <rect x="14" y="432" width="200" height="108" rx="12" fill="#f8fafd" stroke="#dde6f2" stroke-width="1.2"></rect>
          <text x="28" y="455" font-size="12" font-weight="780" fill="#17263e">读图说明</text>
          <line x1="28" y1="473" x2="62" y2="473" stroke="#5e82b8" stroke-width="2" marker-end="url(#flow-arrow-flow)"></line>
          <text x="70" y="477" font-size="11" fill="#465973">芯片产品流向</text>
          <line x1="28" y1="496" x2="62" y2="496" stroke="#2c8c88" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#flow-arrow-support)"></line>
          <text x="70" y="500" font-size="11" fill="#465973">设备/材料直供产线</text>
          <text x="28" y="523" font-size="10.6" fill="#5a6d86">悬停看上下游 · 点击进榜单</text>

          <!-- Bottom Right Summary Card -->
          <rect x="974" y="432" width="212" height="108" rx="12" fill="#f6f8fc" stroke="#dce5f2" stroke-width="1.2"></rect>
          <text x="990" y="456" font-size="12" font-weight="780" fill="#17263e">当前覆盖全貌</text>
          <text x="990" y="479" font-size="12" font-weight="700" fill="#1b4ca8">${rankBoard("all-market").length} 家全市场样本</text>
          <text x="990" y="500" font-size="10.8" fill="#52647c">2025 年报 + 估值与季报</text>
          <text x="990" y="521" font-size="10.8" fill="#52647c">点「增删环节」可精简或新增</text>

          <!-- Edges & Nodes -->
          <g class="flow-edges">${linesSvg}</g>
          <g class="flow-nodes">${nodesSvg}</g>
        </svg>
      </div>
      ${customChipsHtml}
      <p class="chain-sources">工艺参考 <a href="https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made" target="_blank" rel="noopener noreferrer">ASML 芯片制造说明</a> · <a href="https://static.cninfo.com.cn/finalpage/2026-05-13/1225300694.PDF#page=135" target="_blank" rel="noopener noreferrer">中芯国际披露的晶圆加工流程</a></p>`;
  }

  function renderCardsView() {
    const visibleFront = frontTracks.filter(t => !ui.hidden.has(t.id));
    const visibleBack = backTracks.filter(t => !ui.hidden.has(t.id));
    const visibleSupport = visibleNodesOf("support", supportNodes);

    const stageColumnsHtml = mainGroups.map(group => {
      const nodes = visibleNodesOf(group.id, group.nodes);
      return `
        <div class="chain-col chain-col-${group.id}">
          <div class="chain-col-head">
            <span class="chain-step-num">${group.step}</span>
            <div>
              <h3>${group.title}</h3>
              <p>${group.hint}</p>
            </div>
          </div>
          <div class="chain-col-body">
            ${nodes.length ? nodes.map(n => renderCard(n, { editMode: ui.editMode })).join("") : '<p class="chain-empty-col">该阶段环节已隐藏</p>'}
          </div>
        </div>`;
    }).join("");

    return `
      <div class="chain-canvas">
        <svg class="chain-svg" aria-hidden="true"></svg>
        <div class="chain-main-flow" aria-label="主干产业流程">
          ${stageColumnsHtml}
        </div>
        <div class="chain-support-tier" aria-label="底层设备与材料支撑">
          <div class="chain-support-head">
            <span class="chain-support-badge">底层供货支撑 ↑</span>
            <p>前道设备与半导体材料直接供货<strong>晶圆代工</strong>；后道测试设备与封装耗材服务<strong>封装测试</strong>。</p>
          </div>
          <div class="chain-support-cards">
            ${visibleSupport.length ? visibleSupport.map(n => renderCard(n, { editMode: ui.editMode })).join("") : '<p class="chain-empty-col">底层支撑环节已隐藏</p>'}
          </div>
        </div>
      </div>

      <div class="chain-drilldown">
        <div class="chain-drilldown-head">
          <div>
            <h2>设备细分工序下钻（对应晶圆厂与封测厂产线）</h2>
            <p>点公司名直接看年报依据，点工序名进细分榜。</p>
          </div>
          <button type="button" class="button outline" id="chain-toggle-processes" aria-expanded="${ui.showProcesses}">
            ${ui.showProcesses ? "收起工序" : `展开 ${visibleFront.length + visibleBack.length} 道工序`}
          </button>
        </div>
        ${ui.showProcesses ? `
          <div class="chain-process-lanes">
            <div class="chain-lane">
              <div class="chain-lane-label">晶圆制造前道工序 · 供货晶圆厂</div>
              <div class="chain-track-grid">
                ${visibleFront.length ? visibleFront.map(t => renderCard(t, { editMode: ui.editMode, compact: true })).join("") : '<p class="chain-empty-col">前道工序已隐藏</p>'}
              </div>
            </div>
            <div class="chain-lane chain-lane-back">
              <div class="chain-lane-label">封测后道工序 · 供货封测厂</div>
              <div class="chain-track-grid single">
                ${visibleBack.length ? visibleBack.map(t => renderCard(t, { editMode: ui.editMode, compact: true })).join("") : '<p class="chain-empty-col">后道测试工序已隐藏</p>'}
              </div>
            </div>
          </div>
          <p class="chain-sources">工艺参考 <a href="https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made" target="_blank" rel="noopener noreferrer">ASML 芯片制造说明</a> · <a href="https://static.cninfo.com.cn/finalpage/2026-05-13/1225300694.PDF#page=135" target="_blank" rel="noopener noreferrer">中芯国际披露的晶圆加工流程</a></p>
        ` : ""}
      </div>`;
  }

  function render() {
    const isCustomized = ui.hidden.size > 0 || ui.custom.length > 0;
    const hiddenBuiltins = [...ui.hidden].map(id => builtinById.get(id)).filter(Boolean);

    const hiddenTrayHtml = hiddenBuiltins.length
      ? `
        <div class="chain-restore-bar" aria-label="已隐藏的环节">
          <span class="chain-restore-label">已删减（点击恢复）：</span>
          ${hiddenBuiltins.map(n => `<button type="button" class="chain-restore-pill" data-restore-node="${safe(n.id)}">+ ${safe(n.name)}</button>`).join("")}
        </div>`
      : "";

    const addFormHtml = ui.showAddForm
      ? `
        <form class="chain-add-form" id="chain-add-form">
          <input type="text" name="name" maxlength="20" placeholder="新增环节名（如：光刻机、EDA、液冷电源）" required>
          <input type="text" name="subtitle" maxlength="32" placeholder="一句话说明（选填）">
          <select name="group" aria-label="归属阶段">
            ${stageTargets.map(opt => `<option value="${opt.value}">${opt.label}</option>`).join("")}
          </select>
          <button type="submit" class="button compare-button">添加到导图</button>
          <button type="button" class="button outline" id="chain-cancel-add">取消</button>
        </form>`
      : "";

    root.innerHTML = `
      <section class="chain-block chain-map-shell" aria-label="半导体与算力产业流程总图">
        <div class="chain-toolbar">
          <div class="chain-toolbar-left">
            <div class="chain-view-switch" role="group" aria-label="视图切换">
              <button type="button" class="chain-lens-btn${ui.view === "flowchart" ? " active" : ""}" data-view="flowchart">流程总图</button>
              <button type="button" class="chain-lens-btn${ui.view === "cards" ? " active" : ""}" data-view="cards">卡片详情图</button>
            </div>
            <div class="chain-lenses" role="group" aria-label="产业视角切换">
              ${lenses.map(l => `<button type="button" class="chain-lens-btn${ui.lens === l.id ? " active" : ""}" data-lens="${l.id}">${l.label}</button>`).join("")}
            </div>
          </div>
          <div class="chain-edit-actions">
            <button type="button" class="button outline${ui.editMode ? " is-active" : ""}" id="chain-toggle-edit">${ui.editMode ? "完成增删" : "增删环节"}</button>
            ${ui.editMode ? '<button type="button" class="button" id="chain-open-add">+ 新增环节</button>' : ""}
            ${isCustomized ? '<button type="button" class="button outline" id="chain-reset">恢复默认</button>' : ""}
          </div>
        </div>

        ${addFormHtml}
        ${hiddenTrayHtml}

        <div class="chain-insight" role="status">
          <div class="chain-insight-row">
            <span class="chain-insight-dot" aria-hidden="true"></span>
            <p id="chain-insight-text"></p>
            ${ui.activeNode ? '<button type="button" class="chain-clear-focus" id="chain-clear-focus">清除选中</button>' : ""}
          </div>
          <div class="chain-insight-leaders" id="chain-insight-leaders" hidden></div>
        </div>

        ${ui.view === "flowchart" ? renderMasterFlowchart() : renderCardsView()}
      </section>`;

    if (resizeObserver) resizeObserver.disconnect();
    if (ui.view === "cards") {
      const canvas = root.querySelector(".chain-canvas");
      if (canvas && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => drawCardConnectors());
        resizeObserver.observe(canvas);
      }
      window.requestAnimationFrame(() => drawCardConnectors());
    } else {
      applyHighlight();
    }
  }

  root.addEventListener("click", event => {
    const companyBtn = event.target.closest("[data-chain-company]");
    if (companyBtn) {
      event.stopPropagation();
      onSelectCompany?.(companyBtn.dataset.chainCompany, companyBtn.dataset.board, companyBtn.dataset.track || null);
      return;
    }

    const removeBtn = event.target.closest("[data-remove-node]");
    if (removeBtn) {
      event.stopPropagation();
      const id = removeBtn.dataset.removeNode;
      if (id.startsWith("custom:")) ui.custom = ui.custom.filter(c => c.id !== id);
      else ui.hidden.add(id);
      if (ui.activeNode === id) ui.activeNode = null;
      saveState({ hidden: [...ui.hidden], custom: ui.custom });
      render();
      return;
    }

    const restoreBtn = event.target.closest("[data-restore-node]");
    if (restoreBtn) {
      ui.hidden.delete(restoreBtn.dataset.restoreNode);
      saveState({ hidden: [...ui.hidden], custom: ui.custom });
      render();
      return;
    }

    const viewBtn = event.target.closest("[data-view]");
    if (viewBtn) {
      ui.view = viewBtn.dataset.view;
      render();
      return;
    }

    const lensBtn = event.target.closest("[data-lens]");
    if (lensBtn) {
      ui.lens = lensBtn.dataset.lens;
      ui.activeNode = null;
      if (ui.lens === "domestic") ui.showProcesses = true;
      render();
      return;
    }

    if (event.target.closest("#chain-toggle-edit")) {
      ui.editMode = !ui.editMode;
      if (!ui.editMode) ui.showAddForm = false;
      render();
      return;
    }

    if (event.target.closest("#chain-open-add")) {
      ui.showAddForm = !ui.showAddForm;
      render();
      return;
    }

    if (event.target.closest("#chain-cancel-add")) {
      ui.showAddForm = false;
      render();
      return;
    }

    if (event.target.closest("#chain-reset")) {
      ui.hidden.clear();
      ui.custom = [];
      ui.activeNode = null;
      ui.showAddForm = false;
      saveState({ hidden: [], custom: [] });
      render();
      return;
    }

    if (event.target.closest("#chain-toggle-processes")) {
      ui.showProcesses = !ui.showProcesses;
      render();
      return;
    }

    if (event.target.closest("#chain-clear-focus")) {
      ui.activeNode = null;
      render();
      return;
    }

    if (event.target.closest("a")) return;

    // Flowchart SVG node click: in normal mode click locks focus (first click) or navigates (second click), or opens directly via insight bar!
    const svgNode = event.target.closest(".flow-node[data-node-id]");
    if (svgNode) {
      if (ui.editMode) return;
      const id = svgNode.dataset.nodeId;
      if (ui.activeNode === id && svgNode.dataset.href) {
        window.location.hash = svgNode.dataset.href;
      } else {
        ui.activeNode = id;
        render();
      }
      return;
    }

    const card = event.target.closest(".chain-card[data-node-id]");
    if (card) {
      const id = card.dataset.nodeId;
      ui.activeNode = ui.activeNode === id ? null : id;
      render();
    }
  });

  root.addEventListener("dblclick", event => {
    const svgNode = event.target.closest(".flow-node[data-href]");
    if (svgNode && !ui.editMode) {
      window.location.hash = svgNode.dataset.href;
    }
  });

  root.addEventListener("submit", event => {
    const form = event.target.closest("#chain-add-form");
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const subtitle = String(data.get("subtitle") || "").trim();
    const group = String(data.get("group") || "design");
    if (!name) return;
    ui.custom.push({
      id: `custom:${Date.now().toString(36)}`,
      name,
      subtitle: subtitle || "自定义研究环节",
      group,
      role: subtitle || "用户自定义加入的产业链观察环节。",
    });
    ui.showAddForm = false;
    saveState({ hidden: [...ui.hidden], custom: ui.custom });
    render();
  });

  root.addEventListener("mouseover", event => {
    if (ui.activeNode) return;
    const nodeEl = event.target.closest(".flow-node[data-node-id], .chain-card[data-node-id]");
    if (!nodeEl) return;
    applyHighlight(nodeEl.dataset.nodeId);
  });

  root.addEventListener("mouseleave", () => {
    if (!ui.activeNode) applyHighlight(null);
  });

  render();
}


// ============================================================================
// 光通信全产业链交互流程总图 (#optics-chain)
// ============================================================================
const OPTICS_STORAGE_KEY = "a-share-optics-chain-custom-v1";

const opticsMainNodes = [
  {
    id: "optical-chip",
    step: "01",
    group: "chip",
    name: "光芯片与元件",
    subtitle: "EML / CW / AWG / 光学晶体",
    board: "optics",
    track: "optical-chip",
    role: "决定高速光模块速率上限与国产替代深度的核心上游，提供发光/调制芯片与精密光学元件。",
  },
  {
    id: "optical-device",
    step: "02",
    group: "device",
    name: "光器件与光引擎",
    subtitle: "光引擎 / MPO / 铌酸锂",
    board: "optics",
    track: "optical-device",
    role: "将光芯片与精密无源件封装为光引擎、调制器或高密连接器，直接供货高速光模块厂商。",
  },
  {
    id: "optical-module",
    step: "03",
    group: "module",
    name: "高速光模块",
    subtitle: "800G / 1.6T 硅光·相干",
    board: "optics",
    track: "optical-module",
    role: "AI 算力集群光电转换核心整机，向上游采购光芯片/光器件与封装设备，向下游插入交换机与服务器。",
  },
  {
    id: "optical-switch",
    step: "04",
    group: "switch",
    name: "交换机与光网络",
    subtitle: "400G / 800G 交换与 OTN",
    board: "optics",
    track: "optical-switch",
    role: "承载高速光模块与光传输端口，在数据中心内与跨中心间调度万卡集群流量。",
  },
  {
    id: "servers",
    step: "05",
    group: "servers",
    name: "数据中心服务器",
    subtitle: "AI 服务器与超节点整机",
    board: "servers",
    role: "高速光互联用于智算集群交换机与算力节点之间的数据传输，设备配置因集群和网络方案而异。",
  },
];

const opticsSupportNodes = [
  {
    id: "optical-equip",
    group: "support",
    name: "硅光 / CPO 封装设备",
    subtitle: "晶圆测试与光子器件耦合",
    board: "optics",
    track: "optical-equip",
    badge: "供货器件 & 模块产线",
    role: "以罗博特科 ficonTEC 为代表，向硅光与 CPO 产线供应双面晶圆测试、高精度耦合与自动化产线设备。",
  },
  {
    id: "optical-fiber",
    group: "support",
    name: "光纤光缆与空芯光纤",
    subtitle: "光棒 / 多芯与空芯光纤",
    board: "optics",
    track: "optical-fiber",
    badge: "数据中心与 DCI 传输介质",
    role: "光纤是光信号的传输介质。空芯光纤是低时延互联的一种路线，部署进度见公司详情的年报证据。",
  },
  {
    id: "pcb",
    group: "support",
    name: "高端 PCB 与高速板",
    subtitle: "交换机背板与 AI 高多层板",
    board: "pcb",
    badge: "交换机 & 服务器底层载体",
    role: "为 800G/1.6T 高速交换机与 AI 服务器提供超低损耗高速电路互联底座。",
  },
];

const opticsAllBuiltins = [...opticsMainNodes, ...opticsSupportNodes];
const opticsById = new Map(opticsAllBuiltins.map(n => [n.id, n]));

const opticsStageTargets = [
  { value: "chip", label: "① 光芯片与元件" },
  { value: "device", label: "② 光器件与光引擎" },
  { value: "module", label: "③ 高速光模块" },
  { value: "switch", label: "④ 交换机与光网络" },
  { value: "servers", label: "⑤ 数据中心服务器" },
  { value: "support", label: "底层设备与传输介质支撑" },
];

const opticsLenses = [
  {
    id: "all",
    label: "全景视图",
    summary: "从左到右展示「①光芯片 → ②光器件/光引擎 → ③高速光模块 → ④交换机/光网络 → ⑤AI 服务器」；下方 CPO 封装设备、光纤/空芯光纤与高端 PCB 向上直供对应环节。",
    focus: null,
  },
  {
    id: "ai-cpo",
    label: "800G/1.6T·CPO 算力链",
    summary: "聚焦 AI 万卡集群光互联核心受益链：CW/EML 光芯片 + 光引擎/MPO + CPO 耦合设备 → 800G/1.6T 光模块 → 800GE 交换机与 AI 服务器。",
    focus: new Set(["optical-chip", "optical-device", "optical-module", "optical-switch", "servers", "optical-equip", "pcb"]),
  },
  {
    id: "domestic-opt",
    label: "国产光芯片与空芯光纤",
    summary: "聚焦高壁垒国产突破方向：上游 EML/CW 激光芯片与薄膜铌酸锂调制器、ficonTEC 耦合测试设备，以及长飞/中天/亨通主导的空芯与多芯光纤。",
    focus: new Set(["optical-chip", "optical-device", "optical-equip", "optical-fiber", "optical-module"]),
  },
];

const opticsEdges = [
  ["optical-chip", "optical-device", "flow"],
  ["optical-device", "optical-module", "flow"],
  ["optical-module", "optical-switch", "flow"],
  ["optical-switch", "servers", "flow"],
  ["optical-equip", "optical-device", "support"],
  ["optical-equip", "optical-module", "support"],
  ["optical-fiber", "optical-module", "support"],
  ["optical-fiber", "optical-switch", "support"],
  ["pcb", "optical-switch", "support"],
  ["pcb", "servers", "support"],
];

const OPTICS_FLOW_BOXES = {
  "optical-chip": { x: 26, y: 82, w: 184, h: 170, accent: "#245ad0" },
  "optical-device": { x: 268, y: 82, w: 186, h: 170, accent: "#1a6494" },
  "optical-module": { x: 512, y: 82, w: 194, h: 170, accent: "#126c72", hero: true },
  "optical-switch": { x: 764, y: 82, w: 182, h: 170, accent: "#4b439c" },
  servers: { x: 1004, y: 82, w: 170, h: 170, accent: "#5b4199" },
  "optical-equip": { x: 258, y: 344, w: 236, h: 122, accent: "#146c72", support: true },
  "optical-fiber": { x: 516, y: 344, w: 256, h: 122, accent: "#1a6494", support: true },
  pcb: { x: 794, y: 344, w: 236, h: 122, accent: "#55429d", support: true },
};

const OPTICS_FLOW_LINES = [
  { from: "optical-chip", to: "optical-device", kind: "flow", d: "M 222 167 L 254 167", label: "发光/调制", lx: 238, ly: 155 },
  { from: "optical-device", to: "optical-module", kind: "flow", d: "M 466 167 L 498 167", label: "封装集成", lx: 482, ly: 155 },
  { from: "optical-module", to: "optical-switch", kind: "flow", d: "M 718 167 L 750 167", label: "光口插拔", lx: 734, ly: 155 },
  { from: "optical-switch", to: "servers", kind: "flow", d: "M 958 167 L 990 167", label: "集群组网", lx: 974, ly: 155 },
  { from: "optical-equip", to: "optical-device", kind: "support", d: "M 361 344 L 361 272", label: "耦合与测试设备", lx: 361, ly: 312 },
  { from: "optical-equip", to: "optical-module", kind: "support", d: "M 438 344 C 438 308, 558 308, 558 272" },
  { from: "optical-fiber", to: "optical-module", kind: "support", d: "M 609 344 L 609 272", label: "MPO/多模跳线", lx: 609, ly: 312 },
  { from: "optical-fiber", to: "optical-switch", kind: "support", d: "M 702 344 C 702 308, 815 308, 815 272", label: "空芯/DCI主干", lx: 752, ly: 304 },
  { from: "pcb", to: "optical-switch", kind: "support", d: "M 875 344 L 875 272", label: "高速交换板", lx: 882, ly: 312 },
  { from: "pcb", to: "servers", kind: "support", d: "M 966 344 C 966 308, 1089 308, 1089 272", label: "AI主板/HDI", lx: 1038, ly: 308 },
];

export const opticsFlowNodes = opticsAllBuiltins;

function loadOpticsState() {
  try {
    const raw = window.localStorage.getItem(OPTICS_STORAGE_KEY);
    if (!raw) return { hidden: [], custom: [] };
    const parsed = JSON.parse(raw);
    return {
      hidden: Array.isArray(parsed.hidden) ? parsed.hidden.filter(id => typeof id === "string") : [],
      custom: Array.isArray(parsed.custom) ? parsed.custom.filter(item => item && item.id && item.name && item.group) : [],
    };
  } catch {
    return { hidden: [], custom: [] };
  }
}

function saveOpticsState(state) {
  try {
    window.localStorage.setItem(OPTICS_STORAGE_KEY, JSON.stringify({ hidden: state.hidden, custom: state.custom }));
  } catch {
    // Ignore storage errors
  }
}

function opticsNodeData(node, limit = 3) {
  if (!node || node.custom) return { count: 0, leaders: [] };
  const entries = rankBoard(node.board, node.track ?? null);
  return { count: entries.length, leaders: entries.slice(0, limit) };
}

function renderOpticsFlowNodeSvg(id, node, { hidden, editMode }) {
  const box = OPTICS_FLOW_BOXES[id];
  if (!box || hidden) return "";
  const { count, leaders } = opticsNodeData(node, box.support ? 3 : 4);

  const removeControl = editMode
    ? `<g class="flow-remove" data-remove-node="${safe(id)}" transform="translate(${box.x + box.w - 3}, ${box.y + 3})">
         <circle r="10" fill="#fff5f5" stroke="#d92d20" stroke-width="1.3"></circle>
         <text x="0" y="4" text-anchor="middle" font-size="13" font-weight="700" fill="#b42323">×</text>
       </g>`
    : "";

  if (box.support) {
    const topNames = leaders.map(e => e.company.name).join(" · ");
    return `
      <g class="flow-node flow-node-support" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
        <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10" fill="#ffffff" stroke="#a6cfd0" stroke-width="1.4"></rect>
        <rect x="${box.x}" y="${box.y}" width="${box.w}" height="4" rx="2" fill="${box.accent}"></rect>
        <text x="${box.x + 12}" y="${box.y + 28}" font-size="13.5" font-weight="800" fill="#17263e">${safe(node.name)}</text>
        <rect x="${box.x + box.w - 58}" y="${box.y + 13}" width="48" height="19" rx="5" fill="#e4f4f2"></rect>
        <text x="${box.x + box.w - 34}" y="${box.y + 26}" text-anchor="middle" font-size="10.2" font-weight="700" fill="#126369">${count} 家</text>
        <text x="${box.x + 12}" y="${box.y + 49}" font-size="10.8" fill="#52647c">${safe(node.subtitle)}</text>
        <line x1="${box.x + 12}" y1="${box.y + 64}" x2="${box.x + box.w - 12}" y2="${box.y + 64}" stroke="#e7f0ef" stroke-width="1"></line>
        <text x="${box.x + 12}" y="${box.y + 84}" font-size="10.5" fill="#4f647d">${node.badge ? safe(node.badge) : "前三龙头"}</text>
        <text x="${box.x + 12}" y="${box.y + 104}" font-size="11.5" font-weight="740" fill="#16449e">${safe(topNames)}</text>
        ${removeControl}
      </g>`;
  }

  return `
    <g class="flow-node" data-node-id="${safe(id)}" data-href="${rankingHref(node)}" tabindex="0" role="button" aria-label="${safe(node.name)}，${count} 家样本">
      <rect class="flow-node-rect" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10" fill="#ffffff" stroke="${box.hero ? "#5da9a6" : "#c7d8f0"}" stroke-width="${box.hero ? "1.8" : "1.4"}"></rect>
      <text x="${box.x + 12}" y="${box.y + 26}" font-size="14" font-weight="800" fill="#17263e">${safe(node.name)}</text>
      <rect x="${box.x + box.w - 46}" y="${box.y + 12}" width="36" height="19" rx="5" fill="#e8f0ff"></rect>
      <text x="${box.x + box.w - 28}" y="${box.y + 25}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2457b0">${count} 家</text>
      <text x="${box.x + 12}" y="${box.y + 46}" font-size="10.6" fill="#5a6d86">${safe(node.subtitle)}</text>
      <line x1="${box.x + 12}" y1="${box.y + 58}" x2="${box.x + box.w - 12}" y2="${box.y + 58}" stroke="#e7eef8" stroke-width="1"></line>
      ${leaders.slice(0, 4).map((e, i) => `
        <text x="${box.x + 12}" y="${box.y + 79 + i * 22}" font-size="11.5" font-weight="${i === 0 ? "790" : "620"}" fill="${i === 0 ? "#16449e" : "#2f4463"}">${e.rank}. ${safe(e.company.name)} (${e.total}分)</text>
      `).join("")}
      ${removeControl}
    </g>`;
}

export function renderOpticsChainMap() {
  return '<div id="optics-chain-interactive" class="chain-interactive"></div>';
}

export function mountOpticsChainMap(container, { onSelectCompany } = {}) {
  const root = container.querySelector("#optics-chain-interactive");
  if (!root) return;

  const saved = loadOpticsState();
  const ui = {
    view: "flowchart",
    lens: "all",
    activeNode: null,
    editMode: false,
    showAddForm: false,
    hidden: new Set(saved.hidden),
    custom: saved.custom,
  };

  function allMeta(id) {
    return opticsById.get(id) ?? ui.custom.find(c => c.id === id) ?? null;
  }

  function neighborSet(nodeId) {
    const set = new Set([nodeId]);
    for (const [from, to] of opticsEdges) {
      if (from === nodeId) set.add(to);
      if (to === nodeId) set.add(from);
    }
    return set;
  }

  function renderInsight(nodeId = ui.activeNode) {
    const bar = root.querySelector("#chain-insight-text");
    const pillsWrap = root.querySelector("#chain-insight-leaders");
    if (!bar) return;

    if (nodeId) {
      const meta = allMeta(nodeId);
      if (meta) {
        const { count, leaders } = opticsNodeData(meta, 3);
        const up = opticsEdges.filter(([from, to]) => to === meta.id && !ui.hidden.has(from)).map(([from]) => allMeta(from)?.name).filter(Boolean);
        const down = opticsEdges.filter(([from, to]) => from === meta.id && !ui.hidden.has(to)).map(([, to]) => allMeta(to)?.name).filter(Boolean);
        const relParts = [];
        if (up.length) relParts.push(`上游：${up.join("、")}`);
        if (down.length) relParts.push(`下游：${down.join("、")}`);
        const rel = relParts.length ? ` ｜ ${relParts.join(" → ")}` : "";
        bar.innerHTML = `<strong>${safe(meta.name)}${count ? `（${count} 家）` : ""}</strong>：${safe(meta.role || meta.subtitle || "")}<span class="chain-insight-rel">${safe(rel)}</span>`;

        if (pillsWrap) {
          if (!meta.custom) {
            const trackAttr = meta.track ? ` data-track="${safe(meta.track)}"` : "";
            pillsWrap.hidden = false;
            pillsWrap.innerHTML = `
              <span class="chain-insight-quick">${leaders.length ? "快速看上榜公司" : "当前环节暂无样本"}</span>
              ${leaders.map((e, i) => `
                <button type="button" class="chain-leader-pill${i === 0 ? " top" : ""}" data-chain-company="${safe(e.company.code)}" data-board="${safe(meta.board)}"${trackAttr}>
                  <i>${e.rank}</i>${safe(e.company.name)} ${e.total}分
                </button>`).join("")}
              <a class="chain-insight-go" href="${rankingHref(meta)}">进完整榜 →</a>`;
          } else {
            pillsWrap.hidden = true;
            pillsWrap.innerHTML = "";
          }
        }
        return;
      }
    }

    const lensObj = opticsLenses.find(l => l.id === ui.lens) ?? opticsLenses[0];
    bar.innerHTML = `<strong>${safe(lensObj.label)}</strong>：${safe(lensObj.summary)}`;
    if (pillsWrap) {
      pillsWrap.hidden = true;
      pillsWrap.innerHTML = "";
    }
  }

  function applyHighlight(hoverId = null) {
    const targetId = hoverId ?? ui.activeNode;
    const lensObj = opticsLenses.find(l => l.id === ui.lens) ?? opticsLenses[0];
    const focusSet = targetId ? neighborSet(targetId) : lensObj.focus;

    root.querySelectorAll("[data-node-id]").forEach(el => {
      const id = el.dataset.nodeId;
      const isSelected = id === targetId;
      const isLit = !focusSet || focusSet.has(id);
      el.classList.toggle("is-selected", isSelected);
      el.classList.toggle("is-related", Boolean(focusSet && isLit && !isSelected));
      el.classList.toggle("is-dimmed", Boolean(focusSet && !isLit));
    });

    root.querySelectorAll(".flow-edge").forEach(path => {
      const { from, to, kind } = path.dataset;
      let lit = true;
      if (targetId) lit = from === targetId || to === targetId;
      else if (focusSet) lit = focusSet.has(from) && focusSet.has(to);
      const isLit = Boolean((targetId || focusSet) && lit);
      path.classList.toggle("is-lit", isLit);
      path.classList.toggle("is-dimmed", Boolean((targetId || focusSet) && !lit));
      path.setAttribute("marker-end", isLit ? "url(#opt-arrow-lit)" : `url(#opt-arrow-${kind})`);
    });

    if (!hoverId) renderInsight();
  }

  function renderMasterSvg() {
    const customChipsHtml = ui.custom.length
      ? `
        <div class="flow-custom-strip">
          <span class="flow-custom-strip-label">已加入自定义环节：</span>
          ${ui.custom.map(c => {
            const stageName = opticsStageTargets.find(s => s.value === c.group)?.label ?? "";
            return `
              <span class="flow-custom-chip" data-node-id="${safe(c.id)}">
                <strong>${safe(c.name)}</strong><em>${safe(stageName)}</em>
                ${ui.editMode ? `<button type="button" data-remove-node="${safe(c.id)}" aria-label="移除 ${safe(c.name)}">×</button>` : ""}
              </span>`;
          }).join("")}
        </div>`
      : "";

    const linesSvg = OPTICS_FLOW_LINES.map(line => {
      if (ui.hidden.has(line.from) || ui.hidden.has(line.to)) return "";
      const labelSvg = line.label
        ? `<g class="flow-edge-label">
             <rect x="${line.lx - line.label.length * 5.6 - 6}" y="${line.ly - 11}" width="${line.label.length * 11.2 + 12}" height="16" rx="4" fill="#ffffff" stroke="#e2eaf5" stroke-width="0.9"></rect>
             <text x="${line.lx}" y="${line.ly + 0.5}" text-anchor="middle" font-size="10.2" font-weight="680" fill="${line.kind === "support" ? "#13666c" : "#3a557c"}">${line.label}</text>
           </g>`
        : "";
      return `<path class="flow-edge ${line.kind}" data-from="${line.from}" data-to="${line.to}" data-kind="${line.kind}" marker-end="url(#opt-arrow-${line.kind})" d="${line.d}" />${labelSvg}`;
    }).join("");

    const nodesSvg = Object.keys(OPTICS_FLOW_BOXES)
      .map(id => renderOpticsFlowNodeSvg(id, opticsById.get(id), { hidden: ui.hidden.has(id), editMode: ui.editMode }))
      .join("");

    const containers = [
      { x: 14, w: 208, fill: "#f3f7ff", stroke: "#d5e4fb", accent: "#245ad0", step: "01", title: "光芯片与元件", hint: "发光、调制与分光" },
      { x: 256, w: 210, fill: "#eef7fb", stroke: "#c7e0ee", accent: "#1a6494", step: "02", title: "光器件与光引擎", hint: "封装成引擎与连接器" },
      { x: 500, w: 218, fill: "#eef9f8", stroke: "#bde2df", accent: "#126c72", step: "03", title: "高速光模块", hint: "光电转换核心整机" },
      { x: 752, w: 206, fill: "#f4f2fc", stroke: "#dfd9f6", accent: "#4b439c", step: "04", title: "交换机与光网络", hint: "高速交换与光传输" },
      { x: 992, w: 194, fill: "#f5f2fb", stroke: "#e2dbf6", accent: "#5b4199", step: "05", title: "AI 算力整机", hint: "数据中心集群落地" },
    ].map(c => `
      <rect x="${c.x}" y="22" width="${c.w}" height="248" rx="14" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.4"></rect>
      <rect x="${c.x + 12}" y="34" width="24" height="24" rx="7" fill="${c.accent}"></rect>
      <text x="${c.x + 24}" y="50.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">${c.step}</text>
      <text x="${c.x + 44}" y="47" font-size="13.8" font-weight="800" fill="#17263e">${c.title}</text>
      <text x="${c.x + 44}" y="61" font-size="10.4" fill="#52647c">${c.hint}</text>
    `).join("");

    return `
      <div class="flow-viewport">
        <svg class="master-flow-svg" viewBox="0 0 1200 492" role="img" aria-label="光通信全产业链流程总图">
          <defs>
            <marker id="opt-arrow-flow" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M1,1.2 L7,4 L1,6.8 Z" fill="#5e82b8"></path>
            </marker>
            <marker id="opt-arrow-support" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M1,1.2 L7,4 L1,6.8 Z" fill="#2c8c88"></path>
            </marker>
            <marker id="opt-arrow-lit" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M1,1.2 L7,4 L1,6.8 Z" fill="#245ad0"></path>
            </marker>
          </defs>

          ${containers}

          <!-- Bottom Left Legend -->
          <rect x="14" y="344" width="208" height="122" rx="12" fill="#f8fafd" stroke="#dde6f2" stroke-width="1.2"></rect>
          <text x="28" y="368" font-size="12" font-weight="780" fill="#17263e">读图说明</text>
          <line x1="28" y1="388" x2="62" y2="388" stroke="#5e82b8" stroke-width="2" marker-end="url(#opt-arrow-flow)"></line>
          <text x="70" y="392" font-size="11" fill="#465973">光通信主干链路</text>
          <line x1="28" y1="412" x2="62" y2="412" stroke="#2c8c88" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#opt-arrow-support)"></line>
          <text x="70" y="416" font-size="11" fill="#465973">设备/光纤/PCB 支撑</text>
          <text x="28" y="442" font-size="10.6" fill="#5a6d86">单击锁焦 · 再点进细分榜</text>

          <!-- Bottom Right Summary -->
          <rect x="1046" y="344" width="140" height="122" rx="12" fill="#f6f8fc" stroke="#dce5f2" stroke-width="1.2"></rect>
          <text x="1060" y="368" font-size="12" font-weight="780" fill="#17263e">光通信全景</text>
          <text x="1060" y="394" font-size="12.5" font-weight="780" fill="#1b4ca8">${rankBoard("optics").length} 家光通信总榜</text>
          <text x="1060" y="415" font-size="10.6" fill="#52647c">${Object.keys(opticsTracks).length} 条细分赛道榜</text>
          <text x="1060" y="434" font-size="10.6" fill="#52647c">联动 PCB 与服务器</text>
          <text x="1060" y="453" font-size="10.4" fill="#52647c">均挂 2025 年报页</text>

          <g class="flow-edges">${linesSvg}</g>
          <g class="flow-nodes">${nodesSvg}</g>
        </svg>
      </div>
      ${customChipsHtml}`;
  }

  function renderCardsView() {
    const visibleMain = opticsMainNodes.filter(n => !ui.hidden.has(n.id));
    const visibleSupport = [
      ...opticsSupportNodes.filter(n => !ui.hidden.has(n.id)),
      ...ui.custom.filter(c => c.group === "support").map(c => ({ ...c, custom: true })),
    ];

    const renderOptCard = node => {
      const info = opticsNodeData(node, 3);
      const removeBtn = ui.editMode
        ? `<button type="button" class="chain-remove-btn" data-remove-node="${safe(node.id)}" aria-label="移除 ${safe(node.name)}">×</button>`
        : "";
      const titleHtml = node.custom
        ? `<span class="chain-node-name">${safe(node.name)}</span>`
        : `<a class="chain-node-link" href="${rankingHref(node)}"><span class="chain-node-name">${safe(node.name)}</span></a>`;
      const countHtml = node.custom
        ? '<span class="chain-node-count custom">自定义</span>'
        : `<span class="chain-node-count">${info.count} 家</span>`;
      const trackAttr = node.track ? ` data-track="${safe(node.track)}"` : "";
      const pills = node.custom
        ? '<div class="chain-leaders"><span class="chain-custom-tag">自定义环节 · 待补样本</span></div>'
        : `<div class="chain-leaders">${info.leaders.map((e, i) => `
            <button type="button" class="chain-leader-pill${i === 0 ? " top" : ""}" data-chain-company="${safe(e.company.code)}" data-board="${safe(node.board)}"${trackAttr}>
              <i>${e.rank}</i>${safe(e.company.name)}
            </button>`).join("")}</div>`;

      return `
        <article class="chain-card${node.custom ? " is-custom" : ""}" data-node-id="${safe(node.id)}" tabindex="0">
          ${removeBtn}
          <div class="chain-card-top">${titleHtml}${countHtml}</div>
          ${node.badge ? `<span class="chain-supply-tag">${safe(node.badge)}</span>` : ""}
          <p class="chain-node-subtitle">${safe(node.subtitle || "自定义研究环节")}</p>
          ${pills}
        </article>`;
    };

    const mainCols = visibleMain.map(node => {
      const extras = ui.custom.filter(c => c.group === node.group).map(c => ({ ...c, custom: true }));
      return `
        <div class="chain-col chain-col-design">
          <div class="chain-col-head">
            <span class="chain-step-num">${node.step}</span>
            <div><h3>${node.name}</h3><p>${node.subtitle}</p></div>
          </div>
          <div class="chain-col-body">
            ${[node, ...extras].map(renderOptCard).join("")}
          </div>
        </div>`;
    }).join("");

    return `
      <div class="optics-cards-grid">${mainCols}</div>
      <div class="chain-support-tier">
        <div class="chain-support-head">
          <span class="chain-support-badge">底层配套与传输介质 ↑</span>
          <p>硅光/CPO 耦合测试设备供货器件与模块产线；光纤/空芯光纤承载光模块与光网络互联；高端 PCB 承载交换机与服务器。</p>
        </div>
        <div class="optics-support-cards">
          ${visibleSupport.length ? visibleSupport.map(renderOptCard).join("") : '<p class="chain-empty-col">底层支撑环节已隐藏</p>'}
        </div>
      </div>`;
  }

  function render() {
    const isCustomized = ui.hidden.size > 0 || ui.custom.length > 0;
    const hiddenBuiltins = [...ui.hidden].map(id => opticsById.get(id)).filter(Boolean);

    const hiddenTrayHtml = hiddenBuiltins.length
      ? `
        <div class="chain-restore-bar" aria-label="已隐藏的环节">
          <span class="chain-restore-label">已删减（点击恢复）：</span>
          ${hiddenBuiltins.map(n => `<button type="button" class="chain-restore-pill" data-restore-node="${safe(n.id)}">+ ${safe(n.name)}</button>`).join("")}
        </div>`
      : "";

    const addFormHtml = ui.showAddForm
      ? `
        <form class="chain-add-form" id="chain-add-form">
          <input type="text" name="name" maxlength="20" placeholder="新增环节名（如：OCS 光交换、DSP 电芯片）" required>
          <input type="text" name="subtitle" maxlength="32" placeholder="一句话说明（选填）">
          <select name="group" aria-label="归属阶段">
            ${opticsStageTargets.map(opt => `<option value="${opt.value}">${opt.label}</option>`).join("")}
          </select>
          <button type="submit" class="button compare-button">添加到导图</button>
          <button type="button" class="button outline" id="chain-cancel-add">取消</button>
        </form>`
      : "";

    root.innerHTML = `
      <section class="chain-block chain-map-shell" aria-label="光通信全产业链流程总图">
        <div class="chain-toolbar">
          <div class="chain-toolbar-left">
            <div class="chain-view-switch" role="group" aria-label="视图切换">
              <button type="button" class="chain-lens-btn${ui.view === "flowchart" ? " active" : ""}" data-view="flowchart">流程总图</button>
              <button type="button" class="chain-lens-btn${ui.view === "cards" ? " active" : ""}" data-view="cards">卡片详情图</button>
            </div>
            <div class="chain-lenses" role="group" aria-label="产业视角切换">
              ${opticsLenses.map(l => `<button type="button" class="chain-lens-btn${ui.lens === l.id ? " active" : ""}" data-lens="${l.id}">${l.label}</button>`).join("")}
            </div>
          </div>
          <div class="chain-edit-actions">
            <button type="button" class="button outline${ui.editMode ? " is-active" : ""}" id="chain-toggle-edit">${ui.editMode ? "完成增删" : "增删环节"}</button>
            ${ui.editMode ? '<button type="button" class="button" id="chain-open-add">+ 新增环节</button>' : ""}
            ${isCustomized ? '<button type="button" class="button outline" id="chain-reset">恢复默认</button>' : ""}
          </div>
        </div>

        ${addFormHtml}
        ${hiddenTrayHtml}

        <div class="chain-insight" role="status">
          <div class="chain-insight-row">
            <span class="chain-insight-dot" aria-hidden="true"></span>
            <p id="chain-insight-text"></p>
            ${ui.activeNode ? '<button type="button" class="chain-clear-focus" id="chain-clear-focus">清除选中</button>' : ""}
          </div>
          <div class="chain-insight-leaders" id="chain-insight-leaders" hidden></div>
        </div>

        ${ui.view === "flowchart" ? renderMasterSvg() : renderCardsView()}
      </section>`;

    applyHighlight();
  }

  root.addEventListener("click", event => {
    const companyBtn = event.target.closest("[data-chain-company]");
    if (companyBtn) {
      event.stopPropagation();
      onSelectCompany?.(companyBtn.dataset.chainCompany, companyBtn.dataset.board, companyBtn.dataset.track || null);
      return;
    }

    const removeBtn = event.target.closest("[data-remove-node]");
    if (removeBtn) {
      event.stopPropagation();
      const id = removeBtn.dataset.removeNode;
      if (id.startsWith("custom:")) ui.custom = ui.custom.filter(c => c.id !== id);
      else ui.hidden.add(id);
      if (ui.activeNode === id) ui.activeNode = null;
      saveOpticsState({ hidden: [...ui.hidden], custom: ui.custom });
      render();
      return;
    }

    const restoreBtn = event.target.closest("[data-restore-node]");
    if (restoreBtn) {
      ui.hidden.delete(restoreBtn.dataset.restoreNode);
      saveOpticsState({ hidden: [...ui.hidden], custom: ui.custom });
      render();
      return;
    }

    const viewBtn = event.target.closest("[data-view]");
    if (viewBtn) {
      ui.view = viewBtn.dataset.view;
      render();
      return;
    }

    const lensBtn = event.target.closest("[data-lens]");
    if (lensBtn) {
      ui.lens = lensBtn.dataset.lens;
      ui.activeNode = null;
      render();
      return;
    }

    if (event.target.closest("#chain-toggle-edit")) {
      ui.editMode = !ui.editMode;
      if (!ui.editMode) ui.showAddForm = false;
      render();
      return;
    }

    if (event.target.closest("#chain-open-add")) {
      ui.showAddForm = !ui.showAddForm;
      render();
      return;
    }

    if (event.target.closest("#chain-cancel-add")) {
      ui.showAddForm = false;
      render();
      return;
    }

    if (event.target.closest("#chain-reset")) {
      ui.hidden.clear();
      ui.custom = [];
      ui.activeNode = null;
      ui.showAddForm = false;
      saveOpticsState({ hidden: [], custom: [] });
      render();
      return;
    }

    if (event.target.closest("#chain-clear-focus")) {
      ui.activeNode = null;
      render();
      return;
    }

    if (event.target.closest("a")) return;

    const svgNode = event.target.closest(".flow-node[data-node-id]");
    if (svgNode) {
      if (ui.editMode) return;
      const id = svgNode.dataset.nodeId;
      if (ui.activeNode === id && svgNode.dataset.href) {
        window.location.hash = svgNode.dataset.href;
      } else {
        ui.activeNode = id;
        render();
      }
      return;
    }

    const card = event.target.closest(".chain-card[data-node-id]");
    if (card) {
      const id = card.dataset.nodeId;
      ui.activeNode = ui.activeNode === id ? null : id;
      render();
    }
  });

  root.addEventListener("dblclick", event => {
    const svgNode = event.target.closest(".flow-node[data-href]");
    if (svgNode && !ui.editMode) window.location.hash = svgNode.dataset.href;
  });

  root.addEventListener("submit", event => {
    const form = event.target.closest("#chain-add-form");
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const subtitle = String(data.get("subtitle") || "").trim();
    const group = String(data.get("group") || "module");
    if (!name) return;
    ui.custom.push({
      id: `custom:${Date.now().toString(36)}`,
      name,
      subtitle: subtitle || "自定义研究环节",
      group,
      role: subtitle || "用户自定义加入的光通信观察环节。",
    });
    ui.showAddForm = false;
    saveOpticsState({ hidden: [...ui.hidden], custom: ui.custom });
    render();
  });

  root.addEventListener("mouseover", event => {
    if (ui.activeNode) return;
    const nodeEl = event.target.closest(".flow-node[data-node-id], .chain-card[data-node-id]");
    if (!nodeEl) return;
    applyHighlight(nodeEl.dataset.nodeId);
  });

  root.addEventListener("mouseleave", () => {
    if (!ui.activeNode) applyHighlight(null);
  });

  render();
}


// ============================================================================
// 通用多行业流程总图引擎（电力电网与储能 / 机器人与自动化 / 医药与高端器械）
// ============================================================================
export const sectorChainConfigs = {
  power: {
    storageKey: "a-share-power-chain-v1",
    title: "电力电网与 AI 能源链",
    description: "串联清洁发电底座、特高压输配电、大型储能与 AI 数据中心电源液冷，直达下游算力服务器集群。",
    totalHref: "#power-grid",
    totalLabel: "查看电力电网与储能榜",
    main: [
      { id: "energy-storage", step: "01", name: "储能与锂电", subtitle: "储能系统、电芯与逆变器", board: "power-grid", track: "energy-storage", role: "平抑风光波动并支撑海外大储与数据中心备电需求，宁德时代、阳光电源、亿纬锂能居全球第一梯队。" },
      { id: "grid-equip", step: "02", name: "特高压与电网设备", subtitle: "变压器、组合开关与电网调度", board: "power-grid", track: "grid-equip", role: "承接特高压主干网建设与全球电网更新换代出海周期，是算力耗电激增的核心输电底座。" },
      { id: "ai-power", step: "03", name: "AI 电源与液冷", subtitle: "服务器电源、UPS 与液冷温控", board: "power-grid", track: "ai-power", role: "随着单机柜功率突破百千瓦，液冷温控与高功率 AI 服务器电源成为算力中心刚需增量。" },
      { id: "servers", step: "04", name: "数据中心服务器", subtitle: "AI 算力整机与超节点", board: "servers", role: "AI 能源与液冷方案的最终用电终端，与半导体/光通信产业链直接汇合。" },
    ],
    support: [
      { id: "res-dividend", name: "水电 / 核电 / 煤电底座", subtitle: "基荷电源与高分红运营资产", board: "resources", track: "res-dividend", badge: "向电网提供稳定基荷电力", role: "长江电力、中国核电、中国神华提供低成本稳定电力供给，兼具科技退潮期的高分红防卫属性。" },
      { id: "analog-power", name: "功率半导体（IGBT / SiC）", subtitle: "逆变器与高压电源核心芯片", board: "analog-power", badge: "供货储能逆变器与 AI 电源", role: "华润微、士兰微、斯达半导提供车规/光伏/储能/AI 电源用 IGBT 与碳化硅功率模块。" },
    ],
    edges: [
      ["energy-storage", "grid-equip", "flow", "调峰并网"],
      ["grid-equip", "ai-power", "flow", "配电供电"],
      ["ai-power", "servers", "flow", "供电与液冷"],
      ["res-dividend", "grid-equip", "support", "基荷发电上网"],
      ["analog-power", "energy-storage", "support", "IGBT/SiC 器件"],
      ["analog-power", "ai-power", "support", "功率电源芯片"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "从基荷发电与储能出发，经特高压电网输送至 AI 电源与液冷温控，最终支撑数据中心算力整机。", focus: null },
      { id: "ai-energy", label: "AI 算力能源链", summary: "聚焦 AI 耗电增量环节：特高压与配电出海 → 液冷温控与高功率 AI 服务器电源 → 数据中心服务器。", focus: new Set(["grid-equip", "ai-power", "servers", "analog-power"]) },
      { id: "grid-storage", label: "电网出海与大储", summary: "聚焦全球电网改造与大型储能出货主线：锂电储能系统、光储逆变器、特高压开关变压器与稳定发电底座。", focus: new Set(["energy-storage", "grid-equip", "res-dividend"]) },
    ],
  },
  robotics: {
    storageKey: "a-share-robotics-chain-v1",
    title: "机器人与自动化产业链",
    description: "沿「核心零部件 → 伺服控制与 3D 视觉 → 工业与人形本体」拆解国产机器人产业真实量产进度，严格区分汽零主业与机器人本体口径。",
    totalHref: "#robotics",
    totalLabel: "查看机器人与自动化榜",
    main: [
      { id: "robo-parts", step: "01", name: "核心零部件", subtitle: "谐波/RV 减速器、丝杠与执行器", board: "robotics", track: "robo-parts", role: "机器人成本占比最高的精密传动与执行环节，需重点区分已规模量产的减速器与尚处送样期的人形执行器。" },
      { id: "robo-control", step: "02", name: "伺服与 3D 视觉", subtitle: "工控伺服、无框电机与 3D 感知", board: "robotics", track: "robo-control", role: "决定机器人运动控制精度与空间感知能力的「小脑与眼睛」，汇川、奥比中光、步科形成互补。" },
      { id: "robo-body", step: "03", name: "工业与人形本体", subtitle: "整机集成与工业产线落地", board: "robotics", track: "robo-body", role: "整合零部件与控制算法形成整机交付，埃斯顿出货已登顶中国市场，同步推进具身智能应用探索。" },
    ],
    support: [
      { id: "computing", name: "端侧 AI 算力芯片", subtitle: "瑞芯微等端侧 SoC 与 AI 加速", board: "computing", badge: "机器人主控「大脑」", role: "为具身智能与工业/服务机器人提供端侧大模型推理与视觉算力支持。" },
      { id: "analog-power", name: "模拟传感与功率芯片", subtitle: "隔离驱动、磁传感与电源管理", board: "analog-power", badge: "供货伺服驱动与关节", role: "提供电机驱动、电流检测、编码器磁传感及隔离通信模拟芯片。" },
    ],
    edges: [
      ["robo-parts", "robo-control", "flow", "精密执行集成"],
      ["robo-control", "robo-body", "flow", "驱动与视觉赋能"],
      ["computing", "robo-control", "support", "端侧算力芯片"],
      ["computing", "robo-body", "support", "具身大模型大脑"],
      ["analog-power", "robo-control", "support", "驱动与传感芯片"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "从精密减速器/丝杠/执行器出发，结合工控伺服、3D 视觉与端侧芯片，落地至工业与具身智能机器人本体。", focus: null },
      { id: "humanoid", label: "人形/具身焦点", summary: "聚焦人形机器人高弹性部件与感知大脑：谐波与丝杠执行器、3D 视觉传感器、无框力矩电机与端侧 AI 芯片。", focus: new Set(["robo-parts", "robo-control", "computing"]) },
      { id: "industrial", label: "工业自动化基本盘", summary: "聚焦已经大规模贡献真实营收与现金流的工业自动化主线：工控伺服龙头、国产工业机器人整机与精密齿轮/液压底座。", focus: new Set(["robo-parts", "robo-control", "robo-body"]) },
    ],
  },
  healthcare: {
    storageKey: "a-share-healthcare-chain-v1",
    title: "医药与高端医疗器械链",
    description: "覆盖上游 CXO 研发制造外包、创新药管线与出海 BD、以及高端医学影像与微创介入医疗器械，全链条对照 2025 年报实绩。",
    totalHref: "#healthcare",
    totalLabel: "查看医药与高端器械榜",
    main: [
      { id: "hc-cxo", step: "01", name: "CXO 研发与生产", subtitle: "CRDMO 分子管线、临床与 CDMO", board: "healthcare", track: "hc-cxo", role: "全球药企的研发与商业化生产「卖水人」，重点关注在手订单增速、多肽/ADC 新产能与海外大药企粘性。" },
      { id: "hc-pharma", step: "02", name: "创新药", subtitle: "肿瘤/自免重磅单品、ADC 与出海 BD", board: "healthcare", track: "hc-pharma", role: "从仿制药彻底转向原研创新与海外授权（BD），关注已上市核心单品放量与 FDA/海外临床里程碑。" },
      { id: "hc-device", step: "03", name: "高端医疗器械", subtitle: "监护/IVD、CT/MR 影像与电生理", board: "healthcare", track: "hc-device", role: "兼具工程师红利与高毛利耗材复购属性，迈瑞、联影、惠泰正加速高端医院装机与海外扩张。" },
    ],
    support: [
      { id: "computing", name: "AI 算力与医学影像计算", subtitle: "AI 辅助制药与高端影像重建", board: "computing", badge: "AI+医疗算力赋能", role: "支撑创新药分子筛选、临床数据分析及 CT/MR/PET 高端影像实时重建。" },
      { id: "res-dividend", name: "高现金流防卫对照", subtitle: "水电/油气/煤炭红利资产", board: "resources", track: "res-dividend", badge: "跨行业防卫配置参考", role: "与医疗器械/药企共同构成科技退潮期的稳健现金流研究对照。" },
    ],
    edges: [
      ["hc-cxo", "hc-pharma", "flow", "研发与商业化生产"],
      ["hc-pharma", "hc-device", "flow", "诊疗协同落地"],
      ["computing", "hc-cxo", "support", "AI 制药加速"],
      ["computing", "hc-device", "support", "影像重建与智能监护"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "上游 CXO 赋能创新药研发与生产，与高端医学影像及微创介入器械共同构成医药核心竞争格局。", focus: null },
      { id: "go-global", label: "创新出海主线", summary: "聚焦已获 FDA 认证、海外 BD 授权或欧美高端医院装机的全球化龙头：药明康德、百济神州、恒瑞、百利天恒、迈瑞与联影。", focus: new Set(["hc-cxo", "hc-pharma", "hc-device"]) },
      { id: "device-focus", label: "器械与 AI 影像", summary: "聚焦高壁垒医疗设备与电生理耗材国产替代，结合 AI 医学影像计算趋势。", focus: new Set(["hc-device", "computing"]) },
    ],
  },
  consumer: {
    storageKey: "a-share-consumer-chain-v1",
    title: "大消费全景图",
    description: "覆盖白酒、饮料乳品啤酒、食品调味零食、美妆医美宠物、农牧文旅、家电出海、家居纺服与黄金零售 8 大消费赛道 72 家龙头，沿「上游供给 → 品牌矩阵 → 渠道动销」全景对照。",
    totalHref: "#consumer-total",
    totalLabel: "查看大消费总榜（72 家）",
    main: [
      { id: "liquor", step: "01", name: "白酒", subtitle: "高端礼赠与次高端区域名酒", board: "liquor", role: "A 股盈利能力与现金流最强的品牌消费底座，重点跟踪高端批价、直营占比、省外全国化及现金分红率。" },
      { id: "beverage-dairy", step: "02", name: "饮料乳品与啤酒", subtitle: "液态乳品、能量饮与高端啤酒", board: "beverage-dairy", role: "高频刚需液态消费赛道，看重全国冰柜与终端网点密度、大单品复购以及高端化吨价提升。" },
      { id: "food-snack", step: "03", name: "食品调味与零食", subtitle: "餐桌调味、速冻肉品与量贩零食", board: "food-snack", role: "覆盖餐饮供应链与大众零食新渠道，海天/双汇/安井构筑稳健底座，万辰/盐津引领量贩与品类扩张。" },
      { id: "beauty-pet", step: "04", name: "美妆医美与宠物", subtitle: "悦己国货护肤、医美与宠物食品", board: "beauty-pet", role: "成长弹性最强的新消费方向，国货护肤大单品矩阵、合规医美注射材料与自主品牌宠物粮持续抢占份额。" },
    ],
    support: [
      { id: "agri-travel", name: "农牧与出行文旅", subtitle: "生猪饲料供给与酒店景区流量", board: "agri-travel", badge: "上游原料供给 · 线下餐饮宴请流量", role: "牧原/温氏/海大决定蛋白与饲料成本周期；锦江/首旅/名山景区反映线下出行与宴请景气度。" },
      { id: "appliances", name: "家电与消费出海", subtitle: "全球化白电、扫地机与民用电工", board: "appliances", badge: "中国自主品牌全球出海主力", role: "美的、海尔、格力、石头、海信视像等具备全球供应链与品牌定价权，兼具高分红与出海增量。" },
      { id: "home-apparel", name: "家居轻工与纺服", subtitle: "定制软体家居、文具与鞋服出海", board: "home-apparel", badge: "地产后周期 · 制造出海", role: "欧派/顾家/索菲亚锚定家装更新需求，华利集团/稳健医疗/晨光分别代表全球鞋履代工、棉品与文具龙头。" },
      { id: "retail-gold", name: "黄金珠宝与零售", subtitle: "黄金首饰、免税与义乌出海平台", board: "retail-gold", badge: "全品类线下渠道 · 避险黄金资产", role: "小商品城/中免/永辉/王府井承接终端流通与免税消费；老凤祥/周大生/潮宏基/菜百聚焦黄金品牌与金价弹性。" },
    ],
    edges: [
      ["liquor", "beverage-dairy", "flow", "餐饮宴请协同"],
      ["beverage-dairy", "food-snack", "flow", "商超网点复用"],
      ["food-snack", "beauty-pet", "flow", "高频触达升级"],
      ["agri-travel", "food-snack", "support", "肉蛋原料供给"],
      ["agri-travel", "liquor", "support", "出行宴请场景"],
      ["appliances", "home-apparel", "support", "家装家电套购"],
      ["retail-gold", "beauty-pet", "support", "免税与百货渠道"],
      ["retail-gold", "food-snack", "support", "商超量贩动销"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "8 大消费板块 72 家龙头一图统览：上排为高频食饮与悦己品牌，下排为农牧文旅、出海家电家居与线下渠道零售。", focus: null },
      { id: "cash-cow", label: "现金流与高分红", summary: "聚焦格局最稳、自由现金流与分红回报突出的成熟龙头阵营：白酒、饮料乳品啤酒、食品调味与白电龙头。", focus: new Set(["liquor", "beverage-dairy", "food-snack", "appliances"]) },
      { id: "new-global", label: "新消费与品牌出海", summary: "聚焦结构性高成长与全球化增量：美妆医美宠物（情绪悦己）、家电与扫地机出海、量贩零食与义乌小商品出海平台。", focus: new Set(["beauty-pet", "appliances", "food-snack", "retail-gold", "home-apparel"]) },
    ],
  },
  finance: {
    storageKey: "a-share-finance-chain-v1",
    title: "大金融全景图",
    description: "覆盖银行（14 家）、券商与金融科技（11 家）、保险（5 家）共 30 家 A 股金融核心压舱石，重点对照 PB-ROE、净息差、不良拨备、净资本、NBV 与现金分红，并联动实体产业融资与红利配置。",
    totalHref: "#finance-total",
    totalLabel: "查看大金融总榜（30 家）",
    main: [
      { id: "banks", step: "01", name: "银行", subtitle: "国有大行、股份行与优质城农商行", board: "banks", role: "A 股盈利体量最大的高股息压舱石，核心跟踪净息差（NIM）企稳节奏、不良贷款率与拨备覆盖率安全垫、PB-ROE 估值性价比。" },
      { id: "brokers", step: "02", name: "券商与金融科技", subtitle: "头部综合券商、互金券商与软件入口", board: "brokers", role: "资本市场交投活跃度与并购融资的 Beta 放大器，聚焦母公司净资本实力、财富管理与公募资管含金量、以及 AI 流量入口壁垒。" },
      { id: "insurance", step: "03", name: "保险", subtitle: "A 股五大上市险企（寿险 + 财险）", board: "insurance", role: "兼具长久期负债与万亿级权益配置弹性的中长期资金主力，核心盯紧寿险 NBV 增速、内含价值 EV、财险综合成本率 COR 与总投资收益率。" },
    ],
    support: [
      { id: "resources", name: "红利与资源底座", subtitle: "水电煤核油高分红防卫对照", board: "resources", badge: "高股息红利风格协同", role: "与六大国有行、高分红保险共同构成科技回调期的红利防卫核心仓位。" },
      { id: "tech", name: "硬科技融资与耐心资本", subtitle: "半导体/AI/光通信股权投融资标的", board: "tech", badge: "券商投行与险资长期配置方向", role: "头部券商 IPO/并购重组与险资长期股权投资重点服务的科技创新主线。" },
      { id: "consumer-total", name: "大消费财富与信贷联动", subtitle: "零售信贷、按揭与居民财富效应", board: "consumer-total", badge: "宏观内需与金融信贷镜像", role: "银行零售信贷/财富管理 AUM 与居民可支配收入、消费景气度形成双向正反馈。" },
    ],
    edges: [
      ["banks", "brokers", "flow", "银证转账与托管协同"],
      ["brokers", "insurance", "flow", "资产配置与权益弹性"],
      ["resources", "banks", "support", "高股息红利压舱"],
      ["tech", "brokers", "support", "投行 IPO 与并购服务"],
      ["tech", "insurance", "support", "险资耐心资本配置"],
      ["consumer-total", "banks", "support", "零售信贷与 AUM"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "银行、券商与金融科技、保险三大支柱全景对照，清晰映射金融活水与实体红利、硬科技、大消费的联动关系。", focus: null },
      { id: "dividend-ballast", label: "高股息红利压舱", summary: "聚焦低估值、高分红、稳 ROE 的压舱资产：国有六大行、高拨备城商行、财险龙头与红利资源底座。", focus: new Set(["banks", "insurance", "resources"]) },
      { id: "equity-beta", label: "资本市场弹性主线", summary: "聚焦牛市成交额放大、财富管理与权益投资收益率改善弹性：头部券商、互联网金融科技与纯寿险龙头。", focus: new Set(["brokers", "insurance", "tech"]) },
    ],
  },
  manufacturing: {
    storageKey: "a-share-manufacturing-chain-v1",
    title: "高端制造与出海全景图",
    description: "串联汽车整车与智驾、国防军工航天、工程机械轨交、电力储能与机器人五大中国制造核心主线（61 家龙头），联动上游功率芯片与化工新材料底座。",
    totalHref: "#manufacturing-total",
    totalLabel: "查看高端制造总榜（61 家）",
    main: [
      { id: "auto-ev", step: "01", name: "汽车整车与智驾", subtitle: "新能源整车、域控车灯与全球汽零", board: "auto-ev", role: "中国制造业出海与电动智能化最硬主线：比亚迪/赛力斯/宇通引领整车，福耀/德赛/星宇/伯特利构筑高毛利汽零护城河。" },
      { id: "defense", step: "02", name: "国防军工与航天", subtitle: "战机航发船舶与高端连接器材料", board: "defense", role: "国家安全与高端装备自主可控底座，中航沈飞/航发/中国船舶坐镇整机，中航光电/西部超导/菲利华/睿创微纳卡位高壁垒上游。" },
      { id: "machinery", step: "03", name: "工程机械与轨交", subtitle: "挖机叉车高机、高铁动车与海工油服", board: "machinery", role: "全球基建与设备更新周期核心出海主力，三一/徐工/中联/杭叉海外占比持续抬升，中国中车与杰瑞股份提供稳健与能源增量。" },
      { id: "robotics", step: "04", name: "机器人与自动化", subtitle: "减速器丝杠、工控伺服与整机", board: "robotics", role: "汽车精密制造与工控自动化技术外溢形成的具身智能新赛道，汇川/拓普/三花/双环/恒立横跨汽零、液压与机器人。" },
    ],
    support: [
      { id: "power-grid", name: "动力电池与电力储能", subtitle: "宁德/亿纬/阳光电源与特高压电网", board: "power-grid", badge: "供货新能源整车与工程机械电动化", role: "动力电池是新能源车与电动叉车/挖机成本核心，特高压与储能共同构筑全球能源基建出海底座。" },
      { id: "analog-power", name: "车规功率与模拟芯片", subtitle: "IGBT/SiC 逆变模块与域控芯片", board: "analog-power", badge: "赋能电驱、智驾与军工电子", role: "斯达半导、士兰微、华润微、纳芯微提供新能源车电驱 IGBT/SiC 与汽车电子隔离驱动芯片。" },
      { id: "chemicals", name: "化工新材料底座", subtitle: "聚氨酯、改性塑料、氟材与特种材料", board: "chemicals", badge: "供货汽车轻量化与装备材料", role: "万华化学、金发科技、巨化股份等为汽车内外饰、电池封装与高端装备提供核心化工新材料。" },
    ],
    edges: [
      ["auto-ev", "defense", "flow", "高端装备工艺共振"],
      ["defense", "machinery", "flow", "重工船舶与精密制造"],
      ["machinery", "robotics", "flow", "液压伺服与自动化"],
      ["power-grid", "auto-ev", "support", "动力电池供货"],
      ["power-grid", "machinery", "support", "工程机械电动化"],
      ["analog-power", "auto-ev", "support", "车规 IGBT / 模拟芯片"],
      ["analog-power", "robotics", "support", "伺服驱动芯片"],
      ["chemicals", "auto-ev", "support", "轻量化与改性材料"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "汽车智驾、国防军工、工程机械轨交、机器人与动力电池五大中国高端制造集群一图打通，直连芯片与材料上游。", focus: null },
      { id: "go-global", label: "制造出海主力", summary: "聚焦海外收入高占比、具备全球定价权的中国制造冠军：福耀玻璃、三一重工、徐工、宇通、赛轮、杰瑞、宁德与阳光电源。", focus: new Set(["auto-ev", "machinery", "power-grid"]) },
      { id: "smart-defense", label: "智驾与自主可控", summary: "聚焦高阶智驾域控/线控、军工核心整机与上游高温合金/连接器/车规芯片国产替代。", focus: new Set(["auto-ev", "defense", "robotics", "analog-power"]) },
    ],
  },
  cycle: {
    storageKey: "a-share-cycle-chain-v1",
    title: "顺周期与宏观传导全景图",
    description: "沿「上游有色能源 → 中游化工新材料 → 建材与基建央企 → 交运物流与公用红利」完整闭合宏观经济 PPI 与现金流传导链（46 家龙头），联动大金融与大消费。",
    totalHref: "#cycle-total",
    totalLabel: "查看顺周期与基建总榜（46 家）",
    main: [
      { id: "resources", step: "01", name: "有色与能源资源", subtitle: "铜金铝稀土矿业与煤电油气龙头", board: "resources", role: "宏观通胀与全球资源定价的源头，紫金/洛钼/中海油/神华/长江电力兼具资源弹性与高现金流分红底座。" },
      { id: "chemicals", step: "02", name: "化工与新材料", subtitle: "MDI/炼化/煤化工、制冷剂与磷钾锂", board: "chemicals", role: "承接上游原油煤炭盐湖资源、向下游全工业供料的中游核心，万华/华鲁/宝丰/巨化/新和成凭借成本曲线和配额穿越周期。" },
      { id: "building", step: "03", name: "建材与基建央企", subtitle: "水泥石膏板玻纤与四大建筑央企", board: "building", role: "固定资产投资与地产/基建实物工作量的直接镜像，海螺水泥/北新建材/中国巨石守住成本护城河，四大央企拓海外与矿产。" },
      { id: "transport-util", step: "04", name: "交运物流与公用", subtitle: "快递供应链、高铁煤运、油散航运与水电", board: "transport-util", role: "国民经济实体流转的血脉与垄断基础设施，顺丰/京沪高铁/大秦/招商轮船/国投川投兼具周期运价弹性与高股息防卫。" },
    ],
    support: [
      { id: "finance-total", name: "大金融信用与估值锚", subtitle: "银行信贷与利率周期底座", board: "finance-total", badge: "基建融资支持 · 红利风格共振", role: "银行信贷投放与利率变化直接驱动基建实物工作量与高股息公用/资源板块的估值锚。" },
      { id: "manufacturing-total", name: "高端制造下游需求", subtitle: "汽车/机械/电力消化化工与金属材料", board: "manufacturing-total", badge: "消化玻纤、改性塑料、有色与物流", role: "新能源汽车、风电储能、工程机械出海是化工新材料、铜铝与国际供应链最核心的增量需求来源。" },
      { id: "consumer-total", name: "大消费终端景气", subtitle: "快递电商、航空出行与家装涂料需求", board: "consumer-total", badge: "拉动快递票量、民航客座与 C 端建材", role: "居民消费与出行景气直接映射至顺丰/圆通单量、春秋/国航/上海机场客流以及三棵树/北新建材 C 端需求。" },
    ],
    edges: [
      ["resources", "chemicals", "flow", "油煤盐湖原料供给"],
      ["chemicals", "building", "flow", "涂料防水与工业材料"],
      ["building", "transport-util", "flow", "大宗货运与基建网络"],
      ["finance-total", "building", "support", "基建融资与信贷"],
      ["finance-total", "resources", "support", "高股息红利共振"],
      ["manufacturing-total", "chemicals", "support", "制造消化化工新材"],
      ["consumer-total", "transport-util", "support", "快递与出行需求拉动"],
    ],
    lenses: [
      { id: "all", label: "全景视图", summary: "上游资源 → 中游化工 → 建材基建 → 交运公用四大环节完整串联，一眼看清宏观 PPI、基建投资与高股息红利的传导脉络。", focus: null },
      { id: "ppi-elasticity", label: "顺周期价格弹性", summary: "聚焦供需紧平衡与涨价弹性最大的核心方向：铜金油资源、三代制冷剂/MDI/煤化工/维生素、玻纤与全球油散航运。", focus: new Set(["resources", "chemicals", "transport-util"]) },
      { id: "dividend-infra", label: "高股息垄断底座", summary: "聚焦强现金流、高分红与永续特许经营资产：水电核电煤炭、京沪高铁、大秦铁路、海螺水泥与国有大行。", focus: new Set(["resources", "transport-util", "building", "finance-total"]) },
    ],
  },
};

export function renderSectorChainMap(kind) {
  return `<div id="sector-chain-${safe(kind)}" class="chain-interactive"></div>`;
}

export function mountSectorChainMap(container, kind, { onSelectCompany } = {}) {
  const cfg = sectorChainConfigs[kind];
  const root = container.querySelector(`#sector-chain-${kind}`);
  if (!cfg || !root) return;

  const allBuiltins = [...cfg.main, ...cfg.support];
  const byId = new Map(allBuiltins.map(n => [n.id, n]));

  function loadS() {
    try {
      const raw = window.localStorage.getItem(cfg.storageKey);
      if (!raw) return { hidden: [], custom: [] };
      const parsed = JSON.parse(raw);
      return {
        hidden: Array.isArray(parsed.hidden) ? parsed.hidden : [],
        custom: Array.isArray(parsed.custom) ? parsed.custom : [],
      };
    } catch {
      return { hidden: [], custom: [] };
    }
  }
  function saveS(s) {
    try {
      window.localStorage.setItem(cfg.storageKey, JSON.stringify(s));
    } catch {}
  }

  const saved = loadS();
  const ui = {
    view: "flowchart",
    lens: "all",
    activeNode: null,
    editMode: false,
    showAddForm: false,
    hidden: new Set(saved.hidden),
    custom: saved.custom,
  };

  function getNodeData(node, limit = 4) {
    if (!node || node.custom) return { count: 0, leaders: [] };
    const es = rankBoard(node.board, node.track ?? null);
    return { count: es.length, leaders: es.slice(0, limit) };
  }

  function neighborSet(id) {
    const set = new Set([id]);
    for (const [f, t] of cfg.edges) {
      if (f === id) set.add(t);
      if (t === id) set.add(f);
    }
    return set;
  }

  function renderInsight(nodeId = ui.activeNode) {
    const bar = root.querySelector("#chain-insight-text");
    const pillsWrap = root.querySelector("#chain-insight-leaders");
    if (!bar) return;
    if (nodeId) {
      const meta = byId.get(nodeId) ?? ui.custom.find(c => c.id === nodeId);
      if (meta) {
        const { count, leaders } = getNodeData(meta, 3);
        bar.innerHTML = `<strong>${safe(meta.name)}${count ? `（${count} 家）` : ""}</strong>：${safe(meta.role || meta.subtitle || "")}`;
        if (pillsWrap) {
          if (leaders.length) {
            const trackAttr = meta.track ? ` data-track="${safe(meta.track)}"` : "";
            pillsWrap.hidden = false;
            pillsWrap.innerHTML = `
              <span class="chain-insight-quick">快速看龙头：</span>
              ${leaders.map((e, i) => `
                <button type="button" class="chain-leader-pill${i === 0 ? " top" : ""}" data-chain-company="${safe(e.company.code)}" data-board="${safe(meta.board)}"${trackAttr}>
                  <i>${e.rank}</i>${safe(e.company.name)} ${e.total}分
                </button>`).join("")}
              <a class="chain-insight-go" href="${rankingHref(meta)}">进完整榜 →</a>`;
          } else {
            pillsWrap.hidden = true;
          }
        }
        return;
      }
    }
    const lensObj = cfg.lenses.find(l => l.id === ui.lens) ?? cfg.lenses[0];
    bar.innerHTML = `<strong>${safe(lensObj.label)}</strong>：${safe(lensObj.summary)}`;
    if (pillsWrap) pillsWrap.hidden = true;
  }

  function applyHighlight(hoverId = null) {
    const targetId = hoverId ?? ui.activeNode;
    const lensObj = cfg.lenses.find(l => l.id === ui.lens) ?? cfg.lenses[0];
    const focusSet = targetId ? neighborSet(targetId) : lensObj.focus;

    root.querySelectorAll("[data-node-id]").forEach(el => {
      const id = el.dataset.nodeId;
      const isSelected = id === targetId;
      const isLit = !focusSet || focusSet.has(id);
      el.classList.toggle("is-selected", isSelected);
      el.classList.toggle("is-related", Boolean(focusSet && isLit && !isSelected));
      el.classList.toggle("is-dimmed", Boolean(focusSet && !isLit));
    });

    root.querySelectorAll(".flow-edge").forEach(path => {
      const { from, to, kind: ek } = path.dataset;
      let lit = true;
      if (targetId) lit = from === targetId || to === targetId;
      else if (focusSet) lit = focusSet.has(from) && focusSet.has(to);
      const isLit = Boolean((targetId || focusSet) && lit);
      path.classList.toggle("is-lit", isLit);
      path.classList.toggle("is-dimmed", Boolean((targetId || focusSet) && !lit));
      path.setAttribute("marker-end", isLit ? `url(#sc-${kind}-lit)` : `url(#sc-${kind}-${ek})`);
    });

    if (!hoverId) renderInsight();
  }

  function renderSvgFlow() {
    const mCount = cfg.main.length;
    const gap = 42;
    const padX = 20;
    const colW = Math.floor((1200 - padX * 2 - gap * (mCount - 1)) / mCount);
    const boxPos = {};

    const palettes = [
      { fill: "#f3f7ff", stroke: "#d5e4fb", accent: "#245ad0" },
      { fill: "#eef9f8", stroke: "#bde2df", accent: "#126c72" },
      { fill: "#eef7fb", stroke: "#c7e0ee", accent: "#1a6494" },
      { fill: "#f4f2fc", stroke: "#dfd9f6", accent: "#55429d" },
    ];

    const mainContainers = cfg.main.map((node, i) => {
      const x = padX + i * (colW + gap);
      const pal = palettes[i % palettes.length];
      boxPos[node.id] = { x: x + 12, y: 80, w: colW - 24, h: 174, cx: x + colW / 2, top: 22, bottom: 268, left: x, right: x + colW, accent: pal.accent };
      return `
        <rect x="${x}" y="22" width="${colW}" height="246" rx="14" fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="1.4"></rect>
        <rect x="${x + 12}" y="34" width="24" height="24" rx="7" fill="${pal.accent}"></rect>
        <text x="${x + 24}" y="50.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">${node.step}</text>
        <text x="${x + 44}" y="47" font-size="14" font-weight="800" fill="#17263e">${safe(node.name)}</text>
        <text x="${x + 44}" y="61" font-size="10.6" fill="#52647c">${safe(node.subtitle)}</text>`;
    }).join("");

    const sCount = cfg.support.length;
    const supGap = sCount >= 4 ? 22 : 36;
    const supW = Math.min(320, Math.floor((1200 - 40 - supGap * (sCount - 1)) / sCount));
    const supStart = Math.round((1200 - (sCount * supW + (sCount - 1) * supGap)) / 2);
    cfg.support.forEach((node, i) => {
      const x = supStart + i * (supW + supGap);
      boxPos[node.id] = { x, y: 342, w: supW, h: 118, cx: x + supW / 2, top: 342, bottom: 460, left: x, right: x + supW, accent: "#146c72", support: true };
    });

    const linesSvg = cfg.edges.map(([from, to, ek, label]) => {
      if (ui.hidden.has(from) || ui.hidden.has(to)) return "";
      const a = boxPos[from];
      const b = boxPos[to];
      if (!a || !b) return "";
      let d, lx, ly;
      if (ek === "support" && a.support && b.support) {
        const mx = (a.cx + b.cx) / 2;
        const arcY = a.bottom + 34;
        d = `M ${a.cx} ${a.bottom + 2} Q ${mx} ${arcY}, ${b.cx} ${b.bottom + 4}`;
        lx = mx;
        ly = a.bottom + 24;
      } else if (ek === "support") {
        const sx = a.cx + (b.cx > a.cx ? 24 : b.cx < a.cx ? -24 : 0);
        const sy = a.top;
        const tx = b.cx;
        const ty = b.bottom + 4;
        const midY = (sy + ty) / 2;
        d = `M ${sx} ${sy} C ${sx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`;
        lx = (sx + tx) / 2;
        ly = midY + 2;
      } else {
        d = `M ${a.right + 2} 165 L ${b.left - 4} 165`;
        lx = (a.right + b.left) / 2;
        ly = 152;
      }
      const lblSvg = label
        ? `<g class="flow-edge-label">
             <rect x="${lx - label.length * 5.6 - 6}" y="${ly - 11}" width="${label.length * 11.2 + 12}" height="16" rx="4" fill="#ffffff" stroke="#e2eaf5" stroke-width="0.9"></rect>
             <text x="${lx}" y="${ly + 0.5}" text-anchor="middle" font-size="10.2" font-weight="680" fill="${ek === "support" ? "#13666c" : "#3a557c"}">${label}</text>
           </g>`
        : "";
      return `<path class="flow-edge ${ek}" data-from="${from}" data-to="${to}" data-kind="${ek}" marker-end="url(#sc-${kind}-${ek})" d="${d}" />${lblSvg}`;
    }).join("");

    const nodesSvg = allBuiltins.map(node => {
      if (ui.hidden.has(node.id)) return "";
      const b = boxPos[node.id];
      const { count, leaders } = getNodeData(node, b.support ? 3 : 4);
      const rm = ui.editMode
        ? `<g class="flow-remove" data-remove-node="${safe(node.id)}" transform="translate(${b.x + b.w - 3}, ${b.y + 3})">
             <circle r="10" fill="#fff5f5" stroke="#d92d20" stroke-width="1.3"></circle>
             <text x="0" y="4" text-anchor="middle" font-size="13" font-weight="700" fill="#b42323">×</text>
           </g>`
        : "";
      if (b.support) {
        const names = leaders.map(e => e.company.name).join(" · ");
        return `
          <g class="flow-node flow-node-support" data-node-id="${safe(node.id)}" data-href="${rankingHref(node)}" tabindex="0" role="button">
            <rect class="flow-node-rect" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="#ffffff" stroke="#a2d0ce" stroke-width="1.4"></rect>
            <rect x="${b.x}" y="${b.y}" width="${b.w}" height="4" rx="2" fill="${b.accent}"></rect>
            <text x="${b.x + 12}" y="${b.y + 28}" font-size="13.8" font-weight="800" fill="#17263e">${safe(node.name)}</text>
            <rect x="${b.x + b.w - 48}" y="${b.y + 13}" width="38" height="19" rx="5" fill="#e4f4f2"></rect>
            <text x="${b.x + b.w - 29}" y="${b.y + 26}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#126369">${count} 家</text>
            <text x="${b.x + 12}" y="${b.y + 49}" font-size="10.8" fill="#52647c">${safe(node.subtitle)}</text>
            <line x1="${b.x + 12}" y1="${b.y + 63}" x2="${b.x + b.w - 12}" y2="${b.y + 63}" stroke="#e7f0ef" stroke-width="1"></line>
            <text x="${b.x + 12}" y="${b.y + 82}" font-size="10.5" fill="#4f647d">${safe(node.badge || "代表龙头")}</text>
            <text x="${b.x + 12}" y="${b.y + 101}" font-size="11.5" font-weight="740" fill="#16449e">${safe(names)}</text>
            ${rm}
          </g>`;
      }
      return `
        <g class="flow-node" data-node-id="${safe(node.id)}" data-href="${rankingHref(node)}" tabindex="0" role="button">
          <rect class="flow-node-rect" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="#ffffff" stroke="#c7d8f0" stroke-width="1.4"></rect>
          <text x="${b.x + 12}" y="${b.y + 26}" font-size="14" font-weight="800" fill="#17263e">${safe(node.name)}</text>
          <rect x="${b.x + b.w - 46}" y="${b.y + 12}" width="36" height="19" rx="5" fill="#e8f0ff"></rect>
          <text x="${b.x + b.w - 28}" y="${b.y + 25}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2457b0">${count} 家</text>
          <text x="${b.x + 12}" y="${b.y + 46}" font-size="10.6" fill="#5a6d86">${safe(node.subtitle)}</text>
          <line x1="${b.x + 12}" y1="${b.y + 58}" x2="${b.x + b.w - 12}" y2="${b.y + 58}" stroke="#e7eef8" stroke-width="1"></line>
          ${leaders.map((e, idx) => `
            <text x="${b.x + 12}" y="${b.y + 80 + idx * 22}" font-size="11.6" font-weight="${idx === 0 ? "790" : "620"}" fill="${idx === 0 ? "#16449e" : "#2f4463"}">${e.rank}. ${safe(e.company.name)} (${e.total}分)</text>
          `).join("")}
          ${rm}
        </g>`;
    }).join("");

    const customChips = ui.custom.length
      ? `<div class="flow-custom-strip"><span class="flow-custom-strip-label">已加入自定义环节：</span>${ui.custom.map(c => `
          <span class="flow-custom-chip" data-node-id="${safe(c.id)}">
            <strong>${safe(c.name)}</strong><em>${safe(c.subtitle || "自定义")}</em>
            ${ui.editMode ? `<button type="button" data-remove-node="${safe(c.id)}">×</button>` : ""}
          </span>`).join("")}</div>`
      : "";

    return `
      <div class="flow-viewport">
        <svg class="master-flow-svg" viewBox="0 0 1200 502" role="img" aria-label="${safe(cfg.title)}流程总图">
          <defs>
            <marker id="sc-${kind}-flow" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M1,1.2 L7,4 L1,6.8 Z" fill="#5e82b8"></path></marker>
            <marker id="sc-${kind}-support" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M1,1.2 L7,4 L1,6.8 Z" fill="#2c8c88"></path></marker>
            <marker id="sc-${kind}-lit" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1,1.2 L7,4 L1,6.8 Z" fill="#245ad0"></path></marker>
          </defs>
          ${mainContainers}
          <g class="flow-edges">${linesSvg}</g>
          <g class="flow-nodes">${nodesSvg}</g>
        </svg>
      </div>
      ${customChips}`;
  }

  function renderCards() {
    const visibleMain = cfg.main.filter(n => !ui.hidden.has(n.id));
    const visibleSupport = [
      ...cfg.support.filter(n => !ui.hidden.has(n.id)),
      ...ui.custom.map(c => ({ ...c, custom: true })),
    ];
    const renderOne = node => {
      const info = getNodeData(node, 3);
      const rm = ui.editMode ? `<button type="button" class="chain-remove-btn" data-remove-node="${safe(node.id)}">×</button>` : "";
      const title = node.custom
        ? `<span class="chain-node-name">${safe(node.name)}</span>`
        : `<a class="chain-node-link" href="${rankingHref(node)}"><span class="chain-node-name">${safe(node.name)}</span></a>`;
      const trackAttr = node.track ? ` data-track="${safe(node.track)}"` : "";
      const pills = node.custom
        ? '<div class="chain-leaders"><span class="chain-custom-tag">自定义环节 · 待补样本</span></div>'
        : `<div class="chain-leaders">${info.leaders.map((e, i) => `
            <button type="button" class="chain-leader-pill${i === 0 ? " top" : ""}" data-chain-company="${safe(e.company.code)}" data-board="${safe(node.board)}"${trackAttr}>
              <i>${e.rank}</i>${safe(e.company.name)}
            </button>`).join("")}</div>`;
      return `
        <article class="chain-card${node.custom ? " is-custom" : ""}" data-node-id="${safe(node.id)}" tabindex="0">
          ${rm}
          <div class="chain-card-top">${title}<span class="chain-node-count${node.custom ? " custom" : ""}">${node.custom ? "自定义" : `${info.count} 家`}</span></div>
          ${node.badge ? `<span class="chain-supply-tag">${safe(node.badge)}</span>` : ""}
          <p class="chain-node-subtitle">${safe(node.subtitle || "自定义研究环节")}</p>
          ${pills}
        </article>`;
    };
    return `
      <div class="sector-cards-grid">${visibleMain.map(renderOne).join("")}</div>
      <div class="chain-support-tier">
        <div class="chain-support-head"><span class="chain-support-badge">关联上游 / 跨板块支撑 ↑</span><p>与主干环节形成供需或配置协同的关联板块。</p></div>
        <div class="chain-support-cards">${visibleSupport.map(renderOne).join("")}</div>
      </div>`;
  }

  function render() {
    const isCustomized = ui.hidden.size > 0 || ui.custom.length > 0;
    const hiddenBuiltins = [...ui.hidden].map(id => byId.get(id)).filter(Boolean);
    const hiddenTray = hiddenBuiltins.length
      ? `<div class="chain-restore-bar"><span class="chain-restore-label">已删减（点击恢复）：</span>${hiddenBuiltins.map(n => `<button type="button" class="chain-restore-pill" data-restore-node="${safe(n.id)}">+ ${safe(n.name)}</button>`).join("")}</div>`
      : "";
    const addForm = ui.showAddForm
      ? `<form class="chain-add-form" id="chain-add-form">
           <input type="text" name="name" maxlength="20" placeholder="新增环节名" required>
           <input type="text" name="subtitle" maxlength="32" placeholder="一句话说明（选填）">
           <button type="submit" class="button compare-button">添加到导图</button>
           <button type="button" class="button outline" id="chain-cancel-add">取消</button>
         </form>`
      : "";

    root.innerHTML = `
      <section class="chain-block chain-map-shell" aria-label="${safe(cfg.title)}">
        <div class="chain-toolbar">
          <div class="chain-toolbar-left">
            <div class="chain-view-switch" role="group">
              <button type="button" class="chain-lens-btn${ui.view === "flowchart" ? " active" : ""}" data-view="flowchart">流程总图</button>
              <button type="button" class="chain-lens-btn${ui.view === "cards" ? " active" : ""}" data-view="cards">卡片详情图</button>
            </div>
            <div class="chain-lenses" role="group">
              ${cfg.lenses.map(l => `<button type="button" class="chain-lens-btn${ui.lens === l.id ? " active" : ""}" data-lens="${l.id}">${l.label}</button>`).join("")}
            </div>
          </div>
          <div class="chain-edit-actions">
            <button type="button" class="button outline${ui.editMode ? " is-active" : ""}" id="chain-toggle-edit">${ui.editMode ? "完成增删" : "增删环节"}</button>
            ${ui.editMode ? '<button type="button" class="button" id="chain-open-add">+ 新增环节</button>' : ""}
            ${isCustomized ? '<button type="button" class="button outline" id="chain-reset">恢复默认</button>' : ""}
          </div>
        </div>
        ${addForm}
        ${hiddenTray}
        <div class="chain-insight" role="status">
          <div class="chain-insight-row">
            <span class="chain-insight-dot" aria-hidden="true"></span>
            <p id="chain-insight-text"></p>
            ${ui.activeNode ? '<button type="button" class="chain-clear-focus" id="chain-clear-focus">清除选中</button>' : ""}
          </div>
          <div class="chain-insight-leaders" id="chain-insight-leaders" hidden></div>
        </div>
        ${ui.view === "flowchart" ? renderSvgFlow() : renderCards()}
      </section>`;
    applyHighlight();
  }

  root.addEventListener("click", event => {
    const companyBtn = event.target.closest("[data-chain-company]");
    if (companyBtn) {
      event.stopPropagation();
      onSelectCompany?.(companyBtn.dataset.chainCompany, companyBtn.dataset.board, companyBtn.dataset.track || null);
      return;
    }
    const rmBtn = event.target.closest("[data-remove-node]");
    if (rmBtn) {
      event.stopPropagation();
      const id = rmBtn.dataset.removeNode;
      if (id.startsWith("custom:")) ui.custom = ui.custom.filter(c => c.id !== id);
      else ui.hidden.add(id);
      if (ui.activeNode === id) ui.activeNode = null;
      saveS({ hidden: [...ui.hidden], custom: ui.custom });
      render();
      return;
    }
    const resBtn = event.target.closest("[data-restore-node]");
    if (resBtn) {
      ui.hidden.delete(resBtn.dataset.restoreNode);
      saveS({ hidden: [...ui.hidden], custom: ui.custom });
      render();
      return;
    }
    const viewBtn = event.target.closest("[data-view]");
    if (viewBtn) { ui.view = viewBtn.dataset.view; render(); return; }
    const lensBtn = event.target.closest("[data-lens]");
    if (lensBtn) { ui.lens = lensBtn.dataset.lens; ui.activeNode = null; render(); return; }
    if (event.target.closest("#chain-toggle-edit")) { ui.editMode = !ui.editMode; if (!ui.editMode) ui.showAddForm = false; render(); return; }
    if (event.target.closest("#chain-open-add")) { ui.showAddForm = !ui.showAddForm; render(); return; }
    if (event.target.closest("#chain-cancel-add")) { ui.showAddForm = false; render(); return; }
    if (event.target.closest("#chain-reset")) { ui.hidden.clear(); ui.custom = []; ui.activeNode = null; saveS({ hidden: [], custom: [] }); render(); return; }
    if (event.target.closest("#chain-clear-focus")) { ui.activeNode = null; render(); return; }
    if (event.target.closest("a")) return;

    const svgNode = event.target.closest(".flow-node[data-node-id]");
    if (svgNode) {
      if (ui.editMode) return;
      const id = svgNode.dataset.nodeId;
      if (ui.activeNode === id && svgNode.dataset.href) window.location.hash = svgNode.dataset.href;
      else { ui.activeNode = id; render(); }
      return;
    }
    const card = event.target.closest(".chain-card[data-node-id]");
    if (card) {
      const id = card.dataset.nodeId;
      ui.activeNode = ui.activeNode === id ? null : id;
      render();
    }
  });

  root.addEventListener("dblclick", event => {
    const svgNode = event.target.closest(".flow-node[data-href]");
    if (svgNode && !ui.editMode) window.location.hash = svgNode.dataset.href;
  });

  root.addEventListener("submit", event => {
    const form = event.target.closest("#chain-add-form");
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const subtitle = String(data.get("subtitle") || "").trim();
    if (!name) return;
    ui.custom.push({ id: `custom:${Date.now().toString(36)}`, name, subtitle: subtitle || "自定义研究环节", role: subtitle || "用户自定义观察环节。" });
    ui.showAddForm = false;
    saveS({ hidden: [...ui.hidden], custom: ui.custom });
    render();
  });

  root.addEventListener("mouseover", event => {
    if (ui.activeNode) return;
    const nodeEl = event.target.closest(".flow-node[data-node-id], .chain-card[data-node-id]");
    if (!nodeEl) return;
    applyHighlight(nodeEl.dataset.nodeId);
  });

  root.addEventListener("mouseleave", () => {
    if (!ui.activeNode) applyHighlight(null);
  });

  render();
}
