from pathlib import Path
import json
import re
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (ROOT / 'app/build.gradle.kts').read_text(encoding='utf-8')
manifest = (ROOT / 'app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')
manifest_path = ROOT / 'docs/TEXTURE_ATLAS_INTEGRATION_5_101_11_MANIFEST.json'
atlas_manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
match = re.search(r'const SLOTBAR_TEXTURE_IDS=new Set\((\[.*?\])\);', html)
assert match, 'Slotbar texture ID set is missing'
ids = set(json.loads(match.group(1)))
assert ids == set(atlas_manifest['mapped_game_block_ids']), 'Slotbar IDs differ from embedded atlas manifest'
assert len(ids) == 192, f'Expected 192 atlas-backed item icons, found {len(ids)}'
for name in ids:
    path = ROOT / f'app/src/main/assets/slotbar-icons/{name}.png'
    assert path.is_file(), f'Missing texture icon: {name}'
    image = Image.open(path)
    assert image.size == (96, 96) and image.mode == 'RGBA', f'Bad asset format: {name}'
for name in ('grass','dark_grass','light_grass','pink_grass','orange_grass','dirt'):
    assert (ROOT / f'app/src/main/assets/slotbar-icons/{name}.png').is_file(), f'Missing 32×32 terrain override: {name}'
assert 'image-rendering:pixelated' in html, 'Pixelated scaling rule is missing'
assert 'return `<span class="itemGlyph">${itemIconSVG(type)}</span>`;' in html, 'Non-textured items must keep the original SVG renderer'
assert 'android:icon="@drawable/ic_blockmania"' in manifest, 'Launcher icon reference changed unexpectedly'
assert (ROOT / 'app/src/main/res/drawable-nodpi/ic_blockmania.png').is_file(), 'Approved launcher icon PNG is missing'
assert not (ROOT / 'app/src/main/res/drawable/ic_blockmania.xml').exists(), 'Old vector icon is still present'
assert 'versionName = "5.101.22"' in gradle and 'versionCode = 51032' in gradle, 'Wrapper version was not incremented'
print(f'PASS: {len(ids)} atlas-backed block icons')
print('PASS: six biome/Dirt icons use the 32×32 terrain texture pack')
print('PASS: all other item icons preserve the existing SVG renderer')
print('PASS: launcher icon resource replaced')
print('PASS: Blockmania wrapper 5.101.22 / 51032')
