/*
 * Copyright (c) 2025-2026, s0up and the autobrr contributors.
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import { NAV_ITEM_DEFINITIONS, type NavItemData, type NavItemId } from "@/config/navigation"
import {
  Archive,
  ArrowRightLeft,
  ChartColumn,
  FileText,
  GitBranch,
  HardDriveDownload,
  Home,
  type LucideIcon,
  Rss,
  Search,
  Settings,
  Zap
} from "lucide-react"

export interface NavItem extends Omit<NavItemData, "id" | "params" | "search"> {
  id: NavItemId | typeof SPACE_MANAGEMENT_NAV_ID
  icon: LucideIcon
  params?: Record<string, string>
  search?: Record<string, unknown>
}

const NAV_ICONS: Record<NavItemId, LucideIcon> = {
  dashboard: Home,
  statistics: ChartColumn,
  search: Search,
  "cross-seed": GitBranch,
  automations: Zap,
  transfers: ArrowRightLeft,
  backups: Archive,
  rss: Rss,
  settings: Settings,
  logs: FileText,
}

export const SPACE_MANAGEMENT_NAV_ID = "space-management"

const SPACE_MANAGEMENT_ITEM: NavItem = {
  id: SPACE_MANAGEMENT_NAV_ID,
  titleKey: "spaceManagement:nav",
  labelKey: "spaceManagement:nav",
  href: "/space-management",
  icon: HardDriveDownload,
}

export const NAV_ITEMS: NavItem[] = NAV_ITEM_DEFINITIONS.flatMap((item): NavItem[] => {
  const navItem: NavItem = {
    ...item,
    params: "params" in item ? { ...item.params } : undefined,
    search: "search" in item ? { ...item.search } : undefined,
    icon: NAV_ICONS[item.id],
  }
  return item.id === "rss" ? [navItem, SPACE_MANAGEMENT_ITEM] : [navItem]
})

const MORE_PAGE_IDS: readonly NavItemId[] = ["search", "cross-seed", "automations", "transfers", "backups", "rss"]
export const MORE_PAGES = NAV_ITEMS.filter((item) => item.id !== SPACE_MANAGEMENT_NAV_ID && MORE_PAGE_IDS.includes(item.id))
const MORE_PATHS = [...MORE_PAGES.map((item) => item.href), "/settings"]

export function isMorePage(pathname: string): boolean {
  return MORE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

export function isInstancePage(pathname: string): boolean {
  return pathname === "/instances" || pathname.startsWith("/instances/")
}
