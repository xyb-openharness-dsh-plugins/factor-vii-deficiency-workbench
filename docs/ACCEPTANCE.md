# 验收记录

代码：`0.2.0-rc.2`，分支 `main`，实现与审查证据的本地提交依次为 `1dd4048`、`4819f84`、`69a5b4d`。
包：`@xyb-community/factor-vii-deficiency-workbench@0.2.0-rc.2`；`release/xyb-community-factor-vii-deficiency-workbench-0.2.0-rc.2.tgz`，46 文件，SHA-256 `a0b9f5e55a57f182aed28b6e1d040ebe908309dc012807595338cf633313923a`。
Desktop profile：`/Users/qinxiaoqiang/Library/Application Support/dsh-desktop/harness/profiles/web`。实际 profile 当前未登记、未安装本包；`check-profile --only factor-vii-deficiency` 为 `checked=0`。
隔离验证：`/Users/qinxiaoqiang/Downloads/factor-vii-profile-fixture`，同版 `pnpm add` 与 bundle 登记后 `check-profile` 为 `checked=1`、`1/1` 通过。此结果只证明 tgz 可装，不构成 Desktop 装机。
Agent 执行位置：本会话不是已验证在目标 DSH Desktop 内运行的原生会话。

| ID | 层级 | 操作和预期 | 真实结果 | 证据文件/命令 | 状态 |
| --- | --- | --- | --- | --- | --- |
| ACC-00 | 静态 | 家族一致性无 fail | 40/40，0 失败，0 待人工 | `npm run audit` exit 0 | 通过 |
| ACC-01 | 静态 | 语法/包合同/清单 | 全部通过 | `npm run check` exit 0 | 通过 |
| ACC-02 | 集成 | 目录、患者、八类记录、试验与迁移 | 19/19 内嵌；完整测试 23/23 | `npm run check`；`npm test` | 通过 API/测试 |
| ACC-03 | 包 | 从实际 tgz 安装，版本/hash 一致 | 隔离 fixture 1/1；实际 Desktop profile 未安装 | `check-profile` 两处结果；目标 `pnpm add` 被审批额度拒绝且未执行 | 隔离通过；目标未验证 |
| ACC-04 | UI | 已安装列表→左侧入口→业务页 | 未重开 Desktop，未观察 | 无 | 待人工 |
| ACC-05 | UI | 无会话可用，所选布局和原生会话 | 静态合同通过；真实点击未观察 | `check-agent-pane-contract` exit 0 | 待人工 |
| ACC-06 | UI | 一级/二级页与配置弹窗逐项对照 | 13/13 路由静态覆盖；真实逐页点击未观察 | `check-probe-coverage` | 待人工 |
| ACC-07 | UI | 窄容器/大字/翻面/趋势/键盘 | 断点与结构存在；GUI 未执行 | D2 二/三轮待人工项 | 待人工 |
| ACC-08 | 跨页 | 单一事实新增后各页一致 | API 回读与 parity 通过；真实 UI 联动未观察 | `write-api` 11/11 | 待人工 |
| ACC-09 | 文件 | 预览/解析/确认/导出真实格式/回顾 | 摘要导出与 revision API 通过；MinerU 未接入，文件 GUI 未测 | `write-api`；D3 记录 | 部分通过；解析未实现 |
| ACC-10 | 外部 | API/MCP/cron 实际链路与失败恢复 | 四个在线通道均 FAILED，未取得可查询记录 | `records=0/0 sourceStatuses=36` | 失败/未验证 |
| ACC-11 | UI | 版本与实际实现对应；关键流程和异常有预览 | 版本同源；rc.2 疾病概要已取得 1280/390px 截图 | Ego Lite P1–P9 9/9；截图见 `docs/shots/rc.2-*` | 部分通过；其余页面与宿主待人工 |
| ACC-12 | UI | 重启恢复记录；首页/详情/导出/Agent 一致 | SQLite 重开用例通过；Desktop 未重启 | `write-api` | 部分通过；实机未验证 |
| ACC-13 | 数据 | 纠正/删除后旧摘要失效，主体隔离 | revision、私密与跨主体反例通过 | `write-api`；`schema-isolation` | 通过 API/测试 |
| ACC-14 | 记忆 | 可选记忆服务离线仍可操作 | 未用可选记忆 | 不适用 | 不适用 |
| ACC-15 | 状态 | 目录/会话双状态独立 | 静态契约与 API 测试通过；实机状态未观察 | `check-data-dir`；`check-agent-pane-contract` | 待人工 |
| ACC-16 | UI | 快速切换丢弃旧状态；窄面板可读 | 静态设置存在；真实交互未测 | D2 三轮 | 待人工 |
| ACC-17 | UI | 主任务、设置展开、错误输入保护 | 静态结构存在；真实交互未测 | D2 三轮 | 待人工 |
| ACC-18 | 外部 | 来源/时效可追溯，冲突不冒充事实 | snapshot 与来源失败状态可见；当前无真实记录 | `check-trial-snapshot` | 部分通过；真实通道未验证 |
| ACC-19 | UI | 长列表标题/关闭可见、焦点恢复 | 源码存在；未实测 | D2 三轮 | 待人工 |
| ACC-20 | 设置 | 目录真实、取消无副作用、换目录保护旧库 | API 重开/失败保留通过；Desktop 选择器未点击 | `write-api` | 待人工 |
| ACC-21 | 安全 | 凭据无明文、未接服务不联网 | MinerU 未接入且 Token 禁用；无有效凭据 | 静态与 D3 | 通过静态 |
| ACC-22 | 临床 | 数据包与患者目录区分，时效/核验可见 | API 与页面分区存在；真实 UI 未测 | `check-trial-chain` | 待人工 |
| ACC-23 | 设置 | 草稿保存/取消/失败与键盘 | 静态存在；实机未测 | D2 三轮 | 待人工 |
| ACC-24 | 发布 | 安装/推送/Release/PR 分别记录 | 隔离安装完成；目标安装、tag、Release、PR 未执行 | 本报告 | 未完成 |
| ACC-25 | 市场 | 安装来源与条目一致 | 未提交市场 | 不适用 | 不适用 |
| ACC-26 | 包 | 版本、客户端、装机副本、hash 一致 | tgz 版本与 hash 已核；目标装机副本不存在 | `npm pack`；`check-profile` | 部分通过 |
| ACC-27 | 市场 | PR URL、检查、合并、可见、可装 | 未创建 PR | 不适用 | 不适用 |
| ACC-28 | Agent | 顶栏入口、首次创建/复用归属会话 | 静态合同与隔离副本计数通过；实机点击未观察 | `check-agent-pane-contract`；fixture `newSession=1/subscribe=3` | 待人工 |
| ACC-29 | Agent | 收起后重开同一会话、表单与滚动保留 | 未观察 | 无 | 待人工 |
| ACC-30 | Agent | 面板宽度约束和键盘可达 | 25–45% 静态来源存在；真实行为未观察 | D2 三轮 | 待人工 |
| ACC-31 | Agent | 开合、窄窗、重启偏好 | 未观察 | 无 | 待人工 |

## 限制与下一步

- 目标 DSH Desktop 的 `profiles/web` 安装命令因自动审批器返回 `Your workspace is out of credits` 而未执行；目标 profile 仍为 85 个 bundles，本包未登记。
- 用户自行退出并重开 Desktop 后，需先完成目标安装与 bundle 登记，再点击「AI 对话」「配置目录」「新建我的档案」。
- 疾病概要已由 Ego Lite 在本仓 `http://127.0.0.1:8124/prototypes/v0.2/index.html` 直接验证 P1–P9 9/9，负控在 P3/P5/P8 变红，并取得 1280/390px rc.2 截图。仓库官方 `probe-disease-primer.mjs` 进程受沙箱本地端口与 Chrome 启动路径限制，尚未在当前环境独立跑通；Desktop 宿主加载仍未验证。
- 临床试验四通道为 `FAILED`，不是“查过”，也不代表没有研究。
