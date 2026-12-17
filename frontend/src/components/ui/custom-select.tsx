import { useId, useMemo, useRef, useState } from "react"
import type { KeyboardEvent } from "react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { Check, ChevronDown, Search } from "lucide-react"

import { LabelText } from "@/components/page-primitives"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { findSelectMatches } from "@/lib/select-search"
import { SelectMatchLabel } from "@/components/ui/select-match-label"

export interface CustomSelectOption {
  value: string
  label: string
}

interface CustomSelectProps {
  label?: string
  value: string
  options: readonly CustomSelectOption[]
  onChange: (event: { target: { value: string } }) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  name?: string
  id?: string
  className?: string
  wrapperClassName?: string
}

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  name,
  id,
  className,
  wrapperClassName,
}: Readonly<CustomSelectProps>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const labelId = useId()
  const triggerId = useId()
  const contentRef = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.value === value)
  const allOptions = useMemo(
    () => placeholder !== undefined && !options.some((option) => option.value === "")
      ? [{ value: "", label: placeholder }, ...options]
      : options,
    [options, placeholder],
  )
  const filteredOptions = useMemo(() => (
    allOptions.flatMap((option) => {
      const matches = findSelectMatches(option.label, query)
      return matches === null ? [] : [{ ...option, matches }]
    })
  ), [allOptions, query])
  const longestLabel = allOptions.reduce(
    (max, option) => Math.max(max, option.label.length),
    0,
  )
  const menuWidth = `min(26rem, calc(100vw - 2rem), max(var(--radix-popover-trigger-width), ${longestLabel + 5}ch))`

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) setQuery("")
  }

  function selectOption(nextValue: string) {
    onChange({ target: { value: nextValue } })
    changeOpen(false)
  }

  function handleOptionKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return
    const buttons = Array.from(
      contentRef.current?.querySelectorAll<HTMLButtonElement>('[data-select-option]') ?? [],
    )
    if (buttons.length === 0) return
    event.preventDefault()
    const index = buttons.indexOf(event.currentTarget)
    const next = event.key === "Home" ? 0
      : event.key === "End" ? buttons.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length
    buttons[next]?.focus()
  }

  return (
    <div className={cn("grid min-w-0 gap-1.5 text-sm font-medium", wrapperClassName)}>
      {label && <span id={labelId}><LabelText label={label} required={required} /></span>}
      {/* modal: the menu is portaled outside any parent Dialog, whose scroll lock
          would otherwise block touch/wheel scrolling of the options list. */}
      <PopoverPrimitive.Root open={open} onOpenChange={changeOpen} modal>
        <PopoverPrimitive.Trigger asChild>
          <Button
            id={id ?? triggerId}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-labelledby={label ? labelId : undefined}
            aria-label={label ? undefined : "Sélectionner une option"}
            aria-required={required}
            aria-expanded={open}
            className={cn(
              "h-8 w-full min-w-0 justify-between px-2.5 font-normal",
              className,
            )}
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected?.label ?? placeholder ?? "Sélectionner"}
            </span>
            <ChevronDown className="ml-2 size-4 text-muted-foreground" />
          </Button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            ref={contentRef}
            align="start"
            sideOffset={4}
            collisionPadding={8}
            style={{ width: menuWidth }}
            className="z-50 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
          >
            {allOptions.length > 6 && (
              <div className="relative mb-1">
                <Search className="pointer-events-none absolute top-2 left-2 size-4 text-muted-foreground" />
                <Input
                  autoFocus
                  aria-label={`Rechercher dans ${label ?? "les options"}`}
                  className="pl-8"
                  placeholder="Rechercher..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault()
                      contentRef.current?.querySelector<HTMLButtonElement>('[data-select-option]')?.focus()
                    }
                  }}
                />
              </div>
            )}
            <div className="max-h-60 space-y-0.5 overflow-y-auto" role="listbox" aria-label={label ?? "Options"}>
              {filteredOptions.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  variant="ghost"
                  role="option"
                  data-select-option=""
                  aria-selected={option.value === value}
                  className={cn(
                    "h-auto min-h-8 w-full justify-start gap-2 px-2 py-1.5",
                    "text-left font-normal whitespace-normal",
                    option.value === value && "bg-accent text-accent-foreground",
                  )}
                  onKeyDown={handleOptionKeyDown}
                  onClick={() => selectOption(option.value)}
                >
                  <span className="min-w-0 flex-1 break-words text-left">
                    <SelectMatchLabel label={option.label} matches={option.matches} />
                  </span>
                  {option.value === value && <Check className="size-4 shrink-0" />}
                </Button>
              ))}
              {filteredOptions.length === 0 && (
                <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                  Aucun résultat.
                </p>
              )}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      {required && !disabled && (
        <input
          className="sr-only"
          type="text"
          value={value}
          readOnly
          required
          tabIndex={-1}
          aria-hidden="true"
          onInvalid={() => setOpen(true)}
        />
      )}
    </div>
  )
}
