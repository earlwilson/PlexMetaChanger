import { useToast as usePrimeToast } from 'primevue/usetoast';

export function useAppToast() {
  const toast = usePrimeToast();

  return {
    showSuccess(msg: string) {
      toast.add({ severity: 'success', summary: 'Success', detail: msg, life: 3000 });
    },
    showError(msg: string) {
      toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 5000 });
    },
    showInfo(msg: string) {
      toast.add({ severity: 'info', summary: 'Info', detail: msg, life: 3000 });
    },
  };
}
