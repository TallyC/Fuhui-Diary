#!/usr/bin/env python3
"""同步發布標記、靜態資源與 version.json；不改顯示版號。"""
import datetime,json,pathlib,re
from zoneinfo import ZoneInfo
root=pathlib.Path(__file__).resolve().parent
p=root/'index.html';s=p.read_text(encoding='utf-8')
m=re.search(r'<meta name="app-ver" content="(\d{8}-\d{4})"',s)
if not m: raise SystemExit('找不到 app-ver')
old=m.group(1)
now=datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y%m%d-%H%M')
stamp=max(now,old)
# 每次發布使用不同標記；同分鐘重新發布須等時間進到下一分鐘。
if stamp==old:
 stamp=(datetime.datetime.strptime(old,'%Y%m%d-%H%M')+datetime.timedelta(minutes=1)).strftime('%Y%m%d-%H%M')
s=s.replace('content="'+old+'"','content="'+stamp+'"',1).replace('?rev='+old,'?rev='+stamp)
v=re.search(r'var APPV="(V-\d+\.\d{3})";',s).group(1)
chg=json.loads(re.search(r'\nvar CHG=(\[.*\]);\n',s).group(1))
p.write_text(s,encoding='utf-8')
sw=root/'sw.js';w=sw.read_text(encoding='utf-8').replace('practice-calendar-blank-v'+old,'practice-calendar-blank-v'+stamp).replace('?rev='+old,'?rev='+stamp)
sw.write_text(w,encoding='utf-8')
# 舊版 2026.12.28.4 尚以日期版號檢查；暫留相容欄位，畫面不顯示它。
dt=datetime.datetime.strptime(stamp,'%Y%m%d-%H%M')
legacy=f'{dt.year}.{dt.month}.{dt.day}.{int(dt.strftime("%H%M"))}'
(root/'version.json').write_text(json.dumps({'app-ver':stamp,'APPV':v,'CHG':chg[:3],'version':legacy},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(stamp,v)
