from pathlib import Path
root = Path(__file__).resolve().parents[1]
html = (root / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (root / 'app/build.gradle.kts').read_text(encoding='utf-8')
checks = {
    'wrapper version 5.101.19': 'versionName = "5.101.19"' in gradle and 'versionCode = 51029' in gradle,
    'mobile low-memory tier uses device hints': 'navigator.deviceMemory' in html and 'navigator.hardwareConcurrency' in html and 'bmLowMemoryDevice' in html,
    'mobile requests low-power WebGL preference': "powerPreference:isTouchDevice?'low-power':'high-performance'" in html,
    'conservative mobile pixel ratio at startup': 'bmLowMemoryDevice?.68:.78' in html,
    'mobile pixel ratio has explicit cap and floor': 'const cap=isTouchDevice?(bmLowMemoryDevice?.76:.90):1.5' in html and 'const floor=isTouchDevice?.55:.65' in html,
    'single graphics controller applies all quality settings': 'function applyGraphicsOptions()' in html and 'adaptiveQualityScale*scale' in html,
    'adaptive quality delegates to shared controller': 'adaptiveQualityScale=next;\n  applyGraphicsOptions();' in html,
    'mobile shadow restriction remains authoritative': "!bmLowMemoryDevice&&graphicsMode!=='low'&&visualPreset!=='mobile'" in html,
    'anisotropy reduced on conservative devices': 'Math.min(bmLowMemoryDevice?2:4,renderer.capabilities.getMaxAnisotropy())' in html,
    'local renderer diagnostics exposed without telemetry': 'window.BM_GRAPHICS_DIAGNOSTICS=()=>({' in html,
}
for name, ok in checks.items(): print(('PASS' if ok else 'FAIL') + ': ' + name)
if not all(checks.values()): raise SystemExit(1)
print(f'PASS: {sum(checks.values())}/{len(checks)} graphics/memory checks')
