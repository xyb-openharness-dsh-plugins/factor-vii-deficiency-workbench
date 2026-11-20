# 进度 · 2026-11-20

当前里程碑：M2 合成交互原型与 G2 自动签认已完成，进入 M3 数据合同与生产写入。M0 生成 261 个文件；Issue #89 机器人已加 claimed 标签并指派 samqin123，维护者对 T2 整仓方式尚未 triage。

已测：本仓疾病概要探针 10/10、负控 exit 1；EgoLite 10 个深链 10/10、一图秀 C1–C12 12/12、两套档案与新建空档案、检查值写入原型表图、图点回源、虚构样片检索/收藏、目录拒绝样本。独立原型复核初轮 P0=5/P1=3，修至 P0=0/P1=0。详见 `docs/PROTOTYPE-REVIEW.md`。

生产门禁仍红：`check-data-dir`、`check-trial-chain`、`check-patient-create`、`check-trial-snapshot`、`check-trial-matching` 五项退出码均 1。原型数据只存内存，真实快照 0，尚未装机或实机点击。

下一步：M3 冻结 SQLite/schema/API 和目录双端守卫；M4 实测四通道并建快照；M5 接通八类事实与试验链；M6 做 D1–D4 与 V1–V3。M7/M8 只备 tag/Release 与回填 PR 草稿；M9 回流脚手架。

闸口结论：G1/G2 自动签认通过（均待晨审追认，分别限文档方向/合成原型）；G3/V1/V2/V3 未签认。患者访谈 0、临床审核 0，未把原型绿项外推为生产可用。
