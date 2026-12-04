"use client";

import { phaseLabel } from "@shared/i18n/messages";
import type { Phase } from "@shared/types";
import { useLocale, useT } from "@/context/LocaleContext";
import { SegmentedControl } from "@/components/SegmentedControl";

type PhaseTabsProps = {
  phase: Phase;
  onSelect: (phase: Phase) => void;
  disabled?: boolean;
};

const phases: Phase[] = ["focus", "shortBreak", "longBreak"];

export function PhaseTabs({ phase, onSelect, disabled }: PhaseTabsProps) {
  const locale = useLocale();
  const t = useT();

  return (
    <div className="phase-tabs">
      <SegmentedControl
        ariaLabel={t("timer")}
        value={phase}
        disabled={disabled}
        onChange={(p) => onSelect(p)}
        options={phases.map((p) => ({ id: p, label: phaseLabel(locale, p) }))}
      />
    </div>
  );
}
