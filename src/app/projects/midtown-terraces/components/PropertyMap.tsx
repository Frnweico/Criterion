"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import s from "./PropertyMap.module.css";

/**
 * Live map: MapLibre GL + OpenFreeMap vector tiles.
 * Free, no API key, no usage limits. Restyled at load time to the Criterion Homes palette.
 * Gestures are cooperative (two fingers / ctrl+scroll) so the map never hijacks page scroll.
 */

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

const PALETTE = {
  background: "#F4F4F4",
  water: "#CFE5EC", // sky tint
  park: "#E3E8E1",
  building: "#E8E6E3",
  roadMajor: "#FFFFFF",
  roadMinor: "#FCFBFF",
  roadCasing: "#DADADA",
  label: "#414848",
  labelHalo: "#FCFBFF",
};

type Props = { lat: number; lng: number; label: string; zoom?: number };

export default function PropertyMap({ lat, lng, label, zoom = 14 }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: import("maplibre-gl").Map | undefined;
    let cancelled = false;

    (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled || !el.current) return;
        map = new maplibre.Map({
          container: el.current,
          style: STYLE_URL,
          center: [lng, lat],
          zoom,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "bottom-right");

        map.on("load", () => {
          const m = map!;
          for (const layer of m.getStyle().layers ?? []) {
            const id = layer.id;
            try {
              if (layer.type === "background") m.setPaintProperty(id, "background-color", PALETTE.background);
              else if (layer.type === "fill" && /water/.test(id)) m.setPaintProperty(id, "fill-color", PALETTE.water);
              else if (layer.type === "fill" && /park|landcover|landuse|grass|wood/.test(id)) m.setPaintProperty(id, "fill-color", PALETTE.park);
              else if (layer.type === "fill" && /building/.test(id)) m.setPaintProperty(id, "fill-color", PALETTE.building);
              else if (layer.type === "line" && /casing/.test(id)) m.setPaintProperty(id, "line-color", PALETTE.roadCasing);
              else if (layer.type === "line" && /motorway|trunk|primary|major/.test(id)) m.setPaintProperty(id, "line-color", PALETTE.roadMajor);
              else if (layer.type === "line" && /road|street|minor|path/.test(id)) m.setPaintProperty(id, "line-color", PALETTE.roadMinor);
              else if (layer.type === "symbol") {
                m.setPaintProperty(id, "text-color", PALETTE.label);
                m.setPaintProperty(id, "text-halo-color", PALETTE.labelHalo);
              }
            } catch {
              /* layer without that paint property: skip */
            }
          }
        });

        // Label marker matching the Figma "Map label" card.
        const marker = document.createElement("div");
        marker.className = s.marker;
        marker.innerHTML = `<span class="${s.dot}"></span><span>${label}</span>`;
        new maplibre.Marker({ element: marker, anchor: "center" }).setLngLat([lng, lat]).addTo(map);

        map.on("error", () => {
          /* tile hiccups are non-fatal; only a missing WebGL context triggers the fallback */
        });
      } catch {
        setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [lat, lng, label, zoom]);

  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className={s.wrap}>
      <div ref={el} className={s.map} aria-label={`Map showing ${label}`} role="region" />
      {failed && (
        <a className={s.fallback} href={directions} target="_blank" rel="noopener noreferrer">
          <span className={s.marker}>
            <span className={s.dot} />
            <span>{label}</span>
          </span>
        </a>
      )}
    </div>
  );
}
