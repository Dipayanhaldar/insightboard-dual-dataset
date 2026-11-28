// Install once in the repository root: npm install @xyflow/react
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Controls, MiniMap,
  Handle, Position, useEdgesState, useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_NODES = 2500;
const MAX_DEPTH = 60;
const X_GAP = 300;
const Y_GAP = 124;
const NODE_HEIGHT = 88;

const EXAMPLE_JSON = {
  project: 'InsightBoard VDB',
  version: '3.0.1',
  datasets: [
    { name: 'Shopping Mall & Retail', source: 'local JSON', metrics: { revenue: 125000, footfall: 8400, conversionRate: 0.18 } },
    { name: 'Hyderabad Metro', source: 'station reference', corridors: ['Red Line', 'Blue Line', 'Green Line'] },
  ],
  settings: { offlineReady: true, visualizer: { enabled: true, theme: 'dark' } },
};

function buildJsonGraph(rootValue) {
  const nodes = [];
  const edges = [];
  let nextLeafY = 0;
  let nodeCount = 0;

  const describe = (value) => {
    if (Array.isArray(value)) return { kind: 'array', summary: value.length + (value.length === 1 ? ' item' : ' items') };
    if (value !== null && typeof value === 'object') {
      const count = Object.keys(value).length;
      return { kind: 'object', summary: count + (count === 1 ? ' property' : ' properties') };
    }
    const preview = value === null ? 'null' : typeof value === 'string'
      ? (value.length > 54 ? '"' + value.slice(0, 51) + '…"' : '"' + value + '"')
      : String(value);
    return { kind: value === null ? 'null' : typeof value, summary: preview };
  };

  function visit(value, key, path, depth, parentId) {
    if (depth > MAX_DEPTH) throw new Error('JSON nesting exceeds the safe limit of ' + MAX_DEPTH + ' levels.');
    nodeCount += 1;
    if (nodeCount > MAX_NODES) throw new Error('JSON contains more than ' + MAX_NODES + ' visual nodes. Split the data into smaller files.');
    const id = path || 'root';
    const info = describe(value);
    const entries = Array.isArray(value)
      ? value.map((child, index) => [String(index), child])
      : value !== null && typeof value === 'object' ? Object.entries(value) : [];
    const childResults = [];
    entries.forEach(([childKey, childValue]) => {
      const safeKey = String(childKey).replace(/~/g, '~0').replace(/\//g, '~1');
      const childPath = path + '/' + safeKey;
      childResults.push(visit(childValue, childKey, childPath, depth + 1, id));
    });

    const centerY = childResults.length
      ? (childResults[0].centerY + childResults[childResults.length - 1].centerY) / 2
      : nextLeafY;
    if (!childResults.length) nextLeafY += Y_GAP;

    nodes.push({
      id,
      type: 'jsonNode',
      position: { x: depth * X_GAP, y: centerY - NODE_HEIGHT / 2 },
      data: { label: depth === 0 ? 'root' : key, kind: info.kind, summary: info.summary, depth, isRoot: depth === 0 },
      draggable: true,
    });
    if (parentId) edges.push({
      id: parentId + '->' + id, source: parentId, target: id, type: 'smoothstep',
      style: { stroke: '#64748b', strokeWidth: 1.6 },
    });
    return { centerY };
  }

  visit(rootValue, 'root', '', 0, null);
  return { nodes: nodes.reverse(), edges, depth: nodes.reduce((max, node) => Math.max(max, node.data.depth), 0) };
}

const JsonNode = memo(function JsonNode({ data }) {
  return (
    <div className={'jv-node jv-kind-' + data.kind + (data.isRoot ? ' jv-root-node' : '')}>
      <Handle type="target" position={Position.Left} className="jv-handle" />
      <div className="jv-node-top">
        <span className="jv-node-key" title={data.label}>{data.label}</span>
        <span className="jv-node-depth">L{data.depth}</span>
      </div>
      <div className="jv-node-bottom">
        <span className="jv-kind-label">{data.kind}</span>
        <span className="jv-node-summary" title={data.summary}>{data.summary}</span>
      </div>
      <Handle type="source" position={Position.Right} className="jv-handle" />
    </div>
  );
});
const nodeTypes = { jsonNode: JsonNode };

function JsonVisualizerCanvas() {
  const [sourceText, setSourceText] = useState(() => JSON.stringify(EXAMPLE_JSON, null, 2));
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [stats, setStats] = useState({ count: 0, depth: 0 });
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('Example JSON');
  const [revision, setRevision] = useState(0);
  const fileInputRef = useRef(null);

  const parseAndRender = useCallback((text, nextFileName) => {
    try {
      const parsed = JSON.parse(text);
      const graph = buildJsonGraph(parsed);
      setNodes(graph.nodes);
      setEdges(graph.edges);
      setStats({ count: graph.nodes.length, depth: graph.depth });
      setError('');
      if (nextFileName) setFileName(nextFileName);
      setRevision((value) => value + 1);
      return true;
    } catch (parseError) {
      setError(parseError instanceof SyntaxError ? 'Invalid JSON: ' + parseError.message : parseError.message);
      return false;
    }
  }, [setEdges, setNodes]);

  useEffect(() => { parseAndRender(sourceText, 'Example JSON'); }, []);

  const handleTextChange = (event) => {
    const nextText = event.target.value;
    setSourceText(nextText);
    parseAndRender(nextText);
  };

  const handleFile = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setError('Choose a .json file.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('File is larger than 5 MB. Choose a smaller JSON file.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setSourceText(text);
      parseAndRender(text, file.name);
    };
    reader.onerror = () => setError('The selected file could not be read on this device.');
    reader.readAsText(file);
    event.target.value = '';
  };

  const loadExample = () => {
    const text = JSON.stringify(EXAMPLE_JSON, null, 2);
    setSourceText(text);
    parseAndRender(text, 'Example JSON');
  };
  const clearInput = () => {
    setSourceText('');
    setNodes([]);
    setEdges([]);
    setStats({ count: 0, depth: 0 });
    setError('');
    setFileName('No file loaded');
  };
  const miniMapColor = useCallback((node) => ({
    object: '#60a5fa', array: '#a78bfa', string: '#34d399',
    number: '#fbbf24', boolean: '#fb7185',
  }[node.data?.kind] || '#94a3b8'), []);
  const graphEmpty = nodes.length === 0;

  return (
    <section className="json-visualizer" aria-label="JSON visualizer">
      <style>{\`
        .json-visualizer{--jv-bg:#080f1d;--jv-panel:#101b2d;--jv-border:#26364e;--jv-text:#e5edf8;--jv-muted:#8fa2bc;color:var(--jv-text);background:var(--jv-bg);border:1px solid var(--jv-border);border-radius:18px;overflow:hidden;font-family:Inter,ui-sans-serif,system-ui,sans-serif;min-width:0}
        .jv-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px;border-bottom:1px solid var(--jv-border);background:linear-gradient(120deg,#14243a,#0d1728)}
        .jv-heading{display:flex;align-items:center;gap:12px}.jv-mark{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:#1e3a5f;color:#93c5fd;font-size:18px;font-weight:800}.jv-heading h2{margin:0;font-size:17px}.jv-heading p{margin:3px 0 0;color:var(--jv-muted);font-size:12px}
        .jv-stats{display:flex;gap:8px;flex-wrap:wrap}.jv-stat{background:#0a1424;border:1px solid var(--jv-border);border-radius:10px;padding:7px 11px;min-width:88px}.jv-stat strong{display:block;font-size:17px;font-variant-numeric:tabular-nums}.jv-stat span{display:block;color:var(--jv-muted);font-size:10px;text-transform:uppercase;letter-spacing:.08em}
        .jv-workspace{display:grid;grid-template-columns:minmax(270px,350px) minmax(0,1fr);min-height:620px}.jv-editor{padding:16px;border-right:1px solid var(--jv-border);background:#0c1626;display:flex;flex-direction:column;gap:12px;min-width:0}.jv-editor-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.jv-editor-head strong{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#bdcbe0}.jv-file-name{font-size:11px;color:var(--jv-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:150px}
        .jv-actions{display:flex;gap:8px;flex-wrap:wrap}.jv-btn{border:1px solid #344963;background:#17263b;color:#dbeafe;border-radius:9px;padding:8px 11px;font-size:12px;font-weight:650;cursor:pointer}.jv-btn:hover{background:#203854}.jv-btn-primary{background:#2563eb;border-color:#3b82f6;color:white}.jv-btn-primary:hover{background:#1d4ed8}.jv-btn:focus-visible,.jv-textarea:focus-visible{outline:2px solid #60a5fa;outline-offset:2px}
        .jv-textarea{width:100%;min-height:350px;flex:1;resize:vertical;box-sizing:border-box;border:1px solid var(--jv-border);border-radius:11px;background:#070e19;color:#c8dcf7;padding:13px;font:12px/1.65 ui-monospace,SFMono-Regular,Menlo,monospace;tab-size:2;white-space:pre;overflow:auto}.jv-help{font-size:11px;line-height:1.5;color:var(--jv-muted);margin:0}.jv-error{padding:10px 11px;border:1px solid #7f1d1d;background:#35141b;color:#fecaca;border-radius:9px;font-size:11px;line-height:1.5;overflow-wrap:anywhere}
        .jv-canvas-wrap{position:relative;min-width:0;min-height:620px;background-color:#091321;background-image:radial-gradient(#263a55 1px,transparent 1px);background-size:20px 20px}.jv-canvas-top{position:absolute;z-index:4;top:12px;left:14px;right:14px;display:flex;justify-content:space-between;gap:8px;pointer-events:none}.jv-canvas-top span{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#8fa2bc;background:#0c1728e8;border:1px solid #26364e;padding:6px 9px;border-radius:8px}.jv-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:30px;color:var(--jv-muted);font-size:13px;pointer-events:none}
        .jv-node{width:220px;min-height:70px;box-sizing:border-box;padding:11px 13px;border:1px solid #355071;border-radius:12px;background:linear-gradient(145deg,#172a43,#101c2e);box-shadow:0 8px 24px #02081780;color:#e2e8f0}.jv-root-node{border-color:#3b82f6;box-shadow:0 0 0 1px #3b82f633,0 8px 24px #02081780}.jv-node-top,.jv-node-bottom{display:flex;align-items:center;justify-content:space-between;gap:8px}.jv-node-key{font-size:12px;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jv-node-depth{font-size:9px;color:#94a3b8;background:#0b1524;padding:3px 6px;border-radius:5px;flex-shrink:0}.jv-node-bottom{margin-top:11px}.jv-kind-label{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:#93c5fd;font-weight:800}.jv-node-summary{font-size:10px;color:#a8b8cc;max-width:145px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}.jv-kind-array{border-color:#8065c9}.jv-kind-array .jv-kind-label{color:#c4b5fd}.jv-kind-string{border-color:#277a65}.jv-kind-string .jv-kind-label{color:#6ee7b7}.jv-kind-number{border-color:#92702d}.jv-kind-number .jv-kind-label{color:#fcd34d}.jv-kind-boolean{border-color:#a34c66}.jv-kind-boolean .jv-kind-label{color:#fda4af}.jv-kind-null{border-color:#526174}.jv-handle{width:7px;height:7px;background:#93c5fd;border:1px solid #0b1728}
        .json-visualizer .react-flow__controls{box-shadow:0 4px 18px #02081780;border:1px solid #30445e;overflow:hidden;border-radius:9px}.json-visualizer .react-flow__controls-button{background:#14243a;border-bottom:1px solid #30445e;fill:#dbeafe}.json-visualizer .react-flow__controls-button:hover{background:#203854}.json-visualizer .react-flow__minimap{background:#101b2d;border:1px solid #30445e;border-radius:10px;overflow:hidden}.json-visualizer .react-flow__attribution{display:none}
        @media(max-width:900px){.jv-workspace{grid-template-columns:1fr}.jv-editor{border-right:0;border-bottom:1px solid var(--jv-border)}.jv-textarea{min-height:210px;max-height:300px}.jv-canvas-wrap{min-height:540px}.jv-header{align-items:flex-start;flex-direction:column}}
        @media(max-width:520px){.json-visualizer{border-radius:12px}.jv-header{padding:14px}.jv-editor{padding:12px}.jv-heading h2{font-size:15px}.jv-stat{min-width:72px;padding:6px 8px}.jv-stat strong{font-size:15px}.jv-canvas-wrap{min-height:470px}}
      \`}</style>

      <header className="jv-header">
        <div className="jv-heading">
          <div className="jv-mark" aria-hidden="true">{'{ }'}</div>
          <div><h2>JSON Structure Visualizer</h2><p>Nested JSON as an interactive node graph · processed on this device</p></div>
        </div>
        <div className="jv-stats" aria-live="polite">
          <div className="jv-stat"><strong>{stats.count.toLocaleString()}</strong><span>Total nodes</span></div>
          <div className="jv-stat"><strong>{stats.depth}</strong><span>Nesting depth</span></div>
        </div>
      </header>

      <div className="jv-workspace">
        <aside className="jv-editor">
          <div className="jv-editor-head"><strong>JSON input</strong><span className="jv-file-name" title={fileName}>{fileName}</span></div>
          <div className="jv-actions">
            <button type="button" className="jv-btn jv-btn-primary" onClick={() => fileInputRef.current?.click()}>Upload .json</button>
            <button type="button" className="jv-btn" onClick={loadExample}>Load example</button>
            <button type="button" className="jv-btn" onClick={clearInput}>Clear</button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFile} hidden />
          </div>
          <textarea className="jv-textarea" value={sourceText} onChange={handleTextChange} spellCheck="false" autoCapitalize="off" autoCorrect="off" aria-label="Paste or edit JSON" placeholder={'Paste JSON here…\n{\n  "name": "InsightBoard"\n}'} />
          {error ? <div className="jv-error" role="alert">{error}</div> : <p className="jv-help">Valid JSON redraws automatically. Invalid edits keep the last valid graph visible. Maximum file size: 5 MB.</p>}
          <p className="jv-help">No network request, server upload, or external API is used to parse your JSON.</p>
        </aside>

        <div className="jv-canvas-wrap">
          <div className="jv-canvas-top"><span>{graphEmpty ? 'Waiting for valid JSON' : 'Interactive graph · drag nodes · zoom & pan'}</span><span>{stats.count.toLocaleString()} nodes · {stats.depth} levels</span></div>
          {graphEmpty ? <div className="jv-empty">Upload a JSON file or paste valid JSON to generate the node diagram.</div> : (
            <ReactFlow
              key={revision}
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.18, minZoom: 0.12, maxZoom: 1.1 }}
              minZoom={0.08}
              maxZoom={2}
              nodesDraggable
              nodesConnectable={false}
              elementsSelectable
              panOnScroll
              zoomOnPinch
              zoomOnDoubleClick={false}
              proOptions={{ hideAttribution: true }}
            >
              <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#263a55" />
              <Controls showInteractive={false} />
              <MiniMap nodeColor={miniMapColor} maskColor="rgba(3, 8, 18, 0.68)" />
            </ReactFlow>
          )}
        </div>
      </div>
    </section>
  );
}

export default function JsonVisualizer() {
  return <ReactFlowProvider><JsonVisualizerCanvas /></ReactFlowProvider>;
}
