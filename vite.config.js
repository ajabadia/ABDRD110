import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { createSynthViteConfig } from '../ABDShared/Components/StandaloneHost/createSynthViteConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(createSynthViteConfig({
  synthRoot: __dirname,
  devPort: 5361,
  bankModelId: 'roland-d110l',
  sharedAssets: [
    'bender.png',
    'backgrounds/bg_tile512.webp',
    'models/roland-d110.webp',
    'models/thumbs/roland-d110.webp',
    'fx/models/roland_mt32_reverb.webp',
    'fx/models/thumbs/roland_mt32_reverb.webp',
  ],
  extraBanks: [{ src: '../WORKING FOLDER/ABDSynths/ABDRD110/Banks/Factory/Roland_D110_V110.abdbank', dest: 'Roland_D110_V110.abdbank' }],
}));
