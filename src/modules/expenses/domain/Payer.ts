import { PEOPLE, type PersonId } from './Person'

/** Who paid an expense. What the joint account pays is not split. */
export type PayerId = PersonId | 'comun'

export interface Payer {
  id: PayerId
  name: string
}

export const JOINT_ACCOUNT: Payer = { id: 'comun', name: 'Cuenta común' }

export const PAYERS: readonly Payer[] = [...PEOPLE, JOINT_ACCOUNT]
