import type { TableMeta, JoinCandidate } from '../engine/types';

// ---------------------------------------------------------------------------
// SQLite cache via Tauri invoke.
// In browser dev mode we fall back to localStorage.
// ---------------------------------------------------------------------------

let invoke: ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>) | null = null;

async function getInvoke() {
  if (invoke) return invoke;
  try {
    const mod = await import('@tauri-apps/api/core');
    invoke = mod.invoke;
    return invoke;
  } catch {
    return null;
  }
}

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI__' in window;
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export async function saveTables(connectionId: string, tables: TableMeta[]): Promise<void> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    await fn('cache_save_tables', { connectionId, tables });
    return;
  }
  try {
    localStorage.setItem(`sqllm_cache_tables_${connectionId}`, JSON.stringify(tables));
  } catch {
    // Quota exceeded or similar - silently ignore in dev mode.
  }
}

export async function loadTables(connectionId: string): Promise<TableMeta[] | null> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    const result = await fn('cache_load_tables', { connectionId });
    return result as TableMeta[] | null;
  }
  try {
    const raw = localStorage.getItem(`sqllm_cache_tables_${connectionId}`);
    return raw ? (JSON.parse(raw) as TableMeta[]) : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Joins
// ---------------------------------------------------------------------------

export async function saveJoins(connectionId: string, joins: JoinCandidate[]): Promise<void> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    await fn('cache_save_joins', { connectionId, joins });
    return;
  }
  try {
    localStorage.setItem(`sqllm_cache_joins_${connectionId}`, JSON.stringify(joins));
  } catch {
    // Silently ignore in dev mode.
  }
}

export async function loadJoins(connectionId: string): Promise<JoinCandidate[] | null> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    const result = await fn('cache_load_joins', { connectionId });
    return result as JoinCandidate[] | null;
  }
  try {
    const raw = localStorage.getItem(`sqllm_cache_joins_${connectionId}`);
    return raw ? (JSON.parse(raw) as JoinCandidate[]) : null;
  } catch {
    return null;
  }
}
