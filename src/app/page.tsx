import { connection } from "next/server";
import { Suspense } from "react";
import { MapLoading, ObstacleMapView } from "@/components/map/obstacle-map-view";
import { listMapObstacles } from "@/lib/obstacles";

export default function Home() {
  return (
    // The map fills the screen below the 3.5rem header
    <main className="relative h-[calc(100dvh-3.5rem)] min-h-96">
      <h1 className="sr-only">Engelsiz Harita: kaldırımdaki engellerin haritası</h1>
      <Suspense fallback={<MapLoading />}>
        <ObstacleMapSection />
      </Suspense>
    </main>
  );
}

async function ObstacleMapSection() {
  // Obstacles change all the time, so they are read on every request
  await connection();
  const obstacles = await listMapObstacles();
  return <ObstacleMapView obstacles={obstacles} />;
}
