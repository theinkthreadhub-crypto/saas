import console from "node:console";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";

const migrationsFolder = (dialect) => fileURLToPath(new URL(`../migrations/${dialect}/`, import.meta.url));

function applySQLiteMigrations(db) {
  const migrations = readMigrationFiles({ migrationsFolder: migrationsFolder("sqlite") });
  // Table rebuilds must temporarily allow forward references inside the migration transaction.
  db.exec("PRAGMA foreign_keys = OFF");
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(
      "CREATE TABLE IF NOT EXISTS __drizzle_migrations (created_at INTEGER PRIMARY KEY, hash TEXT NOT NULL)",
    );
    const latest = db.prepare("SELECT max(created_at) AS created_at FROM __drizzle_migrations").get();
    const insert = db.prepare("INSERT INTO __drizzle_migrations (created_at, hash) VALUES (?, ?)");
    for (const migration of migrations) {
      if (latest.created_at !== null && migration.folderMillis <= latest.created_at) continue;
      for (const statement of migration.sql) db.exec(statement);
      insert.run(migration.folderMillis, migration.hash);
    }
    if (db.prepare("PRAGMA foreign_key_check").get()) {
      throw new Error("SQLite migration would leave invalid foreign keys.");
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}

async function migrateSQLite(path) {
  if (!path) throw new Error("Set SQLITE_PATH to the database file path.");
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA synchronous = FULL");
    const checks = db.prepare("PRAGMA quick_check").all();
    if (checks.length !== 1 || checks[0].quick_check !== "ok") {
      throw new Error("SQLite integrity check failed.");
    }
    applySQLiteMigrations(db);
  } finally {
    db.close();
  }
}

async function migratePostgres(url) {
  if (!url) throw new Error("Set DATABASE_URL to the PostgreSQL connection URL.");
  const { default: postgres } = await import("postgres");
  const migrations = readMigrationFiles({ migrationsFolder: migrationsFolder("postgres") });
  const client = postgres(url, { max: 1 });
  try {
    await client.begin(async (connection) => {
      await connection`SELECT pg_advisory_xact_lock(24067, 1)`;
      await connection`CREATE SCHEMA IF NOT EXISTS drizzle`;
      await connection`
        CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
          id SERIAL PRIMARY KEY,
          hash TEXT NOT NULL,
          created_at BIGINT NOT NULL
        )
      `;
      const [latest] = await connection`
        SELECT max(created_at) AS created_at FROM drizzle.__drizzle_migrations
      `;
      for (const migration of migrations) {
        if (latest.created_at !== null && migration.folderMillis <= Number(latest.created_at)) {
          continue;
        }
        for (const statement of migration.sql) await connection.unsafe(statement);
        await connection`
          INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
          VALUES (${migration.hash}, ${migration.folderMillis})
        `;
      }
    });
  } finally {
    await client.end();
  }
}

const [, , dialect] = process.argv;
try {
  if (dialect === "sqlite") await migrateSQLite(process.env.SQLITE_PATH);
  else if (dialect === "postgres") await migratePostgres(process.env.DATABASE_URL);
  else throw new Error("Choose a migration dialect: sqlite or postgres.");
  console.log(`Applied ${dialect} migrations.`);
} catch (error) {
  console.error("Database migration failed.", error instanceof Error ? error.message : "");
  process.exitCode = 1;
}
