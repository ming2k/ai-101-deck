import { Reveal } from "../deck/Reveal";

/* ── Slide 18: Reflections from First Principles ───────────── */

export function ProductChoiceSlide() {
  return (
    <div className="layout layout-product">
      <p className="kicker accent">第一性原则带来的反思</p>
      <h2>所有 AI 产品，拆开只有两层</h2>

      <div className="product-layers">
        <div className="player-card is-accent">
          <span className="kicker accent">第一层 · 决定智力上限</span>
          <h3>底层模型能力</h3>
          <p>它到底有多聪明、能不能听懂复杂意图、会不会胡说，全看这一层。</p>
        </div>
        <span className="player-plus">+</span>
        <div className="player-card">
          <span className="kicker">第二层 · 围绕模型做流程</span>
          <h3>Harness 工程</h3>
          <p>界面顺不顺手、能不能联网、能不能读文件、能不能自动跑任务。</p>
        </div>
      </div>

      <Reveal at={1} className="product-insight">
        <span className="kicker accent">一个反直觉的结论</span>
        <p>
          如果一个 AI 产品的产出不达预期，<strong>直接换更强的模型或换个产品，收益远高于一开始纠结「该选谁」</strong>。
        </p>
      </Reveal>

      <p className="principle-takeaway">
        选产品的第一导向，永远是背后那颗模型够不够强
      </p>
    </div>
  );
}

/* ── Slide 19: How to Judge a Model — Benchmarks & Elo ────── */

const BENCHMARKS = ["MMLU", "GPQA", "AIME", "SWE-bench", "MMMU"];

export function ModelEvalSlide() {
  return (
    <div className="layout layout-eval-method">
      <div className="em-head">
        <p className="kicker accent">怎么判断一个模型强不强</p>
        <h2>看两件事：它做过的题，和人类盲选的结果</h2>
        <p className="em-head-note">
          厂商发布模型时都会附一张跑分表——但那是<strong>厂商自报的「成绩单」</strong>，不是标准答案
        </p>
      </div>

      <div className="em-methods">
        <div className="em-method">
          <div className="em-method-top">
            <span className="em-index tabular">01</span>
            <span className="em-en">BENCHMARK</span>
          </div>
          <h3>标准化考试 · 跑分</h3>
          <p className="em-def">
            把模型拉去做同一套题：数学、科学推理、代码、多模态。分数越高，说明这类题越拿手。
          </p>
          <div className="em-chips">
            {BENCHMARKS.map((b) => (
              <span key={b}>{b}</span>
            ))}
          </div>
          <p className="em-caveat">
            <b>但要小心：</b>厂商自报、题目可能泄漏、各家设置也不一样——只能当参考。
          </p>
        </div>

        <div className="em-method">
          <div className="em-method-top">
            <span className="em-index tabular">02</span>
            <span className="em-en">ELO</span>
          </div>
          <h3>盲测擂台 · 人类投票</h3>
          <p className="em-def">
            同一个问题，两个匿名模型各答一版；人类盲选更好的那个，像下棋一样累计 Elo 分。
          </p>
          <div className="em-duel">
            <div className="em-duel-row">
              <span>模型 A</span>
              <i style={{ width: "57%" }} />
              <b className="tabular">57%</b>
            </div>
            <div className="em-duel-row is-b">
              <span>模型 B</span>
              <i style={{ width: "43%" }} />
              <b className="tabular">43%</b>
            </div>
          </div>
          <p className="em-caveat">
            <b>但要小心：</b>文风、排版、啰嗦程度都可能讨好投票人；好看不等于好用。
          </p>
        </div>
      </div>

      <div className="em-sites">
        <div className="em-sites-head">
          <span className="kicker accent">去哪儿看</span>
          <p>同版本 · 同设置 · 看细分</p>
        </div>
        <div className="em-site">
          <div className="em-site-head">
            <b>LMArena</b>
            <code>arena.ai</code>
          </div>
          <p>全球最大的人类盲测擂台，文本、代码、视觉、中文都有细分榜。</p>
        </div>
        <div className="em-site">
          <div className="em-site-head">
            <b>Artificial Analysis</b>
            <code>artificialanalysis.ai</code>
          </div>
          <p>独立复测跑分，同时给出速度、首字延迟与价格，方便横向比性价比。</p>
        </div>
      </div>
    </div>
  );
}

/* ── Slide 20: Model Experience — Three Metrics ───────────── */

const UX_METRICS = [
  {
    abbr: "TTFT",
    num: "01",
    title: "首字延迟",
    en: "Time To First Token",
    def: "按下回车，到看见第一个字，中间要等多久。",
    feel: "等得越久，越像「它是不是没反应」。",
  },
  {
    abbr: "TPS",
    num: "02",
    title: "输出速度",
    en: "Tokens Per Second",
    def: "第一个字出来之后，每秒还能接着吐出多少内容。",
    feel: "太慢时，你会盯着字一个一个往外蹦。",
  },
  {
    abbr: "CACHE",
    num: "03",
    title: "缓存命中率",
    en: "Cache Hit Rate",
    def: "重复的提示词与文档，能不能直接复用、不重新计算。",
    feel: "命中越高，长对话越快、越便宜。",
  },
];

export function ModelExperienceSlide() {
  return (
    <div className="layout layout-ux-overview">
      <div className="ux-head">
        <p className="kicker accent">模型对用户体验的影响</p>
        <h2>同样聪明，用起来可能天差地别</h2>
        <p className="ux-lede">
          跑分只回答「谁更聪明」；每天用起来爽不爽，还要看下面三个指标。
        </p>
      </div>

      <div className="ux-grid">
        {UX_METRICS.map((m) => (
          <div key={m.abbr} className="ux-card">
            <div className="ux-card-top">
              <span className="ux-abbr">{m.abbr}</span>
              <span className="ux-num tabular">{m.num}</span>
            </div>
            <h3>{m.title}</h3>
            <span className="ux-en">{m.en}</span>
            <p className="ux-def">{m.def}</p>
            <p className="ux-feel">{m.feel}</p>
          </div>
        ))}
      </div>

      <p className="principle-takeaway">
        跑分决定谁更聪明，这三个指标决定谁更好用
      </p>
    </div>
  );
}

/* ── Slide 21: TTFT / TPS / Cache in Detail ───────────────── */

const UX_DETAILS = [
  {
    abbr: "TTFT",
    num: "01",
    title: "首字延迟",
    en: "Time To First Token",
    def: "从发出请求，到屏幕上出现第一个 token 的时间。",
    scale: [
      ["< 1s", "很跟手"],
      ["1–3s", "正常"],
      ["> 5s", "以为卡了"],
    ],
    down: "上下文太长 · 模型先思考 · 网络距离远",
    tip: "长任务先让它出大纲；推理模型用等待换质量",
  },
  {
    abbr: "TPS",
    num: "02",
    title: "输出速度",
    en: "Tokens Per Second",
    def: "首字之后，每秒生成多少个 token。",
    scale: [
      ["< 10", "一字一字蹦"],
      ["20–40", "正常"],
      ["> 40", "很流畅"],
    ],
    down: "模型太大 · 服务排队 · 一次写太长",
    tip: "长文输出挑高 TPS 的型号，难题再换更强的",
  },
  {
    abbr: "CACHE",
    num: "03",
    title: "缓存命中率",
    en: "Cache Hit Rate",
    def: "重复的提示词与文档，服务端直接复用、不重新计算的比例。",
    scale: [
      ["0–30%", "基本每次重算"],
      ["50–80%", "省一部分"],
      ["> 90%", "几乎不重算"],
    ],
    down: "提示词频繁改 · 换新会话 · 服务商不支持",
    tip: "固定说明放最前；长文档先传一次，再连续追问",
  },
];

export function ModelMetricsSlide() {
  return (
    <div className="layout layout-ux-detail">
      <div className="uxd-head">
        <p className="kicker accent">三个体验指标 · 拆开看</p>
        <h2>等多久 · 读多快 · 花多少</h2>
        <p className="uxd-lede">
          同一个模型，换个任务、拉长上下文，体感可能完全不一样。
        </p>
      </div>

      <div className="uxd-grid">
        {UX_DETAILS.map((d) => (
          <div key={d.abbr} className="uxd-col">
            <div className="uxd-head-row">
              <span className="uxd-abbr">{d.abbr}</span>
              <span className="uxd-num tabular">{d.num}</span>
            </div>
            <h3>{d.title}</h3>
            <span className="uxd-en">{d.en}</span>
            <p className="uxd-def">{d.def}</p>

            <div className="uxd-scale">
              <span className="uxd-scale-label">体感参考 · 随语言与模型而变</span>
              {d.scale.map(([value, label]) => (
                <div key={value} className="uxd-scale-row">
                  <b className="tabular">{value}</b>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <p className="uxd-note">
              <b>会变差：</b>{d.down}
            </p>
            <p className="uxd-tip">
              <b>怎么用：</b>{d.tip}
            </p>
          </div>
        ))}
      </div>

      <p className="principle-takeaway">
        总等待 ≈ 首字延迟 + 输出长度 ÷ 出字速度；缓存命中，则把重复计算直接省掉
      </p>
    </div>
  );
}
