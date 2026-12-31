"""InsightBoard Python SDK: deterministic dataset analysis and explainability."""
import math, statistics, json
from collections import Counter

def _number(v):
    if v is None or v == "": return None
    try:
        n=float(str(v).replace(",","").replace("$","").replace("₹","").replace("%","").strip())
        return n if math.isfinite(n) else None
    except (TypeError,ValueError): return None

def analyze(records, dataset_name="Python dataset", max_rows=10000):
    if not isinstance(records,list) or not records: raise ValueError("records must be a non-empty list")
    rows=records[:max_rows]
    if any(not isinstance(r,dict) for r in rows): raise ValueError("every record must be an object")
    fields=list(dict.fromkeys(k for r in rows for k in r if not str(k).startswith("_insightboard_")))[:100]
    profile=[]; numeric_fields=[]; categorical_fields=[]
    for field in fields:
        vals=[r.get(field) for r in rows]; present=sum(v is not None and str(v).strip()!="" for v in vals)
        valid=sum(_number(v) is not None for v in vals)
        kind="numeric" if valid>=max(3,math.ceil(present*.8)) else "categorical"
        (numeric_fields if kind=="numeric" else categorical_fields).append(field)
        unique_non_empty=len(set(str(v).strip() for v in vals if v is not None and str(v).strip() != ""))
        profile.append({"field":field,"type":kind,"present":present,"missing":len(rows)-present,"missingPercent":round((len(rows)-present)/len(rows)*100,2),"distinct":len(set(str(v) for v in vals if v is not None)),"uniqueNonEmpty":unique_non_empty,"uniquenessPercent":round(unique_non_empty/present*100,2) if present else 0,"completenessPercent":round(present/len(rows)*100,2)})
    metrics=[]
    for field in numeric_fields:
        vals=[_number(r.get(field)) for r in rows]; vals=[v for v in vals if v is not None]
        if not vals: continue
        ordered=sorted(vals); q1=statistics.quantiles(ordered,n=4)[0] if len(vals)>=4 else ordered[0]; q3=statistics.quantiles(ordered,n=4)[2] if len(vals)>=4 else ordered[-1]; iqr=q3-q1
        outs=[{"row":i+1,"value":_number(r.get(field))} for i,r in enumerate(rows) if _number(r.get(field)) is not None and (_number(r.get(field))<q1-1.5*iqr or _number(r.get(field))>q3+1.5*iqr)]
        metrics.append({"field":field,"count":len(vals),"missing":len(rows)-len(vals),"sum":round(sum(vals),4),"mean":round(statistics.mean(vals),4),"median":statistics.median(vals),"min":min(vals),"max":max(vals),"stdDev":round(statistics.pstdev(vals),4),"q1":q1,"q3":q3,"iqr":iqr,"outlierCount":len(outs),"outliers":outs[:30],"explanation":{"formula":"mean=sum(valid values)/count(valid values); IQR fences=Q1-1.5×IQR and Q3+1.5×IQR","sourceColumns":[field],"assumptions":["Missing and non-numeric values are excluded","Tukey 1.5×IQR rule"]}})
    signatures=[json.dumps([r.get(f) for f in fields],sort_keys=True,default=str) for r in rows]; counts=Counter(signatures); duplicates=sum(n-1 for n in counts.values() if n>1)
    missing=sum(p["missing"] for p in profile); invalid=sum(1 for f in numeric_fields for r in rows if r.get(f) not in (None,"") and _number(r.get(f)) is None)
    cells=max(1,len(rows)*len(fields))
    completeness_score=100*(1-missing/cells)
    uniqueness_score=100*(1-duplicates/len(rows))
    numeric_denominator=max(1,len(rows)*len(numeric_fields))
    numeric_validity_score=100*(1-min(.5,invalid/numeric_denominator))
    score=max(0,round(100*(completeness_score/100)*(uniqueness_score/100)*(numeric_validity_score/100)))
    anomalies=[{"field":m["field"],**o} for m in metrics for o in m["outliers"]]
    visuals=[]
    if numeric_fields: visuals.append({"type":"histogram","x":numeric_fields[0],"title":"Numeric distribution"})
    if categorical_fields: visuals.append({"type":"bar","x":categorical_fields[0],"title":"Category frequency"})
    if len(numeric_fields)>1: visuals.append({"type":"scatter","x":numeric_fields[0],"y":numeric_fields[1],"title":"Numeric relationship"})
    relationships=[]
    for i, source in enumerate(numeric_fields):
        for target in numeric_fields[i+1:]:
            pairs=[(_number(row.get(source)),_number(row.get(target))) for row in rows]
            pairs=[pair for pair in pairs if pair[0] is not None and pair[1] is not None]
            if len(pairs)<3: continue
            xs=[pair[0] for pair in pairs]; ys=[pair[1] for pair in pairs]
            try: correlation=round(statistics.correlation(xs,ys),4)
            except (statistics.StatisticsError,ZeroDivisionError): continue
            relationships.append({"source":source,"target":target,"correlation":correlation,"sampleSize":len(pairs),"strength":"strong" if abs(correlation)>=.7 else "moderate" if abs(correlation)>=.4 else "weak"})
    relationships.sort(key=lambda item:abs(item["correlation"]),reverse=True)
    target_field=numeric_fields[0] if numeric_fields else None
    split_field=categorical_fields[0] if categorical_fields else (numeric_fields[1] if len(numeric_fields)>1 else None)
    decision_tree={"available":False,"reason":"At least one numeric target and a separate split field are required."}
    if target_field and split_field:
        groups={}
        for row in rows:
            value=_number(row.get(target_field))
            if value is None: continue
            label=str(row.get(split_field) or "(missing)")
            groups.setdefault(label,[]).append(value)
        decision_tree={"available":True,"target":target_field,"splitFeature":split_field,"method":"Descriptive group-mean split; not a trained predictive model.","root":{"rule":"Group by "+split_field,"children":[{"condition":label,"rows":len(values),"prediction":round(statistics.mean(values),3)} for label,values in sorted(groups.items(),key=lambda item:len(item[1]),reverse=True)[:10]]},"assumptions":["First numeric field is the descriptive target.","No train/test evaluation, causal inference or predictive validation is performed."]}
    return {"ok":True,"engine":"InsightBoard Python SDK","dataset":{"name":dataset_name,"rowCount":len(rows),"totalRows":len(records),"columns":fields},"profile":{"fields":profile,"numericFields":numeric_fields,"categoricalFields":categorical_fields},"quality":{"score":score,"grade":"high" if score>=95 else "moderate" if score>=80 else "low","rowsScanned":len(rows),"columnsScanned":len(fields),"missingCells":missing,"duplicateRows":duplicates,"invalidNumericValues":invalid,"dimensions":{"completeness":{"score":round(completeness_score,2),"affected":missing,"denominator":len(rows)*len(fields)},"rowUniqueness":{"score":round(uniqueness_score,2),"affected":duplicates,"denominator":len(rows)},"numericValidity":{"score":round(numeric_validity_score,2),"affected":invalid,"denominator":len(rows)*len(numeric_fields)},"outlierReview":{"candidateCount":len(anomalies),"includedInCompositeScore":False}},"scoreMethod":"Multiplicative heuristic: completeness × row uniqueness × numeric validity. Outlier candidates are reported separately and do not reduce the score.","issues":[{"type":k,"count":v} for k,v in (("missing",missing),("duplicates",duplicates),("invalid_numeric",invalid),("outliers",len(anomalies))) if v]},"numericStats":metrics,"relationships":relationships,"anomalies":anomalies[:100],"visualizations":visuals,"decisionTree":decision_tree,"evidence":{"rowLimit":max_rows,"rowsAnalyzed":len(rows),"truncated":len(records)>max_rows,"method":"Deterministic Python standard-library statistics."}}

def ask(records, question, dataset_name="Python dataset"):
    result=analyze(records,dataset_name); q=question.lower()
    metric=next((m for m in result["numericStats"] if m["field"].lower() in q),None)
    if metric:
        key="sum" if "sum" in q or "total" in q else "median" if "median" in q else "max" if "highest" in q or "maximum" in q else "min" if "lowest" in q or "minimum" in q else "mean"
        return {"question":question,"answer":key+" of "+metric["field"]+" is "+str(metric[key])+" (n="+str(metric["count"])+").","calculation":"sum(valid values)/count(valid values)" if key=="mean" else key,"sourceColumns":[metric["field"]],"assumptions":["Missing and non-numeric values are excluded."],"evidence":metric}
    return {"question":question,"answer":"Analyzed "+str(result["dataset"]["rowCount"])+" rows. Data quality score: "+str(result["quality"]["score"])+"/100.","calculation":"Dataset profile and deterministic quality checks.","sourceColumns":result["dataset"]["columns"],"assumptions":["Specify a numeric column for a direct calculation."],"evidence":result["quality"]}
