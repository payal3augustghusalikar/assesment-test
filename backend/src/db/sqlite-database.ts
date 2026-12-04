import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";
import type { Database as SqliteConnection } from "better-sqlite3";

const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

export class SqliteDatabase {
  public readonly connection: SqliteConnection;

  constructor(databasePath = process.env.DATABASE_PATH ?? "./data/onboarding.sqlite") {
    const resolvedPath = databasePath === ":memory:" ? databasePath : resolve(databasePath);
    if (resolvedPath !== ":memory:") {
      mkdirSync(dirname(resolvedPath), { recursive: true });
    }

    this.connection = new Database(resolvedPath);
    this.connection.pragma("foreign_keys = ON");
    this.connection.pragma("journal_mode = WAL");
    this.connection.exec(schema);
  }

  close(): void {
    this.connection.close();
  }
}
