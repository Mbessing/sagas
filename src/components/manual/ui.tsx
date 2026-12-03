"use client";

/**
 * Small building blocks for the manual builder, in the Sagas design system:
 * tokens (bg-background, bg-muted, border-border, text-muted-foreground, primary), the .label style,
 * Lucide icons, square-ish corners, no motion beyond colour changes.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

/** Short tooltip on hover or keyboard focus, in the same style as the tier table's. */
export function Tip({ label, side = "bottom", children, className }: { label: string; side?: "bottom" | "top" | "right"; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "label pointer-events-none absolute z-50 hidden whitespace-nowrap bg-foreground px-2 py-1 text-[0.65rem] text-background group-hover/tip:block group-has-[:focus-visible]/tip:block",
          side === "bottom" && "left-1/2 top-full mt-1 -translate-x-1/2",
          side === "top" && "bottom-full left-1/2 mb-1 -translate-x-1/2",
          side === "right" && "left-full top-1/2 ml-1.5 -translate-y-1/2",
        )}
      >
        {label}
      </span>
    </span>
  );
}

type IconButtonProps = React.ComponentProps<"button"> & { label: string; active?: boolean; side?: "bottom" | "top" | "right"; shortcut?: string };

/** A 32 px icon button with a tooltip. The label doubles as the accessible name. */
export function IconButton({ label, active, side, shortcut, className, children, ...props }: IconButtonProps) {
  return (
    <Tip label={shortcut ? `${label} · ${shortcut}` : label} side={side}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-sm text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-4",
          active && "bg-foreground text-background hover:bg-foreground",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    </Tip>
  );
}

/** Segmented control: one choice out of a few. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "sm",
}: {
  value: T;
  options: { id: T; label: string; icon?: React.ReactNode; tip?: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "xs";
}) {
  return (
    <div role="radiogroup" className="inline-flex rounded-sm border border-border bg-background p-0.5">
      {options.map((o) => {
        const btn = (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              "label inline-flex items-center gap-1.5 rounded-[1px] transition-colors [&_svg]:size-3.5",
              size === "sm" ? "h-7 px-2.5 text-[0.68rem]" : "h-6 px-2 text-[0.62rem]",
              value === o.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.icon}
            {o.label}
          </button>
        );
        return o.tip ? (
          <Tip key={o.id} label={o.tip}>
            {btn}
          </Tip>
        ) : (
          btn
        );
      })}
    </div>
  );
}

/** Popover menu anchored to a trigger; closes on outside click or Escape. */
export function Popover({
  trigger,
  children,
  align = "start",
  side = "bottom",
  width = 256,
  open: openProp,
  onOpenChange,
  className,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "start" | "end";
  side?: "bottom" | "top";
  width?: number;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  className?: string;
}) {
  const [inner, setInner] = React.useState(false);
  const open = openProp ?? inner;
  const setOpen = React.useCallback((o: boolean) => (onOpenChange ? onOpenChange(o) : setInner(o)), [onOpenChange]);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      {trigger({ open, toggle: () => setOpen(!open) })}
      {open && (
        <div
          className={cn("absolute z-50 border border-border bg-popover p-1 text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)]", align === "end" ? "right-0" : "left-0", side === "top" ? "bottom-full mb-1" : "top-full mt-1")}
          style={{ width }}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  icon,
  label,
  hint,
  onClick,
  danger,
  kbd,
  disabled,
}: {
  icon?: React.ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  danger?: boolean;
  kbd?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-2.5 rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-muted disabled:pointer-events-none disabled:opacity-40 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0",
        danger && "text-primary",
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{label}</span>
        {hint && <span className="block text-[12px] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      {kbd && <Kbd>{kbd}</Kbd>}
    </button>
  );
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <p className="label px-2 pb-1 pt-2 text-[0.62rem] text-muted-foreground">{children}</p>;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="label inline-flex h-5 items-center rounded-sm border border-border bg-muted px-1.5 font-sans text-[0.6rem] text-muted-foreground">{children}</kbd>;
}

/** Field wrapper for the forms in the inspector and settings. */
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="label mb-1 block text-[0.62rem] text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] leading-snug text-muted-foreground">{hint}</span>}
    </label>
  );
}

const fieldCls =
  "w-full min-w-0 rounded-sm border border-input bg-card px-2.5 text-[13px] text-card-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring";

export function TextInput(props: React.ComponentProps<"input">) {
  return <input {...props} className={cn(fieldCls, "h-8", props.className)} />;
}
export function TextArea(props: React.ComponentProps<"textarea">) {
  return <textarea rows={3} {...props} className={cn(fieldCls, "resize-y py-1.5 leading-snug", props.className)} />;
}
export function Select({ options, ...props }: React.ComponentProps<"select"> & { options: { value: string; label: string }[] }) {
  return (
    <select {...props} className={cn(fieldCls, "h-8 pr-6", props.className)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 py-1 text-left text-[13px]">
      <span>{label}</span>
      <span className={cn("relative h-4.5 w-8 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-input")}>
        <span className={cn("absolute top-0.5 size-3.5 rounded-full bg-white transition-[left]", checked ? "left-4" : "left-0.5")} />
      </span>
    </button>
  );
}
