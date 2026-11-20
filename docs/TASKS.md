# 实施任务与当前交接

规格版本：SPEC v0.2；当前分支 `main`，本地实现提交 `1dd4048`；候选包 `0.2.0-rc.2`。

| ID | 业务单元 | 前置依赖 | 拥有文件/模块 | 实现/检查要求 | 证据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| T01 | 接入基线 | BRIEF/SPEC | package/patch/entry | DSH 包可加载，business-first + customFrame | `npm run check` 的 package/host/smoke 子检查 | 通过静态；Desktop 加载待 D4/M6 |
| T02 | 数据/API | T01 + 合同 | dsh/store/routes/workbench；schema | 目录真选与持久化；新建档案、八类记录、更正历史写 SQLite | check-data-dir、check-patient-create、write-api 11/11 | 通过 API/测试；真实目录选择待人工 |
| T03 | 共享 UI | 原型冻结/API合同 | prototypes/v0.2、public | 翻面/图表/弹窗/状态/三断点 | ui-parity、page route coverage、static probes | 通过静态；GUI 视觉待人工 |
| T04 | 完整业务线 | T02/T03 | 13 个叶子路由 | 每条路由渲染且空态有入口；八类录入与临床四段 | check-probe-coverage 13/13；check-trial-chain | 通过静态/API；点击回归待人工 |
| T05 | 跨页/安装验收 | T04 | 验收、打包、profile 扫描 | D1–D4、实机 V3、四态记录 | D1–D3 全绿；rc.2 打包与隔离 profile 1/1；实际安装被额度审批阻断 | D4 部分完成；实机待人工 |
| T06 | 发布与回填草稿 | T05 | docs/release-draft | 只备 Release 与 BACKLOG PR 草稿 | M7-M8-草稿.md | 已备稿，不发布 |
| T07 | 原生 Agent 面板 | 目标 Desktop 合同 | src/client.js、lib/client.js | ownsSession、newSession、Panel 体内订阅、取消/失败提示、草稿不自动发送 | check-agent-pane-contract 与 --self-test；profile 扫描待 D4 | 通过静态；实机点击待 V3 |
| T08 | 脚手架回流 | M5–M9 经验 | starter docs/LESSONS、CHANGELOG、checker | 七条夜测教训与可执行反例 | starter check/test | 通过 |

当前失败：无已复现的代码门禁失败；D2 三轮已收口为 P0=0，D4 实际 Desktop 安装受审批额度阻断。

未验证：Desktop 重开后的工作台加载、AI 对话创建/取消/复用、目录选择器、新建档案与三种录入动作、当前 rc.2 GUI 截图、正式 HTTP primer 探针、四个在线试验通道。

下一步具体动作：装入实际 `profiles/web` 并运行 `check-profile.mjs --only factor-vii-deficiency`；由用户退出重开 Desktop 后执行 V3；补正式 HTTP primer 与 GUI 证据。

用户已授权的边界：独立完成 M0–M9、安装本机 profile、不自行重启 Desktop、不创建 tag/Release/回填 PR。
