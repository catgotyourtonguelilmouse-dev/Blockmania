from pathlib import Path
root = Path(__file__).resolve().parents[1]
activity = (root / 'app/src/main/java/com/blockmania/bedrock/MainActivity.kt').read_text(encoding='utf-8')
html = (root / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (root / 'app/build.gradle.kts').read_text(encoding='utf-8')
checks = {
    'wrapper version 5.101.10': 'versionName = "5.101.10"' in gradle and 'versionCode = 51020' in gradle,
    'native pause forwards lifecycle event': 'override fun onPause()' in activity and 'window.__bmHandleHostLifecycle?.(true)' in activity,
    'native resume restores WebView and lifecycle': 'override fun onResume()' in activity and 'gameView.onResume()' in activity and 'window.__bmHandleHostLifecycle?.(false)' in activity,
    'screen-on flag clears while paused': 'window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)' in activity,
    'immersive mode restored on resume': 'enterImmersiveMode()' in activity[activity.index('override fun onResume()'):activity.index('override fun onWindowFocusChanged')],
    'renderer exit replaces and destroys crashed WebView': 'onRenderProcessGone' in activity and 'val replacement = createGameView()' in activity and 'view.destroy()' in activity and 'replacement.loadUrl("https://appassets.androidplatform.net/assets/index.html")' in activity,
    'background releases inputs and flushes world state': 'window.__bmHandleHostLifecycle=function(paused)' in html and 'releaseMobileInputs();' in html and 'saveWorldDrops();saveFarmPlots();saveExperience();saveWorldEdits();saveWorldPosition();saveAnimalStates();saveSurvival();saveInventory();' in html,
    'jukebox, ambience and encounter audio suspend/resume': 'bmJukeboxAudio?.ctx?.suspend?.()' in html and 'window.bmJukeboxAudio?.ctx?.suspend?.()' in html and 'bmAmbientCtx?.suspend?.()' in html and 'bmEncounterCtx?.suspend?.()' in html and 'bmJukeboxAudio.ctx?.resume?.()' in html,
    'visibility does not resume audio while host paused': 'document.hidden||window.__BM_HOST_PAUSED' in html,
    'audio preferences respected on resume': 'if(ambientAudioEnabled)bmAmbientCtx?.resume?.()' in html and 'if(encounterMusicEnabled)bmEncounterCtx?.resume?.()' in html,
}
for name, ok in checks.items(): print(('PASS' if ok else 'FAIL') + ': ' + name)
if not all(checks.values()): raise SystemExit(1)
print(f'PASS: {sum(checks.values())}/{len(checks)} lifecycle/audio checks')
