# HANDOFF — ABDRD110 (2026-12-21)

## Estado actual
- **Versión:** `0.1.1` — auditoría cerrada (`applyPendingProgramChangeLocked()` en `renderBlock()`, RT lock-free `uiCmdQueue_`, `roland_d110.json`, `Compare A/B` i18n, portada `_covers/Roland_D110_V110.webp`). Publicado en `https://github.com/ajabadia/ABDRD110.git`.
- **Nativo (`build-dry/Release/`):** `ABDRD110.exe` (`9.83 MB` con `.abd-boot-splash`), `ABDRD110.vst3`, `ABDRD110.clap`, `ABDRD110.dll`, `ABDRD110_DrySmoke.exe` (**18/18 PASS**).
- **WASM (`WebUI/src/wasm/` & `WebUI/dist/wasm/`):** `abdrd110_dsp.wasm` + `d110Worklet.js` operativos en navegador (`localhost:5361`).
- **Tests:** `Tests/suiteCompliance.test.js` **8/8 PASS**; `ABDShared` theme & LA50 suite **39/39 PASS**; `ABDMCX0X` con `d110_synth` (índice 23) + bancos `/banks/d110/`.

## Decisiones clave
- **Un solo sinte para D-110 / D-10 / D-20:** comparten chip LA32, 256 ondas PCM (`Roland_D110_V110.abdbank`), 192 timbres de fábrica (128 Preset ROM `ic12.bin` + 64 Internal `D110.syx`) y protocolo SysEx DT1 `0x16`.
- **Tema propio:** `d110-dark` (chasis rack pizarra + acento cian-teal Roland + LCD verde) y `d110-light` (aluminio cepillado + teal profundo).
- **Aislamiento Zero-Leakage:** `d110_synth` tiene su propia familia de presets y bancos en `ABDMCX0X` sin mezclarse con `Structured Rompler`, `la50_synth` ni `cm32_synth`.

## Pendientes opcionales
- Auditoría `vst3 audit` + validación `pluginval` nivel 10.
