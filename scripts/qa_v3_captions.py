"""Verify the precise scope of the last two training hints in the web builds.

Used when presenting 1x combat captures recorded before the final copy edit.
A different byte anywhere else (even in CSS) invalidates that comparison.
"""
import hashlib
import json
from v3_film import ROOT, verify_web

MEDIA=ROOT/'output/v3'
BASE='d986ec0c103aa917f920a4878840bdeb747b7a74c3c0086b7f46b2832279ed2f'
REVISIONS=[
    ('每 10 级自动突破，升星并强化道法。','每 10 级突破，40 级满星、道法满级，50 级圆满。'),
    ('每 5 级自动进阶，增强宝术与被动。','每 5 级进阶，20 级圆满。固定效果不随等级提升。'),
]


def files(folder):
    return {path.relative_to(folder).as_posix():path for path in folder.rglob('*') if path.is_file()}


def validate(first,final):
    old=verify_web(first)
    new=verify_web(final)
    if old!=BASE or old==new:
        raise ValueError('Expected the recording build and the distinct final build')
    a=files(first)
    b=files(final)
    (before,)=set(a)-set(b)
    (after,)=set(b)-set(a)
    if not all(name.startswith('assets/index-') and name.endswith('.js') for name in (before,after)):
        raise ValueError('Expected only a renamed JavaScript bundle')
    index=a.pop('index.html').read_bytes()
    if index.count(before.encode())!=1 or index.replace(before.encode(),after.encode())!=b.pop('index.html').read_bytes():
        raise ValueError('HTML changed beyond the bundle URL')
    code=a.pop(before).read_bytes()
    for start,end in REVISIONS:
        if code.count(start.encode())!=1 or end.encode() in code:
            raise ValueError('Training caption not uniquely located')
        code=code.replace(start.encode(),end.encode())
    if code!=b.pop(after).read_bytes():
        raise ValueError('Bundle differs outside the two static captions')
    if a.keys()!=b.keys():
        raise ValueError('Different remaining resources')
    for name in a:
        if a[name].read_bytes()!=b[name].read_bytes():
            raise ValueError('Resource changed: '+name)
    return dict(captureBuild=old,finalBuild=new,sourceBundle=before,currentBundle=after,
                replacements=REVISIONS,unchangedFiles=len(a),unchangedBytes=sum(p.stat().st_size for p in a.values()),
                finalBytes=sum(p.stat().st_size for p in files(final).values()),
                finalJsSHA256=hashlib.sha256(code).hexdigest())


if __name__=='__main__':
    result=validate(MEDIA/'gold-web',MEDIA/'crown-web')
    serialized=json.dumps(result,ensure_ascii=False,indent=2)+'\n'
    proof=MEDIA/'captions.json'
    if proof.exists():
        if proof.read_text(encoding='utf8')!=serialized:
            raise ValueError('Proof already exists for a different bundle')
    else:
        proof.write_text(serialized,encoding='utf8')
    print(serialized)
