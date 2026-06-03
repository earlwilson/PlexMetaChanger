<script setup lang="ts">
import Dialog from 'primevue/dialog';
import ProgressSpinner from 'primevue/progressspinner';
import Button from 'primevue/button';
import type { LabelProcessResult } from '../../types/index.js';

defineProps<{
  visible: boolean;
  processing: boolean;
  result: LabelProcessResult | null;
}>();

defineEmits<{
  'update:visible': [value: boolean];
}>();
</script>

<template>
  <Dialog
    :visible="visible"
    header="Label Processing"
    :modal="true"
    :closable="!processing"
    class="w-[400px]"
    @update:visible="$emit('update:visible', $event)"
  >
    <div v-if="processing" class="flex flex-col items-center gap-4 py-6">
      <ProgressSpinner />
      <p class="text-gray-600">Processing items...</p>
    </div>

    <div v-else-if="result" class="flex flex-col gap-4">
      <div class="text-center">
        <p class="text-lg font-semibold">
          {{ result.processed }} item(s) processed
        </p>
        <p v-if="result.failed > 0" class="text-red-500">
          {{ result.failed }} item(s) failed
        </p>
      </div>

      <div v-if="result.errors.length > 0" class="max-h-40 overflow-y-auto text-sm text-red-600 bg-red-50 p-3 rounded">
        <p v-for="(err, i) in result.errors" :key="i">{{ err }}</p>
      </div>

      <div class="flex justify-end">
        <Button label="Close" @click="$emit('update:visible', false)" />
      </div>
    </div>
  </Dialog>
</template>
