# InsightBoard Intelligence Engine

## One engine, multiple access points
The website, REST API, MCP tools and Python SDK/CLI use the same documented analysis contract. The JavaScript engine is the canonical implementation for REST/MCP/website; the Python SDK offers a native offline workflow with matching core quality and numeric-statistics concepts.

## REST
- POST /api/intelligence/analyze — profile, field types, numeric statistics, missingness, duplicates, invalid numeric values, IQR outlier candidates, pairwise Pearson relationships, chart specifications and a descriptive decision split.
- POST /api/intelligence/ask — natural-language question over supplied JSON records. Response includes calculation, source columns, assumptions and evidence.
- Example body: {"datasetName":"Sales","records":[{"revenue":120,"region":"South"},{"revenue":90,"region":"North"}]}.
- Ask adds a question property. Maximum 10,000 rows and 100 columns. Existing API JSON body limit also applies.

## MCP
Use the existing Streamable HTTP endpoint /api/mcp. Tools include analyze_dataset, analyze_sample_mall_dataset, ask_dataset, validate_dataset and get_visual_blueprint. All are read-only and process supplied records in memory.

## Website
Open the V2 Studio and select Intelligence Engine. It uses the active dataset to display quality score, column completeness, correlations, chart recommendations and descriptive segmentation. Ask responses show calculations, source columns, assumptions and evidence.

## Python / CLI
- SDK: from python_backend.insightboard import analyze, ask
- CLI: python -m python_backend.cli ./sales.csv
- Inputs: CSV, TSV, JSON and XLSX (XLSX requires openpyxl).
- CLI question: python -m python_backend.cli ./sales.json "What is the average revenue?"

## Method limits
- Numeric summaries exclude missing/non-numeric values. IQR outliers use Tukey 1.5×IQR fences.
- Relationships use pairwise Pearson correlation; correlation does not imply causation.
- The decision split is descriptive group-mean segmentation, not a trained or validated predictive model.
- The quality score is a heuristic, not a guarantee of source correctness.
- The current app's persistent database is MongoDB for accounts/reports. Arbitrary SQL/database browsing is not exposed in this release. Database connectors need tenant-level authorization, read-only credentials, collection/schema allowlists and query budgets before release.

## Security and data handling
The new API and MCP analysis operations do not store submitted dataset rows. Do not place provider keys, database URIs or JWT secrets in browser code or source control. The MCP tools are read-only.


## Data quality breakdown

The composite quality score remains backward-compatible and now exposes its three inputs separately: completeness, row uniqueness, and numeric validity. Outlier candidates are reported separately and are not included in the composite score. Each field profile also exposes `uniqueNonEmpty` and `uniquenessPercent`; these describe distinct non-empty values relative to populated values and do not establish business-key uniqueness. The JavaScript engine and Python SDK expose the same breakdown structure. Treat it as a diagnostic heuristic, not a certification of data correctness.
