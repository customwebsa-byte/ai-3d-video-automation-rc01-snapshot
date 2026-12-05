import ast,hashlib,json,re
from pathlib import Path
T=Path(__file__).parent
K=Path('F:/ToolResources/AI-3D-Video-Automation')
def j(p):return json.loads(p.read_text(encoding='utf-8-sig'))
tree=j(T/'github-tree.json')
assert not tree['truncated']
up={v['path']:v['sha'] for v in tree['tree'] if v['type']=='blob'}
inventory=j(K/'references/reference-capabilities.json')['files']
assert set(up)=={r['sourcePath'] for r in inventory}
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def symbols(p):
 t=p.read_text(encoding='utf-8-sig')
 if p.suffix=='.py':return {n.name for n in ast.parse(t).body if isinstance(n,(ast.FunctionDef,ast.ClassDef,ast.AsyncFunctionDef))}
 return set(re.findall(r'\bexport\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|type|interface|let)\s+(\w+)',t))
rows=[]
for i in inventory:
 path=i['sourcePath']; orig=K/i['originalPath']; dest=K/i['activePath']; b=orig.read_bytes()
 check='exact' if blob(b)==up[path] else 'LF-normalized' if blob(b.replace(b'\r\n',b'\n'))==up[path] else 'mismatch'
 adapted=i['adaptedProductionPath']; ar=K/adapted if adapted else None
 row=dict(source=path,git=up[path],check=check,active=i['activePath'],activeExists=dest.exists(),adapted=adapted,adaptedExists=ar.exists() if ar else None,disposition=i['disposition'],lost=[],added=[])
 if orig.suffix in ('.ts','.tsx','.py') and dest.is_file() and orig.suffix==dest.suffix:
  a=symbols(orig);d=symbols(dest);row.update(lost=sorted(a-d),added=sorted(d-a),symbols=len(a))
 rows.append(row)
(T/'parity.json').write_text(json.dumps(rows,indent=2),encoding='utf-8')
from collections import Counter
print(Counter(i['check'] for i in rows),[(i['source'],i['lost']) for i in rows if i['lost']],[(i['source'],i['active']) for i in rows if not i['activeExists'] or i['adaptedExists'] is False])

