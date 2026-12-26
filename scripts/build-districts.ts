// One-time build of data/districts.geojson from geoBoundaries (gbOpen TUR ADM1 and ADM2).
// geoBoundaries derives these from OpenStreetMap and publishes them under ODbL 1.0:
// https://www.geoboundaries.org/api/current/gbOpen/TUR/ADM2/
// PostGIS (from DATABASE_URL) assigns each district to its province and simplifies the shapes.
// Nothing is written to the database, only temporary tables are used.
//
// Usage: node --env-file=.env scripts/build-districts.ts <ADM1.geojson> <ADM2.geojson>

import { readFile, writeFile } from "node:fs/promises";
import postgres from "postgres";
import { normalizeDistrictName } from "../src/lib/municipality.ts";

type BoundaryFeature = {
  properties: { shapeName: string };
  geometry: unknown;
};

const OUTPUT_PATH = "data/districts.geojson";
// About 20 m. Small gaps between neighbours are handled by the nearest-district fallback.
const SIMPLIFY_TOLERANCE = 0.0002;

// Names that are in English or misspelled in the source, checked against a public list of all 973 districts
const NAME_FIXES: Record<string, string> = {
  "Antalya/İbradi": "İbradı",
  "Çanakkale/Ayvacik": "Ayvacık",
  "Çanakkale/Imbros": "Gökçeada",
  "Erzincan/Ilıç": "İliç",
  "İstanbul/Prince Islands": "Adalar",
  "Kırıkkale/Karakeçeli": "Karakeçili",
  "Niğde/Ulukisla": "Ulukışla",
};

function districtName(province: string, sourceName: string): string {
  const name = normalizeDistrictName(province, sourceName);
  return NAME_FIXES[`${province}/${name}`] ?? name;
}

const [provincesPath, districtsPath] = process.argv.slice(2);
if (!provincesPath || !districtsPath) {
  console.error("Usage: node --env-file=.env scripts/build-districts.ts <ADM1.geojson> <ADM2.geojson>");
  process.exit(1);
}

async function readFeatures(path: string): Promise<BoundaryFeature[]> {
  const data = JSON.parse(await readFile(path, "utf8")) as { features: BoundaryFeature[] };
  return data.features;
}

const client = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });
// Temporary tables live on one connection
const sql = await client.reserve();

try {
  await sql`create temp table source_boundaries (level int not null, name text not null, geom geometry not null)`;

  for (const [level, path] of [
    [1, provincesPath],
    [2, districtsPath],
  ] as const) {
    const features = await readFeatures(path);
    for (const { properties, geometry } of features) {
      await sql`
        insert into source_boundaries (level, name, geom)
        values (${level}, ${properties.shapeName.trim()}, ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(geometry)}), 4326))
      `;
    }
    console.log(`level ${level}: ${features.length} features`);
  }

  // A district belongs to the province that contains a point inside it
  const rows = await sql<{ province: string; name: string; geojson: string }[]>`
    select p.name as province, d.name,
           ST_AsGeoJSON(
             ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SimplifyPreserveTopology(d.geom, ${SIMPLIFY_TOLERANCE})), 3)),
             5
           ) as geojson
    from source_boundaries d
    join source_boundaries p
      on p.level = 1
     and ST_Covers(p.geom, ST_PointOnSurface(d.geom))
    where d.level = 2
    order by p.name, d.name
  `;

  const features = rows.map((row) => ({
    type: "Feature",
    properties: { province: row.province, name: districtName(row.province, row.name) },
    geometry: JSON.parse(row.geojson),
  }));

  const seen = new Set<string>();
  const duplicates = features
    .map((f) => `${f.properties.province}/${f.properties.name}`)
    .filter((key) => (seen.has(key) ? true : (seen.add(key), false)));
  if (duplicates.length > 0) {
    throw new Error(`Duplicate province/district pairs: ${duplicates.join(", ")}`);
  }

  await writeFile(
    OUTPUT_PATH,
    JSON.stringify({
      type: "FeatureCollection",
      attribution: "geoBoundaries (gbOpen TUR), derived from © OpenStreetMap contributors, ODbL 1.0",
      features,
    }),
  );

  const provinces = new Set(features.map((f) => f.properties.province));
  console.log(`${features.length} districts in ${provinces.size} provinces written to ${OUTPUT_PATH}`);
} finally {
  sql.release();
  await client.end();
}
