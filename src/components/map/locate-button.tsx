"use client";

import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { CircleMarker, useMap } from "react-leaflet";
import { getCurrentPosition } from "@/lib/geolocation";
import { TURKEY_BOUNDS } from "./map-constants";

const STREET_ZOOM = 17;

// Moves the map to the user. The position stays in the browser.
export function LocateButton() {
  const map = useMap();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");

  // Without this a click on the button is also a click on the map below it
  useEffect(() => {
    if (wrapperRef.current) L.DomEvent.disableClickPropagation(wrapperRef.current);
  }, []);

  async function handleClick() {
    setLocating(true);
    setMessage("Konumunuz alınıyor…");
    try {
      const { coords } = await getCurrentPosition();
      const next: [number, number] = [coords.latitude, coords.longitude];
      if (L.latLngBounds(TURKEY_BOUNDS as L.LatLngBoundsLiteral).contains(next)) {
        setPosition(next);
        map.setView(next, STREET_ZOOM);
        setMessage("");
      } else {
        setMessage("Konumunuz haritanın dışında.");
      }
    } catch {
      setMessage("Konum alınamadı. Tarayıcıdaki konum iznini kontrol edin.");
    } finally {
      setLocating(false);
    }
  }

  return (
    <>
      {position && (
        <CircleMarker
          center={position}
          radius={9}
          interactive={false}
          pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }}
        />
      )}
      <div ref={wrapperRef} className="absolute right-2.5 bottom-32 z-[1000] flex flex-col items-end gap-2">
        <p
          role="status"
          className={message ? "max-w-60 rounded-xl bg-white px-3 py-2 text-sm text-zinc-800 shadow-md" : "sr-only"}
        >
          {message}
        </p>
        <button
          type="button"
          onClick={handleClick}
          disabled={locating}
          aria-label="Konumuma git"
          title="Konumuma git"
          className="flex size-11 cursor-pointer items-center justify-center rounded-xl bg-white text-zinc-900 shadow-md hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60"
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true" focusable="false">
            <circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="10" cy="10" r="1.8" fill="currentColor" />
            <path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </>
  );
}
