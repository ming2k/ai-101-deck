import type { ToolIconName } from "./ToolIcon";

/*
 * The whole "agent" in one file: a prompt + a list of tools.
 * Slide 2 shows exactly this text; slide 3 runs exactly this config. No hidden tricks.
 */

export type HomeState = {
  lightOn: boolean;
  curtainOpen: boolean;
  speakerOn: boolean;
  playing: boolean;
};

export const INITIAL_HOME: HomeState = {
  lightOn: true,
  curtainOpen: false,
  speakerOn: false,
  playing: false,
};

export const SYSTEM_PROMPT =
  "你是这个温馨小家的管家。用户用一句话提要求，你要调用工具去操作客厅里的灯、窗帘和音箱。可以一次调用多个工具；根据工具返回的结果继续下一步；如果当前状态已经满足要求，就不要重复调用该工具。做完后用一句简短、温暖的中文告诉用户你做了什么。思考过程也必须用中文，简短说明下一步打算。不要假装执行，也不要编造工具没有返回的结果。";

/** Appended to the system prompt on every round, so the model always sees the current home. */
export function homeBrief(home: HomeState): string {
  const light = home.lightOn ? "开着" : "关着";
  const curtain = home.curtainOpen ? "已拉开" : "已拉上";
  const speaker = home.speakerOn ? "已打开" : "关着";
  const music = home.playing ? "正在播放《Nobody Knows》" : "暂停";
  return `当前家居状态：灯${light}；窗帘${curtain}；音箱${speaker}，音乐${music}。`;
}

/** What the audience sees on slide 2: icon, name, one line. */
export type ToolDef = {
  name: string;
  icon: ToolIconName;
  title: string;
  summary: string;
  signature: string;
  description: string;
  parameters: Record<string, unknown>;
};

export const TOOLS: ToolDef[] = [
  {
    name: "set_light",
    icon: "light",
    title: "开关灯",
    summary: "客厅落地灯，开 / 关",
    signature: "on: boolean",
    description: "打开或关闭客厅的落地灯。",
    parameters: {
      type: "object",
      properties: { on: { type: "boolean", description: "true 开灯，false 关灯" } },
      required: ["on"],
    },
  },
  {
    name: "set_curtain",
    icon: "curtain",
    title: "开合窗帘",
    summary: "客厅窗帘，拉开 / 拉上",
    signature: "open: boolean",
    description: "拉开或拉上客厅的窗帘。",
    parameters: {
      type: "object",
      properties: { open: { type: "boolean", description: "true 拉开，false 拉上" } },
      required: ["open"],
    },
  },
  {
    name: "set_speaker",
    icon: "speaker",
    title: "开关音箱",
    summary: "音箱电源，开 / 关",
    signature: "on: boolean",
    description: "打开或关闭客厅音箱。关闭音箱会同时停止播放。",
    parameters: {
      type: "object",
      properties: { on: { type: "boolean", description: "true 打开，false 关闭" } },
      required: ["on"],
    },
  },
  {
    name: "play_music",
    icon: "play",
    title: "播放音乐",
    summary: "播放《Nobody Knows》",
    signature: "无参数",
    description: "在客厅音箱上播放 Ludovico Einaudi 的《Nobody Knows》。如果音箱没开，会自动打开。",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "pause_music",
    icon: "pause",
    title: "暂停音乐",
    summary: "暂停当前播放",
    signature: "无参数",
    description: "暂停正在播放的音乐；音箱保持打开。",
    parameters: { type: "object", properties: {} },
  },
];

/** OpenAI-style tool schema sent to the model. */
export const TOOL_SCHEMAS = TOOLS.map((t) => ({
  type: "function" as const,
  function: { name: t.name, description: t.description, parameters: t.parameters },
}));

export const EXAMPLES = [
  "把窗帘拉开，放一首 Nobody Knows",
  "关灯，只留音箱放音乐",
  "我要睡了：关灯、拉上窗帘、关音箱",
  "现在放的是什么？先暂停一下",
];
