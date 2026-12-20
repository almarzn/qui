/*
 * Copyright (c) 2025-2026, s0up and the autobrr contributors.
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import { OptionTabs } from "@/components/kit/OptionTabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { SearchInput } from "@/components/ui/SearchInput"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { ArrowDownWideNarrow, ArrowUpNarrowWide, LayoutGrid, List, SlidersHorizontal } from "lucide-react"
import { useId } from "react"
import { useTranslation } from "react-i18next"

import {
  activeQuickFilter,
  applyQuickFilter,
  QUICK_FILTERS,
  type QuickFilter,
  type SpaceFilterInputs,
  type SpaceSection,
  type SpaceSort,
  type SpaceSortKey
} from "../lib/space-tree"

export type SpaceView = "list" | "treemap"

const SORT_KEYS: readonly SpaceSortKey[] = ["reclaimable", "size"]
const VIEWS: readonly SpaceView[] = ["list", "treemap"]
const CUSTOM_FILTERS = "custom"

const QUICK_FILTER_KEYS: Record<QuickFilter, string> = {
  all: "filters.quick.all",
  lowRatio: "filters.quick.lowRatio",
  inactive: "filters.quick.inactive",
  notSeeded: "filters.quick.notSeeded",
}

const SECTION_KEYS: Record<SpaceSection, string> = {
  library: "sections.library",
  orphans: "sections.orphans",
}

interface SpaceFiltersBarProps {
  section: SpaceSection
  onSectionChange: (section: SpaceSection) => void
  sectionCounts: Record<SpaceSection, number>
  quickCounts: Record<QuickFilter, number>
  inputs: SpaceFilterInputs
  onInputsChange: (inputs: SpaceFilterInputs) => void
  sort: SpaceSort
  onSortChange: (sort: SpaceSort) => void
  view: SpaceView
  onViewChange: (view: SpaceView) => void
}

function NumberField({ label, value, onChange, step }: { label: string; value: string; onChange: (value: string) => void; step: string }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} size="sm">{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-24"
      />
    </div>
  )
}

export function SpaceFiltersBar({ section, onSectionChange, sectionCounts, quickCounts, inputs, onInputsChange, sort, onSortChange, view, onViewChange }: SpaceFiltersBarProps) {
  const { t } = useTranslation("spaceManagement")
  const update = (patch: Partial<SpaceFilterInputs>) => onInputsChange({ ...inputs, ...patch })
  const activeQuick = activeQuickFilter(inputs)
  const directionLabel = sort.direction === "asc" ? t("filters.ascending") : t("filters.descending")
  const quickOptions = [
    ...QUICK_FILTERS.map(quick => ({
      value: quick,
      label: <>{t(QUICK_FILTER_KEYS[quick])}<span className="font-normal tabular-nums text-muted-foreground">{quickCounts[quick]}</span></>,
    })),
    ...(activeQuick === null ? [{ value: CUSTOM_FILTERS, label: t("filters.more") }] : []),
  ]
  const pickQuick = (value: string) => {
    const quick = QUICK_FILTERS.find(candidate => candidate === value)
    if (quick) onInputsChange(applyQuickFilter(inputs, quick))
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b">
        <div className="flex gap-5" role="tablist" aria-label={t("sections.label")}>
          {(["library", "orphans"] as const).map(key => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={section === key}
              onClick={() => onSectionChange(key)}
              className={cn(
                "-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors",
                section === key ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t(SECTION_KEYS[key])}
              <span className="ml-1.5 font-normal tabular-nums text-muted-foreground">{sectionCounts[key]}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 pb-2">
          <Select
            value={sort.key}
            onValueChange={(value) => {
              const key = SORT_KEYS.find(candidate => candidate === value)
              if (key) onSortChange({ ...sort, key })
            }}
          >
            <SelectTrigger className="h-8 w-36" aria-label={t("filters.sortBy")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="reclaimable">{t("filters.sortReclaimable")}</SelectItem>
              <SelectItem value="size">{t("filters.sortSize")}</SelectItem>
            </SelectContent>
          </Select>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => onSortChange({ ...sort, direction: sort.direction === "asc" ? "desc" : "asc" })}
                aria-label={directionLabel}
              >
                {sort.direction === "asc" ? <ArrowUpNarrowWide /> : <ArrowDownWideNarrow />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{directionLabel}</TooltipContent>
          </Tooltip>
          <Tabs
            value={view}
            onValueChange={(value) => {
              const next = VIEWS.find(candidate => candidate === value)
              if (next) onViewChange(next)
            }}
          >
            <TabsList aria-label={t("view.label")}>
              {([["list", List, "view.list"], ["treemap", LayoutGrid, "view.treemap"]] as const).map(([key, Icon, label]) => (
                <Tooltip key={key}>
                  <TooltipTrigger asChild>
                    <TabsTrigger value={key} aria-label={t(label)} className="px-2">
                      <Icon className="size-4" />
                    </TabsTrigger>
                  </TooltipTrigger>
                  <TooltipContent>{t(label)}</TooltipContent>
                </Tooltip>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      <OptionTabs value={activeQuick ?? CUSTOM_FILTERS} onValueChange={pickQuick} label={t("filters.quickLabel")} options={quickOptions}>
        <SearchInput
          value={inputs.search}
          placeholder={t("filters.searchPlaceholder")}
          onChange={(event) => update({ search: event.target.value })}
          onClear={() => update({ search: "" })}
          className="h-9"
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              <SlidersHorizontal className="size-3.5" />
              {t("filters.more")}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 space-y-3">
            <NumberField label={t("filters.ratioBelow")} value={inputs.ratioBelow} step="0.1" onChange={(ratioBelow) => update({ ratioBelow })} />
            <NumberField
              label={t("filters.seedingLongerThan")}
              value={inputs.seedingLongerThanDays}
              step="1"
              onChange={(seedingLongerThanDays) => update({ seedingLongerThanDays })}
            />
            <NumberField
              label={t("filters.inactiveFor")}
              value={inputs.inactiveForDays}
              step="1"
              onChange={(inactiveForDays) => update({ inactiveForDays })}
            />
          </PopoverContent>
        </Popover>
      </OptionTabs>
    </div>
  )
}
