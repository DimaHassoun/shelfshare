type Named = { username: string; firstName?: string | null; lastName?: string | null };
type Located = { cityNameEn?: string | null; cityNameHe?: string | null };

/** "First Last", or the username when no name is shared. */
export function formatFullName(person: Named): string {
  return [person.firstName, person.lastName].filter(Boolean).join(" ") || person.username;
}

/** "English · Hebrew", or undefined when the city is not shared. */
export function formatCity({ cityNameEn, cityNameHe }: Located): string | undefined {
  if (!cityNameEn) return undefined;
  return cityNameHe ? `${cityNameEn} · ${cityNameHe}` : cityNameEn;
}