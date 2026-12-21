# ROADMAP — ABDRD110 (Roland D-110 / D-10 / D-20)

## Fase 0 — Motor DSP, Contrato de Parámetros y PluginWrapper (0 % JUCE)
- [x] Reutilizar `ABDShared::LinearArithmetic` (`La50SoundEngine::configureAsD110()`) con perfil `D-110` / `D-10/20` y banco PCM `Roland_D110_V110.abdbank`.
- [x] Generar tabla de timbres de fábrica (`D110FactoryPresets.gen.h`) desde los dumps oficiales D-110 / D-10 / D-20 (`d110-all.syx`, `d10fac.syx`, `d20factd.syx`).
- [x] Esquema de parámetros (`parameters_schema.json` + `ParameterRegistry.gen.h`), adaptador `Abdrd110PluginEngine` (`CLAP`, `VST3`, `VST2`, `Standalone`) y smoke test C++ `ABDRD110_DrySmoke`.
- [x] Siembra Disk-First de `Roland_D110_V110.abdbank` y bancos `.syx` (`FactoryBanks/ABDRD110/`).

## Fase 1 — WebUI UnitKit v2, WASM, Tema y `ABDMCX0X`
- [x] Registrar `ABDRD110` en `pnpm-workspace.yaml` y crear `WebUI/` (UnitKit v2, `SynthNavBar`, `UnifiedBankModal`, `MidiMonitorModal`, `FxRack`, `@abdsynths/midi-keyb`, `.abd-boot-splash`).
- [x] Tema propio `d110` / `d110-light` en `ABDShared`, icono standalone `Assets/icons/abdrd110.*` y faceplate oficial `roland-d110.webp`.
- [x] Build WASM (`abdrd110_dsp.wasm` + `d110Worklet.js`), `build.bat`, `start.bat` y `Tests/suiteCompliance.test.js`.
- [x] Integración dedicada en `ABDMCX0X` (`d110_synth`) con aislamiento Zero-Leakage de bancos respecto a `Structured Rompler` y `la50_synth`/`cm32_synth`.

## Fase 2 — Calibración y Verificación QA
- [ ] Verificación de mapeo PCM 256 ondas D-110 (ataque, loop y percusión) y reverb `MB87136`.
- [ ] Auditoría `vst3 audit` (determinismo) y validación de round-trip SysEx DT1 `0x16` con bancos reales D-110/D-10/D-20.
