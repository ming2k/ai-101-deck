/**
 * Speaker notes shared by a live slide and its paper counterpart: the print page must say
 * the same thing as the interactive one, so both scenarios import from here.
 */

export const HARNESS_TIMELINE_NOTES =
  "一条时间线、30 个点：每按一次翻页键前进一个点，下方面板同步切换；也可以直接点圆点跳转。\n" +
  "讲法：每个点只念标题那一句，再用「还差什么」引出下一个点——每一步都是为了补上一步的短板。大黑点是里程碑，时间紧就快速跳过小点。\n" +
  "2022 会说：CoT → ReAct → ChatGPT\n" +
  "2023 会查会用工具：GPT-4/插件/RAG → AutoGPT → 函数调用 → 代码解释器 → Kimi 长文本 → GPTs\n" +
  "2024 会想会用电脑：Devin → GPT-4o → Artifacts → Cursor → o1 → Computer Use → MCP（重点：AI 界的 USB-C）\n" +
  "2025 真正干活：DeepSeek-R1 → Operator → Deep Research → Claude Code → Manus → MCP 成标准 & A2A → Codex/ChatGPT Agent → 上下文工程 → Agent Skills\n" +
  "2026 常驻成长组队：Cowork → OpenClaw → Hermes → 录屏即技能 → Multi-Agent 团队。\n" +
  "收尾一句：四年里模型的脑子在变聪明，但更大的变化是我们一直在给它开门、接手、装插座。";

export const AGENT_LIVE_NOTES =
  "现场演示。左边是客厅，右边是模型的 ReAct 轨迹：REASON（想）→ ACT（做）→ OBSERVE（看）。\n" +
  "注意：系统提示词里每一轮都带着「当前家居状态」，所以已经满足的它不会重复调——这也是上下文工程的一部分。\n" +
  "建议顺序：①「把窗帘拉开，放一首 Nobody Knows」（窗帘 + 音乐两个工具）②「关灯，只留音箱放音乐」③ 请观众出一个 ④「我要睡了：关灯、拉上窗帘、关音箱」。\n" +
  "对比：点「工具 已接上」把工具拔掉，再说一次「把灯关掉」，现场展示「会说」和「会做」的区别。\n" +
  "音乐是本地文件 public/music/nobody-knows.mp3；第一次点击页面会解锁浏览器音频。按 Esc 退出输入框后再翻页，「重来」恢复初始状态。";

