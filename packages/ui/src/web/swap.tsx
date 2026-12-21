import * as React from 'react'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { cn } from '../cn'

const SPRING = { type: 'spring', duration: 0.3, bounce: 0 } as const
const SHOWN = { opacity: 1, scale: 1, filter: 'blur(0px)' }
const HIDDEN = { opacity: 0, scale: 0.25, filter: 'blur(4px)' }

type SwapItem = {
  ref?: React.Ref<HTMLSpanElement>
  className?: string
  children: React.ReactNode
}

function SwapItem({ ref, className, children }: SwapItem) {
  const present = useIsPresent()
  return (
    <motion.span
      ref={ref}
      aria-hidden={present ? undefined : true}
      initial={HIDDEN}
      animate={SHOWN}
      exit={HIDDEN}
      transition={SPRING}
      className={cn('inline-flex items-center gap-[inherit] whitespace-nowrap', className)}
    >
      {children}
    </motion.span>
  )
}

type Swap = {
  id: string
  className?: string
  children: React.ReactNode
}

export function Swap({ id, className, children }: Swap) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <SwapItem key={id} className={className}>
        {children}
      </SwapItem>
    </AnimatePresence>
  )
}
