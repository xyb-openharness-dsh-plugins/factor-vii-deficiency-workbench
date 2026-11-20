# AI 对话面板合同 · M2 / M5

## 原型边界

`prototypes/v0.2` 右侧面板只演示开合、25–45% 宽度、按档案隔离的草稿和私密排除；页面明写「宿主模拟 · 非真实 DSH 会话」。点击「和 AI 讨论」仅填入草稿，不自动发送，不创建真实宿主会话。

## 生产接线验收

以 `customFrame` 宿主 `service` 为准：

1. 以 `ownsSession(currentSession())` 判断归属，不能用 `Boolean(conversation)`。
2. 无会话时 `service.newSession(workspaceId)`；`workspaceId` 优先 `service.defaultWorkspace?.()?.workspaceId`，没有时走宿主选目录提示。禁止 `ensureSession({})`。
3. 创建成功后显示宿主原生 `conversation` 并绑定本工作台。
4. 已有会话仅开合，id 不变。
5. Panel 组件体、任何 return 前调用订阅并在变化时重渲染。
6. 取消选择时不留空会话，工作台内提示重试。
7. 失败时显示原因。
8. 只填草稿，禁止 `input.submit()` 与 `send:true`。
9. 生成 `lib/client.js`、升版本、更新 CHANGELOG，静态契约、自测、打包及装机副本逐项复验。

无会话按钮必须可点；只有宿主缺 `newSession` 才禁用并给出原因。M2 不宣称这九条已在 Desktop 实机通过。
