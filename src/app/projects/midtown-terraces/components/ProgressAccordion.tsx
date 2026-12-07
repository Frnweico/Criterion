"use client";

import { useId, useState } from "react";
import Image from "next/image";
import type { Phase } from "../content";
import s from "./ProgressAccordion.module.css";

/**
 * Construction milestones accordion.
 * - One phase open at a time; clicking the open phase closes it.
 * - Opens on the current (Ongoing) phase by default.
 * - Phases without a description (Final works) are not expandable.
 */
export default function ProgressAccordion({ phases }: { phases: Phase[] }) {
  const firstOngoing = phases.find((p) => p.status === "Ongoing")?.id ?? null;
  const [openId, setOpenId] = useState<string | null>(firstOngoing);
  const uid = useId();

  return (
    <ul className={s.list}>
      {phases.map((p) => {
        const expandable = Boolean(p.description);
        const open = expandable && openId === p.id;
        const panelId = `${uid}-${p.id}`;
        const header = (
          <>
            <span className={s.titleBlock}>
              <span className={s.phaseLabel}>Phase {p.number}</span>
              <span className={s.title}>{p.title}</span>
              <span className={s.statusMobile}>{p.status}</span>
            </span>
            <span className={s.meta}>
              <span className={s.status}>{p.status}</span>
              <Image className={s.chevron} src="/midtown/chevron.svg" alt="" width={33} height={33} />
            </span>
          </>
        );
        return (
          <li key={p.id} className={`${s.item} ${open ? s.open : ""}`} data-status={p.status}>
            {expandable ? (
              <button
                type="button"
                className={s.header}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenId(open ? null : p.id)}
              >
                {header}
              </button>
            ) : (
              <div className={`${s.header} ${s.static}`}>{header}</div>
            )}
            {expandable && (
              <div id={panelId} className={s.panel} role="region" aria-label={p.title} inert={!open}>
                <div className={s.panelInner}>
                  <div className={s.body}>
                    <p className={s.description}>{p.description}</p>
                    <figure className={s.figure}>
                      <div className={s.photo}>
                        {p.image && (
                          <Image
                            src={p.image}
                            alt={p.imageAlt ?? ""}
                            fill
                            sizes="(min-width: 1024px) 571px, 100vw"
                            className={s.photoImage}
                          />
                        )}
                      </div>
                      {p.photoCaption && (
                        <figcaption className={s.caption}>{p.photoCaption}</figcaption>
                      )}
                    </figure>
                  </div>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
