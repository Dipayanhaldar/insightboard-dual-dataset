const MAX_ROWS = 10000;

const textValue = (value) => value == null ? "" : String(value).trim();
const toNumber = (value) => {
  if (value == null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(String(value).replace(/[,$₹%\s]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
};
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const quantile = (values, q) => {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const fraction = position - base;
  return sorted[base + 1] === undefined
    ? sorted[base]
    : sorted[base] + fraction * (sorted[base + 1] - sorted[base]);
};
const pearson = (pairs) => {
  if (pairs.length < 3) return null;
  const xs = pairs.map((pair) => pair[0]);
  const ys = pairs.map((pair) => pair[1]);
  const meanX = xs.reduce((sum, value) => sum + value, 0) / xs.length;
  const meanY = ys.reduce((sum, value) => sum + value, 0) / ys.length;
  const deviationX = Math.sqrt(xs.reduce((sum, value) => sum + (value - meanX) ** 2, 0));
  const deviationY = Math.sqrt(ys.reduce((sum, value) => sum + (value - meanY) ** 2, 0));
  if (!deviationX || !deviationY) return null;
  const covariance = pairs.reduce((sum, pair) => sum + (pair[0] - meanX) * (pair[1] - meanY), 0);
  return Number((covariance / (deviationX * deviationY)).toFixed(4));
};

function summarizeNumericField(rows, field) {
  const values = rows.map((row) => toNumber(row[field])).filter((value) => value !== null);
  if (!values.length) return null;
  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);
  const iqr = q3 - q1;
  const sum = values.reduce((total, value) => total + value, 0);
  const mean = sum / values.length;
  const variance = values.reduce((total, value) => total + (value - mean) ** 2, 0) / values.length;
  const outliers = rows.map((row, index) => ({ row: index + 1, value: toNumber(row[field]) }))
    .filter((item) => item.value !== null && (item.value < q1 - 1.5 * iqr || item.value > q3 + 1.5 * iqr));
  return {
    field,
    count: values.length,
    missing: rows.length - values.length,
    sum: Number(sum.toFixed(4)),
    mean: Number(mean.toFixed(4)),
    median: median(values),
    min: Math.min(...values),
    max: Math.max(...values),
    stdDev: Number(Math.sqrt(variance).toFixed(4)),
    q1,
    q3,
    iqr,
    outlierCount: outliers.length,
    outliers: outliers.slice(0, 30),
    explanation: {
      formula: "mean = sum(valid values) / count(valid values); IQR fences = Q1 - 1.5*IQR and Q3 + 1.5*IQR",
      sourceColumns: [field],
      assumptions: ["Missing and non-numeric values are excluded.", "Outliers use Tukey's 1.5×IQR rule."]
    }
  };
}

function buildDecisionTree(rows, numericFields, categoricalFields) {
  const target = numericFields[0];
  const splitField = categoricalFields[0] || numericFields[1];
  if (!target || !splitField) {
    return { available: false, reason: "At least one numeric field and one split field are required." };
  }
  const groups = new Map();
  for (const row of rows) {
    const category = textValue(row[splitField]) || "(missing)";
    const value = toNumber(row[target]);
    if (value === null) continue;
    const values = groups.get(category) || [];
    values.push(value);
    groups.set(category, values);
  }
  return {
    available: true,
    target,
    splitFeature: splitField,
    method: "Descriptive group-mean split; not a trained predictive model.",
    root: {
      rule: "Group by " + splitField,
      children: [...groups.entries()]
        .map(([condition, values]) => ({
          condition,
          rows: values.length,
          prediction: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(3))
        }))
        .sort((a, b) => b.rows - a.rows)
        .slice(0, 10)
    },
    assumptions: [
      "The first numeric field is used as the descriptive target.",
      "No train/test evaluation, causal inference or predictive validation is performed."
    ]
  };
}

export function analyzeDataset(input = {}) {
  const allRows = Array.isArray(input.records) ? input.records : [];
  if (!allRows.length) throw new Error("Provide a non-empty records array.");
  if (allRows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
    throw new Error("Every record must be an object.");
  }

  const rows = allRows.slice(0, MAX_ROWS);
  const fields = [...new Set(rows.flatMap((row) => Object.keys(row)))]
    .filter((field) => !field.startsWith("_insightboard_"))
    .slice(0, 100);

  const fieldProfile = fields.map((field) => {
    const values = rows.map((row) => row[field]);
    const present = values.filter((value) => value != null && textValue(value) !== "").length;
    const validNumbers = values.map(toNumber).filter((value) => value !== null).length;
    const type = validNumbers >= Math.max(3, Math.ceil(present * 0.8)) ? "numeric" : "categorical";
    return {
      field,
      type,
      present,
      missing: rows.length - present,
      missingPercent: Number(((rows.length - present) / rows.length * 100).toFixed(2)),
      distinct: new Set(values.filter((value) => value != null).map(textValue)).size,
      uniqueNonEmpty: new Set(values.filter((value) => value != null && textValue(value) !== "").map(textValue)).size,
      uniquenessPercent: Number((present ? new Set(values.filter((value) => value != null && textValue(value) !== "").map(textValue)).size / present * 100 : 0).toFixed(2)),
      completenessPercent: Number((present / rows.length * 100).toFixed(2))
    };
  });

  const numericFields = fieldProfile.filter((item) => item.type === "numeric").map((item) => item.field);
  const categoricalFields = fieldProfile.filter((item) => item.type === "categorical").map((item) => item.field);
  const numericStats = numericFields.map((field) => summarizeNumericField(rows, field)).filter(Boolean);

  const seen = new Set();
  let duplicateRows = 0;
  for (const row of rows) {
    const fingerprint = JSON.stringify(fields.map((field) => row[field] ?? null));
    if (seen.has(fingerprint)) duplicateRows += 1;
    else seen.add(fingerprint);
  }

  const missingCells = fieldProfile.reduce((sum, item) => sum + item.missing, 0);
  const invalidNumericValues = numericFields.reduce((sum, field) => {
    return sum + rows.filter((row) =>
      row[field] != null && textValue(row[field]) !== "" && toNumber(row[field]) === null
    ).length;
  }, 0);
  const totalCells = Math.max(1, rows.length * fields.length);
  const completenessScore = 100 * (1 - missingCells / totalCells);
  const rowUniquenessScore = 100 * (1 - duplicateRows / rows.length);
  const numericValidityDenominator = Math.max(1, rows.length * numericFields.length);
  const numericValidityScore = 100 * (1 - Math.min(0.5, invalidNumericValues / numericValidityDenominator));
  const qualityScore = Math.max(0, Math.round(100 * (completenessScore / 100) * (rowUniquenessScore / 100) * (numericValidityScore / 100)));

  const relationships = [];
  for (let i = 0; i < numericFields.length; i += 1) {
    for (let j = i + 1; j < numericFields.length; j += 1) {
      const source = numericFields[i];
      const target = numericFields[j];
      const pairs = rows.map((row) => [toNumber(row[source]), toNumber(row[target])])
        .filter((pair) => pair[0] !== null && pair[1] !== null);
      const correlation = pearson(pairs);
      if (correlation === null) continue;
      relationships.push({
        source,
        target,
        correlation,
        sampleSize: pairs.length,
        strength: Math.abs(correlation) >= 0.7 ? "strong" : Math.abs(correlation) >= 0.4 ? "moderate" : "weak"
      });
    }
  }
  relationships.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));

  const anomalies = numericStats.flatMap((stat) =>
    stat.outliers.map((outlier) => ({ field: stat.field, ...outlier }))
  ).slice(0, 100);

  const visualizations = [];
  if (numericFields.length) visualizations.push({ type: "histogram", x: numericFields[0], title: "Numeric distribution" });
  if (categoricalFields.length) visualizations.push({ type: "bar", x: categoricalFields[0], title: "Category frequency" });
  if (numericFields.length > 1) visualizations.push({
    type: "scatter", x: numericFields[0], y: numericFields[1],
    title: "Numeric relationship", note: "Correlation is not causation."
  });
  if (numericFields.length && categoricalFields.length) visualizations.push({
    type: "grouped_bar", x: categoricalFields[0], y: numericFields[0], title: "Metric by category"
  });

  const decisionTree = buildDecisionTree(rows, numericFields, categoricalFields);
  const issues = [
    ["missing", missingCells],
    ["duplicates", duplicateRows],
    ["invalid_numeric", invalidNumericValues],
    ["outliers", anomalies.length]
  ].filter((item) => item[1] > 0).map((item) => ({ type: item[0], count: item[1] }));

  return {
    ok: true,
    engine: "InsightBoard Intelligence Engine",
    version: "1.0.0",
    dataset: {
      name: String(input.datasetName || "Untitled dataset").slice(0, 140),
      rowCount: rows.length,
      totalRows: allRows.length,
      columns: fields
    },
    profile: { fields: fieldProfile, numericFields, categoricalFields },
    quality: {
      score: qualityScore,
      grade: qualityScore >= 95 ? "high" : qualityScore >= 80 ? "moderate" : "low",
      rowsScanned: rows.length,
      columnsScanned: fields.length,
      missingCells,
      duplicateRows,
      invalidNumericValues,
      dimensions: {
        completeness: { score: Number(completenessScore.toFixed(2)), affected: missingCells, denominator: rows.length * fields.length },
        rowUniqueness: { score: Number(rowUniquenessScore.toFixed(2)), affected: duplicateRows, denominator: rows.length },
        numericValidity: { score: Number(numericValidityScore.toFixed(2)), affected: invalidNumericValues, denominator: rows.length * numericFields.length },
        outlierReview: { candidateCount: anomalies.length, includedInCompositeScore: false }
      },
      scoreMethod: "Multiplicative heuristic: completeness × row uniqueness × numeric validity. Outlier candidates are reported separately and do not reduce the score.",
      issues
    },
    numericStats,
    relationships,
    anomalies,
    visualizations,
    decisionTree,
    evidence: {
      rowLimit: MAX_ROWS,
      rowsAnalyzed: rows.length,
      truncated: allRows.length > MAX_ROWS,
      method: "Deterministic statistics; no generated or imputed values."
    }
  };
}

export function askDataset(input = {}) {
  const result = analyzeDataset(input);
  const question = String(input.question || "").trim();
  const normalized = question.toLowerCase();
  if (!question) throw new Error("question is required.");

  if (/how many|count|number of rows|record count/.test(normalized)) {
    return {
      question,
      answer: "The dataset contains " + result.dataset.rowCount + " rows and " + result.dataset.columns.length + " columns.",
      calculation: "Count of supplied records and distinct object keys.",
      sourceColumns: result.dataset.columns,
      assumptions: ["Only supplied records were analyzed."],
      evidence: { rowCount: result.dataset.rowCount, columnCount: result.dataset.columns.length }
    };
  }

  const field = result.profile.fields.find((item) => normalized.includes(item.field.toLowerCase()));
  if (field && field.type === "numeric") {
    const metric = result.numericStats.find((item) => item.field === field.field);
    const key = /sum|total/.test(normalized) ? "sum"
      : /median/.test(normalized) ? "median"
      : /maximum|highest|max/.test(normalized) ? "max"
      : /minimum|lowest|min/.test(normalized) ? "min" : "mean";
    return {
      question,
      answer: key + " of " + field.field + " is " + metric[key] + " (n=" + metric.count + ").",
      calculation: key === "mean" ? "sum(valid values) / count(valid values)" : key,
      sourceColumns: [field.field],
      assumptions: ["Missing and non-numeric values are excluded."],
      evidence: metric
    };
  }

  if (field && field.type === "categorical") {
    const counts = new Map();
    for (const row of input.records || []) {
      const category = textValue(row[field.field]) || "(missing)";
      counts.set(category, (counts.get(category) || 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    return {
      question,
      answer: "Most frequent values in " + field.field + ": " +
        top.slice(0, 3).map((item) => item[0] + " (" + item[1] + ")").join(", "),
      calculation: "Count records per distinct category.",
      sourceColumns: [field.field],
      assumptions: ["Blank values are grouped as (missing)."],
      evidence: top.map((item) => ({ category: item[0], count: item[1] }))
    };
  }

  return {
    question,
    answer: "Analyzed " + result.dataset.rowCount + " rows. Data quality score: " + result.quality.score +
      "/100. " + (result.relationships[0]
        ? "Strongest measured relationship: " + result.relationships[0].source + " and " +
          result.relationships[0].target + " (r=" + result.relationships[0].correlation + ")."
        : "No numeric relationship could be calculated."),
    calculation: "Dataset profile, data-quality checks and pairwise Pearson correlation.",
    sourceColumns: result.dataset.columns,
    assumptions: ["Ask about a specific column for a direct calculation.", "Correlation does not imply causation."],
    evidence: { quality: result.quality, relationships: result.relationships.slice(0, 5) }
  };
}
