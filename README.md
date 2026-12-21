# ABDRD110 — Roland D-110 / D-10 / D-20 Linear Arithmetic Synthesizer

Sintetizador virtual **0 % JUCE** de la familia **ABDSynths** que emula la serie **Roland D-110 / D-10 / D-20** (arquitectura Linear Arithmetic **LA32**, 256 ondas PCM internas, 4 parciales por timbre, TVF resonante, envolventes TVA/TVF/Pitch multipunto, Boss Reverb `MB87136` y protocolo SysEx DT1 Model ID `0x16`).

## Arquitectura
- **Motor DSP compartido:** `ABDShared::LinearArithmetic` (`La50SoundEngine` en perfil `D-110` / `D-10/20`, compartiendo la calibración LA32 y los 4 parciales híbridos WG+PCM).
- **Banco PCM:** `Roland_D110_V110.abdbank` (256 muestras PCM de ataque, loop y percusión) en esquema **Disk-First** (`FactoryBanks/ABDRD110/`).
- **Perfiles hardware:** `D-110` (módulo rack 1U), `D-10 / D-20` (teclado / workstation) — mismo chip LA32, mismas ROMs PCM y mismo protocolo SysEx `0x16`.
- **Formatos objetivo:** Standalone (`1024×768`), VST3, CLAP, VST2, WASM (`AudioWorklet`) e integración nativa en `ABDMCX0X` (`d110_synth`).
- **WebUI:** UnitKit v2 PG-1000, tema propio `d110` / `d110-light`, `SynthNavBar` + HUD, LCD bidireccional, `UnifiedBankModal`, `MidiMonitorModal`, `FxRack` (`roland_mt32_reverb`) y `.abd-boot-splash`.

## Documentación del proyecto
- [CHANGELOG.md](./CHANGELOG.md) — historial de versiones
- [ROADMAP.md](./ROADMAP.md) — fases de desarrollo y estado
- [HANDOFF.md](./HANDOFF.md) — contexto técnico para retomar trabajo
