/**
 * Last page: where to buy the same intelligence for less. Shared by all three scenarios,
 * so it ships in the common chunk.
 *
 * Prices move every week, so this page gives direction, not numbers. Its rules are
 * namespaced under .deals-* / .deal-* and ship with the markup, so the page travels as a
 * single unit.
 */

/* ── Last page: where to buy the same intelligence for less ──
   Prices move every week, so this page gives direction, not numbers.
   Its rules are namespaced under .deals-* / .deal-* and ship with the
   markup, so the page travels as one unit. */

type Deal = {
  num: string;
  tag: string;
  tone: "plan" | "discount" | "repo";
  title: string;
  en: string;
  lead: string;
  rows: { label: string; text: string; mono?: boolean }[];
  warn: string;
};

const DEALS: Deal[] = [
  {
    num: "01",
    tag: "更便宜的套餐",
    tone: "plan",
    title: "OpenCode / CommandCode",
    en: "CODING AGENT PLANS",
    lead: "不走官方月费，换一个入口，多颗模型随便切",
    rows: [
      { label: "价格", text: "月费普遍低于官方订阅，还常送额度" },
      { label: "多模型", text: "一个入口切 Claude、GPT、Gemini，随时换" },
      { label: "中转站", text: "按量付费、人民币结算，不用外币卡" },
    ],
    warn: "中转站先小额试；聊天要过第三方，敏感资料别传。",
  },
  {
    num: "02",
    tag: "新用户骨折价",
    tone: "discount",
    title: "Gemini",
    en: "NEW USER PRICING",
    lead: "新号首期经常打到一两折，先试再决定",
    rows: [
      { label: "试用", text: "先蹭免费额度，觉得值再付费" },
      { label: "折扣", text: "新用户 / 学生价常年有，先查资格" },
      { label: "续费", text: "优惠多在首期，第二期回到原价" },
    ],
    warn: "用常用账号开，别把重要资料押在一次性小号上。",
  },
  {
    num: "03",
    tag: "带走这个仓库",
    tone: "repo",
    title: "anthropics/skills",
    en: "OFFICIAL SKILLS",
    lead: "官方技能包：别人写好的说明书，拿来就能用",
    rows: [
      { label: "仓库", text: "github.com/anthropics/skills", mono: true },
      { label: "内容", text: "一个技能一个文件夹：SKILL.md + 脚本" },
      { label: "用法", text: "放进 Agent 的技能目录，用到才加载" },
    ],
    warn: "装之前读一遍：技能就是能让 AI 动你文件的说明书。",
  },
];

/* Useful addresses to photograph on the way out: the deck's own source,
   the two leaderboards cited earlier, and the official skills repo. */
const REF_LINKS: { label: string; text: string }[] = [
  { label: "本场源码", text: "github.com/ming2k/ai-101-deck" },
  { label: "AI 擂台榜", text: "arena.ai/leaderboard" },
  { label: "模型复测", text: "artificialanalysis.ai" },
  { label: "官方技能包", text: "github.com/anthropics/skills" },
];

const DEAL_STYLES = `
.layout-deals { padding: var(--page-top-dense) var(--page-x-dense) var(--page-bottom-dense); justify-content: flex-start; }
.deals-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 48px;
  margin-bottom: 22px;
}
.deals-head .kicker { margin-bottom: 10px; }
.deals-head h2 { font-size: var(--type-title); margin: 0; }
.deals-lede {
  max-width: 640px;
  padding-bottom: 6px;
  font-size: var(--type-body-sm);
  line-height: var(--lh-body);
  color: var(--muted);
  text-align: right;
}
.deals-lede strong { color: var(--ink); font-weight: 600; }

.deals-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}
.deal-card {
  display: flex;
  flex-direction: column;
  padding: 26px 30px 24px;
  background: var(--surface);
  border: 1px solid var(--rule);
  border-top: 4px solid var(--accent);
  border-radius: var(--radius-md);
}
.deal-card.is-discount { border-top-color: var(--warn); }
.deal-card.is-repo { border-top-color: var(--ink); }

.deal-top { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; }
.deal-num {
  font-family: var(--serif);
  font-size: var(--type-caption);
  font-weight: 600;
  line-height: var(--lh-none);
  color: var(--accent);
}
.deal-card.is-discount .deal-num { color: var(--warn); }
.deal-card.is-repo .deal-num { color: var(--ink); }
.deal-tag {
  padding: 4px 12px;
  border: 1px solid var(--rule);
  border-radius: var(--radius-pill);
  background: var(--paper);
  font-size: var(--type-micro);
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
}

.deal-card h3 {
  margin-top: 14px;
  font-family: var(--serif);
  font-size: var(--type-heading-sm);
  font-weight: 600;
  line-height: var(--lh-tight);
}
.deal-en {
  margin-top: 6px;
  font-size: var(--type-micro);
  font-weight: 600;
  letter-spacing: var(--tracking-caps);
  color: var(--faint);
}
.deal-lead {
  margin-top: 14px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--rule);
  font-family: var(--serif);
  font-size: var(--type-body-sm);
  line-height: var(--lh-snug);
  color: var(--ink);
}

.deal-rows {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 16px 0;
}
.deal-row { display: grid; grid-template-columns: 64px 1fr; gap: 12px; align-items: baseline; }
.deal-row dt {
  font-size: var(--type-micro);
  font-weight: 600;
  letter-spacing: var(--tracking-wide);
  color: var(--accent);
}
.deal-card.is-discount .deal-row dt { color: var(--warn); }
.deal-card.is-repo .deal-row dt { color: var(--ink); }
.deal-row dd { font-size: var(--type-caption); line-height: var(--lh-snug); color: var(--muted); }
.deal-row dd code { font-family: var(--mono); font-size: var(--type-micro); color: var(--ink); }

.deal-warn {
  padding-top: 14px;
  border-top: 1px solid var(--rule);
  font-size: var(--type-micro);
  line-height: var(--lh-snug);
  color: var(--warn);
}
.deal-card.is-repo .deal-warn { color: var(--muted); }

/* Bottom strip: the links people actually want to carry home. */
.deals-links {
  flex: none;
  display: grid;
  grid-template-columns: auto repeat(4, 1fr);
  align-items: center;
  gap: 18px;
  margin-top: 18px;
  padding: 14px 24px;
  border: 1px solid var(--rule);
  border-radius: var(--radius-md);
  background: var(--surface);
}
.deals-links-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-right: 22px;
  border-right: 1px solid var(--rule);
}
.deals-links-label b { font-family: var(--serif); font-size: var(--type-body-sm); font-weight: 600; }
.deals-links-label span { font-size: var(--type-label); color: var(--faint); }
.deals-link { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.deals-link-label {
  font-size: var(--type-label);
  font-weight: 600;
  letter-spacing: var(--tracking-wide);
  color: var(--accent);
}
.deals-link-text {
  overflow: hidden;
  font-family: var(--mono);
  font-size: 18px;
  line-height: var(--lh-snug);
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}
`;

export function BuyingGuideSlide() {
  return (
    <div className="layout layout-deals">
      <style>{DEAL_STYLES}</style>

      <header className="deals-head">
        <div>
          <p className="kicker accent">最后一页 · 省钱清单</p>
          <h2>同样的模型，怎么买更便宜</h2>
        </div>
        <p className="deals-lede">
          价格和活动一直在变——这一页只给方向：<strong>先小额试，重要的活走官方通道</strong>，下单前自己再核一次。
        </p>
      </header>

      <div className="deals-grid">
        {DEALS.map((deal) => (
          <article key={deal.num} className={`deal-card is-${deal.tone}`}>
            <div className="deal-top">
              <span className="deal-num tabular">{deal.num}</span>
              <span className="deal-tag">{deal.tag}</span>
            </div>

            <h3>{deal.title}</h3>
            <span className="deal-en">{deal.en}</span>
            <p className="deal-lead">{deal.lead}</p>

            <dl className="deal-rows">
              {deal.rows.map((row) => (
                <div key={row.label} className="deal-row">
                  <dt>{row.label}</dt>
                  <dd>{row.mono ? <code>{row.text}</code> : row.text}</dd>
                </div>
              ))}
            </dl>

            <p className="deal-warn">{deal.warn}</p>
          </article>
        ))}
      </div>

      <div className="deals-links">
        <div className="deals-links-label">
          <b>参考链接</b>
          <span>拍照带走</span>
        </div>
        {REF_LINKS.map((link) => (
          <div key={link.text} className="deals-link">
            <span className="deals-link-label">{link.label}</span>
            <code className="deals-link-text">{link.text}</code>
          </div>
        ))}
      </div>
    </div>
  );
}
