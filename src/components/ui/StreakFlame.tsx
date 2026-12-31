"use client";

import { useId } from "react";

export default function StreakFlame({ active = false }: { active?: boolean }) {
  const gradientId = `streak-flame-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 38"
      className={`streak-flame h-[1em] w-auto shrink-0 ${
        active ? "streak-flame--active" : "opacity-45 grayscale"
      }`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd36a" />
          <stop offset="0.5" stopColor="#ff8a1f" />
          <stop offset="1" stopColor="#e5381c" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        d="M17 1c.6 7 10 11 10 22a11 11 0 0 1-22 0c0-5 2.6-8 5-10 0 4 1.6 6 3 6.6C12 14 15 8 17 1z"
      />
      <path
        fill="#ffe9a8"
        d="M16 20c.4 3.4 4.6 4.6 4.6 8.6a4.6 4.6 0 0 1-9.2 0c0-2.4 1.4-3.4 2.4-4.8.3 1.4.9 2 1.4 2.2.3-2.2.6-4 .8-6z"
      />
    </svg>
  );
}
