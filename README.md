# AI，其实很简单 — 演讲 deck

React + Motion 幻灯片，一场 45 分钟的 AI 入门讲座，中文文案。

```
npm install
npm run dev                        # 排练
npm run build && npm run preview   # 正式演讲（字体已打包，离线可用）
npm run pdf                        # 导出 PDF
```

## 导出 PDF

`npm run pdf` 会先构建，再用本机 Chrome 无头打印 `?print` 视图，输出 `dist/ai-101-deck.pdf`（每页 1920×1080，共 29 页）。

- 用的是本机已安装的 Chrome，不额外下载浏览器；找不到时用 `CHROME_PATH=/path/to/chrome npm run pdf`。
- 复用已有构建：`npm run pdf -- --no-build`。
- 自定义输出位置：`npm run pdf -- --out=~/Desktop/ai.pdf`。
- 也可以手动打开 `http://localhost:5173/?print`，点「打印 / 存为 PDF」，打印时选「无边距、背景图形」。

## 字体

- 标题：Noto Serif SC（思源宋体），中英文使用同一字族；Source Serif 4 仅作回退。
- 正文与界面：Noto Sans SC（思源黑体），中英文使用同一字族；Inter 仅作回退。
- 通过 `@fontsource-variable` 本地打包，不依赖 Google Fonts 的在线请求；投影仪断网也能正常显示。

中英文混排统一使用 Noto 自带的拉丁字形，避免两套字形风格打架。版式上把英文固定为「结构性小标签」——封面、章节页、结尾页使用大写英文 eyebrow，正文标题与内容保持中文；大标题和金句不加句末标点。

## 修改内容

所有文案都在 `src/slides.tsx`。每页有 `section`、可选的 `steps`（点击逐条出现的数量）和 `notes`（讲者窗口里的备注）。
版式在 `src/layouts/`：Title、SectionTitle、Statement、Points、Compare、Flow、Placeholder。
章节页的英文小标签由 `SectionTitle` 的 `eyebrow` 控制，例如 `eyebrow="WHAT IS AI"`。

## 现场 Agent 演示（第 17 页）

第 17 页是一个真的 Agent：模型根据用户一句话，自己决定调用哪些工具，去控制客厅的灯、窗帘和音箱，并把 ReAct 轨迹（REASON → ACT → OBSERVE）实时显示在右边。

- **接口**：浏览器只请求同源的 `/api/agent`；Vite 中间件在服务端读取 `.env.local` 并转发到 OpenCode，API Key 不会进浏览器。`npm run dev` 和 `npm run preview` 都能用。
- **配置**：`.env.local` 里的 `OPENCODE_API_KEY`、`OPENCODE_BASE_URL`、`OPENCODE_MODEL`（默认 `deepseek-v4.1-flash`）。换 key 后重启开发服务器即可。
- **工具**：`set_light`、`set_curtain`、`set_speaker`、`play_music`、`pause_music`，定义在 `src/agent/config.ts`。
- **音乐**：`public/music/nobody-knows.mp3`（Ludovico Einaudi《Nobody Knows》）。浏览器要求先有一次点击才能播放，页面会在第一次点击时自动解锁音频。
- **对比实验**：右上角「工具已接上」可以拔掉工具，再让它执行同样的指令，现场看「会说」和「会做」的区别。

## 快捷键

| 按键 | 作用 |
| --- | --- |
| → ↓ Space PageDown | 下一页（先逐条显示，再翻页） |
| ← ↑ PageUp | 上一页 |
| F | 全屏 |
| P | 打开讲者窗口（备注、下一页、计时） |
| T | （讲者窗口）开始 / 重置计时 |
| B 或 . | 黑屏 |
| G | 全部幻灯片网格，点击跳转 |
| D | 浅色 / 深色 |
| Home / End | 第一页 / 最后一页 |

## 手机 / 平板

幻灯片是固定的 16:9 画布（1920×1080），整体缩放显示。所以手机上分两种情况：

- **横屏**：按屏幕高度铺满，左右滑动翻页；点左右侧前进、点左侧四分之一后退。
- **竖屏手机**：不把 16:9 硬塞进 390px 宽（正文会缩到 11px）。显示「请横屏观看」引导页，可以选「仍然竖屏查看」继续，之后底部保留「横屏观看」按钮，随时可以再打开引导。
- **竖屏平板**（宽度 600px 以上）不弹引导：按宽度缩放后仍然可读。

工具栏会吃掉不少高度，所以手机上同时引导全屏：

- 引导页的主按钮「横屏全屏观看」会请求全屏，并在支持的浏览器上尝试锁定横屏（Android）。
- 横屏后右上角保留一个「全屏」小按钮，随时可以进入 / 退出。
- iPhone 的 Safari 不支持网页全屏（iPadOS 16.4+ 和 Android 浏览器支持），所以 iPhone 上只引导横屏，不显示全屏按钮。

系统级的旋转锁定，网页无法解除；`screen.orientation.lock` 也只在 Android 全屏时可用。所以这里只做引导和尽力而为的自动横屏，不做强制。
