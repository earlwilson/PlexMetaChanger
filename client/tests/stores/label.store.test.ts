import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useLabelStore, parseDateExpression } from '../../src/stores/label.store.js';

vi.mock('../../src/api/labels.api.js', () => ({
  processLabel: vi.fn().mockResolvedValue({ processed: 2, failed: 0, errors: [] }),
}));

// Mock localStorage
const storage: Record<string, string> = {};
vi.stubGlobal('localStorage', {
  getItem: vi.fn((key: string) => storage[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { storage[key] = value; }),
  removeItem: vi.fn((key: string) => { delete storage[key]; }),
});

describe('parseDateExpression', () => {
  it('parses +48h', () => {
    const result = parseDateExpression('+48h');
    expect(result).not.toBeNull();
    expect(result!.field).toBe('addedAt');
    // Should be roughly 48 hours from now
    const expectedMs = Date.now() + 48 * 3600000;
    const actualMs = (result!.value as number) * 1000;
    expect(Math.abs(actualMs - expectedMs)).toBeLessThan(1000);
  });

  it('parses -30d', () => {
    const result = parseDateExpression('-30d');
    expect(result).not.toBeNull();
    const expectedMs = Date.now() - 30 * 86400000;
    const actualMs = (result!.value as number) * 1000;
    expect(Math.abs(actualMs - expectedMs)).toBeLessThan(1000);
  });

  it('parses -1y', () => {
    const result = parseDateExpression('-1y');
    expect(result).not.toBeNull();
    const expectedMs = Date.now() - 365 * 86400000;
    const actualMs = (result!.value as number) * 1000;
    expect(Math.abs(actualMs - expectedMs)).toBeLessThan(1000);
  });

  it('parses +2d', () => {
    const result = parseDateExpression('+2d');
    expect(result).not.toBeNull();
    const expectedMs = Date.now() + 2 * 86400000;
    const actualMs = (result!.value as number) * 1000;
    expect(Math.abs(actualMs - expectedMs)).toBeLessThan(1000);
  });

  it('returns null for invalid expressions', () => {
    expect(parseDateExpression('invalid')).toBeNull();
    expect(parseDateExpression('30d')).toBeNull();
    expect(parseDateExpression('+d')).toBeNull();
    expect(parseDateExpression('')).toBeNull();
  });
});

describe('Label Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    Object.keys(storage).forEach((k) => delete storage[k]);
  });

  describe('addMapping', () => {
    it('adds a mapping with generated id', () => {
      const store = useLabelStore();
      store.addMapping({
        labelName: 'TESTLABEL',
        dateField: 'addedAt',
        dateExpression: '+48h',
        removeLabel: true,
      });

      expect(store.mappings).toHaveLength(1);
      expect(store.mappings[0].labelName).toBe('TESTLABEL');
      expect(store.mappings[0].id).toBeTruthy();
    });
  });

  describe('updateMapping', () => {
    it('updates an existing mapping', () => {
      const store = useLabelStore();
      store.addMapping({
        labelName: 'OLD',
        dateField: 'addedAt',
        dateExpression: '+48h',
        removeLabel: true,
      });

      const id = store.mappings[0].id;
      store.updateMapping(id, { labelName: 'NEW' });

      expect(store.mappings[0].labelName).toBe('NEW');
    });
  });

  describe('removeMapping', () => {
    it('removes a mapping by id', () => {
      const store = useLabelStore();
      store.addMapping({
        labelName: 'TEST',
        dateField: 'addedAt',
        dateExpression: '+48h',
        removeLabel: true,
      });

      const id = store.mappings[0].id;
      store.removeMapping(id);

      expect(store.mappings).toHaveLength(0);
    });
  });
});
