"use client";

import { useState } from "react";
import Image from "next/image";
import { FLOORS } from "../content";
import s from "./FloorPlans.module.css";

/** Floor switcher: tabs on the left (desktop) / above (mobile), plan panel with caption. */
export default function FloorPlans() {
  const [active, setActive] = useState(FLOORS.defaultFloor);
  const floor = FLOORS.floors.find((f) => f.id === active) ?? FLOORS.floors[0];

  return (
    <div className={s.wrap}>
      <div className={s.side}>
        <h2 className={s.title}>{FLOORS.title}</h2>
        <div className={s.tabsBlock}>
          <p className={s.label} id="floor-tabs-label">
            {FLOORS.label}
          </p>
          <div className={s.tabs} role="tablist" aria-labelledby="floor-tabs-label">
            {FLOORS.floors.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                id={`floor-tab-${f.id}`}
                aria-selected={f.id === active}
                aria-controls="floor-panel"
                className={`${s.tab} ${f.id === active ? s.active : ""}`}
                onClick={() => setActive(f.id)}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className={s.panel} id="floor-panel" role="tabpanel" aria-labelledby={`floor-tab-${floor.id}`}>
        <div className={s.plan} key={floor.id}>
          <Image
            src={floor.image}
            alt={floor.imageAlt}
            fill
            sizes="(min-width: 1024px) 714px, 100vw"
            className={s.planImage}
          />
        </div>
        <p className={s.caption}>{floor.name}</p>
      </div>
    </div>
  );
}
