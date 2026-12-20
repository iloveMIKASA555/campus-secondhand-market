import axios from 'axios';
import { ElMessage } from 'element-plus';

export const API_BASE = import.meta.env.VITE_API_BASE || '/api';
export const STATIC_BASE = import.meta.env.VITE_STATIC_BASE || '';

export function fileUrl(path) {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return STATIC_BASE + path;
}

const service = axios.create({
  baseURL: API_BASE,
  timeout: 15000
});

let redirecting = false;

// 请求拦截器：自动携带 token
service.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 响应拦截器：统一处理 { code, message, data }
service.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && typeof res === 'object' && 'code' in res) {
      if (res.code === 0) return res.data;
      ElMessage.error(res.message || '操作失败');
      return Promise.reject(new Error(res.message || '操作失败'));
    }
    return res;
  },
  (error) => {
    const status = error.response?.status;
    let message = error.response?.data?.message || '网络异常，请稍后重试';

    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      const onLogin = window.location.hash.startsWith('#/login');
      if (!onLogin && !redirecting) {
        redirecting = true;
        ElMessage.warning(message || '请先登录');
        const redirect = encodeURIComponent(window.location.hash.replace(/^#/, '') || '/');
        window.location.hash = `#/login?redirect=${redirect}`;
        setTimeout(() => (redirecting = false), 800);
      }
    } else if (!error.config?.silent) {
      ElMessage.error(message);
    }
    return Promise.reject(new Error(message));
  }
);

export default service;
