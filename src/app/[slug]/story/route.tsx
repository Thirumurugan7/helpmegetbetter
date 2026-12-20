import { getPage, siteOrigin } from "@/lib/pages";
import { shareCard } from "@/lib/card";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return new Response("Not found", { status: 404 });
  const origin = await siteOrigin();
  const res = await shareCard({
    origin,
    link: `${origin.replace(/^https?:\/\//, "")}/${page.slug}`,
    headline: "How can I get better in 2027?",
    tall: true,
  });
  res.headers.set("Cache-Control", "public, max-age=3600");
  return res;
}
