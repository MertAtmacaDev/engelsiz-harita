// Makes an existing user an admin. The user must have signed in once before.
//
// Usage: npm run db:set-admin -- name@example.com

import postgres from "postgres";

const email = process.argv[2];
if (!email) {
  console.error("Usage: npm run db:set-admin -- name@example.com");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });
try {
  const updated = await sql`update users set role = 'admin' where email = ${email} returning id`;
  console.log(updated.length > 0 ? "The user is now an admin" : "No user with this email, sign in once first");
} finally {
  await sql.end();
}
