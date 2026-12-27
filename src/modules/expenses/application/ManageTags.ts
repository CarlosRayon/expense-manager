import type { CategoryId } from '../domain/Category'
import { changeTag, currentExpenses, currentTags } from '../domain/DeviceLedger'
import type { DeviceLedgerStore } from '../domain/DeviceLedgerStore'
import {
  cleanTagName,
  countUses,
  findTagNamed,
  newTag,
  type Tag,
} from '../domain/Tag'

export type RenameResult = 'done' | 'invalid' | 'taken' | 'taken-by-deleted'

/** Device side: like the expenses, tags are safe here before being sent. */
export class ManageTags {
  constructor(private readonly store: DeviceLedgerStore) {}

  /** Gives the one that already has that name, if any. Null without a name. */
  async create(category: CategoryId, text: string): Promise<Tag | null> {
    const name = cleanTagName(text)
    if (!name) return null

    const ledger = await this.store.update((ledger) =>
      changeTag(ledger, newTag(currentTags(ledger), category, name))
    )
    return findTagNamed(currentTags(ledger), category, name) ?? null
  }

  async rename(tag: Tag, text: string): Promise<RenameResult> {
    const name = cleanTagName(text)
    if (!name) return 'invalid'

    let result: RenameResult = 'done'
    await this.store.update((ledger) => {
      const taken = findTagNamed(currentTags(ledger), tag.category, name)
      if (taken && taken.id !== tag.id) {
        // One that nobody uses can be forgotten.
        const isUsed = countUses(taken, currentExpenses(ledger)) > 0
        if (!taken.isDeleted) result = 'taken'
        else if (isUsed) result = 'taken-by-deleted'
      }
      return result === 'done' ? changeTag(ledger, { ...tag, name }) : ledger
    })
    return result
  }

  async remove(tag: Tag): Promise<void> {
    await this.store.update((ledger) =>
      changeTag(ledger, { ...tag, isDeleted: true })
    )
  }
}
