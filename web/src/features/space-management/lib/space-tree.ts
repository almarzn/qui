/*
 * Copyright (c) 2025-2026, s0up and the autobrr contributors.
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import type { SpaceNode } from "../types"

const DAY_SECONDS = 86_400
const DAY_MS = DAY_SECONDS * 1000

export const LOW_RATIO = 1
export const INACTIVE_DAYS = 30

export type SpaceSortKey = "size" | "reclaimable"
export type SpaceSortDirection = "asc" | "desc"

export interface SpaceSort {
  key: SpaceSortKey
  direction: SpaceSortDirection
}

export interface SpaceFilters {
  search: string
  ratioBelow: number | null
  seedingLongerThanDays: number | null
  inactiveForDays: number | null
  notSeeded: boolean
}

export const EMPTY_SPACE_FILTERS: SpaceFilters = {
  search: "",
  ratioBelow: null,
  seedingLongerThanDays: null,
  inactiveForDays: null,
  notSeeded: false,
}

export type SpaceSection = "library" | "orphans"

export function isOrphan(node: SpaceNode): boolean {
  return node.kind === "orphanTorrent" || node.kind === "orphanFile"
}

export function isSeeded(node: SpaceNode): boolean {
  return node.torrents.length > 0
}

export function crossSeedCount(node: SpaceNode): number {
  return node.torrents.reduce((count, torrent) => count + (torrent.isCrossSeed ? 1 : 0), 0)
}

export function hasActiveFilters(filters: SpaceFilters): boolean {
  return filters.search.trim() !== "" ||
    filters.ratioBelow !== null ||
    filters.seedingLongerThanDays !== null ||
    filters.inactiveForDays !== null ||
    filters.notSeeded
}

export function daysSince(iso: string | undefined, nowMs: number): number | null {
  if (!iso) return null
  const time = Date.parse(iso)
  if (Number.isNaN(time) || time <= 0) return null
  return Math.max(0, Math.floor((nowMs - time) / DAY_MS))
}

function isIdle(node: SpaceNode, days: number, nowMs: number): boolean {
  const idle = daysSince(node.stats.lastActivity, nowMs)
  return idle === null || idle >= days
}

export type SeedingState = "healthy" | "lowRatio" | "inactive" | "notSeeded"

export function seedingState(node: SpaceNode, nowMs: number): SeedingState {
  if (!isSeeded(node)) return "notSeeded"
  if (isIdle(node, INACTIVE_DAYS, nowMs)) return "inactive"
  if (node.stats.ratio < LOW_RATIO) return "lowRatio"
  return "healthy"
}

function matchesSearch(node: SpaceNode, needle: string): boolean {
  if (needle === "") return true
  return node.title.toLowerCase().includes(needle)
}

function matchesStats(node: SpaceNode, filters: SpaceFilters, nowMs: number): boolean {
  const seeded = isSeeded(node)
  if (filters.notSeeded && seeded) return false
  const { stats } = node
  if (filters.ratioBelow !== null && !(seeded && stats.ratio < filters.ratioBelow)) return false
  if (filters.seedingLongerThanDays !== null && !(seeded && stats.seedingTimeSeconds >= filters.seedingLongerThanDays * DAY_SECONDS)) {
    return false
  }
  if (filters.inactiveForDays !== null && !(seeded && isIdle(node, filters.inactiveForDays, nowMs))) return false
  return true
}

export function filterTree(nodes: SpaceNode[], filters: SpaceFilters, nowMs: number): SpaceNode[] {
  if (!hasActiveFilters(filters)) return nodes
  const needle = filters.search.trim().toLowerCase()
  const result: SpaceNode[] = []

  for (const node of nodes) {
    const children = node.children ?? []
    if (children.length === 0) {
      if (matchesSearch(node, needle) && matchesStats(node, filters, nowMs)) result.push(node)
      continue
    }

    const titleHit = matchesSearch(node, needle)
    const kept = children.filter(child => (titleHit || matchesSearch(child, needle)) && matchesStats(child, filters, nowMs))
    if (kept.length > 0) {
      result.push(kept.length === children.length ? node : { ...node, children: kept })
    }
  }

  return result
}

function sortValue(node: SpaceNode, key: SpaceSortKey): number {
  return key === "size" ? node.sizeBytes : node.reclaimableBytes
}

export function sortTree(nodes: SpaceNode[], sort: SpaceSort): SpaceNode[] {
  const factor = sort.direction === "asc" ? 1 : -1
  return [...nodes]
    .sort((a, b) => (sortValue(a, sort.key) - sortValue(b, sort.key)) * factor || a.title.localeCompare(b.title))
    .map(node => node.children && node.children.length > 0
      ? { ...node, children: sortTree(node.children, sort) }
      : node)
}

export function partitionNodes(nodes: SpaceNode[]): Record<SpaceSection, SpaceNode[]> {
  const library: SpaceNode[] = []
  const orphans: SpaceNode[] = []
  for (const node of nodes) {
    (isOrphan(node) ? orphans : library).push(node)
  }
  return { library, orphans }
}

export interface SpaceRow {
  id: string
  node: SpaceNode
  depth: number
  hasChildren: boolean
  expanded: boolean
}

export function flattenNodes(nodes: SpaceNode[], expanded: ReadonlySet<string>): SpaceRow[] {
  const rows: SpaceRow[] = []
  const pushNode = (node: SpaceNode, depth: number) => {
    const hasChildren = (node.children?.length ?? 0) > 0
    const isExpanded = hasChildren && expanded.has(node.id)
    rows.push({ id: node.id, node, depth, hasChildren, expanded: isExpanded })
    if (isExpanded) {
      for (const child of node.children ?? []) pushNode(child, depth + 1)
    }
  }
  for (const node of nodes) pushNode(node, 0)
  return rows
}

export function reclaimablePct(node: SpaceNode, maxReclaimableBytes: number): number {
  if (maxReclaimableBytes <= 0 || node.reclaimableBytes <= 0) return 0
  return Math.min(100, (node.reclaimableBytes / maxReclaimableBytes) * 100)
}

export function selectableIds(node: SpaceNode): string[] {
  const children = node.children ?? []
  if (children.length === 0) return [node.id]
  return children.flatMap(selectableIds)
}

export type SpaceCheckState = boolean | "indeterminate"

function checkStateFor(ids: string[], selected: ReadonlySet<string>): SpaceCheckState {
  if (ids.length === 0) return false
  let count = 0
  for (const id of ids) if (selected.has(id)) count++
  if (count === 0) return false
  return count === ids.length ? true : "indeterminate"
}

export function nodeCheckState(node: SpaceNode, selected: ReadonlySet<string>): SpaceCheckState {
  return checkStateFor(selectableIds(node), selected)
}

export function nodesCheckState(nodes: SpaceNode[], selected: ReadonlySet<string>): SpaceCheckState {
  return checkStateFor(nodes.flatMap(selectableIds), selected)
}

export function toggleNodes(selected: ReadonlySet<string>, nodes: SpaceNode[]): Set<string> {
  const ids = nodes.flatMap(selectableIds)
  const next = new Set(selected)
  if (checkStateFor(ids, selected) === true) {
    for (const id of ids) next.delete(id)
  } else {
    for (const id of ids) next.add(id)
  }
  return next
}

export function visibleSelection(nodes: SpaceNode[], selected: ReadonlySet<string>): SpaceNode[] {
  const result: SpaceNode[] = []
  const walk = (node: SpaceNode) => {
    const children = node.children ?? []
    if (children.length === 0) {
      if (selected.has(node.id)) result.push(node)
      return
    }
    children.forEach(walk)
  }
  nodes.forEach(walk)
  return result
}

export type ReclaimableDisplay =
  | { kind: "known"; bytes: number }
  | { kind: "atLeast"; bytes: number }
  | { kind: "unknown" }

export function reclaimableDisplay(bytes: number, known: boolean): ReclaimableDisplay {
  if (known) return { kind: "known", bytes }
  return bytes > 0 ? { kind: "atLeast", bytes } : { kind: "unknown" }
}

export function formatDurationShort(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const units: Array<[string, number]> = [
    ["d", Math.floor(seconds / DAY_SECONDS)],
    ["h", Math.floor((seconds % DAY_SECONDS) / 3600)],
    ["m", Math.floor((seconds % 3600) / 60)],
    ["s", seconds % 60],
  ]
  const first = units.findIndex(([, value]) => value > 0)
  if (first === -1) return "0s"
  return units.slice(first, first + 2)
    .filter(([, value]) => value > 0)
    .map(([unit, value]) => `${value}${unit}`)
    .join(" ")
}

export function parseFilterNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === "") return null
  const value = Number(trimmed.replace(",", "."))
  return Number.isFinite(value) && value >= 0 ? value : null
}

export interface SpaceFilterInputs {
  search: string
  ratioBelow: string
  seedingLongerThanDays: string
  inactiveForDays: string
  notSeeded: boolean
}

export const EMPTY_FILTER_INPUTS: SpaceFilterInputs = {
  search: "",
  ratioBelow: "",
  seedingLongerThanDays: "",
  inactiveForDays: "",
  notSeeded: false,
}

export function parseFilterInputs(inputs: SpaceFilterInputs): SpaceFilters {
  return {
    search: inputs.search,
    ratioBelow: parseFilterNumber(inputs.ratioBelow),
    seedingLongerThanDays: parseFilterNumber(inputs.seedingLongerThanDays),
    inactiveForDays: parseFilterNumber(inputs.inactiveForDays),
    notSeeded: inputs.notSeeded,
  }
}

export type QuickFilter = "all" | "lowRatio" | "inactive" | "notSeeded"

export const QUICK_FILTERS: readonly QuickFilter[] = ["all", "lowRatio", "inactive", "notSeeded"]

const QUICK_FILTER_PRESETS: Record<QuickFilter, Partial<SpaceFilterInputs>> = {
  all: {},
  lowRatio: { ratioBelow: String(LOW_RATIO) },
  inactive: { inactiveForDays: String(INACTIVE_DAYS) },
  notSeeded: { notSeeded: true },
}

export function applyQuickFilter(inputs: SpaceFilterInputs, quick: QuickFilter): SpaceFilterInputs {
  return { ...EMPTY_FILTER_INPUTS, search: inputs.search, ...QUICK_FILTER_PRESETS[quick] }
}

export function activeQuickFilter(inputs: SpaceFilterInputs): QuickFilter | null {
  return QUICK_FILTERS.find(quick => {
    const preset = applyQuickFilter(inputs, quick)
    return preset.ratioBelow.trim() === inputs.ratioBelow.trim() &&
      preset.seedingLongerThanDays.trim() === inputs.seedingLongerThanDays.trim() &&
      preset.inactiveForDays.trim() === inputs.inactiveForDays.trim() &&
      preset.notSeeded === inputs.notSeeded
  }) ?? null
}

export function quickFilterCounts(nodes: SpaceNode[], inputs: SpaceFilterInputs, nowMs: number): Record<QuickFilter, number> {
  const count = (quick: QuickFilter) => filterTree(nodes, parseFilterInputs(applyQuickFilter(inputs, quick)), nowMs).length
  return { all: count("all"), lowRatio: count("lowRatio"), inactive: count("inactive"), notSeeded: count("notSeeded") }
}
