import assert from "node:assert/strict";
import { test } from "node:test";
import { flowNodes, opticsFlowNodes, sectorChainConfigs } from "../dist/chain-map.js";
import { boards, companies, opticsTracks, sectorTracks, tracks } from "../dist/companies.js";
import { marketData, marketSnapshotDate } from "../dist/market-data.js";
import { compareTwo, rankBoard, scoreScale } from "../dist/ranking.js";

test("公司按证券代码唯一收录，综合榜保留细分专用样本的边界", () => {
  const codes = companies.map(({ code }) => code);
  assert.equal(new Set(codes).size, codes.length);
  assert.equal(codes.length, 338);
  assert.equal(rankBoard("all-market").length, 335);
  assert.equal(rankBoard("consumer-total").length, 72);
  assert.equal(rankBoard("finance-total").length, 30);
  assert.equal(rankBoard("manufacturing-total").length, 61);
  assert.equal(rankBoard("cycle-total").length, 46);
  assert.deepEqual(companies.filter(c => c.trackOnly).map(c => c.code).sort(), ["300567", "600641", "688037"]);
  for (const [board, count] of Object.entries({ "power-grid": 12, robotics: 10, healthcare: 10, resources: 10 })) {
    const boardCodes = rankBoard(board).map(entry => entry.company.code).sort();
    const trackCodes = Object.keys(sectorTracks[board]).flatMap(track => rankBoard(board, track).map(entry => entry.company.code)).sort();
    assert.equal(boardCodes.length, count, board);
    assert.deepEqual(trackCodes, boardCodes, board);
  }
  const consumerExpected = {
    liquor: 10, "beverage-dairy": 9, "food-snack": 10, appliances: 10,
    "home-apparel": 9, "beauty-pet": 8, "retail-gold": 8, "agri-travel": 8,
  };
  for (const [board, count] of Object.entries(consumerExpected)) {
    assert.equal(rankBoard(board).length, count, board);
  }
  const financeExpected = { banks: 14, brokers: 11, insurance: 5 };
  for (const [board, count] of Object.entries(financeExpected)) {
    assert.equal(rankBoard(board).length, count, board);
  }
  const industryExpected = {
    "auto-ev": 18, defense: 11, machinery: 10,
    chemicals: 16, building: 9, "transport-util": 11,
  };
  for (const [board, count] of Object.entries(industryExpected)) {
    assert.equal(rankBoard(board).length, count, board);
  }
  const tmtExpected = { "telecom-ai": 10, "consumer-elec": 10, "media-game": 6 };
  for (const [board, count] of Object.entries(tmtExpected)) {
    assert.equal(rankBoard(board).length, count, board);
  }
});

test("九套流程图的内置节点能进入有样本的正确榜单", () => {
  const nodeLists = [
    flowNodes, opticsFlowNodes,
    ...Object.values(sectorChainConfigs).map(cfg => [...cfg.main, ...cfg.support]),
  ];
  for (const nodes of nodeLists) {
    for (const { board = "equipment", track, id } of nodes) {
      assert.ok(Object.hasOwn(boards, board), id);
      const boardTracks = board === "equipment" ? tracks : board === "optics" ? opticsTracks : sectorTracks[board];
      assert.ok(!track || Object.hasOwn(boardTracks ?? {}, track), id);
      assert.ok(rankBoard(board, track).length > 0, id);
    }
  }
});

test("光通信主要节点的赛道样本、配套设备和跨板块公司按代码匹配", () => {
  const expected = {
    "optical-chip": ["688048", "688195", "688313", "688498"],
    "optical-device": ["300394", "300548", "300570", "300620", "300757"],
    "optical-module": ["000988", "002281", "300308", "300502", "301205", "603083", "688205"],
    "optical-switch": ["000063", "000938", "301165"],
    "optical-fiber": ["600487", "600522", "601869"],
    "optical-equip": ["300757"],
  };
  assert.equal(rankBoard("optics").length, 21);
  for (const [id, codes] of Object.entries(expected)) {
    const node = opticsFlowNodes.find(n => n.id === id);
    assert.equal(node?.board, "optics", id);
    assert.equal(node.track, id, id);
    assert.deepEqual(rankBoard(node.board, node.track).map(e => e.company.code).sort(), codes, id);
  }
});

test("行情快照和季报以证券代码一一对应，回撤采用同日收盘价", () => {
  const codes = companies.map(c => c.code).sort();
  assert.deepEqual(Object.keys(marketData).sort(), codes);
  const reportDateCounts = new Map();
  for (const code of codes) {
    const m = marketData[code];
    assert.equal(m.tradeDate, marketSnapshotDate, code);
    assert.ok(m.quoteTime >= "15:00:00", code);
    assert.ok(m.low52 <= m.price && m.price <= m.high52, code);
    assert.ok(Math.abs((m.price / m.high52 - 1) * 100 - m.drawdown) <= 0.050001, code);
    assert.ok(m.historyDays > 0 && m.historyStart <= m.tradeDate, code);
    assert.ok(m.marketCap > 0 && m.capBand && Number.isFinite(m.pe) && Number.isFinite(m.pb), code);
    assert.ok(Number.isFinite(m.divYield) && m.divYield >= 0, `divYield ${code}`);
    assert.ok(Number.isInteger(m.pct3y) && m.pct3y >= 0 && m.pct3y <= 100, `pct3y ${code}`);
    assert.ok(m.low3y <= m.low52 && m.high52 <= m.high3y, `3y range ${code}`);
    assert.ok(Array.isArray(m.hist) && m.hist.length >= 2, `hist ${code}`);
    for (let i = 1; i < m.hist.length; i++) {
      assert.ok(m.hist[i][0] > m.hist[i - 1][0], `hist order ${code}`);
    }
    assert.match(m.qReportDate, /^20\d{2}-(03-31|06-30|09-30|12-31)$/, `qReportDate format ${code}`);
    assert.ok(m.qReportDate >= "2026-06-30" && m.qReportDate <= marketSnapshotDate, `qReportDate range ${code}`);
    assert.ok(m.qDisclosureDate >= m.qReportDate && m.qDisclosureDate <= marketSnapshotDate, code);
    assert.ok([m.qRev, m.qProfit, m.qRevYoy, m.qProfitYoy].every(Number.isFinite), code);
    reportDateCounts.set(m.qReportDate, (reportDateCounts.get(m.qReportDate) ?? 0) + 1);
  }
  const latestRep = [...reportDateCounts.keys()].sort().at(-1);
  assert.ok(reportDateCounts.get(latestRep) >= codes.length * 0.5, `最新财报期 ${latestRep} 覆盖率过低`);
});

test("刻蚀对照的分差与证据页、CMP 并列名次可重算", () => {
  const etch = rankBoard("equipment", "etch");
  const pair = ["688012", "002371"].map(code => etch.find(e => e.company.code === code));
  const comparison = compareTwo(...pair, "etch");
  assert.equal(comparison.gap, comparison.rows.reduce((total, row) => total + row.gap, 0));
  assert.ok(pair.every(e => e.scope.comparison?.metrics));

  const firstTwo = rankBoard("equipment", "cmp").slice(0, 2);
  assert.deepEqual(firstTwo.map(e => e.rank), [1, 1]);
  assert.equal(compareTwo(...firstTwo, "cmp").tied, true);

  const all = rankBoard("all-market");
  assert.equal(scoreScale, 1000);
  assert.ok(all.every(e => Number.isInteger(e.total) && e.total >= 0 && e.total <= 1000));
  assert.ok(new Set(all.slice(0, 40).map(e => e.total)).size >= 30, "1000 分制应有效拉开头部前 40 名分差");

  const cal = rankBoard("all-market", null, "relative");
  assert.equal(cal.length, all.length);
  assert.ok(cal.every(e => e.calibrated && Number.isInteger(e.total) && e.total >= 0 && e.total <= 1000));
  const top15Boards = new Set(cal.slice(0, 15).map(e => e.company.board));
  assert.ok(top15Boards.size >= 7, "跨行业校准前 15 名应覆盖至少 7 个不同细分行业");
});
