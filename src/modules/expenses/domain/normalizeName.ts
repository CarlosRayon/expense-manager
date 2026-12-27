/** Makes names comparable: "Santillán (casa) " and "santillan" are the same. */
export const normalizeName = (name: string): string =>
  withoutAccents(name.replace(/\(.*?\)/g, ''))

/** "Ahorramás " becomes "ahorramas". */
export function withoutAccents(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()
}
