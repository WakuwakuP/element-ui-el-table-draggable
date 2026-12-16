import table = require('element-ui-el-table-draggable');
import { createApp } from 'vue';

createApp({}).use(table.default);
const event: table.DropEvent<number> = { targetObject: 1, list: [1, 2] };
