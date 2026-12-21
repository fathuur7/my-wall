"use client";

import {
  Coffee,
  GraduationCap,
  Lightbulb,
  Music,
  Rocket,
  type LucideIcon,
} from "lucide-react";
import { WALL_MOOD_OPTIONS } from "@/constants/wall";
import type { WallMood } from "@/types/wall";

export const MOOD_ICONS: Readonly<Record<WallMood, LucideIcon>> = {
  coffee: Coffee,
  shipping: Rocket,
  campus: GraduationCap,
  music: Music,
  idea: Lightbulb,
};

interface MoodPickerProps {
  value: WallMood | null;
  disabled: boolean;
  onChange: (mood: WallMood | null) => void;
}

export function MoodPicker({ value, disabled, onChange }: MoodPickerProps) {
  return (
    <div className="wall-mood-list" role="group" aria-label="Optional mood tag">
      {WALL_MOOD_OPTIONS.map((option) => {
        const Icon = MOOD_ICONS[option.value];
        const isSelected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className="wall-chip"
            data-selected={isSelected ? "true" : undefined}
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={() => onChange(isSelected ? null : option.value)}
          >
            <Icon size={13} aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
