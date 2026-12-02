import { describe, expect, it } from "vitest";
import { EXAMPLES, type HomeState, INITIAL_HOME, TOOL_SCHEMAS, TOOLS } from "../src/agent/config.ts";
import { PRINT_SNAPSHOT_HOME, planReplay } from "../src/agent/replay.ts";
import { channelOf, composeSlides, type SlideBlueprint } from "../src/deck/compose.ts";
import { entryUrl, isPresenterSearch, printPresetFromSearch } from "../src/deck/entryUrls.ts";

/*
 * Pure-logic tests. The browser smoke test proves the deck renders; these prove the rules
 * behind it, so a refactor breaks a test instead of a talk.
 */

describe("entry URLs", () => {
  it("reads the print preset, defaulting to the 16:9 slide edition", () => {
    expect(printPresetFromSearch("?preset=paper")).toBe("paper");
    expect(printPresetFromSearch("?preset=handout")).toBe("handout");
    expect(printPresetFromSearch("?preset=slide")).toBe("slide");
    expect(printPresetFromSearch("?preset=nonsense")).toBe("slide");
    expect(printPresetFromSearch("")).toBe("slide");
  });

  it("treats ?presenter as the talk entry's only flag", () => {
    expect(isPresenterSearch("?presenter")).toBe(true);
    expect(isPresenterSearch("?presenter&x=1")).toBe(true);
    expect(isPresenterSearch("?presenters")).toBe(false);
    expect(isPresenterSearch("")).toBe(false);
  });

  it("builds entry links from the deployment base", () => {
    const base = import.meta.env.BASE_URL;
    expect(entryUrl("web")).toBe(`${base}`);
    expect(entryUrl("present", { search: "?presenter", hash: "#/pretrain" })).toBe(
      `${base}present.html?presenter#/pretrain`,
    );
    expect(entryUrl("print", { search: "?preset=paper" })).toBe(`${base}print.html?preset=paper`);
  });
});

describe("catalog composition", () => {
  const catalog: Record<"a" | "b", SlideBlueprint> = {
    a: { section: "s1", content: "A" },
    b: { section: "s2", content: "B", steps: 2 },
  };

  it("materialises the sequence in order, keyed by id", () => {
    expect(composeSlides(catalog, ["b", "a"] as const).map((s) => s.id)).toEqual(["b", "a"]);
    expect(composeSlides(catalog, ["a"] as const)[0]).toEqual({ id: "a", section: "s1", content: "A" });
  });

  it("keeps the per-slide metadata the sequence relies on", () => {
    const byId = Object.fromEntries(composeSlides(catalog, ["b", "a"] as const).map((s) => [s.id, s]));
    expect(byId.b.steps).toBe(2);
    expect(byId.a.steps).toBeUndefined();
  });

  it("renders nothing the sequence omits", () => {
    const composed = composeSlides(catalog, ["a"] as const);
    expect(composed).toHaveLength(1);
  });

  it("rejects a sequence that repeats an id (dev-only guard)", () => {
    // `import.meta.env.DEV` is true under vitest, the same guard the dev server relies on.
    expect(() => composeSlides(catalog, ["a", "a"] as const)).toThrow(/duplicate slide id/);
  });

  it("maps the presenter role onto the talk channel", () => {
    expect(channelOf("presenter")).toBe("present");
    expect(channelOf("web")).toBe("web");
    expect(channelOf("print")).toBe("print");
  });
});

describe("offline planner", () => {
  const home: HomeState = { lightOn: true, curtainOpen: false, speakerOn: false, playing: false };

  it("only calls tools whose state would actually change", () => {
    const plan = planReplay("开灯", home, true);
    expect(plan.calls).toHaveLength(0);
    expect(plan.reason).toContain("不需要");

    const off = planReplay("把灯关掉", home, true);
    expect(off.calls).toEqual([{ name: "set_light", args: { on: false } }]);
  });

  it("plans a whole bedtime routine in one round", () => {
    const plan = planReplay("我先睡了，晚安", home, true);
    expect(plan.calls.map((c) => c.name)).toEqual(["set_light"]);
    expect(plan.reason).toContain("关灯");
  });

  it("refuses to act when the tools are unplugged, and says so", () => {
    const plan = planReplay("开灯", { ...home, lightOn: false }, false);
    expect(plan.calls).toEqual([]);
    expect(plan.reply([], home)).toContain("没有接上");
  });

  it("answers a status question from the latest state, not the stale one", () => {
    const plan = planReplay("现在客厅怎么样", home, true);
    expect(plan.calls).toEqual([]);
    expect(plan.reply([], { ...home, lightOn: false, curtainOpen: true })).toContain("窗帘拉开了");
  });

  it("replies identically for the same input — the replay must be deterministic", () => {
    const a = planReplay("放一首 Nobody Knows", home, true);
    const b = planReplay("放一首 Nobody Knows", home, true);
    expect(a.calls).toEqual(b.calls);
    expect(a.reply([], home)).toBe(b.reply([], home));
  });

  it("is grounded in the initial state the demo ships", () => {
    expect(planReplay("开灯", INITIAL_HOME, true).calls).toEqual([]);
    expect(INITIAL_HOME.lightOn).toBe(true);
  });
});

describe("tool schemas", () => {
  it("declares every tool exactly once, and no more", () => {
    const declared = TOOLS.map((t) => t.name).sort();
    const schemaNames = TOOL_SCHEMAS.map((s) => s.function.name).sort();
    expect(schemaNames).toEqual(declared);
    expect(new Set(schemaNames).size).toBe(schemaNames.length);
  });

  it("gives every tool a description the model can act on", () => {
    for (const schema of TOOL_SCHEMAS) {
      expect(schema.type).toBe("function");
      expect(schema.function.description.length).toBeGreaterThan(10);
    }
  });
});

describe("example prompts", () => {
  it("every example prompt the slide offers produces a usable answer", () => {
    // These are the buttons the audience taps on stage: a prompt that plans nothing AND has
    // nothing to say would look broken. "现在放的是什么？先暂停一下" legitimately plans no call
    // from the shipped state — nothing is playing — so the bar is "acts or explains".
    for (const prompt of EXAMPLES) {
      const plan = planReplay(prompt, INITIAL_HOME, true);
      expect(plan.reason.length, prompt).toBeGreaterThan(10);
      expect(plan.reply([], INITIAL_HOME).length, prompt).toBeGreaterThan(10);
      expect(
        plan.calls.length > 0 || plan.reason.includes("不需要") || plan.reason.includes("没有在播放"),
        prompt,
      ).toBe(true);
    }
  });

  it("plans the pause the status example asks for once music is actually playing", () => {
    const playing: HomeState = { ...INITIAL_HOME, speakerOn: true, playing: true };
    const plan = planReplay("现在放的是什么？先暂停一下", playing, true);
    expect(plan.calls).toEqual([{ name: "pause_music", args: {} }]);
    expect(plan.reply([], playing)).toContain("Nobody Knows");
  });

  it("only ever names tools that exist", () => {
    const known = new Set(TOOLS.map((t) => t.name));
    for (const prompt of EXAMPLES) {
      for (const call of planReplay(prompt, INITIAL_HOME, true).calls) {
        expect(known.has(call.name), `${prompt} -> ${call.name}`).toBe(true);
      }
    }
  });
});

describe("print snapshot", () => {
  it("describes a state the scene can actually render", () => {
    // The PDF shows a live-looking trace; it must not contradict its own caption.
    expect(PRINT_SNAPSHOT_HOME).toMatchObject({ curtainOpen: true, playing: true, speakerOn: true });
  });
});
