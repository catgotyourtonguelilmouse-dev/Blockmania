from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (root / 'app/build.gradle.kts').read_text(encoding='utf-8')
checks = {
    'Android wrapper version 5.101.19': 'versionName = "5.101.19"' in gradle and 'versionCode = 51029' in gradle,
    'joystick radius follows rendered size': 'Math.min(r.width,r.height)*.32' in html,
    'joystick handles pointer cancellation and lost capture': "stick.addEventListener('pointercancel',joyEnd);stick.addEventListener('lostpointercapture',joyEnd)" in html,
    'HUD coordinates are validated and viewport-clamped': 'function boundedTouchHudPosition' in html and 'w-8-r.right' in html and 'h-8-r.bottom' in html,
    'HUD edit drag handles pointer cancellation and capture loss': "el.addEventListener('pointercancel',finish);el.addEventListener('lostpointercapture',finish)" in html,
    'HUD layout reapplies after resize and orientation change': "addEventListener('resize',()=>{if(!touchHudEditing){applyTouchHud();saveTouchHud();}else applyTouchHud();}" in html and "addEventListener('orientationchange'" in html,
    'app focus loss releases active touch actions': 'function releaseMobileInputs()' in html and "addEventListener('blur',releaseMobileInputs)" in html,
    'crosshair mode exposes explicit mine/place/use controls': 'body.bm-android-app.bedrock-crosshair #buttons #mine' in html and 'body.bm-android-app.bedrock-crosshair #buttons #place' in html and 'body.bm-android-app.bedrock-crosshair #buttons #use' in html,
    'compact landscape layout is defined': '@media(max-height:430px) and (orientation:landscape)' in html,
    'existing touch HUD storage key is preserved': "const TOUCH_HUD_KEY='blockmania_touch_hud_v1'" in html,
}
for name, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + name)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {sum(checks.values())}/{len(checks)} touch/HUD checks')
