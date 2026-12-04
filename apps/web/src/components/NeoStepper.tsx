"use client";

import { Minus, Plus } from "lucide-react";
import { useT } from "@/context/LocaleContext";

type NeoStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  ariaLabel?: string;
};

/** The one number input: − value +, used for task targets and timer settings. */
export function NeoStepper({
  value,
  onChange,
  min = 1,
  max = 120,
  step = 1,
  ariaLabel,
}: NeoStepperProps) {
  const t = useT();
  const label = ariaLabel ?? t("valueLabel");
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div className="neo-stepper-pill" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
        className="neo-stepper-btn"
        aria-label={t("decrease")}
      >
        <Minus size={14} strokeWidth={2.5} />
      </button>
      <span className="neo-stepper-value tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        disabled={value >= max}
        className="neo-stepper-btn"
        aria-label={t("increase")}
      >
        <Plus size={14} strokeWidth={2.5} />
      </button>
    </div>
  );
}
