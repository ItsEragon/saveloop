import { app } from "@/config/app";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f6f6ec] px-6 py-12 text-center text-[#123e34]">
      <div>
        <svg aria-hidden="true" viewBox="0 0 80 80" className="mx-auto mb-7 size-20">
          <circle cx="40" cy="40" r="32" fill="none" stroke="#cce6b2" strokeWidth="12" />
          <path d="M72 40a32 32 0 1 1-32-32" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
          <circle cx="63" cy="17" r="6" fill="#df642f" />
        </svg>
        <h1 className="text-5xl font-bold tracking-tighter sm:text-7xl">{app.name}</h1>
        <p className="mx-auto mt-5 max-w-sm text-lg leading-relaxed">
          Pick any amount from your challenge. Set it aside, then mark it saved.
        </p>
        <p className="mt-8 text-sm text-[#45665b]">Coming soon</p>
      </div>
    </main>
  );
}
