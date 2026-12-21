import '@abdsynths/shared/components/BankManager/unifiedBank.css';
import {
  UnifiedBankModal, createWorkspacePropertiesSaver, ensureWorkspaceGate,
} from '@abdsynths/shared/components/BankManager/index.js';
import { createWorkspaceStorageDriver } from '@abdsynths/shared/utils/BanksStorage/index.js';
import { encodeCoverToWebpDataUrl, scanWorkspace, storeCoverDataUrl } from '@abdsynths/bank-manager-workspace';
import { t } from '../i18n/index.js';
import { bootstrapAndRefreshWorkspace } from './workspaceFlow.js';
import { D110_CATALOG, D110_SCOPE_MODELS, buildD110BuiltInBanks, loadD110BankPresets, d110Registry } from './d110BankData.js';

export function openD110UnifiedBankModal({ bridge, locale = 'es', onClose } = {}) {
  const storageDriver = createWorkspaceStorageDriver({});
  const folderLabel = locale === 'es' ? 'Carpeta...' : 'Folder...';
  let modal = null;
  let workspaceRoot = '';
  let mountedBankRel = '';
  const setStatus = (msg) => { if (modal?.setStatus) modal.setStatus(msg); else modal?.view?.setStatus?.(msg); };
  const buildBuiltIns = (wsBanks = []) => buildD110BuiltInBanks(bridge?.getFactoryPresetMeta?.() || [], wsBanks);

  const refreshWorkspace = async () => {
    let cfg = await storageDriver.getConfig?.().catch(() => null);
    const valid = cfg?.configured === true && Boolean(cfg?.banksRootDir) && cfg?.exists !== false;
    if (!valid) {
      const gate = await ensureWorkspaceGate({ storageDriver, locale, synthName: 'ABDRD110' });
      if (gate?.configured !== true) return;
      cfg = gate;
      await bootstrapAndRefreshWorkspace(bridge);
    } else {
      await bridge?.refreshNativePresets?.().catch(() => {});
    }
    workspaceRoot = String(cfg?.banksRootDir || '').replace(/\\/g, '/').replace(/\/+$/, '');
    if (workspaceRoot) setStatus(`Workspace: ${workspaceRoot}`);
    const result = await scanWorkspace({
      driver: storageDriver, registry: d110Registry, scopeModels: D110_SCOPE_MODELS, modelCatalog: D110_CATALOG,
    }).catch(() => ({ banks: [] }));
    const wsBanks = Array.isArray(result?.banks) ? result.banks : [];
    const builtIns = buildBuiltIns(wsBanks);
    if (modal?.options) modal.options.builtInBanks = builtIns;
    modal?.setWorkspaceData({ banks: wsBanks, builtInBanks: builtIns });
  };

  const resolveBankFilePath = (bank) => {
    if (typeof bank?.filePath === 'string' && bank.filePath) return bank.filePath;
    const rel = String(bank?.relPath || '');
    if (!rel || rel.startsWith('builtin:') || !workspaceRoot) return '';
    return `${workspaceRoot}/${rel.replace(/\\/g, '/').replace(/^\/+/, '')}`;
  };

  const mountWorkspaceBank = async (bank) => {
    const rel = String(bank?.relPath || '');
    if (!bank || bank.isBuiltIn || !rel || rel.startsWith('builtin:')) return false;
    const filePath = resolveBankFilePath(bank);
    if (!filePath) return false;
    const res = await bridge?.rpc?.('mountBankFromFile', { filePath }).catch(() => null);
    let obj = res;
    if (typeof res === 'string') { try { obj = JSON.parse(res); } catch { obj = null; } }
    if (!obj?.ok) return false;
    mountedBankRel = rel;
    return true;
  };

  modal = new UnifiedBankModal({
    modelId: 'abdrd110', locale, badge: 'MT-32', title: t('modals.bankTitle'),
    size: 'xl', mode: 'modal', closedby: 'any', closeLabel: t('modals.close'),
    scopeModels: D110_SCOPE_MODELS, modelCatalog: D110_CATALOG, builtInBanks: buildBuiltIns(), banks: [],
    renderToolbarExtra: () => `<button type="button" class="abd-ubm-btn" data-act="pick-folder">${folderLabel}</button>`,
    onPickFolder: async () => {
      const picked = await storageDriver.pickBanksRootDir?.().catch(() => null);
      if (picked?.configured !== true || !picked?.banksRootDir || picked?.exists === false) return;
      await bootstrapAndRefreshWorkspace(bridge);
      await refreshWorkspace();
    },
    onRefresh: async () => refreshWorkspace(),
    ...createWorkspacePropertiesSaver({
      storageDriver, defaultModelId: 'abdrd110', encodeCover: encodeCoverToWebpDataUrl, storeCoverDataUrl, onSaved: refreshWorkspace,
    }),
    getBankPresets: async (bank) => loadD110BankPresets({ bank, meta: bridge?.getFactoryPresetMeta?.() || [], storageDriver }),
    onLoadSlot: async (slot, slotIdx, bank) => {
      if (!slot) return false;
      if (slot?.syxHex && bridge?.rpc) {
        await bridge.rpc('loadSysexHex', { syxHex: slot.syxHex }).catch(() => {});
        return true;
      }
      const rel = String(bank?.relPath || '');
      if (bank && !bank.isBuiltIn && rel && !rel.startsWith('builtin:') && !/\.syx$/i.test(rel) && mountedBankRel !== rel) {
        const mounted = await mountWorkspaceBank(bank);
        if (mounted) await bridge?.refreshNativePresets?.().catch(() => {});
      }
      const idx = Number.isFinite(Number(slot?.programIndex)) ? Number(slot.programIndex) : Number(slot?.index ?? slotIdx);
      if (Number.isFinite(idx)) {
        await bridge?.loadFactoryPreset?.(idx);
        return true;
      }
      return false;
    },
    onClose,
  });
  modal.open();
  void refreshWorkspace();
  return modal;
}
