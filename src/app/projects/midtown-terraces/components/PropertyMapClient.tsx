"use client";

import dynamic from "next/dynamic";

/** Loads the map only in the browser (MapLibre needs WebGL). */
const PropertyMap = dynamic(() => import("./PropertyMap"), { ssr: false });

export default function PropertyMapClient(props: { lat: number; lng: number; label: string }) {
  return <PropertyMap {...props} />;
}
