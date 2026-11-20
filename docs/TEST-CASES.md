# 测试用例（TEST-CASES，2 个）

规则：M9 收口前选最高价值的两个核心场景。现实结果只引用本轮真实命令输出；浏览器 GUI 受限的项目不在这里猜“通过”。

## 用例 1：新建患者、八类记录、更正历史与重开回读

- **场景与前置**：首次启动没有患者资料目录；开发者使用临时目录验证合成档案与真实自建档案并存。
- **操作步骤**：
  1. `POST /subjects` 新建档案，断言 `is_demo=0`。
  2. 依次写入 `bleed / lab / treatment / question / hospital / report / doc / mind` 八类记录。
  3. 更正一条报告并读取 `record_revision` 的旧版/新版。
  4. 关闭并重新打开 `Workbench`，回读新建档案与八条记录。
- **应该（预期）**：新建档案与两套合成示例共存；八类均命中 SQLite API；更正生成 v2 且旧版原文不丢；重开后 8 条仍在、检查原值可回读。
- **现实（实测）**：`node --test test/write-api.test.mjs` 通过；“demo and generated profiles coexist”“record corrections create a new revision”“HTTP API rejects malformed JSON and persists a new subject”均通过。HTTP revision 顺序为 `[2,1]`，旧版 `旧版原文`、新版 `新版原文` 均可读。
- **判定**：一致。
- **返工决定**：不需要。

## 用例 2：在线通道失败不覆盖本机快照，疾病字段未确认不排名

- **场景与前置**：M4 快照的四受众通道终态为 `FAILED`；运行环境未配置 `UNIFIED_TRIAL_CLI`。
- **操作步骤**：
  1. 调用 `queryLiveTrials(..., { env: {} })`。
  2. 用两条本地合成行调用 `searchTrialRows`，只让其中一条命中关键词。
  3. 分别用“疾病字段已确认但无来源日期”和“已确认且有来源日期”的档案执行匹配纯函数。
  4. 注入损坏 manifest、损坏 JSONL 和 manifest/JSONL 计数不一致。
- **应该（预期）**：在线四条通道分别返回 `FAILED` 且 `attempted=false`；本地命中行仍返回；无来源日期时整页不排名且百分数为空；损坏快照返回可读错误，不静默变成 0 条。
- **现实（实测）**：`node --test test/trial-line.test.mjs` 三组全过。在线状态为四个 `FAILED`、本地命中保留 1 条；`rankingBlocked=true / pct=null`；manifest、JSONL、计数不一致均分别抛错。
- **判定**：一致。
- **返工决定**：不需要。
