# 疾病概要 Ego Lite HTTP 验证

验证日期：2026-11-20  
目标原型：`http://127.0.0.1:8124/prototypes/v0.2/index.html`  
Ego Lite task space：`6`，page `p1`

## 结果

本轮通过临时 HTTP listener 提供本仓原型，并由 Ego Lite 在真实浏览器中复现疾病概要探针 P1–P9。结果为 **9/9 通过**：

- P1：顶栏与首页状态卡两个可见「?」入口。
- P2：同一整页面板按 `definition / evidence / landscape / trend` 四段顺序显示，每段有来源行。
- P3：1280×860 视口内为整页面板，约 `1243×825`。
- P4：浏览器 Back 关闭一层并返回原型页。
- P5：返回与关闭是两个独立可见节点。
- P6：关闭后焦点回到触发按钮，滚动位置不变。
- P7：Esc 关闭一层，页面仍存活。
- P8：四段来源齐全，趋势文案禁词 0 命中。
- P9：1280、900、390px 三档无横向错位；移动端表格可在自身容器内滚动。

结构化结果：

- `docs/ego-primer-http-result.json`
- `docs/ego-primer-selftest-http.json`

截图：

- `docs/shots/rc.2-disease-primer-http-1280.png`
- `docs/shots/rc.2-disease-primer-http-390.png`
- `docs/shots/rc.2-disease-primer.png`

## 负控

在同一 Ego Lite HTTP 页面注入三个缺陷：

1. 把整页面板缩成非全屏层，P3 失败。
2. 移除「返回」独立按钮，P5 失败。
3. 加入“有望、未来可期”，P8 失败。

负控结果在 **P3、P5、P8** 变红，说明上述断言能区分正反例。

## 证据边界

这是一次 Ego Lite 对探针逻辑的直接 HTTP 页面复现，不能写成仓库官方 `scripts/probe-disease-primer.mjs` 进程已在当前环境独立跑通。官方脚本尝试受到沙箱本地端口和 Chrome 启动路径限制；因此当前证据证明的是本仓原型页面在上述真实浏览器断言下的结果，不证明探针脚本包装层或 Desktop 宿主加载。

Desktop 实际 profile 安装、重启后加载、原生宿主目录选择器、新建档案真实点击与原生 AI conversation 挂载仍需另行验证。
