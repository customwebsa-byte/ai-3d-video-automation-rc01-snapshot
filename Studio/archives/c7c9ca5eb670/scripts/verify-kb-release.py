"""Verify the recorded knowledge-base source and artifact hashes without changing files."""
import argparse,hashlib,json
from pathlib import Path

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--scope',choices=['source','artifacts','all'],default='all')
    args=parser.parse_args();root=args.root.resolve()
    manifest=json.loads((root/'assets/verification/2026-11-22/release-manifest.json').read_text(encoding='utf-8'))
    missing=[];changed=[];checked=0
    for row in manifest['files']:
        if args.scope!='all' and row['kind']!=args.scope:continue
        path=(root/row['path']).resolve()
        if not path.is_relative_to(root):raise ValueError('Manifest path leaves the knowledge-base root')
        checked+=1
        if not path.is_file():missing.append(row['path'])
        elif hashlib.sha256(path.read_bytes()).hexdigest()!=row['sha256']:changed.append(row['path'])
    report={'revision':manifest['revision'],'scope':args.scope,'filesChecked':checked,'missing':missing,'changed':changed,'recordedHashesMatch':not missing and not changed,'meaning':'Hash verification confirms the recorded revision; it does not replace visual, listening or publication review.','recordedAcceptance':manifest['acceptance']}
    print(json.dumps(report,indent=2))
    return 0 if report['recordedHashesMatch'] else 1

if __name__=='__main__':raise SystemExit(main())
