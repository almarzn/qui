/*
 * Copyright (c) 2025-2026, s0up and the autobrr contributors.
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

export interface TreemapRect {
  x: number
  y: number
  width: number
  height: number
}

export interface TreemapBlock<T> extends TreemapRect {
  item: T
  value: number
}

function worstRatio(sum: number, min: number, max: number, side: number): number {
  const sideSq = side * side
  const sumSq = sum * sum
  return Math.max((sideSq * max) / sumSq, sumSq / (sideSq * min))
}

export function squarify<T>(
  items: ReadonlyArray<{ value: number; item: T }>,
  bounds: TreemapRect
): TreemapBlock<T>[] {
  const sorted = items
    .filter(entry => Number.isFinite(entry.value) && entry.value > 0)
    .sort((a, b) => b.value - a.value)
  const total = sorted.reduce((sum, entry) => sum + entry.value, 0)
  if (total <= 0 || bounds.width <= 0 || bounds.height <= 0) return []

  const scale = (bounds.width * bounds.height) / total
  const areas = sorted.map(entry => entry.value * scale)
  const blocks: TreemapBlock<T>[] = []
  let rect = { ...bounds }
  let start = 0

  while (start < sorted.length) {
    const side = Math.min(rect.width, rect.height)
    let end = start + 1
    let sum = areas[start]
    let min = areas[start]
    let max = areas[start]
    let worst = worstRatio(sum, min, max, side)

    while (end < sorted.length) {
      const area = areas[end]
      const next = worstRatio(sum + area, Math.min(min, area), Math.max(max, area), side)
      if (next > worst) break
      sum += area
      min = Math.min(min, area)
      max = Math.max(max, area)
      worst = next
      end++
    }

    if (rect.width >= rect.height) {
      const columnWidth = sum / rect.height
      let y = rect.y
      for (let i = start; i < end; i++) {
        const height = areas[i] / columnWidth
        blocks.push({ x: rect.x, y, width: columnWidth, height, item: sorted[i].item, value: sorted[i].value })
        y += height
      }
      rect = { x: rect.x + columnWidth, y: rect.y, width: rect.width - columnWidth, height: rect.height }
    } else {
      const rowHeight = sum / rect.width
      let x = rect.x
      for (let i = start; i < end; i++) {
        const width = areas[i] / rowHeight
        blocks.push({ x, y: rect.y, width, height: rowHeight, item: sorted[i].item, value: sorted[i].value })
        x += width
      }
      rect = { x: rect.x, y: rect.y + rowHeight, width: rect.width, height: rect.height - rowHeight }
    }

    start = end
  }

  return blocks
}
