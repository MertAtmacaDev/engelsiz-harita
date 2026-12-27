// Fills a local database with sample obstacles, to try the app and take screenshots.
// Every note starts with "Örnek kayıt" and the photos are drawings, so nobody takes them for real reports.
//
// Usage: npm run db:seed-demo
//        npm run db:seed-demo -- --remove

import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import sharp from "sharp";
import { OBSTACLE_TYPES, type ObstacleType } from "../src/lib/obstacle-types.ts";
import type { Passability } from "../src/lib/passability.ts";

const databaseUrl = new URL(process.env.DATABASE_URL!);
if (!["localhost", "127.0.0.1"].includes(databaseUrl.hostname)) {
  console.error("Sample data is only for a local database");
  process.exit(1);
}

type Sample = {
  type: ObstacleType;
  lat: number;
  lng: number;
  note: string;
  hoursAgo: number;
  stillThere?: number;
  removed?: number;
  passability?: Passability;
  // Days ago, one per user who complained to the municipality
  complaints?: number[];
};

const DAY = 24;
const SAMPLES: Sample[] = [
  { type: "no_ramp", lat: 39.92052, lng: 32.85375, note: "Yaya geçidinin sonunda rampa yok", hoursAgo: 12 * DAY, stillThere: 3, passability: "blocked", complaints: [10, 6, 2] },
  { type: "broken_pavement", lat: 39.91874, lng: 32.85452, note: "Parke taşları çökmüş, su birikiyor", hoursAgo: 9 * DAY, stillThere: 2, passability: "narrow", complaints: [4] },
  { type: "pole_sign", lat: 39.92178, lng: 32.85528, note: "Tabela kaldırımın ortasında", hoursAgo: 20 * DAY, stillThere: 1 },
  { type: "parked_vehicle", lat: 39.91962, lng: 32.85645, note: "Araç kaldırımı tamamen kapatmış", hoursAgo: 2, stillThere: 1, passability: "blocked" },
  { type: "parked_vehicle", lat: 39.92241, lng: 32.85301, note: "Dükkân önünde park etmiş araç", hoursAgo: 9 },
  { type: "construction", lat: 39.91795, lng: 32.85238, note: "Kazı var, geçiş yolu bırakılmamış", hoursAgo: 4 },
  { type: "stairs", lat: 39.91698, lng: 32.85571, note: "Üç basamak var, rampa yok", hoursAgo: 40 * DAY, stillThere: 2, passability: "blocked" },
  { type: "no_ramp", lat: 39.92318, lng: 32.85689, note: "Kavşakta kaldırım yüksek", hoursAgo: 5 * DAY, removed: 2 },
  { type: "broken_pavement", lat: 39.92409, lng: 32.85436, note: "Kaldırım onarılmış", hoursAgo: 15 * DAY, stillThere: 1, removed: 3, passability: "narrow", complaints: [12, 11] },
  { type: "other", lat: 39.91911, lng: 32.85127, note: "Çöp konteyneri geçişi daraltıyor", hoursAgo: 3 * DAY },
  { type: "no_ramp", lat: 40.98995, lng: 29.02905, note: "Durağın yanında rampa yok", hoursAgo: 8 * DAY, stillThere: 2, passability: "blocked", complaints: [3] },
  { type: "pole_sign", lat: 40.98812, lng: 29.02741, note: "Büyük saksılar yolu daraltıyor", hoursAgo: 6 * DAY },
  { type: "broken_pavement", lat: 38.41889, lng: 27.12871, note: "Kaldırım kenarı kırılmış", hoursAgo: 35 * DAY, stillThere: 1 },
];
const VOTERS = ["demo-2", "demo-3", "demo-4"];

const obstacleId = (index: number) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
const photoName = (index: number) => `${obstacleId(index)}.webp`;
const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? "uploads");

// A simple street with the obstacle on the pavement
const SHAPES: Record<ObstacleType, string> = {
  parked_vehicle:
    '<rect x="250" y="330" width="330" height="90" rx="24" fill="#b42318"/><path d="M310 332 350 270h130l45 62z" fill="#d6463b"/><circle cx="325" cy="422" r="30" fill="#27272a"/><circle cx="510" cy="422" r="30" fill="#27272a"/>',
  construction:
    '<rect x="230" y="380" width="360" height="55" rx="8" fill="#6b4f33"/><g stroke="#b54708" stroke-width="16"><path d="M260 390v-90M560 390v-90"/></g><rect x="240" y="290" width="340" height="34" fill="#f59e0b"/><path d="M280 290l30 34M360 290l30 34M440 290l30 34M520 290l30 34" stroke="#fff" stroke-width="16"/>',
  no_ramp: '<rect x="0" y="425" width="800" height="50" fill="#71717a"/><path d="M400 200v170m-40-45 40 45 40-45" stroke="#1d4ed8" stroke-width="18" fill="none"/>',
  broken_pavement:
    '<path d="M260 440 320 380l50 25 60-45 55 40 70-20 20 60z" fill="#52525b"/><path d="M200 400l90 20M560 380l80 25" stroke="#52525b" stroke-width="8"/>',
  pole_sign: '<rect x="390" y="170" width="20" height="270" fill="#52525b"/><rect x="310" y="130" width="180" height="90" rx="10" fill="#0f766e"/>',
  stairs: '<path d="M240 440v-50h110v-50h110v-50h120v150z" fill="#9d174d"/>',
  other: '<rect x="310" y="280" width="180" height="150" rx="14" fill="#374151"/><rect x="295" y="262" width="210" height="28" rx="10" fill="#4b5563"/>',
};

async function drawPhoto(index: number, type: ObstacleType) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
    <rect width="800" height="600" fill="#dbeafe"/><rect y="180" width="800" height="150" fill="#e7e5e4"/>
    <rect y="330" width="800" height="110" fill="#d6d3d1"/><path d="M160 330v110M320 330v110M480 330v110M640 330v110" stroke="#c4c0bc" stroke-width="4"/>
    <rect y="440" width="800" height="16" fill="#a8a29e"/><rect y="456" width="800" height="144" fill="#57534e"/>
    ${SHAPES[type]}
    <rect width="800" height="64" fill="#18181b"/><text x="400" y="43" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#fff" text-anchor="middle">ÖRNEK GÖRSEL, GERÇEK FOTOĞRAF DEĞİL</text>
  </svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 85 }).toFile(path.join(uploadDir, photoName(index)));
}

const sql = postgres(databaseUrl.href, { onnotice: () => {} });
const ids = SAMPLES.map((_, index) => obstacleId(index));

try {
  await sql`delete from obstacles where id = any(${ids}::uuid[])`;
  await sql`delete from users where id like 'demo-%'`;

  if (process.argv.includes("--remove")) {
    await Promise.all(ids.map((_, index) => rm(path.join(uploadDir, photoName(index)), { force: true })));
    console.log("Sample data removed");
  } else {
    await mkdir(uploadDir, { recursive: true });
    for (const id of ["demo-1", ...VOTERS]) {
      await sql`insert into users (id, name, email) values (${id}, 'Örnek Kullanıcı', ${`${id}@example.invalid`})`;
    }

    for (const [index, sample] of SAMPLES.entries()) {
      const { type, lat, lng, note, hoursAgo, stillThere = 0, removed = 0, passability = null, complaints = [] } = sample;
      const { isTemporary } = OBSTACLE_TYPES[type];
      const createdAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
      const isResolved = removed >= VOTERS.length;
      await drawPhoto(index, type);
      await sql`
        insert into obstacles (id, type, note, passability, location, district_id, photo_path, is_temporary, status, expires_at, resolved_at, created_by, created_at)
        select ${obstacleId(index)}, ${type}, ${`Örnek kayıt: ${note}`}, ${passability}, ${`SRID=4326;POINT(${lng} ${lat})`}, d.id, ${photoName(index)},
               ${isTemporary}, ${isResolved ? "resolved" : "active"},
               ${isTemporary ? new Date(createdAt.getTime() + DAY * 60 * 60 * 1000) : null},
               ${isResolved ? new Date() : null}, 'demo-1', ${createdAt}
        from districts d where ST_Covers(d.boundary, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)) limit 1
      `;
      for (const [order, daysAgo] of complaints.entries()) {
        await sql`insert into complaints (obstacle_id, user_id, created_at)
                  values (${obstacleId(index)}, ${VOTERS[order]}, ${new Date(Date.now() - daysAgo * DAY * 60 * 60 * 1000)})`;
      }
      const answer = async (userId: string, isThere: boolean, minutesAgo: number) =>
        sql`insert into confirmations (obstacle_id, user_id, still_there, created_at)
            values (${obstacleId(index)}, ${userId}, ${isThere}, ${new Date(Date.now() - minutesAgo * 60 * 1000)})`;
      for (const [order, userId] of VOTERS.slice(0, stillThere).entries()) await answer(userId, true, 90 + order);
      for (const [order, userId] of VOTERS.slice(0, removed).entries()) await answer(userId, false, 30 + order);
    }
    console.log(`${SAMPLES.length} sample obstacles added`);
  }
} finally {
  await sql.end();
}
