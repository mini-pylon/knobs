import { defineConfig } from 'vite';
import knobs from 'knobs/vite';

export default defineConfig({
  plugins: [knobs({ controls: 'src/controls.ts' })],
});
