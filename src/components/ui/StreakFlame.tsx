export default function StreakFlame({ active = false }: { active?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 38"
      className={`h-[1em] w-auto shrink-0 ${active ? "" : "opacity-45 grayscale"}`}
    >
      <path
        fill="#f97316"
        d="M17 1c.6 7 10 11 10 22a11 11 0 0 1-22 0c0-5 2.6-8 5-10 0 4 1.6 6 3 6.6C12 14 15 8 17 1z"
      />
      <path
        fill="#fcd34d"
        d="M16 20c.4 3.4 4.6 4.6 4.6 8.6a4.6 4.6 0 0 1-9.2 0c0-2.4 1.4-3.4 2.4-4.8.3 1.4.9 2 1.4 2.2.3-2.2.6-4 .8-6z"
      />
    </svg>
  );
}
