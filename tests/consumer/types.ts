import { createApp, h } from 'vue';
import ElTableDraggable, { type DropEvent } from 'element-ui-el-table-draggable';

createApp({}).use(ElTableDraggable);

type Row = { id: number };
type Props = InstanceType<typeof ElTableDraggable>['$props'];
const props: Props = {
  animate: 150,
  handle: '.handle',
  onDrag() {},
  onDrop({ targetObject, list }: DropEvent<Row>) {
    const id: number = targetObject.id;
    list.find(row => row.id === id);
    // @ts-expect-error The list must contain rows with a numeric id.
    list.push({ id: 'invalid' });
  },
};

h(ElTableDraggable, props);
const stringDuration: Props = { animate: '100' };
// @ts-expect-error A drag handle must be a selector string.
const invalidHandle: Props = { handle: 42 };
