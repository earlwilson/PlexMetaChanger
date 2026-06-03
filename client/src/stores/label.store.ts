import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import { processLabel } from '../api/labels.api.js';
import type { LabelMapping, LabelProcessResult } from '../types/index.js';

const STORAGE_KEY = 'plexMetaChanger_labelMappings';

export function parseDateExpression(expr: string): { value: number | string; field: 'addedAt' | 'originallyAvailableAt' } | null {
  const match = expr.match(/^([+-])(\d+)(h|d|m|y)$/);
  if (!match) return null;
  const [, sign, amount, unit] = match;
  const multiplier = sign === '+' ? 1 : -1;
  const now = new Date();
  const ms: Record<string, number> = {
    h: 3600000,
    d: 86400000,
    m: 86400000 * 30,
    y: 86400000 * 365,
  };
  const date = new Date(now.getTime() + multiplier * parseInt(amount) * ms[unit]);
  return {
    value: Math.floor(date.getTime() / 1000),
    field: 'addedAt',
  };
}

export const useLabelStore = defineStore('label', () => {
  const mappings = ref<LabelMapping[]>(loadFromStorage());
  const isProcessing = ref(false);
  const lastResult = ref<LabelProcessResult | null>(null);

  function loadFromStorage(): LabelMapping[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mappings.value));
  }

  watch(mappings, saveToStorage, { deep: true });

  function addMapping(mapping: Omit<LabelMapping, 'id'>) {
    mappings.value.push({
      ...mapping,
      id: crypto.randomUUID(),
    });
  }

  function updateMapping(id: string, updates: Partial<LabelMapping>) {
    const idx = mappings.value.findIndex((m) => m.id === id);
    if (idx !== -1) {
      mappings.value[idx] = { ...mappings.value[idx], ...updates };
    }
  }

  function removeMapping(id: string) {
    mappings.value = mappings.value.filter((m) => m.id !== id);
  }

  async function processMapping(id: string, sectionIds: string[]): Promise<LabelProcessResult> {
    const mapping = mappings.value.find((m) => m.id === id);
    if (!mapping) throw new Error('Mapping not found');

    isProcessing.value = true;
    lastResult.value = null;

    try {
      let dateValue: number | string;

      if (mapping.dateField === 'addedAt') {
        const parsed = parseDateExpression(mapping.dateExpression);
        if (!parsed) throw new Error(`Invalid date expression: ${mapping.dateExpression}`);
        dateValue = parsed.value;
      } else {
        // For originallyAvailableAt, compute the date and format as YYYY-MM-DD
        const parsed = parseDateExpression(mapping.dateExpression);
        if (!parsed) throw new Error(`Invalid date expression: ${mapping.dateExpression}`);
        dateValue = new Date((parsed.value as number) * 1000).toISOString().split('T')[0];
      }

      const result = await processLabel({
        labelName: mapping.labelName,
        sectionIds,
        dateField: mapping.dateField,
        dateValue,
        removeLabel: mapping.removeLabel,
      });

      lastResult.value = result;
      return result;
    } finally {
      isProcessing.value = false;
    }
  }

  return {
    mappings,
    isProcessing,
    lastResult,
    addMapping,
    updateMapping,
    removeMapping,
    processMapping,
  };
});
