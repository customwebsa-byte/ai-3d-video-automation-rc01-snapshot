"""Verify the recorded knowledge-base source and artifact hashes without changing files."""
import argparse,hashlib,json
from pathlib import Path

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--scope',choices=['source','artifacts','all'],default='all')
    parser.add_argument('--historical',action='store_true',help='Verify the byte-exact c7c9ca5eb670 archive')
    parser.add_argument('--manifest',type=Path,help='An explicit manifest inside the selected root')
    args=parser.parse_args();root=args.root.resolve()
    if args.historical:
        archived=(root/'archives/c7c9ca5eb670').resolve()
        if not archived.is_relative_to(root):raise ValueError('Historical archive leaves the knowledge-base root')
        root=archived
    manifest_path=(args.manifest if args.manifest else root/('assets/verification/2026-11-22/release-manifest.json' if args.historical else 'assets/verification/reconstruction/release-manifest.json')).resolve()
    if not manifest_path.is_relative_to(root):raise ValueError('Manifest leaves the selected root')
    manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
    missing=[];changed=[];checked=0
    for row in manifest['files']:
        if args.scope!='all' and row['kind']!=args.scope:continue
        path=(root/row['path']).resolve()
        if not path.is_relative_to(root):raise ValueError('Manifest path leaves the knowledge-base root')
        checked+=1
        if not path.is_file():missing.append(row['path'])
        else:
            with path.open('rb') as src:
                if hashlib.file_digest(src,'sha256').hexdigest()!=row['sha256']:changed.append(row['path'])
    report={'revision':manifest['revision'],'scope':args.scope,'filesChecked':checked,'missing':missing,'changed':changed,'recordedHashesMatch':not missing and not changed,'meaning':'Hash verification confirms the recorded revision; it does not replace visual, listening or publication review.','recordedAcceptance':manifest['acceptance']}
    print(json.dumps(report,indent=2))
    return 0 if report['recordedHashesMatch'] else 1

if __name__=='__main__':raise SystemExit(main())
