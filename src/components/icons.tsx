type P = { size?: number; color?: string };
const base = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const Back = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M15 18l-6-6 6-6" /></svg>
);
export const Forward = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M9 18l6-6-6-6" /></svg>
);
export const Close = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const Pencil = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
);
export const ShareUp = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" /><path d="M12 3v13M7 8l5-5 5 5" /></svg>
);
export const Chat = ({ size = 26, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z" /></svg>
);
export const Camera = ({ size = 26, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /></svg>
);
export const XMark = ({ size = 26, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M4 4l16 16M20 4L4 20" /></svg>
);
export const ListEdit = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M4 6h10M4 12h10M4 18h6" /><path d="M17.5 13.5l2-2a1.4 1.4 0 0 1 2 2l-5 5L14 19l.5-2.5z" /></svg>
);
export const Up = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M6 15l6-6 6 6" /></svg>
);
export const Down = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M6 9l6 6 6-6" /></svg>
);
export const Trash = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const Plus = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color)}><path d="M12 5v14M5 12h14" /></svg>
);

/** A person with no face, name or photo: shows the writer is anonymous. */
export const Faceless = ({ size = 24, color = "#6b6660" }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
    <circle cx="12" cy="9" r="4" />
    <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
  </svg>
);
