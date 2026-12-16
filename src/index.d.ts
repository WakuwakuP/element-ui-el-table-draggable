import type { Component, DefineComponent } from 'vue';

export interface DropEvent<Row = unknown> {
  targetObject: Row;
  list: Row[];
}

declare const ElTableDraggable: DefineComponent<{
  handle?: string;
  animate?: number | string;
  onDrag?(): void;
  onDrop?(event: DropEvent): void;
}> & {
  install(app: { component(name: string, component: Component): unknown }): void;
};

export default ElTableDraggable;
