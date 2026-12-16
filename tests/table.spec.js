const { test, expect } = require('@playwright/test');

const browserBundle = 'tests/consumer/node_modules/element-ui-el-table-draggable/dist/SortableElTable.min.js';

const versions = [
  {
    name: 'Vue 3 + Element Plus',
    vue: 'node_modules/vue/dist/vue.global.js',
    element: 'node_modules/element-plus/dist/index.full.js',
    css: 'node_modules/element-plus/dist/index.css',
  },
  {
    name: 'Vue 2.7 + Element UI',
    vue: 'tests/vue2/node_modules/vue/dist/vue.js',
    element: 'tests/vue2/node_modules/element-ui/lib/index.js',
    css: 'tests/vue2/node_modules/element-ui/lib/theme-chalk/index.css',
  },
];

async function mount(page, version, initial = {}) {
  await page.setContent('<div id="app"></div>');
  await page.addStyleTag({ path: version.css });
  for (const path of [version.vue, version.element, browserBundle]) {
    await page.addScriptTag({ path });
  }
  await page.evaluate(initial => {
    const options = {
      data: () => ({
        rows: [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
        mounted: true,
        visible: true,
        handle: '',
        expanded: false,
        filtered: false,
        rowKey: 'id',
        events: [],
        ...initial,
      }),
      methods: {
        excludeRow(value, row) {
          return row.id !== value;
        },
        dropped({ targetObject, list }) {
          this.events.push([targetObject.id, list === this.rows, list.map(row => row.id)]);
        },
      },
      template: `
        <el-table-draggable v-if="mounted" :handle="handle" animate="0"
                            @drag="events.push('drag')" @drop="dropped">
          <el-table v-if="visible" ref="table" :data="rows" :row-key="rowKey"
                    :default-expand-all="expanded">
            <el-table-column v-if="expanded" type="expand">
              <template #default="{ row }"><span class="detail">{{ row.id }}</span></template>
            </el-table-column>
            <el-table-column type="selection" />
            <el-table-column width="90">
              <template #default><span class="handle">Move</span></template>
            </el-table-column>
            <el-table-column v-if="filtered" prop="id" label="ID" class-name="id"
                             :filters="[{ text: 'Exclude B', value: 'B' }]"
                             :filtered-value="['B']" :filter-method="excludeRow" />
            <el-table-column v-else prop="id" label="ID" class-name="id" sortable />
          </el-table>
        </el-table-draggable>`,
    };
    window.vm = Vue.createApp
      ? Vue.createApp(options).use(ElementPlus).use(ElementUiElTableDraggable).mount('#app')
      : new Vue(options).$mount('#app');
  }, initial);
  const ids = initial.rows?.map(row => row.id) ?? ['A', 'B', 'C'];
  await expect(page.locator('tbody .id')).toHaveText(initial.filtered ? ['A', 'C'] : ids);
}

async function drag(page, from, to, selector = '.id') {
  const cells = page.locator('tbody ' + selector);
  await cells.nth(from).dragTo(cells.nth(to));
}

async function startDrag(page, index) {
  const { x, y, height } = await page.locator('tbody .id').nth(index).boundingBox();
  await page.mouse.move(x + 30, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 70, y + height / 2, { steps: 5 });
  await expect(page.locator('tbody .sortable-ghost')).toHaveCount(1);
}

for (const version of versions) {
  test.describe(version.name, () => {
    test.afterEach(async ({ page }) => {
      expect(await page.pageErrors()).toEqual([]);
    });

    test('reorders rows in both directions and preserves selection', async ({ page }) => {
      await mount(page, version);
      await page.locator('tbody .el-checkbox').first().click();
      await drag(page, 0, 2);
      await expect(page.locator('tbody .id')).toHaveText(['B', 'C', 'A']);
      await expect(page.locator('tbody input').last()).toBeChecked();
      await drag(page, 2, 0);
      await expect(page.locator('tbody .id')).toHaveText(['A', 'B', 'C']);
      expect(await page.evaluate(() => vm.events)).toEqual([
        'drag', ['A', true, ['B', 'C', 'A']],
        'drag', ['A', true, ['A', 'B', 'C']],
      ]);
    });

    test('tracks the handle, replacement data and conditional table', async ({ page }) => {
      await mount(page, version);
      await page.evaluate(() => {
        vm.handle = '.handle';
        vm.rows = [{ id: 'D' }, { id: 'E' }, { id: 'F' }];
      });
      const cells = page.locator('tbody .id');
      await expect(cells).toHaveText(['D', 'E', 'F']);
      await drag(page, 0, 2);
      expect(await page.evaluate(() => vm.events)).toEqual([]);
      await drag(page, 0, 2, '.handle');
      await expect(cells).toHaveText(['E', 'F', 'D']);

      await page.evaluate(() => { vm.visible = false; });
      await expect(cells).toHaveCount(0);
      await page.evaluate(() => { vm.visible = true; });
      await drag(page, 2, 0, '.handle');
      await expect(cells).toHaveText(['D', 'E', 'F']);
      expect(await page.evaluate(() => vm.rows.map(row => row.id))).toEqual(['D', 'E', 'F']);
    });

    test('does not move the wrong row while a column is sorted', async ({ page }) => {
      await mount(page, version);
      await page.evaluate(() => vm.$refs.table.sort('id', 'descending'));
      await expect(page.locator('tbody .id')).toHaveText(['C', 'B', 'A']);
      await drag(page, 0, 2);
      expect(await page.evaluate(() => vm.events)).toEqual([]);
      await page.evaluate(() => vm.$refs.table.clearSort());
      await expect(page.locator('tbody .id')).toHaveText(['A', 'B', 'C']);
      await drag(page, 0, 2);
      await expect(page.locator('tbody .id')).toHaveText(['B', 'C', 'A']);
    });

    test('accepts asynchronously loaded rows without a row key', async ({ page }) => {
      await mount(page, version, { rows: [], rowKey: null });
      await page.evaluate(() => vm.rows.push({ id: 'D' }, { id: 'E' }, { id: 'F' }));
      await drag(page, 2, 0);
      await expect(page.locator('tbody .id')).toHaveText(['F', 'D', 'E']);
      expect(await page.evaluate(() => vm.events)).toEqual(['drag', ['F', true, ['F', 'D', 'E']]]);
    });

    test('leaves hidden rows untouched and resumes dragging when the filter clears', async ({ page }) => {
      await mount(page, version, { filtered: true });
      await drag(page, 1, 0);
      expect(await page.evaluate(() => vm.events)).toEqual([]);
      await page.locator('.el-table__column-filter-trigger').click();
      await page.locator('.el-table-filter__bottom button').last().click();
      await expect(page.locator('tbody .id')).toHaveText(['A', 'B', 'C']);
      await drag(page, 1, 0);
      await expect(page.locator('tbody .id')).toHaveText(['B', 'A', 'C']);
    });

    test('ignores expanded detail rows when calculating indices', async ({ page }) => {
      await mount(page, version, { expanded: true });
      await expect(page.locator('tbody .detail')).toHaveText(['A', 'B', 'C']);
      await drag(page, 2, 0);
      await expect(page.locator('tbody .id')).toHaveText(['C', 'A', 'B']);
      await expect(page.locator('tbody .detail')).toHaveText(['C', 'A', 'B']);
      expect(await page.evaluate(() => vm.events)).toEqual(['drag', ['C', true, ['C', 'A', 'B']]]);
    });

    test('a drop in place emits once and leaves the order intact', async ({ page }) => {
      await mount(page, version);
      await startDrag(page, 1);
      await page.mouse.up();
      await expect(page.locator('tbody .id')).toHaveText(['A', 'B', 'C']);
      expect(await page.evaluate(() => vm.events)).toEqual(['drag', ['B', true, ['A', 'B', 'C']]]);
    });

    test('cancels a stale drag when the data is replaced mid-drag', async ({ page }) => {
      await mount(page, version);
      await startDrag(page, 0);
      await page.evaluate(() => { vm.rows = vm.rows.slice(); });
      await page.locator('tbody .id').last().hover();
      await page.mouse.up();
      await expect(page.locator('tbody .id')).toHaveText(['A', 'B', 'C']);
      expect(await page.evaluate(() => vm.events)).toEqual(['drag']);
      await drag(page, 0, 2);
      await expect(page.locator('tbody .id')).toHaveText(['B', 'C', 'A']);
    });

    test('skips frozen data and binds only once after remounting', async ({ page }) => {
      await mount(page, version);
      await page.evaluate(() => { vm.rows = Object.freeze(vm.rows.slice()); });
      await drag(page, 0, 2);
      expect(await page.evaluate(() => vm.events)).toEqual([]);
      await page.evaluate(() => { vm.rows = vm.rows.slice(); });
      await drag(page, 0, 2);
      await expect(page.locator('tbody .id')).toHaveText(['B', 'C', 'A']);
      await page.evaluate(() => { vm.mounted = false; });
      await expect(page.locator('tbody')).toHaveCount(0);
      await page.evaluate(() => { vm.mounted = true; });
      await drag(page, 2, 0);
      await expect(page.locator('tbody .id')).toHaveText(['A', 'B', 'C']);
      expect(await page.evaluate(() => vm.events)).toHaveLength(4);
    });
  });
}
