import Link from "next/link";
import DropNewFlag from "./DropNewFlag";
import ShareBlock from "./ShareBlock";
import { ListEdit } from "./icons";

type Props = { slug: string; url: string; message: string };

/** Shown once, right after the link is made. */
export default function LinkReady({ slug, url, message }: Props) {
  return (
    <main className="screen">
      <DropNewFlag slug={slug} />
      <div className="brand">help me get better</div>
      <h1 className="h1">Your link is ready.</h1>
      <ShareBlock slug={slug} url={url} initialMessage={message} />
      <Link href={`/${slug}/questions`} className="btn btn-card">
        <ListEdit />Edit questions
      </Link>
      <div className="spacer" />
      <Link href={`/${slug}`} className="btn btn-accent" replace>
        Done
      </Link>
    </main>
  );
}
