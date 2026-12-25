import '@abdsynths/midi-keyb/keyboard.css';
import { createKeyboard } from '@abdsynths/midi-keyb';
import '@abdsynths/shared/styles';
import './styles/d110-standalone.css';

import { mountStandaloneSynthApp } from '@abdsynths/shared/standalone-host';
import { createLa50EnginePanel } from '@abdsynths/shared/components/SynthEngines/LinearArithmetic/La50EnginePanel.js';
import rolandD110Contract from '@abdsynths/shared/contracts/roland_d110.json';
import manifest from '../../synth.manifest.json';
import { PARAMETERS_SPEC } from './contracts/registry.gen.js';
import { createD110Bridge } from './bridge/d110Bridge.js';
import * as i18n from './i18n/index.js';
import { createD110FxRackController } from './ui/d110FxRack.js';

export function mountStandaloneD110(rootEl, options = {}) {
  return mountStandaloneSynthApp(rootEl, {
    manifest,
    createBridge: () => createD110Bridge({ autoStart: false }),
    createPanel: (el, br, opts) => createLa50EnginePanel(el, br, { ...opts, engineTypeId: 'd110_synth' }),
    createFxRack: createD110FxRackController,
    openBankModal: (opts) => import('./ui/bankSetup.js').then((m) => m.openD110UnifiedBankModal(opts)),
    hardwareContract: rolandD110Contract,
    parameters: PARAMETERS_SPEC.parameters,
    i18n,
    maxVoices: 32,
    aboutRepo: 'ajabadia/ABDRD110',
    aboutVersion: '0.1.0',
    aboutImageSrc: './assets/models/roland-d110.webp',
    keyboardSpecs: {
      createKeyboardFn: (opts) => createKeyboard(opts),
      tuneSpec: { key: 'u.p1.pitch.fine', label: 'Fine', labelEs: 'Afin.', min: -50, max: 50, defaultValue: 0, bipolar: true },
      panSpec: { key: 'u.common.pan', label: 'Pan', labelEs: 'Pan', min: -7, max: 7, defaultValue: 0, bipolar: true },
      volumeSpec: { key: 'u.common.level', label: 'Level', labelEs: 'Volumen', min: 0, max: 100, defaultValue: 80 },
    },
    randomizeParams: [
      { key: 'u.p1.tvf.cutoff', min: 15, max: 100, step: 1 },
      { key: 'u.p1.tvf.resonance', min: 0, max: 25, step: 1 },
      { key: 'reverb.level', min: 0, max: 7, step: 1 },
    ],
    extraActions: (action, _value, { panel }) => {
      if (action === 'toneUpper') { panel?.setActiveTone?.('u'); return true; }
      if (action === 'toneLower') { panel?.setActiveTone?.('l'); return true; }
      if (action === 'tabVector') { panel?.switchTab?.('vector'); return true; }
      return false;
    },
    options,
  });
}

if (typeof document !== 'undefined' && document.getElementById('app')) void mountStandaloneD110(document.getElementById('app'));
