# Blockmania 5.101.11 — Manual Texture Pack v69 Integration

## Face mapping
- Top: source `Top view` image.
- Bottom: source `Bottom view` image.
- Four vertical faces: the same source `Side view` image is reused for west, east, north and south.
- Each source face is downsampled to 16×16 RGBA with nearest-neighbour sampling, then the existing renderer scales it to a 32×32 atlas tile using nearest-neighbour filtering. Mipmaps remain disabled.
- The runtime atlas uses 64 columns × 58 rows of 32×32 cells (2048×1856 px for 609 registered block types), keeping the full atlas within a 2048×2048 texture-size budget.

## Applied textures
- 192 block IDs receive manual-pack face textures.
- 19 block-library entries were added for manual-pack variants not previously represented by a block ID.
- Dedicated Silverbirch and Mycoria log block IDs are registered for the additional unique biome Wood folders; byte-identical Bloomwhisper/Prismspire/Silverleaf wood folders share the Silverbirch log texture.
- The four dedicated biome foliage textures (Bloomwhisper Meadow, Mycoria Grove, Prismspire Highlands and Silverleaf Grove) are now selected by their matching biome tree definitions.
- Seven additional grass types (Bloomwhisper, Redwood, Mirewood/Swamp, Mycoria, Silverbirch, Silverleaf and Wildvine) are registered and selected by their matching biome terrain definitions, preserving the distinct per-biome grass textures in the pack.
- Dedicated Silverbirch and Mycoria log block IDs are registered for the additional unique biome Wood folders; byte-identical Bloomwhisper/Prismspire/Silverleaf wood folders share the Silverbirch log texture.
- All block-library cube entries are included in the existing placement allow-list so Builder Workshop block items can be placed in-world.
- The atlas is embedded in `app/src/main/assets/index.html`; the game does not need to load the 71 MB source ZIP at runtime.

## Source-folder choices and exceptions
- Universal Dirt is used for all legacy dirt/soil aliases, following the project rule that dirt is one universal block texture.
- The Red Nether Bricks folder contained two textures per view; the brighter red `Nether Bricks.webp` was selected for `red_nether_bricks`.
- The Stone Bricks folder contained both `Stone Bricks.png` and `Bricks.webp`; these were mapped separately to `stone_bricks` and `bricks`/`bricks_block`.
- The duplicate file-ID Dirt images under Oaklands were not used; the named `Universal_Dirt.png` was selected.
- The existing empty folders remain untouched. Blocks with no populated matching folder retain the game’s original procedural fallback texture.

## New block IDs
- `blackstone_bricks` — Blackstone Bricks
- `bloomwhisper_meadow_leaves` — Bloomwhisper Meadow Leaves
- `mycoria_grove_leaves` — Mycoria Grove Leaves
- `prismspire_highlands_leaves` — Prismspire Highlands Leaves
- `silverleaf_grove_leaves` — Silverleaf Grove Leaves
- `bloomwhisper_meadow_planks` — Bloomwhisper Meadow Planks
- `emberwood_forest_planks` — Emberwood Forest Planks
- `mycoria_grove_planks` — Mycoria Grove Planks
- `prismspire_highlands_planks` — Prismspire Highlands Planks
- `silverleaf_grove_planks` — Silverleaf Grove Planks
- `silverbirch_log` — Silverbirch Log
- `mycoria_log` — Mycoria Log
- `bloomwhisper_grass` — Bloomwhisper Meadow Grass
- `redwood_grass` — Ironwood Redwood Grass
- `swamp_grass` — Mirewood Swamplands Grass
- `mycoria_grass` — Mycoria Grove Grass
- `silverbirch_grass` — Silverbirch Forest Grass
- `silverleaf_grass` — Silverleaf Grove Grass
- `wildvine_grass` — Wildvine Jungle Grass

## Mapping totals
- Unique source image folders: 172
- Mapped game block IDs: 192
- Source image dimensions encountered: {'1536x1536': 438, '1254x1254': 84, '32x32': 54}

Full per-face file mapping: `TEXTURE_ATLAS_INTEGRATION_5_101_11_MANIFEST.json`.

- Final atlas layout: 64 columns × 58 rows, 2048 × 1856 px, 609 registered block types.

## Source folder coverage audit

- 525 source images were decoded and verified; no corrupt image files were found.
- All 172 populated source folders are represented: 152 are directly referenced by game block IDs and 20 are byte-identical duplicates of mapped source folders.
- No populated source folder is unmatched.
- The 22 empty block folders are preserved in the manual archive and were not added as atlas entries.
