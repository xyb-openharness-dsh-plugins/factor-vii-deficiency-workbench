# D2 独立复审 · factor-vii-deficiency-workbench 0.2.0-rc.2

审查日期：2026-11-20  
工作树：`main` / `d590d85`，存在未提交修复  
审查方式：只读源码、测试与数据复核；未修改业务代码、未打包、未安装、未重启 Desktop、未执行外部写入。

## 一句话总评

本轮 A–I 共 56 项，结果为 **35 通过 / 0 失败 / 0 跳过 / 21 待人工**；E4 已修复，B2 随完整静态链路关闭，**当前 P0 为 0**。真实浏览器、Desktop 与运行态检查仍未验证。

## 回归数字

| 命令或检查 | 结果 | 关键数字 |
| --- | --- | --- |
| `npm run check` | 通过，exit 0 | 内嵌测试 19/19；包合同、宿主桩、路由覆盖、版本、静态引用、schema、试验快照与匹配、目录、措辞闸门均通过 |
| `npm_config_cache=/private/tmp/fvii-npm-cache npm test` | 通过，exit 0 | 23/23，0 fail，0 cancelled，0 skipped，0 todo |
| `npm run audit` | 通过，exit 0 | 40/40 通过，0 失败，0 待人工 |
| `node --check` 扫描原型、`dsh`、`lib`、`src`、`scripts`、`test` JavaScript | 通过，exit 0 | 全部语法检查通过 |
| `check-ui-parity.mjs` | 通过 | `public/` 9 件与原型确定性移植一致 |
| `check-trial-matching.mjs .` | 通过 | 20 个 JS 文件扫描通过 |
| `check-trial-snapshot.mjs .` | 通过 | 快照一致性 1/1；`records=0/0`、`sourceStatuses=36` |
| `check-data-dir.mjs --self-test` | 通过 | 好样本通过，坏样本命中 4 项 |
| `check-trial-chain.mjs --self-test` | 通过 | 坏样本及假裁剪反例均被拒绝 |
| `check-patient-create.mjs --self-test` | 通过 | 好样本通过，坏样本命中 4 项 |
| `check-trial-snapshot.mjs --self-test` | 通过 | 好样本 0 错，计数坏样本 1 错 |
| `check-trial-matching.mjs --self-test` | 通过 | 10/10 反例均被识别 |
| `check-schema.mjs . --self-test` | 通过 | 注入 `risk_level` 后按预期报失败 |
| `check-wording.mjs . --self-test` | 通过 | 12/12，合法样例不误报，非法样例均命中 |
| `node scripts/check-install.mjs --json` | 失败，JSON `ok:false` | Desktop 存在，但 `profiles/web` 未登记本包；装机加载不能写通过 |
| EgoLite / Desktop 浏览器探针 | 待人工 | 本轮未执行；`docs/ACCEPTANCE.md:11` 至 `docs/ACCEPTANCE.md:64` 仍为“未验证” |

## E4 修复核验

`prototypes/v0.2/trial-match.js:58` 至 `trial-match.js:65` 将中心数抽成纯函数：

- `null`、`undefined`、缺失字段与零长度字符串先判空并返回“未提供”。
- 数值 `0`、正整数以及可转为整数的数字字符串正常显示。
- 小数与负数返回“未提供”。
- `prototypes/v0.2/app.js:170` 的匹配卡已通过 `window.FVIITrialCenterCount(t)` 统一渲染，不再保留原来的 `Number(null)` 路径。
- `test/trial-line.test.mjs:117` 至 `test/trial-line.test.mjs:124` 新增回归测试，覆盖 `null`、缺失、空 centers、整数和数字字符串。

独立边界执行结果：

| 输入 | 输出 |
| --- | --- |
| `centerCount:null` | `未提供` |
| `centerCount:undefined` | `未提供` |
| `centerCount:''` | `未提供` |
| 缺失字段 | `未提供` |
| `centerCount:0` | `0` |
| `centerCount:3` | `3` |
| `center_count:'2'` | `2` |
| `centers:[]` | `0` |
| `centers:[A,B]` | `2` |
| `centerCount:1.5` | `未提供` |
| `centerCount:-1` | `未提供` |

## A–I 逐项结论

### A. UI 风格对齐

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| A1 | 通过 | `prototypes/v0.2/index.html:11` 有品牌字“凝”、中文名“小凝宝”和 `NingPal · Factor VII deficiency`；`prototypes/v0.2/style.css:29` 有渐变 Logo 块。 |
| A2 | 待人工 | `prototypes/v0.2/app.js:49`、`app.js:220` 有头像、档案名和切换列表；当前宿主实际展开未测。 |
| A3 | 待人工 | `app.js:6` 至 `app.js:15`、`app.js:49` 有线性图标和选中态，`index.html:27` 有家族脚注，`style.css:2` 有 pill 与 3px 竖条；缺 rc.2 截图。 |
| A4 | 待人工 | `index.html:8` 有双端深底声明，`style.css:31` 有高对比样式；1280×860 实际渲染未测。 |
| A5 | 待人工 | `app.js:51` 至 `app.js:58` 生成最近出血、天数和医生原文；`style.css:31` 使用 34–44px 状态字。实际换行与可读性未测。 |
| A6 | 待人工 | `app.js:59` 有暖底行动带，`style.css:31` 有左侧 5px 色条，`style.css:32` 在窄窗折行；视觉未测。 |
| A7 | 待人工 | `app.js:61` 生成三张带图标、标题、说明和箭头的快捷卡；真实点击路径未测。 |
| A8 | 待人工 | `style.css:2` 为 15px 正文和 32px 指标数字，`style.css:31` 为 28–36px H1；实际层级未测。 |
| A9 | 待人工 | `app.js:4` 默认收起 AI 面板，`lib/layout.js:7` 至 `layout.js:11` 定义 35% 默认与 25–45% 边界；拖动和键盘行为未测。 |
| A10 | 待人工 | `style.css:3` 至 `style.css:5`、`style.css:23` 至 `style.css:26` 有 1180/900/600 断点；三档宽度无横向溢出未实测。 |

### B. 菜单完整性

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| B1 | 通过 | `app.js:5` 的 8 个一级入口与本机只读成熟基准逐项对照后能力面对齐；差异仅为病种命名。 |
| B2 | 通过 | `app.js:22`、`app.js:200` 有“临床数据库”tab；E1–E4、E6–E10 的静态链路均通过，`app.js:196` 至 `app.js:197` 将真实快照送入匹配卡。E5 的真实浮窗交互仍归待人工。 |
| B3 | 待人工 | `scripts/check-probe-coverage.mjs` 静态覆盖 13 个叶子路由；一级菜单实际点入和交互未测。 |
| B4 | 待人工 | `app.js:21`、`app.js:144`、`app.js:200` 有二级页和 tablist；逐页点击与孤儿页为 0 未实测。 |

### C. 设置面板三 tab

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| C1 | 待人工 | `app.js:22`、`app.js:200` 有 `tablist`、`role=tab` 和 `aria-selected`；切换状态保持与焦点未测。 |
| C2 | 待人工 | `app.js:207` 至 `app.js:209` 有三 tile、备份恢复和拒绝根目录口径；`dsh/workbench.js:463` 至 `workbench.js:483` 递归统计真实字节。modal 实际显示未测。 |
| C3 | 通过 | `app.js:202` 至 `app.js:204` 有同意、Token 掩码、申请步骤、固定 pipeline 原因和 10 MB/20 页限制；`app.js:287` 至 `app.js:298` 对未知页数设 `ok:false`。 |
| C4 | 待人工 | `app.js:206`、`app.js:213` 读取同一 `demo.snapshotMeta.channels` 并如实显示 FAILED；modal 运行态同步未测。 |
| C5 | 通过 | `app.js:209` 明确“仅回顾不解读”“不同方法或机构不合并”“判断和处理归医生”。 |

### D. 一图秀

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| D1 | 待人工 | `style.css:20` 定义 238px rail 加主图，`style.css:23` 在 900px 折单列；实际布局未测。 |
| D2 | 通过 | `app.js:118` 至 `app.js:139` 按指标分类分组并显示色点和最近值；`data-rail-events` 在 `app.js:387` 的 change 处理器中更新状态并重绘。 |
| D3 | 待人工 | `app.js:109` 至 `app.js:116` 将事件独立成道，`app.js:137` 每序列独立等高，`app.js:79` 对同日或单点不连线；浏览器探针未执行。 |
| D4 | 待人工 | `app.js:107`、`app.js:246`、`app.js:335`、`app.js:374` 有点击/回车打开原始报告与 Esc 关闭；焦点恢复未实测。 |
| D5 | 通过 | `app.js:125`、`app.js:140` 只让已确认非私密检查进图并显示排除数量；demo 含私密样本。 |

### E. 临床试验四段链路

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| E1 | 通过 | `app.js:5`、`app.js:183` 明确保留“临床研究”一级入口，没有静默裁剪。 |
| E2 | 通过 | `app.js:183` 至 `app.js:197` 分设匹配、条件检索、收藏跟踪；`dsh/workbench.js:332` 至 `workbench.js:385` 的条件检索和排序不掺分数。 |
| E3 | 通过 | `app.js:34` 将 bootstrap 的 `trials` 写入真实候选池，`app.js:196` 至 `app.js:197` 用真实快照生成匹配卡；`dsh/live-trials.js:106` 至 `live-trials.js:130` 补齐四来源；相关测试通过。 |
| E4 | 通过 | `trial-match.js:58` 至 `trial-match.js:65` 处理缺值，`app.js:170` 统一调用；`test/trial-line.test.mjs:117` 至 `test/trial-line.test.mjs:124` 有回归测试。独立边界输出无 `"null"` 或错误 `"0"`。 |
| E5 | 待人工 | `app.js:251` 至 `app.js:257` 为右侧 drawer，`app.js:335` 至 `app.js:337` 有三关闭口，`app.js:374` 有 Esc；hash/history、焦点和固定内容顺序未实测。 |
| E6 | 通过 | `trial-match.js:45` 至 `trial-match.js:47` 保留未结构化条件，`app.js:153` 至 `app.js:155` 提示人工核对；`test/trial-line.test.mjs:99` 至 `trial-line.test.mjs:115` 断言其不进分母。 |
| E7 | 通过 | `trial-match.js:15` 至 `trial-match.js:56` 实现反向条件、疾病硬闸、少于 2 项不排名和靶点排除；对应测试通过。 |
| E8 | 通过 | `app.js:316` 至 `app.js:333` 只保存真实登记和本地跟踪状态；`dsh/workbench.js:739` 起拒绝不存在的快照登记。 |
| E9 | 通过 | check 链包含 `check-trial-snapshot.mjs` 与 `check-trial-matching.mjs`；快照三方计数一致为 0/0，36 条通道状态可读。 |
| E10 | 通过 | `app.js:185`、`app.js:205` 读取同一 `demo.snapshotMeta`，`dsh/workbench.js:520` 至 `workbench.js:525` 同时返回 snapshot 和 trials；设置与临床页不分成两套口径。 |

### F. 录入窗口

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| F1 | 通过 | `app.js:5`、`app.js:65`、`app.js:183`、`app.js:221` 至 `app.js:245` 给出各页入口；盘点见下表。 |
| F2 | 通过 | `app.js:221` 覆盖出血、检查、治疗、待问、医院、报告、医生计划和生活影响八类，治疗按每条保存。 |
| F3 | 待人工 | `app.js:244`、`app.js:378` 至 `app.js:380` 有取消、保存并继续、保存并关闭；真实提交和连续录入未测。 |
| F4 | 通过 | 普通表单 5 个字段，检查第二步 6 个字段；`app.js:378` 使用 `inputmode="decimal"`，并有必填与长度校验。 |
| F5 | 通过 | `app.js:222` 至 `app.js:232` 读取历史；`dsh/workbench.js:606` 至 `workbench.js:708` 追加 revision，`test/write-api.test.mjs:78` 至 `test/write-api.test.mjs:100` 实测旧版保留。 |
| F6 | 通过 | `app.js:65` 逐条列医院并提供历史/更正入口，不合并医院；通用多记录写入可保存联系方式或出处文本。 |
| F7 | 通过 | `app.js:237`、`app.js:244` 的原文仅来自用户输入；首页只复述已录入医生文本。 |
| F8 | 通过 | `app.js:65` 列表页只有一个 `button-primary` 添加入口，类型快捷项放在次级 `details`。 |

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
| G1 | 通过 | `schema/freeze-contract.md` 登记两份迁移 SHA-256；check 实测迁移连续、user_version 对齐、2/2 哈希一致。 |
| G2 | 通过 | `npm run check` 扫描 156 列、8 条禁词，判读列 0 命中；`check-schema-words` 通过。 |
| G3 | 通过 | `test/write-api.test.mjs:36` 至 `test/write-api.test.mjs:49` 比较 demo 与 SQLite 读模型的 profile/entry 字段集合；`demo/demo-data.js:32` 至 `demo-data.js:71` 使用同一形状。 |
| G4 | 通过 | 下方表由当前文件和 SQLite 只读查询取得。 |
| G5 | 通过 | `schema/0002_record_and_trial_state.sql:1` 新增 follow、revision、updated 等字段；未改冻结的 `0001_initial.sql`。 |

#### G4 SQLite 与文件现状

| 文件 | 字节 | user_version | 表数 | 关键行数 |
| --- | ---: | ---: | ---: | --- |
| `research/factor-vii-deficiency/factor-vii-deficiency_trials_2026.sqlite` | 49,152 | 0 | 2 | `trials=0`，`source_statuses=36` |
| `.runtime-ui/settings.sqlite` | 237,568 | 2 | 20 | `subjects=0`，`patient_record=0`，`record_revision=0`，`saved_trial=0`，`app_setting=1` |
| `.runtime-ui/patient-data/patient.sqlite` | 245,760 | 2 | 20 | `subjects=2`，`patient_record=15`，`record_revision=15`，`saved_trial=0` |

试验 JSONL 为 0 字节、0 行；manifest `recordCount=0`、`relevantCount=0`，四来源均 `FAILED`。报告不据此生成正向匹配或“没有研究”的结论。

### H. 红线复扫

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| H1 | 通过 | `app.js:26` 至 `app.js:27` 统一过滤私密与未确认；`app.js:44` 导出、`app.js:52` 看板、`app.js:302` AI 草稿复用过滤；`dsh/workbench.js:870` 至 `workbench.js:913` 服务端再次过滤并返回排除数。 |
| H2 | 待人工 | `check-wording` 静态扫描 19 个文件为 0 命中且自测 12/12；运行态全页禁词扫描未测。 |
| H3 | 通过 | 当前源文件未命中肿瘤分期、线序、疗效、粒缺、D+N；首页使用“距上次出血”等 FVII 语义。 |
| H4 | 通过 | `index.html:27` 明确“0 患者访谈 / 0 临床审核”；阈值、指南缺口与待核内容有来源或待核标识。 |
| H5 | 通过 | `app.js:55` 至 `app.js:58` 只复述已录入医生原文，没有系统生成的紧急处理指令。 |

### I. 回归与交付

| ID | 结论 | 证据与判断 |
| --- | --- | --- |
| I1 | 待人工 | 三条门禁和静态自测已取得；浏览器探针、装机加载与真实宿主交互没有结果，`docs/ACCEPTANCE.md:11` 至 `docs/ACCEPTANCE.md:64` 仍全部“未验证”。 |
| I2 | 通过 | `README.md:7`、`README.md:25`、`README.md:34`、`README.md:41`、`README.md:49` 有五个指定段落；`README.md:47` 明确 rc.2 截图待人工，旧图均改名为 `legacy-v0.1-*`。 |
| I3 | 通过 | `CHANGELOG.md:7` 至 `CHANGELOG.md:13` 逐条写明改动、原因和用户可见结果；tag/Release 仍仅准备草稿。 |
| I4 | 通过 | 本报告包含一句话总评、56 项四态表、待人工清单、P0 状态和回归数字。 |

## 四态汇总

| 分组 | 通过 | 失败 | 跳过 | 待人工 | 小计 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A. UI 风格 | 1 | 0 | 0 | 9 | 10 |
| B. 菜单 | 2 | 0 | 0 | 2 | 4 |
| C. 设置三 tab | 2 | 0 | 0 | 3 | 5 |
| D. 一图秀 | 2 | 0 | 0 | 3 | 5 |
| E. 临床四段 | 9 | 0 | 0 | 1 | 10 |
| F. 录入窗口 | 7 | 0 | 0 | 1 | 8 |
| G. 数据层 | 5 | 0 | 0 | 0 | 5 |
| H. 红线 | 4 | 0 | 0 | 1 | 5 |
| I. 回归交付 | 3 | 0 | 0 | 1 | 4 |
| **合计** | **35** | **0** | **0** | **21** | **56** |

第二轮为 **33 通过 / 2 失败 / 0 跳过 / 21 待人工**。第三轮关闭 B2 与 E4，新增通过 2 项，失败项降至 0。

## 剩余待人工项

1. A2、A3、A4、A5、A6、A7、A8、A9、A10：rc.2 截图、三档宽度、AI 拖动、模态点击和实际字号。
2. B3、B4：一级菜单与全部二级页真实点击。
3. C1、C2、C4：设置三 tab 的状态保持、真实字节 tile 和临床通道 modal 显示。
4. D1、D3、D4：238px rail、独立序列不变性、点弹层与焦点恢复。
5. E5：右侧浮窗三关闭口、hash/history 与固定内容顺序。
6. F3：三种保存按钮的真实提交与连续录入。
7. H2：运行态全页禁词扫描。
8. I1：完整浏览器探针与真实宿主结果。
9. 装机：`check-install` 报告当前 Desktop profile 未登记本包，需在获授权环境安装后复核。

## 当前 P0 状态

**P0 已清零。** 本轮没有 CRITICAL/HIGH 静态缺陷，B2 与 E4 均已关闭。这个结论只覆盖源码、门禁、测试和当前数据快照；21 个待人工项仍不允许把装机与完整 UI 验收写成通过。

## 结论

第三轮静态复审未发现剩余 P0。中心数缺值已经由纯函数和回归测试修复，完整临床静态链路可以关闭；下一步以浏览器和 Desktop 人工证据完成剩余 21 项。
