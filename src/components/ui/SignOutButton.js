"use client";

import { useFormStatus } from "react-dom";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

export default function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <GlassPill>
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={glassPillButtonClass}
      >
        {pending ? "Signing out..." : "Sign out"}
      </button>
    </GlassPill>
  );
}
