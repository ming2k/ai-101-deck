import { AnimatePresence, motion } from "motion/react";
import { useContext, useState, type PointerEvent } from "react";
import { Reveal, StepContext } from "../deck/Reveal";
import { ease } from "../deck/motion";

/* ── Slide 13: Harness Concept — Editorial Architectural Layout ─ */

const CONTROL_LOOPS = [
  {
    num: "01",
    en: "INPUT CONTROL",
    title: "控输入 · 喂给它什么",
    desc: "不靠人手工贴纸条，由程序自动去搜网页、读本地文件、调历史记忆，精准拼好它眼前的上下文。",
  },
  {
    num: "02",
    en: "THOUGHT CONTROL",
    title: "控思考 · 让它怎么想",
    desc: "不让它凭本能脱口而出，而是规定它先拆解计划、一步步推演、自己检查结果，不对就退回重想。",
  },
  {
    num: "03",
    en: "ACTION CONTROL",
    title: "控行动 · 接上真手脚",
    desc: "把模型输出的文字指令，转成调用接口、执行代码、点击屏幕的真实操作，再把执行结果喂回下一轮。",
  },
];

export function HarnessConceptSlide() {
  return (
    <div className="layout layout-harness-concept">
      <div className="hc-editorial-head">
        <p className="kicker accent">HARNESS · 给模型套上缰绳（流程控制）</p>
        <h2>模型只负责「算下一句」，现实却要「办成一件事」</h2>
        <p className="hc-editorial-lede">
          拥有了模型这团智力生产力之后，近四年的核心演进只有一件事：在模型外层设计一套<strong>流程控制（Harness）</strong>，把单次接话变成闭环干活。
        </p>
      </div>

      <div className="hc-editorial-cols">
        {CONTROL_LOOPS.map((c, i) => (
          <Reveal key={c.num} at={i} className="hc-editorial-col">
            <div className="hc-col-meta">
              <span className="hc-col-num tabular">{c.num}</span>
              <span className="hc-col-en">{c.en}</span>
            </div>
            <h3>{c.title}</h3>
            <p>{c.desc}</p>
          </Reveal>
        ))}
      </div>

      <Reveal at={2} className="hc-equation-bar">
        <span className="hc-eq-part">Model <i>智力生产力</i></span>
        <span className="hc-eq-sym">+</span>
        <span className="hc-eq-part is-accent">Harness <i>输入 · 思考 · 行动的流程控制</i></span>
        <span className="hc-eq-sym">=</span>
        <span className="hc-eq-result">今天所有的 AI 产品与 Agent 形态</span>
      </Reveal>
    </div>
  );
}

/* ── Slide 14: Harness Timeline — one track, 30 dots, one reading panel ─
 * Every press of the clicker moves to the next dot (slide steps = dots - 1).
 * Clicking / tapping a dot jumps there directly.                        */

type EventKind = "论文" | "产品" | "模型" | "技术" | "协议" | "开源项目" | "方法" | "趋势";

export type HarnessEvent = {
  date: string; // YYYY.MM
  short: string; // label under the dot — keep it tiny
  name: string;
  kind: EventKind;
  key?: boolean; // milestone: bigger dot, bold label
  headline: string;
  what: string;
  why: string;
  next: string;
};

export const HARNESS_EVENTS: HarnessEvent[] = [
  // ── 2022 · 会说 ──
  {
    date: "2022.01", short: "思维链", name: "思维链 CoT", kind: "论文",
    headline: "只加一句「一步步想」，AI 就变聪明了",
    what: "Google 发现：让模型先把推理过程写出来、再给答案，数学题正确率大幅提升。",
    why: "第一次证明：不改模型本身，只改「让它怎么想」，效果就能翻倍。",
    next: "但它只能闷头空想，查不了资料，也用不了工具。",
  },
  {
    date: "2022.10", short: "ReAct", name: "ReAct 循环", kind: "论文",
    headline: "想一步、做一步、看结果，再想下一步",
    what: "让模型按「思考 → 行动 → 观察」循环推进：先想该干嘛，再调工具，看完结果接着想。",
    why: "今天几乎所有 Agent 的心脏都是这个循环——待会儿现场演示的 Agent 也是。",
    next: "这时还只是论文，普通人根本摸不到。",
  },
  {
    date: "2022.11", short: "ChatGPT", name: "ChatGPT", kind: "产品", key: true,
    headline: "装进聊天框，两个月 1 亿人在用",
    what: "把只会续写文字的 GPT-3.5 包装成一问一答的对话框，并用人类打分教它好好说话。",
    why: "第一次，普通人不用学任何技术，打字就能用上大模型。",
    next: "知识停在训练那天、会一本正经地胡说，而且只能说、不能做。",
  },
  // ── 2023 · 会查 · 会用工具 ──
  {
    date: "2023.03", short: "GPT-4", name: "GPT-4 · 插件 · 联网检索", kind: "产品",
    headline: "能看懂图片，还能先上网查、再回答",
    what: "GPT-4 能读图；插件与联网检索（RAG）让它答题前先查资料，再把查到的内容放进眼前。",
    why: "「知识过期」第一次有了解法，企业知识库问答从这里起步。",
    next: "调插件靠提示词硬凑格式，经常出错。",
  },
  {
    date: "2023.03", short: "AutoGPT", name: "AutoGPT", kind: "开源项目", key: true,
    headline: "第一次让 AI 自己给自己派活",
    what: "只给一个总目标，它自己拆任务、自己搜索、自己写文件，一轮一轮跑下去。",
    why: "GitHub 几周破十万星，全世界第一次看见「自主 Agent」长什么样。",
    next: "很快翻车：脑子不够用，跑几步就绕圈、忘了初衷。",
  },
  {
    date: "2023.06", short: "函数调用", name: "Function Calling 函数调用", kind: "技术",
    headline: "AI 学会按标准格式「打电话」叫工具",
    what: "需要查天气、查订单时，模型输出一段格式严格的指令，由程序去真正执行。",
    why: "调工具从「碰运气」变成「稳定可靠」，AI 长出了标准化的手。",
    next: "每个软件都得单独写一套对接代码，生态各自为政。",
  },
  {
    date: "2023.07", short: "代码解释器", name: "Code Interpreter 代码解释器", kind: "产品",
    headline: "自己写代码、跑代码，帮你算数据、画图",
    what: "ChatGPT 里配了一台小电脑：上传表格，它写 Python 分析、画图，再把文件交给你。",
    why: "AI 第一次在对话里真正「动手干活」，而不只是给建议。",
    next: "只能待在一个封闭的小沙盒里，碰不到外面的世界。",
  },
  {
    date: "2023.10", short: "Kimi", name: "Kimi 长文本", kind: "产品",
    headline: "一次读完 20 万字，整本书直接塞进去",
    what: "月之暗面把上下文窗口拉到 20 万字：整份财报、整本小说直接丢给它读。",
    why: "「它只看得见眼前这页纸」——这页纸一下子变成了一整本书。",
    next: "读得多不等于会办事，多步骤的复杂任务依然搞不定。",
  },
  {
    date: "2023.11", short: "GPTs", name: "GPTs 自定义助手", kind: "产品",
    headline: "不写代码，人人都能捏一个专属 AI",
    what: "写一段「岗位说明」、传几份资料、接几个工具，就能做出自己的定制助手。",
    why: "提示词 + 知识 + 工具 = 一个专用助手，Agent 的雏形开始普及。",
    next: "本质还是一问一答，不会自己多步试错。",
  },
  // ── 2024 · 会想 · 会用电脑 ──
  {
    date: "2024.03", short: "Devin", name: "Devin · AI 软件工程师", kind: "产品",
    headline: "给 AI 配齐终端、浏览器和编辑器",
    what: "号称首个「AI 软件工程师」：在自己的云端电脑里写代码、看报错、自己修。",
    why: "AI 的工作台从「一个聊天框」升级成了「一整台电脑」。",
    next: "模型推理不够深，实际成功率不高，又慢又贵。",
  },
  {
    date: "2024.05", short: "GPT-4o", name: "GPT-4o 实时语音与视觉", kind: "模型", key: true,
    headline: "能听、能看、能实时对话，还能随时打断",
    what: "语音、图像、文字由同一个模型直接处理，对话延迟降到几百毫秒。",
    why: "交互从「打字」变成「开口说、开摄像头给它看」，像在跟真人聊天。",
    next: "反应快，但属于「脱口而出」，复杂推理还是容易错。",
  },
  {
    date: "2024.06", short: "Artifacts", name: "Claude Artifacts", kind: "产品",
    headline: "说一句话，旁边直接长出一个能用的小应用",
    what: "Claude 把生成的网页、图表、小游戏直接在对话旁边运行出来。",
    why: "AI 的产出从「一段字」变成「一个能点、能用的东西」。",
    next: "只能在预览窗里玩，还操作不了你真实的电脑。",
  },
  {
    date: "2024.08", short: "Cursor", name: "Cursor · AI 编辑器", kind: "产品",
    headline: "AI 住进代码编辑器，程序员集体换工具",
    what: "在编辑器里让 AI 读懂整个项目、跨文件改代码，你只需看一眼、点「接受」。",
    why: "AI 编程从「复制粘贴问答」变成「边写边改」，工作方式真正变了。",
    next: "仍要人一步步盯着、确认每一处改动。",
  },
  {
    date: "2024.09", short: "o1", name: "OpenAI o1 推理模型", kind: "模型", key: true,
    headline: "先打草稿、再交卷：AI 学会了慢思考",
    what: "回答前先在内部想几十秒：拆步骤、验算，发现错了就回头重来。",
    why: "补上了 AutoGPT 最缺的那块——脑子。长任务从此变得可行。",
    next: "思考过程不给看，而且一开始还不能边想边用工具。",
  },
  {
    date: "2024.10", short: "操控电脑", name: "Computer Use 操控电脑", kind: "技术",
    headline: "看着屏幕，自己动鼠标、敲键盘",
    what: "Claude 通过截图看懂屏幕，再控制光标点击、打字，像人一样用电脑。",
    why: "没有接口的老软件，从此也能被 AI 操作。",
    next: "看图点鼠标又慢又容易点错；有接口的软件需要更好的接法。",
  },
  {
    date: "2024.11", short: "MCP", name: "MCP 模型上下文协议", kind: "协议", key: true,
    headline: "AI 界的 USB-C：一个插口，接上所有工具",
    what: "Anthropic 开源的统一标准：任何软件、数据库按它做一次接口，所有 AI 都能直接插上用。",
    why: "过去 N 个 AI × M 个工具要写 N×M 套对接，现在各做一次就够；OpenAI、Google、微软随后全部跟进。",
    next: "零件到齐了：会想的脑子、会用的手、统一的插座——就差组装。",
  },
  // ── 2025 · 真正干活 ──
  {
    date: "2025.01", short: "DeepSeek", name: "DeepSeek-R1", kind: "模型", key: true,
    headline: "开源，还把思考过程摊开给你看",
    what: "用强化学习练出推理能力，并把「等等，我再算一遍」的思考过程完整展示出来。",
    why: "国内全民刷屏；顶级推理模型的价格被打下一个数量级。",
    next: "会想只是军师，还得把这颗脑子装进能干活的 Agent 里。",
  },
  {
    date: "2025.01", short: "Operator", name: "OpenAI Operator", kind: "产品",
    headline: "替你在网页上订餐、填表、下单",
    what: "给 AI 一个浏览器：它自己打开网站、点按钮、填信息，关键步骤再停下来问你。",
    why: "「AI 操控电脑」第一次以消费级产品的形态到达普通人手里。",
    next: "一步步点网页太慢，复杂任务需要更强的规划。",
  },
  {
    date: "2025.02", short: "深度研究", name: "Deep Research 深度研究", kind: "产品", key: true,
    headline: "十几分钟读上百个网页，交一份研报",
    what: "自己定检索方向，边读边换关键词，交叉核对来源，最后写成带引用的长报告。",
    why: "分析师两天的案头活，压缩到一杯咖啡的时间。",
    next: "只会查资料、写报告，不会替你改文件、写代码。",
  },
  {
    date: "2025.02", short: "Claude Code", name: "Claude Code · Vibe Coding", kind: "产品", key: true,
    headline: "住进命令行：自己读代码、改代码、跑测试",
    what: "没有界面的终端 Agent，能读写本地文件、执行命令，一直改到测试通过。同月 Karpathy 提出「Vibe Coding」。",
    why: "证明「好模型 + 简单的工具循环」最有效；不会写代码的人也开始做软件。",
    next: "黑底白字的终端，普通人还是不敢碰。",
  },
  {
    date: "2025.03", short: "Manus", name: "Manus 通用 Agent", kind: "产品", key: true,
    headline: "一句话交代，AI 在云电脑里自己干完",
    what: "给它一台云端虚拟机：自己开网页、写脚本、做图表，最后打包成品交给你。",
    why: "国内一码难求，普通人第一次直观看到「通用 Agent」干活的全过程。",
    next: "跑在云端，碰不到你自己电脑上的文件和软件。",
  },
  {
    date: "2025.04", short: "A2A", name: "MCP 成标准 · Google A2A", kind: "协议",
    headline: "工具有了插座，Agent 之间也能互相派活",
    what: "3 月 OpenAI 宣布支持 MCP，它成了事实标准；4 月 Google 推出 A2A，规定 Agent 之间如何自我介绍、分派任务、交付结果。",
    why: "MCP 解决「Agent 怎么用工具」，A2A 解决「Agent 怎么找别的 Agent 帮忙」。",
    next: "协议铺好了，接下来要让 Agent 走进人人在用的产品。",
  },
  {
    date: "2025.05", short: "Codex", name: "Codex · ChatGPT Agent", kind: "产品",
    headline: "一次派五个任务去后台，回来验收",
    what: "Codex 在云端并行跑多个编程任务；7 月 ChatGPT Agent 让国民级聊天框也能自己办事。",
    why: "用 AI 的方式从「盯着它打字」变成「派活、走开、回来验收」。",
    next: "每次都要重新交代规矩和步骤，经验没法复用。",
  },
  {
    date: "2025.06", short: "上下文工程", name: "上下文工程", kind: "方法",
    headline: "提示词工程，升级成「上下文工程」",
    what: "行业形成共识：比措辞更重要的，是在对的时机把对的资料、工具、记忆放到 AI 眼前。",
    why: "做好 AI 的核心，从「写一句好提示」变成「设计它能看到的一切」。",
    next: "什么都往里塞，上下文会臃肿，AI 反而变笨。",
  },
  {
    date: "2025.10", short: "Skills", name: "Agent Skills 技能包", kind: "方法", key: true,
    headline: "给 AI 装「技能包」，像给手机装 App",
    what: "把岗位手册和脚本打包成一个文件夹：平时只看一行简介，用到时才翻开完整说明。",
    why: "规矩不必全塞进提示词，按需加载，又省又准，还能跨平台分享。",
    next: "技能还得人来写；大家也缺一个一直在身边的私人 Agent。",
  },
  // ── 2026 · 常驻 · 成长 · 组队 ──
  {
    date: "2026.01", short: "Cowork", name: "Claude Cowork", kind: "产品",
    headline: "不会写代码的人，也能让 AI 管文件夹",
    what: "把 Claude Code 的能力做成桌面应用：授权一个文件夹，它自己整理发票、文档，产出表格和报告。",
    why: "自主 Agent 跨出程序员圈子，成了白领的日常工具。",
    next: "还得你主动打开它，它不会自己在后台待命。",
  },
  {
    date: "2026.01", short: "OpenClaw", name: "OpenClaw 本地常驻 Agent", kind: "开源项目", key: true,
    headline: "7×24 住在你电脑里，在聊天软件里喊它",
    what: "跑在你自己电脑上的常驻 Agent（前身 Clawdbot），在微信 / Telegram 发条消息就能让它操作电脑。",
    why: "从「人去找 AI」变成「AI 一直在身边」，GitHub 史上增长最快的项目之一。",
    next: "钥匙给得太多：误删文件、恶意插件，安全成了头号问题。",
  },
  {
    date: "2026.02", short: "Hermes", name: "Hermes 自进化 Agent", kind: "开源项目",
    headline: "干完活，自己记笔记、写 SOP",
    what: "Nous Research 开源：任务结束自动复盘，记住你的偏好，把成功流程写成新技能。",
    why: "流程不再只靠人写，AI 在干活中自己沉淀经验，越用越懂你。",
    next: "如果连「教」都不用写字，演示一遍就会呢？",
  },
  {
    date: "2026.06", short: "录屏学技能", name: "录屏即技能 · 安全沙盒", kind: "趋势",
    headline: "演示一遍就学会，危险操作先拦下",
    what: "你在屏幕上操作一遍，AI 自动转成可复用的技能；权限沙盒拦住高危动作，等人审批。",
    why: "带 AI 像带实习生：演示即教学，权限可控。",
    next: "单个 Agent 已经够强，超大项目需要一个团队。",
  },
  {
    date: "2026.10", short: "Swarm", name: "Multi-Agent 团队协作", kind: "趋势", key: true,
    headline: "一个总监 + 一群 Agent，分工开工",
    what: "主 Agent 拆任务、做验收，同时拉起研究员、程序员、测试员等子 Agent 并行干活。",
    why: "你面对的不再是一个 AI，而是一支由你指挥的 AI 团队。",
    next: "决定上限的不再是手速，而是你定义问题、判断好坏的能力。",
  },
];

const ERAS = [
  { year: "2022", label: "会说" },
  { year: "2023", label: "会查 · 会用工具" },
  { year: "2024", label: "会想 · 会用电脑" },
  { year: "2025", label: "真正干活" },
  { year: "2026", label: "常驻 · 成长 · 组队" },
].map((era) => {
  const first = HARNESS_EVENTS.findIndex((e) => e.date.startsWith(era.year));
  const count = HARNESS_EVENTS.filter((e) => e.date.startsWith(era.year)).length;
  return { ...era, first, count };
});

const N = HARNESS_EVENTS.length;
/** Horizontal centre of dot i, as a percentage of the track width. */
const xOf = (i: number) => ((i + 0.5) / N) * 100;

export function HarnessTimelineSlide() {
  const step = useContext(StepContext);
  const isThumb = step === Infinity;
  const stepIdx = isThumb ? 0 : Math.min(step, N - 1);
  // A click overrides the clicker until the next step change.
  const [picked, setPicked] = useState<{ idx: number; atStep: number } | null>(null);
  const active = picked && picked.atStep === step ? picked.idx : stepIdx;
  const ev = HARNESS_EVENTS[active];
  const era = ERAS.find((e) => ev.date.startsWith(e.year))!;
  const pick = (i: number) => setPicked({ idx: Math.max(0, Math.min(N - 1, i)), atStep: step });
  const stop = (e: PointerEvent) => e.stopPropagation();

  return (
    <div className="layout layout-htl">
      <header className="htl-head">
        <div>
          <p className="kicker accent">HARNESS 演进 · 2022 → 2026</p>
          <h2>四年 30 步：AI 从「会说」到「会干活」</h2>
        </div>
        <p className="htl-hint">
          <span className="htl-hint-dot is-key" /> 里程碑
          <span className="htl-hint-sep" />
          翻页键逐个前进，也可直接点圆点
        </p>
      </header>

      <div className="htl-track" onPointerDown={stop} onPointerUp={stop}>
        {ERAS.map((e) => (
          <div
            key={e.year}
            className={`htl-era ${e.year === era.year ? "is-current" : ""}`}
            style={{ left: `${(e.first / N) * 100}%`, width: `${(e.count / N) * 100}%` }}
          >
            <span className="htl-era-year tabular">{e.year}</span>
            <span className="htl-era-label">{e.label}</span>
          </div>
        ))}

        <div className="htl-line" />
        <motion.div
          className="htl-line-fill"
          initial={false}
          animate={{ width: `${xOf(active)}%` }}
          transition={{ duration: 0.45, ease }}
        />

        {HARNESS_EVENTS.map((e, i) => {
          const state = i === active ? "is-active" : i < active ? "is-past" : "is-future";
          return (
            <button
              key={i}
              type="button"
              className={`htl-node ${state} ${e.key ? "is-key" : ""} ${i % 2 ? "is-below" : "is-above"}`}
              style={{ left: `${xOf(i)}%` }}
              onClick={() => pick(i)}
              aria-label={`${e.date} ${e.name}`}
            >
              <span className="htl-node-label">{e.short}</span>
              <span className="htl-dot" />
            </button>
          );
        })}
      </div>

      <div className="htl-panel" onPointerDown={stop} onPointerUp={stop}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="htl-panel-inner"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease }}
          >
            <div className="htl-intro">
              <div className="htl-meta">
                <span className="htl-date tabular">{ev.date}</span>
                <span className="htl-kind">{ev.kind}</span>
                {ev.key && <span className="htl-kind is-key">里程碑</span>}
                <span className="htl-era-chip">{era.year} · {era.label}</span>
              </div>
              <h3 className="htl-name">{ev.name}</h3>
              <p className="htl-headline">{ev.headline}</p>
              <div className="htl-nav">
                <button type="button" disabled={active === 0} onClick={() => pick(active - 1)}>
                  ← 上一个
                </button>
                <span className="tabular">
                  {String(active + 1).padStart(2, "0")} / {N}
                </span>
                <button type="button" disabled={active === N - 1} onClick={() => pick(active + 1)}>
                  下一个 →
                </button>
              </div>
            </div>

            <dl className="htl-facts">
              <div className="htl-fact">
                <dt>它做了什么</dt>
                <dd>{ev.what}</dd>
              </div>
              <div className="htl-fact">
                <dt>为什么重要</dt>
                <dd>{ev.why}</dd>
              </div>
              <div className="htl-fact is-next">
                <dt>还差什么</dt>
                <dd>{ev.next}</dd>
              </div>
            </dl>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
