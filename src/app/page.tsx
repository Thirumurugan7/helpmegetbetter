import CreateForm from "@/components/CreateForm";

export default function Home() {
  return (
    <main className="screen">
      <div className="brand">help me get better</div>
      <h1 className="h1">Ask friends how you can get better.</h1>
      <p className="body muted">It&apos;s anonymous. No sign-up.</p>
      <CreateForm />
    </main>
  );
}
