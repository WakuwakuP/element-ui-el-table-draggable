# element-ui-el-table-draggable

[![Test and publish](https://github.com/WakuwakuP/element-ui-el-table-draggable/actions/workflows/release.yml/badge.svg)](https://github.com/WakuwakuP/element-ui-el-table-draggable/actions/workflows/release.yml)

Drag and drop rows in an `el-table`. Use [Element Plus](https://element-plus.org/en-US/component/table.html) with Vue 3 or [Element UI](https://github.com/ElemeFE/element) with Vue 2.7.

Version 2 requires Vue 3.3.7 or later in the Vue 3 series, or Vue 2.7. Projects using Vue 2.6 can stay on `element-ui-el-table-draggable@1` until they upgrade.

## Vue 3 and Element Plus

```sh
npm install vue@3 element-plus element-ui-el-table-draggable
```

Wrap one `el-table` directly in `el-table-draggable`. Bind its `data` to a mutable, reactive array. Dropping a row reorders that array in place. A stable `row-key` helps Vue keep row state with the right item.

```vue
<script setup>
import { ref } from 'vue'
import { ElTable, ElTableColumn } from 'element-plus'
import 'element-plus/dist/index.css'
import ElTableDraggable from 'element-ui-el-table-draggable'

const rows = ref([
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Carol' },
])

function onDrop({ targetObject, list }) {
  console.log('Moved', targetObject.name, 'New order', list.map(row => row.id))
}
</script>

<template>
  <el-table-draggable handle=".handle" :animate="150" @drop="onDrop">
    <el-table :data="rows" row-key="id">
      <el-table-column width="80">
        <template #default>
          <span class="handle" style="cursor: grab">Move</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="Name" />
    </el-table>
  </el-table-draggable>
</template>
```

For global registration, call `app.use(ElTableDraggable)` before mounting the app. Both `<el-table-draggable>` and the original `<element-ui-el-table-draggable>` name are registered.

## Options and events

| Name | Behavior |
| --- | --- |
| `handle` | CSS selector for the drag handle. Omit it to drag from anywhere in the row. |
| `animate` | Animation duration in milliseconds. Defaults to 100. Set it to 0 to disable animation. |
| `@drag` | Fires when dragging starts. |
| `@drop` | Receives `{ targetObject, list }` with the dragged row and the updated array. TypeScript users can import `DropEvent<Row>`. |

Use a flat table whose displayed rows follow the order of `data`. Clear column sorting and filters before dragging. Tree tables and virtualized tables are unsupported.

## Vue 2.7 and Element UI

```sh
npm install vue@2.7 element-ui element-ui-el-table-draggable
```

Register the components in your app and use the same template with `rows` in `data()` and `onDrop` in `methods`.

```js
import Vue from 'vue'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
import ElTableDraggable from 'element-ui-el-table-draggable'

Vue.use(ElementUI)
Vue.use(ElTableDraggable)
```

## Development

Use Node.js 24 to match CI. The tests install the packed tarball into a sample project, check both module formats, server rendering and TypeScript declarations, then drag rows in Chromium with both Vue versions.

```sh
npm ci
npx playwright install --with-deps --only-shell chromium
npm test
```

## Releasing

GitHub Actions runs tests on pull requests and pushes to `master`. To publish a stable release from an up-to-date `master`, bump the version with `npm version patch` (or `minor` or `major`) and push the commit and its matching tag with `git push --atomic origin master vX.Y.Z`.

The tag must match the version in `package.json`. The release job publishes the exact tarball that passed the tests using [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/). The npm package must trust the GitHub Actions workflow `release.yml` in `WakuwakuP/element-ui-el-table-draggable`.

## Contribution

Please read the contributing guide ([日本語](CONTRIBUTING-jp.md) | [English](CONTRIBUTING.md)) before making a pull request.
