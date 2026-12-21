# Changelog — ABDRD110

Todos los cambios relevantes de este proyecto se documentan aquí siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y SemVer.

## [0.1.1] - 2026-12-21
### Fixed
- **RT-Safety, Program Change y Contrato D-110**: cola lock-free `uiCmdQueue_` + `try_to_lock` en `noteOn/Off/allNotesOff/setSustainPedal/handleRawMidi`, llamada a `applyPendingProgramChangeLocked()` en `renderBlock()`, migración a `roland_d110.json`, conservación de `bulkEnabled` al cambiar idioma, localización de `Compare A/B`, portada `_covers/Roland_D110_V110.webp` y verificación completa (`8/8` Vitest + `build.bat` + `18/18` `DrySmoke`).

## [0.1.0] - 2026-12-21
### Added
- **Fase 0 (Motor LA32 + PluginWrapper 0 % JUCE):** adaptador C++20 `Abdrd110PluginEngine`, 180 parámetros (`ParameterRegistry.gen.h` + `parameters_schema.json`), **192 timbres oficiales de fábrica** extraídos de `ic12.bin` (128 Preset ROM A+B) y `D110.syx` (64 Internal) en `ABDShared::LinearArithmetic::D110FactoryPresets.gen.h`, banco PCM `Roland_D110_V110.abdbank` (256 ondas PCM), targets `CLAP`, `VST3`, `VST2`, `Standalone` (`9.83 MB`) y `ABDRD110_DrySmoke` (**18/18 PASS**).
- **Fase 1 (WebUI UnitKit v2 + WASM + Tema `d110` + `ABDMCX0X`):** tema propio `d110` / `d110-light` en `ABDShared`, `SynthNavBar` + HUD, LCD bidireccional, `UnifiedBankModal` Disk-First con 7 bancos `.syx` curados, `MidiMonitorModal`, `FxRack` (`roland_mt32_reverb`), `@abdsynths/midi-keyb`, `.abd-boot-splash`, `abdrd110_dsp.wasm`, `build.bat`, `start.bat`, `suiteCompliance.test.js` (**8/8 PASS**) e integración dedicada `d110_synth` (índice 23) en `ABDMCX0X`.
