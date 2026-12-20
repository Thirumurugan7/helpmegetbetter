import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { isOwnerOf } from "@/lib/owner";
import { getPage, getQuestions } from "@/lib/pages";
import QuestionEditor from "@/components/QuestionEditor";

type Props = { params: Promise<{ slug: string }> };

export const metadata = { title: "Your questions" };

export default function QuestionsPage(props: Props) {
  return (
    <Suspense fallback={<main className="screen"><div className="brand">help me get better</div></main>}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  if (!(await isOwnerOf(page))) redirect(`/${slug}`);
  const questions = await getQuestions(page.id);
  const initial = questions.map((q) => ({ id: String(q.id), text: q.text, hint: q.hint, kind: q.kind, options: q.options ?? [] }));
  // Remount the editor whenever the saved questions change, so it never shows a stale copy.
  const version = initial.map((q) => `${q.id}:${q.text}:${q.kind}:${q.options.join(",")}`).join("|");
  return <QuestionEditor key={version} slug={page.slug} initial={initial} />;
}
