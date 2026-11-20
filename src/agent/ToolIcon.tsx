export type ToolIconName = "light" | "curtain" | "speaker" | "play" | "pause" | "tool";

/** Small line icons for the agent slides. No emoji, same visual voice as the deck. */
export function ToolIcon({ name, size = 24 }: { name: ToolIconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {name === "light" && (
        <>
          <path d="M9 18h6" />
          <path d="M10 21h4" />
          <path d="M8.1 14.6a6 6 0 1 1 7.8 0c-.8.7-1.2 1.5-1.2 2.4h-5.4c0-.9-.4-1.7-1.2-2.4Z" />
        </>
      )}
      {name === "curtain" && (
        <>
          <path d="M3 5h18" />
          <path d="M6 5v15c2.6 0 3.6-3 3.6-15" />
          <path d="M18 5v15c-2.6 0-3.6-3-3.6-15" />
          <path d="M9.6 9.5c0 3-.4 5.2-1.2 7.2" />
          <path d="M14.4 9.5c0 3 .4 5.2 1.2 7.2" />
        </>
      )}
      {name === "speaker" && (
        <>
          <rect x="6" y="3" width="12" height="18" rx="2.5" />
          <circle cx="12" cy="14.5" r="3" />
          <circle cx="12" cy="7.2" r="1" />
        </>
      )}
      {name === "play" && <path d="M8 5.5v13L19 12Z" />}
      {name === "pause" && <path d="M9 5v14M15 5v14" />}
      {name === "tool" && (
        <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2 2.3-2.3Z" />
      )}
    </svg>
  );
}
