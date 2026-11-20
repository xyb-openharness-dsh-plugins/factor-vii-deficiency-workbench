# 进度 · 2026-11-20

当前里程碑：M3 SQLite 合同冻结与 G3 自动签认已完成，进入 M4 真实临床试验快照采集。M0 生成 261 个文件；Issue #89 机器人已加 claimed 标签并指派 samqin123，维护者对 T2 整仓方式尚未 triage。

已测：本仓疾病概要探针 10/10、负控 exit 1；EgoLite 10 个深链 10/10、一图秀 C1–C12 12/12、两套档案与新建空档案、检查值写入原型表图、图点回源、虚构样片检索/收藏、目录拒绝样本。独立原型复核初轮 P0=5/P1=3，修至 P0=0/P1=0。详见 `docs/PROTOTYPE-REVIEW.md`。

生产门禁仍红：`check-data-dir`、`check-trial-chain`、`check-patient-create`、`check-trial-snapshot`、`check-trial-matching` 五项退出码均 1。M3 已完成 19 表/152 列 schema 正测、负控和 2 个 SQLite 隔离反例，但真实 API 与快照尚未接通。

下一步：M4 实测四通道并建快照；M5 接通目录持久化、八类事实、新建档案与试验链；M6 做 D1–D4 与 V1–V3。M7/M8 只备 tag/Release 与回填 PR 草稿；M9 回流脚手架。

闸口结论：G1/G2/G3 自动签认通过（均待晨审追认，分别限文档方向/合成原型/数据合同）；V1/V2/V3 未签认。G3 外部终审因复核者额度失败未取得，不写独立复核已签认。患者访谈 0、临床审核 0，未把原型或 schema 绿项外推为生产可用。
