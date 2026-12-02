import { AgentIntro, AgentRecipe } from "../agent/AgentSlides";
import { HarnessExtension } from "../agent/HarnessExtension";
import type { SlideBlueprint } from "../deck/compose";
import type { Section } from "../deck/types";
import { Title } from "../layouts";
import { PromptToolkit } from "../prompt/PromptSlides";
import { BuyingGuideSlide } from "../sections/BuyingGuideSlide";
import { HarnessConceptSlide } from "../sections/HarnessConcept";
import {
  AIHistorySlide,
  ContextSlide,
  InternMetaphor,
  ModelRosterSlide,
  PosttrainSlide,
  PretrainSlide,
  QuestionWall,
  ScalingLawSlide,
  WhatIsAI,
  WhatIsModel,
} from "../sections/IntroAndPrinciples";
import {
  ModelEvalSlide,
  ModelExperienceSlide,
  ModelMetricsSlide,
  ProductChoiceSlide,
} from "../sections/ProductAndModelChoice";
import {
  CopeWithAISlide,
  OutputFormatSlide,
  PromptJargonSlide,
  PromptRomeSlide,
} from "../sections/PromptTheoryAndOutput";
import { SignOffSlide } from "../sections/SignOffSlide";

/*
 * "AI Is Actually Simple" v3 — the shared content layer.
 *
 * `sections` is the act metadata every shell needs (page ranges, pacing budgets).
 * `SHARED_CATALOG` holds the slides more than one scenario shows; scenario-only pages live
 * next to their scenario (`live.tsx`, `present.tsx`, `print.tsx`) so no bundle has to carry
 * another scenario's components.
 */
export const sections: Section[] = [
  { id: "open", title: "开场", minutes: 3 },
  { id: "model", title: "模型与原理", minutes: 10 },
  { id: "harness", title: "给模型套上缰绳（流程控制）", minutes: 7 },
  { id: "agent", title: "做一个 Agent", minutes: 6 },
  { id: "choice", title: "选产品与选模型", minutes: 7 },
  { id: "prompt", title: "提示词与表现力", minutes: 8 },
  { id: "close", title: "应对与自由交流", minutes: 4 },
];

export const SHARED_CATALOG = {
  title: {
    section: "open",
    bare: true,
    notes:
      "停在封面破冰，不急着翻页。\n" +
      "「今天不讲代码，也不考试。只有一个要求：待会儿举手别害羞。」\n" +
      "「一个 AI 都没用过的举手——你们是今天的重点保护对象。」",
    content: <Title kicker="A GENTLE INTRODUCTION" title="AI 其实很简单" subtitle="不需要任何基础" />,
  },
  questions: {
    section: "open",
    notes:
      "作为开场引子：问问大家平时用 AI 时是不是也冒出过这些疑问。\n" +
      "不用急着给答案，先引起共鸣，顺势引出接下来的分享。",
    content: <QuestionWall />,
  },

  // ── Act 1 · Models and principles ─────────────────────────
  "what-is-ai": {
    section: "model",
    steps: 2,
    notes:
      "第一问：AI 到底是什么？先把缩写拆开：Artificial（人造的）+ Intelligence（智能）。\n" +
      "点一下：不是计算器那种死算，而是像人一样能理解、能推理、能举一反三。\n" +
      "再点一下：1956 年达特茅斯会议造出这个词时，初心特别纯粹——凡是人类智能能做到的事，能不能造一台机器也做到？",
    content: <WhatIsAI />,
  },
  "ai-history": {
    section: "model",
    steps: 2,
    notes:
      "为了造出这种「人造智能」，人类探索了整整七十年：\n" +
      "第一阶段（1950–1956）：图灵提出图灵测试，达特茅斯会议正式命名 AI。\n" +
      "点一下，第二阶段（前六十年）：人类想亲手把规则写进电脑（ELIZA、专家系统、深蓝），结果现实太复杂，规则永远写不完，两次陷入寒冬。\n" +
      "再点一下，第三阶段（2012 至今）：换了条路——不写死规矩，让机器自己从海量数据里学（深度学习 → AlphaGo → Transformer 大模型），终于走通了。而今天承载这种智能的内核，就叫「模型（Model）」。",
    content: <AIHistorySlide />,
  },
  "what-is-model": {
    section: "model",
    steps: 3,
    notes:
      "Model 是什么？英语里它有三个常见意思：T 台上的时装模特、风洞航模和建筑沙盘这种实体缩比模型，还有科学里的「预测机器」——比如天气预报给大气建模、导航给路况建模。\n" +
      "点最后一下：AI 里的 Model 就是第三种。天气模型预测下一场雨，AI 模型则只做一件事——根据上文，预测下一个最可能出现的词。",
    content: <WhatIsModel />,
  },
  "model-roster": {
    section: "model",
    notes:
      "揭晓主流模型厂商与当家最新模型全景表：\n" +
      "先区分「厂商（公司）」和「模型（发动机）」。\n" +
      "海外三强：Google DeepMind（最近更新极快：Gemini 4 系列、Gemini 3.8 Flash、生图神器 Nano Banana 2.1、视频 Veo 3）、OpenAI（GPT-6 系列与 o3/o4 推理）、Anthropic（写代码和审美天花板 Claude 5 / 4.6）。\n" +
      "国内第一梯队：DeepSeek（V4 / R1 性价比之王）、阿里千问 Qwen（全球最大开源矩阵 Qwen4-Max / 3.8）、字节豆包（Seed 2.0 Pro / 即梦）、月之暗面 Kimi（K3 超长文本）、智谱 GLM-5 与 MiniMax M3。",
    content: <ModelRosterSlide />,
  },
  intern: {
    section: "model",
    steps: 3,
    notes:
      "那一台「只猜下一个词」的预测机器，为什么能像人一样工作？用「小黑屋里的实习生」装下三个机制：\n" +
      "① 读遍全网（预训练）② 想讨你欢心（后训练）③ 没出过门（上下文）。\n" +
      "补一句底部提醒：这只是比喻，它不是人。",
    content: <InternMetaphor />,
  },
  pretrain: {
    section: "model",
    steps: 2,
    notes:
      "「今天天气真 ___」，大家脱口而出「好」。大模型做的就是这件事：一次只猜下一个词。\n" +
      "为了猜得准，它被迫学会语法、常识和套路——但它学的是「什么词最像会出现在这里」，不是「什么是真的」。",
    content: <PretrainSlide />,
  },
  "scaling-law": {
    section: "model",
    steps: 2,
    notes:
      "预训练是怎么决定模型智力的？靠的就是 Scaling Law（规模定律，俗称大力出奇迹）。\n" +
      "就像培养一个读书人，模型的聪明程度取决于三根杠杆：读了多少书（数据量）、脑容量有多大（参数量）、反复消化了多久（训练算力）。\n" +
      "点一下：当这三样东西成倍往上堆，智力会发生三级跳——从死记硬背，到能说会道，再到跨过临界点后「突然开窍（智力涌现）」，学会逻辑推理和举一反三。\n" +
      "再点一下：记住一个核心结论——预训练就是在给模型「长脑子」，它的先天智商上限在这一步就彻底定型了。",
    content: <ScalingLawSlide />,
  },
  posttrain: {
    section: "model",
    steps: 2,
    notes:
      "后训练（RLHF）的流程其实非常简单，就四步：\n" +
      "① 同一个问题让模型生成多个回答 → ② 人类标注员对比打分 → ③ 训练一个打分模型自动算分 → ④ 根据得分微调模型，分高的答法提高概率，分低的降低概率。\n" +
      "点一下看具体例子：问「怎么跟老板提加薪」，回答 A 叫人直接辞职，打 2 分被降权；回答 B 分三步给方案，打 9 分被强化。\n" +
      "再点一下：因为人类打分时偏爱礼貌、自信、顺着用户说的回答，模型在反复刷分后，就养成了这种说话习惯。",
    content: <PosttrainSlide />,
  },
  context: {
    section: "model",
    steps: 3,
    notes:
      "第三个机制是上下文：它只看得见你刚从门缝塞进去的那张纸条。\n" +
      "这就是为什么换新窗口它会忘、不知道今天的新闻、纸条没写的事只能靠猜。\n" +
      "也正因为裸模型有这三条局限，人们开始思考：怎么在模型外面套一层流程控制，去真正「驾驭」它？这就进入了 Harness 时代。",
    content: <ContextSlide />,
  },

  // ── Act 2 · Putting a harness on the model (process control) ──
  "harness-concept": {
    section: "harness",
    steps: 2,
    notes:
      "模型本身只负责「给一段字、算下一句」，但现实里的任务需要「办成一件事」。\n" +
      "所以拥有了模型这团智力生产力之后，接下来最重要的就是 Harness（流程控制）——在模型外层管住三件事：\n" +
      "① 控输入（自动拼好它眼前的上下文） → 点一下 ② 控思考（先拆计划、自我检查） → 再点一下 ③ 控行动（把文字指令变成调接口、跑代码的真实动作）。\n" +
      "底层模型 + 外层流程控制，就构成了今天所有 AI 产品与 Agent 的形态。",
    content: <HarnessConceptSlide />,
  },
  "agent-what": {
    section: "agent",
    steps: 3,
    notes:
      "先接上一页的公式：AI 产品 = 模型 + Harness 工程。Agent 不是新物种，它也是 AI 产品，只是 Harness 工程做得更完整。\n" +
      "Agent 的 Harness 里最关键的是两块：上下文工程 + ReAct 循环。\n" +
      "点一下：上下文工程，就是把模型需要看见的一切拼进同一个窗口——system 提示词、工具说明书、用户提示词、AI 响应。每一轮都由代码重新拼好；工具结果也会作为一条新消息再拼回来。\n" +
      "再点一下：ReAct 循环——想（下一步做什么）→ 做（输出工具调用）→ 看（读工具返回）→ 写回上下文，再想一轮。模型只负责决定调谁，真正动手的是程序里的函数。\n" +
      "最后收束：Agent 主要工作的两大 Harness 工程，是上下文工程和 ReAct——一个决定看见什么，一个决定怎么一步步做。",
    content: <AgentIntro />,
  },
  "agent-how": {
    section: "agent",
    steps: 2,
    notes:
      "这一页是上下文工程的具体样子：把系统提示词和工具说明书拆开看。左边是系统提示词的 6 条工作说明——身份、任务、规则、思考、边界、语气；右边是 5 个工具的说明书。\n" +
      "点一下：右边每个工具都写清了三件事——名字、用途、参数格式。它们会和系统提示词、用户这句话一起，被拼进同一个上下文窗口。\n" +
      "最后收束：这两张清单 + 用户这句话，就是模型这一轮看见的全部。先调哪个、要不要再来一轮，交给 ReAct——下一页现场演示。",
    content: <AgentRecipe />,
  },
  "harness-extension": {
    section: "agent",
    steps: 1,
    notes:
      "Agent 的 Harness 还在继续长：AGENTS.md、SKILL.md、MCP。\n" +
      "但它们不是三种魔法，本质上都是往上下文里加东西：\n" +
      "AGENTS.md 是项目规矩，常驻在上下文里；\n" +
      "SKILL.md 是操作手册，先只放 name + description，命中后才加载全文；\n" +
      "MCP 是工具插座，工具名和参数说明进上下文，真正的执行在外部系统里。\n" +
      "收尾：模型本身没变，变的是它眼前多了什么。",
    content: <HarnessExtension />,
  },

  // ── Act 4 · Choosing products and models ──────────────────
  "product-choice": {
    section: "choice",
    steps: 1,
    notes:
      "第五问：我该怎么选 AI 产品？\n" +
      "所有产品拆开都是「模型能力 + Harness 工程」，底层模型决定了智力上限。\n" +
      "点一下核心结论：如果一个产品产出不达预期，直接换更强的模型/产品，收益远高于一开始纠结选谁。",
    content: <ProductChoiceSlide />,
  },
  "model-eval": {
    section: "choice",
    notes:
      "怎么判断一个模型强不强？先讲清楚：厂商发布模型时都会附一张 benchmark 跑分表，但那只是厂商自报的「成绩单」，不是标准答案。\n" +
      "① Benchmark：把模型拉去做同一套题（数学、科学、代码、多模态），分数越高说明这类题越拿手；但要小心题目泄漏、设置不一致和挑题。\n" +
      "② Elo：LMArena 那种盲测擂台，同一个问题两个匿名模型各答一版，人类盲选更好的，累计成排位分；更接近真实偏好，但会被文风和排版讨好。\n" +
      "③ 两个入口：arena.ai 看人类盲测的细分榜；artificialanalysis.ai 看独立复测的跑分、速度、首字延迟和价格。\n" +
      "收尾：榜是地图不是终点，按你要做的事看对应细分榜。",
    content: <ModelEvalSlide />,
  },
  "model-experience": {
    section: "choice",
    notes:
      "为什么同样聪明的模型，用起来差别很大？\n" +
      "跑分只决定上限，日常体感由三个指标决定：TTFT（首字延迟）、TPS（每秒出字）、缓存命中率。\n" +
      "先建立直觉：等多久才开口、说出来有多快、重复的内容要不要每次重算。下一页逐个拆开。",
    content: <ModelExperienceSlide />,
  },
  "model-metrics": {
    section: "choice",
    notes:
      "TTFT：从发请求到第一个 token。<1 秒很跟手，1–3 秒正常，超过 5 秒会以为卡死；上下文越长、模型先思考、网络越远都会变慢。\n" +
      "TPS：首字之后每秒生成多少 token。<10 明显一字一字蹦，20–40 正常，>40 很流畅；长文输出优先挑高 TPS。\n" +
      "缓存命中率：重复的提示词/文档能不能直接复用。命中越高，首字越快、长对话越便宜；固定说明放最前、长文档先传一次再追问。\n" +
      "最后给一个总公式：总等待 ≈ TTFT + 输出长度 ÷ TPS，缓存命中把重复计算直接省掉。",
    content: <ModelMetricsSlide />,
  },

  // ── Act 5 · Prompts and expressiveness ────────────────────
  "prompt-rome": {
    section: "prompt",
    notes:
      "第七问：提示词怎么写？\n" +
      "先给总心法：目的驱动，条条大路通罗马。罗马是你的目的地，AI 有无数条路能到；你的工作不是替它走路，而是说清「到哪儿算到」+「哪些路不要走」。\n" +
      "三段结构：① 目的（交付物 / 受众 / 验收标准）② 引导（步骤 / 结构 / 范例）③ 限制（禁止项 / 范围 / 长度）。\n" +
      "对比一句就够：左边「帮我写个复盘」只是话题，右边才说清交给谁、多长、什么算写好。\n" +
      "最后落到下面那句：目的 = 交付物 + 受众 + 验收标准——说清它，剩下 999 条路让它自己排除。",
    content: <PromptRomeSlide />,
  },
  "prompt-jargon": {
    section: "prompt",
    notes:
      "承上：刚才说「过程要引导」，那用什么词引导最有效？答案是行业黑话。\n" +
      "为什么管用，三条：注意力锁定（精准词把注意力拉进对应知识区）、概率收窄（从 1000 种平庸接法收到最专业的一小撮）、样本密集（语料里有大量高质量范例，且语义边界清晰）。\n" +
      "四个领域各念一行：设计「要高级感」→ 视觉层级 / 留白 / 8pt 栅格；写作「写清楚点」→ 金字塔原理 / 结论先行；数据「数据不对」→ 口径 / 维度 / 粒度；代码「代码太乱」→ 单一职责 / 幂等 / 圈复杂度。\n" +
      "收尾务必讲那句提醒：行话要真懂再用——用错术语，等于把它指向错误的知识区，它只会更自信地跑偏。",
    content: <PromptJargonSlide />,
  },
  "prompt-toolkit": {
    section: "prompt",
    notes:
      "留时间给大家拍照。这一页不是六句咒语，而是六个「有名字的原则」——你只要说出名字，它就能调出成熟的做事方式。\n" +
      "重点讲三个：最佳实践（最通用）、不妥协（防注水、防假完成）、Minimalism（删到不能再删）。\n" +
      "奥卡姆剃刀管「解释」：能用一个原因解释的别编三个；KISS 管「第一版」：先做能用的，别提前优化；费曼技巧管「讲明白」：讲到十岁孩子能懂。\n" +
      "底部三句随身补丁可以顺手带过：先问再做、唱个反调、防胡说。点任意卡片可直接复制。",
    content: <PromptToolkit />,
  },
  "output-format": {
    section: "prompt",
    steps: 2,
    notes:
      "很多人觉得 AI 对话太朴素了——那是因为你只让它吐纯文本。\n" +
      "按场景升级格式：随手聊用 Plain Text，知识沉淀用 Markdown，需要展示和汇报时直接让它吐一个单文件 HTML，表现力直接拉满。",
    content: <OutputFormatSlide />,
  },

  // ── Closing · Responding to AI and open floor ─────────────
  "cope-with-ai": {
    section: "close",
    steps: 3,
    notes:
      "最后一问：面对 AI，我该怎么办？\n" +
      "答案是成为综合交叉的「复合型人才」。单一技能的门槛被 AI 拉平了，但定义问题、跨界串联、审美与对结果负责，依然是人的核心护城河。",
    content: <CopeWithAISlide />,
  },
  // Live-only slide: hand the remaining time to the audience for discussion, sharing and
  // questions (not a formal Q&A). There is no "live room" when reading online, so this id
  // is absent from WEB_SEQUENCE below.
  "buy-cheaper": {
    section: "close",
    notes:
      "最后一页：不急着关投影，这一页留在屏幕上让大家拍照。\n" +
      "三条省钱路线：① OpenCode / CommandCode 这类 coding agent 套餐，价格比官方订阅低，一个入口能切多颗模型，背后多是中转站，按量付费、人民币结算；② Gemini 新用户 / 学生价常常打到一两折，先用免费额度试，注意优惠多在首期；③ github.com/anthropics/skills，官方技能包，SKILL.md 就是「按需加载的操作手册」。\n" +
      "底部是参考链接，请现场拍下来：本场讲稿源码 github.com/ming2k/ai-101-deck；两个评测入口 arena.ai/leaderboard 和 artificialanalysis.ai；官方技能包 github.com/anthropics/skills。\n" +
      "一句提醒：中转站先小额试，敏感的聊天记录别传给第三方；价格每周都在变，下单前自己核一次。",
    content: <BuyingGuideSlide />,
  },

  // ── Sign-off · the dedicated last page ────────────────────
  // Its own page rather than a footer on the closing content pages: on stage it is the
  // slide that stays up while people leave, and in the PDF it is the page people photograph.
  "sign-off": {
    section: "close",
    notes:
      "真正的最后一页，只有两个二维码：左边是「更多关于我」（个人网站），右边是「演示文档」（这场分享的讲义）。\n" +
      "等大家在上一页拍完省钱清单再翻到这里，只说一句：「想继续看的，扫这两个码。」\n" +
      "然后把这一页留在屏幕上，让大家边扫边问问题。",
    content: <SignOffSlide />,
  },
} satisfies Record<string, SlideBlueprint>;
