import type { SlideBlueprint } from "../deck/compose";
import { Title } from "../layouts";
import { ModelAudienceSlide } from "../sections/ModelAudienceSlide";
import { LIVE_CATALOG } from "./live";

/*
 * Scenario: the in-room talk (`present`, and `presenter` which mirrors it 1:1).
 * Adds the two pages that only work with a room full of people: the show-of-hands pause and
 * the open-floor discussion page.
 */
export const PRESENT_CATALOG = {
  ...LIVE_CATALOG,
  "model-audience": {
    section: "model",
    notes:
      "知道了什么是模型，把话筒抛给现场互动 1 分钟：\n" +
      "「大家都知道哪些模型？平时在用的或者听过名字的，随便喊！」\n" +
      "收集几个现场回答后，顺势翻到下一页看主流厂商与模型全家福。",
    content: <ModelAudienceSlide />,
  },
  "open-floor": {
    section: "close",
    bare: true,
    notes:
      "最后留一段自由时间，不做成正式的 Q&A。\n" +
      "可以请现场分享自己的用法、踩过的坑、好用的提示词或工作流，也可以随时提问。\n" +
      "不急着填满，留一点安静的余地；需要复盘时随时按 G 回到任意一页。\n" +
      "讲完或有人问「怎么买」时，再翻到最后一页：省钱清单，留给大家拍照。",
    content: (
      <Title
        kicker="自由时间 · OPEN FLOOR"
        title="剩下的时间，交给你们"
        subtitle="想分享自己的用法、踩过的坑，或者有问题问我——都欢迎"
      />
    ),
  },
} satisfies Record<string, SlideBlueprint>;

export const PRESENT_SEQUENCE: readonly (keyof typeof PRESENT_CATALOG)[] = [
  "title",
  "questions",
  "what-is-ai",
  "ai-history",
  "what-is-model",
  "model-audience",
  "model-roster",
  "intern",
  "pretrain",
  "scaling-law",
  "posttrain",
  "context",
  "harness-concept",
  "harness-timeline",
  "agent-what",
  "agent-how",
  "agent-live",
  "harness-extension",
  "product-choice",
  "model-eval",
  "model-experience",
  "model-metrics",
  "prompt-rome",
  "prompt-jargon",
  "prompt-toolkit",
  "output-format",
  "cope-with-ai",
  "open-floor",
  "buy-cheaper",
  "sign-off",
];
