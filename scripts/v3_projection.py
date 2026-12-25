"""Index *uncut* public Chrome tab takes for quick seeking from file://.

Example:
 python -X utf8 scripts/v3_projection.py --web output/v4/release/web myth4-wide
Requires FFmpeg with the WebM muxer and the same local PyAV as the recorder.
The original master remains untouched. Compare every compressed A/V packet
per track, including its order and presentation time, before trusting the copy.
"""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess

import av
from v3_film import OUTPUT, ROOT, verify_web
from v3_film_present import write


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def packets(path):
    kinds = ('video', 'audio')
    timing = {k:[] for k in kinds}
    tracks = {k:hashlib.sha256() for k in kinds}
    with av.open(str(path)) as source:
        assert len(source.streams)==2 and len(source.streams.audio)==len(source.streams.video)==1
        duration = source.duration
        for packet in source.demux():
            if not packet.size:
                continue
            k=packet.stream.type
            tracks[k].update(struct.pack('>I',packet.size))
            tracks[k].update(bytes(packet))
            timing[k].append(round(1000 * float(packet.pts * packet.time_base)))
    return timing, {k:v.hexdigest() for k,v in tracks.items()}, duration


def project(folder: Path, fingerprint: str):
    log, summary = (read(folder/p) for p in ('timeline.json','summary.json'))
    master = folder/'master.webm'
    indexed = folder/'view.webm'
    assert log['buildSha256']==fingerprint
    assert not log['errors'] and not summary['errors']
    portrait=log.get('options',{}).get('portrait',False)
    if portrait:
        assert log['initial']['viewport'][:3]==[390,844,2] and log['initial']['viewport'][3]>0
    assert (log['width'],log['height'])==((780,1688) if portrait else (1920,1080))
    assert (log['capture']['width'],log['capture']['height'])==(log['width'],log['height'])
    assert log['samples']==24 and log['bgm']=='audio' and log['settings']['battleSpeed']==1
    assert log['bytes']==master.stat().st_size
    assert log['settings']['autoPlayCards'] and not log['settings']['skipUltCutscene']
    assert summary['codecs']==dict(video='vp9', audio='opus'), summary['codecs']
    if not indexed.exists():
        subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-n',
                        '-i',str(master),'-map','0:v:0','-map','0:a:0','-c','copy',
                        '-reserve_index_space','8192','-cues_to_front','1',
                        '-cluster_time_limit','2000',str(indexed)],check=True)
    before, media, _ = packets(master)
    after, indexed_media, duration = packets(indexed)
    assert media==indexed_media, 'A/V packet payload changed'
    assert duration and abs(duration/1000-summary['duration'])<600
    shifts = {}
    for track, original in before.items():
        assert len(original)==len(after[track])==summary[track]['n']
        dt = [y-x for x,y in zip(original,after[track])]
        shifts[track] = [min(dt), max(dt)]
        # Opus pre-skip can shift stream timestamps by a few ms.
        assert max(dt)-min(dt)<=1 and max(map(abs,dt))<15, shifts
    report = dict(buildSha256=fingerprint, master=digest(master), indexed=digest(indexed),
                  bytes=indexed.stat().st_size, durationSec=round(duration/1000000,3),
                  encodedStreams=media, count={k:len(v) for k,v in after.items()},
                  ptsDeltaMs=shifts, frameRate=summary['video']['hz'])
    proof=folder/'projection.json'
    if proof.exists():
        assert read(proof)==report, 'A previous projection differs'
    else:
        write(proof,report)
    print(folder.name,report['durationSec'],report['count'],shifts,report['indexed'],flush=True)


def decode(folder: Path):
    """Inspect all frames, including the decoder's tail, in presentation order."""
    video=folder/'view.webm'
    report=read(folder/'projection.json')
    assert digest(video)==report['indexed']
    pts,tracks,_=packets(video)
    assert tracks==report['encodedStreams']
    samples=0
    frames=[]
    with av.open(str(video)) as container:
        stream=container.streams.video[0]
        width,height=stream.width,stream.height
        assert (width,height) in {(1920,1080),(780,1688)}
        stream.thread_type='AUTO'
        stream.thread_count=6
        for frame in container.decode():
            assert not frame.is_corrupt
            if isinstance(frame,av.VideoFrame):
                assert (frame.width,frame.height)==(width,height)
                frames.append(round(1000*float(frame.pts*frame.time_base)))
            else:
                assert isinstance(frame,av.AudioFrame)
                samples+=frame.samples
                rate=frame.sample_rate
    assert frames==pts['video'] and len(frames)==report['count']['video']
    audio=round(samples/rate,3)
    assert samples and abs(audio-report['durationSec'])<.6
    data=dict(source=report['indexed'],width=width,height=height,frames=len(frames),
              allPTSMatch=True,audioSamplesPerChannel=samples,rate=rate,audioSeconds=audio)
    proof=folder/'decode.json'
    if proof.exists():
        assert data==read(proof)
    else:
        write(proof,data)
    print(folder.name,len(frames),'whole frames, audio',audio,'seconds',flush=True)


if __name__=='__main__':
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('--web',default='output/v4/release/web')
    cli.add_argument('names',nargs='+')
    cli.add_argument('--decode',action='store_true',help='Also decode the whole indexed copy and verify every frame')
    opts=cli.parse_args()
    if not all(re.fullmatch('[A-Za-z0-9_-]+',s) for s in opts.names):
        cli.error('Choose a named recording')
    code=verify_web((ROOT/opts.web).resolve())
    for name in opts.names:
        project(OUTPUT/name,code)
        if opts.decode:
            decode(OUTPUT/name)
