"use client";

type Option<T extends string> = { id: T; label: React.ReactNode };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (id: T, event: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
  disabled?: boolean;
};

/**
 * The one control for "pick 1 of 2–4": phase tabs, timer/tasks, theme mode,
 * language. Same track, same active pill in every UI style.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  disabled,
}: SegmentedControlProps<T>) {
  return (
    <div
      className="neo-pill-track segmented flex w-full gap-1 p-1"
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={(event) => onChange(o.id, event)}
            className={`flex-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
              active ? "neo-pill-active" : "neo-pill-item"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
