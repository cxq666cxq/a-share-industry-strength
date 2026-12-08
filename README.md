# A 股产业实力榜（A-Share Industry Strength Workbench）

> 线上地址：https://ashare-industry-rank.netlify.app/  
> 纯静态零后端架构（Vanilla HTML / CSS / ES Module JS），支持 **一键打包单文件离线版** 与 **交易日自动同步行情财报**。

---

## 一、覆盖范围（v1.0 封版：338 家核心龙头 · 6 大宏观引擎 · 34 个细分赛道）

当前共收录 **338 个唯一 A 股证券代码**（全市场总榜 **335 家**，另有精测电子、芯源微、先导基电 3 家作为设备细分赛道专用样本），全部基于官方 **2025 年年度报告 PDF 原页**核验并附精确 `#page=N` 溯源链接：

- **硬科技与 TMT（116 家 · 13 板块）**：半导体总榜 57 家（设备/材料/算力/存储/模拟功率/代工/封测）、光通信 21 家、高端 PCB 6 家、数据中心服务器 6 家、电信运营商与 AI 软件 10 家、消费电子与光电安防 10 家、传媒游戏与数字营销 6 家。
- **高端制造出海（61 家 · 5 板块）**：汽车整车与智能驾驶 18 家、国防军工与航空航天 11 家、工程机械与轨交装备 10 家、电力电网与储能 12 家、机器人与自动化 10 家。
- **大消费内需与出海（72 家 · 8 板块）**：白酒 10 家、饮料乳品与啤酒 9 家、食品调味与零食 10 家、家电与消费出海 10 家、家居轻工与纺服 9 家、美妆医美与宠物 8 家、黄金珠宝与零售 8 家、农牧与出行文旅 8 家。
- **大金融压舱石（30 家 · 3 板块）**：银行 14 家、券商与金融科技 11 家、保险 5 家（附 PB-ROE、净息差 NIM、不良率、拨备、净资本、NBV/EV/COR 等金融原生指标卡）。
- **顺周期与资源基建（46 家 · 4 板块）**：化工与新材料 16 家、建材与基建央企 9 家、交运物流与公用红利 11 家、红利与资源周期 10 家。
- **医药与高端器械（10 家 · 3 细分赛道）**：CXO、创新药与高端医疗器械。

---

## 二、核心功能一览

1. **A 股宏观全景驾驶舱（`#macro`）**：6 大宏观引擎对比、34 个细分板块「景气度 × 回撤/估值」交互气泡图、可排序热力矩阵与全市场「退潮淘金池」。
2. **九套交互式产业链全景图**：半导体、光通信、高端制造、顺周期传导、电力储能、机器人、医药器械、大消费、大金融，支持视角聚焦、龙头直达年报与上下游串查。
3. **1,000 分制双口径评分**：
   - **综合榜（1,000 分）**：技术/品牌壁垒/牌照风控 **400 分**、量产/渠道/资本回报 **350 分**、经营质量 **250 分**（规模 100＋盈利 100＋现金流 50 连续曲线精细打分）。
   - **跨行业校准模式**：总榜与筛子支持一键切换「绝对分 / 跨行业校准（45% 绝对经营分＋55% 板块内相对位次）」，消除银行与制造业净利率天然形态差异。
4. **4 年财报趋势 SVG 图＋近 3 年股价水位温度计＋TTM 股息率**：
   - 公司详情页自带 2022–2025 四年营收/净利分组柱状图（含 CAGR）与毛利率/加权 ROE 双折线图，叠加近 3 年前复权周 K 水位温度计（0%–100%）与实时 TTM 股息率。
5. **多因子选股筛子（`#screener`）**：内置 6 大一键策略模板（含 `退潮淘金`、`GARP`、`高股息低位红利`、`低估红利压舱`、`高增景气黑马`），自由组合 10 项因子与 6 大引擎，支持勾选任意 2 家自由 PK 与导出 Markdown。
6. **个人自选与研究库（`#watchlist`）**：本机 `localStorage` 自动保存自选标星与跟踪笔记，支持一键复制单股/PK/整套复盘 Markdown 简报，及 JSON 备份导入导出。

---

## 三、项目结构

| 路径 | 用途 |
| :--- | :--- |
| `dist/index.html`、`dist/styles.css` | 页面入口与响应式样式（禁止在 CSS 中使用 `url(` 以保证离线打包） |
| `dist/app.js` | 驾驶舱、多因子筛子、自选研究库、SVG 趋势图与全站交互逻辑 |
| `dist/companies.js` | 338 家公司、34 个细分板块、2025 年报 PDF 原页证据与财务数据 |
| `dist/ranking.js` | 1,000 分制连续打分、跨行业校准、排序与自由 PK 分差引擎 |
| `dist/chain-map.js` | 九套产业链全景图节点、流向与交互挂载 |
| `dist/market-data.js` | 全库 338 家收盘行情、TTM 股息率、52 周/3 年水位、最新季报与 4 年年报序列 |
| `offline/A股产业实力榜_离线版.html` | 单文件离线版，双击即可离线打开（PDF 原页外链需联网） |
| `tools/fetch_market_data.py` | 跨年自适应行情与财报同步脚本（自动滚动季报期与 4 年年报历史） |
| `tools/build_offline.py` | 将 `dist/` 编译合并为单文件离线 HTML |
| `tools/verify-release.mjs` | 自动化发布校验（代码唯一性、流程图节点、回撤与 3 年水位数学自洽、1000 分制） |
| `tools/audit_pack.py` | 通用年报 JSON 批次与原 PDF 核验工具（用于次年年报换届或扩库） |
| `tools/daily_sync.ps1` | Windows 一键收盘同步脚本（拉数→校验→重打包离线版→发版 Netlify） |
| `.github/workflows/daily-market-sync.yml` | GitHub Actions 交易日 15:35 全自动刷新并发布 Netlify 工作流 |

---

## 四、本地运行与长期维护指南

### 1. 本地预览与测试
```powershell
# 启动本地无缓存预览服务，访问 http://localhost:8000
py -3 -m http.server 8000 --directory dist

# 改完源码或行情后，跑全量校验并重建离线单文件
node --test tools/verify-release.mjs
py -3 tools/build_offline.py
```

### 2. 开启 GitHub 永久备份＋交易日全自动更新（3 步）
1. **推送到 GitHub**：在 GitHub 新建空仓库（私有/公开均可），在本项目根目录执行：
   ```powershell
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main --tags
   ```
2. **配置 Netlify 自动发版密钥**：打开 GitHub 仓库 `Settings → Secrets and variables → Actions → New repository secret`，添加两项：
   - `NETLIFY_SITE_ID`：`2c0e0095-6e32-4547-a7eb-63eb4c5f75b4`
   - `NETLIFY_AUTH_TOKEN`：在 Netlify 后台 `User settings → Applications → Personal access tokens` 生成一个 Token 填入。
3. **验证自动流水线**：在 GitHub 仓库 `Actions → Daily A-Share Market & Earnings Sync` 点一次 **Run workflow** 测试；此后每个交易日北京时间 15:35 将自动拉取最新收盘数据、校验通过后更新仓内快照并发布线上（若接口异常，测试会直接阻断部署以保护线上版本）。

### 3. 日 / 季 / 年极简维护节奏
- **每日（0 分钟）**：GitHub Actions 自动刷盘；也可在本机随时执行 `powershell -ExecutionPolicy Bypass -File tools/daily_sync.ps1`。
- **每季度财报季（4/8/10 月底，5 分钟）**：`fetch_market_data.py` 已内置「新财报期披露覆盖 ≥ 50% 自动滚动切换」，季报与 4 年年报历史均跨年免改代码；顺手在 `#watchlist` 点一次「导出 JSON」备份个人笔记即可。
- **每年 5 月初（年报季收官，一年一次）**：用 `tools/audit_pack.py` 校验新一年年报数据并滚动更新 `dist/companies.js`，打一个新 Git Tag（如 `v2.0-2026-ar`）。
