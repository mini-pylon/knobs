import { fileURLToPath } from 'node:url';

export default {
  base: './',
  resolve: { alias: { knobs: fileURLToPath(new URL('../src/index.js', import.meta.url)) } },
};
