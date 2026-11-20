# M2 HTML 交互原型验收记录 · 2026-11-20

结论：**G2 原型范围自动签认通过，用户已追认默认值**。独立代码复核初轮 P0=5/P1=3；修复复核 P0=0/P1=0。后续 Ego Lite HTTP 疾病概要 P1–P9 为 9/9，负控 P3/P5/P8 变红。此结论只覆盖本仓合成原型，不代表真实患者、临床、SQLite 或 DSH Desktop 验收。

## 版本与入口

- 文件：`prototypes/v0.2/index.html`；SHA-256 `82fb5b12eb3651c5ec81231fb6014cb9c4a1ffdd862b4da8220516c160868cec`。
- 主交互脚本：`prototypes/v0.2/app.js`；SHA-256 `22f44e0fa70288d84f306d147cb54cac7195166c12a07f6b63a0123837849b9a`。
- 本地实测 URL：`http://127.0.0.1:8125/prototypes/v0.2/index.html`；HTTP 服务已在测试结束后关闭。打开文件本身也能显示合成首页。
- 页面版本：HTML title、顶栏和页脚均显示 `v0.1.0 · 原型`。文档合同 `INTERACTION-DESIGN v0.2`，未将产品包版本冒充原型版本。
- 参考基准：starter 的 `examples/disease-primer.html`、`assets/patterns/disease-primer.{js,css}`，以及本项目 `docs/INTERACTION-DESIGN.md`；无患者或临床人工确认。

## 可观察走查

| 项目 | 结果 | 证据与界限 |
| --- | --- | --- |
| 两套档案与空档案 | 通过 | A 2 条、B 13 条；新建临时档案 0 条且整页切换。刷新重置，未落库。 |
| 病情整理与检查 | 通过 | 手工新增 FVII:C 24 % 后报告表 1→2 行，趋势读到 24；新值方法/机构独立成组，未误连旧值。八类入口可见；八类各自保存未逐类测。 |
| 临床四段样片 | 通过（仅原型） | 建档确认事实 1、虚构样片 2/2 检索、匹配对照与收藏 1，拒收后收藏仍 1；真实快照 0、`saved_trial` 未落库。 |
| 一图秀 C1–C12 | 通过（12/12） | 数字见 `docs/ONE-CHART-SPEC.md`；390px 整页宽 390。 |
| 图点回源 | 通过 | 点 A 的 `a-l1` 打开原值 23 %/来源「合成报告 A」；关闭后焦点回 `a-l1`。 |
| 路由与深链接 | 通过 | `home`、`records`、`one-chart`、`clinical/{match,search,saved}`、`mind-burden`、`settings/{directory,privacy,clinical}` 共 10/10 刷新后能进入相应页。 |
| 目录原型守卫 | 通过（仅客户端） | Downloads、Downloads/.、Desktop/.、Windows AppData Temp、相对路径拒；正常患者子目录允许。尚无服务端复核或持久化。 |
| 疾病概要 | 通过 | 本仓 URL 的 `probe-disease-primer` 10/10；`--self-test` 三条断言变红，exit 1。双入口、四段、整页面板。 |
| AI 面板 | 通过（模拟） | 按钮可开合；带非私密摘要填草稿，私密项未带入，未自动发送；页面明示非 DSH 原生会话。 |

四张实渲截图：`docs/shots/factor-vii-v0.2-{home,flip,clinical,trend-390}.png`。其中翻面图在动画终态截图。独立复核只读代码，浏览器行为由主任务用 EgoLite 实测。对原型未覆盖的生产 API、真实目录与真实试验，状态均为待后续里程碑，不写通过。

## 修复痕迹与签认边界

初轮独立评审的五个 P0 为检查值不入趋势、临床样片检索收藏空壳、页面键不符、未知方法误连、图点无来源；均修复。次轮三个 P1 为目录规范化、数字键盘、C1–C12 证据未填；复核 8/8 路径样本、`inputmode=decimal`、12/12 文档记录后归零。用户明确人工确认 0；依据 `FULL-CYCLE-KICKOFF` 夜班模式仅自动签认并列入晨审追认，不视为用户或临床签字。
