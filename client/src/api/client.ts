import axios from 'axios';
import { router } from '../router/index.js';

const apiClient = axios.create({
  baseURL: '/api',
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403 && error.response?.data?.error === 'not_configured') {
      router.push('/settings');
    }
    return Promise.reject(error);
  },
);

export default apiClient;
