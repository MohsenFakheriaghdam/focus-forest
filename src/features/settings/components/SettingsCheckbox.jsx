import { useId } from "react";

export function SettingsCheckbox({ checked, description, label, onChange }) {
  const id = useId();
  const descriptionId = `${id}-description`;

  return (
    <label
      className="flex min-h-24 cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-muted p-4"
      htmlFor={id}
    >
      <input
        aria-describedby={descriptionId}
        checked={checked}
        className="mt-0.5 size-5 shrink-0 accent-primary"
        id={id}
        onChange={onChange}
        type="checkbox"
      />
      <span>
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        <span className="mt-1 block text-small text-muted" id={descriptionId}>
          {description}
        </span>
      </span>
    </label>
  );
}
