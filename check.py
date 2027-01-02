#!/usr/bin/env python3
"""發布前檢查：版號、更新資訊、資源快取與程式語法。"""
import json,pathlib,re,subprocess,sys
root=pathlib.Path(__file__).resolve().parent
def read(p):return (root/p).read_text(encoding='utf-8')
def need(test,msg):
 if not test:raise SystemExit('未通過：'+msg)
 print('OK '+msg)
h=read('index.html');w=read('sw.js');j=json.loads(read('version.json'));a=read('app.js')
stamp=re.findall(r'<meta name="app-ver" content="(\d{8}-\d{4})"',h);v=re.findall(r'var APPV="(V-\d+\.\d{3})";',h)
need(len(stamp)==len(v)==1,'發布標記與顯示版號皆唯一')
chg=json.loads(re.search(r'\nvar CHG=(\[.*\]);\n',h).group(1))
need(chg and chg[0]['v']==v[0] and all(all(k in r for k in ['v','d','t']) for r in chg),'版本紀錄完整且首筆相符')
need(j['app-ver']==stamp[0] and j['APPV']==v[0] and j['CHG']==chg,'輕量版本檔同步')
need(re.search(r'本文件對應程式 (V-\d+\.\d{3})',read('README.md')).group(1)==v[0],'README 版號同步')
for f in ['parse.js','ocr-preprocess.js','app.js','merge.js','paddle-ocr.js','research.js']:
 need(f+'?rev='+stamp[0] in h and f+'?rev='+stamp[0] in w,f+' 快取資源版本同步')
need('practice-calendar-blank-v'+stamp[0] in w and "startsWith('practice-calendar-blank-v')" in w,'快取分開，不影響其他工具')
need("pathname.endsWith('/version.json')" in w and "cache:'no-store'" in a,'更新檢查直接連線')
need("const S='practice-calendar-blank-v1'" in a,'原紀錄儲存鍵保留')
for f in ['app.js','parse.js','sw.js','ocr-preprocess.js','merge.js','paddle-ocr.js','research.js']:
 subprocess.run(['node','--check',str(root/f)],check=True)
 print('OK '+f+' 語法')
subprocess.run(['node',str(root/'test-records.cjs')],check=True)
subprocess.run(['node',str(root/'tests/test-paddle.cjs')],check=True)
subprocess.run(['node',str(root/'tests/test-prose.cjs')],check=True)
subprocess.run(['node',str(root/'tests/test-notices.cjs')],check=True)
print('全部通過。')
