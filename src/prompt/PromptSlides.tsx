import { useState, type PointerEvent } from "react";
import { useRenderSurface } from "../deck/mode";

/* ── Named principles, each with one line you can actually paste ─────
 * Kept to six: the shortest list that still covers "raise the bar",
 * "cut the noise" and "explain it plainly".                          */

type PromptCard = {
  name: string;
  en: string;
  quote: string;
  fit: string;
};

const PRINCIPLES: PromptCard[] = [
  {
    name: "最佳实践",
    en: "BEST PRACTICE",
    quote: "请按这件事的最佳实践来做，并告诉我为什么这样最好。",
    fit: "写方案 · 做设计 · 陌生领域",
  },
  {
    name: "不妥协",
    en: "NO COMPROMISE",
    quote: "别为了交差降低标准：不合格就直说，再给一版真正达标的。",
    fit: "要质量 · 防注水 · 防假完成",
  },
  {
    name: "奥卡姆剃刀",
    en: "OCCAM'S RAZOR",
    quote: "能用一个原因解释的别编三个；先给最简解释，再说例外。",
    fit: "排查故障 · 归因 · 解释现象",
  },
  {
    name: "KISS 原则",
    en: "KEEP IT SIMPLE",
    quote: "先用最简单的办法做一版能用的，别提前优化。",
    fit: "写代码 · 定流程 · 做第一版",
  },
  {
    name: "Minimalism",
    en: "MINIMALISM",
    quote: "删到不能再删：只留一个重点，其余的都砍掉。",
    fit: "做 PPT · 写文案 · 整理信息",
  },
  {
    name: "费曼技巧",
    en: "THE FEYNMAN TECHNIQUE",
    quote: "像给十岁孩子讲：用生活里的例子，讲不通的地方标出来。",
    fit: "学新东西 · 拆黑话 · 讲给人听",
  },
];

/* Three short patches that fit almost any request. */
const PATCHES = [
  { name: "先问再做", quote: "开始前，先问我 3 个最关键的问题。" },
  { name: "唱个反调", quote: "别顺着我，站在反对者角度挑 3 个漏洞。" },
  { name: "防胡说", quote: "不确定就说不知道，关键事实给出来源。" },
];

export function PromptToolkit() {
  const surface = useRenderSurface();
  const isPrint = surface === "print";
  const isStatic = surface !== "live";
  const [copied, setCopied] = useState<string | null>(null);

  function copy(text: string) {
    if (isStatic) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(text);
    window.setTimeout(() => setCopied((c) => (c === text ? null : c)), 1400);
  }

  const stop = (e: PointerEvent) => e.stopPropagation();

  return (
    <div className="layout layout-prompts">
      <div className="prompts-head">
        <div>
          <p className="kicker accent">常用提示词 · 六个能背下来的原则</p>
          <h2>把要求，说成一个原则的名字</h2>
        </div>
        <p className="prompts-tip">
          {isPrint ? "可直接照抄 · 随手放进日常对话" : "点一下即可复制 · 可以拍照带走"}
        </p>
      </div>

      <div className="prompt-grid" onPointerDown={stop} onPointerUp={stop}>
        {PRINCIPLES.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className={`prompt-card ${copied === p.quote ? "is-copied" : ""}`}
            onClick={() => copy(p.quote)}
            disabled={isStatic}
            tabIndex={isStatic ? -1 : 0}
          >
            <div className="prompt-card-top">
              <span className="prompt-num tabular">{String(i + 1).padStart(2, "0")}</span>
              <span className="prompt-en">{p.en}</span>
            </div>
            <h3 className="prompt-name">{p.name}</h3>
            <p className="prompt-quote">「{p.quote}」</p>
            <p className="prompt-fit">
              <span>适合</span>
              {p.fit}
            </p>
          </button>
        ))}
      </div>

      <div className="prompt-strip" onPointerDown={stop} onPointerUp={stop}>
        <span className="prompt-strip-label">
          随身补丁
          <i>EVERYDAY PATCHES</i>
        </span>
        {PATCHES.map((p) => (
          <button
            key={p.name}
            type="button"
            className={`prompt-patch ${copied === p.quote ? "is-copied" : ""}`}
            onClick={() => copy(p.quote)}
            disabled={isStatic}
            tabIndex={isStatic ? -1 : 0}
          >
            <b>{p.name}</b>
            <span>「{p.quote}」</span>
          </button>
        ))}
      </div>
    </div>
  );
}
