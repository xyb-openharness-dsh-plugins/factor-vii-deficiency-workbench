# D2 独立复审 · factor-vii-deficiency-workbench 0.2.0-rc.2

审查日期：2026-11-20  
工作树：`main` / `d590d85`，存在未提交改动  
审查方式：只读代码与命令复核；未修改业务代码、未打包、未安装、未重启 Desktop、未写外部系统。

`VERSION` 为 `0.2.0-rc.2`；`PROGRESS.md:3` 记录当前处于 M5 生产数据与四段链路，`docs/DEV-PLAN.md:9` 的时间顺序与之一致。

## 一句话总评

静态主链比上一轮明显收敛，但 D2 仍不能通过：本轮全量 A–I 共 56 项，实测为 **26 通过 / 9 失败 / 0 跳过 / 21 待人工**；P0 未清零。相对上一轮 A–H 的 52 项基线（27/16/0/9），重叠范围变为约 **24/8/0/20**；新增 I 四项后，全量为 26/9/0/21。

“待人工”显著增加是证据口径收紧的结果：EgoLite 首次能加载 rc.2 首页，但后续交互启动被本机权限拦截；因此没有以源码推断点击、焦点、断点和窄窗表现。现有 `docs/shots/factor-vii-v0.2-*.png` 实际仍是旧版 `v0.1.0` 画面，不能作为 rc.2 视觉证据。

## 回归数字

| 命令或检查 | 结果 | 关键数字 |
| --- | --- | --- |
| `npm run check` | 通过，exit 0 | 内嵌测试 16/16；包、宿主桩、路由覆盖、版本、静态引用、schema、试验、目录、措辞闸门均通过 |
| `npm_config_cache=/private/tmp/fvii-npm-cache npm test` | 通过，exit 0 | 20/20，0 fail，0 skipped |
| `npm run audit` | 通过，exit 0 | 40/40 通过，0 失败，0 待人工 |
| 对 `app.js`、`trial-match.js`、`dsh/*.js`、`lib/*.js` 逐个 `node --check` | 通过 | `syntax-all-ok` |
| `check-data-dir --self-test` | 通过 | 好样本通过；坏样本命中 4 项失败 |
| `check-trial-chain --self-test` | 通过 | 坏样本 1 项、裁剪反例均能被拒绝 |
| `check-patient-create --self-test` | 通过 | 好样本通过；坏样本命中 4 项失败 |
| `check-trial-snapshot --self-test` | 通过 | 好样本 0 错；计数坏样本 1 错 |
| `check-trial-matching --self-test` | 通过 | 10/10 反例均被识别 |
| `check-schema --self-test` | 通过 | 注入 `risk_level` 后闸门报失败 |
| `check-wording --self-test` | 通过 | 12/12，合法词不误报，非法样例均命中 |
| `node scripts/check-install.mjs --json` | 失败，exit 1 | DSH Desktop 存在，但 `profiles/web` 未登记本包 |
| EgoLite 完整浏览器走查 | 待人工 | 首次首页能加载并返回 DOM；后续启动报 `Failed to start ego lite` / 本机服务连接失效 |

`docs/ACCEPTANCE.md:9` 至 `docs/ACCEPTANCE.md:64` 仍全部为“未验证”，不能把静态门禁写成装机或真实 UI 通过。

## A–I 逐项结论

### A. UI 风格对齐

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| A1 | 失败 | `prototypes/v0.2/index.html:11` 的 Logo 内是 `✦`，英文副标为 `Factor VII · 资料回顾`，没有家族规格要求的 `XxxPal · 病种` 语义。 |
| A2 | 待人工 | `prototypes/v0.2/app.js:49`、`prototypes/v0.2/app.js:213` 有头像、档案名和切换弹层实现；完整点击、焦点与列表实测被 EgoLite 启动失败阻断。 |
| A3 | 待人工 | `prototypes/v0.2/app.js:6` 至 `app.js:15` 有 SVG 图标，`index.html:27` 有家族脚注，`style.css:2` 有选中 pill/3px 竖条；无 rc.2 截图，不能判定视觉通过。 |
| A4 | 待人工 | `index.html:8` 有双端声明文案，`style.css:31` 有深底高对比样式；缺少当前版本截图和 1280×860 实测。 |
| A5 | 待人工 | `app.js:51` 至 `app.js:58` 计算最近出血、天数和医生原文；`style.css:31` 将状态字限制为 34–44px。宿主内实际字号、换行与可读性未测。 |
| A6 | 待人工 | `app.js:59` 有暖色行动带，`style.css:31` 有左 5px 色条，`style.css:32` 在 900px 下折行；实际渲染未测。 |
| A7 | 待人工 | `app.js:61` 生成三张快捷卡并带图标、标题、数字、说明和箭头；真实点击路径没有完成浏览器实测。 |
| A8 | 待人工 | `style.css:31` 将 H1 覆盖为 28–36px，`style.css:2` 有 32px 指标数字和 15px 正文；实际页面字号与层级截图缺失。 |
| A9 | 待人工 | `app.js:4` 默认 `aiOpen:false`，`lib/layout.js:7` 至 `layout.js:13` 定义 35% 默认、25–45% 边界；拖动、键盘和窄窗行为必须装机人工确认。 |
| A10 | 待人工 | `style.css:3` 至 `style.css:5`、`style.css:23` 至 `style.css:26` 有 1180/900/600 断点；没有三档浏览器溢出测量，不能写通过。 |

### B. 菜单完整性

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| B1 | 通过 | `app.js:5` 有看板、病情整理、趋势回顾、临床研究、心理与家庭、营养与支持、全程与康复、收藏回顾。EgoLite 已实际读取本台 8 项与 `breast-cancer-workbench/prototypes/v0.4` 的 8 项；能力面无静默缺失，仅命名有差异。 |
| B2 | 失败 | `app.js:199` 有“临床数据库”设置 tab，但保留试验线后必须满足完整 E 链；当前 E3、E4、E6 仍失败，故 B2 不能通过。 |
| B3 | 待人工 | `scripts/check-probe-coverage.mjs` 的静态覆盖通过 13 个叶子路由，但“实际点入并产生交互”未完成；不能把脚本覆盖当 UI 验证。 |
| B4 | 待人工 | `app.js:21` 列出临床与设置共六个二级页，`app.js:193` 有设置 tablist；浏览器点击和孤儿页实测被阻断。 |

### C. 设置面板三 tab

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| C1 | 待人工 | `app.js:22`、`app.js:193`、`app.js:337` 定义三 tab、`tablist`、`role=tab` 和 `aria-selected`；三 tab 来回切换、状态保持未实测。 |
| C2 | 待人工 | `app.js:200` 至 `app.js:202` 展示原件、派生、数据库三 tile、备份/恢复和拒绝根目录口径；`dsh/workbench.js:463` 至 `workbench.js:483` 递归统计真实字节。由于 tile 未经当前浏览器读取，结论不写通过。 |
| C3 | 失败 | `app.js:196` 至 `app.js:198` 有同意、Token 禁用、固定 pipeline 和 10MB/20 页文案，但没有解释为何固定 pipeline。文件无可靠页数时 `app.js:282` 先写 `ok:true`，`app.js:290` 又让 0 页进入通过分支；这是可见的假绿灯。 |
| C4 | 待人工 | `app.js:199` 把快照日期、载入数、相关数和逐通道终态放在同一 tab；实际 modal 中的来源/状态是否与临床页同步未测。 |
| C5 | 通过 | `app.js:202` 写明“仅回顾不解读”“不同方法或机构不合并”“判断和处理归医生”，与本台口径一致。 |

### D. 一图秀

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| D1 | 待人工 | `style.css:20` 定义 238px rail + 主图，`style.css:23` 在 900px 折单列；实际双栏宽度和折行未测。 |
| D2 | 失败 | `app.js:118` 至 `app.js:139` 已按凝血、血象与铁、其他分组，色点和最近值存在；但 rail 的 `data-rail-events` 复选框只在 `app.js:139` 渲染，`app.js:377` 至 `app.js:383` 的 change 监听没有处理它，控件实际无效。内容区另有一个同义时间窗口控件，形成重复入口。 |
| D3 | 待人工 | `app.js:109` 至 `app.js:116` 将事件单独成道，`app.js:137` 每个序列独立等高，`app.js:79` 对同日期/单点不连线；无浏览器探针结果，探针断言未计覆盖。 |
| D4 | 待人工 | `app.js:107`、`app.js:239`、`app.js:368` 有点击/回车打开原始报告和 Esc 关闭实现；浮层不翻卡、关闭回焦点未实测。 |
| D5 | 通过 | `app.js:125` 和 `app.js:140` 只让已确认非私密检查进图，并在页内提示私密/未确认排除数量；演示数据中有私密样本。 |

### E. 临床试验四段链路

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| E1 | 通过 | `app.js:5` 和 `app.js:180` 有“临床研究”一级入口及匹配、检索、收藏三子页；当前明确保留试验线，没有静默裁剪。 |
| E2 | 通过 | `app.js:181` 至 `app.js:191` 分别实现条件检索、匹配卡和收藏跟踪；`workbench.js:332` 至 `workbench.js:385` 实现 target/sort 且不加匹配分数。 |
| E3 | 失败 | 本地/在线分离、四来源 FAILED、fail closed 已修：`workbench.js:289` 至 `workbench.js:344`、`live-trials.js:96` 至 `live-trials.js:166` 和 `test/trial-line.test.mjs:48` 至 `trial-line.test.mjs:88`。但匹配子页 `app.js:191` 只渲染 `demo.fictionalTrials`，真实 `demo.realTrials` 从未进入匹配卡。另有部分状态响应缺口：`live-trials.js:134` 至 `live-trials.js:149` 直接采用 MCP 返回的 statuses，未对缺失来源补 `FAILED`，因此逐来源纪律仍可被静默绕过。 |
| E4 | 失败 | `app.js:159` 至 `app.js:169` 已有三列卡、百分数/分母/待确认和硬条件标签，但登记元信息没有“中心数”；当前快照字段定义也没有中心数字段（`scripts/check-trial-snapshot.mjs:15`）。至少应明确显示“中心数：未提供”，不能省略。 |
| E5 | 待人工 | `app.js:244` 至 `app.js:250` 是右侧 drawer，`app.js:328` 至 `app.js:330`、`app.js:368`、`app.js:212` 有遮罩/✕/Esc 与焦点回位；hash、history、焦点和固定顺序未完成浏览器实测。 |
| E6 | 失败 | `trial-match.js:38` 至 `trial-match.js:43` 只把 condition/region/sex/age 放进 evidence，其他明确条件被过滤掉，未显示“条目无法结构化，需人工核对”。`app.js:148` 至 `app.js:151` 因此只能展示已进入数组的证据，可能让读者误以为条件已看全。 |
| E7 | 通过 | `trial-match.js:36` 至 `trial-match.js:49` 在疾病字段未确认时禁止百分数，少于 2 项不给分，靶点不属于允许类别；`test/trial-line.test.mjs:24` 至 `trial-line.test.mjs:46` 实测整页闸门、2 项分母和靶点排除。反向词表在 `trial-match.js:5` 至 `trial-match.js:24`。 |
| E8 | 通过 | `app.js:309` 至 `app.js:326` 只保存真实快照登记及本地跟踪状态；`workbench.js:739` 至 `workbench.js:760` 拒绝虚构/离线成功，快照变化时间线没有时也不伪造。 |
| E9 | 通过 | `package.json` 的 check 链包含 `check-trial-matching.mjs` 与 `check-trial-snapshot.mjs`；两脚本当前通过，快照三方计数为 0/0，状态行 36，禁判读列与误导文案检查通过。 |
| E10 | 通过 | `app.js:199` 的设置临床 tab 与 `app.js:304` 的检索结果共同更新 `demo.snapshotMeta`；本地快照通道和在线运行态在页面分区显示，不混成一个零结果。 |

### F. 录入窗口

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| F1 | 通过 | `app.js:5`、`app.js:214`、`app.js:228` 至 `app.js:238` 给出页面入口与八类记录入口；盘点如下。 |
| F2 | 通过 | `app.js:214` 覆盖出血、检查、治疗、待问、医院、报告、医生计划、生活影响八类；治疗按每条记录保存，可承载逐次置换与调药原文。`workbench.js:24` 与 `schema/0001_initial.sql:34` 同源。 |
| F3 | 待人工 | `app.js:237`、`app.js:371` 至 `app.js:373` 有取消、保存并继续、保存并关闭，继续时保留表单值；三级浏览器实际提交未测。 |
| F4 | 通过 | 普通表单 5 个字段，检查第二步 6 个字段；`app.js:371` 的原始值使用 `inputmode="decimal"`，字段有 `required/maxlength` 校验。 |
| F5 | 通过 | `app.js:215` 至 `app.js:225` 接入历史读取，`workbench.js:692` 至 `workbench.js:708` 返回版本，`test/write-api.test.mjs:63` 至 `write-api.test.mjs:85` 实测旧版保留、新版本可读。 |
| F6 | 通过 | `app.js:65` 以卡片逐条列医院并给历史/更正入口，新增另一家医院不合并；`workbench.js:553` 的通用多记录写入及修订模型支持联系方式/出处文本。 |
| F7 | 通过 | `app.js:237` 的原文仅来自用户输入，`app.js:58` 只复述已录入医生文本；没有自动生成或改写医生计划。 |
| F8 | 通过 | `app.js:65` 只有一个 `button-primary` 添加主入口，“按类型快速添加”在次级 details 中。 |

### F1 录入入口盘点

| 页面 | 盘点前判断 | 当前处理 |
| --- | --- | --- |
| 看板 | 需要首次录入、可连续 | `＋ 添加记录` 打开统一类型选择 |
| 病情整理 | 需要八类、多条 | 唯一主入口 + 次级类型快捷项 |
| 趋势回顾 | 不直接录入检查 | 空态给“去录入” |
| 心理与家庭 | 需要多条自述 | 手工补一条，可继续 |
| 营养与支持 | 需要待问问题 | 新建问题后进入同一记录表单 |
| 全程与康复 | 主要回顾，空态需入口 | 空态给“添加记录” |
| 临床研究 | 不写患者事实 | 只收藏真实登记和更新跟踪状态 |
| 收藏回顾 | 不新增患者事实 | 只改跟踪状态 |

### G. 数据层

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| G1 | 通过 | `schema/freeze-contract.md:3` 至 `schema/freeze-contract.md:8` 记录两份迁移 SHA-256；`check-schema` 实测 2/2 哈希一致、迁移连续、user_version 对齐。 |
| G2 | 通过 | `npm run check` 实测 156 列扫描、8 条禁词、判读列 0 命中；schema 词表复检通过。 |
| G3 | 失败 | 当前只有 `check-ui-parity` 证明 `public/` 与原型文件一致，未发现“SQLite 读模型与 demo profile/entry 同形状”的自动 parity 断言。`test/write-api.test.mjs:27` 测八类持久化，但没有直接比较 demo 与 API 读模型字段集。 |
| G4 | 通过 | 下方提供真实文件大小、user_version、表清单和关键行数。 |
| G5 | 通过 | `schema/0002_record_and_trial_state.sql:1` 至 `schema/0002_record_and_trial_state.sql:11` 新增 follow/revision/updated 字段并只前推迁移版本，未改冻结的 `0001`。 |

### G4 SQLite 与文件现状

| 文件 | 字节 | user_version | 表数 | 关键行数 |
| --- | ---: | ---: | ---: | --- |
| `research/factor-vii-deficiency/factor-vii-deficiency_trials_2026.sqlite` | 49,152 | 0 | 2 | `trials=0`，`source_statuses=36` |
| `.runtime-ui/settings.sqlite` | 237,568 | 2 | 20 | `subjects=0`，`patient_record=0`，`record_revision=0`，`saved_trial=0`，`app_setting=1` |
| `.runtime-ui/patient-data/patient.sqlite` | 245,760 | 2 | 20 | `subjects=2`，`patient_record=15`，`record_revision=15`，`saved_trial=0` |

试验 JSONL 为 0 字节、0 行；manifest `recordCount=0`、`relevantCount=0`，四个来源均为 `FAILED`。这与“不得把 FAILED 写成零结果”一致，但不能用它证明存在真实 FVII 正向匹配样本。

### H. 红线复扫

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| H1 | 通过 | 原型 `app.js:26` 至 `app.js:27` 统一过滤私密/未确认，`app.js:44` 导出、`app.js:58` 看板和 `app.js:295` AI 草稿复用过滤；服务端 `workbench.js:870` 至 `workbench.js:886` 同样过滤并返回排除数，`test/write-api.test.mjs:87` 至 `write-api.test.mjs:97` 实测正反例。 |
| H2 | 待人工 | `check-wording` 静态扫描 19 个文件为 0 命中，`--self-test` 12/12；要求的运行态全页禁词扫描因完整浏览器交互未完成而不能写通过。 |
| H3 | 通过 | 源文件未命中分期、线序、疗效、粒缺、D+N 等肿瘤词；首页使用 FVII 场景的“距上次出血”，没有被替换为肿瘤复发语义。 |
| H4 | 通过 | `index.html:27` 明确 `0 患者访谈 / 0 临床审核`；`docs/SPEC.md:3` 同样声明未签认。阈值类内容保持原文或待核，不生成频次建议。 |
| H5 | 通过 | `app.js:58` 只显示已录入医生原文；页面没有把系统文案包装成医生行动指令或紧急处置建议。 |

### I. 回归与交付

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| I1 | 待人工 | check/test/audit 数字已取得，但要求的浏览器探针数字没有完整结果；`check-probe-coverage` 只证明脚本覆盖 13 个叶子路由，不能替代探针执行。 |
| I2 | 失败 | `README.md:25` 至 `README.md:32` 引用的截图名为 `factor-vii-v0.2-*`；实际图内页面仍显示 `v0.1.0`，不是 rc.2 证据。README 虽有疾病概要、截图、开发顺序、当前能力、本地验收等段落，但没有与验收要求一一对应的“关键功能 / 怎么用 / 数据与口径 / 开发”五段结构。 |
| I3 | 通过 | `CHANGELOG.md:7` 至 `CHANGELOG.md:11` 逐条写清本轮改动、原因和用户可见结果；未把 tag/Release/BACKLOG 写成已完成。 |
| I4 | 通过 | 本报告包含一句话总评、逐项四态、失败/待人工清单、分级修复建议和回归数字。 |

## 四态汇总

| 分组 | 通过 | 失败 | 跳过 | 待人工 | 小计 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A. UI 风格 | 0 | 1 | 0 | 9 | 10 |
| B. 菜单 | 1 | 1 | 0 | 2 | 4 |
| C. 设置三 tab | 1 | 1 | 0 | 3 | 5 |
| D. 一图秀 | 1 | 1 | 0 | 3 | 5 |
| E. 临床四段 | 6 | 3 | 0 | 1 | 10 |
| F. 录入窗口 | 7 | 0 | 0 | 1 | 8 |
| G. 数据层 | 4 | 1 | 0 | 0 | 5 |
| H. 红线 | 4 | 0 | 0 | 1 | 5 |
| I. 回归交付 | 2 | 1 | 0 | 1 | 4 |
| **合计** | **26** | **9** | **0** | **21** | **56** |

## 已确认修复

- 首启不建患者资料目录：`test/write-api.test.mjs:27` 至 `write-api.test.mjs:32`。
- 符号链接与真实路径拒绝：`dsh/workbench.js:55` 至 `workbench.js:107`，测试 `test/write-api.test.mjs:99`。
- 导出只含已确认非私密：`workbench.js:870` 至 `workbench.js:899`，测试 87–97 行。
- 在线无 CLI 时四来源明确 FAILED，且不移除本地结果：`live-trials.js:106` 至 `live-trials.js:117`，测试 48–72 行。
- manifest、JSONL、计数错误 fail closed：`workbench.js:289` 至 `workbench.js:344`，测试 74–88 行。
- 临床检索 target/sort 已接线，检索卡不掺匹配分数：`workbench.js:345` 至 `workbench.js:375`。
- 记录更正追加 revision，历史 API 与 UI 都已接入：`workbench.js:606` 至 `workbench.js:708`、`app.js:215` 至 `app.js:225`。
- 原件/派生/数据库使用真实递归字节统计：`workbench.js:463` 至 `workbench.js:483`。
- AI 静态契约 12 项通过；默认关闭、25–45%、sandbox、外链协议白名单均有源码证据，但宿主运行态仍待人工。

## 失败与待人工清单

### 失败

1. A1：品牌字与 `XxxPal · 病种` 英文副标不完整。
2. B2：临床入口在，但保留试验线的完整 E 链未完成。
3. C3：未知页数被写成 `ok:true`，且 pipeline 固定原因缺失。
4. D2：rail 的“显示内容”复选框无事件处理。
5. E3：匹配子页不读取真实快照，只渲染虚构样片；在线部分状态可能漏补 FAILED。
6. E4：匹配卡没有中心数，也没有“中心数未提供”占位。
7. E6：无法结构化的纳排条件被过滤，不显示人工核对要求。
8. G3：缺少 demo 与 SQLite 读模型的形状 parity 测试。
9. I2：截图仍是旧版 v0.1.0 画面，README 五段验收结构不完整。

### 待人工

1. A2、A3、A4、A5、A6、A7、A8、A9、A10：rc.2 截图、三档宽度、AI 拖动、模态点击未实测。
2. B3、B4：一级菜单与全部二级页真实点击未实测。
3. C1、C2、C4：设置三 tab 的状态保持、真实字节 tile、临床通道显示未实测。
4. D1、D3、D4：238px rail、独立序列不变性、点弹层与焦点恢复未实测。
5. E5：右侧浮窗、遮罩/✕/Esc、hash/history 与焦点回位未实测。
6. F3：三种保存按钮的真实提交与连续录入未实测。
7. H2：运行态全页禁词扫描未完成。
8. I1：完整浏览器探针结果缺失。
9. 装机：`check-install` 实测 profile 未登记；本轮按边界没有安装或重启。

## 修复建议排序

### P0 · 阻断

1. **E3：把真实快照接入匹配页。** `app.js:191` 改为读取 `demo.realTrials` 并按 `trial.criteria` 生成证据卡；虚构样片单独标注。`live-trials.js:134` 至 `live-trials.js:149` 应按 `LIVE_SOURCE_IDS` 归一化，缺一个状态就补 `FAILED/MCP_STATUS_MISSING`。补一个 MCP 返回 1 成功 + 3 缺失的反例测试，以及真实快照 1 条能进入匹配卡的前端测试。
2. **E6：逐条保留无法结构化条件。** `trial-match.js:38` 不得过滤未知 category；每条输出 `mark='?'`、条件类别、硬性标记、原文和“条目无法结构化，需人工核对”。补无结构条件与混合条件的测试。
3. **E4：补中心数。** `app.js:169` 增加“中心数：值 / 未提供”字段。若 M4 schema 暂无该值，就显示“未提供”并在数据底座表达缺项，不可省略。
4. **D2：接通 rail 事件开关。** 在 `app.js:377` 的 change 监听处理 `data-rail-events`，更新 `state.showEvents` 后重绘；保留一个时间范围入口，避免 rail 与内容区重复。
5. **C3：未知页数不得绿灯。** `app.js:282` 和 `app.js:290` 应使用 `ok:false` 或显式 `unknown` 状态，提示“服务端页数校验未完成”，不得进入通过文案。
6. **B2：按 E3/E4/E6 修复完成后再关闭。** 当前临床菜单存在不等于链路通过。

### P1 · 缺口

1. **A1：** 将品牌标记改为品牌字，英文副标统一为类似 `NingPal · Factor VII deficiency` 的家族格式。
2. **G3：** 新增 demo profile / SQLite profile 及 entry 的字段集 parity 测试，并加入 check 链。
3. **I2：** 重新截取 rc.2 的首页、设置三 tab、一图秀、临床卡、录入与 390px 图，文件名写完整版本；README 调整为“疾病概要 / 关键功能 / 怎么用 / 数据与口径 / 开发”。
4. **FVII 实据：** 当前真实试验快照为 0 条且四来源 FAILED。修复匹配接线后，用合法来源取得至少一条可公开的 FVII 正向样本；没有数据时继续标 FAILED，不得伪造记录。

### 待人工验收

1. 在获授权的 DSH Desktop 隔离 profile 中安装 rc.2，核对实际 installed 版本与 `check-install`。
2. 用 EgoLite 对 1280、1179、899、599px 逐屏截图，检查溢出、断点、AI 面板拖动、焦点、Esc 和 hash/history。
3. 真实点击设置三 tab、八类记录、三种保存按钮、真实字节 tile、证据浮窗和一图秀节点。
4. 跑 `probe-factor-vii-deficiency-m2.mjs` 与疾病概要探针；任何 SKIP 都不计覆盖。

## 结论

P0 未清零。当前最值得先修的是 E3 真实候选匹配接线、E6 未结构化条件保留、E4 中心数、D2 失效控件和 C3 未知页数假绿灯。静态门禁全绿不能抵消这些可复现的规格缺口。
