import { create } from 'zustand';
import type { TableMeta } from '../engine/types';

export interface MetadataState {
  tables: TableMeta[];
  isScanning: boolean;
  scanProgress: string;
  selectedSchema: string;

  setTables: (tables: TableMeta[]) => void;
  startScan: () => void;
  stopScan: () => void;
  setScanProgress: (msg: string) => void;
  setSelectedSchema: (schema: string) => void;
}

export const useMetadataStore = create<MetadataState>((set) => ({
  tables: [],
  isScanning: false,
  scanProgress: '',
  selectedSchema: 'APPS',

  setTables: (tables) => set({ tables }),
  startScan: () => set({ isScanning: true, scanProgress: '' }),
  stopScan: () => set({ isScanning: false }),
  setScanProgress: (scanProgress) => set({ scanProgress }),
  setSelectedSchema: (selectedSchema) => set({ selectedSchema }),
}));
