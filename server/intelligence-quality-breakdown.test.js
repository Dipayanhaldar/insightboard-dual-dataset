import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeDataset } from '../src/intelligence/engine.js';

test('quality breakdown exposes score components and per-field uniqueness', () => {
  const result = analyzeDataset({
    records: [
      { sales: 10, region: 'N' },
      { sales: 20, region: 'S' },
      { sales: 20, region: 'S' },
      { sales: null, region: 'N' }
    ]
  });

  assert.equal(result.quality.dimensions.rowUniqueness.score, 75);
  assert.equal(result.quality.dimensions.completeness.score, 87.5);
  assert.equal(result.quality.dimensions.numericValidity.score, 100);
  assert.equal(result.profile.fields[0].uniquenessPercent, 66.67);
  assert.equal(result.profile.fields[1].uniquenessPercent, 50);
  assert.equal(result.quality.dimensions.outlierReview.includedInCompositeScore, false);
});
