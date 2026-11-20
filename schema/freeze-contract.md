# Factor VII 工作台 SQLite 冻结合同 · M3

| 迁移 | SHA-256 | user_version | 表数 |
| --- | --- | ---: | ---: |
| `0001_initial.sql` | `ea765708719ace3e7c0ee19e8a8024fcad44671b47144363a7f6242c74eb0e81` | 1 | 19 |
| `0002_record_and_trial_state.sql` | `a23b3585f4e264cc58c606dac137fae0475003b07fae58dc32b82a59e09fa709` | 2 | 19 |

冻结后不改历史迁移。后续真实语义变更用 `0002_*.sql` 连续递增，并记录各自 SHA-256。升级时先对旧库做一致性备份，在事务中运行迁移并校验 `PRAGMA user_version`；失败恢复旧库，不清库。

## 表分组与语义

- 档案 2：`subjects`（稳定 `profile_key`，`is_demo` 与真实档案隔离）、`app_setting`（配置根下的 `settings.sqlite` 保存当前患者资料目录指针）。用户所选资料目录的 `patient.sqlite` 保存患者事实；配置根不可自动搬迁或删除旧目录。
- 指标 3：`metric_definition`、`metric_point`、`metric_reference`。`metric_point.raw_value` 保留原文，`value_num` 只给纯数值；单位、方法、机构、日期精度缺一时不跨组连线。`metric_reference` 是资料来源，不是患者范围判读。
- 通用 7：`patient_record`、`record_revision`、`source_document`、`saved_trial`、`agent_draft`、`care_contact`、`reminder`。八个 `kind` 共用事实主表；私密状态在每次修订快照保留。`saved_trial` 只引用真实登记 ID 与快照，不为虚构示例落正式收藏。
- 病种专属 4：`bleed_event`、`treatment_fact`、`mind_impact`、`profile_fact`；前三者一对一引用 `patient_record`，只保留患者事实与原文。已确认建档字段逐项放在 `profile_fact`，带来源日期与私密标记，不推断严重程度或疗效。书面医生计划只走 `doc` 记录；`subjects.action_plan` 为旧接口占位且约束为 `NULL`。
- 导入 3：`import_batch`、`import_candidate`、`import_field_map`。候选接受前不写患者事实；拒收只改变候选状态，零患者记录副作用。

共 19 张表、156 列。页面路由、Tab、卡片翻面、临床匹配百分数、风险/诊断/疗效等派生判断不入持久化列。患者记录按 `profile_key` 过滤；带档案键的外键使用复合约束，不能引用其他档案的记录、来源或导入批次。`patient_record.is_private` 是当前私密事实；专属表私密列由触发器同步，修订快照保留其历史私密状态。看板、导出和 AI 上下文只收 `is_private=0 AND is_confirmed=1`；用户在本档案记录页仍可查看自己的私密或未确认记录。`NULL` 表示未知，不以空串充当缺测。日期为 ISO 文本，`occurred_on` 可空，排序用 `occurred_on,created_on,record_id` 稳定回退。外部资料只存相对路径与 SHA-256，读文件时再做根目录边界校验。草稿有档案键和宿主会话键，不能跨档案复用。`saved_trial.follow_state` 只表达用户的跟踪状态（仅收藏/在跟/准备问/已归档），不是登记状态或入组判断；`care_contact` 的修订号与更新时间在同表记录。

## API 与变更场景

- `POST /api/factor-vii-deficiency/subjects`：创建 `is_demo=0` 的空档案，返回当前档案；demo 种子若导入，必须明确写 `is_demo=1`，不得覆盖已存在真实档案。
- `GET /api/factor-vii-deficiency/subjects`：列档案；`GET/POST /api/factor-vii-deficiency/subjects/:profile_key/records`：按档案读写八个 kind。创建记录及专属表、`record_revision` 在一事务内；幂等键与 revision 冲突分别报 409，不用客户端数组代替数据库。
- `GET/PUT /api/factor-vii-deficiency/settings/directory`：配置根持久化；客户端选目录后服务端二次判绝对路径、主目录、桌面、下载根与 tmp；切换不移动或删除旧库。
- `GET/POST/DELETE /api/factor-vii-deficiency/subjects/:profile_key/saved-trials`：仅真实候选登记 ID，按档案隔离；取消候选写入不调用此 API。
- `PATCH /api/factor-vii-deficiency/subjects/:profile_key/records/:record_id`：正文更正追加 `record_revision`，demo 档案拒绝修改。
- `PATCH /api/factor-vii-deficiency/subjects/:profile_key/saved-trials/:registry/:registry_id`：更新用户跟踪状态，不改登记事实。
- `GET /api/factor-vii-deficiency/subjects/:profile_key/export`：生成复诊 Markdown；只含已确认且非私密事实，并报告排除数量。
- 新增普通指标：插入 `metric_definition`，不改表。页面拆合、Tab 重排：只变读模型和路由，不迁移事实。来源更正：新 `record_revision`，旧版可查，相关摘要/匹配快照标需重算。旧库升级失败：恢复备份；旧客户端须拒绝比自身更新的 `user_version`。

以上是 G3 数据合同；实际 API、并发/备份和旧库升级行为仍须在 M5 验证，不因内存建表成功而写通过。
