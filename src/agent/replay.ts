import type { HomeState } from "./config";
import type { ToolIconName } from "./ToolIcon";

export type ReplayLogEntry =
  | { kind: "user"; text: string }
  | { kind: "round"; n: number }
  | { kind: "reason"; text: string }
  | { kind: "act"; icon: ToolIconName; title: string; detail: string; ok: boolean }
  | { kind: "observe"; text: string }
  | { kind: "reply"; text: string }
  | { kind: "error"; text: string };

export type PlannedCall = {
  name: "set_light" | "set_curtain" | "set_speaker" | "play_music" | "pause_music";
  args: Record<string, unknown>;
};

export type ReplayPlan = {
  reason: string;
  calls: PlannedCall[];
  reply: (results: string[], home: HomeState) => string;
};

/**
 * Deterministic local ReAct planner for static web deployments and offline
 * presentation fallback. Mirrors the exact tool schema & state-awareness of
 * the live LLM, including the "tools unplugged" contrast experiment.
 */
export function planReplay(prompt: string, home: HomeState, toolsOn: boolean): ReplayPlan {
  const q = prompt.trim();

  if (!toolsOn) {
    return {
      reason: "当前没有可用的外部工具，只能用纯文字回复。",
      calls: [],
      reply: () =>
        `好的，我明白你想「${q}」——不过我现在没有接上控制家里设备的工具，只能口头答应你，没办法真的去操作灯、窗帘或音箱。`,
    };
  }

  const calls: PlannedCall[] = [];
  const wants: string[] = [];

  // Sleep / all-off scenario
  if (/睡|晚安|全关|都关/.test(q)) {
    if (home.lightOn) {
      calls.push({ name: "set_light", args: { on: false } });
      wants.push("关灯");
    }
    if (home.curtainOpen) {
      calls.push({ name: "set_curtain", args: { open: false } });
      wants.push("拉上窗帘");
    }
    if (home.speakerOn || home.playing) {
      calls.push({ name: "set_speaker", args: { on: false } });
      wants.push("关掉音箱");
    }
    if (!calls.length) {
      return {
        reason: "检查当前家居状态：灯、窗帘和音箱都已经关好了，不需要重复调用工具。",
        calls: [],
        reply: () => "灯、窗帘和音箱都已经关好啦，安心休息吧，晚安。",
      };
    }
    return {
      reason: `用户准备休息，检查当前状态后决定依次执行：${wants.join("、")}。`,
      calls,
      reply: () => "灯关了、窗帘拉上了，音箱也帮你关好了。晚安，好好休息。",
    };
  }

  // Light control
  if (/关灯|把灯关|灯关掉|熄灯/.test(q)) {
    if (home.lightOn) {
      calls.push({ name: "set_light", args: { on: false } });
      wants.push("关灯");
    }
  } else if (/开灯|把灯开|亮灯|太暗/.test(q)) {
    if (!home.lightOn) {
      calls.push({ name: "set_light", args: { on: true } });
      wants.push("开灯");
    }
  }

  // Curtain control
  if (/拉上窗帘|关窗帘|窗帘拉上|遮光/.test(q)) {
    if (home.curtainOpen) {
      calls.push({ name: "set_curtain", args: { open: false } });
      wants.push("拉上窗帘");
    }
  } else if (/拉开窗帘|开窗帘|窗帘拉开|透光|晒太阳/.test(q)) {
    if (!home.curtainOpen) {
      calls.push({ name: "set_curtain", args: { open: true } });
      wants.push("拉开窗帘");
    }
  }

  // Music & speaker control
  if (/暂停|停一下|别放|安静/.test(q)) {
    if (home.playing) {
      calls.push({ name: "pause_music", args: {} });
      wants.push("暂停音乐");
    }
  } else if (/关音箱|关掉音箱|音箱关/.test(q)) {
    if (home.speakerOn || home.playing) {
      calls.push({ name: "set_speaker", args: { on: false } });
      wants.push("关闭音箱");
    }
  } else if (/放一首|放音乐|播音乐|播放|Nobody Knows|听歌|来点音乐/i.test(q)) {
    if (!home.playing) {
      calls.push({ name: "play_music", args: {} });
      wants.push("播放《Nobody Knows》");
    }
  } else if (/开音箱|打开音箱/.test(q)) {
    if (!home.speakerOn) {
      calls.push({ name: "set_speaker", args: { on: true } });
      wants.push("打开音箱");
    }
  }

  // Status query combined with pause
  if (/放的是什么|什么歌|现在/.test(q) && /暂停/.test(q)) {
    return {
      reason: home.playing
        ? "用户问当前曲目并要求暂停，先调用 pause_music 暂停播放，再告知曲目信息。"
        : "检查状态发现当前没有在播放音乐，无需调用工具，直接回复即可。",
      calls,
      reply: (_res, next) =>
        home.playing
          ? "刚才放的是 Ludovico Einaudi 的《Nobody Knows》，已经帮你暂停了，音箱还开着。"
          : next.speakerOn
            ? "现在没有在放音乐，音箱处于待机状态。"
            : "现在音箱是关着的，没有在播放音乐。",
    };
  }

  if (calls.length > 0) {
    return {
      reason: `根据当前家居状态，需要调用 ${calls.length} 个工具：${wants.join("，")}。`,
      calls,
      reply: () => `搞定啦！已经为你${wants.join("，并")}。`,
    };
  }

  // Fallback status answer
  return {
    reason: "检查当前客厅状态，判断不需要改动设备，直接回复当前情况。",
    calls: [],
    reply: (_res, next) => {
      const parts = [
        next.lightOn ? "灯开着" : "灯关着",
        next.curtainOpen ? "窗帘拉开了" : "窗帘拉着",
        next.playing ? "音箱正在播放《Nobody Knows》" : next.speakerOn ? "音箱开着（未播放）" : "音箱关着",
      ];
      return `收到！目前客厅里${parts.join("，")}。你可以直接让我开关灯、拉窗帘或放音乐。`;
    },
  };
}

/** Curated static state rendered in PDF / print snapshots so readers see a full ReAct trace. */
export const PRINT_SNAPSHOT_HOME: HomeState = {
  lightOn: true,
  curtainOpen: true,
  speakerOn: true,
  playing: true,
};

export const PRINT_SNAPSHOT_LOG: ReplayLogEntry[] = [
  { kind: "user", text: "把窗帘拉开，放一首 Nobody Knows" },
  { kind: "round", n: 1 },
  {
    kind: "reason",
    text: "客厅现在窗帘拉着、音箱关着。需要调用两个工具：先拉开窗帘，再直接播放《Nobody Knows》（会自动打开音箱）。",
  },
  { kind: "act", icon: "curtain", title: "开合窗帘", detail: "open: true · 拉开", ok: true },
  { kind: "observe", text: "窗帘已拉开，窗外的光透进来了。" },
  { kind: "act", icon: "play", title: "播放音乐", detail: "播放《Nobody Knows》", ok: true },
  { kind: "observe", text: "音箱已打开，正在播放《Nobody Knows》— Ludovico Einaudi。" },
  { kind: "reply", text: "窗帘已经拉开，音乐《Nobody Knows》也放起来了，慢慢享受这会儿的光和旋律吧。" },
];
