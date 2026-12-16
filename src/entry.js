import component from './SortableElTable.js';

component.install = (app) => {
  app.component('ElTableDraggable', component);
  app.component(component.name, component);
};

// Preserve automatic registration for Vue 2 script tags.
if (typeof window !== 'undefined' && window.Vue?.use) {
  window.Vue.use(component);
}

export default component;
