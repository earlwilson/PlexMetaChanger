<script setup lang="ts">
import { ref, onMounted } from 'vue';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Button from 'primevue/button';
import MultiSelect from 'primevue/multiselect';
import { useLabelStore } from '../stores/label.store.js';
import { useLibraryStore } from '../stores/library.store.js';
import { useAppToast } from '../composables/useToast.js';
import LabelMappingForm from '../components/labels/LabelMappingForm.vue';
import LabelProcessingDialog from '../components/labels/LabelProcessingDialog.vue';
import type { LabelMapping } from '../types/index.js';

const labelStore = useLabelStore();
const libraryStore = useLibraryStore();
const toast = useAppToast();

const formVisible = ref(false);
const editingMapping = ref<LabelMapping | undefined>();
const processingVisible = ref(false);
const selectedLibraries = ref<string[]>([]);

onMounted(() => {
  if (libraryStore.libraries.length === 0) {
    libraryStore.fetchLibraries();
  }
});

function openAddForm() {
  editingMapping.value = undefined;
  formVisible.value = true;
}

function openEditForm(mapping: LabelMapping) {
  editingMapping.value = mapping;
  formVisible.value = true;
}

function handleSave(data: Omit<LabelMapping, 'id'>) {
  if (editingMapping.value) {
    labelStore.updateMapping(editingMapping.value.id, data);
    toast.showSuccess('Mapping updated');
  } else {
    labelStore.addMapping(data);
    toast.showSuccess('Mapping added');
  }
}

function handleDelete(id: string) {
  labelStore.removeMapping(id);
  toast.showInfo('Mapping removed');
}

async function runMapping(mapping: LabelMapping) {
  if (selectedLibraries.value.length === 0) {
    toast.showError('Please select at least one library');
    return;
  }

  processingVisible.value = true;
  try {
    await labelStore.processMapping(mapping.id, selectedLibraries.value);
    if (labelStore.lastResult && labelStore.lastResult.failed === 0) {
      toast.showSuccess(`Processed ${labelStore.lastResult.processed} item(s) successfully`);
    }
  } catch (err: any) {
    toast.showError(err.message);
  }
}
</script>

<template>
  <div class="flex-1 p-8">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-gray-900">Label Manager</h1>
      <Button label="Add Mapping" icon="pi pi-plus" @click="openAddForm" />
    </div>

    <!-- Library selector -->
    <div class="mb-6">
      <label class="block font-medium text-sm mb-2">Target Libraries</label>
      <MultiSelect
        v-model="selectedLibraries"
        :options="libraryStore.libraries"
        option-label="title"
        option-value="key"
        placeholder="Select libraries to process"
        class="w-full max-w-md"
      />
    </div>

    <!-- Mappings table -->
    <DataTable :value="labelStore.mappings" striped-rows>
      <Column field="labelName" header="Label" />
      <Column field="dateField" header="Date Field">
        <template #body="{ data }">
          {{ data.dateField === 'addedAt' ? 'Added At' : 'Originally Available At' }}
        </template>
      </Column>
      <Column field="dateExpression" header="Expression" />
      <Column field="removeLabel" header="Remove Label">
        <template #body="{ data }">
          <i :class="data.removeLabel ? 'pi pi-check text-green-500' : 'pi pi-times text-gray-400'" />
        </template>
      </Column>
      <Column header="Actions" style="width: 200px">
        <template #body="{ data }">
          <div class="flex gap-2">
            <Button
              icon="pi pi-play"
              severity="success"
              size="small"
              rounded
              text
              @click="runMapping(data)"
            />
            <Button
              icon="pi pi-pencil"
              severity="info"
              size="small"
              rounded
              text
              @click="openEditForm(data)"
            />
            <Button
              icon="pi pi-trash"
              severity="danger"
              size="small"
              rounded
              text
              @click="handleDelete(data.id)"
            />
          </div>
        </template>
      </Column>

      <template #empty>
        <div class="text-center text-gray-500 py-8">
          No label mappings defined. Click "Add Mapping" to create one.
        </div>
      </template>
    </DataTable>

    <LabelMappingForm
      :visible="formVisible"
      :mapping="editingMapping"
      @update:visible="formVisible = $event"
      @save="handleSave"
    />

    <LabelProcessingDialog
      :visible="processingVisible"
      :processing="labelStore.isProcessing"
      :result="labelStore.lastResult"
      @update:visible="processingVisible = $event"
    />
  </div>
</template>
