import type { CityDto } from "../api/dto.ts";

export type CityOption = { code: number; label: string; nameEn: string };

const baseLabel = (c: CityDto) => `${c.nameEn} · ${c.nameHe}`;

/** Datalist labels. Names are not unique (for example Zohar), so a duplicate gets its code appended. */
export function buildCityOptions(cities: CityDto[]): CityOption[] {
  const counts = new Map<string, number>();
  for (const c of cities) counts.set(baseLabel(c), (counts.get(baseLabel(c)) ?? 0) + 1);
  return cities.map((c) => ({
    code: c.code,
    nameEn: c.nameEn,
    label: (counts.get(baseLabel(c)) ?? 0) > 1 ? `${baseLabel(c)} (#${c.code})` : baseLabel(c),
  }));
}

/** The typed text must resolve to a listed city: exact label, or an English name that is unique. */
export function findCityOption(options: CityOption[], text: string): CityOption | undefined {
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  const exact = options.find((o) => o.label.toLowerCase() === t);
  if (exact) return exact;
  const byEnglish = options.filter((o) => o.nameEn.toLowerCase() === t);
  return byEnglish.length === 1 ? byEnglish[0] : undefined;
}