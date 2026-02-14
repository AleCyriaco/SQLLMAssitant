import React, { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Background,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import TableNode from '../graph/TableNode';
import JoinEdge from '../graph/JoinEdge';
import GraphControls, { type LayoutDirection } from '../graph/GraphControls';
import { useMetadataStore } from '../../stores/metadataStore';
import { useGraphStore } from '../../stores/graphStore';
import { useFilterStore } from '../../stores/filterStore';
import { useGraph } from '../../hooks/useGraph';
import { useThemeStore } from '../../stores/themeStore';

// Custom node / edge type registrations
const nodeTypes = { tableNode: TableNode };
const edgeTypes = { joinEdge: JoinEdge };

const GraphCanvasInner: React.FC = () => {
  const { tables } = useMetadataStore();
  const { joinCandidates, selectNode, selectEdge } = useGraphStore();
  const filters = useFilterStore();
  const { fitView } = useReactFlow();
  const { theme } = useThemeStore();

  const [direction, setDirection] = useState<LayoutDirection>('LR');
  const [topN, setTopN] = useState(50);

  const { nodes, edges, onNodesChange, onEdgesChange } = useGraph(
    tables,
    joinCandidates,
    filters,
    direction,
    topN,
  );

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id);
    },
    [selectNode],
  );

  const handleEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      selectEdge(edge.id);
    },
    [selectEdge],
  );

  const handlePaneClick = useCallback(() => {
    selectNode(null);
    selectEdge(null);
  }, [selectNode, selectEdge]);

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.2, duration: 300 });
  }, [fitView]);

  const isDark = theme === 'dark';
  const bgDotColor = isDark ? '#272a3e' : '#d1d4de';
  const minimapMaskColor = isDark ? 'rgba(15,17,23,0.7)' : 'rgba(248,249,251,0.7)';
  const minimapBg = isDark ? '#161822' : '#f0f1f5';

  return (
    <div className="relative flex-1 h-full bg-surface-0">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={handleNodeClick}
        onEdgeClick={handleEdgeClick}
        onPaneClick={handlePaneClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: 'joinEdge' }}
      >
        <Background color={bgDotColor} gap={24} size={1} />
        <MiniMap
          nodeColor={() => '#6c63ff'}
          maskColor={minimapMaskColor}
          style={{ backgroundColor: minimapBg }}
        />
      </ReactFlow>

      {/* Floating controls */}
      <div className="absolute top-3 left-3 z-10">
        <GraphControls
          direction={direction}
          onDirectionChange={setDirection}
          topN={topN}
          onTopNChange={setTopN}
          onFitView={handleFitView}
        />
      </div>

      {/* Empty state */}
      {nodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-sm text-muted">No tables or joins to display.</p>
            <p className="text-xs text-muted mt-1">Scan a schema to populate the graph.</p>
          </div>
        </div>
      )}
    </div>
  );
};

const GraphCanvas: React.FC = () => {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner />
    </ReactFlowProvider>
  );
};

export default GraphCanvas;
