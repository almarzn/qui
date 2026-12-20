/*
 * Copyright (c) 2025-2026, s0up and the autobrr contributors.
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import i18n from "@/i18n"
import { APIError } from "@/lib/api"
import { getApiBaseUrl } from "@/lib/base-url"

import type { SpaceDeleteRequest, SpaceDeleteResponse, SpaceNode, SpaceOverview, SpaceTree } from "./types"

async function spaceRequest<T>(endpoint: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}/space${endpoint}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...init?.headers,
    },
  })

  if (!response.ok) {
    let message = i18n.t("errors.httpStatus", { ns: "common", status: response.status })
    const data: unknown = await response.json().catch(() => undefined)
    const candidate = errorMessageOf(data)
    if (typeof candidate === "string" && candidate.trim() !== "") message = candidate
    throw new APIError(message, response.status, data)
  }

  return response.json()
}

function errorMessageOf(data: unknown): unknown {
  if (typeof data !== "object" || data === null) return undefined
  const error = "error" in data ? data.error : undefined
  return error ?? ("message" in data ? data.message : undefined)
}

function normalizeNode(node: SpaceNode): SpaceNode {
  return {
    ...node,
    libraryPaths: node.libraryPaths ?? [],
    downloadPaths: node.downloadPaths ?? [],
    files: node.files ?? [],
    torrents: node.torrents ?? [],
    children: node.children?.map(normalizeNode),
  }
}

export const spaceApi = {
  getOverview: () => spaceRequest<SpaceOverview>("/overview"),
  getTree: async (refresh = false) => {
    const tree = await spaceRequest<SpaceTree>(`/tree${refresh ? "?refresh=true" : ""}`)
    return { ...tree, nodes: (tree.nodes ?? []).map(normalizeNode) }
  },
  delete: (body: SpaceDeleteRequest) => spaceRequest<SpaceDeleteResponse>("/delete", {
    method: "POST",
    body: JSON.stringify(body),
  }),
}
