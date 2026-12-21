import { base64ToBytes, readZipEntriesAsync } from '@abdsynths/bank-manager-workspace';
import { parseCm32SyxBuffer } from '@abdsynths/shared/components/synth-engines';

export const D110_SCOPE_MODELS = ['abdrd110', 'abd-rd110', 'roland-d110', 'roland-d110l', 'roland_d110', 'abd-mcx0x'];
export const D110_CATALOG = [
  { modelId: 'abdrd110', modelName: 'ABDRD110', brand: 'ABDSynths' },
  { modelId: 'roland-d110l', modelName: 'Roland D-110', brand: 'Roland' },
  { modelId: 'roland-d110', modelName: 'Roland MT-32', brand: 'Roland' },
  { modelId: 'abd-mcx0x', modelName: 'ABDMCX0X', brand: 'ABDSynths' },
];

export async function readManifestFromZip(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 22) return null;
  try {
    const entries = await readZipEntriesAsync(bytes, { maxFiles: 256, maxTotalBytes: 16 * 1024 * 1024 });
    const key = Array.from(entries.keys()).find((n) => n === 'manifest.json' || n.endsWith('/manifest.json'));
    if (!key) return null;
    return JSON.parse(new TextDecoder().decode(entries.get(key)));
  } catch { return null; }
}

export const d110Registry = {
  async decodeFile(bytes, hints) {
    const rel = String(hints?.relPath || '');
    if (/\.syx$/i.test(rel)) {
      const patches = parseCm32SyxBuffer(bytes);
      return {
        modelId: 'roland-d110l',
        confidence: patches.length ? 'high' : 'low',
        bankName: rel.split('/').pop() || 'D-110 / D-10 / D-20 SysEx Bank',
        author: 'Roland MT-32 DT1',
        presetCount: patches.length,
        formatId: 'roland_d110_syx',
      };
    }
    const m = await readManifestFromZip(bytes);
    const isAbd = m?.modelId === 'abdrd110' || m?.bankId === 'roland_d110_v110' || /CM32L|D110|ABDRD110/i.test(rel);
    return {
      modelId: m?.modelId || hints?.folderModelId || (isAbd ? 'abdrd110' : 'roland-d110l'),
      confidence: m?.modelId || hints?.folderModelId || isAbd ? 'high' : 'medium',
      bankName: m?.bankName || rel.split('/').pop() || '',
      author: m?.author || 'ABDSynths',
      presetCount: Array.isArray(m?.tones) ? m.tones.length : (Array.isArray(m?.wavePool) ? m.wavePool.length : 128),
      formatId: m?.formatId || 'abd_structured_rompler',
    };
  },
};

export function buildD110BuiltInBanks(meta = [], wsBanks = []) {
  const hasWsRom = Array.isArray(wsBanks) && wsBanks.some((b) => /roland_d110_v110\.abdbank/i.test(String(b?.relPath || '')));
  if (hasWsRom || !meta.length) return [];
  return [{
    relPath: 'builtin:cm32l_factory_v102',
    id: 'cm32l-factory-v102',
    name: 'Roland D-110 / D-10 / D-20 Factory (191 Timbres)',
    bankName: 'Roland D-110 / D-10 / D-20 Factory (191 Timbres)',
    brand: 'Roland / ABDSynths',
    modelId: 'abdrd110',
    modelName: 'ABDRD110',
    kind: 'Banks',
    origin: 'factory',
    author: 'Roland D-110 v1.02',
    presetCount: meta.length,
    presets: meta.map((p, idx) => ({
      index: idx,
      programIndex: p.index ?? idx,
      name: p.name || `Timbre ${idx + 1}`,
      category: idx >= 128 ? 'Rhythm / SFX' : (idx >= 64 ? 'Bank B' : 'Bank A'),
    })),
  }];
}

export async function loadD110BankPresets({ bank, meta = [], storageDriver }) {
  if (Array.isArray(bank?.presets) && bank.presets.length > 0) return bank.presets;
  const rel = String(bank?.relPath || '');
  if (bank?.id === 'cm32l-factory-v102') {
    const list = meta.map((p, idx) => ({ index: idx, programIndex: p.index ?? idx, name: p.name || `Timbre ${idx + 1}`, category: idx >= 128 ? 'Rhythm / SFX' : 'D-110' }));
    if (bank) bank.presets = list;
    return list;
  }
  if (rel && typeof storageDriver?.readFile === 'function') {
    const res = await storageDriver.readFile(rel, 'base64').catch(() => null);
    const rawB64 = typeof res === 'string' ? res : (res?.content || res?.data || '');
    const bytes = res instanceof Uint8Array ? res : (rawB64 ? base64ToBytes(rawB64) : null);
    if (bytes && /\.syx$/i.test(rel)) {
      const list = parseCm32SyxBuffer(bytes).map((p, idx) => ({ index: idx, name: p.name || `Timbre ${idx + 1}`, syxHex: p.mt32Hex, category: 'MT-32 .syx' }));
      if (bank) bank.presets = list;
      return list;
    }
    const m = await readManifestFromZip(bytes);
    if (m && Array.isArray(m.tones)) {
      const list = m.tones.map((tn, idx) => ({ index: idx, programIndex: idx, name: tn.name || `Timbre ${idx + 1}`, category: tn.category || 'D-110' }));
      if (bank) bank.presets = list;
      return list;
    }
  }
  return meta.map((p, idx) => ({ index: idx, programIndex: p.index ?? idx, name: p.name || `Timbre ${idx + 1}`, category: 'D-110' }));
}
