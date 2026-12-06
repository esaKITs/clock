"""Import reviewed v0.5 verbatim. Usage: python scripts/import-workbook.py path.xlsx."""
import sys,json,hashlib,re
from pathlib import Path
import openpyxl
root=Path(__file__).resolve().parents[1]
p=Path(sys.argv[1]); w=openpyxl.load_workbook(p,read_only=True,data_only=True)
types=['everyday','daypart','formal24','relative','special','military_us']
def rows(name):
 data=list(w[name].values); return [dict(zip(data[0],r)) for r in data[1:]]
supp={(r['lang'],r['minute_of_day']):r for r in rows('20_Script_And_Reading')}
allrows=rows('15_All_Times'); langs=list(dict.fromkeys(r['lang'] for r in allrows)); data={l:[] for l in langs}
for r in allrows:
 l=r['lang']; n=r['minute_of_day']; assert n==len(data[l]); s=supp.get((l,n),{})
 forms=[]
 for k in types:
  text=r.get(k); forms.append([text,s.get(k+'_kana_or_Hant'),s.get(k+'_Latin')] if text else None)
 data[l].append(forms)
variants=rows('08_Variants')
# Store every review decision, including withheld variants, separately from answers.
meta={'version':'0.5','sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'types':types,'languages':langs,
 'variants':variants,'availability':rows('23_Availability'),'rules':rows('11_Rules24'),
 'review':rows('06_Review'),'expressionTypes':rows('13_Expression_Types'),
 'dayparts':rows('21_Dayparts'),'evidence':rows('16_Evidence')}
for l,a in data.items():
 assert len(a)==1440
 (root/'data'/f'{l}.json').write_text(json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n')
(root/'data'/'review.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps({'rows':len(allrows),'languages':langs,'sha256':meta['sha256'],'variants':len(variants)},ensure_ascii=False))
