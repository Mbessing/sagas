"use client";

/**
 * Small building blocks for the manual builder, in the Sagas design system:
 * tokens (bg-background, bg-muted, border-border, text-muted-foreground, primary), the .label style,
 * Lucide icons, square-ish corners, no motion beyond colour changes.
 */
import * as React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Short tooltip on hover or keyboard focus, in the same style as the tier table's. */
export function Tip({ label, side = "bottom", children, className }: { label: string; side?: "bottom" | "top" | "right" | "left"; children: React.ReactNode; className?: string }) {
  // Fixed to the viewport, so a toolbar that clips its overflow can't cut the tooltip off.
  const ref = React.useRef<HTMLSpanElement>(null);
  const [pos, setPos] = React.useState<React.CSSProperties | null>(null);
  const show = () => {
    const el = ref.current;
    if (!el || el.querySelector("[aria-expanded=true]")) return;
    const r = el.getBoundingClientRect();
    setPos(
      side === "right"
        ? { left: r.right + 6, top: r.top + r.height / 2, transform: "translateY(-50%)" }
        : side === "left"
          ? { right: window.innerWidth - r.left + 6, top: r.top + r.height / 2, transform: "translateY(-50%)" }
        : side === "top"
          ? { left: r.left + r.width / 2, bottom: window.innerHeight - r.top + 4, transform: "translateX(-50%)" }
          : { left: r.left + r.width / 2, top: r.bottom + 4, transform: "translateX(-50%)" },
    );
  };
  const hide = () => setPos(null);
  // Keep the tooltip on screen: nudge it in from any edge it would cross.
  const tip = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const t = tip.current;
    if (!t) return;
    t.style.translate = "";
    const r = t.getBoundingClientRect();
    const dx = r.left < 6 ? 6 - r.left : r.right > window.innerWidth - 6 ? window.innerWidth - 6 - r.right : 0;
    // Off the bottom or top: flip to the other side of the control instead of covering it.
    const a = ref.current?.getBoundingClientRect();
    const flip = a ? r.height + a.height + 8 : 0;
    const dy = r.bottom > window.innerHeight - 6 ? (side === "bottom" ? -flip : window.innerHeight - 6 - r.bottom) : r.top < 6 ? (side === "top" ? flip : 6 - r.top) : 0;
    if (dx || dy) t.style.translate = `${dx}px ${dy}px`;
  }, [pos, side]);
  return (
    <span
      ref={ref}
      className={cn("relative inline-flex", className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={(e) => e.target.matches(":focus-visible") && show()}
      onBlur={hide}
      onMouseDown={hide}
    >
      {children}
      {pos && (
        <span ref={tip} role="tooltip" style={{ position: "fixed", ...pos }} className="pointer-events-none z-50 w-max max-w-[320px] whitespace-normal rounded-lg bg-foreground px-2 py-1 text-[12px] font-medium text-background">
          {label}
        </span>
      )}
    </span>
  );
}

type IconButtonProps = React.ComponentProps<"button"> & { label: string; active?: boolean; side?: "bottom" | "top" | "right" | "left"; shortcut?: string };

/** A 32 px icon button with a tooltip. The label doubles as the accessible name. */
export function IconButton({ label, active, side, shortcut, className, children, ...props }: IconButtonProps) {
  return (
    <Tip label={shortcut ? `${label} · ${shortcut}` : label} side={side}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35 aria-expanded:bg-muted aria-expanded:text-foreground [&_svg]:size-4",
          active && "bg-[color-mix(in_oklab,var(--primary)_16%,transparent)] text-primary hover:bg-[color-mix(in_oklab,var(--primary)_22%,transparent)] hover:text-primary",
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
  labelClassName,
  full,
}: {
  labelClassName?: string;
  /** Stretch to the full width, options sharing it equally. */
  full?: boolean;
  value: T;
  options: { id: T; label: string; icon?: React.ReactNode; tip?: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "xs";
}) {
  return (
    <div role="radiogroup" className={cn("rounded-lg bg-muted p-0.5", full ? "flex w-full [&>*]:flex-1" : "inline-flex")}>
      {options.map((o) => {
        const btn = (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors [&_svg]:size-3.5",
              size === "sm" ? "h-7 px-2.5 text-[13px]" : "h-6 px-2 text-[12px]",
              value === o.id ? "bg-[var(--seg-on,var(--background))] text-foreground shadow-[var(--seg-shadow,0_1px_2px_rgb(0_0_0/0.14))]" : "text-muted-foreground/80 hover:text-foreground",
            )}
          >
            {o.icon}
            {o.icon && labelClassName ? <span className={labelClassName}>{o.label}</span> : o.label}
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
/** Whether an ancestor has a transform (or translate, scale, rotate), which makes position: fixed relative to it. */
function transformed(el: HTMLElement | null) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const c = getComputedStyle(n);
    if (c.transform !== "none" || c.translate !== "none" || c.scale !== "none" || c.rotate !== "none") return true;
  }
  return false;
}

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
  // Fixed to the viewport, so a toolbar that clips its overflow can't hide the menu.
  const [pos, setPos] = React.useState<(React.CSSProperties & { portal?: boolean }) | null>(null);
  React.useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      const left = align === "end" ? r.right - width : r.left;
      setPos({
        portal: transformed(ref.current),
        position: "fixed",
        left: Math.max(8, Math.min(left, vw - width - 8)),
        ...(side === "top" ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
      });
    };
    const frame = requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelAnimationFrame(frame);
      setPos(null);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align, side, width]);
  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      {trigger({ open, toggle: () => setOpen(!open) })}
      {/* Inside the trigger's box (clicks in it don't count as outside), but drawn on the body when an
          ancestor has a transform, which would otherwise make "fixed" relative to that ancestor. */}
      {open &&
        pos &&
        (() => {
          const menu = (
            <div
              data-popover=""
              className="z-50 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)]"
              style={{ ...pos, portal: undefined, width } as React.CSSProperties}
              onMouseDown={(e) => e.nativeEvent.stopImmediatePropagation()}
            >
              {children(() => setOpen(false))}
            </div>
          );
          return pos.portal ? createPortal(menu, document.body) : menu;
        })()}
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
  suffix,
  disabled,
  check,
}: {
  icon?: React.ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  danger?: boolean;
  kbd?: string;
  suffix?: string;
  disabled?: boolean;
  /** Shows a tick at the end, for on/off and pick-one items. */
  check?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
        hint ? "items-start [&_svg]:mt-0.5" : "items-center",
        danger && "text-primary [&_svg]:text-primary",
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{label}</span>
        {hint && <span className="block text-[12px] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      {suffix && <span className="ml-auto shrink-0 pl-3 text-[12px] text-muted-foreground">{suffix}</span>}
      {kbd && <Kbd>{kbd}</Kbd>}
      {check && <Check className="!text-foreground" />}
    </button>
  );
}

/** A menu row that switches a setting on or off; the menu stays open so several can be set in a row. */
export function MenuSwitch({ icon, label, hint, checked, onChange }: { icon?: React.ReactNode; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
        hint ? "items-start [&_svg]:mt-0.5" : "items-center",
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{label}</span>
        {hint && <span className="block text-[12px] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      <span aria-hidden className={cn("relative mt-px h-5 w-9 shrink-0 self-center rounded-full transition-colors", checked ? "bg-foreground" : "bg-muted-foreground/25")}>
        <span className={cn("absolute left-0 top-0.5 size-4 rounded-full bg-background shadow-sm transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-2 pb-1 pt-2 text-[12px] font-medium text-muted-foreground">{children}</p>;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="ml-auto inline-flex h-5 shrink-0 items-center rounded-md border border-border bg-muted px-1.5 font-sans text-[11px] tracking-wide text-muted-foreground">{children}</kbd>;
}

/** Field wrapper for the forms in the block cards and settings. */
/** A labelled field. `group` for several controls (chips, a picker): a <label> would pass every click to its first control. */
export function Field({ label, hint, children, className, group }: { label: string; hint?: string; children: React.ReactNode; className?: string; group?: boolean }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={cn("block", className)}>
      <span className="mb-1.5 block text-[12.5px] font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] leading-snug text-muted-foreground">{hint}</span>}
    </Tag>
  );
}

const fieldCls =
  "w-full min-w-0 rounded-lg border border-input bg-background px-2.5 text-[13px] text-foreground shadow-[0_1px_1px_rgb(0_0_0/0.04)] outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-foreground/40 focus-visible:ring-2 focus-visible:ring-foreground/10";

export function TextInput(props: React.ComponentProps<"input">) {
  return <input {...props} className={cn(fieldCls, "h-8", props.className)} />;
}
export function TextArea(props: React.ComponentProps<"textarea">) {
  return <textarea rows={2} {...props} className={cn(fieldCls, "min-h-14 resize-none py-1.5 leading-snug [field-sizing:content]", props.className)} />;
}
const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;

export function Select({ options, ...props }: React.ComponentProps<"select"> & { options: { value: string; label: string }[] }) {
  return (
    <select {...props} className={cn(fieldCls, "h-8 appearance-none bg-[length:14px] bg-[right_8px_center] bg-no-repeat pr-8", props.className)} style={{ backgroundImage: CHEVRON, ...props.style }}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Pick several from a list. The value is one line, "Social, Combat"; values not in the list are kept. */
export function MultiSelect({ value, options, onChange, placeholder = "—" }: { value: string; options: string[]; onChange: (v: string) => void; placeholder?: string }) {
  const picked = value.split(/\s*[,·]\s*/).map((v) => v.trim()).filter(Boolean);
  const all = [...options, ...picked.filter((p) => !options.includes(p))];
  const toggle = (o: string) => {
    const next = picked.includes(o) ? picked.filter((p) => p !== o) : [...picked, o];
    onChange(all.filter((a) => next.includes(a)).join(", "));
  };
  return (
    <Popover
      className="w-full"
      width={200}
      trigger={({ toggle: open }) => (
        <button
          type="button"
          onClick={open}
          className={cn(fieldCls, "h-8 truncate bg-[length:14px] bg-[right_8px_center] bg-no-repeat pr-8 text-left", !picked.length && "text-muted-foreground/70")}
          style={{ backgroundImage: CHEVRON }}
        >
          {picked.length ? picked.join(", ") : placeholder}
        </button>
      )}
    >
      {() => all.map((o) => <MenuItem key={o} label={o} check={picked.includes(o)} onClick={() => toggle(o)} />)}
    </Popover>
  );
}

/** Type freely, or pick one of the usual values from the chevron (a text field with suggestions). */
export function Combo({ value, options, onChange, placeholder, label }: { value: string; options: string[]; onChange: (v: string) => void; placeholder?: string; label: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover
      className="w-full"
      width={200}
      open={open}
      onOpenChange={setOpen}
      trigger={() => (
        <div className="relative w-full">
          <input
            aria-label={label}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" || !options.length) return;
              e.preventDefault();
              setOpen(true);
            }}
            className={cn(fieldCls, "h-8", options.length && "pr-8")}
          />
          {options.length > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Choose ${label.toLowerCase()}`}
              onClick={() => setOpen(!open)}
              className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-[#888] hover:text-foreground"
            >
              <ChevronDown className="size-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
      )}
    >
      {(close) => (
        <div className="max-h-64 overflow-y-auto">
          {options.map((o) => (
            <MenuItem key={o} label={o} check={o === value} onClick={() => (onChange(o), close())} />
          ))}
        </div>
      )}
    </Popover>
  );
}

/** On/off switch (the one switch used everywhere in the builder). */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-40",
        checked ? "bg-foreground" : "bg-muted-foreground/25",
      )}
    >
      <span className={cn("absolute left-0 top-0.5 size-4 rounded-full bg-background shadow-sm transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

type ButtonProps = React.ComponentProps<"button"> & { variant?: "primary" | "outline" | "ghost" };

/** Standard 32 px text button. */
export function Button({ variant = "outline", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        variant === "primary" && "bg-primary text-primary-foreground hover:bg-primary/90",
        variant === "outline" && "border border-border bg-background hover:bg-muted aria-expanded:bg-muted",
        variant === "ghost" && "hover:bg-muted aria-expanded:bg-muted",
        className,
      )}
    />
  );
}

/** A centred modal dialog with a title, a body and a footer row (usually Cancel / Apply).
 *  Takes the focus while open and gives it back on close; Escape closes it, unless a menu inside is open. */
export function Dialog({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
  width = 520,
  sticky,
  bodyClassName,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  width?: number;
  /** Closes only by its buttons, not by Escape or a click beside it (for forms with unsaved work). */
  sticky?: boolean;
  bodyClassName?: string;
}) {
  const panel = React.useRef<HTMLDivElement>(null);
  const close = React.useRef(onClose);
  const stickyRef = React.useRef(sticky);
  React.useEffect(() => {
    close.current = onClose;
    stickyRef.current = sticky;
  });
  React.useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || stickyRef.current || document.querySelector("[data-popover]")) return;
      close.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 sm:p-4 sm:pt-[8vh]" onMouseDown={(e) => !sticky && e.target === e.currentTarget && onClose()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="flex min-h-dvh w-full flex-col bg-popover text-popover-foreground outline-none sm:min-h-0 sm:rounded-lg sm:border sm:border-border sm:shadow-[0_24px_64px_-16px_rgb(0_0_0/0.45)]" style={{ maxWidth: width }}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-popover py-2.5 pl-4 pr-2.5 sm:static sm:rounded-t-lg sm:pl-5">
          <h2 className="flex min-w-0 items-baseline gap-2 text-[15px] font-semibold">
            {title}
            {subtitle && <span className="truncate text-[13px] font-normal text-muted-foreground">{subtitle}</span>}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        <div className={cn("flex-1", bodyClassName ?? "px-4 py-4 sm:px-5")}>{children}</div>
        {footer && <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3 sm:static sm:rounded-b-lg sm:px-5">{footer}</div>}
      </div>
    </div>
  );
}
