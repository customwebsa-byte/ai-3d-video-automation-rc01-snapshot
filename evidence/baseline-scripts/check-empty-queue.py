"""Prove a disposable queue using two staged installations, with no live-project fallback."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from urllib.parse import unquote

def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def copy_file(src,dst):
    dst.parent.mkdir(parents=True,exist_ok=True)
    try:os.link(src,dst)
    except OSError:shutil.copy2(src,dst)

def run(cmd,cwd):
    result=subprocess.run(cmd,cwd=cwd,text=True,encoding='utf-8',errors='replace',capture_output=True)
    if result.returncode:raise RuntimeError(' '.join(map(str,cmd))+'\n'+result.stdout+'\n'+result.stderr)
    return result.stdout.strip()

def local_links(root):
    broken=[];count=0
    for p in [root/'SKILL.md',root/'AGENTS.md',*(root/'references').glob('*.md'),*(root/'assets/verification').rglob('*.html')]:
        text=p.read_text(encoding='utf-8-sig')
        targets=re.findall(r'(?:href|src)=["\']([^"\']+)',text) if p.suffix=='.html' else re.findall(r'\]\(([^)]+)\)',text)
        for target in targets:
            target=unquote(target.strip('<> ').split('#')[0])
            if not target or re.match(r'^[a-zA-Z]+:',target):continue
            resolved=(p.parent/target).resolve();count+=1
            if not resolved.is_relative_to(root) or not resolved.exists():broken.append({'file':str(p.relative_to(root)),'target':target})
    return {'checked':count,'broken':broken}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);p.add_argument('--destination',type=Path,required=True);a=p.parse_args()
    root=a.root.resolve();dest=a.destination.resolve()
    if dest.exists():raise ValueError('Use a fresh isolated destination; no existing directory is removed')
    manifest=json.loads((root/'assets/verification/production-handoff-2026-11-22/release-manifest.json').read_text())
    backup=json.loads((root/'assets/verification/production-handoff-2026-11-22/baseline-backup.json').read_text())
    report={'sourceRoot':str(root),'liveProjectsPreserved':True,'runs':[]}
    for number in [1,2]:
        stage=dest/f'copy-{number}';stage.mkdir(parents=True)
        for row in manifest['files']:
            copy_file(root/row['path'],stage/row['path'])
        # The manifest excludes itself by design.
        rel='assets/verification/production-handoff-2026-11-22/release-manifest.json';copy_file(root/rel,stage/rel)
        # This receipt is intentionally outside the manifest to avoid a self-referential test hash.
        (stage/'assets/verification/production-handoff-2026-11-22/empty-queue-tests.json').write_text(json.dumps({'status':'staged run in progress; final receipt belongs to the source installation'})+'\n')
        for row in backup['files']:
            rel=Path(backup['root'])/row['path'];copy_file(root/rel,stage/rel)
        # Hardlinked regular files are immutable during these read-only tests. No reparse target points into the live queue.
        dependencies=root/'assets/remotion-starter/node_modules'
        for base,dirs,files in os.walk(dependencies,followlinks=False):
            for d in dirs[:]:
                if (Path(base)/d).is_junction() or (Path(base)/d).is_symlink():raise ValueError('Unexpected reparse point in dependency closure')
            for f in files:
                src=Path(base)/f;copy_file(src,stage/'assets/remotion-starter/node_modules'/src.relative_to(dependencies))
        (stage/'projects').mkdir()
        junction=stage/'fixtures/node_modules';target=stage/'assets/remotion-starter/node_modules'
        command=f"New-Item -ItemType Junction -Path '{str(junction).replace(chr(39),chr(39)*2)}' -Target '{str(target).replace(chr(39),chr(39)*2)}' | Out-Null"
        run(['powershell','-NoProfile','-Command',command],stage)
        assert junction.resolve()==target.resolve() and junction.resolve().is_relative_to(stage)
        py=sys.executable
        current=json.loads(run([py,'scripts/verify-kb-release.py','--scope','all'],stage))
        historical=json.loads(run([py,'scripts/verify-kb-release.py','--historical','--scope','all'],stage))
        tsc=stage/'assets/remotion-starter/node_modules/typescript/bin/tsc'
        run(['node',str(tsc),'--project','assets/remotion-starter/tsconfig.json'],stage)
        run(['node',str(tsc),'--project','fixtures/tsconfig.shorts.json'],stage)
        imports=run(['node','-e',"const {createRequire}=require('node:module');const r=createRequire(process.cwd()+'/fixtures/direction-regression/mechanism/index.tsx');for(const p of ['react','remotion','three']){console.log(p+': '+r.resolve(p));r(p)}"],stage)
        assert str(root/'projects').lower() not in imports.lower()
        links=local_links(stage);assert not links['broken'],links
        episode=dest/f'fresh-{number}'
        run([py,'scripts/create-episode.py',str(episode),'--id',f'EmptyQueue{number}'],stage)
        install=run(['npm.cmd','ci','--no-audit','--no-fund'],episode)
        run(['node',str(episode/'node_modules/typescript/bin/tsc'),'--project','tsconfig.json'],episode)
        assert not list((stage/'projects').iterdir())
        report['runs'].append({'root':str(stage),'emptyProjects':True,'currentFiles':current['filesChecked'],'historicalFiles':historical['filesChecked'],'recordedHashesMatch':current['recordedHashesMatch'] and historical['recordedHashesMatch'],'starterTypecheck':True,'fixtureTypecheck':True,'imports':imports.splitlines(),'linkResolution':links,'freshEpisode':str(episode),'freshNpmCiAndTypecheck':True,'dependencyTarget':str(junction.resolve())})
    print(json.dumps(report,indent=2))
if __name__=='__main__':main()
