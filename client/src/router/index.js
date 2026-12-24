import { createRouter, createWebHashHistory } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '../stores/user';

const FrontLayout = () => import('../layouts/FrontLayout.vue');
const AdminLayout = () => import('../layouts/AdminLayout.vue');

const routes = [
  {
    path: '/',
    component: FrontLayout,
    children: [
      { path: '', name: 'home', component: () => import('../views/front/Home.vue'), meta: { title: '首页' } },
      { path: 'products', name: 'products', component: () => import('../views/front/ProductList.vue'), meta: { title: '全部闲置' } },
      { path: 'products/:id', name: 'product-detail', component: () => import('../views/front/ProductDetail.vue'), meta: { title: '商品详情' } },
      { path: 'publish', name: 'publish', component: () => import('../views/front/Publish.vue'), meta: { title: '发布闲置', requiresAuth: true } },
      {
        path: 'user',
        component: () => import('../views/user/UserCenter.vue'),
        meta: { requiresAuth: true },
        redirect: '/user/profile',
        children: [
          { path: 'profile', name: 'user-profile', component: () => import('../views/user/Profile.vue'), meta: { title: '个人资料', requiresAuth: true } },
          { path: 'products', name: 'user-products', component: () => import('../views/user/MyProducts.vue'), meta: { title: '我的发布', requiresAuth: true } },
          { path: 'orders', name: 'user-orders', component: () => import('../views/user/MyOrders.vue'), meta: { title: '我的订单', requiresAuth: true } },
          { path: 'favorites', name: 'user-favorites', component: () => import('../views/user/MyFavorites.vue'), meta: { title: '我的收藏', requiresAuth: true } },
          { path: 'messages', name: 'user-messages', component: () => import('../views/user/Messages.vue'), meta: { title: '消息通知', requiresAuth: true } }
        ]
      }
    ]
  },
  { path: '/login', name: 'login', component: () => import('../views/front/Login.vue'), meta: { title: '登录' } },
  { path: '/register', name: 'register', component: () => import('../views/front/Register.vue'), meta: { title: '注册' } },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, requiresAdmin: true },
    redirect: '/admin/dashboard',
    children: [
      { path: 'dashboard', name: 'admin-dashboard', component: () => import('../views/admin/Dashboard.vue'), meta: { title: '数据看板', requiresAuth: true, requiresAdmin: true } },
      { path: 'users', name: 'admin-users', component: () => import('../views/admin/UserManage.vue'), meta: { title: '用户管理', requiresAuth: true, requiresAdmin: true } },
      { path: 'products', name: 'admin-products', component: () => import('../views/admin/ProductManage.vue'), meta: { title: '商品管理', requiresAuth: true, requiresAdmin: true } },
      { path: 'categories', name: 'admin-categories', component: () => import('../views/admin/CategoryManage.vue'), meta: { title: '分类管理', requiresAuth: true, requiresAdmin: true } },
      { path: 'orders', name: 'admin-orders', component: () => import('../views/admin/OrderManage.vue'), meta: { title: '订单管理', requiresAuth: true, requiresAdmin: true } },
      { path: 'notices', name: 'admin-notices', component: () => import('../views/admin/NoticeManage.vue'), meta: { title: '公告与轮播', requiresAuth: true, requiresAdmin: true } }
    ]
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/front/NotFound.vue'), meta: { title: '页面不存在' } }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  }
});

// 全局前置守卫：登录校验 + 管理员权限校验
router.beforeEach(async (to) => {
  const store = useUserStore();

  if (to.meta.requiresAuth) {
    if (!store.token) {
      return { path: '/login', query: { redirect: to.fullPath } };
    }
    if (!store.user) {
      try {
        await store.fetchMe();
      } catch {
        store.logout();
        return { path: '/login', query: { redirect: to.fullPath } };
      }
    }
    if (to.meta.requiresAdmin && store.user?.role !== 'admin') {
      ElMessage.warning('无权限访问后台管理，仅管理员可进入');
      return { path: '/' };
    }
    if (!to.meta.requiresAdmin && store.user?.role === 'admin') {
      ElMessage.warning('管理员账号只能浏览前台，不能进行该操作');
      return { path: '/' };
    }
  }

  if ((to.path === '/login' || to.path === '/register') && store.token && store.user) {
    return { path: store.user.role === 'admin' ? '/admin/dashboard' : '/' };
  }
  return true;
});

router.afterEach((to) => {
  document.title = `${to.meta.title || ''} - 校园二手市场销售系统`;
});

export default router;
