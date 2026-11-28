# InsightBoard Python SDK

The Python SDK is a local, deterministic analysis library. It is currently imported from the repository checkout; it is not yet published to PyPI.

## Install

```bash
git clone https://github.com/Dipayanhaldar/insightboard-dual-dataset.git
cd insightboard-dual-dataset
python -m venv .venv
# Activate the virtual environment, then:
pip install -r python_backend/requirements.txt
```

## Analyze records

```python
from python_backend.insightboard import analyze, ask

records = [
    {"region": "South", "revenue": 120},
    {"region": "North", "revenue": 90},
    {"region": "South", "revenue": 150},
]

report = analyze(records, dataset_name="Quarterly sales")
print(report["quality"])
print(report["numericStats"])
print(report["relationships"])

answer = ask(records, "What is the average revenue?", dataset_name="Quarterly sales")
print(answer["answer"])
print(answer["calculation"])
print(answer["sourceColumns"])
```

## Input limits and interpretation

- Pass a non-empty list of dictionaries to `analyze` and `ask`.
- Default analysis cap: 10,000 rows; maximum 100 columns.
- Missing and non-numeric values are excluded from numeric calculations.
- Correlation is descriptive and does not establish causation.
- The decision split is descriptive grouping, not a trained prediction model.

For hosted integrations with API keys, usage monitoring and remote processing, use the REST API documented in [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md). The Python SDK currently does not automatically call the hosted REST API.
