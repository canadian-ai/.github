import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--cai-radius-button)] text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 disabled:pointer-events-none disabled:bg-[var(--cai-color-button-disabled-bg)] disabled:text-[var(--cai-color-button-disabled-fg)] disabled:opacity-100 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-[var(--cai-color-button-focus)] focus-visible:ring-[var(--cai-color-button-focus)]/30 focus-visible:ring-[3px] active:translate-y-px aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          'bg-[var(--cai-color-button-primary-bg)] text-[var(--cai-color-button-primary-fg)] hover:bg-[var(--cai-color-button-primary-hover)] hover:text-white active:bg-[var(--cai-color-button-primary-active)] active:text-white',
        destructive:
          'bg-[var(--cai-color-button-destructive-bg)] text-[var(--cai-color-button-destructive-fg)] hover:bg-[var(--cai-color-button-destructive-hover)] active:bg-[var(--cai-color-button-destructive-active)] focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
        outline:
          'border border-[var(--cai-color-button-outline-border)] bg-[var(--cai-color-button-outline-bg)] text-[var(--cai-color-button-outline-fg)] shadow-xs hover:bg-[var(--cai-color-button-outline-hover)] active:bg-[var(--cai-color-button-outline-active)] active:text-white dark:active:text-white',
        secondary:
          'bg-[var(--cai-color-button-secondary-bg)] text-[var(--cai-color-button-secondary-fg)] hover:bg-[var(--cai-color-button-secondary-hover)] active:bg-[var(--cai-color-button-secondary-active)] active:text-white dark:active:text-white',
        ghost:
          'text-[var(--cai-color-button-ghost-fg)] hover:bg-[var(--cai-color-button-ghost-hover)] active:bg-[var(--cai-color-button-ghost-active)] active:text-white dark:active:text-white',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        xs: 'h-7 gap-1 px-2.5 text-xs has-[>svg]:px-2',
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        sm: 'h-8 gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 px-6 has-[>svg]:px-4',
        xl: 'h-11 px-8 text-base has-[>svg]:px-5',
        icon: 'size-9',
        'icon-xs': 'size-7',
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
        'icon-xl': 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
