// ---------------------------------------------------------------------------
// Connection CRUD via Tauri invoke commands.
// Falls back gracefully when running in browser dev mode.
// ---------------------------------------------------------------------------

export interface SavedConnection {
  id: string;
  name: string;
  host: string;
  port: number;
  serviceName: string;
  username: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let invoke: ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>) | null = null;

async function getInvoke() {
  if (invoke) return invoke;
  try {
    const mod = await import('@tauri-apps/api/core');
    invoke = mod.invoke;
    return invoke;
  } catch {
    // Not running inside Tauri - return null so callers can fall back.
    return null;
  }
}

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI__' in window;
}

// Local-storage fallback key
const LS_KEY = 'sqllm_connections';

function readLocalStorage(): SavedConnection[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as SavedConnection[]) : [];
  } catch {
    return [];
  }
}

function writeLocalStorage(conns: SavedConnection[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(conns));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function saveConnection(
  conn: SavedConnection & { password: string },
): Promise<void> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    await fn('save_connection', { connection: conn });
    return;
  }
  // Fallback: localStorage (password stored in plain text - dev only)
  const existing = readLocalStorage();
  const idx = existing.findIndex((c) => c.id === conn.id);
  const { password: _pw, ...meta } = conn;
  if (idx >= 0) {
    existing[idx] = meta;
  } else {
    existing.push(meta);
  }
  writeLocalStorage(existing);
  // Store password separately so getConnectionPassword works
  localStorage.setItem(`sqllm_pw_${conn.id}`, conn.password);
}

export async function getConnections(): Promise<SavedConnection[]> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    return (await fn('get_connections')) as SavedConnection[];
  }
  return readLocalStorage();
}

export async function deleteConnection(id: string): Promise<void> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    await fn('delete_connection', { id });
    return;
  }
  const existing = readLocalStorage().filter((c) => c.id !== id);
  writeLocalStorage(existing);
  localStorage.removeItem(`sqllm_pw_${id}`);
}

export async function getConnectionPassword(id: string): Promise<string> {
  const fn = await getInvoke();
  if (fn && isTauri()) {
    return (await fn('get_connection_password', { id })) as string;
  }
  return localStorage.getItem(`sqllm_pw_${id}`) ?? '';
}
