# Blockmania 5.101.13 — Progressive World Entry

## Behaviour

The loading screen remains visible while the current player-centre chunk is generated and its detailed mesh is ready. As soon as that one chunk is ready, the loading overlay closes and gameplay begins. Other chunks in the surrounding 3×3 area and the wider visible region continue through the existing generation and mesh queues while the player is playing.

The centre chunk remains the only initial safety gate because the player must have solid, collision-ready terrain at the spawn location. This avoids exposing the player to an ungenerated spawn chunk. The wider area is not required to finish before entry.

## Progress display

While the overlay is visible, the progress indicator reports nearby chunk readiness. After entry, the loading overlay is removed; the background queue continues streaming chunks.

## Validation boundary

This change alters the initial readiness gate only. It does not increase the per-frame generation or mesh budget, and does not claim to solve the separate 20-second chunk-transition or block-break stalls. Those remain separate profiling and optimisation tasks. Static checks are not a substitute for an Android device test.
