import { motion } from "motion/react";
import { useContext } from "react";
import { Reveal, StepContext } from "../deck/Reveal";
import { TOOLS } from "./config";
import { ToolIcon } from "./ToolIcon";

/* ── Slide 1: Agent as an AI product, and the two harness pieces ── */

const CONTEXT_BLOCKS = [
  {
    tag: "SYSTEM",
    title: "系统提示词",
    desc: "它是谁、守什么规则、用什么风格回答",
    tone: "system",
  },
  {
    tag: "TOOLS",
    title: "工具说明书",
    desc: "有哪些工具、各自能做什么、参数怎么填",
    tone: "tools",
  },
  {
    tag: "USER",
    title: "用户提示词",
    desc: "这一次，用户到底要什么",
    tone: "user",
  },
  {
    tag: "ASSISTANT",
    title: "AI 响应",
    desc: "下一步说什么，或者调用哪个工具",
    tone: "assistant",
  },
];

const LOOP = [
  { num: "01", en: "Reason", cn: "想", desc: "下一步该做什么？" },
  { num: "02", en: "Act", cn: "做", desc: "输出一次工具调用" },
  { num: "03", en: "Observe", cn: "看", desc: "读工具返回的结果" },
];

const STACK = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.12 } },
};

const BLOCK = {
  hidden: { opacity: 0, x: -28, scale: 0.98 },
  show: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 240, damping: 24 },
  },
};

export function AgentIntro() {
  const step = useContext(StepContext);
  const packed = step >= 1;

  return (
    <div className="layout layout-agent-first">
      <header className="ap-head">
        <div>
          <p className="kicker accent">Agent · 它首先是一个 AI 产品</p>
          <h2>Agent，也是 AI 产品</h2>
        </div>
        <p className="ap-lede">
          不是新物种。还是同一个模型，套上更完整的
          <strong> Harness 工程</strong>，才从「会说」变成「会做」。
        </p>
      </header>

      <div className="ap-formula">
        <div className="ap-term">
          <span className="ap-term-en">MODEL</span>
          <b>模型</b>
          <i>决定智力上限</i>
        </div>
        <span className="ap-op">+</span>
        <div className="ap-term is-accent">
          <span className="ap-term-en">HARNESS</span>
          <b>Harness 工程</b>
          <i>围绕模型设计的流程控制</i>
        </div>
        <span className="ap-op">=</span>
        <div className="ap-term is-result">
          <span className="ap-term-en">AI PRODUCT</span>
          <b>AI 产品</b>
          <i>Chatbot · Copilot · Agent</i>
        </div>
      </div>

      <div className="ap-main">
        <Reveal at={1} className="ap-context">
          <div className="ap-panel-head">
            <span className="ap-panel-num">01</span>
            <div className="ap-panel-title">
              <span>HARNESS · CONTEXT ENGINEERING</span>
              <b>上下文工程 · 决定它看见什么</b>
            </div>
            <em>每一轮重新拼装</em>
          </div>

          <div className="ap-window">
            <div className="ap-window-bar">
              <span className="ap-dots">
                <i />
                <i />
                <i />
              </span>
              <code>messages[]</code>
              <em>模型能看到的全部内容</em>
            </div>
            <motion.div className="ap-stack" variants={STACK} initial="hidden" animate={packed ? "show" : "hidden"}>
              {CONTEXT_BLOCKS.map((b) => (
                <motion.div key={b.tag} className={`ap-block is-${b.tone}`} variants={BLOCK}>
                  <span className="ap-role">{b.tag}</span>
                  <div className="ap-block-copy">
                    <b>{b.title}</b>
                    <p>{b.desc}</p>
                  </div>
                  <span className="ap-grip" aria-hidden>
                    ⋮⋮
                  </span>
                </motion.div>
              ))}
              <motion.div className="ap-slot" variants={BLOCK}>
                ＋ 下一条消息…
              </motion.div>
            </motion.div>
          </div>

          <p className="ap-context-foot">
            工具结果也会以一条新消息的身份，<b>重新拼回这个窗口</b>。
          </p>
        </Reveal>

        <Reveal at={2} className="ap-react">
          <div className="ap-panel-head">
            <span className="ap-panel-num">02</span>
            <div className="ap-panel-title">
              <span>HARNESS · REACT LOOP</span>
              <b>ReAct · 决定它怎么一步步做</b>
            </div>
          </div>

          <p className="ap-react-lede">Reasoning + Acting：不是一次答完，而是想一步、做一步、看一步。</p>

          <div className="ap-loop">
            {LOOP.map((node, i) => (
              <div key={node.en} className="ap-loop-cell">
                {i > 0 && <span className="ap-loop-arrow">→</span>}
                <div className={`ap-node ${node.en === "Act" ? "is-accent" : ""}`}>
                  <span className="ap-node-num">{node.num}</span>
                  <b>{node.en}</b>
                  <i>
                    {node.cn} · {node.desc}
                  </i>
                </div>
              </div>
            ))}
          </div>
          <p className="ap-loop-back">↺ 观察结果写回上下文，进入下一轮</p>

          <div className="ap-code">
            <div className="ap-code-line">
              <span>模型输出</span>
              <code>{'{ "tool": "<工具名>", "args": { ... } }'}</code>
            </div>
            <div className="ap-code-line is-result">
              <span>你的代码</span>
              <code>真的去执行 → 把结果写回上下文</code>
            </div>
          </div>

          <div className="ap-react-why">
            <span>为什么是循环？</span>
            <b>一次调用不一定做完。看完结果，再决定下一步，直到目标完成。</b>
          </div>

          <p className="ap-react-note">
            模型只负责<strong>决定调谁</strong>；真正动手的，是程序里的函数。
          </p>
        </Reveal>
      </div>

      <Reveal at={3} className="ap-bottom">
        <b>Agent 主要靠两大 Harness 工程</b>
        <span>一个是上下文工程，决定它看见什么；一个是 ReAct，决定它怎么一步步做。</span>
      </Reveal>
    </div>
  );
}

/* ── Slide 2: how to make one ──────────────────────────────── */

const SYSTEM_PARTS = [
  {
    tag: "身份",
    en: "IDENTITY",
    text: "你是这个温馨小家的管家。",
    strong: "管家",
  },
  {
    tag: "任务",
    en: "TASK",
    text: "用户用一句话提要求，你要调用工具去操作客厅里的灯、窗帘和音箱。",
    strong: "调用工具",
  },
  {
    tag: "规则",
    en: "RULES",
    text: "可以一次调用多个工具；根据工具返回的结果继续下一步；如果当前状态已经满足要求，就不要重复调用该工具。",
    strong: "不要重复调用",
  },
  {
    tag: "思考",
    en: "THINK",
    text: "思考过程也必须用中文，简短说明下一步打算。",
    strong: "用中文",
  },
  {
    tag: "边界",
    en: "GUARD",
    text: "不要假装执行，也不要编造工具没有返回的结果。",
    strong: "不要假装执行",
  },
  {
    tag: "语气",
    en: "VOICE",
    text: "做完后用一句简短、温暖的中文告诉用户你做了什么。",
    strong: "简短、温暖",
  },
];

/** Mark one phrase inside a prompt fragment, so the card is scannable at a glance. */
function mark(text: string, word?: string) {
  if (!word) return text;
  const i = text.indexOf(word);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <strong>{word}</strong>
      {text.slice(i + word.length)}
    </>
  );
}

export function AgentRecipe() {
  return (
    <div className="layout layout-agent-recipe">
      <header className="recipe-head">
        <div>
          <p className="kicker accent">上下文工程 · 具体长什么样</p>
          <h2>两张清单，拼成模型看见的世界</h2>
        </div>
        <p className="recipe-lede">
          一张告诉模型「它是谁、该怎么做事」，一张告诉它「能调用什么、参数怎么填」。
          它们和用户这句话一起，被拼进同一个上下文窗口。
        </p>
      </header>

      <div className="recipe">
        <div className="recipe-card recipe-prompt-card">
          <div className="recipe-card-head">
            <span className="recipe-card-index">01</span>
            <div className="recipe-card-title">
              <span>SYSTEM PROMPT</span>
              <b>给模型的岗位说明书</b>
            </div>
            <em>每轮注入</em>
          </div>

          <div className="rp-role">
            <div className="rp-role-mark">管家</div>
            <div className="rp-role-copy">
              <span>ROLE</span>
              <b>家庭管家</b>
              <p>懂工具、有边界、说人话</p>
            </div>
            <div className="rp-role-tags">
              <span>6 条工作说明</span>
            </div>
          </div>

          <div className="rp-list">
            {SYSTEM_PARTS.map((p) => (
              <div key={p.tag} className="rp-row">
                <span className="rp-label">
                  <b>{p.tag}</b>
                  <i>{p.en}</i>
                </span>
                <p>「{mark(p.text, p.strong)}」</p>
              </div>
            ))}
          </div>

          <p className="recipe-card-foot">不是硬编码流程，而是模型每一轮都要读的「工作说明书」。</p>
        </div>

        <Reveal at={1} className="recipe-card recipe-tools-card">
          <div className="recipe-card-head">
            <span className="recipe-card-index">02</span>
            <div className="recipe-card-title">
              <span>TOOLS</span>
              <b>给模型的双手</b>
            </div>
            <em>{TOOLS.length} 个工具</em>
          </div>

          <div className="tool-list">
            {TOOLS.map((t) => (
              <div key={t.name} className={`tool-row is-${t.icon}`}>
                <span className="tool-row-icon">
                  <ToolIcon name={t.icon} size={22} />
                </span>
                <div className="tool-row-main">
                  <div className="tool-row-title">
                    <code>{t.name}</code>
                    <b>{t.title}</b>
                  </div>
                  <p>{t.summary}</p>
                </div>
                <div className="tool-row-param">
                  <span>参数</span>
                  <code>{t.signature}</code>
                </div>
              </div>
            ))}
          </div>

          <div className="tool-schema">
            <span>发给模型的样子</span>
            <code>{"{ name, description, parameters }"}</code>
          </div>

          <p className="recipe-card-foot">名字 + 用途 + 参数。模型读完说明书，才知道该调用谁、怎么调。</p>
        </Reveal>
      </div>

      <Reveal at={2} className="recipe-note">
        <b>这两张清单 + 用户这句话，就是模型这一轮看见的全部。</b>
        <span>至于先调哪个、要不要再来一轮，交给 ReAct——下一页现场演示。</span>
      </Reveal>
    </div>
  );
}
