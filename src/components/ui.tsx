"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

export function Bar({
  value,
  max,
  color = "var(--color-moss)",
  height = 10,
  track = "var(--color-line)",
}: {
  value: number;
  max: number;
  color?: string;
  height?: number;
  track?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className="w-full overflow-hidden rounded-full" style={{ height, background: track }}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-card p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">{children}</h2>
      {right}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  variant = "ghost",
  className = "",
  type = "button",
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger" | "soft";
  className?: string;
  type?: "button" | "submit";
  title?: string;
}) {
  const v = {
    primary: "bg-ink text-paper hover:bg-ink/85",
    ghost: "border border-line hover:bg-line/50",
    soft: "bg-moss/10 text-moss hover:bg-moss/20",
    danger: "text-clay hover:bg-clay/10",
  }[variant];
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${v} ${className}`}
    >
      {children}
    </button>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-paper p-5 shadow-2xl sm:rounded-3xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-line" aria-label="Zamknij">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type FieldDef = {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "month" | "checkbox" | "color";
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  half?: boolean;
  showIf?: (v: Record<string, unknown>) => boolean;
};

export const inputCls =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-ink/40 focus:ring-2 focus:ring-moss/20";

/** Uniwersalny formularz edycji. Liczby trzymane jako tekst w trakcie edycji. */
export function EditModal({
  title,
  fields,
  initial,
  onSave,
  onDelete,
  onClose,
  extra,
}: {
  title: string;
  fields: FieldDef[];
  initial: Record<string, unknown>;
  onSave: (v: Record<string, unknown>) => void;
  onDelete?: () => void;
  onClose: () => void;
  extra?: (v: Record<string, unknown>, set: (k: string, val: unknown) => void) => React.ReactNode;
}) {
  const [v, setV] = useState<Record<string, unknown>>(() => {
    const o: Record<string, unknown> = { ...initial };
    for (const f of fields) if (f.type === "number" && o[f.key] != null) o[f.key] = String(o[f.key]);
    return o;
  });
  const set = (k: string, val: unknown) => setV((p) => ({ ...p, [k]: val }));
  const [confirmDel, setConfirmDel] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out: Record<string, unknown> = { ...v };
    for (const f of fields) {
      if (f.type === "number") {
        const raw = String(v[f.key] ?? "").replace(",", ".").replace(/\s/g, "");
        out[f.key] = raw === "" ? undefined : Number(raw);
        if (Number.isNaN(out[f.key])) out[f.key] = undefined;
      }
      if (f.showIf && !f.showIf(v)) out[f.key] = undefined;
    }
    onSave(out);
    onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        {extra?.(v, set)}
        {fields
          .filter((f) => !f.showIf || f.showIf(v))
          .map((f) => (
            <label key={f.key} className={`flex flex-col gap-1 ${f.half ? "col-span-1" : "col-span-2"}`}>
              {f.type !== "checkbox" && <span className="text-xs font-medium text-muted">{f.label}</span>}
              {f.type === "select" ? (
                <select className={inputCls} value={String(v[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === "checkbox" ? (
                <span className="flex items-center gap-2 py-1 text-sm">
                  <input type="checkbox" className="size-4 accent-moss" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
                  {f.label}
                </span>
              ) : f.type === "color" ? (
                <div className="flex flex-wrap gap-2">
                  {f.options?.map((o) => (
                    <button
                      type="button"
                      key={o.value}
                      onClick={() => set(f.key, o.value)}
                      className={`size-7 rounded-full ring-offset-2 ring-offset-paper ${v[f.key] === o.value ? "ring-2 ring-ink" : ""}`}
                      style={{ background: o.value }}
                      aria-label={o.label}
                    />
                  ))}
                </div>
              ) : (
                <input
                  className={inputCls}
                  type={f.type === "month" ? "month" : "text"}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  placeholder={f.placeholder}
                  value={String(v[f.key] ?? "")}
                  onChange={(e) => set(f.key, e.target.value)}
                />
              )}
              {f.hint && <span className="text-[11px] text-muted">{f.hint}</span>}
            </label>
          ))}
        <div className="col-span-2 mt-2 flex items-center justify-between gap-2">
          {onDelete ? (
            confirmDel ? (
              <Btn
                variant="danger"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
              >
                Na pewno usunąć?
              </Btn>
            ) : (
              <Btn variant="danger" onClick={() => setConfirmDel(true)}>
                Usuń
              </Btn>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Btn onClick={onClose}>Anuluj</Btn>
            <Btn type="submit" variant="primary">
              Zapisz
            </Btn>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: React.ReactNode; accent?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      <span className="font-display text-2xl font-semibold tabular-nums" style={{ color: accent }}>
        {value}
      </span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}

export function StepBar({ value, max, steps = 5 }: { value: number; max: number; steps?: number }) {
  const n = Math.max(2, Math.min(8, Math.round(steps)));
  const pct = max > 0 ? value / max : 0;
  return (
    <div className="flex gap-1">
      {Array.from({ length: n }, (_, i) => {
        const fill = Math.min(1, Math.max(0, pct * n - i));
        return (
          <div key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-moss" style={{ width: `${fill * 100}%` }} />
          </div>
        );
      })}
    </div>
  );
}

export function DoneMark({ done }: { done: boolean }) {
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${done ? "border-moss bg-moss text-white" : "border-ink/25 text-transparent"}`}
      aria-hidden
    >
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M3 8.5 6.5 12 13 4" />
      </svg>
    </span>
  );
}

export function PayerPicker({
  persons,
  value,
  onChange,
}: {
  persons: { id: string; name: string; emoji: string; color: string }[];
  joint?: string;
  value: string | null;
  onChange: (payer: string | null) => void;
}) {
  return (
    <div className="flex flex-nowrap items-center gap-1" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        title="Wspólnie"
        onClick={() => onChange(value === "shared" ? null : "shared")}
        className={`inline-flex h-7 items-center gap-0.5 rounded-full px-1.5 text-sm ${value === "shared" ? "ring-2 ring-ink" : "opacity-80 hover:opacity-100"}`}
        style={{ background: value === "shared" ? "var(--color-moss)" : "var(--color-line)" }}
      >
        {persons.map((p) => (
          <span key={p.id} className="leading-none">
            {p.emoji}
          </span>
        ))}
      </button>
      {persons.map((p) => (
        <button
          key={p.id}
          type="button"
          title={p.name}
          onClick={() => onChange(value === p.id ? null : p.id)}
          className={`grid size-7 shrink-0 place-items-center rounded-full text-sm ${value === p.id ? "ring-2 ring-ink" : "opacity-80 hover:opacity-100"}`}
          style={{ background: value === p.id ? p.color : "var(--color-line)" }}
        >
          {p.emoji}
        </button>
      ))}
    </div>
  );
}

export function Chip({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ background: color ? `${color}1a` : "var(--color-line)", color: color ?? "inherit" }}
    >
      {children}
    </span>
  );
}
