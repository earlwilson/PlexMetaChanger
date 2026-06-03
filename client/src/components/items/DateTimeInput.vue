<script setup lang="ts">
import { ref, watch } from 'vue';
import DatePicker from 'primevue/datepicker';
import InputText from 'primevue/inputtext';

const props = defineProps<{
  modelValue: Date | null;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: Date | null];
}>();

const datePart = ref<Date | null>(props.modelValue);
const timePart = ref(props.modelValue ? formatTime(props.modelValue) : '00:00');

function formatTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function parseTime(timeStr: string): { hours: number; minutes: number } {
  const [h, m] = timeStr.split(':').map(Number);
  return { hours: h || 0, minutes: m || 0 };
}

function emitCombined() {
  if (!datePart.value) {
    emit('update:modelValue', null);
    return;
  }

  const combined = new Date(datePart.value);
  const { hours, minutes } = parseTime(timePart.value);
  combined.setHours(hours, minutes, 0, 0);
  emit('update:modelValue', combined);
}

watch(() => props.modelValue, (val) => {
  datePart.value = val;
  timePart.value = val ? formatTime(val) : '00:00';
});

watch(datePart, emitCombined);
watch(timePart, emitCombined);
</script>

<template>
  <div class="flex gap-2 items-end">
    <div class="flex-1">
      <label class="text-xs text-gray-500 block mb-1">Date</label>
      <DatePicker
        v-model="datePart"
        date-format="yy-mm-dd"
        show-icon
        class="w-full"
      />
    </div>
    <div class="w-28">
      <label class="text-xs text-gray-500 block mb-1">Time</label>
      <InputText
        v-model="timePart"
        placeholder="00:00"
        class="w-full"
      />
    </div>
  </div>
</template>
