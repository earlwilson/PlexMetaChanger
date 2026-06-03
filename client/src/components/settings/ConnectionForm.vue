<script setup lang="ts">
import { ref } from 'vue';
import InputText from 'primevue/inputtext';
import Button from 'primevue/button';
import Message from 'primevue/message';

const props = defineProps<{
  initialUrl?: string;
  initialToken?: string;
  loading?: boolean;
  error?: string;
}>();

const emit = defineEmits<{
  submit: [url: string, token: string];
}>();

const url = ref(props.initialUrl ?? '');
const token = ref(props.initialToken ?? '');
const validationError = ref('');

function handleSubmit() {
  validationError.value = '';

  if (!url.value.trim()) {
    validationError.value = 'Plex server URL is required';
    return;
  }

  try {
    new URL(url.value);
  } catch {
    validationError.value = 'Please enter a valid URL (e.g., http://192.168.1.100:32400)';
    return;
  }

  if (!token.value.trim()) {
    validationError.value = 'X-Plex-Token is required';
    return;
  }

  emit('submit', url.value.trim(), token.value.trim());
}
</script>

<template>
  <form class="flex flex-col gap-4 max-w-lg" @submit.prevent="handleSubmit">
    <div class="flex flex-col gap-1">
      <label for="plex-url" class="font-medium text-sm">Plex Server URL</label>
      <InputText
        id="plex-url"
        v-model="url"
        placeholder="http://192.168.1.100:32400"
        :disabled="loading"
      />
    </div>

    <div class="flex flex-col gap-1">
      <label for="plex-token" class="font-medium text-sm">X-Plex-Token</label>
      <InputText
        id="plex-token"
        v-model="token"
        type="password"
        placeholder="Your Plex token"
        :disabled="loading"
      />
    </div>

    <Message v-if="validationError || error" severity="error" :closable="false">
      {{ validationError || error }}
    </Message>

    <Button
      type="submit"
      label="Test & Save"
      icon="pi pi-check"
      :loading="loading"
    />
  </form>
</template>
