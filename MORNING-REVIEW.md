# 晨审报告 · 先天性凝血因子Ⅶ缺乏症工作台

## 1. 一句话结论

M0–M5、M9、D1、D2、D3 与 rc.2 打包已完成并形成本地证据提交；D2 三轮后为 35 通过 / 0 失败 / 0 跳过 / 21 待人工、P0=0。疾病概要随后经 Ego Lite 在本仓 HTTP 原型上以 9/9 通过，并取得 P3/P5/P8 负控。D4 实际 Desktop profile 安装仍被额度审批拒绝，目标装机与 M6 实机验收未完成，因此本台不能宣称装机通过。

## 2. 原型审查入口

- 本仓原型：`prototypes/v0.2/index.html`。疾病概要正式命令：`node scripts/probe-disease-primer.mjs --url http://127.0.0.1:<端口>/prototypes/v0.2/index.html`。
- Ego Lite 已用临时 HTTP listener 打开 `http://127.0.0.1:8124/prototypes/v0.2/index.html`，task space `6` 复现 P1–P9 得 9/9；1280/900/390px 均通过。证据为 `docs/ego-primer-http-result.json` 与 `docs/EGO-PRIMER-VERIFICATION.md`。
- 上述是 Ego Lite 对探针逻辑的 HTTP 页面复现。仓库官方探针进程受沙箱本地端口和 Chrome 启动路径限制，当前尚未独立跑通；两者不能混写。rc.2 截图已取得：`docs/shots/rc.2-disease-primer-http-1280.png`、`-390.png`、`rc.2-disease-primer.png`；旧 `legacy-v0.1-*` 仍只作历史线索。
- 静态路由覆盖 13/13；D2 三轮的 21 个待人工项集中在真实点击、焦点、窄窗、三 tab、录入提交、AI 面板与 Desktop 加载。

## 3. 闸口签认清单

| 闸口 | 自动结论 | 边界 |
| --- | --- | --- |
| G1 | 自动签认通过，用户已追认 | 只限文档方向、来源分级和已声明缺口 |
| G2 | 自动签认通过，用户已追认 | 只限合成原型与代码结构，不代表真实患者或临床审核 |
| G3 | 自动签认通过，用户已追认 | 只限 schema 合同和自动反例；不是独立临床复核 |
| V1 | 未签认 | API/静态证据存在，Desktop 未加载 |
| V2 | 未签认 | tgz 与隔离 profile 通过，实际 profile 未安装 |
| V3 | 未签认 | 用户未重开 Desktop，三条关键入口未实机点击 |

用户已追认 G1/G2/G3 与 `docs/DEV-REQUIREMENTS-2026-11-20.md` §五默认值。患者访谈 0、临床审核 0；维护者是否追认 BACKLOG 的 T2 独立建仓范围仍未确认。

## 4. 待用户决策项

1. 补充自动审批额度或人工安装 rc.2 到实际 `profiles/web`；当前审批拒绝原文为 `Your workspace is out of credits`，命令未执行。
2. 安装并登记后，由用户退出重开 Desktop，再实机验证「AI 对话」「配置目录」「新建我的档案」及出错误/取消路径。
3. M7 tag/Release 与 M8 BACKLOG PR 是否解除冻结；本轮继续只备草稿。

## 5. 消耗

按用户明确要求忽略时间与模型限制。客户端未提供本轮准确时长和 token 消耗，故不填推测数字；实际模型型号未由客户端接口返回，不声称使用用户列出的免费模型。

## 6. 未验证与异常

- 目标安装：目标 profile 仍为 85 个 bundles，本包 dependency=false、bundle=false，装机副本 absent；`check-profile --only factor-vii-deficiency` 为 `checked=0`，不能当通过。
- 隔离安装：`/Users/qinxiaoqiang/Downloads/factor-vii-profile-fixture` 用同一 rc.2 tgz 安装并登记 bundle，`check-profile` 为 `checked=1`、`1/1` 通过，版本 `0.2.0-rc.2`，界面 `public/`。这只证明包内容可安装。
- Desktop：未自行关闭或重启。目标 profile 尚未安装本包，工作台列表、原生 AI conversation、目录选择器、新建档案、重启持久化和 session id 复用均未验证。
- GUI：疾病概要已由 Ego Lite 在本仓 HTTP 原型上验证 9/9，负控在 P3/P5/P8 变红；其余业务页真实点击、Desktop 宿主加载与原生 AI 面板仍待人工。仓库官方疾病概要探针进程尚未在当前受限环境独立跑通。
- 外部通道：当前快照 `records=0/0`、`sourceStatuses=36`；`chinadrugtrials`、`ctv`、`ictrp`、`chictr_online` 均 `FAILED`，`queriedCalls=0`。FAILED 不算查过，相关 0 不等于没有研究。
- 产物：rc.2 共 46 文件，SHA-256 `a0b9f5e55a57f182aed28b6e1d040ebe908309dc012807595338cf633313923a`；`lib/client.js` 裸占位符 0，服务端动态替换 `public/index.html` 的版本/构建日期令牌不作为未替换构建失败。旧 rc.1 tgz 仍在 `release/`，不得当成本候选附件。
