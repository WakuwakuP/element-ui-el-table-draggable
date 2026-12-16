import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { ElTable, ElTableColumn } from 'element-plus';
import esm from 'element-ui-el-table-draggable';

const require = createRequire(import.meta.url);
const cjs = require('element-ui-el-table-draggable').default;

test('the installed package exposes the release version, browser and SFC entries', () => {
  const installed = require('element-ui-el-table-draggable/package.json');
  assert.equal(installed.version, require('../../package.json').version);
  assert.match(require.resolve('element-ui-el-table-draggable/sfc'), /SortableElTable\.vue$/);
  assert.ok(require.resolve(`element-ui-el-table-draggable/${installed.unpkg}`));
});

for (const [format, component] of [['ESM', esm], ['CommonJS', cjs]]) {
  test(`${format} supports SSR and registration in independent apps`, async () => {
    const app = createSSRApp({
      render: () => h(component, null, () =>
        h(ElTable, { data: [{ id: 'A' }] }, () => h(ElTableColumn, { prop: 'id' }))),
    });
    app.use(component);
    assert.match(await renderToString(app), /el-table__body-wrapper/);
    const second = createSSRApp({}).use(component);
    for (const instance of [app, second]) {
      assert.equal(instance.component('ElTableDraggable'), component);
      assert.equal(instance.component('ElementUiElTableDraggable'), component);
    }
  });
}
