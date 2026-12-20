import Link from "next/link";

export default function NotFound() {
  return (
    <main className="screen">
      <div className="brand">help me get better</div>
      <h1 className="h1">This link doesn&apos;t exist.</h1>
      <div className="spacer" />
      <Link href="/" className="btn btn-accent">Get your own link</Link>
    </main>
  );
}
