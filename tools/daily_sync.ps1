# 一键刷新全库 338 家收盘行情、股息率、3 年水位与 4 年财报，跑发布校验、重建离线版并发布至 Netlify 公网
# 用法（建议在交易日 15:05 之后运行）：
#   powershell -ExecutionPolicy Bypass -File tools/daily_sync.ps1
#
# 如需在 Windows 注册每个交易日 15:35 自动运行的计划任务（可选，需在终端手动执行）：
#   schtasks /Create /SC WEEKLY /D MON,TUE,WED,THU,FRI /ST 15:35 /TN "AShareIndustryDailySync" /TR "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"D:\C盘迁移\UserFolders\Documents\a股排行\a-share-industry-strength\tools\daily_sync.ps1\"" /F

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "[1/4] 拉取全库 338 家收盘行情、股息率、3 年水位与 4 年年报/最新季报..." -ForegroundColor Cyan
py -3 tools/fetch_market_data.py

Write-Host "[2/4] 运行发布校验测试 (verify-release.mjs)..." -ForegroundColor Cyan
node --test tools/verify-release.mjs

Write-Host "[3/4] 重建单文件离线版 HTML..." -ForegroundColor Cyan
py -3 tools/build_offline.py

Write-Host "[4/4] 发布 dist/ 到 Netlify 公网 (ashare-industry-rank.netlify.app)..." -ForegroundColor Cyan
$env:CI = "true"
if (-not $env:NETLIFY_SITE_ID) {
    $env:NETLIFY_SITE_ID = "2c0e0095-6e32-4547-a7eb-63eb4c5f75b4"
}
netlify deploy --prod --dir=dist --no-build

Write-Host "完成！本地、离线单文件版与线上 Netlify 均已同步至最新收盘快照。" -ForegroundColor Green
