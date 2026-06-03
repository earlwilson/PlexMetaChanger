<script setup lang="ts">
import { ref } from 'vue';
import InputText from 'primevue/inputtext';
import Checkbox from 'primevue/checkbox';
import Button from 'primevue/button';
import Message from 'primevue/message';

const props = defineProps<{
  service: string;
  initialUrl?: string;
  initialApiKey?: string;
  loading?: boolean;
  error?: string;
  configured?: boolean;
}>();

const emit = defineEmits<{
  submit: [url: string, apiKey: string];
  clear: [];
}>();

const url = ref(props.initialUrl ?? '');
const apiKey = ref(props.initialApiKey ?? '');
const showApiKey = ref(false);
const validationError = ref('');

function handleSubmit() {
  validationError.value = '';

  if (!url.value.trim()) {
    validationError.value = `${props.service} URL is required`;
    return;
  }

  try {
    new URL(url.value);
  } catch {
    validationError.value = 'Please enter a valid URL (e.g., http://192.168.1.100:7878)';
    return;
  }

  if (!apiKey.value.trim()) {
    validationError.value = 'API Key is required';
    return;
  }

  emit('submit', url.value.trim(), apiKey.value.trim());
}

function handleClear() {
  url.value = '';
  apiKey.value = '';
  emit('clear');
}
</script>

<template>
  <form class="flex flex-col gap-4 max-w-lg" @submit.prevent="handleSubmit">
    <div class="flex flex-col gap-1">
      <label :for="`${service}-url`" class="font-medium text-sm">{{ service }} URL</label>
      <InputText
        :id="`${service}-url`"
        v-model="url"
        :placeholder="`http://192.168.1.100:${service === 'Radarr' ? '7878' : '8989'}`"
        :disabled="loading"
      />
    </div>

    <div class="flex flex-col gap-1">
      <label :for="`${service}-api-key`" class="font-medium text-sm">API Key</label>
      <InputText
        :id="`${service}-api-key`"
        v-model="apiKey"
        :type="showApiKey ? 'text' : 'password'"
        :placeholder="`Your ${service} API key`"
        :disabled="loading"
      />
      <div class="flex items-center gap-2 mt-1">
        <Checkbox v-model="showApiKey" :binary="true" :input-id="`${service}-show-key`" />
        <label :for="`${service}-show-key`" class="text-sm text-gray-500 cursor-pointer">Show API key</label>
      </div>
    </div>

    <Message v-if="validationError || error" severity="error" :closable="false">
      {{ validationError || error }}
    </Message>

    <div class="flex gap-2">
      <Button
        type="submit"
        label="Test & Save"
        icon="pi pi-check"
        :loading="loading"
      />
      <Button
        v-if="configured"
        type="button"
        label="Remove"
        icon="pi pi-trash"
        severity="danger"
        text
        :loading="loading"
        @click="handleClear"
      />
    </div>
  </form>
</template>
