# InsightBoard CLI

The current CLI is a repository-based Python command, not yet a published pip package.

## Install

```bash
git clone https://github.com/Dipayanhaldar/insightboard-dual-dataset.git
cd insightboard-dual-dataset
python -m venv .venv
# Windows PowerShell
.venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r python_backend/requirements.txt
```

## Commands

```bash
# Full deterministic report
python -m python_backend.cli ./sales.csv

# Ask a question about a file
python -m python_backend.cli ./sales.csv "What is the average revenue?"

# JSON and TSV are supported too
python -m python_backend.cli ./sales.json
python -m python_backend.cli ./sales.tsv
```

Supported inputs: CSV, TSV, JSON and XLSX. XLSX requires openpyxl. Output is JSON to stdout, so it can be piped into jq or another script.

```bash
python -m python_backend.cli ./sales.csv | python -m json.tool
```

The CLI uses the local Python implementation. It does not require a hosted API key and does not upload your file.
