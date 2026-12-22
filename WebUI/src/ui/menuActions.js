import { openHardwareMidiModal, openWorkspaceBackupModal } from '@abdsynths/shared/components/BankManager/index.js';
import { createWorkspaceStorageDriver } from '@abdsynths/shared/utils/BanksStorage/index.js';
import { applyWorkspaceBackup, createWorkspaceBackup, inspectBackupRestorePlan } from '@abdsynths/bank-manager-workspace';
import rolandD110Contract from '@abdsynths/shared/contracts/roland_d110.json';
import { triggerD50SyxDownload } from '@abdsynths/shared/components/synth-engines';
import { D110_CATALOG, D110_SCOPE_MODELS } from './d110BankData.js';
import { randomizeD110Patch } from './d110Randomize.js';

export function createD110MenuActionHandler(ctx) {
  const {
    bridge, getPanel, getTopLcd, getCompareBtn, compareCtrl,
    getActiveFamily, getPolarity, getLocale, applyThemeFamilyAndPolarity,
    setLocaleAll, hwDiscovery, tools, toolsModals, fxRack, settings,
    patchHistory, openUnifiedBankModal,
  } = ctx;

  function triggerSyxFileImport() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.syx,.mid';
    inp.addEventListener('change', async () => {
      const file = inp.files?.[0];
      if (!file) return;
      await bridge.importSyxBuffer?.(new Uint8Array(await file.arrayBuffer()));
    });
    inp.click();
  }

  return function handleMenuAction(action, value) {
    const panel = getPanel();
    const topLcd = getTopLcd();
    if (action === 'undo') patchHistory?.undo();
    else if (action === 'redo') patchHistory?.redo();
    else if (action === 'initPatch' || action === 'factoryReset') void bridge.loadFactoryPreset(0);
    else if (action === 'panic') bridge.allNotesOff();
    else if (action === 'compare') compareCtrl?.toggle(getCompareBtn?.());
    else if (action === 'randomize') randomizeD110Patch(bridge, panel?.displayBus);
    else if (action === 'toneUpper') { panel?.setActiveTone?.('u'); topLcd?.syncToneButtons?.('u'); }
    else if (action === 'toneLower') { panel?.setActiveTone?.('l'); topLcd?.syncToneButtons?.('l'); }
    else if (action === 'tabFx') fxRack?.toggle?.();
    else if (action === 'tabVector') panel?.switchTab?.('vector');
    else if (action === 'importSyx') triggerSyxFileImport();
    else if (action === 'exportSyx') triggerD50SyxDownload(bridge, 'd110_synth');
    else if (action === 'scanHardware') {
      void openHardwareMidiModal({ contracts: [rolandD110Contract], locale: getLocale() });
      void hwDiscovery.scan();
    }
    else if (action === 'sendBulkDump') {
      bridge.sendD110TimbreDumpSysEx?.();
      void openHardwareMidiModal({ contracts: [rolandD110Contract], locale: getLocale() });
    }
    else if (action === 'fetchBulkDump') {
      hwDiscovery.requestTimbreDump?.();
      void openHardwareMidiModal({ contracts: [rolandD110Contract], locale: getLocale() });
    }
    else if (action === 'sendD110Dt1') { bridge.sendD110TimbreDumpSysEx?.(); tools.openSysExInspector(); }
    else if (action === 'requestD110Rq1') { hwDiscovery.requestTimbreDump?.(); tools.openSysExInspector(); }
    else if (action === 'diagnosticProbe') tools.openDiagnosticProbe();
    else if (action === 'sysexInspector') tools.openSysExInspector();
    else if (action === 'perfDeck') tools.openPerfDeck();
    else if (action === 'audioMidiSettings') void settings.open();
    else if (action === 'togglePolarity') applyThemeFamilyAndPolarity(getActiveFamily(), getPolarity() === 'dark' ? 'light' : 'dark');
    else if (action === 'setThemeFamily' && value) applyThemeFamilyAndPolarity(value, getPolarity());
    else if (action === 'switchLocale' && value) setLocaleAll(value);
    else if (action === 'toggleKeyboard') document.querySelector('#piano-keyboard .kbd-collapse-btn')?.click();
    else if (action === 'openUnifiedBankManager' || action === 'tabPresets') openUnifiedBankModal({ bridge, locale: getLocale() });
    else if (action === 'openWorkspaceBackup') {
      const driver = createWorkspaceStorageDriver({});
      openWorkspaceBackupModal({
        banks: [], scopeModels: D110_SCOPE_MODELS, models: D110_CATALOG, locale: getLocale(),
        onCreateBackup: ({ selectedModels }) => createWorkspaceBackup({ driver, scopeModels: D110_SCOPE_MODELS, selectedModels }),
        onInspectBackupPlan: (backupBytes) => inspectBackupRestorePlan({ driver, backupBytes, scopeModels: D110_SCOPE_MODELS }),
        onApplyBackup: ({ backupBytes, selectedRelPaths, conflictStrategy }) => applyWorkspaceBackup({ driver, backupBytes, selectedRelPaths, conflictStrategy, scopeModels: D110_SCOPE_MODELS }),
      });
    }
    else if (action === 'openArpeggiator') toolsModals.openArpeggiator();
    else if (action === 'openChordMemory') toolsModals.openChordMemory?.();
    else if (action === 'openPianoRoll') toolsModals.openPianoRoll();
    else if (action === 'openMpcPads') toolsModals.openMpcPads();
    else if (action === 'openMidiEffects') toolsModals.openMidiEffects?.('chase');
    else if (action === 'openMidiLearn') toolsModals.openMidiLearn?.();
    else if (action === 'openMidiMonitor') toolsModals.openMidiMonitor?.();
    else if (action === 'openFxTopology') fxRack?.openTopology?.();
  };
}
