"use client";

import { useFormStatus } from "react-dom";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillItemClass } from "@/components/ui/glassStyles";

export default function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <GlassPill>
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={`${glassPillItemClass} min-h-11 px-3 sm:px-4`}
      >
        {pending ? "Signing out..." : "Sign out"}
      </button>
    </GlassPill>
  );
}
