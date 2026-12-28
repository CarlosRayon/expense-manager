import { afterEach, describe, expect, it, vi } from 'vitest'
import { ArrangeCategories } from './application/ArrangeCategories'
import { CATEGORIES } from './domain/Category'
import {
  hasOriginalOrder,
  ORIGINAL_LAYOUT,
  restoreLayout,
} from './domain/CategoryLayout'
import { LocalStorageLayoutStore } from './infrastructure/device/LocalStorageLayoutStore'

const original = CATEGORIES.map(({ id }) => id)

/** The storage of a device, that outlives each time the app is opened. */
function stubDevice(kept: Record<string, string> = {}) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept[key] ?? null,
    setItem: (key: string, value: string) => {
      kept[key] = value
    },
  })
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('removeEventListener', () => {})
  return kept
}

const openApp = () => {
  const store = new LocalStorageLayoutStore('layout')
  return { store, arrange: new ArrangeCategories(store) }
}

afterEach(() => vi.unstubAllGlobals())

describe('order', () => {
  it('moves a category up and down and remembers it', () => {
    stubDevice()
    const { arrange } = openApp()
    arrange.move('compras', 0)
    arrange.move('casa', 2)

    const { order } = openApp().store.read()
    expect(order.slice(0, 4)).toEqual(['compras', 'luz', 'casa', 'gas'])
    expect([...order].sort()).toEqual([...original].sort())
  })

  it('does not go beyond the ends', () => {
    stubDevice()
    const { store, arrange } = openApp()
    arrange.move('casa', -1)
    arrange.move('otros', 99)
    expect(store.read().order).toEqual(original)
  })

  it('goes back to the original one without opening what is collapsed', () => {
    stubDevice()
    const { store, arrange } = openApp()
    arrange.collapse(['luz'])
    arrange.move('otros', 0)
    expect(hasOriginalOrder(store.read())).toBe(false)

    arrange.restoreOrder()
    expect(hasOriginalOrder(store.read())).toBe(true)
    expect(store.read().collapsed).toEqual(['luz'])
  })
})

describe('collapsed', () => {
  it('collapses and expands one or all of them', () => {
    stubDevice()
    const { store, arrange } = openApp()
    arrange.collapse(['ocio'])
    arrange.collapse(['ocio', 'gas'])
    expect(store.read().collapsed).toEqual(['ocio', 'gas'])

    arrange.expand(['ocio'])
    expect(store.read().collapsed).toEqual(['gas'])

    arrange.collapse()
    expect(store.read().collapsed).toHaveLength(original.length)
    arrange.expand()
    expect(store.read().collapsed).toEqual([])
  })
})

describe('what was kept', () => {
  it('leaves out what is unknown and puts what is missing in its place', () => {
    const { order, collapsed } = restoreLayout(
      ['otros', 'viajes', 'luz', 'otros', 'casa', 3],
      ['luz', 'viajes', 'luz']
    )
    expect(order).toEqual([
      ...['otros', 'luz', 'gas', 'agua', 'internet', 'compras', 'ocio'],
      ...['coche', 'gasolina', 'astro', 'santillan', 'casa'],
    ])
    expect(collapsed).toEqual(['luz'])
  })

  it.each([undefined, 'null', '{', '{}', '{"order":3,"collapsed":[]}'])(
    'starts as the original with %s',
    (text) => {
      stubDevice(text === undefined ? {} : { layout: text })
      expect(openApp().store.read()).toEqual(ORIGINAL_LAYOUT)
    }
  )

  it('is still used when the device does not let it be kept', () => {
    stubDevice()
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('Full')
      },
    })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { store, arrange } = openApp()
    arrange.collapse(['luz'])
    expect(store.read().collapsed).toEqual(['luz'])
    expect(logged).toHaveBeenCalledOnce()
    logged.mockRestore()
  })

  it('tells who is listening, with the same object until it changes', () => {
    stubDevice()
    const { store, arrange } = openApp()
    const before = store.read()
    expect(store.read()).toBe(before)

    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    arrange.collapse(['luz'])
    unsubscribe()
    arrange.expand()
    expect(listener).toHaveBeenCalledOnce()
    expect(store.read()).not.toBe(before)
  })
})
