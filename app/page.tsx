import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">MyBrain</h1>
      <p className="mt-4 text-lg text-zinc-700">
        A personal context wiki compiled from what ChatGPT, Claude, and Gemini remember about you.
        Browsable like Wikipedia. Readable by any LLM via a token-gated share URL.
      </p>

      <ol className="mt-8 space-y-3 text-zinc-700">
        <li>
          <span className="font-mono text-xs text-zinc-500 mr-2">01</span>
          Sign up. Generate the extraction prompt.
        </li>
        <li>
          <span className="font-mono text-xs text-zinc-500 mr-2">02</span>
          Paste it into a fresh chat with each AI. Each one dumps everything it remembers about you.
        </li>
        <li>
          <span className="font-mono text-xs text-zinc-500 mr-2">03</span>
          Paste the dumps back. MyBrain compiles them into an interlinked personal wiki with provenance.
        </li>
        <li>
          <span className="font-mono text-xs text-zinc-500 mr-2">04</span>
          Browse. Correct. Share via a token-gated URL that any LLM can fetch.
        </li>
      </ol>

      <div className="mt-10 flex gap-3">
        <Link
          href="/signup"
          className="inline-flex items-center rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Sign up
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
        >
          Log in
        </Link>
      </div>

      <p className="mt-12 text-sm text-zinc-500">
        Open source. MIT.{' '}
        <a href="https://github.com/mannas/mybrain" className="underline">
          github.com/mannas/mybrain
        </a>
      </p>
    </main>
  );
}
