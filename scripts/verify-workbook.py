"""Independently compare every shipped string with the source workbook."""
import sys,json,hashlib
from pathlib import Path
import openpyxl
root=Path(__file__).resolve().parents[1]
p=Path(sys.argv[1]);w=openpyxl.load_workbook(p,read_only=True,data_only=True)
meta=json.loads((root/'data/review.json').read_text());assert hashlib.sha256(p.read_bytes()).hexdigest()==meta['sha256']
tables={l:json.loads((root/'data'/f'{l}.json').read_text()) for l in meta['languages']}
main=list(w['15_All_Times'].values);head=main.pop(0);count=0
seen=set()
for row in main:
 d=dict(zip(head,row));l=d['lang'];n=d['minute_of_day'];assert (l,n) not in seen;seen.add((l,n))
 assert d['HH:MM']==f'{n//60:02}:{n%60:02}'
 for i,k in enumerate(meta['types']):
  v=d.get(k);actual=tables[l][n][i]
  assert (actual[0] if actual else None)==v,(l,n,k)
  if i<3:assert isinstance(v,str) and v.strip()
  if v:assert not any(x in v for x in ['undefined','NaN','[object Object]','\ufffd','\n'])
 count+=1
reading=list(w['20_Script_And_Reading'].values);header=reading.pop(0);readings=0
for row in reading:
 d=dict(zip(header,row));l=d['lang'];n=d['minute_of_day']
 for i,k in enumerate(meta['types'][:5]):
  actual=tables[l][n][i];assert (actual[1] if actual else None)==d.get(k+'_kana_or_Hant'),(l,n,k,'script')
  assert (actual[2] if actual else None)==d.get(k+'_Latin'),(l,n,k,'latin')
 readings+=1
assert count==15840 and len(seen)==15840 and all(len(t)==1440 for t in tables.values())
for sheet,key in [('08_Variants','variants'),('11_Rules24','rules'),('06_Review','review'),('23_Availability','availability'),('16_Evidence','evidence')]:
 r=list(w[sheet].values);h=r.pop(0);assert [dict(zip(h,x)) for x in r]==meta[key]
print(json.dumps({'time_rows':count,'reading_rows':readings,'duplicate_keys':0,'mismatches':0,'sha256':meta['sha256']}))
