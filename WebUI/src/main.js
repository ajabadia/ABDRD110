import '@abdsynths/midi-keyb/keyboard.css';
import '@abdsynths/shared/styles';
import './styles/d110-standalone.css';

import { createNoticeService, createStandaloneSynthShell, createThemeManager, getThemeFamily } from '@abdsynths/shared/components';
import { openHardwareMidiModal } from '@abdsynths/shared/components/BankManager/index.js';
import rolandD110Contract from '@abdsynths/shared/contracts/roland_d110.json';
import { createWorkspaceStorageDriver } from '@abdsynths/shared/utils/BanksStorage/index.js';
import { createLa50EnginePanel } from '@abdsynths/shared/components/synth-engines';
import { createDisplayStateBus } from '@abdsynths/shared/components/unit-kit';
import { createD110Bridge } from './bridge/d110Bridge.js';
import { createD110HardwareDiscovery } from './bridge/d110HardwareDiscovery.js';
import { getLocale, initI18n, t } from './i18n/index.js';
import { buildD110NavMenus, createNavRightHud } from './ui/navBarSetup.js';
import { mountTopLcdBar } from './ui/topLcdBar.js';
import { D110_STANDALONE_UNIT_ID, createD110BlockDrawer } from './ui/drawerSetup.js';
import { openD110UnifiedBankModal } from './ui/bankSetup.js';
import { createD110ToolsController } from './ui/d110ToolsController.js';
import { createD110FxRackController } from './ui/d110FxRack.js';
import { createD110ToolsModals } from './ui/toolsModals.js';
import { createD110PatchHistory } from './ui/patchHistory.js';
import { attachD110FileDrop, createD110SettingsController } from './ui/settingsWiring.js';
import { mountStandaloneKeyboard } from './ui/keyboardMount.js';
import { prepareNativeWorkspace } from './ui/workspaceFlow.js';
import { createD110MenuActionHandler } from './ui/menuActions.js';
import { createD110CompareController } from './ui/d110Randomize.js';
import { bindD110StandaloneSubscriptions } from './ui/standaloneSubscriptions.js';

export async function mountStandaloneD110(rootEl, options = {}) {
  const bridge = options.bridge || createD110Bridge({ autoStart: false });
  let locale = initI18n(options.locale || getLocale());
  const storageDriver = createWorkspaceStorageDriver({});
  const workspaceGate = await prepareNativeWorkspace({ bridge, storageDriver, locale, synthName: 'ABDRD110' });
  if (bridge.isNative && workspaceGate?.configured !== true) return null;

  const themeMgr = createThemeManager({ defaultFamily: 'd110', familyStorageKey: 'abdrd110.themeFamily', schemeStorageKey: 'abdrd110.polarity' });
  let polarity = options.initialPolarity || 'dark';
  if (typeof localStorage !== 'undefined' && !localStorage.getItem('abdrd110.polarity')) themeMgr.setScheme(polarity);
  else polarity = themeMgr.getRenderedScheme();
  let activeFamily = themeMgr.getFamily();

  const displayBus = createDisplayStateBus({ idleTitle: bridge.getPresetName?.() || 'AcouPiano1' });
  const compareCtrl = createD110CompareController(bridge, displayBus);
  let panel = null; let shell = null; let kbd = null; let topLcd = null; let compareBtn = null; let hardwareReady = false;
  const blockDrawer = createD110BlockDrawer(bridge, () => locale, () => panel?.syncFromBridge());
  const toolsModals = createD110ToolsController(bridge, () => locale);
  const fxRack = createD110FxRackController(bridge, () => locale);
  const hwDiscovery = createD110HardwareDiscovery(bridge); const tools = createD110ToolsModals(bridge);
  const settings = createD110SettingsController(bridge, {
    getLocale: () => locale, getPolarity: () => polarity, getFamily: () => activeFamily,
    onLocaleChange: setLocaleAll,
    onSchemeChange: (sch) => applyThemeFamilyAndPolarity(activeFamily, sch),
    onThemeFamilyChange: (fam) => applyThemeFamilyAndPolarity(fam, polarity),
  });
  let patchHistory = null;
  const hud = createNavRightHud(polarity, locale, {
    onUndo: () => patchHistory?.undo(), onRedo: () => patchHistory?.redo(),
    onInitAudio: () => { void bridge.initAudio(); }, onOpenAudioMidi: () => { void settings.open(); },
    onRouteMode: (mode) => { bridge.setRouteMode(mode); hud.setRouteMode(mode); },
    onScanHardware: () => {
      void openHardwareMidiModal({ contracts: [rolandD110Contract], locale, onStatusChange: (st) => { hardwareReady = Boolean(st?.connected); hud.setHardwareStatus({ connected: hardwareReady, portName: st?.deviceName || '' }); shell?.navBar?.setMenus?.(buildD110NavMenus({ bulkEnabled: hardwareReady })); } });
      void hwDiscovery.scan();
    },
    onToggleTheme: () => applyThemeFamilyAndPolarity(activeFamily, polarity === 'dark' ? 'light' : 'dark'),
    onToggleLocale: () => setLocaleAll(locale === 'es' ? 'en' : 'es'),
  });
  patchHistory = createD110PatchHistory(bridge, {
    onRestored: () => { panel?.syncFromBridge(); topLcd?.sync(); toolsModals.startMidiLearn?.(); blockDrawer.sync(); },
    onStatus: (st) => hud.setHistoryStatus(st),
  });

  function applyThemeFamilyAndPolarity(nextFam, nextPol) {
    if (nextFam) themeMgr.setFamily(nextFam);
    if (nextPol === 'light' || nextPol === 'dark') themeMgr.setScheme(nextPol);
    activeFamily = themeMgr.getFamily(); polarity = themeMgr.getRenderedScheme();
    const id = themeMgr.apply(polarity);
    if (shell) { shell.themeFamily = activeFamily; shell.applyTheme(id); }
    hud.setPolarity(polarity);
    shell?.navBar?.setActiveValues?.({ ...(shell.navBar.options.activeValues || {}), setThemeFamily: activeFamily, switchLocale: locale });
  }

  function setLocaleAll(nextLoc) {
    locale = initI18n(nextLoc);
    hud.setLocale(locale); panel?.setLocale(locale); topLcd?.setLocale(locale); blockDrawer.setLocale(locale); kbd?.setLocale?.(locale); toolsModals.setLocale?.(locale); fxRack.setLocale?.(locale);
    if (compareBtn) compareBtn.textContent = t('navbar.compare');
    if (shell?.navBar) {
      shell.navBar.setLocale(locale); shell.navBar.setMenus(buildD110NavMenus({ bulkEnabled: hardwareReady }));
      shell.navBar.setActiveValues?.({ ...(shell.navBar.options.activeValues || {}), setThemeFamily: activeFamily, switchLocale: locale });
    }
  }

  const handleMenuAction = createD110MenuActionHandler({
    bridge, getPanel: () => panel, getTopLcd: () => topLcd, getCompareBtn: () => compareBtn, compareCtrl,
    getActiveFamily: () => activeFamily, getPolarity: () => polarity, getLocale: () => locale,
    applyThemeFamilyAndPolarity, setLocaleAll, hwDiscovery, tools, toolsModals, fxRack, settings, patchHistory,
    openUnifiedBankModal: openD110UnifiedBankModal,
  });

  const BRAND = { title: 'ABDRD110', subtitle: 'ROLAND D-110 / D-10 / D-20 LINEAR ARITHMETIC' };
  const initFm = getThemeFamily(activeFamily) || getThemeFamily('d110');
  shell = createStandaloneSynthShell(rootEl, {
    unitId: D110_STANDALONE_UNIT_ID, themeFamily: activeFamily,
    initialTheme: polarity === 'light' ? initFm.lightId : initFm.darkId, initialPolarity: polarity, viewMode: 'unified',
    navBar: {
      brand: BRAND, brandPosition: 'tabs', locale, menus: buildD110NavMenus(), rightSlot: hud.el, enableGlobalShortcuts: true,
      activeValues: { setThemeFamily: activeFamily, switchLocale: locale },
      aboutDialog: { appName: t('navbar.aboutTitle'), subtitle: t('navbar.aboutSubtitle'), version: '0.1.0', repo: 'ajabadia/ABDRD110', imageSrc: './assets/models/roland-d110.webp' },
      onAction: handleMenuAction,
    },
    onThemeChange: (id, pol) => { document.body?.setAttribute('data-theme', id); hud.setPolarity(pol); },
  });
  applyThemeFamilyAndPolarity(activeFamily, polarity);
  shell.bodyEl.classList.add('d110-body', 'abd-theme-bg', 'abd-theme-bg--metallic');
  topLcd = mountTopLcdBar(shell.topStripEl, bridge, { onAction: handleMenuAction, displayBus });
  const notices = createNoticeService({ host: shell.topStripEl, t });
  const cleanupDrop = attachD110FileDrop(shell.bodyEl, bridge, notices);
  panel = createLa50EnginePanel(shell.bodyEl, bridge, {
    engineTypeId: 'd110_synth', unitId: D110_STANDALONE_UNIT_ID, brand: BRAND, locale,
    showHeaderBar: false, showTabBar: false, externalTelemetry: true, displayBus,
    onOpenDrawer: (spec, api, inst) => blockDrawer.openBlock(spec, api, inst),
  });
  compareBtn = document.createElement('button');
  compareBtn.type = 'button'; compareBtn.className = 'abd-engine-btn'; compareBtn.dataset.el = 'compare-btn';
  compareBtn.setAttribute('aria-pressed', 'false'); compareBtn.textContent = t('navbar.compare');
  compareBtn.addEventListener('click', () => compareCtrl.toggle(compareBtn));
  topLcd?.mountTelemetry({ gateEl: panel?.gatePill?.pillEl, compareBtn });
  const te = panel?.el?.querySelector('[role="tablist"]');
  if (panel?.voiceLedsApi?.el && te) { panel.voiceLedsApi.el.style.marginLeft = 'auto'; te.appendChild(panel.voiceLedsApi.el); }
  topLcd?.sync();
  const fxHost = document.createElement('div'); fxHost.id = 'd110-fx-rack-host';
  shell.keyboardEl?.parentElement?.insertBefore(fxHost, shell.keyboardEl);
  fxRack.mount(fxHost);
  const unsubFx = bridge.onStateChange?.(() => fxRack.sync());
  kbd = mountStandaloneKeyboard(shell.keyboardEl, bridge, { locale, onNoteInput: (n, on) => toolsModals.handleKeyboardNote?.(n, on) });
  const cleanupSubscriptions = bindD110StandaloneSubscriptions({ bridge, hud, topLcd, getPanel: () => panel, blockDrawer, hwDiscovery, onHardwareChange: (ok) => { hardwareReady = Boolean(ok); shell?.navBar?.setMenus?.(buildD110NavMenus({ bulkEnabled: hardwareReady })); } });
  shell.registerCleanup(() => {
    unsubFx?.(); cleanupDrop(); cleanupSubscriptions(); topLcd?.destroy?.(); notices.destroy(); blockDrawer.destroy(); toolsModals.destroy(); fxRack.destroy(); tools.destroy();
    hwDiscovery.destroy(); patchHistory?.destroy(); settings.destroy(); panel?.destroy?.(); kbd?.destroy?.(); hud.destroy(); themeMgr.destroy(); displayBus.destroy();
    if (!options.bridge) bridge.destroy?.();
  });
  document.body?.classList.add('is-ready');
  return { shell, panel, bridge, kbd, topLcd, blockDrawer, settings, destroy: () => shell.destroy() };
}

if (typeof document !== 'undefined' && document.getElementById('app')) void mountStandaloneD110(document.getElementById('app'));
