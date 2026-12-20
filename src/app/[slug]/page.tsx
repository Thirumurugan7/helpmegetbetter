import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isOwnerOf } from "@/lib/owner";
import { getPage, getQuestions, getResults, siteOrigin } from "@/lib/pages";
import AnswerFlow from "@/components/AnswerFlow";
import Dashboard from "@/components/Dashboard";
import LinkReady from "@/components/LinkReady";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ new?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug).catch(() => null);
  if (!page) return { title: "help me get better" };
  const title = `How can ${page.name} get better in 2027?`;
  return {
    title,
    description: "Tell them honestly. It's anonymous.",
    openGraph: { title, description: "Tell them honestly. It's anonymous." },
  };
}

export default function SlugPage(props: Props) {
  return (
    <Suspense fallback={<main className="screen"><div className="brand">help me get better</div></main>}>
      <SlugContent {...props} />
    </Suspense>
  );
}

async function SlugContent({ params, searchParams }: Props) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();

  if (await isOwnerOf(page)) {
    const origin = await siteOrigin();
    const url = `${origin}/${page.slug}`;
    const { new: isNew } = await searchParams;
    if (isNew) return <LinkReady slug={page.slug} url={url} message={page.message} />;
    const results = await getResults(page.id);
    return <Dashboard slug={page.slug} url={url} message={page.message} total={results.total} questions={results.questions} />;
  }

  const questions = await getQuestions(page.id);
  return (
    <AnswerFlow
      slug={page.slug}
      name={page.name}
      questions={questions.map((q) => ({ id: String(q.id), text: q.text, hint: q.hint, kind: q.kind, options: q.options ?? [] }))}
    />
  );
}
