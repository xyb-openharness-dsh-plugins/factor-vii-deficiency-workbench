# D2 独立复审 · factor-vii-deficiency-workbench 0.2.0-rc.2

审查日期：2026-11-20  
工作树：`main` / `d590d85`，存在未提交修复  
审查方式：只读源码、测试和数据复核；未修改业务代码、未打包、未安装、未重启 Desktop、未执行外部写入。

## 一句话总评

本轮 A–I 共 56 项，结果为 **33 通过 / 2 失败 / 0 跳过 / 21 待人工**；上一轮 9 个失败中有 7 个已关闭，E4 与依赖它的 B2 仍失败，因此 **P0 未清零**。

## 回归数字

| 命令或检查 | 结果 | 关键数字 |
| --- | --- | --- |
| `npm run check` | 通过，exit 0 | 内嵌测试 18/18；测试、包合同、宿主桩、路由覆盖、版本、静态引用、选择上限、schema、试验快照与匹配、目录、措辞闸门均通过 |
| `npm_config_cache=/private/tmp/fvii-npm-cache npm test` | 通过，exit 0 | 22/22，0 fail，0 cancelled，0 skipped，0 todo |
| `npm run audit` | 通过，exit 0 | 40/40 通过，0 失败，0 待人工 |
| `node --check` 扫描 `prototypes/v0.2/*.js`、`dsh/*.js`、`lib/*.js`、`src/client.js`、`scripts/*.mjs`、`test/*.mjs` | 通过，exit 0 | 全部语法检查通过 |
| `check-data-dir.mjs --self-test` | 通过 | 好样本通过，坏样本命中 4 项 |
| `check-trial-chain.mjs --self-test` | 通过 | 坏样本及“假裁剪”反例均被拒绝 |
| `check-patient-create.mjs --self-test` | 通过 | 好样本通过，坏样本命中 4 项 |
| `check-trial-snapshot.mjs --self-test` | 通过 | 好样本 0 错，计数坏样本 1 错 |
| `check-trial-matching.mjs --self-test` | 通过 | 10/10 反例均被识别 |
| `check-schema.mjs . --self-test` | 通过 | 注入 `risk_level` 后按预期报失败，证明闸门能抓到判读列 |
| `check-wording.mjs . --self-test` | 通过 | 12/12，合法样例不误报，非法样例均命中 |
| `node scripts/check-install.mjs --json` | 失败，exit 0 的 JSON 判定为 `ok:false` | DSH Desktop 存在，但 `profiles/web` 未登记本包；不能据此验证装机或真实宿主 |
| EgoLite / Desktop 浏览器探针 | 待人工 | 本轮按授权边界未执行；`docs/ACCEPTANCE.md:11` 至 `docs/ACCEPTANCE.md:64` 仍为“未验证” |

## A–I 逐项结论

### A. UI 风格对齐

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| A1 | 通过 | `prototypes/v0.2/index.html:11` 已是品牌字“凝”、中文名“小凝宝”和 `NingPal · Factor VII deficiency`；`prototypes/v0.2/style.css:29` 有渐变 Logo 块。 |
| A2 | 待人工 | `prototypes/v0.2/app.js:49`、`prototypes/v0.2/app.js:220` 有头像、档案名、展开箭头和切换列表；尚未在当前宿主实际展开。 |
| A3 | 待人工 | `prototypes/v0.2/app.js:6` 至 `app.js:15` 有一级菜单线性图标，`app.js:49` 生成选中态，`prototypes/v0.2/index.html:27` 有家族脚注，`style.css:2` 有 pill 与 3px 竖条；无 rc.2 截图。 |
| A4 | 待人工 | `prototypes/v0.2/index.html:8` 有深底双端声明，`style.css:31` 有高对比样式；当前版本的实际 1280×860 渲染未测。 |
| A5 | 待人工 | `prototypes/v0.2/app.js:51` 至 `app.js:58` 计算最近出血、距上次出血天数和医生原文；`style.css:31` 使用 34–44px 状态字。实际宿主字号与换行未测。 |
| A6 | 待人工 | `prototypes/v0.2/app.js:59` 生成暖底行动带，`style.css:31` 有左侧 5px 色条，`style.css:32` 在窄窗折行；实际视觉未测。 |
| A7 | 待人工 | `prototypes/v0.2/app.js:61` 生成三张图标、标题、说明和箭头齐全的快捷卡；真实点击路径未测。 |
| A8 | 待人工 | `style.css:2` 为 15px 正文与 32px 指标数字，`style.css:31` 为 28–36px H1；实际字号层级与截断未测。 |
| A9 | 待人工 | `prototypes/v0.2/app.js:4` 默认收起 AI 面板，`lib/layout.js:7` 至 `layout.js:11` 定义 35% 默认和 25–45% 边界；拖动、键盘和宿主内表现未测。 |
| A10 | 待人工 | `style.css:3` 至 `style.css:5`、`style.css:23` 至 `style.css:26` 有 1180/900/600 断点；三档宽度无横向溢出仍必须人工实测。 |

### B. 菜单完整性

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| B1 | 通过 | `prototypes/v0.2/app.js:5` 的 8 个一级入口与本机只读成熟基准逐项对照后能力面对齐；差异仅为病种命名，未发现静默缺失。 |
| B2 | 失败 | `prototypes/v0.2/app.js:22`、`app.js:200` 有“临床数据库”tab，试验线也已完整接线，但保留试验线仍须满足全套 E 链；E4 仍红，因此本聚合项不能通过。 |
| B3 | 待人工 | `scripts/check-probe-coverage.mjs` 静态确认 13 个叶子路由均有探针，但一级菜单真实点入、空态 CTA 和数据交互尚未在当前浏览器实测。 |
| B4 | 待人工 | `prototypes/v0.2/app.js:21` 列出临床与设置二级页，`app.js:144`、`app.js:200` 有 tablist；逐个点击、孤儿页为 0 尚未实测。 |

### C. 设置面板三 tab

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| C1 | 待人工 | `prototypes/v0.2/app.js:22` 定义三个 tab，`app.js:200` 使用 `tablist`、`role=tab` 与 `aria-selected`；切换时状态保持与焦点行为未测。 |
| C2 | 待人工 | `app.js:207` 至 `app.js:209` 展示原件、派生、数据库三 tile、备份恢复和拒绝主目录/桌面/下载根口径；`dsh/workbench.js:463` 至 `workbench.js:483` 递归统计真实字节。后端数字已核，modal 内实际显示未测。 |
| C3 | 通过 | `prototypes/v0.2/app.js:202` 至 `app.js:204` 有同意、Token 掩码、申请四步、固定 pipeline 原因和 10 MB/20 页限制；`app.js:287` 至 `app.js:298` 在页数未知时设 `ok:false` 并写“不得判定通过”，不再产生假绿灯。 |
| C4 | 待人工 | `app.js:206`、`app.js:213` 使用同一 `demo.snapshotMeta.channels`，明确 FAILED/TIMEOUT 不算查过；modal 中实际来源与临床页同步仍待人工。 |
| C5 | 通过 | `app.js:209` 写明“仅回顾不解读”“不同方法或机构不合并”“判断和处理归医生”，与页脚口径一致。 |

### D. 一图秀

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| D1 | 待人工 | `style.css:20` 定义 238px rail 加主图，`style.css:23` 在 900px 折单列；实际双栏和折行未测。 |
| D2 | 通过 | `app.js:118` 至 `app.js:139` 按指标分类分组，带色点和最近值；`data-rail-events` 已在 `app.js:387` 的 `change` 监听中更新 `state.showEvents` 并重绘。 |
| D3 | 待人工 | `app.js:109` 至 `app.js:116` 将事件独立成道，`app.js:137` 每条序列独立等高，`app.js:79` 对同日或单点不连线；浏览器探针未执行。 |
| D4 | 待人工 | `app.js:107`、`app.js:246`、`app.js:335`、`app.js:374` 有点击/回车打开原始报告与 Esc 关闭；焦点恢复、整卡不翻未实测。 |
| D5 | 通过 | `app.js:125`、`app.js:140` 只让已确认非私密检查进入图并显示排除数量；`demo/demo-data.js:18`、`demo-data.js:20` 含私密样本。 |

### E. 临床试验四段链路

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| E1 | 通过 | `app.js:5` 与 `app.js:183` 明确保留“临床研究”一级入口；没有静默裁剪。 |
| E2 | 通过 | `app.js:183` 至 `app.js:198` 分设匹配、条件检索、收藏跟踪三子页；`dsh/workbench.js:332` 至 `workbench.js:385` 的条件检索和排序不掺分数。 |
| E3 | 通过 | `app.js:34` 将 bootstrap 的 `trials` 写入真实候选池，`app.js:197` 至 `app.js:198` 用真实快照生成匹配卡；`dsh/live-trials.js:106` 至 `live-trials.js:130` 补齐四来源，`test/trial-line.test.mjs:48` 至 `test/trial-line.test.mjs:91` 实测在线失败不移除本地结果。 |
| E4 | 失败 | `app.js:170` 在中心数缺失时得到 `null`，`app.js:171` 的 `Number(null) === 0` 使其被判成整数并渲染为字符串 `"null"`；`app.js:175` 已输出“中心数”，但缺值没有显示“未提供”。独立表达式实测为 `{"centers":null,"centerText":"null"}`。 |
| E5 | 待人工 | `app.js:251` 至 `app.js:257` 是右侧 drawer，`app.js:335` 至 `app.js:337` 有三关闭口，`app.js:374` 有 Esc；hash/history、焦点回位和固定内容顺序未实测。 |
| E6 | 通过 | `trial-match.js:45` 至 `trial-match.js:47` 保留未结构化条件并标 `?`，`app.js:153` 至 `app.js:155` 同屏提示人工核对；`test/trial-line.test.mjs:93` 至 `trial-line.test.mjs:108` 断言其不进分母。 |
| E7 | 通过 | `trial-match.js:15` 至 `trial-match.js:56` 实现反向条件、疾病硬闸、少于 2 项不排名、靶点不进分母；`test/trial-line.test.mjs:24` 至 `test/trial-line.test.mjs:46` 覆盖整页不排名和目标字段排除。 |
| E8 | 通过 | `app.js:316` 至 `app.js:333` 只保存真实快照登记与本地跟踪状态，不生成状态时间线；`dsh/workbench.js:739` 起拒绝不存在的快照登记。 |
| E9 | 通过 | `package.json` 的 check 链包含 `check-trial-snapshot.mjs` 与 `check-trial-matching.mjs`；快照三方计数当前一致为 0/0，36 条来源状态记录可读。 |
| E10 | 通过 | `app.js:186` 与 `app.js:206` 读取同一 `demo.snapshotMeta`，`dsh/workbench.js:520` 至 `workbench.js:525` 同时返回 snapshot 和 trials；设置与临床页面不分成两套口径。 |

### F. 录入窗口

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| F1 | 通过 | `app.js:5`、`app.js:65`、`app.js:183`、`app.js:221` 至 `app.js:245` 给出各页入口；盘点见下表。 |
| F2 | 通过 | `app.js:221` 覆盖出血、检查、治疗、待问、医院、报告、医生计划、生活影响八类；治疗按每条记录保存，可承载逐次置换与调药原文。 |
| F3 | 待人工 | `app.js:244`、`app.js:378` 至 `app.js:380` 有取消、保存并继续、保存并关闭，继续时保留表单值；三按钮的真实提交与连续录入未测。 |
| F4 | 通过 | 普通表单 5 个字段，检查第二步 6 个字段；`app.js:378` 使用 `inputmode="decimal"`，字段有 `required/maxlength`。 |
| F5 | 通过 | `app.js:222` 至 `app.js:232` 已读取历史；`dsh/workbench.js:606` 至 `workbench.js:708` 新增 revision 并保留旧版，`test/write-api.test.mjs:78` 至 `test/write-api.test.mjs:100` 实测。 |
| F6 | 通过 | `app.js:65` 逐条列医院并提供历史/更正入口，不合并医院；通用多记录写入可保存联系方式或出处文本。 |
| F7 | 通过 | `app.js:237`、`app.js:244` 的原文仅来自用户输入；首页只复述已录入医生文本，没有自动生成或改写行动建议。 |
| F8 | 通过 | `app.js:65` 列表页只有一个 `button-primary` 添加入口，“按类型快速添加”放在次级 `details`。 |

#### F1 录入入口盘点

| 页面 | 盘点前判断 | 当前处理 |
| --- | --- | --- |
| 看板 | 需要首次录入、可连续 | “＋ 添加记录”进入统一类型选择 |
| 病情整理 | 需要八类、多条 | 唯一主入口加次级类型快捷项 |
| 趋势回顾 | 不直接录入检查 | 空态给“去录入” |
| 心理与家庭 | 需要多条自述 | 手工补一条，可继续录入 |
| 营养与支持 | 需要待问问题 | 新建问题后进入统一记录表单 |
| 全程与康复 | 主要回顾，空态需入口 | 空态给“添加记录” |
| 临床研究 | 不写患者事实 | 只收藏真实登记并更新跟踪状态 |
| 收藏回顾 | 不新增患者事实 | 只改跟踪状态 |

### G. 数据层

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| G1 | 通过 | `schema/freeze-contract.md` 登记两份迁移 SHA-256；`check-schema` 实测迁移连续、user_version 对齐、2/2 哈希一致。 |
| G2 | 通过 | `npm run check` 扫描 156 列、8 条禁词，判读列 0 命中；`check-schema-words` 复检通过。 |
| G3 | 通过 | `test/write-api.test.mjs:36` 至 `test/write-api.test.mjs:49` 比较 demo 与 SQLite 读模型的 profile/entry 字段集合；`demo/demo-data.js:32` 至 `demo-data.js:71` 使用同一形状归一化。 |
| G4 | 通过 | 下方表由当前文件与 SQLite 只读查询取得，包含文件位置、字节、表清单、迁移账本和关键行数。 |
| G5 | 通过 | `schema/0002_record_and_trial_state.sql:1` 新增 follow、revision、updated 等字段；未改冻结的 `0001_initial.sql`。 |

#### G4 SQLite 与文件现状

| 文件 | 字节 | user_version | 表数 | 关键行数 |
| --- | ---: | ---: | ---: | --- |
| `research/factor-vii-deficiency/factor-vii-deficiency_trials_2026.sqlite` | 49,152 | 0 | 2 | `trials=0`，`source_statuses=36` |
| `.runtime-ui/settings.sqlite` | 237,568 | 2 | 20 | `subjects=0`，`patient_record=0`，`record_revision=0`，`saved_trial=0`，`app_setting=1`，`schema_migrations=2` |
| `.runtime-ui/patient-data/patient.sqlite` | 245,760 | 2 | 20 | `subjects=2`，`patient_record=15`，`record_revision=15`，`saved_trial=0`，`schema_migrations=2` |

试验 JSONL 为 0 字节、0 行；manifest 的 `recordCount=0`、`relevantCount=0`、`snapshotDate=2026-11-20`，四来源均为 `FAILED`。这不等于“没有研究”，报告也不据此生成正向匹配。

### H. 红线复扫

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| H1 | 通过 | `app.js:26` 至 `app.js:27` 统一过滤私密与未确认；`app.js:44` 导出、`app.js:52` 看板、`app.js:302` AI 草稿均复用过滤；`dsh/workbench.js:870` 至 `workbench.js:913` 服务端再次过滤并返回排除数。 |
| H2 | 待人工 | `check-wording` 静态扫描 19 个文件为 0 命中且自测 12/12；要求的运行态全页禁词扫描因浏览器未测。 |
| H3 | 通过 | 当前源文件未命中肿瘤分期、线序、疗效、粒缺、D+N；首页使用“距上次出血”等 FVII 非肿瘤语义。 |
| H4 | 通过 | `prototypes/v0.2/index.html:27` 明确“0 患者访谈 / 0 临床审核”；阈值、指南缺口与待核内容有来源或待核标识。 |
| H5 | 通过 | `app.js:55` 至 `app.js:58` 只复述已录入医生原文；紧急语义没有被系统文案改写成处置指令。 |

### I. 回归与交付

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| I1 | 待人工 | 三条门禁和静态自测数字已取得；浏览器探针、装机加载与真实宿主交互没有结果，`docs/ACCEPTANCE.md:11` 至 `docs/ACCEPTANCE.md:64` 仍全部“未验证”。 |
| I2 | 通过 | `README.md:7`、`README.md:25`、`README.md:34`、`README.md:41`、`README.md:49` 具备“疾病概要 / 关键功能 / 怎么用 / 数据与口径 / 开发”五段；`README.md:47` 明确 rc.2 GUI 截图待人工，`docs/shots/` 旧图均改名为 `legacy-v0.1-*`。 |
| I3 | 通过 | `CHANGELOG.md:7` 至 `CHANGELOG.md:11` 逐条写明本轮改动、原因和用户可见结果；tag/Release 仍仅准备草稿。 |
| I4 | 通过 | 本报告包含一句话总评、56 项四态表、失败与人工清单、P0 修复排序及回归数字。 |

## 四态汇总

| 分组 | 通过 | 失败 | 跳过 | 待人工 | 小计 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A. UI 风格 | 1 | 0 | 0 | 9 | 10 |
| B. 菜单 | 1 | 1 | 0 | 2 | 4 |
| C. 设置三 tab | 2 | 0 | 0 | 3 | 5 |
| D. 一图秀 | 2 | 0 | 0 | 3 | 5 |
| E. 临床四段 | 8 | 1 | 0 | 1 | 10 |
| F. 录入窗口 | 7 | 0 | 0 | 1 | 8 |
| G. 数据层 | 5 | 0 | 0 | 0 | 5 |
| H. 红线 | 4 | 0 | 0 | 1 | 5 |
| I. 回归交付 | 3 | 0 | 0 | 1 | 4 |
| **合计** | **33** | **2** | **0** | **21** | **56** |

上一轮为 **26 通过 / 9 失败 / 0 跳过 / 21 待人工**。本轮新增 7 个关闭项，失败数从 9 降至 2；待人工总数未变。

## 上轮失败复核

| ID | 本轮结论 | 说明 |
| --- | --- | --- |
| A1 | 通过 | 品牌字、中文名、英文副标和渐变块均已补齐。 |
| B2 | 失败 | 结构与非结构化条款已修，但完整试验线受 E4 影响，聚合项仍不能关闭。 |
| C3 | 通过 | 页数未知、10 MB 超限、20 页超限均 fail closed。 |
| D2 | 通过 | rail 事件复选框已进入 change 处理器。 |
| E3 | 通过 | 真实 bootstrap `trials` 进入匹配页；在线四来源会补齐缺失状态。 |
| E4 | 失败 | “中心数”字段已加入，但 `null` 被渲染成 `"null"`，未显示“未提供”。 |
| E6 | 通过 | 未结构化条款保留，标 `?`，不进分母。 |
| G3 | 通过 | demo 与 SQLite profile/entry 字段集合 parity 已进测试与 check。 |
| I2 | 通过 | README 五段齐全，旧截图明确标为 v0.1 历史线索。 |

## 修复建议排序

### P0 · 阻断

1. **E4：修正中心数缺值。** 在 `prototypes/v0.2/app.js:170` 至 `app.js:171` 对 `null` 和空字符串先判空，再转换数字；例如仅当有实际值时才接受整数，否则返回“未提供”。补一条缺中心数的匹配卡回归测试，覆盖 `undefined`、`null`、空字符串、整数四态。

### 连带项

1. **B2：** E4 通过后重跑全套 E 检查；该项只随 E 链完整通过而关闭。

### P1 · 人工证据缺口

1. 在隔离的 DSH Desktop profile 中安装 rc.2，核对 installed 版本与入口；当前 `check-install` 明确显示未登记。
2. 用浏览器逐屏验证 A2–A10、B3、B4、C1、C2、C4、D1、D3、D4、E5、F3、H2、I1。
3. 真实点击设置三 tab、匹配卡、右侧证据浮窗、一图秀节点、记录三态按钮和真实字节 tile。
4. 浏览器执行 `probe-factor-vii-deficiency-m2.mjs`、疾病概要与页面视图探针；任何 SKIP 都不计覆盖。

## 当前 P0 状态

**P0 未清零。** 当前有 **1 个独立根因**：E4 中心数缺值被渲染成 `"null"`；另有 **1 个依赖 E4 的失败聚合项** B2。按 A–I 表格计，失败项为 2。

## 结论

静态门禁与数据链均已转绿，上一轮多数功能断点已真实修复；本轮仍不能签认通过，因为中心数缺值会让匹配卡出现可见的错误值，并使完整临床线检查继续失败。GUI、Desktop 和运行态红线扫描仍缺证据，保持待人工。
