"use client";

export type SpeculationInputScope = "state" | "region";

export default function SpeculationInputScopeTabs({
  value,
  onChange,
  className = "",
}: {
  value: SpeculationInputScope;
  onChange: (next: SpeculationInputScope) => void;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex rounded-lg border border-border-subtle bg-slate-50 p-0.5 text-xs font-semibold ${className}`}
      role="tablist"
      aria-label="Edit scope"
    >
      {(
        [
          ["state", "By state"],
          ["region", "By region"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`rounded-md px-3 py-1.5 transition-colors ${
            value === id
              ? "bg-white text-primary shadow-sm"
              : "text-text-muted hover:text-text-secondary"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}