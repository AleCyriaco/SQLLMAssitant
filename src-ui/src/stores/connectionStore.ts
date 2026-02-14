import { create } from 'zustand';
import type { SavedConnection } from '../services/connectionService';
import {
  getConnections,
  saveConnection,
  deleteConnection,
} from '../services/connectionService';

export interface ConnectionState {
  connections: SavedConnection[];
  activeConnection: SavedConnection | null;
  isConnected: boolean;
  isSidecarRunning: boolean;

  loadConnections: () => Promise<void>;
  addConnection: (conn: SavedConnection & { password: string }) => Promise<void>;
  removeConnection: (id: string) => Promise<void>;
  setActive: (conn: SavedConnection | null) => void;
  setConnected: (v: boolean) => void;
  setSidecarStatus: (running: boolean) => void;
}

export const useConnectionStore = create<ConnectionState>((set, get) => ({
  connections: [],
  activeConnection: null,
  isConnected: false,
  isSidecarRunning: false,

  loadConnections: async () => {
    const connections = await getConnections();
    set({ connections });
  },

  addConnection: async (conn) => {
    await saveConnection(conn);
    await get().loadConnections();
  },

  removeConnection: async (id) => {
    await deleteConnection(id);
    const { activeConnection } = get();
    if (activeConnection?.id === id) {
      set({ activeConnection: null, isConnected: false });
    }
    await get().loadConnections();
  },

  setActive: (conn) => set({ activeConnection: conn }),
  setConnected: (isConnected) => set({ isConnected }),
  setSidecarStatus: (isSidecarRunning) => set({ isSidecarRunning }),
}));
