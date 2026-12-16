import { h, isReadonly, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import Sortable from 'sortablejs';

const rowSelector = 'tr.el-table__row';

export default {
  name: 'ElementUiElTableDraggable',
  props: {
    handle: { type: String, default: '' },
    animate: { type: [Number, String], default: 100 },
  },
  emits: ['drag', 'drop'],

  setup(props, { slots, emit }) {
    const wrapper = ref(null);
    let rows;
    let sortable;

    function bindTable() {
      const body = rows && wrapper.value.querySelector('.el-table__body-wrapper .el-table__body > tbody');
      if (sortable?.el === body) return;

      sortable?.destroy();
      sortable = null;
      if (!body) return;

      let drag;
      sortable = Sortable.create(body, {
        draggable: '>' + rowSelector,
        handle: props.handle,
        animation: Number(props.animate),
        // Sorting, filtering and tree rows can break the mapping to data indices.
        filter: () => !!wrapper.value.querySelector('th.ascending, th.descending') ||
          body.querySelectorAll(':scope > ' + rowSelector).length !== rows.length,
        preventOnFilter: false,
        onStart({ item, oldDraggableIndex }) {
          drag = { list: rows, targetObject: rows[oldDraggableIndex], next: item.nextSibling };
          emit('drag');
        },
        onEnd({ item, oldDraggableIndex: from, newDraggableIndex: to }) {
          const { list, targetObject, next } = drag;
          drag = null;

          // Undo Sortable's DOM move so Vue can patch the original row order.
          if (item.parentNode !== body) return;
          if (item.nextSibling !== next) {
            body.insertBefore(item, next?.parentNode === body ? next : null);
          }

          if (list !== rows || list[from] !== targetObject || to < 0 || to >= list.length) return;

          if (from !== to) {
            list.splice(from, 1);
            list.splice(to, 0, targetObject);
          }
          emit('drop', { targetObject, list });
        },
      });
    }

    onMounted(bindTable);
    onUpdated(bindTable);
    onBeforeUnmount(() => sortable?.destroy());
    watch(() => props.handle, value => sortable?.option('handle', value));
    watch(() => props.animate, value => sortable?.option('animation', Number(value)));

    return () => {
      const children = slots.default?.() || [];
      // Read the same slot VNodes we render. Vue 2.7 stores props in componentOptions.
      rows = children
        .map(node => node.props?.data ?? node.componentOptions?.propsData?.data)
        .find(data => Array.isArray(data) && !isReadonly(data) && !Object.isFrozen(data));
      return h('div', { ref: wrapper }, children);
    };
  },
};
