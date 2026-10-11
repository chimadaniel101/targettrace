"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

export type Option = { value: string; label: string; icon?: ReactNode };

type Props = {
  name: string;
  options: Option[];
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  searchable?: boolean;
  id?: string;
  onChange?: (value: string) => void;
  value?: string; // when given, the parent decides what is selected (use "" for nothing)
};

// A styled dropdown that still works inside normal <form>s (it submits through a hidden input).
export default function Select({ name, options, placeholder = "Choose…", required, defaultValue = "", searchable, id, onChange, value: controlled }: Props) {
  const autoId = useId();
  const baseId = id ?? autoId;
  const listId = `${baseId}-list`;
  const [open, setOpen] = useState(false);
  const [inner, setValue] = useState(defaultValue);
  const value = controlled ?? inner;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const showSearch = searchable ?? options.length > 8;
  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const close = (refocus = true) => {
    setOpen(false);
    setQuery("");
    if (refocus) btn.current?.focus();
  };
  const choose = (o: Option) => {
    setValue(o.value);
    onChange?.(o.value);
    close();
  };

  const openList = () => {
    const rect = btn.current?.getBoundingClientRect();
    setDropUp(!!rect && window.innerHeight - rect.bottom < 320 && rect.top > 320);
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && showSearch) search.current?.focus();
  }, [open, showSearch]);

  // keep the highlighted option in view
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, filtered]);

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && e.target === btn.current) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(filtered.length - 1);
    } else if (e.key === "Enter" || (e.key === " " && !showSearch)) {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active]);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={wrap} className="relative" onKeyDown={onKey}>
      <input type="hidden" name={name} value={value} />
      {/* invisible field so the browser's native "please fill this in" message still works */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          onFocus={() => btn.current?.focus()}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
        />
      )}
      <button
        ref={btn}
        id={baseId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? close() : openList())}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-card px-3.5 py-2.5 text-left text-sm outline-none transition-colors ${
          open ? "border-brand" : "border-line hover:border-line-hi focus:border-brand"
        }`}
      >
        <span className={`flex min-w-0 items-center gap-2 ${selected ? "text-fg" : "text-faint"}`}>
          {selected?.icon && <span aria-hidden="true">{selected.icon}</span>}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 text-muted transition ${open ? "rotate-180" : ""}`} fill="currentColor">
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
        </svg>
      </button>

      {open && (
        <div
          className={`glass-pop absolute left-0 right-0 z-50 overflow-hidden rounded-lg border border-line-hi ${
            dropUp ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          {showSearch && (
            <div className="border-b border-line p-2">
              <input
                ref={search}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder="Type to search…"
                aria-label="Search options"
                aria-controls={listId}
                aria-activedescendant={filtered[active] ? `${baseId}-opt-${active}` : undefined}
                className="w-full rounded-md bg-card-hi px-3 py-2 text-sm text-fg outline-none placeholder:text-faint"
              />
            </div>
          )}
          <ul ref={list} id={listId} role="listbox" aria-label={placeholder} className="max-h-64 overflow-y-auto p-1.5">
            {filtered.length === 0 && <li className="px-3 py-3 text-sm text-muted">No matches</li>}
            {filtered.map((o, i) => {
              const isSel = o.value === value;
              return (
                <li
                  key={o.value}
                  id={`${baseId}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(o)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2.5 text-sm ${
                    i === active ? "bg-card-hi text-fg" : "text-soft"
                  } ${isSel ? "font-semibold" : ""}`}
                >
                  {o.icon && <span aria-hidden="true" className="grid w-5 place-items-center text-muted">{o.icon}</span>}
                  <span className="flex-1 truncate">{o.label}</span>
                  {isSel && (
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 text-brand-text" fill="currentColor">
                      <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" />
                    </svg>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
