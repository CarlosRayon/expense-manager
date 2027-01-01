import type { RefObject } from 'react'

interface AmountFieldProps {
  ref: RefObject<HTMLInputElement | null>
  /** Null to start empty. */
  defaultCents: number | null
  error: string
  onChange: () => void
}

/** The main field of an expense. In a form, its name is "amount". */
export default function AmountField({
  ref,
  defaultCents,
  error,
  onChange,
}: AmountFieldProps) {
  return (
    <div>
      <label htmlFor="amount" className="mb-1.5 block font-medium">
        Importe
      </label>
      <div className="relative">
        <input
          ref={ref}
          id="amount"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          defaultValue={
            defaultCents === null
              ? ''
              : (defaultCents / 100).toFixed(2).replace('.', ',')
          }
          onChange={onChange}
          aria-invalid={error !== ''}
          aria-describedby="expense-error"
          className="border-line bg-field placeholder:text-muted h-16 w-full rounded-xl border pr-12 pl-4 text-3xl font-bold"
        />
        <span
          aria-hidden
          className="text-muted absolute inset-y-0 right-4 grid place-items-center text-2xl"
        >
          €
        </span>
      </div>
      <p
        id="expense-error"
        role="alert"
        className="text-bad mt-1.5 text-sm empty:hidden"
      >
        {error}
      </p>
    </div>
  )
}
