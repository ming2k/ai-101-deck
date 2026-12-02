import { Reveal } from "../deck/Reveal";

/*
 * Harness concept slide — shared by every scenario, so it lives outside the interactive
 * timeline module (which only the web and talk entries load).
 */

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
          拥有了模型这团智力生产力之后，近四年的核心演进只有一件事：在模型外层设计一套
          <strong>流程控制（Harness）</strong>，把单次接话变成闭环干活。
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
        <span className="hc-eq-part">
          Model <i>智力生产力</i>
        </span>
        <span className="hc-eq-sym">+</span>
        <span className="hc-eq-part is-accent">
          Harness <i>输入 · 思考 · 行动的流程控制</i>
        </span>
        <span className="hc-eq-sym">=</span>
        <span className="hc-eq-result">今天所有的 AI 产品与 Agent 形态</span>
      </Reveal>
    </div>
  );
}

/* ── Slide 14: Harness Timeline — one track, 30 dots, one reading panel ─
 * Every press of the clicker moves to the next dot (slide steps = dots - 1).
 * Clicking / tapping a dot jumps there directly.                        */
