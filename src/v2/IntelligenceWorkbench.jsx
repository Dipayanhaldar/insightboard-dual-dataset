import React,{useState} from 'react';
import './IntelligenceWorkbench.css';
const rawApiBase = import.meta.env.VITE_API_BASE_URL || 'https://insightboard-v2-bsiu.onrender.com';
const API_BASE = rawApiBase.endsWith('/') ? rawApiBase.slice(0, -1) : rawApiBase;

const metricNumber = (value) => {
 if (value == null || value === '') return null;
 const parsed = Number(String(value).replace(/[,$₹%\s]/g, ''));
 return Number.isFinite(parsed) ? parsed : null;
};
function buildVisualData(rows, spec) {
 if (spec.type === 'histogram') {
  const values = rows.map(row => metricNumber(row[spec.x])).filter(value => value !== null);
  if (!values.length) return [];
  const min = Math.min(...values), max = Math.max(...values), bins = 7;
  const width = max === min ? 1 : (max - min) / bins;
  const result = Array.from({length: bins}, (_, index) => ({label: max === min ? String(min) : (min + index * width).toFixed(1), value: 0}));
  values.forEach(value => { const index = max === min ? 0 : Math.min(bins - 1, Math.floor((value - min) / width)); result[index].value += 1; });
  return result;
 }
 if (spec.type === 'scatter') return rows.map(row => ({x:metricNumber(row[spec.x]),y:metricNumber(row[spec.y])})).filter(point => point.x !== null && point.y !== null).slice(0,250);
 if (spec.type === 'grouped_bar') {
  const groups = new Map();
  rows.forEach(row => { const key = String(row[spec.x] ?? '(missing)'); const value = metricNumber(row[spec.y]); if(value===null)return; const item=groups.get(key)||{sum:0,count:0};item.sum+=value;item.count+=1;groups.set(key,item); });
  return [...groups].map(([label,item])=>({label,value:Number((item.sum/item.count).toFixed(2))})).sort((a,b)=>b.value-a.value).slice(0,8);
 }
 const groups = new Map();
 rows.forEach(row => { const key=String(row[spec.x] ?? '(missing)');groups.set(key,(groups.get(key)||0)+1); });
 return [...groups].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,8);
}
function VisualCard({rows,spec}) {
 const data=buildVisualData(rows,spec), max=Math.max(1,...data.map(item=>item.value||0));
 if(spec.type==='scatter') {
  const xs=data.map(p=>p.x),ys=data.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  return <div className="ib-intel-chart"><strong>{spec.title}</strong><svg viewBox="0 0 320 150" role="img" aria-label={spec.title+' scatter plot'}><path d="M28 8 V126 H310" fill="none" stroke="currentColor" opacity=".35"/>{data.map((p,i)=><circle key={i} cx={32+(maxX===minX?0:(p.x-minX)/(maxX-minX)*270)} cy={122-(maxY===minY?0:(p.y-minY)/(maxY-minY)*105)} r="3" fill="#39805b" opacity=".65"/>)}</svg><small>{spec.x} × {spec.y} · {data.length} paired records</small></div>;
 }
 return <div className="ib-intel-chart"><strong>{spec.title}</strong>{data.map((item,i)=><div className="ib-intel-chart-row" key={item.label+i}><span title={item.label}>{item.label}</span><i><em style={{width:(item.value/max*100)+'%'}}/></i><b>{item.value}</b></div>)}{!data.length&&<small>No valid data for this chart.</small>}<small>{spec.type} · source: {spec.x}{spec.y?' and '+spec.y:''}</small></div>;
}

export default function IntelligenceWorkbench({rows=[],fields=[],datasetName='Active dataset'}){
 const [question,setQuestion]=useState('What is the average of the first numeric column?');
 const [result,setResult]=useState(null),[answer,setAnswer]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function run(mode){setBusy(true);setError('');try{const body={records:Array.isArray(rows)?rows.slice(0,10000):[],datasetName};if(mode==='ask')body.question=question;const res=await fetch(API_BASE+(mode==='ask'?'/api/intelligence/ask':'/api/intelligence/analyze'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)throw new Error(data.error||'Analysis failed');if(mode==='ask')setAnswer(data);else setResult(data);}catch(e){setError(e.message||'API request failed');}finally{setBusy(false);}}
 return <section className="ib-intel"><header className="ib-intel-hero"><div><span>ONE ENGINE · MULTIPLE ACCESS POINTS</span><h2>InsightBoard Intelligence Engine</h2><p>Analysis · Explainability · Visualization · Validation</p></div><b>DETERMINISTIC CORE</b></header>
 <article className="ib-intel-panel"><h3>Ask your data</h3><p>Ask a question in ordinary language about the active dataset.</p><form onSubmit={e=>{e.preventDefault();run('ask')}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="e.g. What is the average revenue?"/><button disabled={busy||!rows.length}>Ask</button></form>{answer&&<div className="ib-intel-answer"><strong>{answer.answer}</strong><p>{answer.calculation}</p><small>Source columns: {(answer.sourceColumns||[]).join(', ')}</small><details><summary>Assumptions and evidence</summary><pre>{JSON.stringify({assumptions:answer.assumptions,evidence:answer.evidence},null,2)}</pre></details></div>}</article>
 <article className="ib-intel-panel ib-intel-scan"><div><h3>Intelligence scan</h3><p>{rows.length.toLocaleString()} records · {fields.length||Object.keys(rows[0]||{}).length} fields</p></div><button onClick={()=>run('analyze')} disabled={busy||!rows.length}>{busy?'Analyzing…':'Analyze dataset'}</button></article>{error&&<p role="alert" className="ib-intel-error">{error}</p>}
 {result&&<><div className="ib-intel-kpis">{[['Quality score',result.quality.score+'/100',result.quality.grade],['Rows analyzed',result.dataset.rowCount,'records'],['Duplicate rows',result.quality.duplicateRows,'detected'],['Anomalies',result.anomalies.length,'IQR candidates']].map(x=><article key={x[0]}><small>{x[0]}</small><b>{x[1]}</b><small>{x[2]}</small></article>)}</div><div className="ib-intel-grid">
 <article className="ib-intel-panel"><h3>Data quality intelligence</h3><p>Inspect the components behind the composite score, then review field-level completeness and uniqueness.</p><div className="ib-intel-quality-dimensions">{Object.entries(result.quality.dimensions||{}).filter(([key])=>key!=='outlierReview').map(([key,dimension])=><div className="ib-intel-quality-dimension" key={key}><div><b>{key==='rowUniqueness'?'Row uniqueness':key==='numericValidity'?'Numeric validity':'Completeness'}</b><strong>{dimension.score}%</strong></div><i><em style={{width:dimension.score+'%'}}/></i><small>{dimension.affected} affected · denominator {dimension.denominator}</small></div>)}</div><div className="ib-intel-quality-note"><b>{result.quality.dimensions?.outlierReview?.candidateCount||0} outlier candidates</b><span>Reported separately; not included in the composite score.</span></div>{result.profile.fields.slice(0,12).map(f=><div className="ib-intel-bar" key={f.field}><span>{f.field}</span><i><em style={{width:f.completenessPercent+'%'}}/></i><b>{f.completenessPercent}%</b><small>{f.uniquenessPercent}% unique</small></div>)}<small>Quality score is a heuristic, not proof of correctness.</small></article>
 <article className="ib-intel-panel"><h3>Visual intelligence</h3><p>Charts generated from the active dataset.</p>{result.visualizations.map(v=><VisualCard rows={rows} spec={v} key={v.type+v.title}/>)}</article>
 <article className="ib-intel-panel"><h3>Relationship map</h3><p>Pairwise Pearson correlations; correlation is not causation.</p>{result.relationships.slice(0,10).map(v=><div className="ib-intel-row" key={v.source+v.target}><b>{v.source} ↔ {v.target}</b><span>r={v.correlation} · {v.strength} · n={v.sampleSize}</span></div>)}{!result.relationships.length&&<small>Two numeric columns with three paired values are required.</small>}</article>
 <article className="ib-intel-panel"><h3>Anomaly map</h3><p>Rows flagged by Tukey IQR. Review before removing records.</p>{result.anomalies.slice(0,12).map((a,i)=><div className="ib-intel-row" key={a.field+a.row+i}><b>{a.field} · row {a.row}</b><span>Observed value: {a.value}</span></div>)}{!result.anomalies.length&&<small>No IQR outlier candidates detected.</small>}</article>
 <article className="ib-intel-panel"><h3>Decision tree</h3><p>{result.decisionTree.method||result.decisionTree.reason}</p>{result.decisionTree.available&&<><b>Target: {result.decisionTree.target} · Split: {result.decisionTree.splitFeature}</b><ul>{result.decisionTree.root.children.map((v,i)=><li key={i}>{v.condition}: {v.prediction} ({v.rows} rows)</li>)}</ul></>}</article></div><details className="ib-intel-panel"><summary>Calculation evidence, assumptions and field profile</summary><pre>{JSON.stringify({numericStats:result.numericStats,quality:result.quality,decisionTree:result.decisionTree,evidence:result.evidence},null,2)}</pre></details></>}
 <footer className="ib-intel-panel"><b>One engine, multiple access points</b><div className="ib-intel-access"><span>Website</span><span>MCP server</span><span>REST API</span><span>Python / CLI</span></div><small>REST: /api/intelligence/analyze · /api/intelligence/ask · MCP: /api/mcp</small></footer></section>;
}
