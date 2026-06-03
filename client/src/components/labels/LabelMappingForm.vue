<script setup lang="ts">
import { ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Checkbox from 'primevue/checkbox';
import Button from 'primevue/button';
import Message from 'primevue/message';
import type { LabelMapping } from '../../types/index.js';

const props = defineProps<{
  visible: boolean;
  mapping?: LabelMapping;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  save: [mapping: Omit<LabelMapping, 'id'>];
}>();

const labelName = ref('');
const dateField = ref<'addedAt' | 'originallyAvailableAt'>('addedAt');
const dateExpression = ref('');
const removeLabel = ref(true);
const validationError = ref('');

const dateFieldOptions = [
  { label: 'Added At', value: 'addedAt' },
  { label: 'Originally Available At', value: 'originallyAvailableAt' },
];

watch(() => props.visible, (val) => {
  if (val && props.mapping) {
    labelName.value = props.mapping.labelName;
    dateField.value = props.mapping.dateField;
    dateExpression.value = props.mapping.dateExpression;
    removeLabel.value = props.mapping.removeLabel;
  } else if (val) {
    labelName.value = '';
    dateField.value = 'addedAt';
    dateExpression.value = '';
    removeLabel.value = true;
  }
  validationError.value = '';
});

function handleSubmit() {
  validationError.value = '';

  if (!labelName.value.trim()) {
    validationError.value = 'Label name is required';
    return;
  }

  if (!dateExpression.value.trim()) {
    validationError.value = 'Date expression is required';
    return;
  }

  if (!/^[+-]\d+(h|d|m|y)$/.test(dateExpression.value.trim())) {
    validationError.value = 'Invalid format. Use e.g. +48h, -30d, -1y, +2d';
    return;
  }

  emit('save', {
    labelName: labelName.value.trim(),
    dateField: dateField.value,
    dateExpression: dateExpression.value.trim(),
    removeLabel: removeLabel.value,
  });
  emit('update:visible', false);
}
</script>

<template>
  <Dialog
    :visible="visible"
    :header="mapping ? 'Edit Label Mapping' : 'Add Label Mapping'"
    :modal="true"
    :closable="true"
    class="w-[450px]"
    @update:visible="$emit('update:visible', $event)"
  >
    <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
      <div class="flex flex-col gap-1">
        <label class="font-medium text-sm">Plex Label Name</label>
        <InputText v-model="labelName" placeholder="e.g. HOTFOR48H" />
      </div>

      <div class="flex flex-col gap-1">
        <label class="font-medium text-sm">Date Field</label>
        <Select
          v-model="dateField"
          :options="dateFieldOptions"
          option-label="label"
          option-value="value"
        />
      </div>

      <div class="flex flex-col gap-1">
        <label class="font-medium text-sm">Date Expression</label>
        <InputText v-model="dateExpression" placeholder="e.g. +48h, -30d, -1y" />
        <small class="text-gray-400">
          Format: +/-[amount][h/d/m/y]. Examples: +48h (in 48 hours), -30d (30 days ago), -1y (1 year ago)
        </small>
      </div>

      <div class="flex items-center gap-2">
        <Checkbox v-model="removeLabel" :binary="true" input-id="remove-label" />
        <label for="remove-label" class="text-sm">Remove label after processing</label>
      </div>

      <Message v-if="validationError" severity="error" :closable="false">
        {{ validationError }}
      </Message>

      <div class="flex gap-3 justify-end">
        <Button label="Cancel" severity="secondary" outlined @click="$emit('update:visible', false)" />
        <Button type="submit" :label="mapping ? 'Update' : 'Add'" icon="pi pi-check" />
      </div>
    </form>
  </Dialog>
</template>
