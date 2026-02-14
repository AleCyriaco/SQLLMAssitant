import { create } from 'zustand';

export type RiskFilter = 'ALL' | 'SAFE' | 'WARNING';

export interface FilterState {
  minScore: number;
  riskFilter: RiskFilter;
  schemaFilter: string | null;
  patternFilter: string | null;
  headerLinesBoost: boolean;
  searchQuery: string;

  setMinScore: (v: number) => void;
  setRiskFilter: (v: RiskFilter) => void;
  setSchemaFilter: (v: string | null) => void;
  setPatternFilter: (v: string | null) => void;
  setHeaderLinesBoost: (v: boolean) => void;
  setSearchQuery: (v: string) => void;
  resetFilters: () => void;
}

const DEFAULTS = {
  minScore: 20,
  riskFilter: 'ALL' as RiskFilter,
  schemaFilter: null,
  patternFilter: null,
  headerLinesBoost: false,
  searchQuery: '',
};

export const useFilterStore = create<FilterState>((set) => ({
  ...DEFAULTS,

  setMinScore: (minScore) => set({ minScore }),
  setRiskFilter: (riskFilter) => set({ riskFilter }),
  setSchemaFilter: (schemaFilter) => set({ schemaFilter }),
  setPatternFilter: (patternFilter) => set({ patternFilter }),
  setHeaderLinesBoost: (headerLinesBoost) => set({ headerLinesBoost }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  resetFilters: () => set(DEFAULTS),
}));
