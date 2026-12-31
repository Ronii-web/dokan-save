import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from 'sql.js';
import { SCHEMA_SQL } from './schema';
import { loadPersistedDbBytes, savePersistedDbBytes } from './persistence';

let sqlStaticPromise: Promise<SqlJsStatic> | null = null;

async function getSqlStatic(): Promise<SqlJsStatic> {
  if (!sqlStaticPromise) {
    const isTestOrNode =
      typeof process !== 'undefined' &&
      Boolean(process.versions?.node) &&
      (typeof window === 'undefined' || process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST));

    if (isTestOrNode) {
      sqlStaticPromise = initSqlJs();
    } else {
      sqlStaticPromise = initSqlJs({
        locateFile: () => './sql-wasm.wasm',
      });
    }
  }
  return sqlStaticPromise;
}

export class SqliteEngine {
  private SQL: SqlJsStatic;
  private db: Database;
  private persistEnabled: boolean;
  private inTransaction = false;

  private constructor(SQL: SqlJsStatic, db: Database, persistEnabled: boolean) {
    this.SQL = SQL;
    this.db = db;
    this.persistEnabled = persistEnabled;
    this.db.run('PRAGMA foreign_keys = ON;');
    this.db.exec(SCHEMA_SQL);
  }

  static async create(options?: {
    initialBytes?: Uint8Array | null;
    persist?: boolean;
  }): Promise<SqliteEngine> {
    const SQL = await getSqlStatic();
    const persist = options?.persist ?? true;
    const loadedBytes =
      options?.initialBytes !== undefined
        ? options.initialBytes
        : persist
          ? await loadPersistedDbBytes()
          : null;

    const db =
      loadedBytes && loadedBytes.byteLength > 0
        ? new SQL.Database(new Uint8Array(loadedBytes))
        : new SQL.Database();

    return new SqliteEngine(SQL, db, persist);
  }

  queryAll<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): T[] {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  queryOne<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): T | null {
    const rows = this.queryAll<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  run(sql: string, params: SqlValue[] = []): void {
    this.db.run(sql, params);
    if (!this.inTransaction && this.persistEnabled) {
      void this.persistNow();
    }
  }

  exec(sql: string): void {
    this.db.exec(sql);
    if (!this.inTransaction && this.persistEnabled) {
      void this.persistNow();
    }
  }

  transaction<T>(fn: () => T): T {
    if (this.inTransaction) {
      return fn();
    }
    this.inTransaction = true;
    this.db.run('BEGIN TRANSACTION;');
    try {
      const result = fn();
      this.db.run('COMMIT;');
      this.inTransaction = false;
      if (this.persistEnabled) {
        void this.persistNow();
      }
      return result;
    } catch (err) {
      try {
        this.db.run('ROLLBACK;');
      } catch {
        // ignore rollback errors if connection already reset
      }
      this.inTransaction = false;
      throw err;
    }
  }

  exportBytes(): Uint8Array {
    return this.db.export();
  }

  async persistNow(): Promise<void> {
    if (!this.persistEnabled) return;
    await savePersistedDbBytes(this.exportBytes());
  }

  verifyIntegrity(bytes: Uint8Array): boolean {
    let tempDb: Database | null = null;
    try {
      tempDb = new this.SQL.Database(new Uint8Array(bytes));
      const res = tempDb.exec('PRAGMA integrity_check;');
      const value = res?.[0]?.values?.[0]?.[0];
      return value === 'ok';
    } catch {
      return false;
    } finally {
      tempDb?.close();
    }
  }

  async replaceDatabase(bytes: Uint8Array): Promise<void> {
    if (!this.verifyIntegrity(bytes)) {
      throw new Error('Backup database failed SQLite integrity check.');
    }
    const nextDb = new this.SQL.Database(new Uint8Array(bytes));
    nextDb.run('PRAGMA foreign_keys = ON;');
    nextDb.exec(SCHEMA_SQL);
    this.db.close();
    this.db = nextDb;
    if (this.persistEnabled) {
      await this.persistNow();
    }
  }

  async resetDatabase(): Promise<void> {
    const nextDb = new this.SQL.Database();
    nextDb.run('PRAGMA foreign_keys = ON;');
    nextDb.exec(SCHEMA_SQL);
    this.db.close();
    this.db = nextDb;
    if (this.persistEnabled) {
      await this.persistNow();
    }
  }

  close(): void {
    this.db.close();
  }
}
