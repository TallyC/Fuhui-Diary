#!/usr/bin/env python3
"""沿用法句經版次：V-4.903 中 4 大修、9 小修、03 微調。"""
import argparse, datetime, json, pathlib, re
from zoneinfo import ZoneInfo
root=pathlib.Path(__file__).resolve().parent
p=root/'index.html'
parser=argparse.ArgumentParser()
parser.add_argument('kind',choices=['big','minor','micro'])
parser.add_argument('text')
args=parser.parse_args()
s=p.read_text(encoding='utf-8')
m=re.search(r'var APPV="V-(\d+)\.(\d)(\d\d)";',s)
if not m: raise SystemExit('找不到 APPV')
a,b,c=map(int,m.groups())
if args.kind=='big': a,b,c=a+1,0,0
elif args.kind=='minor': b,c=b+1,0
else: c+=1
if c>99: b,c=b+1,0
if b>9: a,b,c=a+1,0,0
v=f'V-{a}.{b}{c:02d}'
today=datetime.datetime.now(ZoneInfo('Asia/Taipei')).date().isoformat()
hm=re.search(r'\nvar CHG=(\[.*\]);\n',s)
history=json.loads(hm.group(1))
history.insert(0,{'v':v,'d':today,'t':args.text})
s=s.replace(m.group(0),f'var APPV="{v}";',1)
s=s.replace(hm.group(0),'\nvar CHG='+json.dumps(history,ensure_ascii=False,separators=(',',':'))+';\n',1)
s=re.sub(r'目前版本 V-\d+\.\d{3}',f'目前版本 {v}',s,count=1)
p.write_text(s,encoding='utf-8')
r=root/'README.md';t=r.read_text(encoding='utf-8')
t=re.sub(r'本文件對應程式 V-\d+\.\d{3}（\d{4}-\d{2}-\d{2} 更新）',f'本文件對應程式 {v}（{today} 更新）',t,count=1)
r.write_text(t,encoding='utf-8')
print(v)
