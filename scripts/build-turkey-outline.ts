// Builds a simplified outline of Turkey from the seeded district boundaries.
// The map uses it to dim everything outside the country.
//
// Usage: node --env-file=.env scripts/build-turkey-outline.ts

import { writeFile } from "node:fs/promises";
import postgres from "postgres";

const OUTPUT_PATH = "src/components/map/turkey-outline.json";

const sql = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });

try {
  // The union snaps to a 0.0005° grid because neighbouring districts do not share
  // exactly the same edges. Holes and tiny islets are dropped, they do not matter at country zoom.
  const [row] = await sql<{ geojson: string }[]>`
    with merged as (
      select ST_Union(ST_MakeValid(boundary), 0.0005) as geom from districts
    ),
    parts as (
      select (ST_Dump(geom)).geom as part from merged
    ),
    outer_rings as (
      select ST_MakePolygon(ST_ExteriorRing(part)) as part from parts where ST_Area(part) > 0.002
    )
    select ST_AsGeoJSON(ST_SimplifyPreserveTopology(ST_Collect(part), 0.003), 3) as geojson
    from outer_rings
  `;

  const geometry = JSON.parse(row.geojson) as { type: string; coordinates: unknown };
  await writeFile(
    OUTPUT_PATH,
    JSON.stringify({
      attribution: "Derived from geoBoundaries (OpenStreetMap contributors), ODbL 1.0",
      type: geometry.type,
      coordinates: geometry.coordinates,
    }) + "\n",
  );
  console.log(`Wrote ${OUTPUT_PATH}`);
} finally {
  await sql.end();
}
