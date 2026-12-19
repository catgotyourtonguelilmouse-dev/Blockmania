from __future__ import annotations
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
manifest = json.loads((ROOT / 'docs/TEXTURE_ATLAS_INTEGRATION_5_101_11_MANIFEST.json').read_text(encoding='utf-8'))

match = re.search(r'const BM_MANUAL_TEXTURE_PACK_V69=(\{.*?\});\nObject\.assign\(BM_USER_REFERENCE_TEXTURES, BM_MANUAL_TEXTURE_PACK_V69\);', html, re.S)
assert match, 'Embedded manual texture atlas payload was not found'
textures = json.loads(match.group(1))
expected = set(manifest['mapped_game_block_ids'])
assert set(textures) == expected, 'Embedded texture IDs do not match the manifest'
assert len(textures) == 192, f'Expected 192 texture-mapped IDs, found {len(textures)}'
for block_id, faces in textures.items():
    assert set(faces) == {'top', 'side', 'bottom'}, f'{block_id} does not have all 3 source faces'
    for face, encoded in faces.items():
        raw = base64.b64decode(encoded, validate=True)
        assert len(raw) == 16 * 16 * 4, f'{block_id}/{face} is not 16×16 RGBA'

assert 'const faceMaps=[side,side,top,bottom,side,side];' in html, 'Top/bottom/four-side face mapping is incorrect'
assert '...BM_BLOCK_LIBRARY.map(b=>b.id)' in html, 'Block-library items are not included in the placeable block allow-list'
assert 'const VOXEL_ATLAS_COLS=64;' in html, 'Atlas should use the compact 64-column mobile-safe layout'
assert 'const ATLAS_CELL=32,ATLAS_COLS=VOXEL_ATLAS_COLS,ATLAS_ROWS=Math.ceil(typeOrder.length*6/ATLAS_COLS);' in html, 'Atlas does not allocate six faces for every registered block'

new_defs_match = re.search(r'BM_BLOCK_LIBRARY\.push\(\.\.\.(\[.*?\])\);[\s\S]*?for\(const def of BM_BLOCK_LIBRARY\)', html)
assert new_defs_match, 'Custom block-library entries were not inserted before atlas registration'
new_defs = json.loads(new_defs_match.group(1))
new_ids = {x['id'] for x in new_defs}
assert new_ids == set(manifest['new_block_library_ids']), 'Custom library IDs differ from the manifest'
assert len(new_ids) == 19, f'Expected 19 custom block-library entries, found {len(new_ids)}'

base_type_order = re.search(r'const typeOrder=(\[[\s\S]*?\]);', html)
assert base_type_order, 'Initial block type order not found'
registered_ids = re.findall(r"'([^']+)'", base_type_order.group(1))
base_library_match = re.search(r'const BM_BLOCK_LIBRARY=(\[.*?\]);', html, re.S)
assert base_library_match, 'Base block library not found'
base_library = json.loads(base_library_match.group(1))
for definition in base_library + new_defs:
    if definition['id'] not in registered_ids:
        registered_ids.append(definition['id'])
assert len(registered_ids) == manifest['atlas_layout']['block_types'] == 609
rows = (len(registered_ids) * 6 + 63) // 64
assert rows == manifest['atlas_layout']['rows'] == 58
assert 64 * 32 == manifest['atlas_layout']['width_px'] == 2048
assert rows * 32 == manifest['atlas_layout']['height_px'] == 1856
assert max(manifest['atlas_layout']['width_px'], manifest['atlas_layout']['height_px']) <= 2048

for biome_id, required in {
    'redwoodForest': ("surface:'redwood_grass'",),
    'jungle': ("surface:'wildvine_grass'",),
    'swamp': ("surface:'swamp_grass'",),
    'birchForest': ("surface:'silverbirch_grass'",),
    'flowerMeadow': ("surface:'bloomwhisper_grass'", "woodType:'silverbirch_log'", "leavesType:'bloomwhisper_meadow_leaves'"),
    'birchGrove': ("surface:'silverleaf_grass'", "woodType:'silverbirch_log'", "leavesType:'silverleaf_grove_leaves'"),
    'mushroomGrove': ("surface:'mycoria_grass'", "woodType:'mycoria_log'", "leavesType:'mycoria_grove_leaves'"),
    'crystalHighlands': ("woodType:'silverbirch_log'", "leavesType:'prismspire_highlands_leaves'"),
}.items():
    pos = html.find(f"id:'{biome_id}'")
    assert pos >= 0, f'Biome {biome_id} is missing'
    stanza = html[pos:html.find('\n },', pos) if html.find('\n },', pos) > 0 else pos + 600]
    for token in required:
        assert token in stanza, f'{biome_id} missing {token}'

assert len(manifest['mappings']) == 192
assert all(set(m['source_files']) == {'Top view', 'Side view', 'Bottom view'} for m in manifest['mappings'])
assert len(manifest['unmapped_empty_or_unavailable_folders']) == 0, 'A mapped source group is missing one or more face views'
assert manifest['face_mapping']['side'] == 'Side view reused on all four vertical faces'
source_audit = manifest['source_folder_audit']
assert source_audit['populated_source_groups'] == 172
assert source_audit['directly_mapped_source_groups'] == 152
assert source_audit['byte_identical_duplicate_groups'] == 20
assert source_audit['unmatched_populated_groups'] == 0
assert source_audit['empty_block_folders_preserved'] and len(source_audit['empty_block_folders_preserved']) == 22
assert source_audit['image_files_verified'] == 525 and source_audit['corrupt_images'] == 0

print('PASS: 192 mapped block IDs have top/side/bottom 16×16 RGBA tiles')
print('PASS: same side image is assigned to all four vertical cube faces')
print('PASS: atlas allocates six faces per registered block')
print('PASS: 609 block types fit a 2048×1856 atlas (64 columns × 58 rows)')
print('PASS: all 19 custom block-library entries are registered before atlas construction')
print('PASS: seven biome-specific grass surfaces and four foliage variants are wired')
print('PASS: all 172 populated source groups are directly mapped or verified byte-identical duplicates; 22 empty folders remain untouched')
