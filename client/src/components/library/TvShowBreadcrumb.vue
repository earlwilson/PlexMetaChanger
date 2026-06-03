<script setup lang="ts">
import Breadcrumb from 'primevue/breadcrumb';
import type { MenuItem } from 'primevue/menuitem';

export interface BreadcrumbItem {
  label: string;
  ratingKey?: string;
}

const props = defineProps<{
  items: BreadcrumbItem[];
}>();

const emit = defineEmits<{
  navigate: [index: number];
}>();

const home: MenuItem = {
  icon: 'pi pi-home',
  command: () => emit('navigate', -1),
};

function getModel(): MenuItem[] {
  return props.items.map((item, i) => ({
    label: item.label,
    command: () => emit('navigate', i),
  }));
}
</script>

<template>
  <Breadcrumb :home="home" :model="getModel()" />
</template>
