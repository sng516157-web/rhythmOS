const fs = require("fs");
const { neon } = require("@neondatabase/serverless");

const envPath = process.argv[2] || ".env.production.local";

function loadEnv(path) {
  const out = {};
  for (const line of fs.readFileSync(path, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    let v = line.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[line.slice(0, i).trim()] = v;
  }
  return out;
}

async function main() {
  const env = loadEnv(envPath);
  const url = env.DATABASE_URL || env.POSTGRES_URL;
  if (!url) {
    console.error("No DATABASE_URL or POSTGRES_URL in", envPath);
    process.exit(1);
  }
  console.log(
    "Using",
    env.DATABASE_URL ? "DATABASE_URL" : "POSTGRES_URL",
    "len",
    url.length,
  );

  const sql = neon(url);
  await sql`
    CREATE TABLE IF NOT EXISTS waitlist_signups (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      email text NOT NULL UNIQUE,
      source text NOT NULL DEFAULT 'welcome',
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  const rows = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'waitlist_signups'
    ORDER BY ordinal_position
  `;
  console.log(
    "waitlist_signups ready:",
    rows.map((r) => r.column_name).join(", "),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
