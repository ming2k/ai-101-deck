import { Reveal } from "../deck/Reveal";

/* ── Slide 23: Prompting is purpose-driven (Rome + guidance/limits) ─ */

const PROMPT_LAYERS = [
  {
    num: "01",
    tone: "dest",
    title: "目的",
    en: "DESTINATION",
    head: "说清什么算「完成」",
    weak: "帮我写个复盘",
    quote: "给市场部总监写一页 618 复盘摘要，能直接放进周会材料。",
    pattern: "给〔谁〕做〔什么〕，要能〔怎么用〕",
    check: "换个人看这句，也知道最后要交什么",
  },
  {
    num: "02",
    tone: "guide",
    title: "引导",
    en: "GUIDANCE",
    head: "给它一条你走过的好路",
    weak: "写清楚一点，结构好一点",
    quote: "按「结论 → 数据 → 原因 → 下一步」四段写，参考我附的模板。",
    pattern: "按〔结构或步骤〕来，参考〔范例〕",
    check: "换个人照这句写，结构也八九不离十",
  },
  {
    num: "03",
    tone: "limit",
    title: "限制",
    en: "CONSTRAINTS",
    head: "把不想要的路堵死",
    weak: "别写太长",
    quote: "只用手头这份数据，不许编；300 字以内，不要形容词。",
    pattern: "只用〔范围〕，不要〔禁止项〕，限〔长度〕",
    check: "哪句越界了，你能一眼指出来",
  },
];

/* Five other roads that also reach Rome — the point is that you pick one. */
const GHOST_ROUTES = [
  "M64 70 C 360 -20, 980 -28, 1536 70",
  "M64 70 C 330 26, 900 -8, 1536 70",
  "M64 70 C 360 162, 1000 148, 1536 70",
  "M64 70 C 320 122, 940 156, 1536 70",
  "M64 70 C 430 14, 1110 136, 1536 70",
];

export function PromptRomeSlide() {
  return (
    <div className="layout layout-rome">
      <header className="rome-head">
        <div>
          <p className="kicker accent">提示词怎么写 · 目的驱动</p>
          <h2>条条大路通罗马</h2>
        </div>
        <p className="rome-lede">
          罗马是目的地，路有无数条。引导和限制不是绑住它，而是替你排除
          <strong> 999 条不想要的路</strong>。
        </p>
      </header>

      <div className="rome-map" aria-hidden>
        <svg viewBox="0 0 1600 130" aria-hidden>
          {GHOST_ROUTES.map((d) => (
            <path key={d} d={d} className="rome-route" />
          ))}
          <path d="M64 70 H1536" className="rome-line" />
          <circle cx="64" cy="70" r="6" className="rome-dot" />
          <circle cx="560" cy="70" r="7" className="rome-dot is-gate" />
          <circle cx="1040" cy="70" r="7" className="rome-dot is-gate" />
          <circle cx="1536" cy="70" r="16" className="rome-halo" />
          <circle cx="1536" cy="70" r="8" className="rome-dot is-end" />
        </svg>

        <span className="rome-tag is-start">你的意图</span>
        <span className="rome-tag is-gate is-g1">引导 · 给方向</span>
        <span className="rome-tag is-gate is-g2">限制 · 划边界</span>
        <span className="rome-tag is-end">罗马 · 你要的结果</span>
        <span className="rome-ghost-label">另外 999 种走法</span>
      </div>

      <div className="rome-cards">
        {PROMPT_LAYERS.map((l) => (
          <div key={l.num} className={`rome-card is-${l.tone}`}>
            <div className="rome-card-top">
              <span className="rome-card-num tabular">{l.num}</span>
              <h3>{l.title}</h3>
              <span className="rome-card-en">{l.en}</span>
            </div>
            <p className="rome-card-head">{l.head}</p>
            <p className="rome-card-quote is-weak">你大概会说：「{l.weak}」</p>
            <p className="rome-card-quote">改成：「{l.quote}」</p>
            <div className="rome-card-foot">
              <p className="rome-card-pattern">
                <span>套用</span>
                {l.pattern}
              </p>
              <p className="rome-card-check">
                <span>自查</span>
                {l.check}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className="principle-takeaway">目的 = 交付物 + 受众 + 验收标准——剩下的，交给引导和限制</p>
    </div>
  );
}

/* ── Slide 24: Industry jargon — one term is a compression pack ─ */

const JARGON_REASONS = [
  {
    num: "01",
    title: "注意力锁定",
    en: "ATTENTION",
    desc: "精准词像磁铁，把注意力拉进对应的知识区。",
  },
  {
    num: "02",
    title: "概率收窄",
    en: "PROBABILITY",
    desc: "从 1000 种平庸接法，收窄到最专业的那一小撮。",
  },
  {
    num: "03",
    title: "样本密集",
    en: "CORPUS",
    desc: "语料里全是高质量范例，语义边界清晰、不歧义。",
  },
];

const JARGON_ROWS = [
  {
    domain: "设计",
    en: "DESIGN",
    vague: "要高级感",
    terms: ["视觉层级", "留白", "8pt 栅格", "字号阶梯", "低饱和"],
    sample: "按 8pt 栅格重排，留白加倍，只留两级字重。",
  },
  {
    domain: "写作",
    en: "WRITING",
    vague: "写清楚点",
    terms: ["金字塔原理", "结论先行", "一段一意", "SCQA"],
    sample: "结论先行，一段只讲一件事，删掉形容词。",
  },
  {
    domain: "数据",
    en: "DATA",
    vague: "数据不对",
    terms: ["口径", "维度", "粒度", "同环比", "归因"],
    sample: "先对齐口径，再按日粒度拆同比，归因到渠道。",
  },
  {
    domain: "代码",
    en: "CODE",
    vague: "代码太乱",
    terms: ["单一职责", "幂等", "依赖倒置", "圈复杂度"],
    sample: "按单一职责拆分，保证幂等，圈复杂度压到 10 以下。",
  },
];

export function PromptJargonSlide() {
  return (
    <div className="layout layout-jargon">
      <header className="jargon-head">
        <div>
          <p className="kicker accent">行业黑话 · 提示词里的压缩包</p>
          <h2>一个术语，顶十句形容词</h2>
        </div>
        <p className="jargon-lede">
          黑话不是装专业，它把一整套行业惯例压进一个词——而模型见过
          <strong>成千上万个用它写成的范例</strong>。
        </p>
      </header>

      <div className="jargon-why">
        {JARGON_REASONS.map((r) => (
          <div key={r.num} className="jargon-why-item">
            <div className="jargon-why-top">
              <span className="jargon-why-num tabular">{r.num}</span>
              <h3>{r.title}</h3>
              <span className="jargon-why-en">{r.en}</span>
            </div>
            <p>{r.desc}</p>
          </div>
        ))}
      </div>

      <div className="jargon-grid">
        {JARGON_ROWS.map((row) => (
          <div key={row.domain} className="jargon-row">
            <div className="jargon-domain">
              <b>{row.domain}</b>
              <span>{row.en}</span>
            </div>
            <div className="jargon-swap">
              <span className="jargon-vague">「{row.vague}」</span>
              <span className="jargon-arrow" aria-hidden>
                →
              </span>
              <div className="jargon-chips">
                {row.terms.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
            <p className="jargon-sample">
              <b>换成行话：</b>
              {row.sample}
            </p>
          </div>
        ))}
      </div>

      <p className="jargon-caveat">
        <b>但行话要真懂再用：</b>用错术语，等于把它指向错误的知识区——它只会更自信地跑偏。
      </p>
    </div>
  );
}

/* ── Slide 26: Output Formats (Plain -> Markdown -> HTML) ──── */

const FORMATS = [
  {
    name: "Plain Text",
    cn: "纯文本",
    role: "随手聊",
    desc: "发微信、快问快答，速度最快，但信息一长就糊成一团。",
    accent: false,
  },
  {
    name: "Markdown",
    cn: "结构文档",
    role: "知识沉淀",
    desc: "标题、列表、表格、代码块一目了然，最适合存笔记、写方案、二次编辑。",
    accent: false,
  },
  {
    name: "HTML",
    cn: "单文件网页",
    role: "表现力拉满",
    desc: "让 AI 直接写一个 HTML：流程图、对比卡片、可交互演示（就像今天这套 PPT），浏览器打开即成品。",
    accent: true,
  },
];

export function OutputFormatSlide() {
  return (
    <div className="layout layout-formats">
      <p className="kicker accent">升级表达 · AI 对话太朴素了？</p>
      <h2>别只让它吐纯文本</h2>

      <div className="formats-grid">
        {FORMATS.map((f, i) => (
          <Reveal key={f.name} at={i} className={`format-card ${f.accent ? "is-accent" : ""}`}>
            <div className="format-top">
              <span className="format-role">{f.role}</span>
              <span className="format-cn">{f.cn}</span>
            </div>
            <h3>{f.name}</h3>
            <p>{f.desc}</p>
          </Reveal>
        ))}
      </div>

      <p className="principle-takeaway">下次让它做汇报或梳理复杂信息，多加一句：「请输出成一个单文件 HTML 页面」</p>
    </div>
  );
}

/* ── Slide 27: How to Cope with AI (T-shaped / Polymath) ───── */

const MOATS = [
  { num: "01", title: "定义问题", desc: "AI 擅长给答案，但「要去哪座罗马」必须由人决定" },
  { num: "02", title: "跨界串联", desc: "单一技能被 AI 拉平，把 A 领域和 B 领域拼在一起的人最稀缺" },
  { num: "03", title: "审美与担责", desc: "判断好坏、辨别真假、对最终结果签字负责的永远是你" },
];

export function CopeWithAISlide() {
  return (
    <div className="layout layout-cope">
      <p className="kicker accent">我该怎么应对 AI</p>
      <h2>成为综合交叉的「复合型人才」</h2>
      <p className="cope-lede">AI 把单点技能的门槛拉平了——以前你得先学三年才能跨界，现在你一个人就是一支小团队</p>

      <div className="cope-grid">
        {MOATS.map((m, i) => (
          <Reveal key={m.num} at={i + 1} className="cope-card">
            <span className="qwall-num tabular">{m.num}</span>
            <h3>{m.title}</h3>
            <p>{m.desc}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
