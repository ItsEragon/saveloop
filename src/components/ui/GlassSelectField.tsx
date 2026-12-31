"use client";

import GlassSelect from "@/components/liquid-glass/glass-select";
import { cn } from "@/lib/utils";

export interface GlassSelectOption {
  value: string;
  label: string;
  keywords?: string;
}

interface GlassSelectFieldProps {
  id?: string;
  name: string;
  label: string;
  value: string;
  options: GlassSelectOption[];
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  search?: string;
  className?: string;
}

export default function GlassSelectField({
  id: _id,
  name,
  label,
  value,
  options,
  onChange,
  error,
  hint,
  placeholder,
  search,
  className = "",
}: GlassSelectFieldProps) {
  void _id;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <GlassSelect
        label={label}
        options={options.map(({ value: optionValue, label: optionLabel }) => ({
          value: optionValue,
          label: optionLabel,
        }))}
        value={value || null}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
        placeholder={placeholder ?? "Choose one"}
        search={search}
        name={name}
        tempo="quick"
        className="!w-full"
      />
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p className="text-sm leading-relaxed text-muted dark:text-muted-dark">{hint}</p>
      ) : null}
    </div>
  );
}
