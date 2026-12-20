#!/usr/bin/env python3
"""Static regression checks for the 5.101.20 spawn/chunk collision guard."""
from pathlib import Path
import re
root = Path(__file__).resolve().parents[1]
html = (root / "app/src/main/assets/index.html").read_text(encoding="utf-8")
gradle = (root / "app/build.gradle.kts").read_text(encoding="utf-8")
checks = {
    "release version bumped": 'versionName = "5.101.20"' in gradle and "versionCode = 51030" in gradle,
    "saved-position capsule validator exists": "function bmPlayerCapsuleBlockedAt" in html,
    "loaded detailed chunk required": "if(!chunk||chunk.lodOnly)" in html,
    "physics waits for collision-ready chunk": "if(gameStarted&&!bmValidatePlayerChunkPosition())" in html,
    "chunk/dimension revalidation": "bmValidatedPlayerChunkKey===validationKey" in html,
    "stale embedded save recovery": "bmFindSafeSurfacePosition(player.x,player.z,4)" in html,
    "position/velocity reset on recovery": "player.vx=player.vy=player.vz=0" in html,
    "recovery save persisted": "saveWorldPosition();" in html[html.index("function bmValidatePlayerChunkPosition"):html.index("function tryAutoJumpInto")],
    "valid caves preserved": "!bmPlayerCapsuleBlockedAt(player.x,player.y,player.z)" in html,
}
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if not all(checks.values()):
    raise SystemExit(1)
