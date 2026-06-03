import { ref, computed } from 'vue';

export const PAGE_SIZE_OPTIONS = [
  { label: '25', value: 25 },
  { label: '50', value: 50 },
  { label: '100', value: 100 },
  { label: '500', value: 500 },
];

export function usePagination(defaultSize = 25) {
  const page = ref(0);
  const pageSize = ref(defaultSize);
  const totalRecords = ref(0);

  const totalPages = computed(() =>
    Math.ceil(totalRecords.value / pageSize.value),
  );

  function onPageChange(newPage: number, newSize?: number) {
    if (newSize && newSize !== pageSize.value) {
      pageSize.value = newSize;
      page.value = 0;
    } else {
      page.value = newPage;
    }
  }

  function reset() {
    page.value = 0;
  }

  return {
    page,
    pageSize,
    totalRecords,
    totalPages,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    onPageChange,
    reset,
  };
}
