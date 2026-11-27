import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import hyderabadDataset from './hyderabad_metro_stations.json';
import shoppingMallDataset from './shopping_mall_sales.json';
import metroAnnouncementUrl from '../hyderabad-metro-announcement.mp3';
import blackcofferLogoUrl from '../blackcoffer-bpr-logo.webp';
import { createRoot } from 'react-dom/client';
import { Activity, BarChart3, Search, SlidersHorizontal, RotateCcw, Download, FileSpreadsheet, FileText, Upload, ChevronDown, Menu, X, Database, Sparkles, ArrowUpRight, Layers3, Globe2, Volume2, Moon, Sun, GitCompareArrows, Building2, BookOpen, Gauge, Radio, CalendarPlus, Check, LayoutGrid, Compass, Settings, HelpCircle, Bookmark, Info, TrainFront } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, Legend } from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import './dashboard-redesign.css';
import './styles.css';
import './observatory-theme.css';
import RetailCommandCenter from './v2/RetailCommandCenter.jsx';
import V2Workspace from './v2/V2Workspace.jsx';
import DatasetCompare from './v2/DatasetCompare.jsx';
import ReleaseCenter from './v2/ReleaseCenter.jsx';
import UsageQuotasPanel from './v2/UsageQuotasPanel.jsx';
import UniversalConnectorHub, { exportProcessedDataFile } from './v2/UniversalConnectorHub.jsx';
import InsiPetBot from './v2/InsiPetBot.jsx';
import { playButtonClick, recordRealQuotaUsage } from './v2/uiSound.js';
import { insi } from './v2/insiController.js';

const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.0.1';
const BLACKCOFFER_URL = 'https://raw.githubusercontent.com/rockyhans/blackcoffer_submission/main/backend/jsondata.json';
const legacyGlobalInsightsRows = Array.from({ length: 120 }, (_, i) => {
 const n = (i * 37 + 13) % 997;
 const topics = ['energy', 'oil', 'gas', 'market', 'policy', 'economy', 'technology', 'transportation', 'environment', 'government', 'business', 'security'];
 const sectors = ['Energy', 'Environment', 'Technology', 'Government', 'Manufacturing', 'Financial Services', 'Healthcare', 'Retail', 'Transportation'];
 const countries = ['United States', 'India', 'United Kingdom', 'China', 'Canada', 'Germany', 'Australia', 'Brazil', 'Japan', 'France'];
 const pestles = ['Economic', 'Technological', 'Environmental', 'Political', 'Industries', 'Social'];
 return {
  id: i + 1,
  end_year: 2017 + (n % 10),
  intensity: 2 + ((n * 7) % 14),
  sector: sectors[n % sectors.length],
  topic: topics[(n * 3) % topics.length],
  pestle: pestles[(n * 5) % pestles.length],
  insight: `Global signal ${i + 1}: sustained shift in ${topics[(n * 3) % topics.length]} across ${sectors[n % sectors.length]}.`,
  region: ['Northern America', 'Western Europe', 'Southern Asia', 'Eastern Asia', 'Africa'][n % 5],
  country: countries[(n * 7) % countries.length],
  relevance: 1 + ((n * 3) % 7),
  likelihood: 1 + ((n * 5) % 5),
  source: ['World Economic Outlook', 'IEA Global Review', 'McKinsey Insights', 'OECD Brief', 'BloombergNEF'][n % 5],
  title: `Global market outlook ${i + 1}`,
  city: ['New York', 'Mumbai', 'London', 'Singapore', 'Berlin'][n % 5],
  published: String(2017 + (n % 10))
 };
});
const COLORS = ['#28754E','#C44C3C','#CA9839','#7FA65C','#3B8A61','#D46E5A','#A67C2E','#566858'];
const nice = key => String(key).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const isLinkField = key => /(^|[_\s-])(url|link|href|hyperlink)([_\s-]|$)/i.test(String(key).trim());
const chartTick = value => { const text=String(value??''); return text.length>10?`${text.slice(0,9)}…`:text; };
const formatClockTime = dateObj => {
 try {
  return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
 } catch {
  return 'Now';
 }
};

function GitHubLogo({ size = 15 }) {
 return (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
   <path d="M12 0.297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385 0.6 0.113 0.82-0.258 0.82-0.577 0-0.285-0.01-1.04-0.015-2.04-3.338 0.724-4.042-1.61-4.042-1.61-0.546-1.385-1.335-1.755-1.335-1.755-1.087-0.744 0.084-0.729 0.084-0.729 1.205 0.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495 0.998 0.108-0.776 0.417-1.305 0.76-1.605-2.665-0.3-5.466-1.332-5.466-5.93 0-1.31 0.465-2.38 1.235-3.22-0.135-0.303-0.54-1.523 0.105-3.176 0 0 1.005-0.322 3.3 1.23 0.96-0.267 1.98-0.399 3-0.405 1.02 0.006 2.04 0.138 3 0.405 2.28-1.552 3.285-1.23 3.285-1.23 0.645 1.653 0.24 2.873 0.12 3.176 0.765 0.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92 0.42 0.36 0.81 1.096 0.81 2.22 0 1.606-0.015 2.896-0.015 3.286 0 0.315 0.21 0.69 0.825 0.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
 );
}

function sanitizeCellValue(val){
 if(typeof val!=='string')return val;
 const trimmed=val.trim();
 if(/^[=+\-@]/.test(trimmed)&&!/^-\d+(\.\d+)?$/.test(trimmed))return `'${trimmed}`;
 return val.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim,'').replace(/javascript:/gi,'');
}
function getRecords(data){ const rows=Array.isArray(data)?data:(Array.isArray(data?.records)?data.records:(Array.isArray(data?.data)?data.data:null)); if(!rows) throw new Error('JSON must be an array of objects, or an object containing a records or data array.'); if(!rows.length) throw new Error('The selected file contains no records.'); if(!rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r))) throw new Error('Every array item must be an object/record.'); return rows.map((r,i)=>{const cleanObj={};for(const [k,v] of Object.entries(r)){if(k==='__proto__' || k==='constructor' || k==='prototype')continue;cleanObj[k]=sanitizeCellValue(v);}return {...cleanObj,_insightboard_id:cleanObj.id??cleanObj.record_id??i+1};}); }
function parseCSV(text){ const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean); if(lines.length<2)throw new Error('CSV must include a header and at least one data row.'); const parseLine=line=>{const out=[];let cur='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===','&&!quoted){out.push(cur);cur='';}else cur+=c;}out.push(cur);return out;}; const headers=parseLine(lines[0]).map(h=>h.trim()); return lines.slice(1).map(line=>Object.fromEntries(parseLine(line).map((v,i)=>[headers[i],sanitizeCellValue(v)]))); }
function downloadBlob(blob,name){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
const csvCell=v=>{const s=String(sanitizeCellValue(v)??'');return '"'+s.replaceAll('"','""')+'"';};

function formatIcsDateUtc(dateObj) {
 return dateObj.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function App(){
 const [rows,setRows]=useState(()=>getRecords(shoppingMallDataset));
 const [datasetName,setDatasetName]=useState('Shopping Mall & Retail Sales — Flagship Portfolio');
 const [preset,setPreset]=useState('mall');
 const [customDataset,setCustomDataset]=useState({rows:null,name:''});
 const [filters,setFilters]=useState({});
 const [search,setSearch]=useState('');
 const [page,setPage]=useState(1);
 const [pageSize,setPageSize]=useState(10);
 const [sort,setSort]=useState({key:'',dir:'asc'});
 const [sidebarOpen,setSidebarOpen]=useState(false);
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('insightboard-theme')==='dark'?'dark':'light';}catch{return 'light';}});
 const [activeTab,setActiveTab]=useState('overview');
 const [tableOpen,setTableOpen]=useState(false);
 const [bootSplash,setBootSplash]=useState(true);
 const [calendarDrawerOpen,setCalendarDrawerOpen]=useState(false);
 const [calendarSavedToast,setCalendarSavedToast]=useState('');
 const [exportMenuOpen,setExportMenuOpen]=useState(false);
 const [chart3Mode,setChart3Mode]=useState('avg');
 const [metroSourceOpen,setMetroSourceOpen]=useState(false);
 const [savedView,setSavedView]=useState(()=>{try{const raw=localStorage.getItem('insightboard-saved-view');return raw?JSON.parse(raw):null;}catch{return null;}});
 const [lastRefreshedAt,setLastRefreshedAt]=useState(()=>new Date());
 const [activityLog,setActivityLog]=useState(()=>[
  {
   id: 'init-dataset',
   title: 'Dataset loaded',
   detail: `Shopping Mall & Retail Sales · ${getRecords(shoppingMallDataset).length.toLocaleString()} records`,
   time: formatClockTime(new Date()),
   tone: 'green'
  }
 ]);
 const exportMenuRef=useRef(null);
 const searchInputRef=useRef(null);

 const pushActivity = useCallback((title, detail, tone = 'green') => {
  const now = new Date();
  setLastRefreshedAt(now);
  setActivityLog(prev => [
   { id: `${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`, title, detail, time: formatClockTime(now), tone },
   ...prev
  ].slice(0, 6));
 }, []);

 useEffect(()=>{
  const timer=setTimeout(()=>setBootSplash(false),1350);
  return ()=>clearTimeout(timer);
 },[]);

 useEffect(()=>{
  if(!exportMenuOpen)return;
  const handleOutside=e=>{
   if(exportMenuRef.current&&!exportMenuRef.current.contains(e.target)){
    setExportMenuOpen(false);
   }
  };
  const handleKey=e=>{ if(e.key==='Escape')setExportMenuOpen(false); };
  document.addEventListener('mousedown',handleOutside);
  document.addEventListener('keydown',handleKey);
  return ()=>{
   document.removeEventListener('mousedown',handleOutside);
   document.removeEventListener('keydown',handleKey);
  };
 },[exportMenuOpen]);

 // Legacy keyboard shortcut: press "/" outside form fields to jump straight to dataset search
 useEffect(()=>{
  const handleSlashKey=e=>{
   if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey)return;
   const tag=document.activeElement?.tagName;
   if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||document.activeElement?.isContentEditable)return;
   if(searchInputRef.current){
    e.preventDefault();
    searchInputRef.current.focus();
   }
  };
  document.addEventListener('keydown',handleSlashKey);
  return ()=>document.removeEventListener('keydown',handleSlashKey);
 },[]);

 const fields=useMemo(()=>{const keys=[];rows.forEach(r=>Object.keys(r).filter(k=>!k.startsWith('_insightboard_')&&!isLinkField(k)).forEach(k=>{if(!keys.includes(k))keys.push(k)}));return keys;},[rows]);
 const numericFields=useMemo(()=>fields.filter(k=>{const vals=rows.map(r=>r[k]).filter(v=>v!==null&&v!==undefined&&String(v).trim()!=='');return vals.length>0&&vals.filter(v=>typeof v==='number'||(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v)))).length/vals.length>=0.7;}),[fields,rows]);
 const categoricalFields=useMemo(()=>fields.filter(k=>!numericFields.includes(k)&&new Set(rows.map(r=>String(r[k]??'').trim()).filter(Boolean)).size>1),[fields,numericFields,rows]);
 const dateField=useMemo(()=>fields.find(k=>/date|published|added|month|year|time/i.test(k)),[fields]);
 const primaryCategory=useMemo(()=>categoricalFields.find(k=>/mall_zone|category|sector|line|topic|station|store_name|store|area|region|country|city|brand|type/i.test(k))||categoricalFields[0]||fields[0],[categoricalFields,fields]);
 const primaryMetric=useMemo(()=>numericFields.find(k=>/monthly_revenue|revenue|sales|amount|total|value|intensity|count|units|likelihood|relevance|price|platform|station/i.test(k))||numericFields[0],[numericFields]);
 const filterFields=useMemo(()=>categoricalFields.slice(0,8),[categoricalFields]);
 const options=useMemo(()=>Object.fromEntries(filterFields.map(k=>[k,[...new Set(rows.map(r=>String(r[k]??'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))])),[filterFields,rows]);
 const filtered=useMemo(()=>rows.filter(r=>{const pass=filterFields.every(k=>!filters[k]||String(r[k]??'')===filters[k]);const q=search.trim().toLowerCase();return pass&&(!q||fields.some(k=>String(r[k]??'').toLowerCase().includes(q)));}),[rows,filterFields,filters,search,fields]);
 const avg=(key,list=filtered)=>list.length?list.reduce((s,r)=>s+(Number(r[key])||0),0)/list.length:0;
 const numericStats=useMemo(()=>numericFields.slice(0,4).map(k=>({key:k,avg:avg(k),sum:filtered.reduce((s,r)=>s+(Number(r[k])||0),0)})),[numericFields,filtered]);
 const chartGroups=useMemo(()=>{const key=primaryCategory; if(!key)return [];const m=new Map();filtered.forEach(r=>{const n=String(r[key]??'').trim()||'Unspecified';const val=primaryMetric?(Number(r[primaryMetric])||0):1;const cur=m.get(n)||{name:n,total:0,count:0};cur.total+=val;cur.count++;m.set(n,cur);});return [...m.values()].map(x=>({name:x.name,value:primaryMetric?Number((x.total/x.count).toFixed(2)):x.count,count:x.count,total:x.total})).sort((a,b)=>b.value-a.value).slice(0,10);},[filtered,primaryCategory,primaryMetric]);
 const dateGroups=useMemo(()=>{if(!dateField)return [];const m=new Map();filtered.forEach(r=>{let value=String(r[dateField]??'').trim();if(!value)return;let key=value.length>=7&&/^\d{4}[-/]/.test(value)?value.slice(0,7):value.slice(0,4);if(!key)key=value;const cur=m.get(key)||{name:key,total:0,count:0};cur.total+=primaryMetric?(Number(r[primaryMetric])||0):1;cur.count++;m.set(key,cur);});return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-12).map(([name,v])=>({name,value:primaryMetric?Number((v.total/v.count).toFixed(2)):v.count}));},[filtered,dateField,primaryMetric]);
 const sorted=useMemo(()=>[...filtered].sort((a,b)=>{const k=sort.key||fields[0];const av=a[k]??'',bv=b[k]??'';const an=Number(av),bn=Number(bv);const cmp=av!==''&&bv!==''&&Number.isFinite(an)&&Number.isFinite(bn)?an-bn:String(av).localeCompare(String(bv),undefined,{numeric:true});return sort.dir==='asc'?cmp:-cmp;}),[filtered,sort,fields]);
 const pageCount=Math.max(1,Math.ceil(sorted.length/pageSize));
 const pageRows=sorted.slice((page-1)*pageSize,page*pageSize);

 // Auto-populated Calendar Title & Description fetched directly from active dataset
 const calendarEventDetails = useMemo(() => {
  const metricLabel = primaryMetric ? nice(primaryMetric) : 'Records';
  const avgVal = primaryMetric ? Number(avg(primaryMetric)).toLocaleString(undefined, { maximumFractionDigits: 2 }) : filtered.length;
  const sumVal = primaryMetric ? filtered.reduce((s, r) => s + (Number(r[primaryMetric]) || 0), 0).toLocaleString(undefined, { maximumFractionDigits: 2 }) : filtered.length;
  const topSeg = chartGroups[0]?.name || 'Portfolio';
  const bottomSeg = chartGroups[chartGroups.length - 1]?.name || 'Unit';
  return {
   title: `InsightBoard VDB Executive Review: ${datasetName}`,
   description: `Dataset: ${datasetName} (${filtered.length.toLocaleString()} active records). Primary Metric (${metricLabel}): Average ${avgVal}, Total ${sumVal}. Top Segment: ${topSeg} | Priority Review Segment: ${bottomSeg}. Generated by InsightBoard VDB v${APP_VERSION}.`
  };
 }, [datasetName, filtered, primaryMetric, chartGroups]);

 function handleDownloadUniversalIcs() {
  playButtonClick();
  const start = new Date(Date.now() + 3600 * 1000);
  const end = new Date(start.getTime() + 45 * 60 * 1000);
  const icsLines = [
   'BEGIN:VCALENDAR',
   'VERSION:2.0',
   'PRODID:-//InsightBoard VDB//Executive Analytics//EN',
   'CALSCALE:GREGORIAN',
   'METHOD:PUBLISH',
   'BEGIN:VEVENT',
   `UID:insightboard-${Date.now()}@insightboard.vdb`,
   `DTSTAMP:${formatIcsDateUtc(new Date())}`,
   `DTSTART:${formatIcsDateUtc(start)}`,
   `DTEND:${formatIcsDateUtc(end)}`,
   `SUMMARY:${calendarEventDetails.title.replace(/\r?\n/g, ' ')}`,
   `DESCRIPTION:${calendarEventDetails.description.replace(/\r?\n/g, ' ')}`,
   'STATUS:CONFIRMED',
   'END:VEVENT',
   'END:VCALENDAR'
  ].join('\r\n');
  downloadBlob(new Blob([icsLines], { type: 'text/calendar;charset=utf-8' }), 'insightboard-executive-review.ics');
  setCalendarSavedToast('Downloaded universal .ics calendar invite (works on Android, iOS, Windows & macOS).');
  pushActivity('Calendar invite exported', calendarEventDetails.title, 'ochre');
  insi.celebrate();
 }

 function reset(){playButtonClick();setFilters({});setSearch('');setPage(1);setNotice('Filters and search reset.');pushActivity('Filters reset', `${datasetName} · all records visible`, 'sage');insi.smile();}
 const setDataset = useCallback((data,name,presetName='custom')=>{
  const clean=getRecords(data);
  setRows(clean);
  setDatasetName(name);
  setPreset(presetName);
  if(presetName==='custom'){
   setCustomDataset({rows:clean,name});
  }else{
   try{localStorage.setItem('insightboard-preset',presetName);}catch{}
  }
  setFilters({});setSearch('');setPage(1);setSort({key:'',dir:'asc'});
  setNotice(`Loaded ${clean.length.toLocaleString()} records from "${name}". All KPIs, filters, charts, and tables now reflect this dataset.`);
  pushActivity('Dataset refreshed', `${name} · ${clean.length.toLocaleString()} records`, 'green');
  if(presetName==='custom'){
   insi.magicImport();
  }else{
   insi.viewCharts();
  }
 },[pushActivity]);

 const logoTitle=preset==='mall'
  ?'Shopping Mall & Retail Portfolio'
  :preset==='metro'
  ?'Hyderabad Metro Rail'
  :preset==='blackcoffer'
  ?'Blackcoffer — Global Insight'
  :`Imported Data · ${datasetName}`;
 const [customLogo,setCustomLogo]=useState(()=>{try{return localStorage.getItem('insightboard-custom-logo')||'';}catch{return '';}});
 const [audioStatus,setAudioStatus]=useState('');
 const [audioPlaying,setAudioPlaying]=useState(false);
 const audioRef=useRef(null);

 function handleLogoUpload(e){
  const file=e.target.files?.[0];
  if(!file)return;
  if(!file.type.startsWith('image/')){setNotice('Please select an image file (PNG, JPG, WEBP, SVG) for the dataset logo.');return;}
  const reader=new FileReader();
  reader.onload=()=>{
   const dataUrl=String(reader.result||'');
   setCustomLogo(dataUrl);
   try{localStorage.setItem('insightboard-custom-logo',dataUrl);}catch{}
   setNotice(`Custom dataset logo "${file.name}" applied and ready for PDF exports.`);
   pushActivity('Dataset logo updated', file.name, 'ochre');
  };
  reader.readAsDataURL(file);
  e.target.value='';
 }

 function clearCustomLogo(){
  playButtonClick();
  setCustomLogo('');
  try{localStorage.removeItem('insightboard-custom-logo');}catch{}
  setNotice('Restored default dataset emblem.');
 }

 const stopMetroAnnouncement = useCallback(() => {
  if (audioRef.current) {
   try {
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
   } catch {}
  }
  setAudioPlaying(false);
  setAudioStatus('Station announcement stopped.');
 }, []);

 // Authentic Hyderabad Metro MP3 Announcement:
 // Uses Vite-bundled metroAnnouncementUrl first (with /assets fallback) so audio works reliably across web, Render, Vercel, and APK builds.
 const playMetroAnnouncement = useCallback(async () => {
  if (audioRef.current) {
   try {
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
   } catch {}
  }

  const primarySrc = metroAnnouncementUrl || '/assets/hyderabad-metro-announcement.mp3';
  const fallbackSrc = '/assets/hyderabad-metro-announcement.mp3';
  const audio = new Audio(primarySrc);
  audio.preload = 'auto';
  audio.loop = false;
  audio.volume = 1.0;
  audioRef.current = audio;

  audio.onplay = () => {
   setAudioPlaying(true);
   setAudioStatus('Hyderabad Metro station announcement is playing.');
  };
  audio.onpause = () => {
   setAudioPlaying(false);
  };
  audio.onended = () => {
   setAudioPlaying(false);
   setAudioStatus('Station announcement finished.');
  };
  audio.onerror = () => {
   if (audio.src && !audio.src.endsWith(fallbackSrc) && fallbackSrc !== primarySrc) {
    audio.src = fallbackSrc;
    audio.play().catch(() => {});
   } else {
    setAudioPlaying(false);
    setAudioStatus('Use the inline player below to play the station announcement.');
   }
  };

  setAudioStatus('Starting Hyderabad Metro station announcement…');
  insi.audioSync();

  try {
   await audio.play();
   setAudioPlaying(true);
   setAudioStatus('Hyderabad Metro station announcement is playing.');
  } catch {
   // If triggered before a gesture (e.g., via voice or external hook), play the real MP3 on the very next interaction
   setAudioPlaying(false);
   setAudioStatus('Announcement ready — click Replay Station Announcement or press Play below.');
   const resumeOnNextGesture = () => {
    window.removeEventListener('pointerdown', resumeOnNextGesture);
    window.removeEventListener('keydown', resumeOnNextGesture);
    window.removeEventListener('touchstart', resumeOnNextGesture);
    if (audioRef.current === audio) {
     audio.play().then(() => {
      setAudioPlaying(true);
      setAudioStatus('Hyderabad Metro station announcement is playing.');
     }).catch(() => {});
    }
   };
   window.addEventListener('pointerdown', resumeOnNextGesture, { once: true, passive: true });
   window.addEventListener('keydown', resumeOnNextGesture, { once: true, passive: true });
   window.addEventListener('touchstart', resumeOnNextGesture, { once: true, passive: true });
  }
 }, []);

 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('insightboard-theme',theme);}catch{}},[theme]);

 const switchPreset = useCallback(async (value)=>{
  if (value !== 'metro') {
   playButtonClick();
  }
  setBusy(true);
  try{
   if(value==='mall'){
    if(audioRef.current){audioRef.current.pause();audioRef.current.currentTime=0;}
    setAudioPlaying(false);setAudioStatus('');
    setDataset(shoppingMallDataset,'Shopping Mall & Retail Sales — Flagship Portfolio','mall');
   }else if(value==='metro'){
    setDataset(hyderabadDataset,'Hyderabad Metro station reference','metro');
    void playMetroAnnouncement();
   }else if(value==='blackcoffer'){
    if(audioRef.current){audioRef.current.pause();audioRef.current.currentTime=0;}
    setAudioPlaying(false);setAudioStatus('');
    try{
     const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
     const timer=ctrl?setTimeout(()=>ctrl.abort(),5500):null;
     const response=await fetch(BLACKCOFFER_URL,ctrl?{signal:ctrl.signal}:undefined);
     if(timer)clearTimeout(timer);
     if(!response.ok)throw new Error(`HTTP ${response.status}`);
     const json=await response.json();
     setDataset(json,'Blackcoffer — Global Insight','blackcoffer');
    }catch{
     setDataset(legacyGlobalInsightsRows,'Blackcoffer — Global Insight (Offline Snapshot)','blackcoffer');
     setNotice('Loaded built-in 120-record Global Insight snapshot (live GitHub feed unreachable offline).');
    }
   }else if(value==='custom'&&customDataset.rows){
    if(audioRef.current){audioRef.current.pause();audioRef.current.currentTime=0;}
    setAudioPlaying(false);setAudioStatus('');
    setDataset(customDataset.rows,customDataset.name||'Imported Dataset','custom');
   }
  }catch(err){
   setNotice(`Could not load preset: ${err.message}. Your current dataset has been kept.`);
   insi.react('error');
  }finally{
   setBusy(false);
  }
 },[customDataset,playMetroAnnouncement,setDataset]);

 const handleSaveCurrentView = useCallback(() => {
  playButtonClick();
  const payload = {
   preset,
   datasetName,
   filters,
   search,
   sort,
   pageSize,
   savedAt: new Date().toISOString()
  };
  try {
   localStorage.setItem('insightboard-saved-view', JSON.stringify(payload));
  } catch {}
  setSavedView(payload);
  setNotice(`Saved current filter view (${Object.values(filters).filter(Boolean).length} filters${search.trim() ? `, search "${search.trim()}"` : ''}).`);
  pushActivity('Filters saved', `${datasetName} · ${filtered.length.toLocaleString()} rows`, 'ochre');
 }, [preset, datasetName, filters, search, sort, pageSize, filtered.length, pushActivity]);

 const handleRestoreSavedView = useCallback(async () => {
  if (!savedView) return;
  playButtonClick();
  if (savedView.preset && savedView.preset !== preset && savedView.preset !== 'custom') {
   await switchPreset(savedView.preset);
  }
  setFilters(savedView.filters || {});
  setSearch(savedView.search || '');
  if (savedView.sort) setSort(savedView.sort);
  if (savedView.pageSize) setPageSize(savedView.pageSize);
  setPage(1);
  setNotice(`Restored saved view from ${savedView.datasetName || 'previous session'}.`);
  pushActivity('Saved view restored', savedView.datasetName || 'Workspace filters', 'green');
 }, [savedView, preset, switchPreset, pushActivity]);

 const metroLineStats = useMemo(() => {
  if (preset !== 'metro') return [];
  const counts = new Map();
  rows.forEach(r => {
   const line = String(r.metro_line || '').trim();
   if (line) counts.set(line, (counts.get(line) || 0) + 1);
  });
  return [...counts.entries()].map(([line, count]) => ({ line, count }));
 }, [preset, rows]);

 const activeMetroStation = useMemo(() => {
  if (preset !== 'metro' || !filtered.length) return null;
  return filtered[0];
 }, [preset, filtered]);

 // Global Window Drag & Drop so users can drop a CSV or JSON file anywhere on the screen
 useEffect(() => {
  const handleWindowDragOver = (e) => {
   if (e.dataTransfer?.types?.includes('Files')) {
    e.preventDefault();
   }
  };
  const handleWindowDrop = async (e) => {
   if (e.defaultPrevented) return;
   const file = e.dataTransfer?.files?.[0];
   if (!file) return;
   if (!/\.(csv|json)$/i.test(file.name)) return;
   e.preventDefault();
   playButtonClick();
   try {
    const text = await file.text();
    const raw = file.name.toLowerCase().endsWith('.csv') ? parseCSV(text) : JSON.parse(text);
    const sec = insi.scanSecurity({ text, rows: Array.isArray(raw) ? raw : [], filename: file.name });
    setDataset(raw, file.name, 'custom');
    if (!sec.clean) {
     setNotice(`Loaded "${file.name}" with INSI Security/Privacy Shield active (${sec.threats.concat(sec.legalFlags).join(', ')}).`);
    }
   } catch (err) {
    setNotice(`Drop import failed: ${err.message}`);
    insi.react('error');
   }
  };
  window.addEventListener('dragover', handleWindowDragOver);
  window.addEventListener('drop', handleWindowDrop);
  return () => {
   window.removeEventListener('dragover', handleWindowDragOver);
   window.removeEventListener('drop', handleWindowDrop);
  };
 }, [setDataset]);

 const exportHandlersRef = useRef({ exportPDF: null, exportExcel: null, exportCSV: null });

 // Full-Website Task Automation Executor (shared by Hands-Free "Hey INSI" Voice & Command Bar)
 const executeWebsiteAutomation = useCallback(({ result, rawCommand = '', allowDownload = true } = {}) => {
  if (!result) return [];
  const plan = result.automation_plan || {};
  const steps = [];

  if (plan.switchPreset) {
   void switchPreset(plan.switchPreset);
   steps.push(`Switched dataset to ${plan.switchPreset === 'metro' ? 'Hyderabad Metro Rail' : 'Shopping Mall & Retail Sales'}`);
  }
  if (plan.playMetroAudio && !plan.switchPreset) {
   void playMetroAnnouncement({ forceReplay: true });
   steps.push('Played Hyderabad Metro station announcement audio');
  }
  if (plan.toggleTheme) {
   if (plan.toggleTheme === 'toggle') {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
    steps.push('Toggled workspace theme');
   } else {
    setTheme(plan.toggleTheme);
    steps.push(`Switched theme to ${plan.toggleTheme} mode`);
   }
  }
  if (plan.openCalendar) {
   setCalendarDrawerOpen(true);
   steps.push('Opened Executive Calendar Invite Drawer');
  }
  if (plan.resetFilters) {
   setFilters({});
   setSearch('');
   setPage(1);
   steps.push('Reset all dashboard filters and search');
  }
  if (plan.searchQuery) {
   setSearch(plan.searchQuery);
   setPage(1);
   steps.push(`Filtered dashboard records by "${plan.searchQuery}"`);
  }
  if (plan.sortField && fields.includes(plan.sortField)) {
   setSort({ key: plan.sortField, dir: plan.sortDir || 'desc' });
   steps.push(`Sorted records by ${nice(plan.sortField)} (${plan.sortDir || 'desc'})`);
  }
  if (plan.openTable !== null && plan.openTable !== undefined) {
   setTableOpen(Boolean(plan.openTable));
   if (plan.openTable && activeTab !== 'overview' && activeTab !== 'all') {
    setActiveTab('overview');
   }
   steps.push(plan.openTable ? 'Expanded Dataset Records Explorer table' : 'Collapsed Dataset Records Explorer table');
  }
  if (plan.switchTab) {
   setActiveTab(plan.switchTab);
   steps.push(`Navigated to ${plan.switchTab} module`);
  }
  if (plan.scrollDirection && typeof window !== 'undefined') {
   if (plan.scrollDirection === 'down') {
    window.scrollBy({ top: 520, behavior: 'smooth' });
    steps.push('Scrolled down workspace');
   } else if (plan.scrollDirection === 'up') {
    window.scrollBy({ top: -520, behavior: 'smooth' });
    steps.push('Scrolled up workspace');
   } else if (plan.scrollDirection === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    steps.push('Scrolled to top of workspace');
   } else if (plan.scrollDirection === 'bottom') {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    steps.push('Scrolled to bottom of workspace');
   }
  }
  if (plan.triggerAiSummary && typeof document !== 'undefined') {
   setActiveTab('studio');
   setTimeout(() => {
    const genBtn = document.querySelector('[data-testid="generate-summary-btn"], .v2-generate-btn, button[aria-label*="Generate" i]');
    if (genBtn && typeof genBtn.click === 'function') genBtn.click();
   }, 220);
   steps.push('Triggered AI Executive Summary generation');
  }

  if (allowDownload && plan.exportAppFormat) {
   if (plan.exportAppFormat === 'pdf') {
    if (exportHandlersRef.current.exportPDF) {
     void exportHandlersRef.current.exportPDF();
    }
    steps.push('Downloaded 6-Chart PDF Visual Executive Report');
   } else if (plan.exportAppFormat === 'excel') {
    if (exportHandlersRef.current.exportExcel) {
     exportHandlersRef.current.exportExcel();
    }
    steps.push('Downloaded formatted Excel (.xlsx) workbook');
   } else if (plan.exportAppFormat === 'csv') {
    if (exportHandlersRef.current.exportCSV) {
     exportHandlersRef.current.exportCSV();
     steps.push('Downloaded filtered CSV dataset report');
    } else {
     const exportAct = (result.dashboard_actions || []).find((a) => a.action_type === 'export_file');
     const filename = exportProcessedDataFile(result, 'csv', exportAct?.export_config?.suggested_filename || 'insi_export');
     if (filename) steps.push(`Downloaded ${filename}`);
    }
   } else if (plan.exportAppFormat === 'executive_summary_txt' || plan.exportAppFormat === 'json') {
    const exportAct = (result.dashboard_actions || []).find((a) => a.action_type === 'export_file');
    const filename = exportProcessedDataFile(
     result,
     plan.exportAppFormat,
     exportAct?.export_config?.suggested_filename || 'insi_summary'
    );
    if (filename) steps.push(`Downloaded ${filename}`);
   }
  }

  const summaryText = steps.length
   ? `Automated: ${steps.join(' · ')}`
   : `INSI Automated: ${result.voice_reply || result.executive_summary?.headline || rawCommand}`;

  setNotice(summaryText);

  if (typeof window !== 'undefined') {
   queueMicrotask(() => {
    window.dispatchEvent(
     new CustomEvent('insi:operator-sync', {
      detail: { result, rawCommand, summaryText }
     })
    );
   });
  }

  return steps;
 }, [activeTab, fields, playMetroAnnouncement, switchPreset]);

 // Handle Hands-Free Voice Actions from INSI ("Hey INSI, switch to Hyderabad Metro", "Hey INSI, download PDF", etc.)
 const handleVoiceCommandAction = useCallback((payload) => {
  if (!payload) return;
  if (payload.type === 'security_scan' && payload.spoken) {
   setNotice(payload.spoken);
   return;
  }
  if (payload.type === 'automate_all' && payload.result) {
   executeWebsiteAutomation({
    result: payload.result,
    rawCommand: payload.rawCommand,
    allowDownload: true
   });
  }
 }, [executeWebsiteAutomation]);

 async function importFile(e){const file=e.target.files?.[0];if(!file)return;playButtonClick();setExportMenuOpen(false);if(audioRef.current){audioRef.current.pause();setAudioStatus('');}try{const text=await file.text();const raw=file.name.toLowerCase().endsWith('.csv')?parseCSV(text):JSON.parse(text);insi.scanSecurity({text,rows:Array.isArray(raw)?raw:[],filename:file.name});setDataset(raw,file.name,'custom');}catch(err){setNotice(`Import failed: ${err.message}`);insi.react('error');}e.target.value='';}
 function exportCSV(){playButtonClick();setExportMenuOpen(false);const cols=fields;const text=[cols.map(csvCell).join(','),...filtered.map(r=>cols.map(k=>csvCell(r[k])).join(','))].join('\r\n');downloadBlob(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8;'}),'insightboard-vdb-filtered-data.csv');setNotice(`Exported ${filtered.length} filtered records to CSV.`);pushActivity('CSV report exported', `${filtered.length.toLocaleString()} filtered records`, 'coral');}
 function exportExcel(){playButtonClick();setExportMenuOpen(false);const clean=filtered.map(r=>Object.fromEntries(fields.map(k=>[nice(k),r[k]===undefined||r[k]===null?'':typeof r[k]==='object'?JSON.stringify(r[k]):r[k]])));const ws=XLSX.utils.json_to_sheet(clean);ws['!cols']=fields.map(k=>({wch:Math.min(32,Math.max(12,nice(k).length+3))}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Filtered Data');const meta=XLSX.utils.aoa_to_sheet([['InsightBoard VDB (Visual Dashboard) Export'],['Version',`v${APP_VERSION}`],['Dataset',datasetName],['Records',filtered.length],['Generated',new Date().toLocaleString()],['Note','Contains the currently filtered records.']]);XLSX.utils.book_append_sheet(wb,meta,'Report Info');XLSX.writeFile(wb,'insightboard-vdb-filtered-data.xlsx');setNotice(`Exported ${filtered.length} filtered records to Excel.`);pushActivity('Excel workbook exported', `${filtered.length.toLocaleString()} filtered records`, 'coral');}
 async function exportPDF(){playButtonClick();setExportMenuOpen(false);try{setBusy(true);if(activeTab!=='overview'&&activeTab!=='all'){setActiveTab('overview');}setNotice('Preparing report and rendering the six visible charts…');await document.fonts?.ready;await new Promise(resolve=>setTimeout(resolve,700));const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});const width=doc.internal.pageSize.getWidth();doc.setFontSize(18);doc.setTextColor(35,61,46);doc.text(`InsightBoard VDB v${APP_VERSION} — Visual Data Report`,14,14);try{if(customLogo){const fmt=customLogo.includes('image/jpeg')||customLogo.includes('image/jpg')?'JPEG':customLogo.includes('image/webp')?'WEBP':'PNG';doc.addImage(customLogo,fmt,width-39,6,24,15);}else{const logoPath=preset==='metro'?'/assets/hyderabad-metro-logo.webp':preset==='blackcoffer'?blackcofferLogoUrl:null;if(logoPath){const response=await fetch(logoPath);if(response.ok){const blob=await response.blob();const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});doc.addImage(dataUrl,'WEBP',width-39,6,24,15);}}}}catch(e){console.warn('Preset logo could not be embedded in PDF',e);}doc.setFontSize(9);doc.setTextColor(86,104,88);doc.text(`Dataset: ${datasetName} | Records: ${filtered.length} | Generated: ${new Date().toLocaleString()}`,14,21);doc.text(`Active filters: ${Object.entries(filters).filter(([,v])=>v).map(([k,v])=>`${nice(k)}=${v}`).join(' · ')||'None'}${search.trim()?` | Search: ${search.trim()}`:''}`,14,27,{maxWidth:width-28});const cards=[...document.querySelectorAll('.charts-grid .chart-card')];if(cards.length){let count=0;for(const card of cards){if(count%2===0){if(count>0)doc.addPage();doc.setFontSize(10);doc.setTextColor(35,61,46);doc.text(`Dashboard charts (${count+1}–${Math.min(count+2,cards.length)} of ${cards.length})`,14,35);}const canvas=await html2canvas(card,{scale:2,backgroundColor:'#FAF8EE',useCORS:true,logging:false,allowTaint:false,windowWidth:Math.max(card.scrollWidth,card.clientWidth),windowHeight:Math.max(card.scrollHeight,card.clientHeight)});const img=canvas.toDataURL('image/png');const margin=14,gap=6,cardW=(width-margin*2-gap)/2,cardH=78,x=margin+(count%2)*(cardW+gap),y=40;doc.addImage(img,'PNG',x,y,cardW,cardH,undefined,'FAST');count++;}if(cards.length!==6){setNotice(`Note: the current view rendered ${cards.length} chart panels. The PDF will include all panels currently shown.`);}}else{doc.setFontSize(11);doc.text('No charts are currently visible. Clear filters or import records to generate charts.',14,42);}doc.addPage();doc.setFontSize(16);doc.setTextColor(35,61,46);doc.text('Filtered Data Table',14,15);doc.setFontSize(9);doc.text(`Showing ${filtered.length} records; PDF table includes up to 1,000 rows and first 12 fields. Use Excel export for the complete filtered dataset.`,14,21);autoTable(doc,{startY:26,head:[fields.slice(0,12).map(nice)],body:filtered.slice(0,1000).map(r=>fields.slice(0,12).map(k=>typeof r[k]==='object'?JSON.stringify(r[k]):String(r[k]??''))),styles:{fontSize:6,cellPadding:1.5,overflow:'linebreak'},headStyles:{fillColor:[40,117,78]},margin:{left:10,right:10}});doc.save('insightboard-vdb-visual-report.pdf');setNotice(`PDF exported with ${cards.length} chart panels and up to ${Math.min(filtered.length,1000)} data rows.`);pushActivity('PDF report exported', `${cards.length} charts · ${filtered.length.toLocaleString()} rows`, 'coral');}catch(err){console.error(err);setNotice(`PDF export failed: ${err.message}. Please retry or use Excel export.`);}finally{setBusy(false);}}
 exportHandlersRef.current = { exportPDF, exportExcel, exportCSV };

 const v2Analytics=useMemo(()=>({
  datasetName:String(datasetName||'Current dataset').slice(0,120),
  recordCount:filtered.length,
  sourceRecordCount:rows.length,
  filters:Object.fromEntries(Object.entries(filters).filter(([,value])=>Boolean(value)).map(([key,value])=>[nice(key).slice(0,80),String(value).slice(0,100)])),
  fields:fields.slice(0,30).map(key=>nice(key).slice(0,80)),
  numericMetrics:numericStats.slice(0,8).map(item=>({field:nice(item.key).slice(0,80),average:Number(item.avg.toFixed(3)),sum:Number(item.sum.toFixed(3))})),
  topCategories:chartGroups.slice(0,8).map(item=>({category:String(item.name).slice(0,80),average:Number(item.value),count:Number(item.count),total:Number(item.total)})),
  timeTrend:dateGroups.slice(-12).map(item=>({period:String(item.name).slice(0,40),value:Number(item.value)})),
  completeness:fields.slice(0,12).map(key=>({field:nice(key).slice(0,80),filledPercent:filtered.length?Math.round(filtered.filter(row=>row[key]!==null&&row[key]!==undefined&&String(row[key]).trim()!=='').length/filtered.length*100):0}))
 }),[datasetName,filtered,rows.length,filters,fields,numericStats,chartGroups,dateGroups]);

 function handleSwitchTab(tabId){
  playButtonClick();
  setActiveTab(tabId);
  setSidebarOpen(false);
 }

 const googleCalUrl = useMemo(() => {
  const start = formatIcsDateUtc(new Date(Date.now() + 3600 * 1000));
  const end = formatIcsDateUtc(new Date(Date.now() + 6300 * 1000));
  const params = new URLSearchParams({
   action: 'TEMPLATE',
   text: calendarEventDetails.title,
   details: calendarEventDetails.description,
   dates: `${start}/${end}`
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
 }, [calendarEventDetails]);

 const outlookCalUrl = useMemo(() => {
  const start = new Date(Date.now() + 3600 * 1000).toISOString();
  const end = new Date(Date.now() + 6300 * 1000).toISOString();
  const params = new URLSearchParams({
   path: '/calendar/action/compose',
   rru: 'addevent',
   subject: calendarEventDetails.title,
   body: calendarEventDetails.description,
   startdt: start,
   enddt: end
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
 }, [calendarEventDetails]);

 // Derived Observatory live metadata & cluster breakdown (computed strictly from active dataset)
 const formattedHeaderDate = useMemo(() => {
  try {
   return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase();
  } catch {
   return 'LIVE SESSION';
  }
 }, []);

 const activeTabMetaLabel = useMemo(() => {
  const map = {
   overview: 'WORKSPACE OVERVIEW',
   connector: 'DATASETS & HEY INSI',
   intelligence: preset === 'mall' ? 'EXPLORE · MALL & SALES' : 'EXPLORE · STATS HUB',
   studio: 'AI INSIGHTS & VOICE',
   compare: 'REPORTS & COMPARE',
   quotas: 'SETTINGS & QUOTAS',
   help: 'HELP & SUPPORT',
   all: 'ALL MODULES EXPANDED'
  };
  return map[activeTab] || 'WORKSPACE OVERVIEW';
 }, [activeTab, preset]);

 const timeRangeText = useMemo(() => {
  if (dateGroups.length >= 2) {
   return `${dateGroups[0].name} — ${dateGroups[dateGroups.length - 1].name}`;
  }
  if (dateGroups.length === 1) {
   return dateGroups[0].name;
  }
  return `${rows.length.toLocaleString()} active rows`;
 }, [dateGroups, rows.length]);

 const clusterField = useMemo(() => {
  return categoricalFields.find(k => /category|mall_zone|line|corridor|sector|lease_status|topic/i.test(k)) || primaryCategory;
 }, [categoricalFields, primaryCategory]);

 const clusterBreakdown = useMemo(() => {
  if (!clusterField || !filtered.length) return { slices: [], totalDistinct: 0 };
  const counts = new Map();
  filtered.forEach(r => {
   const label = String(r[clusterField] ?? '').trim() || 'Unspecified';
   counts.set(label, (counts.get(label) || 0) + 1);
  });
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = filtered.length;
  const top3 = entries.slice(0, 3).map(([name, count]) => ({
   name,
   count,
   pct: Math.round((count / total) * 100)
  }));
  const restCount = entries.slice(3).reduce((s, [, c]) => s + c, 0);
  if (restCount > 0) {
   const restName = top3.some(item => item.name.toLowerCase() === 'other') ? 'All other' : 'Other';
   top3.push({ name: restName, count: restCount, pct: Math.max(1, Math.round((restCount / total) * 100)) });
  }
  return { slices: top3, totalDistinct: entries.length };
 }, [clusterField, filtered]);

 const liveIntelligence = useMemo(() => {
  if (!filtered.length) {
   return {
    headline: 'No matching records in the current filter view.',
    summary: 'Reset active filters or broaden your search query to restore live metrics and supporting records across the dataset.',
    supportingCount: 0
   };
  }
  const leader = chartGroups[0];
  const metricLabel = primaryMetric ? nice(primaryMetric) : 'record volume';
  if (leader && primaryMetric) {
   const overallAvg = avg(primaryMetric);
   const diffPct = overallAvg ? Math.round(((leader.value - overallAvg) / overallAvg) * 100) : 0;
   const leadWord = diffPct >= 0 ? `${diffPct}% above` : `${Math.abs(diffPct)}% below`;
   return {
    headline: `${leader.name} leads ${metricLabel.toLowerCase()}.`,
    summary: `${leader.name} averages ${Number(leader.value).toLocaleString(undefined, { maximumFractionDigits: 2 })} (${leadWord} the dataset average of ${Number(overallAvg).toLocaleString(undefined, { maximumFractionDigits: 2 })}) across ${filtered.length.toLocaleString()} active records in ${datasetName}.`,
    supportingCount: filtered.length
   };
  }
  return {
   headline: `${filtered.length.toLocaleString()} active records analyzed across ${fields.length} fields.`,
   summary: `All charts, filters, and export tables are synchronized live with ${datasetName}. Open the supporting data table or AI insights workspace to inspect deeper patterns.`,
   supportingCount: filtered.length
  };
 }, [filtered, chartGroups, primaryMetric, datasetName, fields.length]);

 const activeFilterCount = useMemo(() => {
  return Object.values(filters).filter(Boolean).length + (search.trim() ? 1 : 0);
 }, [filters, search]);

 const primaryTrendSeries = useMemo(() => {
  if (dateGroups.length > 1) return dateGroups;
  return chartGroups.map(g => ({ name: g.name, value: g.value }));
 }, [dateGroups, chartGroups]);

 const primaryNavItems = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'connector', label: 'Datasets & INSI', icon: Database, testId: 'tab-universal-connector' },
  { id: 'intelligence', label: 'Explore & Retail', icon: Compass },
  { id: 'studio', label: 'AI & Voice Studio', icon: Sparkles },
  { id: 'compare', label: 'Compare & Reports', icon: GitCompareArrows }
 ];

 const chartProps={margin:{top:8,right:12,left:0,bottom:4}};

 return <div className={`app-shell theme-${theme}`}>
  <InsiPetBot
   datasetName={datasetName}
   recordCount={filtered.length}
   emptyDashboard={filtered.length===0}
   rows={filtered}
   fields={fields}
   onVoiceCommandAction={handleVoiceCommandAction}
  />
  {bootSplash&&(
   <div className="poweron-splash" onClick={()=>setBootSplash(false)} role="status" aria-label="InsightBoard VDB Power-On Intro">
    <div className="poweron-card">
     <div className="poweron-brand-mark"><BarChart3 size={28}/></div>
     <div className="poweron-made-in-india">
      <span className="tricolor-bar" aria-hidden="true"/>
      <span>MADE IN INDIA</span>
      <span className="tricolor-bar" aria-hidden="true"/>
     </div>
     <h2 className="poweron-title">InsightBoard VDB</h2>
     <p className="poweron-tagline">Dashboard that works for you</p>
    </div>
   </div>
  )}

  {/* Desktop Sidebar + Mobile/Tablet Slide-Over Drawer */}
  <aside className={`obs-sidebar ${sidebarOpen?'open':''}`} aria-label="Workspace navigation">
   <div className="obs-brand">
    <span className="obs-brand-bar" aria-hidden="true"/>
    <div className="obs-brand-text">
     <strong>INSIGHT</strong>
     <div className="obs-brand-sub"><span>BOARD</span><span>/</span><span>DATA INTELLIGENCE</span></div>
    </div>
    <button type="button" className="obs-drawer-close" onClick={()=>setSidebarOpen(false)} aria-label="Close navigation menu">
     <X size={16}/>
    </button>
   </div>

   <div className="obs-side-section">WORKSPACE</div>
   <nav className="obs-nav-list" aria-label="Primary workspace sections">
    {primaryNavItems.map(item => {
     const IconComp = item.icon;
     const isActive = activeTab === item.id;
     return (
      <button
       key={item.id}
       type="button"
       className={`obs-nav-btn workspace-tab-btn ${isActive ? 'active' : ''}`}
       onClick={() => handleSwitchTab(item.id)}
       data-testid={item.testId}
      >
       <IconComp size={16}/>
       <span>{item.label}</span>
      </button>
     );
    })}
   </nav>

   <div className="obs-side-section">MANAGE</div>
   <nav className="obs-nav-list" aria-label="Workspace management">
    <button
     type="button"
     className={`obs-nav-btn workspace-tab-btn ${activeTab === 'quotas' ? 'active' : ''}`}
     onClick={() => handleSwitchTab('quotas')}
    >
     <Gauge size={16}/>
     <span>Usage &amp; Quotas</span>
    </button>
    <button
     type="button"
     className={`obs-nav-btn workspace-tab-btn ${activeTab === 'help' ? 'active' : ''}`}
     onClick={() => handleSwitchTab('help')}
    >
     <HelpCircle size={16}/>
     <span>Help &amp; Dossier</span>
    </button>
    <button
     type="button"
     className={`obs-nav-btn ${activeTab === 'all' ? 'active' : ''}`}
     onClick={() => handleSwitchTab(activeTab === 'all' ? 'overview' : 'all')}
    >
     <Layers3 size={16}/>
     <span>{activeTab === 'all' ? 'Compact view' : 'Expand all'}</span>
    </button>
   </nav>

   <div className="obs-sidebar-spacer"/>

   {/* Preserved Legacy Live Data Status Card */}
   <div className="obs-data-status" aria-label="Active dataset status">
    <span className="obs-status-dot" aria-hidden="true"/>
    <div className="obs-data-status-copy">
     <b>{logoTitle}</b>
     <small>{filtered.length.toLocaleString()} / {rows.length.toLocaleString()} rows · {fields.length} fields</small>
    </div>
   </div>

   <div className="obs-workspace-card">
    <span className="obs-avatar" aria-hidden="true">DH</span>
    <div className="obs-workspace-card-copy">
     <strong>Dipayan&apos;s workspace</strong>
     <small>INSIGHTBOARD VDB · v{APP_VERSION}</small>
    </div>
   </div>
  </aside>
  {sidebarOpen && <div className="obs-scrim" onClick={() => setSidebarOpen(false)}/>}

  {/* Tablet & Mobile Top Navigation Header */}
  <header className="obs-mobile-header">
   <div className="obs-mobile-toprow">
    <div className="obs-brand">
     <span className="obs-brand-bar" aria-hidden="true"/>
     <div className="obs-brand-text">
      <strong>INSIGHT</strong>
      <div className="obs-brand-sub"><span>BOARD</span><span>/</span><span>DATA INTELLIGENCE</span></div>
     </div>
    </div>
    <div className="obs-mobile-header-actions">
     <button
      type="button"
      className="obs-menu-trigger"
      onClick={() => { playButtonClick(); setSidebarOpen(v => !v); }}
      aria-expanded={sidebarOpen}
      aria-label="Open workspace menu"
     >
      <span>Menu</span>
      <ChevronDown size={14}/>
     </button>
     <button
      type="button"
      className="obs-avatar"
      onClick={() => handleSwitchTab('studio')}
      title="Account, AI Studio & Preferences"
      aria-label="Open account and AI studio"
     >
      DH
     </button>
    </div>
   </div>
   <nav className="obs-tablet-tabs" aria-label="Tablet module tabs">
    {primaryNavItems.map(item => (
     <button
      key={item.id}
      type="button"
      className={`obs-tablet-tab ${activeTab === item.id ? 'active' : ''}`}
      onClick={() => handleSwitchTab(item.id)}
     >
      {item.label}
     </button>
    ))}
   </nav>
  </header>

  {/* Main Observatory Workspace Canvas */}
  <main className="obs-main">
   <div className="obs-content">
    {/* Editorial Date & Status Metadata Bar */}
    <div className="obs-meta-bar">
     <div className="obs-meta-date">{formattedHeaderDate} &nbsp;/&nbsp; {activeTabMetaLabel}</div>
     <div className="obs-meta-right">
      <span className="obs-live-tag">MADE IN INDIA · v{APP_VERSION}</span>
      <button
       type="button"
       className="obs-icon-pill-btn"
       onClick={() => { playButtonClick(); setTheme(theme === 'light' ? 'dark' : 'light'); }}
       aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
       title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
       {theme === 'light' ? <Moon size={14}/> : <Sun size={14}/>}
       <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
      </button>
      <button
       type="button"
       className="obs-icon-pill-btn"
       onClick={() => { playButtonClick(); setCalendarDrawerOpen(v => !v); setCalendarSavedToast(''); }}
       aria-expanded={calendarDrawerOpen}
       data-testid="add-to-calendar-toggle"
       title="Schedule Dataset Review in Calendar"
      >
       <CalendarPlus size={14}/>
       <span>Calendar</span>
      </button>
      <button
       type="button"
       className="obs-avatar obs-desktop-avatar"
       onClick={() => handleSwitchTab('studio')}
       title="Account & AI Studio"
       aria-label="Account and AI Studio"
      >
       DH
      </button>
     </div>
    </div>

    {/* Editorial Display Headline */}
    <section className="obs-hero">
     <h1>Your data, in a <em>clearer orbit.</em></h1>
     <p>
      {preset === 'mall'
       ? 'Explore signals, compare datasets, and turn Shopping Mall & Retail Sales data into decisions.'
       : preset === 'metro'
       ? 'Explore Hyderabad Metro Rail station signals, corridor analytics, and instant station announcements.'
       : preset === 'blackcoffer'
       ? 'Explore global sector intensity, PESTLE trends, and regional signals from Blackcoffer Global Insight.'
       : `Explore signals for "${datasetName}" (${fields.length} detected fields) with live filters, AI insights, and multi-format export.`}
     </p>
    </section>

    {/* Control Strip: Active Dataset, Time Range, Last Refreshed, Export CTA */}
    <section className="obs-control-strip" aria-label="Dataset and export controls">
     <div className="obs-control-group">
      <label className="obs-control-label" htmlFor="obs-dataset-select">ACTIVE DATASET</label>
      <div className="obs-control-box">
       <div className="obs-dataset-select-row">
        <select
         id="obs-dataset-select"
         value={preset}
         onChange={e => switchPreset(e.target.value)}
         disabled={busy}
        >
         <option value="mall">Shopping Mall &amp; Retail Sales</option>
         <option value="metro">Hyderabad Metro Rail</option>
         <option value="blackcoffer">Blackcoffer — Global Insight</option>
         {(preset === 'custom' || Boolean(customDataset.rows)) && (
          <option value="custom">Imported Data{customDataset.name ? ` (${customDataset.name})` : ''}</option>
         )}
        </select>
        <ChevronDown size={15}/>
       </div>
       <span className="obs-control-sub">
        {rows.length.toLocaleString()} records · {preset === 'custom' ? 'Uploaded CSV/JSON' : 'JSON source'}
       </span>
      </div>
     </div>

     <div className="obs-control-group">
      <span className="obs-control-label">TIME RANGE</span>
      <div className="obs-control-box">
       <span className="obs-time-value">{timeRangeText}</span>
       <span className="obs-control-sub">{dateField ? `Detected from ${nice(dateField)}` : `${fields.length} schema columns`}</span>
      </div>
     </div>

     <div className="obs-control-group obs-refreshed-group">
      <span className="obs-control-label">LAST REFRESHED</span>
      <div className="obs-refreshed-box">
       <span className="obs-refreshed-value">Today, {formatClockTime(lastRefreshedAt)}</span>
      </div>
     </div>

     <div className="obs-export-wrap" ref={exportMenuRef}>
      <button
       type="button"
       className="obs-btn-primary"
       onClick={() => { playButtonClick(); setExportMenuOpen(v => !v); }}
       aria-expanded={exportMenuOpen}
       aria-haspopup="menu"
       disabled={busy}
      >
       <ArrowUpRight size={15}/>
       <span>{busy ? 'Preparing…' : 'Export report'}</span>
      </button>

      {exportMenuOpen && (
       <div className="obs-export-menu" role="menu" aria-label="Export and import options">
        <button type="button" className="obs-export-menu-item" role="menuitem" onClick={exportPDF} disabled={busy}>
         <FileText size={15}/>
         <span>Export PDF + 6 Charts</span>
        </button>
        <button type="button" className="obs-export-menu-item" role="menuitem" onClick={exportExcel}>
         <FileSpreadsheet size={15}/>
         <span>Export Excel (.xlsx)</span>
        </button>
        <button type="button" className="obs-export-menu-item" role="menuitem" onClick={exportCSV}>
         <Download size={15}/>
         <span>Export CSV (.csv)</span>
        </button>
        <div className="obs-export-divider"/>
        <label className="obs-export-menu-item" role="menuitem">
         <Upload size={15}/>
         <span>Import JSON / CSV file…</span>
         <input type="file" accept=".json,.csv,application/json,text/csv" onChange={importFile} />
        </label>
        <button
         type="button"
         className="obs-export-menu-item"
         role="menuitem"
         onClick={() => {
          setExportMenuOpen(false);
          setCalendarDrawerOpen(true);
          setCalendarSavedToast('');
         }}
        >
         <CalendarPlus size={15}/>
         <span>Schedule Calendar (.ics)</span>
        </button>
        <a
         className="obs-export-menu-item"
         role="menuitem"
         href="https://github.com/Dipayanhaldar/insightboard-dual-dataset"
         target="_blank"
         rel="noopener noreferrer"
         onClick={() => setExportMenuOpen(false)}
        >
         <GitHubLogo size={15}/>
         <span>Open GitHub Repository</span>
        </a>
       </div>
      )}
     </div>
    </section>

    {/* Preserved Legacy Dataset Identity, Custom Logo Upload & Authentic Hyderabad Metro Station Announcement Bar */}
    <section className="obs-dataset-identity-bar" aria-label="Dataset identity and station announcement controls">
     <div className="obs-dataset-brand-left">
      {customLogo ? (
       <img className="obs-dataset-logo-img" src={customLogo} alt={`${logoTitle} custom logo`} />
      ) : preset === 'metro' ? (
       <img className="obs-dataset-logo-img" src="/assets/hyderabad-metro-logo.webp" alt="Hyderabad Metro logo" />
      ) : preset === 'blackcoffer' ? (
       <img className="obs-dataset-logo-img" src={blackcofferLogoUrl} alt="Blackcoffer Global Insight logo" />
      ) : (
       <div className={`obs-dataset-emblem ${preset === 'mall' ? 'mall' : 'custom'}`} aria-hidden="true">
        {preset === 'mall' ? <Building2 size={20}/> : <Database size={20}/>}
       </div>
      )}
      <div className="obs-dataset-identity-copy">
       <div className="obs-dataset-title-row">
        <strong>{logoTitle}</strong>
        <span className="obs-dataset-schema-pill">{rows.length.toLocaleString()} records · {fields.length} fields · Schema auto-detected</span>
       </div>
       <div className="obs-dataset-sub-actions">
        <label className="obs-inline-link-action">
         <Upload size={12}/>
         <span>{customLogo ? 'Change custom logo' : 'Upload custom logo'}</span>
         <input type="file" accept="image/*" onChange={handleLogoUpload} />
        </label>
        {customLogo && (
         <button type="button" className="obs-inline-link-action" onClick={clearCustomLogo}>
          <RotateCcw size={12}/>
          <span>Reset logo</span>
         </button>
        )}
        <span className="obs-inline-divider" aria-hidden="true">·</span>
        <button
         type="button"
         className={`obs-preset-pill ${preset === 'mall' ? 'active' : ''}`}
         onClick={() => void switchPreset('mall')}
         disabled={busy}
        >
         Shopping Mall &amp; Retail
        </button>
        <button
         type="button"
         className={`obs-preset-pill ${preset === 'metro' ? 'active' : ''}`}
         onClick={() => void switchPreset('metro')}
         disabled={busy}
        >
         <Volume2 size={12}/>
         <span>Hyderabad Metro + Station Announcement</span>
        </button>
        <button
         type="button"
         className={`obs-preset-pill ${preset === 'blackcoffer' ? 'active' : ''}`}
         onClick={() => void switchPreset('blackcoffer')}
         disabled={busy}
        >
         <Globe2 size={12}/>
         <span>Blackcoffer Global</span>
        </button>
       </div>
      </div>
     </div>

     <div className="obs-dataset-brand-right">
      {preset === 'metro' ? (
       <div className="obs-metro-audio-box" data-testid="hyderabad-metro-announcement-bar">
        <div className="obs-metro-audio-controls">
         <button
          type="button"
          className="obs-btn-primary"
          style={{ minHeight: 36, padding: '6px 13px', fontSize: 12 }}
          onClick={() => void playMetroAnnouncement({ forceReplay: true })}
         >
          <Volume2 size={14}/>
          <span>{audioPlaying ? 'Replay Station Announcement' : 'Play Station Announcement'}</span>
         </button>
         {audioPlaying && (
          <button
           type="button"
           className="obs-btn-secondary"
           onClick={stopMetroAnnouncement}
          >
           <X size={13}/>
           <span>Stop</span>
          </button>
         )}
        </div>
        <audio
         className="obs-metro-audio-player"
         controls
         preload="metadata"
         src={metroAnnouncementUrl || '/assets/hyderabad-metro-announcement.mp3'}
         aria-label="Hyderabad Metro Station Announcement Audio Player"
        />
        {audioStatus && <small className="obs-metro-status-text">{audioStatus}</small>}
       </div>
      ) : (
       <div className="obs-quick-export-strip" aria-label="Quick dataset export actions">
        <button type="button" className="obs-btn-secondary" onClick={exportPDF} disabled={busy}>
         <FileText size={13}/><span>PDF (6 Charts)</span>
        </button>
        <button type="button" className="obs-btn-secondary" onClick={exportExcel}>
         <FileSpreadsheet size={13}/><span>Excel</span>
        </button>
        <button type="button" className="obs-btn-secondary" onClick={exportCSV}>
         <Download size={13}/><span>CSV</span>
        </button>
       </div>
      )}
     </div>
    </section>

    {/* Restored Legacy Hyderabad Metro Corridor Filter, Live Station Announcement Cue & Reference Source Dossier */}
    {preset === 'metro' && (
     <section className="obs-metro-corridor-strip" data-testid="hyderabad-metro-corridor-strip" aria-label="Hyderabad Metro corridors and station announcement reference">
      <div className="obs-metro-corridor-top">
       <div className="obs-corridor-chips" role="group" aria-label="Filter Hyderabad Metro stations by corridor line">
        <span className="obs-corridor-kicker"><TrainFront size={13}/> CORRIDORS</span>
        <button
         type="button"
         className={`obs-corridor-chip ${!filters.metro_line ? 'active' : ''}`}
         onClick={() => { playButtonClick(); setFilters(p => ({ ...p, metro_line: '' })); setPage(1); }}
        >
         <span>All Lines ({rows.length})</span>
        </button>
        {metroLineStats.map(({ line, count }) => {
         const dotTone = /red/i.test(line) ? 'red' : /blue/i.test(line) ? 'blue' : 'green';
         const isSelected = filters.metro_line === line;
         return (
          <button
           key={line}
           type="button"
           className={`obs-corridor-chip ${isSelected ? 'active' : ''}`}
           onClick={() => {
            playButtonClick();
            setFilters(p => ({ ...p, metro_line: isSelected ? '' : line }));
            setPage(1);
            pushActivity('Metro corridor filtered', `${isSelected ? 'All lines' : line}`, 'green');
           }}
          >
           <i className={`obs-line-dot ${dotTone}`} aria-hidden="true"/>
           <span>{line} ({count})</span>
          </button>
         );
        })}
       </div>
       <div className="obs-metro-corridor-right">
        {activeMetroStation && (
         <span className="obs-metro-cue">
          Next station: <strong>{activeMetroStation.station || activeMetroStation.name}</strong> · {activeMetroStation.metro_line}
         </span>
        )}
        <button
         type="button"
         className="obs-inline-link-action"
         onClick={() => { playButtonClick(); setMetroSourceOpen(v => !v); }}
         aria-expanded={metroSourceOpen}
        >
         <Info size={12}/>
         <span>{metroSourceOpen ? 'Hide dataset source' : 'Dataset source & notes'}</span>
        </button>
       </div>
      </div>
      {metroSourceOpen && hyderabadDataset?.dataset && (
       <div className="obs-metro-source-panel">
        <p><strong>{hyderabadDataset.dataset.title}:</strong> {hyderabadDataset.dataset.description}</p>
        <div className="obs-metro-source-links">
         <span>Source: <strong>{hyderabadDataset.dataset.source?.name}</strong> ({hyderabadDataset.dataset.city}, {hyderabadDataset.dataset.state}, {hyderabadDataset.dataset.country})</span>
         {hyderabadDataset.dataset.source?.url && (
          <a href={hyderabadDataset.dataset.source.url} target="_blank" rel="noopener noreferrer">
           Open GIS Reference <ArrowUpRight size={11}/>
          </a>
         )}
         {hyderabadDataset.dataset.source?.government_open_data_portal && (
          <a href={hyderabadDataset.dataset.source.government_open_data_portal} target="_blank" rel="noopener noreferrer">
           Telangana Open Data <ArrowUpRight size={11}/>
          </a>
         )}
        </div>
       </div>
      )}
     </section>
    )}

    {/* Calendar Drawer (Preserved) */}
    {calendarDrawerOpen && (
     <section
      className="obs-calendar-drawer"
      aria-label="Add Dataset Executive Review to Calendar"
      data-testid="calendar-drawer"
     >
      <div className="obs-calendar-drawer-head">
       <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <CalendarPlus size={18} style={{ color: 'var(--obs-green)' }} />
        <strong>Schedule Dataset Executive Review</strong>
       </div>
       <button type="button" className="obs-btn-secondary" onClick={() => setCalendarDrawerOpen(false)} aria-label="Close calendar drawer">
        <X size={15} />
       </button>
      </div>
      <div style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--obs-ink)' }}>
       <div><strong>Auto-Fetched Title:</strong> {calendarEventDetails.title}</div>
       <div style={{ marginTop: 4, color: 'var(--obs-muted)' }}>
        <strong>KPI Summary:</strong> {calendarEventDetails.description}
       </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
       <button
        type="button"
        className="obs-btn-primary"
        style={{ minHeight: 38, padding: '8px 14px' }}
        onClick={handleDownloadUniversalIcs}
        data-testid="download-ics-btn"
       >
        <Download size={14} />
        <span>Download Universal .ICS</span>
       </button>
       <a className="obs-btn-secondary" href={googleCalUrl} target="_blank" rel="noopener noreferrer">
        <CalendarPlus size={14} />
        <span>Google Calendar</span>
        <ArrowUpRight size={12} />
       </a>
       <a className="obs-btn-secondary" href={outlookCalUrl} target="_blank" rel="noopener noreferrer">
        <CalendarPlus size={14} />
        <span>Microsoft Outlook</span>
        <ArrowUpRight size={12} />
       </a>
      </div>
      {calendarSavedToast && (
       <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--obs-green)', fontWeight: 600 }}>
        <Check size={14} />
        <span>{calendarSavedToast}</span>
       </div>
      )}
     </section>
    )}

    {busy && <div className="notice" role="status">Loading selected dataset…</div>}
    {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={14}/></button></div>}

    {/* 4 Tinted Observatory KPI Cards */}
    <section className="kpi-grid" aria-label="Key performance metrics">
     <Kpi
      label="Total records"
      value={filtered.length.toLocaleString()}
      sub={filtered.length === rows.length ? `All ${rows.length.toLocaleString()} rows active` : `${Math.round((filtered.length / Math.max(1, rows.length)) * 100)}% of ${rows.length.toLocaleString()} rows`}
      tone="green"
     />
     <Kpi
      label="Fields detected"
      value={fields.length.toLocaleString()}
      sub={`${numericFields.length} numeric · ${categoricalFields.length} categorical`}
      tone="coral"
     />
     <Kpi
      label={primaryCategory ? nice(primaryCategory) : 'Categories'}
      value={primaryCategory ? new Set(filtered.map(r => String(r[primaryCategory] ?? '')).filter(Boolean)).size.toLocaleString() : '—'}
      sub={primaryCategory ? `Distinct ${nice(primaryCategory).toLowerCase()} segments` : 'No categorical field detected'}
      tone="ochre"
     />
     <Kpi
      label={primaryMetric ? `Avg. ${nice(primaryMetric)}` : 'Numeric fields'}
      value={primaryMetric ? Number(avg(primaryMetric)).toLocaleString(undefined, { maximumFractionDigits: 2 }) : numericFields.length.toLocaleString()}
      sub={primaryMetric ? `Sum: ${filtered.reduce((s, r) => s + (Number(r[primaryMetric]) || 0), 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}` : 'Weighted dataset metric'}
      tone="sage"
     />
    </section>

    {/* REFINE VIEW — Dynamic Schema Filters & Live Search / Hey INSI Command Input */}
    <section className="obs-refine-panel" aria-label="Refine view filters">
     <div className="obs-refine-head">
      <div className="obs-refine-left">
       <span className="obs-refine-kicker">REFINE VIEW</span>
       <div className="obs-search-inline">
        <Search size={14}/>
        <input
         ref={searchInputRef}
         value={search}
         onChange={e => { setSearch(e.target.value); setPage(1); }}
         onKeyDown={e => {
          if (e.key === 'Enter' && search.trim()) {
           const q = search.trim();
           if (/^(?:hey\b|hi\b|hello\b|wake\b|nci\b|insi\b|nc\b|switch\b|show\b|open\b|export\b|dark\b|light\b|dance\b|flex\b|roam\b|reset\b|hyderabad\b)/i.test(q) && typeof window.insiExecuteCommand === 'function') {
            e.preventDefault();
            const cmd = q;
            setSearch('');
            window.insiExecuteCommand(cmd);
           }
          }
         }}
         placeholder={`Search ${fields.slice(0, 3).map(nice).join(', ') || 'records'} or run Hey Inci…`}
         aria-label="Search dataset records or run INSI command"
        />
        <kbd className="obs-kbd-hint" title="Press / to search">/</kbd>
       </div>
      </div>
      <div className="obs-refine-actions">
       <label className="obs-btn-secondary" style={{ position: 'relative', cursor: 'pointer', minHeight: 32, padding: '5px 10px', fontSize: 12 }}>
        <Upload size={13}/>
        <span>Import JSON / CSV</span>
        <input type="file" accept=".json,.csv,application/json,text/csv" onChange={importFile} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
       </label>
       <button type="button" className="obs-btn-secondary" style={{ minHeight: 32, padding: '5px 10px', fontSize: 12 }} onClick={handleSaveCurrentView} title="Save active dataset and filters to this browser">
        <Bookmark size={12}/>
        <span>Save view</span>
       </button>
       {savedView && (
        <button type="button" className="obs-btn-secondary" style={{ minHeight: 32, padding: '5px 10px', fontSize: 12 }} onClick={() => void handleRestoreSavedView()} title="Restore your last saved filter view">
         <RotateCcw size={12}/>
         <span>Load saved</span>
        </button>
       )}
       <button type="button" className="obs-reset-text-btn" onClick={reset}>
        Reset{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
       </button>
      </div>
     </div>

     <div className="obs-filter-grid">
      {filterFields.map(key => (
       <label className="obs-filter-item" key={key}>
        <span>{nice(key)}</span>
        <div className="obs-filter-select-wrap">
         <select
          value={filters[key] || ''}
          onChange={e => {
           playButtonClick();
           const nextVal = e.target.value;
           setFilters(p => ({ ...p, [key]: nextVal }));
           setPage(1);
           pushActivity('Filter updated', `${nice(key)}: ${nextVal || 'All'}`, 'ochre');
          }}
         >
          <option value="">All {nice(key).toLowerCase()}</option>
          {(options[key] || []).map(v => <option key={v} value={v}>{v}</option>)}
         </select>
         <ChevronDown size={13}/>
        </div>
       </label>
      ))}
     </div>
    </section>

    {/* Module Views (Preserved & Restyled) */}
    {(activeTab === 'connector' || activeTab === 'all') && (
     <UniversalConnectorHub
      rows={rows}
      fields={fields}
      datasetName={datasetName}
      preset={preset}
      onLoadDataset={setDataset}
      onSwitchPreset={switchPreset}
      onParseCsv={parseCSV}
      onAutomateWebsiteTask={executeWebsiteAutomation}
     />
    )}

    {(activeTab === 'intelligence' || activeTab === 'all') && (
     <RetailCommandCenter rows={filtered} fields={fields} datasetName={datasetName} preset={preset} />
    )}

    {(activeTab === 'studio' || activeTab === 'all') && (
     <V2Workspace
      analytics={v2Analytics}
      rows={rows}
      fields={fields}
      numericFields={numericFields}
      datasetName={datasetName}
      sourceIsUploaded={preset === 'custom'}
     />
    )}

    {(activeTab === 'compare' || activeTab === 'all') && (
     <DatasetCompare rows={rows} datasetName={datasetName} />
    )}

    {(activeTab === 'quotas' || activeTab === 'all') && (
     <>
      <section className="obs-settings-grid" aria-label="Workspace settings">
       <div className="obs-panel-card">
        <h3>Workspace appearance &amp; layout</h3>
        <p>Customize display theme, module visibility, and calendar schedule exports.</p>
        <div className="obs-setting-row">
         <div>
          <strong>Theme mode</strong>
          <small>Observatory light palette is default; dark mode remains available.</small>
         </div>
         <button
          type="button"
          className="obs-btn-secondary"
          onClick={() => { playButtonClick(); setTheme(theme === 'light' ? 'dark' : 'light'); }}
         >
          {theme === 'light' ? <Moon size={14}/> : <Sun size={14}/>}
          <span>{theme === 'light' ? 'Switch to Dark' : 'Switch to Light'}</span>
         </button>
        </div>
        <div className="obs-setting-row">
         <div>
          <strong>Workspace density</strong>
          <small>View one focused module at a time or expand all modules together.</small>
         </div>
         <button
          type="button"
          className="obs-btn-secondary"
          onClick={() => handleSwitchTab(activeTab === 'all' ? 'overview' : 'all')}
         >
          <Layers3 size={14}/>
          <span>{activeTab === 'all' ? 'Compact view' : 'Expand all modules'}</span>
         </button>
        </div>
       </div>
       <div className="obs-panel-card">
        <h3>Quick exports &amp; calendar sync</h3>
        <p>Export the currently filtered dataset or generate a universal .ICS review invite.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
         <button type="button" className="obs-btn-primary" style={{ minHeight: 38, padding: '8px 14px' }} onClick={exportPDF} disabled={busy}>
          <FileText size={14}/><span>PDF + 6 Charts</span>
         </button>
         <button type="button" className="obs-btn-secondary" onClick={exportExcel}>
          <FileSpreadsheet size={14}/><span>Excel</span>
         </button>
         <button type="button" className="obs-btn-secondary" onClick={exportCSV}>
          <Download size={14}/><span>CSV</span>
         </button>
         <button type="button" className="obs-btn-secondary" onClick={() => { setCalendarDrawerOpen(true); setCalendarSavedToast(''); }}>
          <CalendarPlus size={14}/><span>Calendar</span>
         </button>
        </div>
       </div>
      </section>
      <UsageQuotasPanel />
     </>
    )}

    {activeTab === 'help' && (
     <section className="obs-settings-grid" aria-label="Help and support">
      <div className="obs-panel-card">
       <h3>Documentation &amp; Project Dossier</h3>
       <p>Access the InsightBoard VDB documentation, GitHub source repository, and live release policy.</p>
       <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
        <a
         className="obs-btn-primary"
         style={{ minHeight: 38, padding: '8px 14px', textDecoration: 'none' }}
         href="https://app.notion.com/p/405a0f05cdd281a4a971fd32474e0fbd"
         target="_blank"
         rel="noopener noreferrer"
        >
         <BookOpen size={14}/><span>Open Project Dossier</span><ArrowUpRight size={13}/>
        </a>
        <a
         className="obs-btn-secondary"
         href="https://github.com/Dipayanhaldar/insightboard-dual-dataset"
         target="_blank"
         rel="noopener noreferrer"
        >
         <GitHubLogo size={14}/><span>GitHub Repository</span><ArrowUpRight size={13}/>
        </a>
       </div>
      </div>
      <div className="obs-panel-card">
       <h3>Hands-free &ldquo;Hey Inci&rdquo; Voice Assistant</h3>
       <p>Say &ldquo;Hey Inci&rdquo; anytime to summon the INSI Dove assistant, or type commands in the Refine View search bar and press Enter.</p>
       <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--obs-muted)', lineHeight: 1.7 }}>
        <li>&ldquo;Hey Inci, switch to Hyderabad Metro&rdquo; or &ldquo;play metro station announcement&rdquo;</li>
        <li>&ldquo;Hey Inci, download PDF&rdquo;, &ldquo;download Excel&rdquo;, or &ldquo;download CSV&rdquo;</li>
        <li>&ldquo;Hey Inci, generate summary&rdquo; or &ldquo;stand on Project Dossier&rdquo;</li>
       </ul>
      </div>
     </section>
    )}

    {/* Overview: 6 Schema-Aware Charts + Intelligence & Recent Activity + Records Table */}
    {(activeTab === 'overview' || activeTab === 'all') && (
     <>
      {filtered.length === 0 ? (
       <div className="empty-state">
        <Search size={28}/>
        <h3>No matching records</h3>
        <p>Try another search or reset filters to restore charts and supporting evidence.</p>
        <button type="button" className="obs-btn-primary" onClick={reset}>Reset filters</button>
       </div>
      ) : (
       <section className="charts-grid obs-six-charts" aria-label="Interactive data visualizations">
        {/* Chart 1: Primary Trend / Signal Intensity over Time */}
        <ChartCard
         title={dateField && dateGroups.length > 1 ? `${nice(primaryMetric || 'Records')} over ${nice(dateField)}` : `${nice(primaryMetric || 'Records')} profile`}
         subtitle={dateField && dateGroups.length > 1 ? `Trend across ${nice(dateField).toLowerCase()} · ${datasetName}` : `Distribution across top ${nice(primaryCategory || 'segments').toLowerCase()}`}
         tag={primaryMetric ? nice(primaryMetric).split(' ')[0].toUpperCase() : 'SIGNAL'}
        >
         <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={primaryTrendSeries} {...chartProps}>
           <defs>
            <linearGradient id="obsAreaGrad" x1="0" y1="0" x2="0" y2="1">
             <stop offset="5%" stopColor="#28754E" stopOpacity={0.22}/>
             <stop offset="95%" stopColor="#28754E" stopOpacity={0.02}/>
            </linearGradient>
           </defs>
           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD7C6"/>
           <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#566858' }} tickFormatter={chartTick} interval="preserveStartEnd" minTickGap={14}/>
           <YAxis tick={{ fontSize: 10, fill: '#566858' }} width={58}/>
           <Tooltip/>
           <Area type="monotone" dataKey="value" name={primaryMetric ? nice(primaryMetric) : 'Records'} stroke="#28754E" strokeWidth={2.2} fill="url(#obsAreaGrad)" dot={{ r: 3.5, fill: '#28754E', stroke: '#FAF8EE', strokeWidth: 1.5 }} activeDot={{ r: 5, fill: '#28754E' }}/>
          </AreaChart>
         </ResponsiveContainer>
        </ChartCard>

        {/* Chart 2: Where Signals Cluster (Donut + Monospace Breakdown) */}
        <ChartCard
         title="Where records cluster"
         subtitle={`Share of records by ${clusterField ? nice(clusterField).toLowerCase() : 'category'}`}
         bodyClass="obs-donut-body"
        >
         <div className="obs-donut-layout">
          <div className="obs-donut-chart-box">
           <ResponsiveContainer width="100%" height="100%">
            <PieChart>
             <Pie
              data={clusterBreakdown.slices}
              dataKey="count"
              nameKey="name"
              innerRadius="58%"
              outerRadius="82%"
              paddingAngle={2}
              stroke="#FAF8EE"
              strokeWidth={2}
             >
              {clusterBreakdown.slices.map((entry, idx) => (
               <Cell key={`${entry.name}-${idx}`} fill={COLORS[idx % 4]}/>
              ))}
             </Pie>
             <Tooltip formatter={(val, name) => [`${val} records`, name]}/>
            </PieChart>
           </ResponsiveContainer>
           <div className="obs-donut-center">
            <strong>{clusterBreakdown.totalDistinct}</strong>
            <span>{clusterField ? nice(clusterField).split(' ').slice(-1)[0] : 'GROUPS'}</span>
           </div>
          </div>
          <div className="obs-donut-legend" aria-label="Cluster breakdown">
           {clusterBreakdown.slices.map((entry, idx) => (
            <div className="obs-donut-legend-row" key={`${entry.name}-${idx}`}>
             <div className="obs-donut-legend-name">
              <i style={{ background: COLORS[idx % 4] }} aria-hidden="true"/>
              <span title={entry.name}>{entry.name}</span>
             </div>
             <span className="obs-donut-legend-pct">{entry.pct}%</span>
            </div>
           ))}
          </div>
         </div>
        </ChartCard>

        {/* Full-Width Observatory Intelligence + Recent Activity Split */}
        <div className="obs-charts-divider-slot">
         <div className="obs-insights-row">
          <article className="obs-intelligence-card" aria-label="InsightBoard live intelligence">
           <div>
            <div className="obs-intel-kicker">
             <i aria-hidden="true"/>
             <span>INSIGHTBOARD INTELLIGENCE</span>
            </div>
            <h2>{liveIntelligence.headline}</h2>
            <p>{liveIntelligence.summary}</p>
           </div>
           <div className="obs-intel-actions">
            <button
             type="button"
             className="obs-evidence-btn"
             onClick={() => { playButtonClick(); setTableOpen(true); }}
            >
             {liveIntelligence.supportingCount.toLocaleString()} SUPPORTING RECORDS
            </button>
            <button
             type="button"
             className="obs-evidence-btn"
             onClick={() => handleSwitchTab('studio')}
            >
             EVIDENCE LINKED
            </button>
           </div>
          </article>

          <section className="obs-activity-card" aria-label="Recent workspace activity">
           <div className="obs-activity-head">
            <h2>Recent activity</h2>
            <span>WORKSPACE HISTORY</span>
           </div>
           <ul className="obs-activity-list">
            {activityLog.slice(0, 4).map(item => (
             <li className="obs-activity-item" key={item.id}>
              <div className="obs-activity-left">
               <span className={`obs-activity-dot ${item.tone}`} aria-hidden="true"/>
               <div>
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
               </div>
              </div>
              <span className="obs-activity-time">{item.time}</span>
             </li>
            ))}
           </ul>
          </section>
         </div>

         <div className="obs-subcharts-head">
          <div>
           <h2>Schema-aware breakdown</h2>
           <p>Additional synchronized charts included automatically in PDF + 6 Charts exports.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
           <button type="button" className="obs-btn-secondary" onClick={() => { playButtonClick(); setTableOpen(v => !v); }}>
            <Database size={14}/>
            <span>{tableOpen ? 'Hide Data Table' : `Open Data Table (${filtered.length.toLocaleString()} rows)`}</span>
           </button>
          </div>
         </div>
        </div>

        {/* Chart 3: Primary Metric by Primary Category (with legacy Average / Totals mode switch) */}
        <ChartCard
         title={primaryMetric ? `${chart3Mode === 'total' ? 'Total ' : ''}${nice(primaryMetric)} by ${nice(primaryCategory || 'record')}` : `Records by ${nice(primaryCategory || 'record')}`}
         subtitle={primaryMetric ? (chart3Mode === 'total' ? 'Sum of the primary numeric field per category' : 'Average value per category') : 'Record count per category'}
         headerExtra={primaryMetric ? (
          <div className="obs-chart-mode-toggle" role="group" aria-label="Chart aggregation mode">
           <button type="button" className={chart3Mode === 'avg' ? 'active' : ''} onClick={() => { playButtonClick(); setChart3Mode('avg'); }}>Avg</button>
           <button type="button" className={chart3Mode === 'total' ? 'active' : ''} onClick={() => { playButtonClick(); setChart3Mode('total'); }}>Totals</button>
          </div>
         ) : null}
        >
         <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartGroups} {...chartProps}>
           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD7C6"/>
           <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#566858' }} tickFormatter={chartTick} interval={0} angle={-24} textAnchor="end" height={60}/>
           <YAxis tick={{ fontSize: 10, fill: '#566858' }} width={58}/>
           <Tooltip/>
           <Bar dataKey={chart3Mode === 'total' ? 'total' : 'value'} name={primaryMetric ? `${chart3Mode === 'total' ? 'Total ' : ''}${nice(primaryMetric)}` : 'Records'} fill={chart3Mode === 'total' ? '#7FA65C' : '#28754E'} radius={[5, 5, 0, 0]}/>
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>

        {/* Chart 4: Top Categories Record Count */}
        <ChartCard title="Top categories" subtitle="Record count by category">
         <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartGroups} layout="vertical" margin={{ top: 5, right: 12, left: 12, bottom: 0 }}>
           <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#CBD7C6"/>
           <XAxis type="number" tick={{ fontSize: 10, fill: '#566858' }}/>
           <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 9.5, fill: '#566858' }} tickFormatter={chartTick}/>
           <Tooltip/>
           <Bar dataKey="count" name="Records" fill="#7FA65C" radius={[0, 5, 5, 0]}/>
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>

        {/* Chart 5: Numeric Field Summary */}
        <ChartCard title="Numeric field summary" subtitle="Average value per numeric column">
         <ResponsiveContainer width="100%" height="100%">
          <BarChart data={numericStats.map(x => ({ name: nice(x.key), value: Number(x.avg.toFixed(2)) }))} {...chartProps}>
           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD7C6"/>
           <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#566858' }} tickFormatter={chartTick} interval={0} angle={-22} textAnchor="end" height={60}/>
           <YAxis tick={{ fontSize: 10, fill: '#566858' }} width={58}/>
           <Tooltip/>
           <Bar dataKey="value" name="Average" fill="#CA9839" radius={[5, 5, 0, 0]}/>
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>

        {/* Chart 6: Record Completeness */}
        <ChartCard title="Record completeness" subtitle="Filled percentage per column">
         <ResponsiveContainer width="100%" height="100%">
          <BarChart data={fields.slice(0, 8).map(k => ({ name: nice(k), value: filtered.length ? Math.round(filtered.filter(r => r[k] !== null && r[k] !== undefined && String(r[k]).trim() !== '').length / filtered.length * 100) : 0 }))} layout="vertical" margin={{ top: 5, right: 12, left: 12, bottom: 0 }}>
           <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#CBD7C6"/>
           <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#566858' }}/>
           <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 9.5, fill: '#566858' }} tickFormatter={chartTick}/>
           <Tooltip formatter={v => `${v}%`}/>
           <Bar dataKey="value" name="Filled records" fill="#C44C3C" radius={[0, 5, 5, 0]}/>
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>
       </section>
      )}

      {/* Dataset Records Explorer Table */}
      <section className="table-panel">
       <div className="table-head">
        <div>
         <h2>Dataset Records Explorer</h2>
         <p>Sortable, filterable table generated from the active schema.</p>
        </div>
        <div className="table-tools">
         <button type="button" className="obs-btn-secondary" onClick={() => { playButtonClick(); setTableOpen(v => !v); }}>
          {tableOpen ? 'Collapse Table' : `Expand Table (${filtered.length.toLocaleString()} rows)`}
         </button>
         {tableOpen && (
          <>
           <span className="small-muted">Rows</span>
           <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }} aria-label="Rows per page">
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
           </select>
          </>
         )}
         <button type="button" className="obs-btn-secondary" onClick={exportExcel}><FileSpreadsheet size={14}/><span>Excel</span></button>
         <button type="button" className="obs-btn-secondary" onClick={exportCSV}><Download size={14}/><span>CSV</span></button>
        </div>
       </div>
       {(tableOpen || activeTab === 'all') && (
        <>
         <div className="table-scroll">
          <table>
           <thead>
            <tr>
             {fields.slice(0, 12).map(key => (
              <th key={key}>
               <button className="sort-btn" onClick={() => { playButtonClick(); setSort(p => ({ key, dir: p.key === key && p.dir === 'asc' ? 'desc' : 'asc' })); }}>
                {nice(key)}{sort.key === key ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''}
               </button>
              </th>
             ))}
            </tr>
           </thead>
           <tbody>
            {pageRows.map((r, i) => (
             <tr key={r._insightboard_id ?? i}>
              {fields.slice(0, 12).map(key => (
               <td key={key} className={key === fields[0] ? 'title-cell' : ''} title={String(r[key] ?? '')}>
                {r[key] === null || r[key] === undefined ? '—' : typeof r[key] === 'object' ? JSON.stringify(r[key]) : String(r[key])}
               </td>
              ))}
             </tr>
            ))}
           </tbody>
          </table>
         </div>
         <div className="table-foot">
          <span>Showing {filtered.length ? ((page - 1) * pageSize + 1) : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length.toLocaleString()} records</span>
          <div className="pagination">
           <button disabled={page <= 1} onClick={() => { playButtonClick(); setPage(p => p - 1); }}>Previous</button>
           <span>Page {page} of {pageCount}</span>
           <button disabled={page >= pageCount} onClick={() => { playButtonClick(); setPage(p => p + 1); }}>Next</button>
          </div>
         </div>
        </>
       )}
      </section>
     </>
    )}

    {/* Tablet & Mobile Bottom Workspace Card + Manage Links (Matches Reference) */}
    <section className="obs-bottom-workspace" aria-label="Workspace profile and management">
     <div className="obs-workspace-card">
      <span className="obs-avatar" aria-hidden="true">DH</span>
      <div className="obs-workspace-card-copy">
       <strong>Dipayan&apos;s workspace</strong>
       <small>INSIGHTBOARD · v{APP_VERSION}</small>
      </div>
     </div>
     <div className="obs-bottom-manage-links">
      <button type="button" onClick={() => handleSwitchTab('quotas')}>Settings</button>
      <button type="button" onClick={() => handleSwitchTab('help')}>Help &amp; support</button>
      <button type="button" onClick={() => handleSwitchTab(activeTab === 'all' ? 'overview' : 'all')}>
       {activeTab === 'all' ? 'Compact view' : 'Expand all'}
      </button>
     </div>
    </section>

    {/* Editorial Footer */}
    <footer className="app-footer">
     <div>
      <span>INSIGHTBOARD &nbsp;/&nbsp; MADE IN INDIA &nbsp;·&nbsp; LIVE WORKSPACE v{APP_VERSION} &nbsp;·&nbsp; {new Date().getFullYear()}</span>
     </div>
     <div className="app-footer-actions">
      <a
       className="obs-btn-secondary"
       href="https://github.com/Dipayanhaldar/insightboard-dual-dataset"
       target="_blank"
       rel="noopener noreferrer"
       aria-label="Open GitHub Repository"
      >
       <GitHubLogo size={14}/><span>GitHub Repo</span><ArrowUpRight size={12}/>
      </a>
      <a
       className="obs-btn-secondary"
       href="https://app.notion.com/p/405a0f05cdd281a4a971fd32474e0fbd"
       target="_blank"
       rel="noopener noreferrer"
       aria-label="Open Project Dossier in Notion"
      >
       <BookOpen size={14}/><span>Project Dossier</span><ArrowUpRight size={12}/>
      </a>
      <ReleaseCenter />
     </div>
    </footer>
   </div>
  </main>
 </div>;
}

function Kpi({ label, value, sub, tone = 'green' }) {
 return (
  <div className={`kpi-card tone-${tone}`}>
   <div className="kpi-card-top">
    <span className="kpi-label">{label}</span>
    <span className={`kpi-square ${tone}`} aria-hidden="true"/>
   </div>
   <div className="kpi-value">{value}</div>
   <div className="kpi-sub">{sub}</div>
  </div>
 );
}

function ChartCard({ title, subtitle, tag, headerExtra, bodyClass = '', children }) {
 return (
  <div className="chart-card">
   <div className="chart-card-head">
    <div>
     <h3>{title}</h3>
     <p>{subtitle}</p>
    </div>
    <div className="obs-chart-head-right">
     {headerExtra}
     {tag && <span className="obs-chart-tag">{tag}</span>}
    </div>
   </div>
   <div className={`chart-body ${bodyClass}`}>{children}</div>
  </div>
 );
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
