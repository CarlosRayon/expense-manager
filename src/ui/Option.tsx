import type { ComponentProps, ReactNode } from 'react'

interface OptionProps extends Omit<ComponentProps<'input'>, 'type'> {
  type?: 'radio' | 'checkbox'
  children: ReactNode
}

/** A choice that looks like a button. */
export default function Option({
  type = 'radio',
  className = '',
  children,
  ...input
}: OptionProps) {
  return (
    <label
      className={`border-line bg-field hover:border-muted has-checked:border-action has-checked:bg-action has-checked:text-on-action has-focus-visible:outline-ink relative flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-center font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${className}`}
    >
      <input
        type={type}
        className="absolute inset-0 cursor-pointer opacity-0"
        {...input}
      />
      {children}
    </label>
  )
}
