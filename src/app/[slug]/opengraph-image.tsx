import { getPage, siteOrigin } from "@/lib/pages";
import { shareCard } from "@/lib/card";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "How can I get better in 2027? It's anonymous.";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug).catch(() => null);
  const origin = await siteOrigin();
  const name = page?.name ?? "I";
  return shareCard({
    origin,
    link: `${origin.replace(/^https?:\/\//, "")}/${page?.slug ?? slug}`,
    headline: page ? `How can ${name} get better in 2027?` : "How can I get better in 2027?",
    tall: false,
  });
}
