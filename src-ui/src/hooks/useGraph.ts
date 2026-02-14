import { useMemo, useCallback } from 'react';
import {
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react';
import dagre from 'dagre';
import type { TableMeta, JoinCandidate } from '../engine/types';
import type { FilterState } from '../stores/filterStore';
import type { LayoutDirection } from '../components/graph/GraphControls';
import type { TableNodeData } from '../components/graph/TableNode';
import type { JoinEdgeData } from '../components/graph/JoinEdge';

// ---------------------------------------------------------------------------
// Dagre layout helper
// ---------------------------------------------------------------------------

function applyDagreLayout(
  nodes: Node[],
  edges: Edge[],
  direction: LayoutDirection,
): Node[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 100 });

  for (const node of nodes) {
    g.setNode(node.id, { width: 200, height: 80 });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: { x: pos.x - 100, y: pos.y - 40 },
    };
  });
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useGraph(
  tables: TableMeta[],
  joinCandidates: JoinCandidate[],
  filters: FilterState,
  direction: LayoutDirection,
  topN: number,
) {
  // 1. Filter join candidates
  const filteredJoins = useMemo(() => {
    let joins = [...joinCandidates];

    // Min score
    joins = joins.filter((j) => j.overallScorePercent >= filters.minScore);

    // Risk filter
    if (filters.riskFilter === 'SAFE') {
      joins = joins.filter((j) => j.riskBadge === 'SAFE');
    } else if (filters.riskFilter === 'WARNING') {
      joins = joins.filter((j) => j.riskBadge === 'SAFE' || j.riskBadge === 'WARNING');
    }

    // Schema filter
    if (filters.schemaFilter) {
      const sf = filters.schemaFilter;
      joins = joins.filter((j) => j.schemaA === sf || j.schemaB === sf);
    }

    // Pattern filter
    if (filters.patternFilter) {
      const pat = filters.patternFilter.toLowerCase();
      joins = joins.filter(
        (j) =>
          j.tableA.toLowerCase().includes(pat) ||
          j.tableB.toLowerCase().includes(pat) ||
          j.columnA.toLowerCase().includes(pat) ||
          j.columnB.toLowerCase().includes(pat),
      );
    }

    // Header/lines boost: sort those to the top
    if (filters.headerLinesBoost) {
      joins.sort((a, b) => {
        const aBoost = isHeaderLines(a) ? 1 : 0;
        const bBoost = isHeaderLines(b) ? 1 : 0;
        if (aBoost !== bBoost) return bBoost - aBoost;
        return b.overallScorePercent - a.overallScorePercent;
      });
    } else {
      joins.sort((a, b) => b.overallScorePercent - a.overallScorePercent);
    }

    // Top N
    return joins.slice(0, topN);
  }, [joinCandidates, filters, topN]);

  // 2. Determine which tables appear in filtered joins
  const involvedTables = useMemo(() => {
    const set = new Set<string>();
    for (const j of filteredJoins) {
      set.add(`${j.schemaA}.${j.tableA}`);
      set.add(`${j.schemaB}.${j.tableB}`);
    }
    return set;
  }, [filteredJoins]);

  // 3. Build raw nodes / edges
  const { rawNodes, rawEdges } = useMemo(() => {
    const nodeMap = new Map<string, Node>();

    // Create nodes for tables that are part of filtered joins
    for (const t of tables) {
      const key = `${t.schema}.${t.tableName}`;
      if (!involvedTables.has(key)) continue;

      nodeMap.set(key, {
        id: key,
        type: 'tableNode',
        position: { x: 0, y: 0 },
        data: {
          schema: t.schema,
          tableName: t.tableName,
          columnCount: t.columns.length,
          hasJoins: true,
          comments: t.comments,
        } satisfies TableNodeData,
      });
    }

    // Also add placeholder nodes for tables referenced in joins but not in our table list
    for (const key of involvedTables) {
      if (!nodeMap.has(key)) {
        const [schema, tableName] = key.split('.');
        nodeMap.set(key, {
          id: key,
          type: 'tableNode',
          position: { x: 0, y: 0 },
          data: {
            schema,
            tableName,
            columnCount: 0,
            hasJoins: true,
            comments: null,
          } satisfies TableNodeData,
        });
      }
    }

    const edges: Edge[] = filteredJoins.map((j) => ({
      id: `${j.schemaA}.${j.tableA}.${j.columnA}--${j.schemaB}.${j.tableB}.${j.columnB}`,
      source: `${j.schemaA}.${j.tableA}`,
      target: `${j.schemaB}.${j.tableB}`,
      type: 'joinEdge',
      data: {
        overallScore: j.overallScorePercent,
        riskBadge: j.riskBadge,
        columnA: j.columnA,
        columnB: j.columnB,
      } satisfies JoinEdgeData,
    }));

    return { rawNodes: Array.from(nodeMap.values()), rawEdges: edges };
  }, [tables, filteredJoins, involvedTables]);

  // 4. Apply layout
  const laidOutNodes = useMemo(
    () => applyDagreLayout(rawNodes, rawEdges, direction),
    [rawNodes, rawEdges, direction],
  );

  // 5. React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(laidOutNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(rawEdges);

  // Keep in sync when inputs change
  useMemo(() => {
    setNodes(laidOutNodes);
    setEdges(rawEdges);
  }, [laidOutNodes, rawEdges, setNodes, setEdges]);

  return { nodes, edges, onNodesChange, onEdgesChange };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isHeaderLines(j: JoinCandidate): boolean {
  const a = j.tableA.toUpperCase();
  const b = j.tableB.toUpperCase();
  return (
    (a.endsWith('_HEADERS') && b.endsWith('_LINES')) ||
    (b.endsWith('_HEADERS') && a.endsWith('_LINES'))
  );
}
