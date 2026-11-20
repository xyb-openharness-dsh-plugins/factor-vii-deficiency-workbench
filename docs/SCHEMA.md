# Factor VII 工作台数据合同

状态：M5 增量迁移；G3 用户已追认，范围仍限 schema 合同与脚本可验证的数据约束。正式迁移为 [schema/0001_initial.sql](../schema/0001_initial.sql) 与 [schema/0002_record_and_trial_state.sql](../schema/0002_record_and_trial_state.sql)，冻结合同见 [schema/freeze-contract.md](../schema/freeze-contract.md)。

## 数据主体

- `subjects` 是档案边界，稳定主键为 `profile_key`；`is_demo=1` 只表示合成示例，新建患者必须写 `is_demo=0`。
- `patient_record` 的八个 `kind` 是 `bleed`、`lab`、`treatment`、`question`、`hospital`、`report`、`doc`、`mind`。事实原文、来源、时间、确认状态和私密状态留在主记录，页面不把读到的事实改写成风险或建议。
- `source_document`、`record_revision`、`agent_draft`、`saved_trial`、`care_contact`、`reminder` 分别保存来源、修订快照、草稿、真实登记收藏、联系人与提醒。
- 专属表 `bleed_event`、`treatment_fact`、`mind_impact` 与对应主记录一对一；`metric_point` 必须绑定 `lab`。触发器同时校验 kind 与私密状态。
- `profile_fact` 保存患者已确认并有来源的建档字段；`subjects.action_plan` 是兼容占位且只允许 `NULL`，书面医生计划走带来源的 `doc`。

## 冻结形态

| 项目 | 当前值 |
| --- | --- |
| 迁移 | `0001_initial.sql` + `0002_record_and_trial_state.sql` |
| `PRAGMA user_version` | 2 |
| 表数 | 19 |
| 列数 | 156 |
| SHA-256 | 0001 `ea765708719ace3e7c0ee19e8a8024fcad44671b47144363a7f6242c74eb0e81`；0002 `a23b3585f4e264cc58c606dac137fae0475003b07fae58dc32b82a59e09fa709` |
| 个人记录表带 `is_private` | 15/15 |
| 判读类列 | 0 |

冻结后不改历史迁移。新增字段、状态或关系必须追加连续编号迁移，先备份旧库，在事务中执行并核对 `user_version`；失败恢复旧库，不通过清库或改写历史哈希兼容。

## 隔离与隐私

带 `profile_key` 的外键使用复合约束，阻止记录、来源、提醒和导入候选跨档案引用。`patient_record.is_private` 是当前私密状态；专属表列由触发器同步，`record_revision` 保留每次修订时的私密快照。看板、摘要导出和 AI 上下文默认排除私密记录；本档案记录页仍允许患者查看自己的私密内容。

`NULL` 表示未知，不用空串冒充缺测。日期保存为 ISO 文本，排序使用 `occurred_on, created_on, record_id`，缺日期时有稳定回退顺序。外部文件只存相对路径和 SHA-256，读取时再次校验患者根目录边界。

## API 读写入边界

以下为实现合同；M3 只证明 schema、约束与测试，不代表生产 API 已接通。

- `POST /api/factor-vii-deficiency/subjects` 创建空患者档案并写 `is_demo=0`；`GET` 返回可切换档案。合成档案不得覆盖真实档案。
- `GET/POST /api/factor-vii-deficiency/subjects/:profile_key/records` 按档案读写八个 kind。主记录、专属事实与修订快照在同一事务提交；跨档案路径返回拒绝，幂等键或 revision 冲突返回 409。
- `GET/PUT /api/factor-vii-deficiency/settings/directory` 保存目录指针；服务端复核绝对路径并拒绝主目录、桌面、下载根与 tmp。切换目录不迁移或删除旧目录。
- `GET/POST/DELETE /api/factor-vii-deficiency/subjects/:profile_key/saved-trials` 只收藏真实快照中的登记 ID，按档案隔离；拒收候选不调用收藏写入。
- `agent_draft` 同时记录档案、工作区和会话；会话或草稿不能跨档案复用。

## 测试与证据

- `node scripts/check-schema.mjs . --json`：19 表、156 列、C1–C7 全绿。
- `node scripts/check-schema.mjs . --self-test`：注入 `risk_level`，C5 失败并以 1 退出。
- `node scripts/check-schema-words.mjs .`：判读词 0 命中，冻结合同哈希一致。
- `node --test test/schema-isolation.test.mjs`：2/2 通过，覆盖跨档案引用、私密镜像和无来源计划。

真实事务、幂等、旧库升级与恢复在 M5 单独验收；没有运行证据时保持未验证。
