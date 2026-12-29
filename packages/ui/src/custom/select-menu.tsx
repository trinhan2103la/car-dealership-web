"use client"

import * as React from "react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react"
import { cn } from "../lib/utils"

export interface SelectMenuOption {
  value: string
  label: string
}

export interface SelectMenuProps {
  value: string
  onValueChange: (value: string) => void
  options: readonly SelectMenuOption[]
  /** Nhãn khi chưa chọn; có `emptyOption` thì đây cũng là nhãn của lựa chọn rỗng. */
  placeholder?: string
  /** Thêm lựa chọn giá trị rỗng ở đầu danh sách (vd "Tất cả showroom"). */
  emptyOption?: boolean
  /** Ô tìm kiếm; mặc định bật khi có hơn 8 lựa chọn. */
  searchable?: boolean
  /** Tên field cho form GET/POST thường (render input ẩn). */
  name?: string
  id?: string
  disabled?: boolean
  className?: string
  contentClassName?: string
  "aria-label"?: string
  "aria-invalid"?: boolean | "true" | "false"
  "aria-describedby"?: string
  "aria-required"?: boolean
}

/** So khớp không phân biệt hoa thường và dấu tiếng Việt. */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase()
}

/** Dropdown chọn một giá trị, có tìm kiếm và điều khiển bằng bàn phím (thay `<select>` gốc). */
export function SelectMenu({
  value,
  onValueChange,
  options,
  placeholder = "Chọn…",
  emptyOption = false,
  searchable,
  name,
  id,
  disabled,
  className,
  contentClassName,
  ...aria
}: SelectMenuProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [active, setActive] = React.useState(0)
  const listId = React.useId()
  const listRef = React.useRef<HTMLUListElement>(null)
  const showSearch = searchable ?? options.length > 8

  const all = React.useMemo<SelectMenuOption[]>(
    () => (emptyOption ? [{ value: "", label: placeholder }, ...options] : [...options]),
    [emptyOption, placeholder, options]
  )
  const shown = React.useMemo(() => {
    const q = fold(query.trim())
    return q ? all.filter((o) => fold(o.label).includes(q)) : all
  }, [all, query])
  const selected = all.find((o) => o.value === value)

  React.useEffect(() => {
    if (!open) return
    setQuery("")
    const i = Math.max(0, all.findIndex((o) => o.value === value))
    setActive(i)
    requestAnimationFrame(() => listRef.current?.querySelector(`[data-index="${i}"]`)?.scrollIntoView?.({ block: "nearest" }))
  }, [open, all, value])

  const choose = (o: SelectMenuOption) => {
    onValueChange(o.value)
    setOpen(false)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      const next = Math.min(Math.max(active + (e.key === "ArrowDown" ? 1 : -1), 0), shown.length - 1)
      setActive(next)
      listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView?.({ block: "nearest" })
    } else if (e.key === "Enter") {
      e.preventDefault()
      const o = shown[active]
      if (o) choose(o)
    }
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listId : undefined}
          {...aria}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault()
              setOpen(true)
            }
          }}
          className={cn(
            "inline-flex h-[38px] w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs outline-none transition-[color,box-shadow,border-color]",
            "hover:border-slate-300 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35",
            "aria-expanded:border-ring aria-expanded:ring-[3px] aria-expanded:ring-ring/20",
            "aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>{selected?.label ?? placeholder}</span>
          <ChevronDownIcon
            aria-hidden
            className={cn("size-4 shrink-0 text-slate-500 transition-transform duration-150", open && "rotate-180")}
          />
        </button>
      </PopoverPrimitive.Trigger>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(e) => {
            if (!showSearch) {
              e.preventDefault()
              listRef.current?.focus()
            }
          }}
          className={cn(
            "z-50 w-[var(--radix-popover-trigger-width)] min-w-48 overflow-hidden rounded-xl border border-slate-200 bg-popover p-1.5 text-popover-foreground shadow-lg shadow-slate-900/10",
            "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
            contentClassName
          )}
        >
          {showSearch ? (
            <div className="relative mb-1.5">
              <SearchIcon aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                autoFocus
                aria-label="Tìm trong danh sách"
                aria-controls={listId}
                aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
                placeholder="Tìm…"
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
              />
            </div>
          ) : null}
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={aria["aria-label"]}
            aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
            className="max-h-64 overflow-y-auto outline-none [scrollbar-width:thin]"
          >
            {shown.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">Không có kết quả</li>
            ) : (
              shown.map((o, i) => {
                const isSelected = o.value === value
                return (
                  <li
                    key={o.value || "__empty"}
                    id={`${listId}-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={isSelected}
                    onMouseMove={() => setActive(i)}
                    onClick={() => choose(o)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm",
                      i === active && "bg-slate-100",
                      isSelected && "font-semibold text-primary"
                    )}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSelected ? <CheckIcon aria-hidden className="size-4 shrink-0" /> : null}
                  </li>
                )
              })
            )}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
