import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import ConnectionForm from '../../src/components/settings/ConnectionForm.vue';

function mountForm(props = {}) {
  return mount(ConnectionForm, {
    props,
    global: {
      plugins: [PrimeVue],
    },
  });
}

describe('ConnectionForm', () => {
  it('renders URL and token inputs', () => {
    const wrapper = mountForm();
    expect(wrapper.find('#plex-url').exists()).toBe(true);
    expect(wrapper.find('#plex-token').exists()).toBe(true);
  });

  it('shows validation error when URL is empty', async () => {
    const wrapper = mountForm();
    await wrapper.find('form').trigger('submit');

    expect(wrapper.text()).toContain('Plex server URL is required');
  });

  it('shows validation error for invalid URL', async () => {
    const wrapper = mountForm();
    await wrapper.find('#plex-url').setValue('not-a-url');
    await wrapper.find('#plex-token').setValue('token123');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.text()).toContain('valid URL');
  });

  it('shows validation error when token is empty', async () => {
    const wrapper = mountForm();
    await wrapper.find('#plex-url').setValue('http://localhost:32400');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.text()).toContain('X-Plex-Token is required');
  });

  it('emits submit with valid data', async () => {
    const wrapper = mountForm();
    await wrapper.find('#plex-url').setValue('http://localhost:32400');
    await wrapper.find('#plex-token').setValue('mytoken');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('submit')).toBeTruthy();
    expect(wrapper.emitted('submit')![0]).toEqual(['http://localhost:32400', 'mytoken']);
  });

  it('displays server error from props', () => {
    const wrapper = mountForm({ error: 'Connection refused' });
    expect(wrapper.text()).toContain('Connection refused');
  });

  it('populates initial values from props', () => {
    const wrapper = mountForm({
      initialUrl: 'http://192.168.1.50:32400',
      initialToken: '****abc',
    });
    const urlInput = wrapper.find('#plex-url').element as HTMLInputElement;
    expect(urlInput.value).toBe('http://192.168.1.50:32400');
  });
});
