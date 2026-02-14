import { SIDECAR_BASE_URL } from '../lib/constants';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ConnectionConfig {
  host: string;
  port: number;
  serviceName: string;
  username: string;
  password: string;
}

export interface SampleMatchParams {
  schemaA: string;
  tableA: string;
  columnA: string;
  schemaB: string;
  tableB: string;
  columnB: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DEFAULT_TIMEOUT = 30_000;

async function request<T>(
  path: string,
  options: RequestInit = {},
  timeout = DEFAULT_TIMEOUT,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(`${SIDECAR_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> | undefined),
      },
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Sidecar error ${res.status}: ${body || res.statusText}`);
    }

    return (await res.json()) as T;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Sidecar request timed out after ${timeout}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

/** Test an Oracle connection through the sidecar. */
export async function testConnection(config: ConnectionConfig): Promise<{ ok: boolean; message: string }> {
  return request('/api/connection/test', {
    method: 'POST',
    body: JSON.stringify(config),
  });
}

/** List available schemas. */
export async function getSchemas(): Promise<string[]> {
  return request('/api/metadata/schemas');
}

/** List tables in a schema. */
export async function getTables(schema: string): Promise<{ tableName: string; comments: string | null }[]> {
  return request(`/api/metadata/tables?schema=${encodeURIComponent(schema)}`);
}

/** Get column metadata for a table. */
export async function getColumns(
  schema: string,
  table: string,
): Promise<import('../engine/types').ColumnMeta[]> {
  return request(`/api/metadata/columns?schema=${encodeURIComponent(schema)}&table=${encodeURIComponent(table)}`);
}

/** Run a sample-based match between two columns. */
export async function sampleMatch(
  params: SampleMatchParams,
): Promise<import('../engine/types').SampleMatchResult> {
  return request('/api/join/sample-match', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

/** Health check endpoint. */
export async function healthCheck(): Promise<{ status: string }> {
  return request('/api/health', {}, 5_000);
}
