"""InsightBoard CLI. Usage: python -m python_backend.cli file.csv|file.json [question]"""
import csv,json,sys
from pathlib import Path
from .insightboard import analyze,ask

def load(path):
 p=Path(path)
 if p.suffix.lower()==".json":
  data=json.loads(p.read_text(encoding="utf-8")); return data if isinstance(data,list) else data.get("records",data.get("data",[]))
 if p.suffix.lower() in (".csv",".tsv"):
  with p.open(newline="",encoding="utf-8-sig") as f: return list(csv.DictReader(f,delimiter="\t" if p.suffix.lower()==".tsv" else ","))
 if p.suffix.lower()==".xlsx":
  try:
   from openpyxl import load_workbook
  except ImportError: raise SystemExit("Install openpyxl to read .xlsx files: pip install openpyxl")
  book=load_workbook(p,read_only=True,data_only=True); sheet=book.active; values=sheet.iter_rows(values_only=True); headers=[str(x) if x is not None else "column_"+str(i+1) for i,x in enumerate(next(values))]
  return [dict(zip(headers,row)) for row in values]
 raise SystemExit("Supported inputs: CSV, TSV, JSON and XLSX.")
def main():
 if len(sys.argv)<2: raise SystemExit("Usage: python -m python_backend.cli <file> [question]")
 rows=load(sys.argv[1]); output=ask(rows," ".join(sys.argv[2:]),Path(sys.argv[1]).name) if len(sys.argv)>2 else analyze(rows,Path(sys.argv[1]).name)
 print(json.dumps(output,indent=2,ensure_ascii=False,default=str))
if __name__=="__main__": main()
