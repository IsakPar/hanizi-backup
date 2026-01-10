/**
 * Mock for expo-sqlite
 *
 * This mock provides an in-memory implementation that stores data,
 * allowing tests to verify cache and database operations.
 */

// In-memory storage: tableName -> rowId -> rowData
type TableData = Map<string, Record<string, unknown>>;
const tables: Map<string, TableData> = new Map();

// Track table schemas for proper querying
const schemas: Map<string, string[]> = new Map();

// Parse CREATE TABLE statements
function parseCreateTable(sql: string): void {
  const matches = sql.matchAll(/CREATE TABLE IF NOT EXISTS\s+(\w+)\s*\(([\s\S]+?)\)/gi);
  for (const match of matches) {
    const tableName = match[1];
    const columnsDef = match[2];

    // Extract column names
    const cols: string[] = [];
    const lines = columnsDef.split(',').map(l => l.trim());
    for (const line of lines) {
      const colMatch = line.match(/^(\w+)\s+(TEXT|INTEGER|REAL|BLOB)/i);
      if (colMatch) {
        cols.push(colMatch[1]);
      }
    }

    schemas.set(tableName, cols);
    if (!tables.has(tableName)) {
      tables.set(tableName, new Map());
    }
  }
}

// Get primary key column for a table (first column)
function getPrimaryKey(tableName: string): string {
  const cols = schemas.get(tableName);
  return cols?.[0] || 'id';
}

// Parse INSERT statement
function executeInsert(sql: string, params: unknown[]): { changes: number } {
  const match = sql.match(/INSERT\s+(?:OR\s+(REPLACE|IGNORE)\s+)?INTO\s+(\w+)\s*\(([^)]+)\)/i);
  if (!match) return { changes: 0 };

  const mode = match[1]?.toUpperCase();
  const tableName = match[2];
  const columns = match[3].split(',').map(c => c.trim());

  const table = tables.get(tableName);
  if (!table) return { changes: 0 };

  const row: Record<string, unknown> = {};
  columns.forEach((col, idx) => {
    row[col] = params[idx];
  });

  // Get primary key value
  const pkColumn = getPrimaryKey(tableName);
  const pkValue = String(row[pkColumn] || row[columns[0]] || Math.random());

  // Handle INSERT OR IGNORE
  if (mode === 'IGNORE' && table.has(pkValue)) {
    return { changes: 0 };
  }

  table.set(pkValue, row);
  return { changes: 1 };
}

// Parse DELETE statement
function executeDelete(sql: string, params: unknown[]): { changes: number } {
  const match = sql.match(/DELETE\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+))?/i);
  if (!match) return { changes: 0 };

  const tableName = match[1];
  const whereClause = match[2];
  const table = tables.get(tableName);
  if (!table) return { changes: 0 };

  if (!whereClause) {
    // DELETE all
    const count = table.size;
    table.clear();
    return { changes: count };
  }

  // Parse WHERE clause
  const conditions = parseWhereClause(whereClause, params);
  let deleted = 0;

  for (const [key, row] of Array.from(table.entries())) {
    if (matchesConditions(row, conditions)) {
      table.delete(key);
      deleted++;
    }
  }

  return { changes: deleted };
}

// Parse WHERE clause conditions
function parseWhereClause(
  clause: string,
  params: unknown[]
): { column: string; op: string; value: unknown }[] {
  const conditions: { column: string; op: string; value: unknown }[] = [];
  let paramIdx = 0;

  // Split by AND
  const parts = clause.split(/\s+AND\s+/i);

  for (const part of parts) {
    const eqMatch = part.match(/(\w+)\s*=\s*\?/i);
    if (eqMatch) {
      conditions.push({ column: eqMatch[1], op: '=', value: params[paramIdx++] });
      continue;
    }

    const inMatch = part.match(/(\w+)\s+IN\s*\(/i);
    if (inMatch) {
      const colName = inMatch[1];
      const numPlaceholders = (part.match(/\?/g) || []).length;
      const values = params.slice(paramIdx, paramIdx + numPlaceholders);
      paramIdx += numPlaceholders;
      conditions.push({ column: colName, op: 'IN', value: values });
    }
  }

  return conditions;
}

// Check if row matches conditions
function matchesConditions(
  row: Record<string, unknown>,
  conditions: { column: string; op: string; value: unknown }[]
): boolean {
  for (const cond of conditions) {
    const rowValue = row[cond.column];

    if (cond.op === '=') {
      if (rowValue !== cond.value) return false;
    } else if (cond.op === 'IN') {
      const values = cond.value as unknown[];
      if (!values.includes(rowValue)) return false;
    }
  }
  return true;
}

// Parse SELECT statement
function executeSelect(sql: string, params: unknown[]): Record<string, unknown>[] {
  const match = sql.match(/FROM\s+(\w+)/i);
  if (!match) return [];

  const tableName = match[1];
  const table = tables.get(tableName);
  if (!table) return [];

  // Handle COUNT(*) queries
  if (sql.toUpperCase().includes('COUNT(*)')) {
    return [{ count: table.size }];
  }

  let results = Array.from(table.values());

  // Handle WHERE
  const whereMatch = sql.match(/WHERE\s+([\s\S]+?)(?:\s+ORDER|\s+LIMIT|\s*$)/i);
  if (whereMatch) {
    const conditions = parseWhereClause(whereMatch[1], params);
    results = results.filter(row => matchesConditions(row, conditions));
  }

  // Handle ORDER BY
  const orderMatch = sql.match(/ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?/i);
  if (orderMatch) {
    const column = orderMatch[1];
    const desc = orderMatch[2]?.toUpperCase() === 'DESC';

    results.sort((a, b) => {
      const va = a[column];
      const vb = b[column];

      if (typeof va === 'number' && typeof vb === 'number') {
        return desc ? vb - va : va - vb;
      }
      return desc
        ? String(vb ?? '').localeCompare(String(va ?? ''))
        : String(va ?? '').localeCompare(String(vb ?? ''));
    });
  }

  return results;
}

// The mock database instance
const mockDb = {
  execAsync: async (sql: string): Promise<void> => {
    parseCreateTable(sql);
  },

  runAsync: async (sql: string, params: unknown[] = []): Promise<{ changes: number }> => {
    const trimmed = sql.trim().toUpperCase();

    if (trimmed.startsWith('INSERT')) {
      return executeInsert(sql, params);
    }
    if (trimmed.startsWith('DELETE')) {
      return executeDelete(sql, params);
    }
    if (trimmed.startsWith('UPDATE')) {
      // For simplicity, updates are not fully implemented
      return { changes: 0 };
    }

    return { changes: 0 };
  },

  getFirstAsync: async <T>(sql: string, params: unknown[] = []): Promise<T | null> => {
    const results = executeSelect(sql, params);
    return results.length > 0 ? (results[0] as T) : null;
  },

  getAllAsync: async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    return executeSelect(sql, params) as T[];
  },

  closeAsync: async (): Promise<void> => {},

  withTransactionAsync: async (fn: () => Promise<void>): Promise<void> => {
    await fn();
  },
};

// Reset all data (call in beforeEach)
export function resetMockDatabase(): void {
  tables.clear();
  schemas.clear();
}

// Export functions
export function openDatabaseSync(): typeof mockDb {
  return mockDb;
}

export async function openDatabaseAsync(): Promise<typeof mockDb> {
  return mockDb;
}

export const SQLiteDatabase = class {
  execAsync = mockDb.execAsync;
  runAsync = mockDb.runAsync;
  getFirstAsync = mockDb.getFirstAsync;
  getAllAsync = mockDb.getAllAsync;
  closeAsync = mockDb.closeAsync;
  withTransactionAsync = mockDb.withTransactionAsync;
};

export default {
  openDatabaseSync,
  openDatabaseAsync,
  SQLiteDatabase,
  resetMockDatabase,
};
