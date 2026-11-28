import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeDataset, askDataset } from '../src/intelligence/engine.js';
test('analyzeDataset explains stats and detects duplicates/missing values',()=>{const r=analyzeDataset({records:[{sales:10,region:'N'},{sales:20,region:'S'},{sales:20,region:'S'},{sales:null,region:'N'}]});assert.equal(r.dataset.rowCount,4);assert.equal(r.quality.duplicateRows,1);assert.equal(r.quality.missingCells,1);assert.equal(r.numericStats[0].mean,16.6667);assert.deepEqual(r.numericStats[0].explanation.sourceColumns,['sales']);});
test('askDataset returns calculation, source columns and evidence',()=>{const r=askDataset({records:[{revenue:10},{revenue:20},{revenue:30}],question:'What is the average revenue?'});assert.match(r.answer,/20/);assert.equal(r.calculation,'sum(valid values) / count(valid values)');assert.deepEqual(r.sourceColumns,['revenue']);});
