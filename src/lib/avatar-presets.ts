/**
 * Preset avatar bawaan. Nilai disimpan pada kolom users.avatar_url sebagai
 * `preset:<key>` agar ringan dan tidak membutuhkan penyimpanan file.
 */
export const AVATAR_PRESETS = [
  { key: "teal", label: "Teal", className: "bg-brand-100 text-brand-700" },
  { key: "emerald", label: "Emerald", className: "bg-emerald-100 text-emerald-700" },
  { key: "amber", label: "Amber", className: "bg-amber-100 text-amber-700" },
  { key: "violet", label: "Violet", className: "bg-violet-100 text-violet-700" },
  { key: "rose", label: "Rose", className: "bg-rose-100 text-rose-700" },
  { key: "cyan", label: "Cyan", className: "bg-cyan-100 text-cyan-700" },
  { key: "navy", label: "Navy", className: "bg-aei-navy text-white" },
] as const;

export type AvatarPresetKey = (typeof AVATAR_PRESETS)[number]["key"];

export const AVATAR_PRESET_KEYS: string[] = AVATAR_PRESETS.map(
  (preset) => preset.key,
);

const presetClasses = new Map<string, string>(
  AVATAR_PRESETS.map((preset) => [preset.key, preset.className]),
);

export function getAvatarPresetClass(
  avatarUrl: string | null | undefined,
): string | null {
  if (!avatarUrl?.startsWith("preset:")) return null;
  return presetClasses.get(avatarUrl.slice("preset:".length)) ?? null;
}
