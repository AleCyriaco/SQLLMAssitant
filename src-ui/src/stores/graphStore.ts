import { create } from 'zustand';
import type { JoinCandidate } from '../engine/types';

export interface GraphState {
  joinCandidates: JoinCandidate[];
  selectedNode: string | null;
  selectedEdge: string | null;
  isComputing: boolean;

  setJoinCandidates: (joins: JoinCandidate[]) => void;
  selectNode: (nodeId: string | null) => void;
  selectEdge: (edgeId: string | null) => void;
  clearSelection: () => void;
  setComputing: (v: boolean) => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  joinCandidates: [],
  selectedNode: null,
  selectedEdge: null,
  isComputing: false,

  setJoinCandidates: (joinCandidates) => set({ joinCandidates }),
  selectNode: (selectedNode) => set({ selectedNode, selectedEdge: null }),
  selectEdge: (selectedEdge) => set({ selectedEdge, selectedNode: null }),
  clearSelection: () => set({ selectedNode: null, selectedEdge: null }),
  setComputing: (isComputing) => set({ isComputing }),
}));
