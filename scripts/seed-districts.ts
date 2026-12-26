// Loads data/districts.geojson into the districts and municipalities tables.
// Safe to run again: existing rows are updated, contact details of municipalities are kept.
//
// Usage: npm run db:seed-districts

import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { municipalityNameFor } from "../src/lib/municipality.ts";

type DistrictFeature = {
  properties: { province: string; name: string };
  geometry: unknown;
};

const INPUT_PATH = "data/districts.geojson";

const { features } = JSON.parse(await readFile(INPUT_PATH, "utf8")) as {
  features: DistrictFeature[];
};

const sql = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });

try {
  await sql.begin(async (tx) => {
    for (const { properties, geometry } of features) {
      const { province, name } = properties;
      const municipalityName = municipalityNameFor(province, name);

      const [municipality] = await tx<{ id: number }[]>`
        insert into municipalities (province, name)
        values (${province}, ${municipalityName})
        on conflict (province, name) do update set name = excluded.name
        returning id
      `;

      await tx`
        insert into districts (province, name, boundary, municipality_id)
        values (
          ${province},
          ${name},
          -- The rounded coordinates make a few boundaries cross themselves
          ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(geometry)}), 4326)), 3)),
          ${municipality.id}
        )
        on conflict (province, name) do update
          set boundary = excluded.boundary,
              municipality_id = excluded.municipality_id
      `;
    }
  });

  const [counts] = await sql<{ districts: number; municipalities: number }[]>`
    select (select count(*)::int from districts) as districts,
           (select count(*)::int from municipalities) as municipalities
  `;
  console.log(`${counts.districts} districts and ${counts.municipalities} municipalities in the database`);
} finally {
  await sql.end();
}
