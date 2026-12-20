import { ImageResponse } from "next/og";

async function loadFonts(origin: string) {
  const get = (w: number) =>
    fetch(`${origin}/fonts/bricolage-grotesque-latin-${w}-normal.woff`).then((r) => (r.ok ? r.arrayBuffer() : null));
  const [regular, bold] = await Promise.all([get(400), get(700)]).catch(() => [null, null]);
  const fonts: { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" }[] = [];
  if (regular) fonts.push({ name: "Bricolage", data: regular, weight: 400, style: "normal" });
  if (bold) fonts.push({ name: "Bricolage", data: bold, weight: 700, style: "normal" });
  return fonts;
}

/** The share card: an Instagram/WhatsApp story (tall) or a link preview (wide). */
export async function shareCard(opts: { origin: string; link: string; headline: string; tall: boolean }) {
  const { origin, link, headline, tall } = opts;
  const width = tall ? 1080 : 1200;
  const height = tall ? 1920 : 630;
  const pad = tall ? 120 : 72;
  const fonts = await loadFonts(origin);

  return new ImageResponse(
    (
      <div
        style={{
          width,
          height,
          background: "#c2410c",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          padding: pad,
          fontFamily: "Bricolage",
        }}
      >
        <div style={{ fontSize: tall ? 48 : 32, fontWeight: 700 }}>help me get better</div>
        <div style={{ flexGrow: 1 }} />
        <div style={{ fontSize: tall ? 120 : 76, fontWeight: 700, lineHeight: 1.08 }}>{headline}</div>
        <div style={{ fontSize: tall ? 48 : 32, marginTop: tall ? 40 : 20 }}>It&apos;s anonymous.</div>
        <div style={{ flexGrow: 1 }} />
        <div
          style={{
            display: "flex",
            background: "#ffffff",
            color: "#1c1b19",
            borderRadius: tall ? 40 : 24,
            padding: tall ? "44px 56px" : "24px 32px",
            fontSize: tall ? 52 : 34,
            fontWeight: 700,
          }}
        >
          {link}
        </div>
      </div>
    ),
    { width, height, fonts: fonts.length ? fonts : undefined },
  );
}
