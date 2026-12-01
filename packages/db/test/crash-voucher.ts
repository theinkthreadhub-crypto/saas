import { createRequire } from "node:module";
import { createVoucherEngine, type Sale } from "@setupro/core";
import { createSQLiteVoucherStore } from "../src/sqlite-vouchers.js";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const [, , path, input] = process.argv;
if (!path || !input) throw new Error("Missing crash fixture arguments.");

const db = new DatabaseSync(path);
db.function("abort_writer", () => {
  // Kill the writer after it has written the outbox row, before it can commit or run rollback.
  process.kill(process.pid, "SIGKILL");
});
db.exec("CREATE TEMP TRIGGER crash_writer AFTER INSERT ON outbox BEGIN SELECT abort_writer(); END");
createVoucherEngine(createSQLiteVoucherStore(db)).postSale(JSON.parse(input) as Sale);
throw new Error("Writer unexpectedly reached the end of the fixture.");
