# D3 验收自修记录 · 0.2.0-rc.2

对象：`prototypes/v0.2`、`public/`、`dsh/`。审查日期：2026-11-20。四态仅使用通过 / 失败 / 跳过 / 待人工。

## 本轮命中并修复

| 类别 | 检查发现 | 修复 | 回归证据 |
| --- | --- | --- | --- |
| 临床检索 | `data-filter-sort` 未接 change 事件；在线结果被写进本地数组 | 补齐排序状态；API 同时返回 `local` 与 `online`，前端分栏保存 | `test/trial-line.test.mjs` 6/6；`npm run check` |
| 试验快照 | manifest/JSONL 读取失败可退成空数组 | 读取失败返回 503；manifest 与 JSONL 计数不一致也返回 503 | corrupt manifest / JSONL / mismatch 三个反例 |
| 试验匹配 | 疾病字段有文本但缺来源日期仍可能排名 | 纯函数硬性 `rankingBlocked`，百分数返回 `—` | 单测断言 `pct=null` 与“整页不排名” |
| 版本历史 | `record_revision` 有写入，但前端只显示当前记录 | 新增 `GET .../records/:id/revisions` 前端读取，展示全部版本；离线明确降级 | HTTP API 与 `listRecordRevisions` 均断言 `[2,1]` |
| 设置工作区 | 原件/派生显示记录条数，数据库依赖目录信息 | 三块均显示实际目录/数据库字节；未接服务明确显示未知 | `npm run check`；设置三 tab 探针断言已写入 |
| 首页视觉 | H1 最小字号 26px、状态字 19px、行动带缺样式、声明条只有单端 | H1 ≥28px、状态字 34–44px、暖底行动带、双端声明和家族脚注 | `probe-factor-vii-deficiency-m2` 已加运行时断言；本轮 GUI 未执行 |
| 一图秀 rail | 指标未分组 | 按检验类别生成 `rail-group`，每项带色点、最近值、上限 4 | `npm run check` 的 rail 结构与源码断言已接入；GUI 未执行 |

## DP 疾病概要

- **通过（Ego Lite HTTP 复验）**：Ego Lite task space `6` 打开 `http://127.0.0.1:8124/prototypes/v0.2/index.html`，P1–P9 为 9/9。双入口、四段顺序、每段来源、整页面板、独立返回/关闭、浏览器 Back/Esc 一层、焦点与滚动恢复、1280/900/390px 均通过。证据见 `docs/ego-primer-http-result.json` 与 rc.2 截图。
- **负控通过**：在相同 HTTP 页面注入非全屏面板、移除返回按钮、加入“有望/未来可期”，P3/P5/P8 分别变红。证据见 `docs/ego-primer-selftest-http.json`。
- **证据边界**：这是 Ego Lite 对探针逻辑的页面复现。仓库官方 `scripts/probe-disease-primer.mjs` 进程受沙箱本地端口和 Chrome 启动路径限制，当前尚未独立跑通；不能把页面 9/9 扩写成探针包装层或 Desktop 宿主加载通过。

## A 设置与弹层

- **通过（静态）**：设置不占一级导航；顶栏入口打开同一三 tab 弹层；tab 使用 `role=tab` 与 `aria-selected`。
- **通过（静态）**：工作区目录文案含主目录、桌面、下载根、tmp；MinerU 未接入明确“勾选与保存不联网”；临床 tab 与临床页共享 manifest。
- **待人工**：无浏览器实测时，tab 切换后状态保持和弹层焦点恢复无法由 Node 检查器代替。

## B 功能线完整性

- **通过（静态）**：`check-probe-coverage` 解析 13 个叶子路由，探针文件覆盖 13/13。
- **通过（静态）**：每路由均有渲染函数或明确空态 CTA；临床为一级菜单。
- **未验证**：逐屏内容长度与空态截图因浏览器启动受阻，不写通过。

## C 试验匹配红线

- **通过**：`node scripts/check-trial-matching.mjs .` exit 0，扫描 20 个 JS 文件；三态、无判读列、未核实/快照提示、靶点不进分母均通过。
- **通过**：`node scripts/check-trial-matching.mjs . --self-test` exit 0，10/10 条反例都能报 FAIL。
- **通过**：四通道无 CLI 时全部 `FAILED/attempted=false`；本地命中保留；疾病字段无来源日期时 `pct=null`。
- **未验证**：临床检索与匹配卡在浏览器中的 computed layout 未取得本轮截图。

## D 指标卡与一图秀

- **通过（静态）**：指标卡使用固定高度和 `preserve-3d`；JS 同步 `aria-pressed` 与 card class；SVG 根节点带 `class=chart`；空窗口、单点不连线、事件泳道独立。
- **通过（静态）**：rail 为 238px 左栏、≤900px 折单列；指标按类别分组、最多 4 条、含最近值。
- **未验证**：本轮没有执行翻转过渡后的 computed transform 与三档截图的浏览器断言。

## E 录入窗口

- **通过（API/测试）**：八类记录 API 可写；检查原值保存日期、数值、单位、方法、机构与来源；报告更正保留旧版；多医院是独立 `hospital` 记录。
- **通过（静态）**：主入口“＋ 添加记录”；有保存并继续、保存并关闭、取消三个动作；检查原值为数字键盘。
- **未验证**：连续录入时的浏览器焦点与弹层状态未取得本轮实测。

## F 数据层与安装

- **通过**：schema 19 表/156 列（含 0002），判读列 0，迁移哈希 2/2 与冻结合同一致。
- **通过**：`npm run check` exit 0（19/19 内嵌测试）；`npm test` 23/23；`npm run audit` 40/40。
- **包核验通过**：rc.2 共 46 文件，含 `dsh/`、`lib/`、`public/`、`schema/`、`demo/`；包内 33 个文本文件未替换占位符为 0；SHA-256 见晨审报告。
- **隔离安装通过**：Downloads 下 fixture 用同版 tgz 安装并登记 bundle；`check-profile --only factor-vii-deficiency` 为 `checked=1`、1/1 通过。
- **实际安装未验证**：目标 `profiles/web` 的 pnpm add 被自动审批器以 `workspace out of credits` 拒绝，动作未执行；目标 profile 仍 85 bundles，缺少本包 dependency 和 bundle，`check-profile` 为 `checked=0`。未重启用户 Desktop。

## 本轮数量

- D3 初轮命中并修复 7 类；D2 三轮又关闭 9 个清单项（A1、B2、C3、D2、E3、E4、E6、G3、I2），其中 E4 用两轮把 `Number(null)` 修正为纯函数“未提供”。D2 最终为 35 通过 / 0 失败 / 0 跳过 / 21 待人工，P0=0。
- 每次修复后重跑 D1：`npm run check` 19/19 内嵌测试，`npm test` 23/23，`npm run audit` 40/40。
- 通过：静态/API/测试、tgz、隔离装机、疾病概要 Ego Lite HTTP 9/9 与 P3/P5/P8 负控；失败：无已复现且未修的代码门禁；跳过：无；待人工/未验证：其余业务页浏览器交互、官方探针包装层、实际 Desktop 安装与三条关键入口、重启回显。
