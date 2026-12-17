import request from './request';

/* ---------------- 认证 ---------------- */
export const getCaptcha = () => request.get('/auth/captcha');
export const register = (data) => request.post('/auth/register', data);
export const login = (data) => request.post('/auth/login', data);
export const getMe = () => request.get('/auth/me');
export const updateProfile = (data) => request.put('/auth/profile', data);
export const updatePassword = (data) => request.put('/auth/password', data);

/* ---------------- 首页 / 分类 ---------------- */
export const getHome = () => request.get('/home');
export const getCategories = () => request.get('/categories');

/* ---------------- 商品 ---------------- */
export const getProducts = (params) => request.get('/products', { params });
export const getProduct = (id) => request.get(`/products/${id}`);
export const getMyProducts = (params) => request.get('/products/mine', { params });
export const createProduct = (data) => request.post('/products', data);
export const updateProduct = (id, data) => request.put(`/products/${id}`, data);
export const updateProductStatus = (id, status) => request.put(`/products/${id}/status`, { status });
export const deleteProduct = (id) => request.delete(`/products/${id}`);

/* ---------------- 收藏 ---------------- */
export const getFavorites = () => request.get('/favorites');
export const addFavorite = (productId) => request.post(`/favorites/${productId}`);
export const removeFavorite = (productId) => request.delete(`/favorites/${productId}`);

/* ---------------- 留言 ---------------- */
export const getComments = (productId) => request.get(`/products/${productId}/comments`);
export const addComment = (productId, data) => request.post(`/products/${productId}/comments`, data);
export const deleteComment = (id) => request.delete(`/comments/${id}`);

/* ---------------- 订单 ---------------- */
export const createOrder = (data) => request.post('/orders', data);
export const getOrders = (params) => request.get('/orders', { params });
export const confirmOrder = (id) => request.put(`/orders/${id}/confirm`);
export const completeOrder = (id) => request.put(`/orders/${id}/complete`);
export const cancelOrder = (id, reason) => request.put(`/orders/${id}/cancel`, { reason });

/* ---------------- 消息 ---------------- */
export const getMessages = (params) => request.get('/messages', { params });
export const readMessage = (id) => request.put(`/messages/${id}/read`);
export const readAllMessages = () => request.put('/messages/read-all');

/* ---------------- 上传 ---------------- */
export const uploadImage = (file) => {
  const form = new FormData();
  form.append('file', file);
  return request.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
};

/* ---------------- 管理后台 ---------------- */
export const getStats = () => request.get('/admin/stats');
export const getAdminUsers = (params) => request.get('/admin/users', { params });
export const setUserStatus = (id, status) => request.put(`/admin/users/${id}/status`, { status });
export const getAdminProducts = (params) => request.get('/admin/products', { params });
export const violationProduct = (id) => request.put(`/admin/products/${id}/violation`);
export const restoreProduct = (id) => request.put(`/admin/products/${id}/restore`);
export const deleteAdminProduct = (id) => request.delete(`/admin/products/${id}`);
export const addCategory = (data) => request.post('/admin/categories', data);
export const updateCategory = (id, data) => request.put(`/admin/categories/${id}`, data);
export const deleteCategory = (id) => request.delete(`/admin/categories/${id}`);
export const getAdminOrders = (params) => request.get('/admin/orders', { params });
export const cancelAdminOrder = (id, reason) => request.put(`/admin/orders/${id}/cancel`, { reason });
export const getNotices = () => request.get('/admin/notices');
export const addNotice = (data) => request.post('/admin/notices', data);
export const updateNotice = (id, data) => request.put(`/admin/notices/${id}`, data);
export const deleteNotice = (id) => request.delete(`/admin/notices/${id}`);
export const getBanners = () => request.get('/admin/banners');
export const addBanner = (data) => request.post('/admin/banners', data);
export const updateBanner = (id, data) => request.put(`/admin/banners/${id}`, data);
export const deleteBanner = (id) => request.delete(`/admin/banners/${id}`);
