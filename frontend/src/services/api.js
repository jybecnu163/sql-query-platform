import axios from 'axios';
import { TOKEN_KEY } from '../store/slices/userSlice';

const api = axios.create({
  baseURL: 'http://localhost:3001',
  timeout: 100000,
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
