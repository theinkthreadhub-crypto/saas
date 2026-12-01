# Core database

Import `@setupro/db/sqlite` for the local SQLite tables and `@setupro/db/postgres` for the cloud PostgreSQL tables. Create UUID v7 IDs in the application before inserting a row. Timestamps default to the insert time. Write operations set `updated_at` when editing a row.

Create a tenant with `tenant_id = id` and a null `company_id`. Each company uses its own ID as `company_id` and references its tenant. Company records refer back to that scope. Outlet-scoped devices and vouchers also enforce outlet consistency on their references.

SQLite stores money as integer paise and PostgreSQL stores exact decimal rupees as `NUMERIC(14,2)`. Exchange PostgreSQL money as decimal strings. SQLite stores quantities as decimal text and pack attributes as JSON text. PostgreSQL uses `NUMERIC` and `JSONB` for those fields.

From the repository root, apply committed migrations:

```sh
SQLITE_PATH=/absolute/path/to/local.sqlite pnpm db:migrate sqlite
DATABASE_URL="$LOCAL_POSTGRES_URL" pnpm db:migrate postgres
```

Use Node 22.13 or newer for the SQLite CLI. Back up an existing SQLite database before applying new migrations. Application-owned SQLite connections should enable foreign keys, WAL and full synchronization.

After changing both dialect schemas, run `pnpm --filter @setupro/db generate` and commit both migration directories along with the schema changes. Run `pnpm test` to validate the migrations against SQLite and embedded PostgreSQL.

PostgreSQL tenant roles and row-level security policies are part of the API/auth work in Phase 3. Use a local or otherwise isolated database for development.
