import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';

const outputs = [
  { format: 'es', file: 'dist/SortableElTable.esm.mjs' },
  { format: 'cjs', file: 'dist/SortableElTable.ssr.js', exports: 'named' },
  {
    format: 'iife',
    file: 'dist/SortableElTable.min.js',
    name: 'ElementUiElTableDraggable',
    globals: { vue: 'Vue' },
  },
];

export default outputs
  .filter(({ format }) => !process.env.FORMAT || process.env.FORMAT === format)
  .map((output) => ({
    input: 'src/entry.js',
    external: output.format === 'iife' ? ['vue'] : ['vue', 'sortablejs'],
    plugins: output.format === 'iife' ? [nodeResolve(), terser()] : [],
    output,
  }));
