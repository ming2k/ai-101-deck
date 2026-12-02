import { motion } from "motion/react";
import { Reveal } from "../deck/Reveal";

type Kind = "agents" | "skill" | "mcp";

const ITEMS: {
  file: string;
  badge: string;
  kind: Kind;
  title: string;
  analogy: string;
  desc: string;
  inject: { label: string; text: string }[];
  use: string[];
  snippet: string;
}[] = [
  {
    file: "AGENTS.md",
    badge: "常驻",
    kind: "agents",
    title: "项目规矩",
    analogy: "像贴在项目门口的「店规」",
    desc: "这个仓库怎么跑、怎么测、哪些线不能踩。",
    inject: [
      { label: "每次请求", text: "都带在上下文里" },
      { label: "位置", text: "system / developer 层" },
    ],
    use: ["启动命令", "代码规范", "目录结构", "禁止事项"],
    snippet: "# 项目约定\n运行: npm test\n禁止: 直接改 main",
  },
  {
    file: "SKILL.md",
    badge: "按需",
    kind: "skill",
    title: "操作手册",
    analogy: "像放在抽屉里的说明书",
    desc: "一件事的完整做法：步骤、脚本、注意事项。",
    inject: [
      { label: "先放", text: "name + description" },
      { label: "命中后", text: "才加载全文" },
    ],
    use: ["触发条件", "操作步骤", "脚本", "验收标准"],
    snippet: "name: deploy\ndescription: 发布到生产\n→ 真的要用时，才加载全文",
  },
  {
    file: "MCP",
    badge: "工具",
    kind: "mcp",
    title: "万能插座",
    analogy: "像墙上的 USB-C 插座",
    desc: "把外部系统接成模型能调用的工具和资源。",
    inject: [
      { label: "进上下文", text: "工具名 + 参数说明" },
      { label: "真执行", text: "在外部系统里" },
    ],
    use: ["工具", "资源", "提示词模板", "外部数据"],
    snippet: "tools/list  → 工具说明书\ntools/call  → 真正执行",
  },
];

const GRID = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.08 } },
};

const CARD = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 220, damping: 24 },
  },
};

export function HarnessExtension() {
  return (
    <div className="layout layout-harness-ext">
      <header className="hx-head">
        <div>
          <p className="kicker accent">Harness · 还在继续长</p>
          <h2>装备越来越多，本质没变</h2>
        </div>
        <p className="hx-lede">
          AGENTS.md、SKILL.md、MCP——名字不同，本质相同：
          <strong>都是把模型该知道的规矩、做法和工具，拼进上下文。</strong>
        </p>
      </header>

      <motion.div className="hx-grid" variants={GRID} initial="hidden" animate="show">
        {ITEMS.map((item) => (
          <motion.article key={item.file} className={`hx-card is-${item.kind}`} variants={CARD}>
            <div className="hx-card-head">
              <span className="hx-icon">
                <HarnessIcon kind={item.kind} />
              </span>
              <div className="hx-title">
                <code>{item.file}</code>
                <h3>{item.title}</h3>
              </div>
              <span className="hx-badge">{item.badge}</span>
            </div>

            <p className="hx-analogy">{item.analogy}</p>
            <p className="hx-desc">{item.desc}</p>

            <div className="hx-inject">
              <span className="hx-inject-title">怎么进上下文</span>
              {item.inject.map((row) => (
                <div key={row.label} className="hx-inject-row">
                  <b>{row.label}</b>
                  <i>→</i>
                  <span>{row.text}</span>
                </div>
              ))}
            </div>

            <div className="hx-use">
              <span>常见内容</span>
              <div>
                {item.use.map((u) => (
                  <em key={u}>{u}</em>
                ))}
              </div>
            </div>

            <pre className="hx-snippet">{item.snippet}</pre>
          </motion.article>
        ))}
      </motion.div>

      <Reveal at={1} className="hx-bottom">
        <span className="hx-bottom-label">写法不同，本质一样</span>
        <div className="hx-bottom-flow">
          <span>AGENTS.md</span>
          <i>+</i>
          <span>SKILL.md</span>
          <i>+</i>
          <span>MCP</span>
          <i>→</i>
          <strong>都拼进 CONTEXT WINDOW</strong>
        </div>
        <em>模型本身没变，变的是它眼前多了什么</em>
      </Reveal>
    </div>
  );
}

function HarnessIcon({ kind }: { kind: Kind }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {kind === "agents" && (
        <>
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v5h5" />
          <path d="M9 12h6M9 16h6" />
        </>
      )}
      {kind === "skill" && (
        <>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z" />
          <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
          <path d="M8 7h7M8 10h5" />
        </>
      )}
      {kind === "mcp" && (
        <>
          <path d="M9 3v5M15 3v5" />
          <path d="M6 8h12v3a6 6 0 0 1-12 0z" />
          <path d="M12 17v4" />
        </>
      )}
    </svg>
  );
}
