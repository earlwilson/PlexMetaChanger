import apiClient from './client.js';
import type { LabelProcessResult } from '../types/index.js';

export interface LabelProcessRequest {
  labelName: string;
  sectionIds: string[];
  dateField: 'addedAt' | 'originallyAvailableAt';
  dateValue: number | string;
  removeLabel: boolean;
}

export async function processLabel(req: LabelProcessRequest): Promise<LabelProcessResult> {
  const { data } = await apiClient.post<LabelProcessResult>('/labels/process', req);
  return data;
}
