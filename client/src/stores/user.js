import { defineStore } from 'pinia';
import * as api from '../api';

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: readUser(),
    unread: 0
  }),
  getters: {
    isLogin: (s) => !!s.token,
    isAdmin: (s) => s.user?.role === 'admin'
  },
  actions: {
    setAuth(token, user) {
      this.token = token;
      this.user = user;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    },
    async login(form) {
      const data = await api.login(form);
      this.setAuth(data.token, data.user);
      return data.user;
    },
    async fetchMe() {
      const user = await api.getMe();
      this.user = user;
      localStorage.setItem('user', JSON.stringify(user));
      return user;
    },
    async fetchUnread() {
      if (!this.token) return;
      try {
        const data = await api.getMessages({ page: 1, pageSize: 1 });
        this.unread = data.unread;
      } catch {
        /* 忽略未读数量获取失败 */
      }
    },
    logout() {
      this.token = '';
      this.user = null;
      this.unread = 0;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
});
