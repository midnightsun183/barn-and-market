"use client";
import { layers, namedFlavor } from "@protomaps/basemaps";
import * as maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { useEffect, useRef, useState } from "react";
import { colors } from "@/lib/tokens";

interface Pin { slug: string; name: string; lat: number; lng: number; exact: boolean; town: string }

/** Farms in one town share one pin, so a pin opens a short list. The list below the map has everything too. */
export function MapView({ tiles, center, listings }: { tiles: string; center?: { lat: number; lng: number }; listings: Pin[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    maplibregl.setWorkerUrl("/map-worker.mjs"); // put there by copy-map-worker.mjs
    const protocol = new Protocol();
    maplibregl.addProtocol("pmtiles", protocol.tile);
    const spots = new Map<string, Pin[]>();
    for (const l of listings) spots.set(`${l.lat},${l.lng}`, [...(spots.get(`${l.lat},${l.lng}`) ?? []), l]);
    const bounds = new maplibregl.LngLatBounds();
    for (const l of listings.slice(0, 15)) bounds.extend([l.lng, l.lat]);
    if (center) bounds.extend([center.lng, center.lat]);
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: box.current,
        bounds,
        fitBoundsOptions: { padding: 50, maxZoom: 12 },
        cooperativeGestures: true,
        style: {
          version: 8,
          glyphs: "https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf",
          sprite: "https://protomaps.github.io/basemaps-assets/sprites/v4/light",
          sources: { protomaps: { type: "vector", url: `pmtiles://${tiles}`, attribution: '<a href="https://openstreetmap.org/copyright">© OpenStreetMap</a>' } },
          layers: layers("protomaps", namedFlavor("light"), { lang: "en" }),
        },
      });
    } catch (error) {
      console.error(error); // no WebGL
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser can tell us this
      setFailed(true);
      maplibregl.removeProtocol("pmtiles");
      return;
    }
    let loaded = false;
    map.on("load", () => (loaded = true));
    map.on("error", (e) => {
      console.error(e.error);
      if (!loaded) setFailed(true);
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }));
    for (const group of spots.values()) {
      const [first] = group;
      if (!first) continue;
      const list = document.createElement("ul");
      list.className = "flex max-h-48 flex-col overflow-y-auto";
      for (const l of group) {
        const a = document.createElement("a");
        a.href = `/s/${l.slug}`;
        a.textContent = l.name;
        a.className = "link block py-1.5 text-[15px]";
        const item = document.createElement("li");
        item.append(a);
        list.append(item);
      }
      const content = document.createElement("div");
      if (!first.exact) content.append(Object.assign(document.createElement("p"), { textContent: `Somewhere in ${first.town}`, className: "eyebrow mb-1" }));
      content.append(list);
      const pin = document.createElement("button");
      pin.type = "button";
      pin.textContent = group.length > 1 ? String(group.length) : "";
      pin.setAttribute("aria-label", group.length > 1 ? `${group.length} farms in ${first.town}` : first.name);
      pin.className = `flex size-9 cursor-pointer items-center justify-center rounded-full border-2 border-white text-sm font-semibold shadow ${first.exact ? "bg-rust text-white" : "bg-denim text-white"}`;
      new maplibregl.Marker({ element: pin }).setLngLat([first.lng, first.lat]).setPopup(new maplibregl.Popup({ offset: 20, maxWidth: "260px" }).setDOMContent(content)).addTo(map);
    }
    return () => {
      map.remove();
      maplibregl.removeProtocol("pmtiles");
    };
  }, [tiles, center, listings]);
  if (failed) return <p role="status" className="mt-5 rounded-sm bg-butter p-4 text-[15px]">The map couldn't load. Here's the list instead.</p>;
  return <div ref={box} role="region" aria-label="Map of farms" style={{ background: colors.mist }} className="mt-4 h-[60vh] min-h-80 rounded-md border border-line" />;
}
