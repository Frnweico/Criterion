import type { ReactNode } from "react";
import s from "./ui.module.css";

/** Diamond + uppercase label with a hairline above (Figma "Section Header"). */
export function SectionHeader({ children, tone = "dark", className = "" }: { children: ReactNode; tone?: "dark" | "light"; className?: string }) {
  return (
    <div className={`${s.sectionHeader} ${tone === "light" ? s.light : ""} ${className}`}>
      <span className={s.diamondSolid} aria-hidden />
      <span>{children}</span>
    </div>
  );
}

/** Figma "Button · Primary" (sky fill) and the outline variant used on dark sections. */
export function Button({
  children,
  href,
  type = "button",
  variant = "primary",
  icon = true,
  className = "",
  disabled = false,
  download = false,
}: {
  children: ReactNode;
  href?: string;
  type?: "button" | "submit";
  variant?: "primary" | "outlineLight";
  icon?: boolean;
  className?: string;
  disabled?: boolean;
  download?: boolean;
}) {
  const cls = `${s.button} ${variant === "outlineLight" ? s.outlineLight : s.primary} ${className}`;
  const inner = (
    <>
      {icon && <span className={s.diamondOutline} aria-hidden />}
      <span>{children}</span>
    </>
  );
  return href ? (
    <a className={cls} href={href} download={download || undefined}>
      {inner}
    </a>
  ) : (
    <button className={cls} type={type} disabled={disabled}>
      {inner}
    </button>
  );
}

