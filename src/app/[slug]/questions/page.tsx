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
  return <QuestionEditor slug={page.slug} initial={questions.map((q) => ({ id: String(q.id), text: q.text, hint: q.hint }))} />;
}
