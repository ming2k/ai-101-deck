# AI，其实很简单 — 多场景演讲 Deck

React + Motion 幻灯片，一场 45 分钟的 AI 入门讲座。一套内容源同时服务三种交付渠道：**网站在线阅读**、**线下双屏演讲**、**PDF 导出 / 实体打印**。

[English](README.md) · [文档索引](docs/index.md)

## 快速开始

```bash
npm install
npm run dev                        # 一个 dev server，三个入口都能开（HMR + /api/agent 代理）
npm run dev:web                    # …启动后直接打开阅读版
npm run dev:present                # …启动后直接打开演讲版
npm run dev:print                  # …启动后直接打开打印视图
npm run lint                       # Biome：lint + 格式检查，警告即失败
npm test                           # 代理契约、dev server、幻灯片与 Provider 逻辑、部署配置
npm run smoke                      # 构建后用真实浏览器跑三个入口
npm run verify                     # lint + 类型检查 + 测试 + 冒烟，与 CI 完全一致
npm run typecheck                  # tsc 类型检查（不产出文件）
npm run build && npm run preview   # 正式演讲：字体、图片、音频全内置，断网可用
npm run pdf                        # 电子传阅版 PDF（16:9，含章节书签）
npm run pdf:paper                  # 纸质省墨版 PDF（A4 横向、纯白底、高对比度）
npm run pdf:handout                # 演讲讲义版 PDF（A4 纵向：幻灯片 + 讲稿备注 + 笔记线）
npm run pdf:all                    # 一次构建并导出全部 3 个版本
npm run qr                         # 按 site.config.mjs 重新烘焙两个结尾页二维码
npm run og                         # 用真实标题页重新烘焙社交预览卡
```

需要 Node.js 22.12+（Vite 8），无需全局 CLI；只有 `npm run pdf` 额外需要本机已安装 Chrome / Chromium（`npm run og` 用同一个浏览器）。

dev server 直接在**真实地址**上提供服务：`http://localhost:5173/ai-101-deck/`。挂载路径来自 `site.config.mjs`，因此本地能点通的链接，线上一定也点得通。

---

## 三种渠道，四种外壳

每个场景都是**独立的 HTML 入口与独立产物**：一份 slides 目录、三套集合、三份构建。打开在线阅读版不会下载讲者控制台或打印预设，`print.html` 也不会下载现场 Agent 演示。

| 场景 | 入口 | 页数 | 用途 |
| :--- | :--- | :--- | :--- |
| 网站 / 游客游览 | `/`（`index.html`） | 28 | 在线阅读：悬浮 HUD、正文可选中 |
| 演讲 · 观众屏 | `/present.html` | 30 | 纯净演讲：无 HUD、闲置隐藏光标、屏幕常亮 |
| 演讲 · 讲者台 | `/present.html?presenter` | 30 | 讲者控制台，与观众屏 1:1 对齐 |
| 打印 / PDF | `/print.html` | 28 | 静态打印视图，强制浅色，全部步进展开 |

`web` 与 `print` 都会省略两个纯现场页（举手互动页、自由交流封底）；`print` 还会把两个强交互页替换为专用静态页，因此组件里不需要任何 `isPrint` 分支。每个场景只有一个 URL：旧的单页参数 `?present` / `?presenter` / `?print` 已彻底移除。详见 [框架架构](docs/architecture.md) 与 [设计决策](docs/decisions.md)。

### 1. 在线阅读（`web`，默认）

- **悬浮导航 HUD**：鼠标移动时底部浮现极简控制栏（翻页、大纲 `G`、深浅色、指向打印入口的 PDF 链接、全屏、快捷键），静止后自动淡出；按 `H` 随时开关。阅读版刻意不提供通往讲者控制台的入口——那是演讲场景的东西。
- **文本可选中**：桌面端可直接选中复制正文与提示词。
- **默认无障碍**：翻页与章节会向屏幕阅读器播报，浮层是带焦点管理的标准对话框，`prefers-reduced-motion` 下关闭转场动画。细节见 [架构 §7](docs/architecture.md#7-accessibility-contract)。
- **Agent 演示页**（`#/agent-live`）：挂载时探测 `GET /api/agent`。
  - 若宿主已配置 Key，直接走服务端代理。
  - 若未配置（例如纯静态部署），自动出现引导表单，默认预填 **DeepSeek**（`https://api.deepseek.com/v1` + `deepseek-chat`），也支持 OpenAI、通义千问、Kimi 或任意 OpenAI 兼容的 `Provider URL + Key + Model`。点击「检测并启用」会用真实探测请求校验，Key 仅保存在浏览器本地，不会上传。
  - 随时可点「先用离线演示体验」切到本地确定性 ReAct 规划器。
- **子路径部署**：发布地址写在 `site.config.mjs` 里。资源、入口互链与 Agent 接口都走 `import.meta.env.BASE_URL`，同一份源码既能构建到默认的 `/ai-101-deck/`，也能用 `VITE_BASE=…` 换到别的前缀。

### 2. 线下演讲（`present` / `presenter`）

- **纯净演讲模式**：打开 `/present.html` 即无 HUD；光标静止 2 秒后隐藏，并申请 **Screen Wake Lock** 防止投影休眠。
- **双屏讲者控制台**：按 `P`（或打开 `/present.html?presenter`）。两个窗口通过 `BroadcastChannel("ai-101-deck-v2")` 实时同步，消息带稳定 `slideId`、步进、黑屏状态与主题。
  - 顶部：已用时间、总计划时长、当前章节计划区间，以及配速提示（比计划快 / 进度正常 / 比计划慢）。
  - 按钮：计时、黑屏（黑屏时显示醒目横幅）、深浅色、翻页。
  - 备注区可用 `A-` / `A+` 或键盘 `-` / `+` 实时调整字号，并持久化。
- **Agent 页兜底**：有服务端 Key 时跑真实模型；断网或无 Key 时一键切到离线规划器，现场绝不冷场。

### 3. 打印与 PDF（`print`）

打印视图（`/print.html`）驱动三套预设，页面顶部的标签可实时切换预览：

| 预设 | 命令 | 规格 | 适用场景 |
| :--- | :--- | :--- | :--- |
| 电子传阅版 | `npm run pdf` | 1920×1080（16:9 无边距） | 保留暖纸底色；微信/邮件分发、网站下载 |
| 纸质省墨版 | `npm run pdf:paper` | A4 横向（297×210mm） | 纯白底、高对比度、细边框，激光打印直出不发灰 |
| 演讲讲义版 | `npm run pdf:handout` | A4 纵向（210×297mm） | 上半页幻灯片 + 下半页 `slide.notes` 与手写横线 |

- **每套预设均为 28 页**：省略两个纯现场页（举手互动、自由交流封底），两个强交互页替换为信息完整的静态页。
- **自动写入书签与元信息**：所有 PDF 都会写入文档元信息与章节书签大纲，采用 UTF-16BE，中文标题在 Preview / Chrome / Acrobat 中均无乱码。
- **输出位置**：PDF 落在 `export/`（已 git-ignore），不进 `dist/`——`dist/` 是可部署的站点，每次构建都会被清空。
- **常用参数**：`--no-build` 复用已有 `dist/`，`--out=~/Desktop/ai.pdf` 指定路径，`--preset=handout` 只导出一套，`CHROME_PATH=/path/to/chrome` 指定浏览器。

---

## 快捷键

| 按键 | 作用 |
| :--- | :--- |
| `→` `↓` `Space` `PageDown` `Enter` | 下一步，再下一页 |
| `←` `↑` `PageUp` `Backspace` | 上一步，再上一页 |
| `Home` / `End` | 第一页 / 最后一页 |
| `F` | 全屏 |
| `P` | 打开讲者控制台（仅演讲入口；备注、下一页、配速计时、远程黑屏） |
| `T` | 讲者窗口：开始 / 重置计时 |
| `+` / `-` | 讲者窗口：放大 / 缩小备注字号 |
| `B` 或 `.` | 黑屏（双屏同步） |
| `G` | 幻灯片总览网格：打开时定位到当前页，点击任意缩略图跳转 |
| `D` | 浅色 / 深色（双屏同步） |
| `H` | 显示 / 隐藏底部导航栏（仅阅读入口） |
| `?` | 快捷键说明弹窗 |
| `Escape` | 依次关闭帮助、总览、黑屏 |

输入框内的按键会被忽略，带 `Meta` / `Ctrl` / `Alt` 的组合键交还给浏览器。完整表格、手势与 URL 契约见 [控件与 URL](docs/controls-and-urls.md)。

## 深链

链接使用稳定 slide id，跨渠道路由和后续重排都不会失效：

```text
#/agent-live        客厅 Agent 演示
#/pretrain/2        指定页码与步数
```

slide id 是唯一的寻址方式：各场景页数不同，所以不提供数字页码形式。

## 单独的结尾页（`#/sign-off`）

整套 deck 有一页专属的收尾：两个并排的二维码——**更多关于我** → `https://hihusky.com/`，**演示文档** → `https://hihusky.com/ai-101-deck`——只配一行地址，其余全是留白。它是目录里真实存在的一页（`sign-off`，三套集合共用，永远排在最后），而不是塞进原有收尾页的页脚：现场它是大家收拾东西时留在屏幕上的那一页，PDF 里它就是大家举手机拍的那一页。页面在 `src/sections/SignOffSlide.tsx`，那对码在 `src/sections/QrSign.tsx`。

二维码在**构建期烘焙**，不在运行时找二维码服务：`npm run qr` 把每个网址编码一次，写进 `src/assets/qr-codes.ts`（纠错级别 M，四周留两个模块的静默区，一条 SVG path 一个码）。因此离线可用、深色主题可用、三套 PDF 预设也都能印出来。地址来自 `site.config.mjs`——它同时决定构建 base 与页面的 canonical URL，所以不会出现「码已经印好、站点却搬走了」。要换地址：改 `site.config.mjs`，跑 `npm run qr`，重新导出 PDF，一起提交。

`tests/site-config.test.ts` 会断言烘焙好的二维码与 `site.config.mjs` 仍然一致：这类漂移在 CI 里失败，而不是在纸上失败。

## 社交预览卡

整套 deck 唯一出现在别人时间线上的样子：`public/images/og-card.png`，由 `npm run og` 烘焙。它不是手绘插图——`scripts/generate-og.mjs` 用**真实的标题页**在 1200×630（各种 scraper 都会裁成的 1.91:1）下截图，截图时开启 reduced-motion，再把发布地址按 `site.config.mjs` 写到页面空着的那个角落。所以这张卡不会说出 deck 已经不再说的话、用的是 deck 自己的字体，站点搬走也不会继续在别人的时间线上贴旧地址。`index.html` 里的 `og:image` / `twitter:image` 是构建期由同一份配置填充的 `%DECK_OG_IMAGE%` 占位符；`tests/og-card.test.ts` 直接读 PNG 头，文件缺失或尺寸不对就失败，任何一个没有对应值的 `%DECK_*%` 占位符也会失败。

改完标题后重新生成：`npm run og`，然后把 PNG 一起提交。

## 环境变量

将 `.env.example` 复制为 `.env.local`（已加入 `.gitignore`）。除构建期开关外，其余变量仅服务端可见。

| 变量 | 必填 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `OPENCODE_API_KEY` | 启用现场 Agent 演示时 | — | 不会下发到浏览器 |
| `OPENCODE_BASE_URL` | 否 | `https://opencode.ai/inference/go/openai/v1` | OpenAI 兼容基地址 |
| `OPENCODE_MODEL` | 否 | `deepseek-v4.1-flash` | 转发给上游的模型名 |
| `AGENT_RATE_LIMIT_PER_MIN` | 否 | `20` | 每客户端每分钟请求数，管公平；`0` 表示关闭；dev server 始终不限流 |
| `AGENT_GLOBAL_LIMIT_PER_MIN` | 否 | `60` | 整场演示每分钟请求数，管账单；`0` 表示关闭 |
| `VITE_BASE` | 否 | `site.config.mjs` 的 `BASE_PATH`（`/ai-101-deck/`） | 把同一份构建挂到别处时使用 |

两道上限都会通过响应头公开（`X-RateLimit-Limit` / `-Remaining` / `-Reset`），`429` 带的是按窗口算出的 `Retry-After`，不是固定 60。

`.env.local` 只在服务启动时读取一次：修改后需重启 `npm run dev` / `npm run preview`。

## 部署

deck 发布在父站的**子路径**下——`https://hihusky.com/ai-101-deck/`——这个地址只写在 `site.config.mjs` 一处。

- **契约**：默认构建产出 `/ai-101-deck/` 开头的绝对资源路径，因此父站必须把前缀转发到本部署并**去掉前缀**。需要**两条**规则——纸上的二维码用的是无路径的裸形式，`/ai-101-deck/:path*` 匹配不到它。父站 Vercel 项目里：

  ```json
  { "rewrites": [
    { "source": "/ai-101-deck",         "destination": "https://<本部署>/" },
    { "source": "/ai-101-deck/:path*",  "destination": "https://<本部署>/:path*" }
  ] }
  ```

  dev server 与本构建对裸形式都会回 `308` 跳转到带斜杠的挂载点（`vite.config.ts` 的 `baseTrailingSlash`），所以那个二维码地址是在本地被测过的，不是只在线上才知道好坏。
- **Vercel**：`api/agent.ts`（edge runtime）、`installCommand: npm ci`，缓存与安全响应头（含仍允许 BYOK 直连任意 HTTPS 服务商的 CSP）都在 `vercel.json`。产物目录 `dist/`。
- **Cloudflare Pages**：`functions/api/agent.ts` 复用同一个处理器。
- **纯静态托管（无代理）**：上传 `dist/`，把 `VITE_BASE=/…/` 设成真实路径即可；Agent 页会走 BYOK 或离线演示，其余功能不受影响。
- **必需密钥**：在平台面板配置 `OPENCODE_API_KEY`（可选 `OPENCODE_BASE_URL`、`OPENCODE_MODEL`、`AGENT_RATE_LIMIT_PER_MIN`、`AGENT_GLOBAL_LIMIT_PER_MIN`），不要写进仓库。
- **边缘限流**：进程内两道上限只约束单个实例；全局那一层请加 Vercel Firewall / Cloudflare Rate Limiting 规则到 `/api/agent`。取舍与成本算术见 [Agent API §3](docs/agent-api-and-tools.md#3-limits-errors-and-abuse-control)。
- **CI**：`.github/workflows/verify.yml` 在每次 push 与 PR 上跑两个 job——`verify`（`npm ci && npm run lint && npm run typecheck && npm test`）与 `smoke`（`npm run build && npm run smoke -- --no-build`，用真实浏览器打开构建产物）。Node 版本取自 `.nvmrc`。

接口契约、限额与 5 个家居工具见 [Agent API 与工具](docs/agent-api-and-tools.md)。

## 文档

- [文档索引](docs/index.md) — 框架文档，共五页
- [框架架构](docs/architecture.md) — 画布、外壳、渠道、同步总线、无障碍、目录结构
- [幻灯片与版式](docs/slides-and-layouts.md) — `SlideDef`、步进语义、目录组合、版式组件、新增一页
- [控件与 URL](docs/controls-and-urls.md) — 模式、按键、手势、哈希路由、同步协议
- [Agent API 与工具](docs/agent-api-and-tools.md) — `/api/agent` 契约、工具、引擎、BYOK
- [设计决策](docs/decisions.md) — 为什么这样定画布、组合模型、Agent 三档与 PDF 预设

文档只覆盖框架本身；讲义内容在 `src/slides/` 与 `src/sections/` 里。

## 目录结构

```text
site.config.mjs   发布源站与子路径：构建 base、canonical URL、二维码地址、社交卡地址
index.html,       三个场景入口（MPA inputs，配置见 vite.config.ts）
present.html,
print.html
src/
  entries/        web.tsx / present.tsx / print.tsx —— 每个入口一套外壳 + 一套 slides
  slides/         shared.tsx（sections + SHARED_CATALOG）、live.tsx、present.tsx、web.tsx、
                  print.tsx（集合与序列）、notes.ts
  deck/           放映引擎：Stage、SlideView、Reveal、Deck、Presenter、PrintDeck、
                  compose、sync、mode、theme、entryUrls 与各类 Hook
  layouts/        Title、SectionTitle、Statement、Points、Compare、Flow、Placeholder
  sections/       各幕内容（模型与原理、Harness 演进、选产品、提示词）
                  + 结尾页、场景专用页与时间线数据
  assets/         qr-codes.ts —— 结尾两个二维码的静态数据（`npm run qr` 重新生成）
  agent/          Agent 概念、工具配置、BYOK Provider、离线回放、现场演示、纸面快照
  prompt/         提示词工具箱交互页
server/           与平台无关的 /api/agent 处理器（唯一实现）
api/, functions/  Vercel 与 Cloudflare Pages 入口
scripts/          export-pdf.mjs（无头 Chrome + pdf-lib 书签注入）、
                  generate-qr.mjs（网址 → 静态二维码路径）、
                  generate-og.mjs（标题页 → 1200×630 社交卡）、smoke.mjs（浏览器冒烟测试）、
                  find-chrome.mjs（浏览器定位）、setup-hooks.mjs（安装 git 钩子）
public/           images/、logos/、music/ —— 原样发布；`images/og-card.png` 是社交预览卡
tests/            vitest：代理契约、限流、客户端身份、平台入口、环境变量转发、真实 dev server、
                  幻灯片/时间线逻辑、BYOK、部署配置、二维码与部署地址一致性、社交卡
biome.jsonc       lint + 格式二合一；每一条偏离 `recommended` 的规则都写明理由
.editorconfig     统一的编辑器约定（Biome 也读它）
.githooks/        提交前钩子：`biome check --staged`（`npm install` 时自动装好）
.github/          CI：verify（lint/类型检查/测试）+ smoke（真实浏览器）
```

模块职责与文件边界详见 [架构 §8](docs/architecture.md#8-source-tree)。

## 许可

内容与代码供参考与复用。最后一页涉及的模型名称、价格与链接变动频繁，复用前请自行核实。
