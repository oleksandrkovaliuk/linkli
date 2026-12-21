import type * as React from 'react'
import {
  createSliderController,
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderIndicator as SliderIndicatorPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
  SliderValue,
} from '@ui-sdk/react/slider'
import { cn } from '../cn'

function Slider({ className, ...props }: React.ComponentProps<typeof SliderPrimitive>) {
  return (
    <SliderPrimitive
      className={(state) =>
        cn(
          'data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SliderControl({
  className,
  ...props
}: React.ComponentProps<typeof SliderControlPrimitive>) {
  return (
    <SliderControlPrimitive
      className={(state) =>
        cn(
          'relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=horizontal]:h-3 data-[orientation=horizontal]:px-1.5 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-3 data-[orientation=vertical]:flex-col data-[orientation=vertical]:py-1.5',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SliderTrack({ className, ...props }: React.ComponentProps<typeof SliderTrackPrimitive>) {
  return (
    <SliderTrackPrimitive
      className={(state) =>
        cn(
          'relative grow rounded-full bg-muted select-none data-[orientation=horizontal]:h-1 data-[orientation=vertical]:w-1',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SliderIndicator({
  className,
  ...props
}: React.ComponentProps<typeof SliderIndicatorPrimitive>) {
  return (
    <SliderIndicatorPrimitive
      className={(state) =>
        cn(
          'rounded-full bg-primary select-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

function SliderThumb({ className, ...props }: React.ComponentProps<typeof SliderThumbPrimitive>) {
  return (
    <SliderThumbPrimitive
      className={(state) =>
        cn(
          'block size-3 shrink-0 rounded-full border border-ring bg-white ring-ring/50 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring active:ring-3 data-disabled:pointer-events-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  )
}

export {
  createSliderController,
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
}
