# Android file import and export — 5.101.4

## Scope

This update adds Android-native file selection and export for the Bedrock APK without requesting broad storage permissions. It uses Android's Storage Access Framework (SAF), so the player chooses the source or destination through the system document UI.

## Import paths

- World backup restore (`.json`) uses the WebView file input and Android `OpenDocument` picker.
- Add-on package import (`.json`) uses the same picker.
- Bedrock structure import (`.mcstructure`) uses the dynamic WebView file input and Android picker.
- Cancelling the picker returns an empty selection to the WebView; no import is attempted.

## Export paths

- Full world backup JSON uses Android `CreateDocument` / Save As.
- Manual/local snapshot export uses the same Save As path.
- Add-on package JSON export uses the same Save As path.
- Browser/desktop builds retain normal browser downloads.

The JavaScript bridge accepts JSON text only and has a bounded payload size. Android writes the bytes to the URI returned by the system picker. A cancelled save reports cancellation in the game's backup/add-on status area.

## Safety and permissions

- No `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, or `MANAGE_EXTERNAL_STORAGE` permission is added.
- The app does not scan shared storage or guess file paths.
- Existing backup validation, explicit restore confirmation, pre-restore local safety snapshot, and rollback verification remain in place.
- WebView file access remains disabled; content access is enabled only to permit SAF-provided `content://` document URIs.
- External website navigation remains blocked; the JavaScript bridge is exposed only to the bundled local game page.

## Verification boundary

Static checks cover the native picker and Save As wiring, the JavaScript export bridge, no broad storage permission, and JavaScript syntax for all seven inline scripts. The current environment does not include the Android SDK/Gradle wrapper, so this source package has not been compiled into an APK here. Physical-device testing is still required for provider-specific file selection, Save As writing, app cancellation, JSON restore, add-on import/export, and `.mcstructure` import.
