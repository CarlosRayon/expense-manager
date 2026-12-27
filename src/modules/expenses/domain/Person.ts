import { normalizeName } from './normalizeName'

export type PersonId = 'carlos' | 'ines'

export interface Person {
  id: PersonId
  name: string
}

export const PEOPLE: readonly Person[] = [
  { id: 'carlos', name: 'Carlos' },
  { id: 'ines', name: 'Inés' },
]

export function findPerson(name: string): Person | undefined {
  const wanted = normalizeName(name)
  return PEOPLE.find((person) => normalizeName(person.name) === wanted)
}
