import type { TableMeta, ColumnMeta } from '../engine/types';
import { mockTables } from '../mock/mockData';
import * as sidecarApi from './sidecarApi';

// ---------------------------------------------------------------------------
// Schema scanning orchestrator
// ---------------------------------------------------------------------------

export interface ScanOptions {
  /** If true, return mock data instead of querying the sidecar. */
  useMock?: boolean;
}

/**
 * Scan all tables and columns in the given schema.
 *
 * @param schema  Oracle schema name (e.g. "APPS")
 * @param onProgress  Callback invoked with human-readable progress messages.
 * @param options  Optional flags.
 * @returns  An array of TableMeta, one per table found.
 */
export async function scanSchema(
  schema: string,
  onProgress: (msg: string) => void,
  options: ScanOptions = {},
): Promise<TableMeta[]> {
  // ---- Mock mode ----
  if (options.useMock) {
    onProgress('Loading mock data\u2026');
    // Simulate a short delay so the UI shows progress
    await delay(400);
    onProgress(`Loaded ${mockTables.length} mock tables.`);
    return mockTables;
  }

  // ---- Live mode ----
  onProgress(`Fetching table list for schema ${schema}\u2026`);
  const tableList = await sidecarApi.getTables(schema);
  onProgress(`Found ${tableList.length} tables. Fetching columns\u2026`);

  const results: TableMeta[] = [];

  for (let i = 0; i < tableList.length; i++) {
    const t = tableList[i];
    onProgress(`[${i + 1}/${tableList.length}] ${t.tableName}`);

    let columns: ColumnMeta[] = [];
    try {
      columns = await sidecarApi.getColumns(schema, t.tableName);
    } catch (err) {
      onProgress(`  Warning: failed to fetch columns for ${t.tableName}`);
    }

    results.push({
      schema,
      tableName: t.tableName,
      comments: t.comments,
      columns,
    });
  }

  onProgress(`Scan complete \u2013 ${results.length} tables loaded.`);
  return results;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
