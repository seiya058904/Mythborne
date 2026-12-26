"""Verify a public Vite build, then make a self-contained double-clickable edition.

Only the Python standard library is required. Never package a development tree.
Both public and offline builds use the same production JS, CSS and decoded assets.
"""
from __future__ import annotations

import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SOUNDS = json.loads((ROOT / 'scripts/sfx_sha256.json').read_text(encoding='utf8'))
SCENES = 'east_sea flame_mountain heaven_gate primordial_chaos sanctum sword_array'.split()
MIME = {'.webp':'image/webp', '.png':'image/png', '.json':'application/json', '.m4a':'audio/mp4', '.woff2':'font/woff2'}
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf8'))['version']


def approved_assets() -> set[str]:
    """Check the package independently of the build plugin, including unexpected files."""
    files = {'ui/omensEast.webp', 'ui/omensWest.webp', 'ui/immortals.webp', 'ui/visions.png', 'ui/realms.png', 'bgm/bgm_menu.m4a', 'bgm/bgm_battle.m4a', 'ui/regalia.png', 'ui/waves.png', 'ui/daoyuan.webp', 'ui/icons.png', 'ui/scroll.png', 'ui/washes.png', 'ui/dais.png', 'ui/omens.png', 'ui/jewels.png', 'ui/register.png', 'ui/dragoncase.png', 'ui/aureoles.png', 'ui/ascension.png', 'ui/cirrus.png', 'ui/ming.png', 'ui/portal.png', 'ui/lacquer.png', 'ui/medallions.png', 'ui/skyarchive.png', 'ui/invocations.png', 'ui/caskets.png', 'ui/oracle.png', 'ui/clasps.png', 'ui/writ.png', 'ui/votives.png', 'ui/cinnabar.png', 'ui/pillars.png', 'ui/axes.png', 'ui/dawn.png', 'ui/enamel.png', 'ui/glaives.png', 'ui/tempest.png', 'ui/inks.png', 'ui/edicts.png', 'ui/swords.png', 'ui/crest.png', 'ui/decrees.png',
             'card_back.png', 'card_back_mask.png', 'cards_mask_atlas.png', 'cards_figure_atlas.png', 'treasures_mask_atlas.png',
             'scenes/altar.png', 'scenes/life.png', 'type/ma-shan-zheng.woff2', 'type/ma-shan-zheng-extended.woff2', 'type/OFL.txt'}
    files.update({'ui/incarnations.webp', 'ui/brushfire.webp', 'ui/sacraments.webp', 'ui/genesis.webp', 'ui/realms.webp', 'ui/omens.webp', 'ui/empyrean.webp', 'ui/pilgrimage.webp', 'ui/tutelary.webp', 'ui/genesis-sky.webp'})
    files.update({'ui/streaks.webp','ui/brocade.webp'})
    files.update({'ui/impact-seals.webp', 'ui/fanfare.webp'})
    files.update({'ui/moon-terrace.webp', 'ui/preference-scroll.webp'})
    files.update({'ui/hunters.webp'})
    files.update({'ui/instruments.webp'})
    files.update({'ui/leaves.webp'})
    files.update({'ui/endpapers.webp', 'ui/vestments.webp'})
    files.update({'ui/tablets.webp'})
    files.update({'ui/offerings.webp', 'ui/arsenal.png'})
    files.update({'ui/strikes.webp', 'ui/assault.webp', 'ui/poles.png', 'ui/companions.webp', 'ui/epiphanies.webp'})
    files.update(f'{atlas}_atlas.{suffix}' for atlas in ['cards','cards_prime','treasures','fx','props']
                 for suffix in ('png', 'json'))
    files.update(f'scenes/{scene}_{layer}.png' for scene in SCENES for layer in ('far','mid','fg','ink'))
    files.update(f'{cover}_{tier}{mask}.png' for cover in ['pack','vault']
                 for tier in ('bronze','epic','primordial') for mask in ('','_mask'))
    files.update(f'sfx/{key}' for key in SOUNDS)
    studies = json.loads((ROOT / 'src/render/studies.json').read_text(encoding='utf8'))
    frames = json.loads((ROOT / 'public/assets/cards_atlas.json').read_text(encoding='utf8'))['frames']
    prime = json.loads((ROOT / 'public/assets/cards_prime_atlas.json').read_text(encoding='utf8'))['frames']
    files.update({'cards_prime_mask_atlas.png','cards_prime_figure_atlas.png','ui/zenith.webp','ui/zenith-sky.webp'})
    files.update({'ui/celestials.webp','ui/north-sea.webp','ui/celestial-sky.webp','ui/celestial-dawn.webp'})
    if (set(prime) & set(frames)) - {'guanyin','guanyin_awakened'} or set(studies) != set(frames) | set(prime) | {'boss_luohou_awakened'}:
        raise ValueError('Unexpected or missing character painting')
    files.update(f'ui/oaths/{key}.webp' for key in studies)
    return {'assets/'+item for item in files}


def verify(src: Path) -> dict[str, bytes]:
    if not src.is_dir() or src.is_symlink():
        raise ValueError('Use a real directory containing a public production build')
    files = {}
    for disk in sorted(src.rglob('*')):
        if disk.is_symlink() or disk.resolve() != disk.absolute():
            raise ValueError(f'Linked file or directory: {disk}')
        if disk.is_file():
            files[disk.relative_to(src).as_posix()] = disk
    expected = approved_assets() | {'index.html', 'THIRD_PARTY_LICENSES.md'}
    for ext in ('js','css'):
        entry = [key for key in files if re.fullmatch(r'assets/index-[\w-]+\.'+ext, key)]
        if len(entry) != 1:
            raise ValueError(f'Expected one entry {ext} file, found {len(entry)}')
        chunks = [key for key in files if re.fullmatch(r'assets/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]+\.'+ext, key)]
        expected.update(chunks)
    if set(files) != expected:
        raise ValueError(f'Unexpected or missing files: {sorted(set(files) ^ expected)}')
    payload = {name:disk.read_bytes() for name,disk in files.items()}
    for name, data in payload.items():
        if name.endswith(('.js','.css','.html')):
            continue
        if name == 'THIRD_PARTY_LICENSES.md':
            if data != (ROOT/name).read_bytes():
                raise ValueError('Stale credit notices')
        elif name.startswith('assets/sfx/'):
            if sha256(data).hexdigest() != SOUNDS[Path(name).name]:
                raise ValueError('Unapproved sample: '+name)
        elif data != (ROOT/'public'/name).read_bytes():
            raise ValueError('Stale or changed resource: '+name)
    return payload


# Use standard Blob URLs for fetch, HTML image loaders and code-split ES module
# chunks without replacing fetch(), patching browser security or needing HTTP.
LOADER = """
{
  const dec=(b64)=>{
    const raw=atob(b64);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    return bytes;
  };
  const urls=Object.create(null);
  for (const [name, type, data] of __ASSETS__) {
    urls['./'+name]=URL.createObjectURL(new Blob([dec(data)],{type}));
  }
  window.__MYTHBORNE_ASSETS__=Object.freeze(urls);
  const td=new TextDecoder();
  const chunks=Object.create(null);
  window.__MYTHBORNE_CHUNKS__=chunks;
  for (const [name, deps, data] of __CHUNKS__) {
    let src=td.decode(dec(data));
    for (const dep of deps) {
      const q=JSON.stringify(chunks[dep]);
      src=src.split('"./'+dep+'"').join(q).split("'./"+dep+"'").join(q);
    }
    chunks[name]=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
  }
  Object.freeze(chunks);
  import(chunks[__ENTRY__]);
}
"""


def _topo_chunks(js_sources: dict[str, str], entry_name: str) -> tuple[list[tuple[str, list[str], str]], dict[str, int]]:
    known = set(js_sources)
    rewritten: dict[str, str] = {}
    deps_map: dict[str, list[str]] = {}
    map_deps_re = re.compile(r'const __vite__mapDeps=\([^;]*?\)=>i\.map\(i=>d\[i\]\);')
    dyn_import_re = re.compile(r'import\(\s*["\']\./([^"\']+\.js)["\']\s*\)')
    static_ref_re = re.compile(r'(?:from|import)\s*["\']\./([^"\']+\.js)["\']')

    for name, raw in js_sources.items():
        code = map_deps_re.sub('const __vite__mapDeps=()=>[];', raw)
        if '__vite__mapDeps' in code and 'const __vite__mapDeps=()=>[];' not in code and 'const __vite__mapDeps=' in code:
            raise ValueError(f'Failed to neutralize __vite__mapDeps in {name}')

        def replace_dyn(m: re.Match[str]) -> str:
            target = m.group(1)
            if target not in known:
                raise ValueError(f'Unknown dynamic chunk {target} referenced by {name}')
            return f'import(window.__MYTHBORNE_CHUNKS__[{json.dumps(target)}])'

        code = dyn_import_re.sub(replace_dyn, code)
        deps = sorted(set(static_ref_re.findall(code)))
        unknown = [d for d in deps if d not in known]
        if unknown:
            raise ValueError(f'Unknown static chunk(s) {unknown} referenced by {name}')
        rewritten[name] = code
        deps_map[name] = deps

    if entry_name not in known:
        raise ValueError(f'Missing entry chunk: {entry_name}')

    # Blob URLs must exist before any static importer is rewritten. The
    # entry can itself import shared data, and lazy chunks can import both.
    # Only the entry is executed, after all URLs have been registered.
    order: list[str] = []
    resolved: set[str] = set()
    remaining = sorted(known)
    while remaining:
        ready = [k for k in remaining if all(d in resolved for d in deps_map[k])]
        if not ready:
            raise ValueError(f'Cyclic static chunk dependency among: {remaining}')
        for k in ready:
            order.append(k)
            resolved.add(k)
        remaining = [k for k in remaining if k not in resolved]

    rank = {name.rsplit('-', 1)[0]: idx for idx, name in enumerate(order)}
    payload = [(name, deps_map[name], b64encode(rewritten[name].encode('utf8')).decode('ascii')) for name in order]
    return payload, rank


def _ordered_scripts(files: dict[str,bytes]):
    """Verify the offline dependency graph during the Pages check too."""
    entry_js = next(path for path in files if re.fullmatch(r'assets/index-[\w-]+\.js', path))
    js_sources = {Path(path).name: data.decode('utf8') for path, data in sorted(files.items()) if path.endswith('.js')}
    return entry_js, _topo_chunks(js_sources, Path(entry_js).name)


def standalone(files: dict[str,bytes]) -> bytes:
    page = files['index.html'].decode('utf8')
    entry_js, (chunks, chunk_rank) = _ordered_scripts(files)
    entry_css = next(path for path in files if re.fullmatch(r'assets/index-[\w-]+\.css', path))
    entry_name = Path(entry_js).name

    def css_sort_key(path: str) -> tuple[int, int, str]:
        if path == entry_css:
            return (0, 0, path)
        stem = Path(path).name.rsplit('-', 1)[0]
        return (1, chunk_rank.get(stem, 10_000), path)

    css_paths = sorted((p for p in files if p.endswith('.css')), key=css_sort_key)
    css = '\n'.join(files[p].decode('utf8') for p in css_paths)

    def uri(name: str) -> str:
        return f'data:{MIME[Path(name).suffix]};base64,'+b64encode(files[name]).decode('ascii')

    def replace_once(needle: str, value: str):
        nonlocal page
        if page.count(needle) != 1:
            raise ValueError('Unexpected Vite HTML: '+needle)
        page = page.replace(needle, value)

    icon = 'assets/pack_primordial.png'
    replace_once(f'href="./{icon}"', f'href="{uri(icon)}"')
    css = re.sub(r'url\(\.\./(assets/[\w./-]+)\)', lambda m:'url('+uri(m[1])+')', css)
    # Vite quotes inline SVGs that contain spaces. Only embedded data and
    # same-document fragments may remain after replacing bundled assets.
    # Vite percent-encodes fragment paints inside embedded gradients, e.g.
    # fill='url(%23cloud)'. Inspect CSS tokens outside those quoted payloads.
    outside = re.sub(r'url\("data:image/svg\+xml,[^"]*"\)', '', css, flags=re.I)
    if re.search(r"""url\((?!\s*["']?(?:data:|#))""", outside, re.I) or '</style' in css.lower():
        raise ValueError('Unresolved CSS dependency')
    page = re.sub(r'\s*<link rel="modulepreload"[^>]*>', '', page)
    replace_once(f'<link rel="stylesheet" crossorigin href="./{entry_css}">', f'<style>{css}</style>')
    assets = [(k, MIME[Path(k).suffix], b64encode(data).decode('ascii')) for k,data in sorted(files.items())
              if Path(k).suffix in ('.png','.webp','.json','.m4a') and k!='assets/scenes/altar.png']
    loader = (
        LOADER
        .replace('__ASSETS__', json.dumps(assets, separators=(',',':')))
        .replace('__CHUNKS__', json.dumps(chunks, separators=(',',':')))
        .replace('__ENTRY__', json.dumps(entry_name))
    )
    replace_once(f'<script type="module" crossorigin src="./{entry_js}"></script>',
                 '<script type="module">'+loader+'</script>')
    policy = ("default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; "
              "connect-src blob:; img-src blob: data:; media-src blob:; font-src data:; base-uri 'none'")
    replace_once('<head>', f'<head>\n    <meta http-equiv="Content-Security-Policy" content="{policy}">')
    return page.encode('utf8')


INTRO = f"""洪荒神话 · 封神录「诸神临世」  V{VERSION}

解压后用新版 Chrome 或 Edge 打开 index.html，启用硬件加速以体验 WebGL 2 战场。
无需安装软件或连接网络。首次点击后开始播放音乐与音效。

点「出征」查看敌情与奖励，调整神将、灵宝与秘卷，进入战场后默认智能出牌。
点战况按钮暂停并查看各方详情。在设置中可以改用手动出牌、跳过特写或减少动态与闪光。

进度保存在当前浏览器。离线版与网页版的存档相互独立。移动文件、更新游戏、换设备或清除浏览数据前，
请从首页打开「本地存档」，导出备份。在新位置打开游戏后，把备份导入空白存档即可继续。
浏览器无痕模式或禁用存储时，请在关页前手动导出备份。
"""

def package(src: Path, destination: Path):
    files = verify(src)
    members = {
        'index.html': standalone(files), 'LICENSE':(ROOT/'LICENSE').read_bytes(),
        'OFL.txt':files['assets/type/OFL.txt'], 'THIRD_PARTY_LICENSES.md':(ROOT/'THIRD_PARTY_LICENSES.md').read_bytes(),
        '打开说明.txt':INTRO.encode('utf-8-sig'),
    }
    destination.mkdir(parents=True, exist_ok=False)
    offline = destination / f'Mythborne-{VERSION}-offline.zip'
    with ZipFile(offline, 'x') as archive:
        for name,data in members.items():
            entry = ZipInfo(name,(2026,1,1,0,0,0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(offline, 'r') as archive:
        if archive.testzip() or set(archive.namelist()) != set(members):
            raise ValueError('Failed archive readback')
        extracted = destination / 'offline'
        extracted.mkdir()
        for name,expected in members.items():
            member = archive.read(name)
            if member != expected:
                raise ValueError('Incorrect archive contents: '+name)
            (extracted / name).write_bytes(member)
    metadata = {
        'package': offline.name, 'sha256': sha256(offline.read_bytes()).hexdigest(),
        'size': offline.stat().st_size,
        'embedded': {name:sha256(data).hexdigest() for name,data in members.items()},
        'source': {key:sha256(value).hexdigest() for key,value in files.items()},
    }
    (destination / 'manifest.json').write_text(json.dumps(metadata, indent=2, ensure_ascii=False)+'\n',encoding='utf8')
    print(f"Verified {len(files)} production files and {len(SOUNDS)} approved samples")
    print(f"{offline}  {metadata['size']} bytes  {metadata['sha256']}")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', type=Path, help='public Vite output directory')
    parser.add_argument('destination', nargs='?', type=Path, help='new directory for archive and verification copy')
    args = parser.parse_args()
    if args.destination:
        package(args.build, args.destination)
    else:
        files = verify(args.build)
        _ordered_scripts(files)
        print(f'Verified {len(files)} public files')
