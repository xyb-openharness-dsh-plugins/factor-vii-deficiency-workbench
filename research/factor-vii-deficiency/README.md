# factor-vii-deficiency · 临床试验快照四件套（M4，2026-11-20）

| 件 | 内容 |
| --- | --- |
| manifest.json | 采集词、逐通道终态、相关条数、文件 SHA-256 |
| trials-2026.jsonl | 0 条去重登记；其中标题或疾病字段相关 0 条 |
| factor-vii-deficiency_trials_2026.sqlite | trials 0 行 + source_statuses 36 行 |
| README.md | 本文件 |

## 通道终态

chinadrugtrials: FAILED; ctv: FAILED; ictrp: FAILED; chictr_online: FAILED

逐查询终态和 reason code 见 manifest.json 与 SQLite source_statuses。FAILED/TIMEOUT 等状态没有计入“查过”。

## 一致性与口径

- manifest.recordCount = jsonl 行数 = sqlite trials 行数 = 0。
- manifest.relevantCount = sqlite relevance='relevant' 行数 = 0。
- 相关判据只读标题、公开标题、疾病字段和研究类型；单独的 FVII/F7 宽检索命中不算相关。
- 相关 0 不等于没有研究；本快照只代表检索词命中与当时可用通道返回。
- 状态一律“登记状态，未核实”；登记不等于有效、安全或可入组。
- 仅同一登记号合并来源；其余记录并排保留。

重新采集：`node scripts/fetch-factor-vii-deficiency-trials-2026.mjs`。
