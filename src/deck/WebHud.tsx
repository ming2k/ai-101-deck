import type { PointerEvent } from "react";
import { useDialogFocus } from "./a11y";
import { useDeckMode } from "./mode";
import type { Theme } from "./theme";

type Props = {
  index: number;
  total: number;
  visible: boolean;
  theme: Theme;
  fullscreenActive: boolean;
  fullscreenSupported: boolean;
  isTouch: boolean;
  helpOpen: boolean;
  onPrev: () => void;
  onNext: () => void;
  onOverview: () => void;
  onToggleTheme: () => void;
  onToggleFullscreen: () => void;
  onToggleHelp: () => void;
  /** Printable scenario URL — a plain link, so it can be opened, copied, middle-clicked. */
  printHref: string;
};

/**
 * Subtle floating control bar for online web readers.
 * Fades out when the pointer is idle so slides stay distraction-free.
 */
export function WebHud({
  index,
  total,
  visible,
  theme,
  fullscreenActive,
  fullscreenSupported,
  isTouch,
  helpOpen,
  onPrev,
  onNext,
  onOverview,
  onToggleTheme,
  onToggleFullscreen,
  onToggleHelp,
  printHref,
}: Props) {
  const stop = (e: PointerEvent) => e.stopPropagation();

  return (
    <nav
      className={`web-hud ${visible ? "is-visible" : ""}`}
      aria-label="幻灯片导航与工具"
      onPointerDown={stop}
      onPointerUp={stop}
    >
      <button type="button" onClick={onPrev} disabled={index <= 0} title="上一页 (←)" aria-label="上一页">
        ←
      </button>
      <button
        type="button"
        className="web-hud-page tabular"
        onClick={onOverview}
        title="全部幻灯片目录 (G)"
        aria-label={`全部幻灯片目录，第 ${index + 1} 页，共 ${total} 页`}
      >
        {index + 1} / {total}
      </button>
      <button type="button" onClick={onNext} disabled={index >= total - 1} title="下一页 (→)" aria-label="下一页">
        →
      </button>

      <i className="web-hud-sep" aria-hidden />

      <button type="button" onClick={onToggleTheme} title="切换浅色 / 深色 (D)">
        {theme === "dark" ? "浅色" : "深色"}
      </button>
      {/* The printable scenario is its own entry, so this is a real link, not a window.open. */}
      <a href={printHref} target="_blank" rel="noreferrer" title="打印 / 导出 PDF" aria-label="打开打印与导出视图">
        PDF
      </a>
      {fullscreenSupported && (
        <button type="button" onClick={onToggleFullscreen} title="全屏 (F)">
          {fullscreenActive ? "退出全屏" : "全屏"}
        </button>
      )}
      {!isTouch && (
        <button
          type="button"
          className="web-hud-help"
          onClick={onToggleHelp}
          title="快捷键说明 (?)"
          aria-label="快捷键说明"
          aria-expanded={helpOpen}
        >
          ?
        </button>
      )}
    </nav>
  );
}

export function ShortcutHelpModal({ onClose }: { onClose: () => void }) {
  const stop = (e: PointerEvent) => e.stopPropagation();
  const dialog = useDialogFocus<HTMLDivElement>(onClose);
  const mode = useDeckMode();
  // Only advertise keys that actually do something in this entry: the talk has a speaker
  // console but no HUD, the reading entry has a HUD but no way into the stage.
  const rows: [string, string][] = [
    ["→ / ↓ / Space / PageDown", "下一步 / 下一页"],
    ["← / ↑ / PageUp", "上一步 / 上一页"],
    ["Home / End", "第一页 / 最后一页"],
    ["G", "打开 / 关闭全部页面目录"],
    ["F", "进入 / 退出全屏"],
    ["D", "切换浅色 / 深色主题"],
    ["B 或 .", "黑屏（翻页笔黑屏键）"],
    ...(mode === "present"
      ? ([["P", "打开双屏讲者控制台"]] as [string, string][])
      : ([["H", "显示 / 隐藏底部工具栏"]] as [string, string][])),
  ];

  return (
    // The scrim is a pointer convenience; Escape and the close button are the accessible paths.
    <div
      className="shortcut-backdrop"
      aria-hidden
      onPointerDown={stop}
      onPointerUp={(e) => {
        // Only a press that both starts and ends on the scrim dismisses it.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialog}
        className="shortcut-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcut-help-title"
        tabIndex={-1}
      >
        <div className="shortcut-head">
          <h3 id="shortcut-help-title">快捷键与模式</h3>
          <button type="button" onClick={onClose} aria-label="关闭">
            ✕
          </button>
        </div>
        <dl className="shortcut-list">
          {rows.map(([k, desc]) => (
            <div key={k} className="shortcut-row">
              <dt>
                <kbd>{k}</kbd>
              </dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
        <p className="shortcut-foot">
          场景入口：<code>/</code> 在线阅读 · <code>/present.html</code> 演讲 · <code>/print.html</code> 打印与导出
        </p>
      </div>
    </div>
  );
}
