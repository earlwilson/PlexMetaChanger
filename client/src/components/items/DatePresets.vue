<script setup lang="ts">
import Button from 'primevue/button';

defineEmits<{
  select: [date: Date];
}>();

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
}

function yearsAgo(years: number): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setHours(0, 0, 0, 0);
  return d;
}

const presets = [
  { label: '30 days ago', getDate: () => daysAgo(30) },
  { label: '7 days ago', getDate: () => daysAgo(7) },
  { label: 'Yesterday', getDate: () => daysAgo(1) },
  { label: 'Today', getDate: () => daysAgo(0) },
  { label: 'In 2 days', getDate: () => daysFromNow(2) },
  { label: 'Last year', getDate: () => yearsAgo(1) },
  { label: '10 years ago', getDate: () => yearsAgo(10) },
];
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <Button
      v-for="preset in presets"
      :key="preset.label"
      :label="preset.label"
      size="small"
      outlined
      @click="$emit('select', preset.getDate())"
    />
  </div>
</template>
