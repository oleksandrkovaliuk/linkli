import type * as React from 'react'
import { forgetShapes, instant, type SkulletTheme } from 'skullet'
import { Skeleton, SkulletProvider } from 'skullet/react'
import { cn } from '../cn'

const SKELETON_THEME: SkulletTheme = {
  light: {
    base: 'var(--accent)',
    highlight: 'var(--skeleton-highlight)',
  },
  dark: {
    base: 'var(--accent)',
    highlight: 'var(--skeleton-highlight)',
  },
  animation: 'shimmer',
  speed: 'slow',
  radius: 'var(--radius-sm)',
}

const SLANT = (20 * Math.PI) / 180
const SWEEP_REFERENCE_MS = 4000 * 0.7
const SWEEP_REFERENCE_PX = 1280 + 320
const MS_PER_PX = SWEEP_REFERENCE_MS / SWEEP_REFERENCE_PX
const BAND_VIEWPORT_SHARE = 0.4
const BAND_MIN_PX = 80
const BAND_MAX_PX = 320
const BANDS_PER_TILE = 2.5

const unsyncedBlocks = new Set<HTMLElement>()
let syncFrame = 0

type SkeletonProvider = {
  mode: 'light' | 'dark'
  children: React.ReactNode
}

function SkeletonProvider({ mode, children }: SkeletonProvider) {
  return (
    <SkulletProvider mode={mode} reveal={instant} theme={SKELETON_THEME}>
      {children}
    </SkulletProvider>
  )
}

function syncShimmer() {
  syncFrame = 0
  const blocks = [...unsyncedBlocks]
  unsyncedBlocks.clear()

  const viewportBand = document.documentElement.clientWidth * BAND_VIEWPORT_SHARE
  const band = Math.min(Math.max(viewportBand, BAND_MIN_PX), BAND_MAX_PX)
  const tile = (band * BANDS_PER_TILE) / Math.cos(SLANT)
  const duration = tile * MS_PER_PX
  const placed = blocks.map((block) => ({ block, rect: block.getBoundingClientRect() }))
  const delay = -(Number(document.timeline?.currentTime ?? 0) % duration)

  placed.forEach(({ block, rect }) => {
    const offset = rect.left + scrollX + rect.top * Math.tan(SLANT)

    block.style.setProperty('--skeleton-band', `${band}px`)
    block.style.setProperty('--skeleton-tile', `${tile}px`)
    block.style.setProperty('--skeleton-offset', `${offset}px`)
    block.style.setProperty('--skeleton-duration', `${duration}ms`)
    block.style.setProperty('--skeleton-delay', `${delay}ms`)
    block.dataset.shimmer = ''
  })
}

function joinShimmer(block: HTMLDivElement) {
  unsyncedBlocks.add(block)
  syncFrame ||= requestAnimationFrame(syncShimmer)

  return () => {
    unsyncedBlocks.delete(block)
  }
}

type SkeletonBlock = Omit<React.ComponentProps<'div'>, 'ref'>

function SkeletonBlock({ className, ...props }: SkeletonBlock) {
  return (
    <div
      data-slot="skeleton"
      className={cn('skeleton-shimmer rounded-md', className)}
      {...props}
      ref={joinShimmer}
    />
  )
}

export { forgetShapes, Skeleton, SkeletonBlock, SkeletonProvider }
