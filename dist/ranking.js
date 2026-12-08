import { companies, consumerBoards, cycleBoards, financeBoards, manufacturingBoards, semiconductorBoards, techBoards } from "./companies.js";

export const scoreScale = 1000;

export const scoreWeights = {
  overall: { technology: 400, production: 350, finance: 250 },
  track: { technology: 550, production: 450 },
};

export function financialScore([revenue, profit, cashFlow]) {
  const margin = revenue > 0 ? profit / revenue : 0;
  const cashRatio = revenue > 0 ? cashFlow / revenue : 0;
  const cashToProfit = profit > 0 ? cashFlow / profit : null;

  // 1. 规模体量 0–100 分：营收对数 (3亿→5000亿，0–50) + 归母净利体量对数 (0.5亿→1500亿，0–50)
  const revScore = revenue <= 0
    ? 0
    : Math.max(0, Math.min(50, Math.round(50 * Math.log10(Math.max(1, revenue) / 3) / Math.log10(5000 / 3))));
  const profitScore = profit <= 0
    ? 0
    : Math.max(0, Math.min(50, Math.round(50 * Math.log10(Math.max(0.5, profit) / 0.5) / Math.log10(1500 / 0.5))));
  const scale = revScore + profitScore;

  // 2. 盈利能力 0–100 分：净利率 0–20% 连续拉升至 65 分，20%–50% 精细拉开至 100 分
  const profitability = margin <= 0
    ? 0
    : margin <= 0.20
      ? Math.round(65 * Math.pow(margin / 0.20, 0.75))
      : Math.min(100, Math.round(65 + 35 * ((margin - 0.20) / 0.30)));

  // 3. 现金流质量 0–50 分：收现比 OCF/营收 (0–40%，0–30) + 净现比 OCF/净利 (0–1.2x，0–20)
  const ocfRevScore = cashRatio <= 0
    ? 0
    : Math.min(30, Math.round(30 * Math.pow(Math.min(1, cashRatio / 0.40), 0.65)));
  const ocfProfitScore = cashFlow <= 0
    ? 0
    : profit <= 0
      ? 8
      : Math.min(20, Math.round(20 * Math.min(1, cashToProfit / 1.2)));
  const cash = ocfRevScore + ocfProfitScore;

  return {
    scale,
    revScore,
    profitScore,
    profitability,
    cash,
    ocfRevScore,
    ocfProfitScore,
    margin,
    cashRatio,
    cashToProfit,
    total: scale + profitability + cash,
  };
}

const boardMaxFinance = new Map();
for (const company of companies) {
  if (company.trackOnly) continue;
  const tot = financialScore(company.financials).total;
  if (tot > (boardMaxFinance.get(company.board) ?? 0)) boardMaxFinance.set(company.board, tot);
}

function makeEntry(company, track, mode = "absolute") {
  const scope = track ? (company.tracks?.[track] ?? company) : company;
  const weights = track ? scoreWeights.track : scoreWeights.overall;
  const limits = { coverage: 200, advanced: weights.technology - 200, production: weights.production };
  const breakdown = Object.fromEntries(Object.entries(limits).map(([key, max]) => [
    key,
    { points: scope.assessment[key][0] * max / 5, max },
  ]));
  const technology = breakdown.coverage.points + breakdown.advanced.points;
  const productionPoints = breakdown.production.points;
  const finance = track ? null : financialScore(company.financials);
  const boardPeak = Math.max(150, boardMaxFinance.get(company.board) ?? 250);
  const relativeFinance = finance
    ? Math.min(250, Math.round(0.45 * finance.total + 0.55 * Math.min(250, (finance.total / boardPeak) * 250)))
    : null;
  const useRelative = mode === "relative" && Boolean(finance);
  const effectiveFinance = useRelative ? relativeFinance : (finance?.total ?? 0);
  if (finance) {
    breakdown.finance = { points: effectiveFinance, max: weights.finance };
  }
  const absoluteTotal = technology + productionPoints + (finance?.total ?? 0);
  const relativeTotal = technology + productionPoints + (relativeFinance ?? 0);
  return {
    company,
    scope,
    breakdown,
    technology,
    production: productionPoints,
    finance,
    relativeFinance,
    boardPeakFinance: boardPeak,
    absoluteTotal,
    relativeTotal,
    calibrated: useRelative,
    total: useRelative ? relativeTotal : absoluteTotal,
  };
}

function rankingDifferences(first, second, track) {
  const criteria = [
    ["总分", second.total - first.total],
    ["交付与验证", second.production - first.production],
  ];
  if (track) {
    criteria.push(["先进应用档位", second.scope.assessment.advanced[0] - first.scope.assessment.advanced[0]]);
  } else {
    criteria.push(
      ["技术得分", second.technology - first.technology],
      ["2025 年合并营收", second.company.financials[0] - first.company.financials[0]],
    );
  }
  return criteria;
}

function compareEntries(first, second, track) {
  return rankingDifferences(first, second, track).find(([, difference]) => difference !== 0)?.[1] ?? 0;
}

export function rankBoard(board, track = null, mode = "absolute") {
  const included = companies.filter(company => {
    if (track) {
      if (board === "equipment") return Boolean(company.tracks?.[track]);
      if (board === "optics") return company.opticsTrack === track || company.opticsRole === track;
      return company.board === board && company.subtrack === track;
    }
    if (company.trackOnly) return false;
    if (board === "all-market") return true;
    if (board === "tech") return techBoards.has(company.board);
    if (board === "semiconductor-total") return semiconductorBoards.has(company.board);
    if (board === "consumer-total") return consumerBoards.has(company.board);
    if (board === "finance-total") return financeBoards.has(company.board);
    if (board === "manufacturing-total") return manufacturingBoards.has(company.board);
    if (board === "cycle-total") return cycleBoards.has(company.board);
    return company.board === board;
  });
  const entries = included.map(company => makeEntry(company, track, mode));
  entries.sort((a, b) => compareEntries(a, b, track));

  let rank = 1;
  return entries.map((entry, index) => {
    if (index && compareEntries(entries[index - 1], entry, track)) rank = index + 1;
    return { ...entry, rank };
  });
}

export function compareTwo(entryA, entryB, track = null) {
  if (!entryA || !entryB) return null;
  const order = compareEntries(entryA, entryB, track);
  const [first, second] = order <= 0 ? [entryA, entryB] : [entryB, entryA];

  const aConsumer = consumerBoards.has(first.company.board);
  const bConsumer = consumerBoards.has(second.company.board);
  const aFinance = financeBoards.has(first.company.board);
  const bFinance = financeBoards.has(second.company.board);
  const dimensions = aConsumer && bConsumer
    ? [
        ["coverage", "品牌与品类矩阵"],
        ["advanced", "壁垒与高端化出海"],
        ["production", "渠道掌控与规模动销"],
      ]
    : aFinance && bFinance
      ? [
          ["coverage", "牌照与客群矩阵"],
          ["advanced", "资产质量与风控壁垒"],
          ["production", "资本渠道与股东回报"],
        ]
      : (aConsumer !== bConsumer || aFinance !== bFinance)
        ? [
            ["coverage", "产品/品类/牌照覆盖"],
            ["advanced", "技术/品牌/风控壁垒"],
            ["production", "交付/渠道/资本回报"],
          ]
        : [
            ["coverage", "产品覆盖"],
            ["advanced", "先进应用"],
            ["production", "交付与验证"],
          ];
  if (first.finance && second.finance) dimensions.push(["finance", "经营"]);

  const rows = dimensions.map(([key, label]) => ({
    key,
    label,
    gap: first.breakdown[key].points - second.breakdown[key].points,
  }));
  const gap = first.total - second.total;
  const tied = order === 0;
  const decidingCriterion = rankingDifferences(first, second, track).find(([, difference]) => difference !== 0)?.[0] ?? null;
  return { pair: [first, second], rows, gap, tied, tieBreak: gap === 0 ? decidingCriterion : null };
}

export function compareLeaders(entries, track = null) {
  const [first, second] = entries;
  if (!second) return null;
  return compareTwo(first, second, track);
}
