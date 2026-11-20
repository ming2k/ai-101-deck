import { motion } from "motion/react";
import { useContext } from "react";
import { ease } from "../deck/motion";
import { Reveal, StepContext } from "../deck/Reveal";

/* ── Slide 2: Question Wall (Non-interactive Editorial Bento) ─ */

type QuestionItem = {
  num: string;
  text: string;
  span: "span-3" | "span-4" | "span-5" | "span-6";
};

const QUESTIONS: QuestionItem[] = [
  { num: "01", text: "AI 是什么？", span: "span-3" },
  { num: "02", text: "模型是什么？", span: "span-3" },
  { num: "03", text: "为什么 AI 总是一本正经的胡说八道？", span: "span-6" },
  { num: "04", text: "Agent 是什么？", span: "span-4" },
  { num: "05", text: "Harness 是什么？", span: "span-4" },
  { num: "06", text: "AI 变化太快根本学不完", span: "span-4" },
  { num: "07", text: "用户该怎么选择模型？", span: "span-4" },
  { num: "08", text: "提示词到底怎么写？", span: "span-4" },
  { num: "09", text: "面对 AI，我该怎么办？", span: "span-4" },
];

export function QuestionWall() {
  const isThumb = useContext(StepContext) === Infinity;

  return (
    <div className="layout layout-qwall">
      <div className="qwall-head">
        <div>
          <p className="kicker accent">BEFORE WE START</p>
          <h2>你心里是不是也有过这些问题？</h2>
        </div>
      </div>

      <div className="qwall-bento qwall-bento-8">
        {QUESTIONS.map((q, i) => (
          <motion.div
            key={q.num}
            className={`qwall-card ${q.span}`}
            initial={isThumb ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: isThumb ? 0 : i * 0.05, ease }}
          >
            <span className="qwall-watermark tabular" aria-hidden>{q.num}</span>
            <p className="qwall-text">{q.text}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ── Slide 3: What is AI? (Word & Original Meaning) ────────── */

export function WhatIsAI() {
  return (
    <div className="layout layout-whatisai">
      <p className="kicker accent">AI 是什么</p>
      <h2>拆开这个词，本意就是「人造智能」</h2>

      <div className="ai-etymology">
        <div className="ai-word-card">
          <div className="ai-word-head">
            <span className="ai-letter">A</span>
            <div>
              <span className="ai-word-en">Artificial</span>
              <h3>人造的</h3>
            </div>
          </div>
          <p>
            不是自然演化出来的生物大脑，而是人类用代码、算力与工程<strong>亲手造出来的机器</strong>。
          </p>
        </div>

        <div className="ai-word-plus">+</div>

        <Reveal at={1} className="ai-word-card is-accent">
          <div className="ai-word-head">
            <span className="ai-letter">I</span>
            <div>
              <span className="ai-word-en">Intelligence</span>
              <h3>智能</h3>
            </div>
          </div>
          <p>
            不只是像计算器那样按死规矩算数，而是像人一样能<strong>理解语言、推理判断、举一反三</strong>。
          </p>
        </Reveal>
      </div>

      <Reveal at={2} className="ai-origin-banner">
        <span className="kicker accent">1956 · 达特茅斯会议 · 这个词诞生时的本意</span>
        <p>
          十位科学家凑在一起立下了一个梦想：<strong>「凡是人类智能能做到的事，能不能造一台机器也做到？」</strong>
        </p>
      </Reveal>
    </div>
  );
}

/* ── Slide 4: Human Exploration of AI (History) ────────────── */

const AI_EXPLORATION = [
  {
    era: "1950 — 1956",
    tag: "发问与命名",
    title: "机器能思考吗？",
    milestones: [
      { year: "1950", name: "图灵测试", desc: "隔墙聊天分不出真假，就算有智能" },
      { year: "1956", name: "达特茅斯会议", desc: "正式造出 Artificial Intelligence 一词" },
    ],
    verdict: "人类第一次把「造出智能」当成严肃的科学目标。",
  },
  {
    era: "1956 — 2010s",
    tag: "第一条路 · 教它规矩",
    title: "人亲手写规则",
    milestones: [
      { year: "1966", name: "ELIZA", desc: "靠句式模板接话的初代聊天机器人" },
      { year: "1980s–97", name: "专家系统 · 深蓝", desc: "把人类经验写成成千上万条 if-else" },
    ],
    verdict: "下棋能靠穷举赢，但现实世界太复杂，规则永远写不完，两次陷入寒冬。",
  },
  {
    era: "2012 — 至今",
    tag: "第二条路 · 让它自己学",
    title: "从海量数据里长出来",
    milestones: [
      { year: "2012–16", name: "深度学习 · AlphaGo", desc: "不教死规矩，喂数据让神经网络自己悟" },
      { year: "2017–22", name: "Transformer · 大模型", desc: "读遍全网文字，大力出奇迹，突然听懂人话" },
    ],
    verdict: "路终于走通了——而今天承载这种人造智能的核心，就叫做「模型（Model）」。",
    highlight: true,
  },
];

export function AIHistorySlide() {
  return (
    <div className="layout layout-ai-history">
      <p className="kicker accent">人类对「人造智能」的探索</p>
      <h2>七十年探索：从「手写规矩」到「自己学会」</h2>

      <div className="ai-history-grid">
        {AI_EXPLORATION.map((stage, i) => (
          <Reveal
            key={stage.era}
            at={i}
            className={`ai-history-card ${stage.highlight ? "is-accent" : ""}`}
          >
            <div className="ai-history-top">
              <span className="ai-history-era tabular">{stage.era}</span>
              <span className="ai-history-tag">{stage.tag}</span>
            </div>
            <h3>{stage.title}</h3>
            <ul className="ai-history-list">
              {stage.milestones.map((m) => (
                <li key={m.name}>
                  <span className="ai-history-year tabular">{m.year}</span>
                  <div>
                    <b>{m.name}</b>
                    <span>{m.desc}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="ai-history-verdict">{stage.verdict}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/* ── Slide 5: What is a Model? (Editorial Photo Triptych) ──── */

const MODEL_SENSES = [
  {
    sense: "SENSE I · 展示的范本",
    en: "Fashion Model",
    title: "时装模特",
    desc: "T 台上展示服装穿搭的人选——给你看「穿出来是什么样」。",
    img: "/images/model-runway.jpg",
    caption: "Runway Show · 时装周秀场",
  },
  {
    sense: "SENSE II · 物理的替身",
    en: "Scale Model",
    title: "实体缩比模型",
    desc: "风洞里的航模、建筑沙盘——把庞大的现实浓缩起来，拿来做实验。",
    img: "/images/model-scale.jpg",
    caption: "NASA / JAXA · 超音速风洞航模",
  },
  {
    sense: "SENSE III · 科学的预言家",
    en: "Predictive Model",
    title: "数学预测机器",
    desc: "天气预报给大气建模、导航给路况建模——吃进规律，算出下一秒会发生什么。",
    img: "/images/model-forecast.jpg",
    caption: "NASA GEOS · 全球大气数值预测模型",
    highlight: true,
  },
];

export function WhatIsModel() {
  return (
    <div className="layout layout-model">
      <div className="model-header">
        <div>
          <p className="kicker accent">模型是什么</p>
          <h2>Model 这个词，日常有三种意思</h2>
        </div>
      </div>

      <div className="model-triptych">
        {MODEL_SENSES.map((m, i) => (
          <Reveal key={m.title} at={i} className={`model-editorial-card ${m.highlight ? "is-accent" : ""}`}>
            <div className="model-photo-wrap">
              <img src={m.img} alt={m.title} className="model-photo" loading="eager" />
              <span className="model-photo-caption">{m.caption}</span>
            </div>
            <div className="model-card-body">
              <div className="model-sense-row">
                <span className="model-sense-tag">{m.sense}</span>
                <span className="model-sense-en">{m.en}</span>
              </div>
              <h3>{m.title}</h3>
              <p>{m.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal at={3} className="model-conclusion">
        <div className="model-conclusion-badge">AI 里的 Model = 第三种</div>
        <p>
          天气模型吃进气象数据，预测下一场雨；AI 模型吃进人类文字，只做一件事——<strong>根据上文，预测「下一个最可能出现的词」</strong>。
        </p>
      </Reveal>
    </div>
  );
}

/* ── Slide 6: Audience Interaction — What Models Do You Know? ─ */

export function ModelAudienceSlide() {
  return (
    <div className="layout layout-model-ask">
      <div className="model-ask-meta">
        <span className="kicker accent">INTERACTION · 现场互动</span>
      </div>
      <h1 className="model-ask-title">大家都知道哪些模型？</h1>
      <p className="model-ask-sub">
        平时在用的、或者只是听过名字的，都可以说说看
      </p>
    </div>
  );
}

/* ── Slide 7: Reveal — Major AI Companies & Latest Models ──── */

type VendorItem = {
  company: string;
  region: string;
  companyLogo?: string;
  modelLogo: string;
  extraLogo?: string;
  brand: string;
  flagships: string[];
  specialized: string;
  highlight?: boolean;
};

const MODEL_VENDORS: VendorItem[] = [
  {
    company: "Google DeepMind",
    region: "美国 · 全模态与超长上下文",
    companyLogo: "/logos/google-color.svg",
    modelLogo: "/logos/gemini-color.svg",
    brand: "Gemini 系列",
    flagships: ["Gemini 4 (Argon / Neon / Hydrogen)", "Gemini 3.8 Flash / Flash-Lite"],
    specialized: "多模态与开源：Nano Banana 2.1（生图改图）· Veo 3（视频）· Imagen 4 · Gemma 4",
    highlight: true,
  },
  {
    company: "OpenAI",
    region: "美国 · 综合全能标杆",
    modelLogo: "/logos/openai.svg",
    brand: "GPT & o 系列",
    flagships: ["GPT-6 Astra / 6.2", "GPT-6.1 Sol / Terra / Luna"],
    specialized: "推理与多模态：o3 / o4-mini（深度推理）· GPT-4o · Sora（视频生成）",
    highlight: true,
  },
  {
    company: "Anthropic",
    region: "美国 · 编程与审美天花板",
    companyLogo: "/logos/anthropic.svg",
    modelLogo: "/logos/claude-color.svg",
    brand: "Claude 系列",
    flagships: ["Claude Opus 5.5", "Claude Fable 5.2", "Claude 4.6 Sonnet / Haiku"],
    specialized: "核心标签：代码工程、前端设计审美、长链路 Agent 任务最稳",
    highlight: true,
  },
  {
    company: "DeepSeek · 深度求索",
    region: "中国 · 开源与推理性价比之王",
    modelLogo: "/logos/deepseek-color.svg",
    brand: "DeepSeek 系列",
    flagships: ["DeepSeek-V4 / V4-Pro", "DeepSeek-V4.1-Flash", "DeepSeek-R1 / R2"],
    specialized: "核心标签：MoE 架构极致推理成本，把旗舰智商打到「厘钱时代」",
  },
  {
    company: "阿里云 · 通义",
    region: "中国 · 全球最大开源生态矩阵",
    companyLogo: "/logos/alibaba-color.svg",
    modelLogo: "/logos/qwen-color.svg",
    brand: "Qwen 千问系列",
    flagships: ["Qwen4-Max", "Qwen3.8-Max / 27B", "Qwen3-Coder"],
    specialized: "多模态与开源：Wan 万相（视频生成）· Qwen-VL（视觉）· 全尺寸开源权重",
  },
  {
    company: "字节跳动 · Seed",
    region: "中国 · C 端日活最高全模态交互",
    companyLogo: "/logos/bytedance-color.svg",
    modelLogo: "/logos/doubao-color.svg",
    brand: "豆包 Doubao 系列",
    flagships: ["Doubao Seed 2.0 Pro", "Seed-Thinking 深度思考"],
    specialized: "多模态家族：Seedream 即梦（图像设计）· Seedance（视频）· 实时拟真语音",
  },
  {
    company: "月之暗面 · Moonshot",
    region: "中国 · 超长文本与代码智能体",
    companyLogo: "/logos/moonshot.svg",
    modelLogo: "/logos/kimi-color.svg",
    brand: "Kimi 系列",
    flagships: ["Kimi K3 / K3.1 Pro", "Kimi K2.5 开源架构"],
    specialized: "核心标签：200 万字级超长文档精读、财报研报分析与 Coding Agent",
  },
  {
    company: "智谱 GLM · MiniMax · xAI",
    region: "中外特色主力 · 工程 / 语音 / 实时流",
    companyLogo: "/logos/zhipu-color.svg",
    modelLogo: "/logos/minimax-color.svg",
    extraLogo: "/logos/grok.svg",
    brand: "GLM / MiniMax / Grok",
    flagships: ["智谱 GLM-5 / 5.3", "MiniMax M3 / M2.7", "xAI Grok 4"],
    specialized: "特色专长：GLM 政企与工程 Agent · MiniMax 海螺视频与语音 · Grok 实时资讯",
  },
];

export function ModelRosterSlide() {
  return (
    <div className="layout layout-model-roster">
      <div className="roster-head">
        <div>
          <p className="kicker accent">主流厂商与当家模型一览</p>
          <h2>你听过的名字，背后其实是这张全家福</h2>
        </div>
        <p className="roster-legend">
          <span><b>厂商</b>（造发动机的公司）</span>
          <span>→</span>
          <span><b>模型</b>（底下那颗脑子）</span>
        </p>
      </div>

      <div className="roster-grid">
        {MODEL_VENDORS.map((v) => (
          <div key={v.company} className={`roster-card ${v.highlight ? "is-accent" : ""}`}>
            <div className="roster-card-top">
              <div className="roster-logos">
                {v.companyLogo && (
                  <img src={v.companyLogo} alt={v.company} className="roster-logo is-company" />
                )}
                <img src={v.modelLogo} alt={v.brand} className="roster-logo is-model" />
                {v.extraLogo && (
                  <img src={v.extraLogo} alt="" className="roster-logo is-company" />
                )}
              </div>
              <div className="roster-title-group">
                <div className="roster-company-row">
                  <h3>{v.company}</h3>
                  <span className="roster-brand-badge">{v.brand}</span>
                </div>
                <span className="roster-region">{v.region}</span>
              </div>
            </div>

            <div className="roster-models">
              {v.flagships.map((m) => (
                <span key={m} className="roster-chip">{m}</span>
              ))}
            </div>

            <p className="roster-spec">{v.specialized}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Slide 5: Intern in a Dark Room ────────────────────────── */

const TRAITS = [
  {
    num: "01",
    tag: "预训练",
    title: "读遍全网",
    desc: "什么都能顺口接上，但只管「像不像」，不管「真不真」",
  },
  {
    num: "02",
    tag: "后训练",
    title: "想讨你欢心",
    desc: "听话、客气、语气自信，但也容易顺着你的话说",
  },
  {
    num: "03",
    tag: "上下文",
    title: "没出过门",
    desc: "只看得见眼前这张纸条：不记得昨天，也不知道今天的新闻",
  },
];

export function InternMetaphor() {
  return (
    <div className="layout layout-intern">
      <p className="kicker accent">模型为什么能工作</p>
      <h2>把它想成「小黑屋里的实习生」</h2>
      <p className="intern-sub">
        屋里没窗、没电话；你只能从门缝塞纸条，他看完写回条
      </p>
      <div className="intern-grid">
        {TRAITS.map((t, i) => (
          <Reveal key={t.title} at={i + 1} className="intern-card">
            <div className="intern-card-top">
              <span className="intern-num tabular">{t.num}</span>
              <span className="intern-tag">{t.tag}</span>
            </div>
            <h3>{t.title}</h3>
            <p>{t.desc}</p>
          </Reveal>
        ))}
      </div>
      <p className="intern-caveat">
        这只是比喻，它不是人——没有真实想法，也没有真的记忆
      </p>
    </div>
  );
}

/* ── Slide 6: Pre-training (Next Token) ────────────────────── */

const PROBS = [
  { word: "好", pct: 48, top: true },
  { word: "不错", pct: 22, top: false },
  { word: "热", pct: 12, top: false },
  { word: "冷", pct: 6, top: false },
  { word: "其他", pct: 12, top: false },
];

export function PretrainSlide() {
  return (
    <div className="layout layout-pretrain">
      <p className="kicker accent">① 预训练 · 为什么它会「接话」</p>
      <h2>它的本能：猜下一个词</h2>

      <div className="pretrain-main">
        <div className="pretrain-demo">
          <p className="pretrain-sentence">
            今天天气真 <span className="pretrain-blank">___</span>
          </p>
          <div className="prob-list">
            {PROBS.map((p) => (
              <div key={p.word} className={`prob-row ${p.top ? "is-top" : ""}`}>
                <span className="prob-word">{p.word}</span>
                <div className="prob-track">
                  <div className="prob-fill" style={{ width: `${p.pct * 1.8}%` }} />
                </div>
                <span className="prob-pct tabular">{p.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        <Reveal at={1} className="pretrain-steps">
          <div className="pstep">
            <span className="point-num tabular">1</span>
            <span>读完海量文本</span>
          </div>
          <div className="pstep">
            <span className="point-num tabular">2</span>
            <span>遮住后面，猜下一个词</span>
          </div>
          <div className="pstep">
            <span className="point-num tabular">3</span>
            <span>猜错就微调，重复万亿次</span>
          </div>
        </Reveal>
      </div>

      <Reveal at={2} className="principle-takeaway">
        预训练不是在教它真理，是在教它接话
      </Reveal>
    </div>
  );
}

/* ── Slide 10: Scaling Law (How Pre-training Determines Intelligence) ─ */

const SCALING_FACTORS = [
  {
    en: "DATA",
    metaphor: "读了多少书",
    title: "数据量",
    desc: "把全人类几千年的书籍、百科、论文与代码全部读进去——见识越广，底子越厚。",
  },
  {
    en: "PARAMETERS",
    metaphor: "脑容量多大",
    title: "参数量",
    desc: "相当于大脑里的「突触连接」（千亿至万亿级）——脑容量越大，能装下的深层规律越复杂。",
  },
  {
    en: "COMPUTE",
    metaphor: "消化了多久",
    title: "训练算力",
    desc: "上万张顶级显卡日夜不停地反复消化——练得越深，知识之间的融会贯通越彻底。",
  },
];

const IQ_LEAPS = [
  {
    level: "Lv.1",
    bar: "32%",
    grow: 0.86,
    stage: "死记硬背",
    scale: "小规模预训练",
    desc: "像刚认字的小孩：只能记住表面词句搭配，问题稍微绕个弯就答非所问。",
  },
  {
    level: "Lv.2",
    bar: "64%",
    grow: 1,
    stage: "能说会道",
    scale: "中等规模预训练",
    desc: "像背熟套路的应试生：说话通顺、格式漂亮，但遇到没见过的难题就撑不住。",
  },
  {
    level: "Lv.3",
    bar: "100%",
    grow: 1.2,
    stage: "突然开窍 · 智力涌现",
    scale: "超大规模预训练",
    desc: "像博闻强识的学者：量变引起质变，自己打通逻辑推理、写代码与跨领域举一反三。",
    highlight: true,
  },
];

export function ScalingLawSlide() {
  return (
    <div className="layout layout-scaling">
      <p className="kicker accent">① 预训练 · SCALING LAW（规模定律）</p>
      <h2>大力出奇迹：预训练如何决定模型的智力</h2>

      <div className="scaling-split">
        <div className="scaling-left">
          <div className="scaling-panel-head">
            <span className="kicker accent">决定智力的三根杠杆</span>
            <span className="scaling-formula-pill">智力 ∝ 数据 × 参数 × 算力</span>
          </div>
          <div className="scaling-factors">
            {SCALING_FACTORS.map((f) => (
              <div key={f.en} className="scaling-factor-card">
                <div className="scaling-factor-head">
                  <h3>{f.title}</h3>
                  <span className="scaling-metaphor">{f.metaphor}</span>
                  <span className="scaling-en">{f.en}</span>
                </div>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <Reveal at={1} className="scaling-bridge" aria-hidden>
          <span className="scaling-bridge-arrow">→</span>
          <span className="scaling-bridge-caption">共同作用</span>
          <span className="scaling-bridge-line" />
        </Reveal>

        <Reveal at={1} className="scaling-right">
          <div className="scaling-panel-head">
            <span className="kicker accent">三根杠杆一起加码 · 智力的「三级跳」</span>
          </div>
          <div className="scaling-ladder">
            {IQ_LEAPS.map((item) => (
              <div
                key={item.level}
                className={`scaling-leap-card ${item.highlight ? "is-accent" : ""}`}
                style={{ flexGrow: item.grow }}
              >
                <div className="scaling-leap-top">
                  <div className="scaling-leap-title">
                    <span className="scaling-level tabular">{item.level}</span>
                    <h4>{item.stage}</h4>
                  </div>
                  <span className="scaling-scale-tag">{item.scale}</span>
                </div>
                <div className="scaling-bar-track">
                  <div className="scaling-bar-fill" style={{ width: item.bar }} />
                </div>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      <Reveal at={2} className="principle-takeaway">
        预训练就是在给模型「长脑子」——这一步投入的规模，直接锁定了它一辈子的先天智商上限
      </Reveal>
    </div>
  );
}

/* ── Slide 11: Post-training (Process Flow + Concrete Example) ─ */

const POSTTRAIN_FLOW = [
  {
    step: "01",
    title: "生成多个回答",
    desc: "同一个问题，让模型先写出 A、B 等不同版本的回答",
  },
  {
    step: "02",
    title: "人类对比打分",
    desc: "人类标注员挑出更有用、更有条理、更得体的那一版",
  },
  {
    step: "03",
    title: "训练打分模型",
    desc: "把人类的打分偏好学下来，自动给海量回答算分",
  },
  {
    step: "04",
    title: "强化高分回答 ↺",
    desc: "根据得分微调模型：分高的答法提高概率，分低的降低概率",
    accent: true,
  },
];

export function PosttrainSlide() {
  return (
    <div className="layout layout-posttrain">
      <p className="kicker accent">② 后训练 · RLHF（基于人类反馈的强化学习）</p>
      <h2>后训练怎么做：先看流程，再看例子</h2>

      <div className="pt-flow">
        {POSTTRAIN_FLOW.map((item, i) => (
          <div key={item.step} className="pt-flow-unit">
            <div className={`pt-flow-card ${item.accent ? "is-accent" : ""}`}>
              <span className="pt-flow-num tabular">STEP {item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
            {i < POSTTRAIN_FLOW.length - 1 && (
              <span className="pt-flow-arrow" aria-hidden>→</span>
            )}
          </div>
        ))}
      </div>

      <Reveal at={1} className="pt-example-box">
        <div className="pt-example-head">
          <span className="kicker accent">具体例子 · 面对同一个问题：「怎么跟老板提加薪？」</span>
        </div>

        <div className="pt-example-grid">
          <div className="pt-answer-card is-low">
            <div className="pt-answer-top">
              <span className="pt-answer-label">候选回答 A</span>
              <span className="pt-score is-low tabular">打分：2 / 10 · 降低概率 ↓</span>
            </div>
            <p className="pt-answer-text">“不给加薪就直接辞职，此处不留爷自有留爷处。”</p>
            <span className="pt-answer-reason">原因：冲动、没帮助、不可执行</span>
          </div>

          <div className="pt-answer-card is-high">
            <div className="pt-answer-top">
              <span className="pt-answer-label">候选回答 B</span>
              <span className="pt-score is-high tabular">打分：9 / 10 · 提高概率 ↑</span>
            </div>
            <p className="pt-answer-text">
              “建议分三步：① 整理近半年的核心业绩数据；② 选绩效复盘节点沟通；③ 给出具体的期望涨幅区间。”
            </p>
            <span className="pt-answer-reason">原因：分点清晰、语气客气、切实可行</span>
          </div>
        </div>
      </Reveal>

      <Reveal at={2} className="principle-takeaway">
        后训练就是「做题 → 打分 → 强化高分回答」的循环；因为礼貌、自信、顺着用户说的回答得分更高，模型就养成了这种习惯
      </Reveal>
    </div>
  );
}

/* ── Slide 12: Context — the only page it can see ──────────── */

const CONTEXT_LIMITS = [
  {
    num: "01",
    title: "换窗口就「失忆」",
    desc: "新开一个对话，它不记得上一轮聊到哪儿、你纠正过什么。",
  },
  {
    num: "02",
    title: "知识停在截止日",
    desc: "屋里没窗：书读到哪一天，它的记忆就停在哪一天。",
  },
  {
    num: "03",
    title: "没写进去就只能猜",
    desc: "纸条上没写的事，它不会主动去查，只能顺着往下编。",
  },
];

export function ContextSlide() {
  return (
    <div className="layout layout-context">
      <div className="ctx-head">
        <div>
          <p className="kicker accent">③ 上下文 · 为什么它会「忘」和「过时」</p>
          <h2>它只看得见眼前这页纸</h2>
        </div>
        <p className="ctx-head-note">
          它不是记性差——<strong>只是纸条之外的事，它根本没看见</strong>
        </p>
      </div>

      <div className="ctx-body">
        <div className="ctx-window">
          <div className="ctx-window-bar">
            <span className="ctx-dots" aria-hidden><i /><i /><i /></span>
            <code>context-window</code>
            <em>这一次对话</em>
          </div>

          <div className="ctx-window-body">
            <span className="ctx-watermark" aria-hidden>CTX</span>

            <div className="ctx-note">
              <span className="ctx-note-tag">看得见 · 这一张纸</span>
              <p className="ctx-note-quote">“这份财报，帮我改成三页”</p>
              <p className="ctx-note-meta">你说的话 · 贴进来的文件 · 刚返回的工具结果</p>
            </div>

            <div className="ctx-missing">
              <span className="ctx-missing-label">纸条之外 · 看不见</span>
              <div className="ctx-missing-chips">
                <span>昨天聊过什么</span>
                <span>截止日后的新闻</span>
                <span>没贴进来的文件</span>
              </div>
            </div>
          </div>

          <div className="ctx-window-foot">
            换一个新窗口 = <b>换一张白纸</b>，旧的都留在门外
          </div>
        </div>

        <div className="ctx-limits">
          {CONTEXT_LIMITS.map((item, i) => (
            <Reveal key={item.num} at={i} className="ctx-limit">
              <span className="ctx-limit-num tabular">{item.num}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <Reveal at={3} className="principle-takeaway">
        它只是没看见——把该看的递进去，就是下一步 Harness 要干的事
      </Reveal>
    </div>
  );
}

/* ── Slide 9: Hallucination, Scaling Law & Evals ───────────── */

export function ScalingAndEval() {
  return (
    <div className="layout layout-eval">
      <p className="kicker accent">为什么总一本正经胡说八道？</p>
      <h2>很多时候，只是模型还不够强</h2>

      <div className="eval-grid">
        <div className="eval-card">
          <span className="kicker accent">① 为什么会变强：Scaling Law</span>
          <h3>规模定律</h3>
          <p>数据越多 × 参数越大 × 算力越足，模型就越聪明，胡说八道越少。</p>
          <p className="eval-sub">换句话说：弱模型爱编，强模型更稳。</p>
        </div>

        <Reveal at={1} className="eval-card">
          <span className="kicker accent">② 怎么判断谁强：两种考法</span>
          <ul className="eval-list">
            <li>
              <b>题库刷卷子（Benchmark）</b>
              <span>数学、代码、推理题库跑分，看硬实力</span>
            </li>
            <li>
              <b>盲测擂台（Elo 排位）</b>
              <span>匿名两两对战，人类盲选更好的，像下棋算排位分</span>
            </li>
          </ul>
        </Reveal>

        <Reveal at={2} className="eval-card eval-wide">
          <span className="kicker accent">③ 去哪看实时排行（别听自媒体吹）</span>
          <div className="eval-sites">
            <div>
              <b>LMArena</b>
              <span className="eval-url">arena.ai</span>
              <p>全球最大人类盲测 Elo 排位榜</p>
            </div>
            <div>
              <b>Artificial Analysis</b>
              <span className="eval-url">artificialanalysis.ai</span>
              <p>综合对比智力、速度、价格与延迟</p>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
