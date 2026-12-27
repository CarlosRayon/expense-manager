/** Makes names comparable: "Santillán (casa) " and "santillan" are the same. */
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\(.*?\)/g, '')
    .trim()
    .toLowerCase()
}
