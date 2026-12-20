/*
 * Copyright (c) 2025-2026, s0up and the autobrr contributors.
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

export type SpaceMountKind = "download" | "library"

export interface SpaceMount {
  path: string
  kind: SpaceMountKind
  totalBytes: number
  usedBytes: number
  freeBytes: number
}

export interface SpaceTotals {
  trackedBytes: number
  reclaimableBytes: number
  orphanTorrentBytes: number
  orphanFileBytes: number
}

export interface SpaceOverview {
  mounts: SpaceMount[]
  totals: SpaceTotals
  generatedAt: string
}

export type SpaceNodeKind = "series" | "season" | "movie" | "orphanTorrent" | "orphanFile"

export type SpaceArrType = "sonarr" | "radarr"

export interface SpaceStats {
  uploaded: number
  downloaded: number
  ratio: number
  seedingTimeSeconds: number
  lastActivity?: string
}

export interface SpaceFile {
  libraryPath?: string
  downloadPath?: string
  sizeBytes: number
  linkCount?: number | null
  hardlinked: boolean
}

export interface SpaceTorrent {
  instanceId: number
  instanceName: string
  hash: string
  name: string
  tracker: string
  savePath: string
  contentPath: string
  sizeBytes: number
  uploaded: number
  downloaded: number
  ratio: number
  seedingTimeSeconds: number
  lastActivity?: string
  addedOn?: string
  state: string
  isCrossSeed: boolean
  crossSeedOf?: string
}

export interface SpaceNode {
  id: string
  kind: SpaceNodeKind
  title: string
  year?: number
  arrInstanceId?: number
  arrInstanceName?: string
  arrType?: SpaceArrType
  quality?: string
  addedAt?: string
  sizeBytes: number
  reclaimableBytes: number
  reclaimableKnown: boolean
  libraryPaths: string[]
  downloadPaths: string[]
  files: SpaceFile[]
  torrents: SpaceTorrent[]
  stats: SpaceStats
  children?: SpaceNode[]
}

export interface SpaceTree {
  nodes: SpaceNode[]
  generatedAt: string
}

export interface SpaceDeleteRequest {
  nodeIds: string[]
  deleteTorrents: boolean
  deleteCrossSeeds: boolean
  deleteArrFiles: boolean
  dryRun: boolean
}

export type SpaceDeleteActionType = "deleteTorrent" | "deleteArrFile"

export type SpaceDeleteActionStatus = "planned" | "ok" | "error"

export interface SpaceDeleteAction {
  nodeId: string
  type: SpaceDeleteActionType
  target: string
  status: SpaceDeleteActionStatus
  error?: string
  isCrossSeed?: boolean
  tracker?: string
}

export interface SpaceDeleteResponse {
  reclaimableBytes: number
  actions: SpaceDeleteAction[]
}
