# Memory Bank

## Project Snapshot

- Expo React Native app using `expo-router`.
- Main provider chain is in `context/AppProviders.tsx`.
- Root stack is in `app/_layout.tsx`.
- Quran screens are under `app/screens/Quran`.
- Shared audio mini player is mounted globally from `app/_layout.tsx`.

## Quran Audio System

Core files:

- `context/QuranAudioPlayerContext.tsx`
- `components/QuranAudioMiniPlayer.tsx`
- `app/data/quran-audio.ts`
- `context/SettingsContext.tsx`
- `app/(tabs)/SettingScreen.tsx`

Capabilities:

- EveryAyah recitation playback with offline caching via `expo-file-system`.
- Gapless playback: Preloads the next Ayah into a secondary `Audio.Sound` instance to eliminate network delay.
- Translation Text-to-Speech via `expo-speech`.
- Global mini player that continues across screens.
- Play/pause, next, previous, speed cycle, compact mode.
- Swipe down to dismiss with scale/opacity animation.
- Mini audio settings panel with:
  - playback speed
  - reciter selection
  - auto focus toggle
  - continuous playback toggle
- Mini player navigation returns to the source screen:
  - Sura origin returns to Sura.
  - Juz origin returns to Juz.
  - Mushaf origin returns to Mushaf page.

Reciters:

- `Alafasy_128kbps`
- `Abdurrahmaan_As-Sudais_192kbps`
- `Husary_128kbps`
- `Abu_Bakr_Ash-Shaatree_128kbps`
- `Muhammad_Ayyoub_128kbps`

Default reciter:

- `Alafasy_128kbps`

Playback speeds:

- `0.5`
- `0.75`
- `1`
- `1.25`
- `1.5`
- `1.75`
- `2`

## Quran Screens

### Sura

File: `app/screens/Quran/Sura/Sura.tsx`

- Ayah recitation button.
- Translation TTS button.
- Active ayah border and Arabic color highlight.
- Optional auto-focus to active ayah.
- Footer button to next sura.

Known existing lint warnings remain in this file:

- `Array<T>` style warning.
- unused language setters.
- unused catch variable.
- translation effect dependency warning.

### Juz

File: `app/screens/Quran/Juz/Juz.tsx`

- Same audio system as Sura.
- Ayah recitation button.
- Translation TTS button.
- Active ayah highlight.
- Mini player can return to the originating Juz and focus the ayah.

### Full Mushaf

File: `app/screens/Quran/Mushaf/FullMushaf.tsx`

- Ayah tap starts recitation from that ayah.
- Sura header tap starts recitation from ayah 1.
- Mushaf playback starts with `continuous: true`.
- Active ayah only changes Arabic text color.
- Mini player can return to the originating Mushaf page via `targetPage`.

### Elif Ba

File: `app/screens/Quran/ElifBa/ElifBa.tsx`

- Contains letters, lessons, and practice examples.
- Uses `Audio.Sound` from `expo-av` for pronunciation playback.
- Employs offline caching (`elifba_audio` dir) via `expo-file-system` to eliminate delay between letter taps and reduce data usage.
- Uses strict cache validation (`status === 200` and `size > 100`) to prevent caching 404 HTML files.

## Technical Nuances & Fixes

### Expo SDK 54 FileSystem Deprecation
- `FileSystem.getInfoAsync` throws a fatal error in SDK 54 if imported from `"expo-file-system"`.
- Must use `import * as FileSystem from "expo-file-system/legacy";` for `getInfoAsync` and `downloadAsync` to work without crashing.

## Settings

Files:

- `context/SettingsContext.tsx`
- `app/(tabs)/SettingScreen.tsx`

Audio settings:

- `quranAudioReciter`
- `quranAudioContinuous`
- `quranAudioFocusAyah`

## Validation Notes

Targeted lint has been run repeatedly on edited audio files and is clean except for older warnings in `Sura.tsx`.

`npx tsc --noEmit` still fails on pre-existing unrelated project errors:

- `_layout_original.tsx`
- `app/BottomSheet.tsx`
- `components/EsmaItem.tsx`
- `services/SupabaseService.tsx`

## Working Tree Note

The repo has many modified and untracked files from prior feature work. Do not revert unrelated changes unless explicitly requested.

