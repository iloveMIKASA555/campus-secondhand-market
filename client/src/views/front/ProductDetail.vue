<template>
  <div class="page detail-page">
    <div class="container" v-loading="loading">
      <template v-if="product">
        <el-breadcrumb separator="/" class="crumb">
          <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
          <el-breadcrumb-item :to="{ path: '/products' }">全部闲置</el-breadcrumb-item>
          <el-breadcrumb-item :to="{ path: '/products', query: { categoryId: product.category_id } }">{{ product.category_name }}</el-breadcrumb-item>
          <el-breadcrumb-item>{{ product.title }}</el-breadcrumb-item>
        </el-breadcrumb>

        <div class="detail-main card">
          <div class="gallery">
            <div class="gallery-main">
              <img :src="fileUrl(currentImage)" :alt="product.title" @click="viewerVisible = true" />
              <span v-if="imageUrls.length > 1" class="gallery-counter">{{ activeIndex + 1 }} / {{ imageUrls.length }}</span>
              <template v-if="imageUrls.length > 1">
                <button class="gallery-arrow left" @click="prevImage"><el-icon><ArrowLeft /></el-icon></button>
                <button class="gallery-arrow right" @click="nextImage"><el-icon><ArrowRight /></el-icon></button>
              </template>
            </div>
            <div v-if="imageUrls.length > 1" class="gallery-thumbs">
              <div v-for="(img, i) in imageUrls" :key="img + i" class="gallery-thumb" :class="{ active: i === activeIndex }" @click="activeIndex = i">
                <img :src="img" :alt="`${product.title} 图${i + 1}`" />
              </div>
            </div>
          </div>

          <div class="info">
            <el-alert v-if="product.status !== 'on_sale'" :type="statusAlert.type" :title="statusAlert.title" :closable="false" show-icon class="status-alert" />

            <h1 class="title">{{ product.title }}</h1>

            <div class="price-box">
              <span class="price-now price">{{ formatPrice(product.price) }}</span>
              <span v-if="product.original_price > product.price" class="price-origin">{{ formatPrice(product.original_price) }}</span>
              <el-tag v-if="discountText" type="warning" effect="light" round size="small">{{ discountText }}</el-tag>
            </div>

            <div class="tags">
              <el-tag effect="plain" round>成色：{{ product.condition }}</el-tag>
              <el-tag type="info" effect="plain" round>{{ product.category_name }}</el-tag>
              <span class="meta"><el-icon><View /></el-icon>{{ product.views }} 次浏览</span>
              <span class="meta"><el-icon><Clock /></el-icon>{{ timeAgo(product.created_at) }}发布</span>
            </div>

            <ul class="info-list">
              <li><span class="label">交易地点</span><span>{{ product.trade_location || '校内面议' }}</span></li>
              <li>
                <span class="label">联系方式</span>
                <span v-if="userStore.isLogin">{{ product.contact || '下单后与卖家沟通' }}</span>
                <span v-else class="text-muted">登录后查看</span>
              </li>
              <li><span class="label">发布时间</span><span>{{ formatDateTime(product.created_at) }}</span></li>
            </ul>

            <div class="actions">
              <el-button size="large" :type="favorited ? 'warning' : 'default'" plain round class="fav-btn" :disabled="userStore.isAdmin" @click="toggleFavorite">
                <el-icon style="margin-right: 4px"><StarFilled v-if="favorited" /><Star v-else /></el-icon>
                {{ favorited ? '已收藏' : '收藏' }}
              </el-button>
              <el-button v-if="isOwner" type="primary" size="large" round @click="router.push(`/publish?id=${product.id}`)">
                <el-icon style="margin-right: 4px"><Edit /></el-icon>编辑商品
              </el-button>
              <el-button v-else-if="userStore.isAdmin" type="warning" size="large" round class="buy-btn" disabled>
                <el-icon style="margin-right: 4px"><ShoppingCart /></el-icon>管理员不可购买
              </el-button>
              <el-button v-else type="warning" size="large" round class="buy-btn" :disabled="product.status !== 'on_sale'" @click="openBuy">
                <el-icon style="margin-right: 4px"><ShoppingCart /></el-icon>
                {{ product.status === 'on_sale' ? '立即购买' : productStatusLabel(product.status) }}
              </el-button>
            </div>
            <p v-if="isOwner" class="own-tip text-muted">这是你发布的商品，可在「个人中心 - 我的发布」中管理上下架</p>
            <p v-else-if="userStore.isAdmin" class="own-tip text-muted">管理员账号只能浏览前台，不能进行购买、收藏、留言等操作</p>
            <p v-else-if="product.status !== 'on_sale'" class="own-tip text-muted">{{ statusAlert.title }}</p>

            <div class="seller-card">
              <el-avatar :size="48" :src="fileUrl(seller.avatar)">{{ seller.nickname?.slice(0, 1) }}</el-avatar>
              <div class="seller-info">
                <strong>{{ seller.nickname }} <el-tag size="small" type="success" effect="light" round>卖家</el-tag></strong>
                <span class="text-muted">{{ formatDate(seller.joined_at) }} 加入 · 在售 {{ seller.on_sale_count }} 件</span>
              </div>
            </div>

            <el-alert type="warning" :closable="false" show-icon class="safe-tip" title="交易安全提示：请在校内公共场所当面验货交易，切勿向陌生人提前转账。" />
          </div>
        </div>

        <div class="card block" v-reveal>
          <h3 class="block-title">商品描述</h3>
          <p class="desc-text">{{ product.description }}</p>
        </div>

        <div class="card block" v-reveal>
          <h3 class="block-title">留言问答 <small class="text-muted">（{{ comments.length }}）</small></h3>

          <div v-if="userStore.isLogin && !userStore.isAdmin" class="comment-form">
            <el-avatar :size="36" :src="fileUrl(userStore.user?.avatar)">{{ userStore.user?.nickname?.slice(0, 1) }}</el-avatar>
            <div class="comment-form-main">
              <el-input v-model="newComment" type="textarea" :rows="2" maxlength="300" show-word-limit placeholder="对这件商品有什么想问的？留言告诉卖家吧～" />
              <div class="form-btns">
                <el-button type="primary" round :loading="posting" @click="submitComment(null)">发表留言</el-button>
              </div>
            </div>
          </div>
          <div v-else-if="userStore.isAdmin" class="login-tip">
            <span>管理员账号只能浏览前台，不能发表留言</span>
          </div>
          <div v-else class="login-tip">
            <span>登录后即可向卖家提问、回复留言</span>
            <el-button type="primary" round size="small" @click="goLogin">去登录</el-button>
          </div>

          <div v-if="comments.length" class="comment-list">
            <div v-for="c in topComments" :key="c.id" class="comment-item">
              <el-avatar :size="36" :src="fileUrl(c.avatar)">{{ c.nickname?.slice(0, 1) }}</el-avatar>
              <div class="comment-body">
                <div class="comment-head">
                  <strong>{{ c.nickname }}</strong>
                  <el-tag v-if="c.is_seller" size="small" type="success" effect="light" round>卖家</el-tag>
                  <el-tag v-if="userStore.user?.id === c.user_id" size="small" type="info" effect="plain" round>我</el-tag>
                  <span class="text-muted time">{{ timeAgo(c.created_at) }}</span>
                </div>
                <p class="comment-content">{{ c.content }}</p>
                <div class="comment-actions">
                  <el-button v-if="userStore.isLogin && !userStore.isAdmin" text size="small" type="primary" @click="startReply(c.id)">{{ replyingId === c.id ? '取消回复' : '回复' }}</el-button>
                  <el-button v-if="canDelete(c)" text size="small" type="danger" @click="removeComment(c)">删除</el-button>
                </div>

                <div v-if="repliesOf(c.id).length" class="reply-list">
                  <div v-for="r in repliesOf(c.id)" :key="r.id" class="reply-item">
                    <el-avatar :size="26" :src="fileUrl(r.avatar)">{{ r.nickname?.slice(0, 1) }}</el-avatar>
                    <div class="reply-body">
                      <div class="comment-head">
                        <strong>{{ r.nickname }}</strong>
                        <el-tag v-if="r.is_seller" size="small" type="success" effect="light" round>卖家</el-tag>
                        <span class="text-muted">回复 {{ c.nickname }}</span>
                        <span class="text-muted time">{{ timeAgo(r.created_at) }}</span>
                      </div>
                      <p class="comment-content">{{ r.content }}</p>
                      <div class="comment-actions">
                        <el-button v-if="userStore.isLogin && !userStore.isAdmin" text size="small" type="primary" @click="startReply(r.id, c.id)">{{ replyingId === r.id ? '取消回复' : '回复' }}</el-button>
                        <el-button v-if="canDelete(r)" text size="small" type="danger" @click="removeComment(r)">删除</el-button>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-if="replyingId === c.id || replyingToParent === c.id" class="reply-form">
                  <el-input v-model="replyContent" :placeholder="`回复 ${c.nickname}：`" maxlength="300" @keyup.enter="submitReply(c.id)" />
                  <el-button type="primary" :loading="posting" @click="submitReply(c.id)">回复</el-button>
                  <el-button @click="cancelReply">取消</el-button>
                </div>
              </div>
            </div>
          </div>
          <EmptyState v-else icon="ChatDotRound" text="还没有留言，来问第一个问题吧" />
        </div>

        <div v-if="related.length" class="block" v-reveal>
          <SectionTitle title="相关推荐" subtitle="同类闲置好物" :to="{ path: '/products', query: { categoryId: product.category_id } }" />
          <div class="product-grid">
            <ProductCard v-for="p in related" :key="p.id" :product="p" />
          </div>
        </div>

        <el-image-viewer v-if="viewerVisible" :url-list="imageUrls" :initial-index="activeIndex" teleported @close="viewerVisible = false" />
      </template>

      <EmptyState v-else-if="!loading" icon="Warning" text="商品不存在或已被删除">
        <el-button type="primary" round @click="router.push('/products')">去逛逛其他闲置</el-button>
      </EmptyState>
    </div>

    <el-dialog v-model="buyVisible" title="确认下单" width="480px" :close-on-click-modal="false" class="buy-dialog">
      <div v-if="product" class="buy-product">
        <img :src="fileUrl(product.cover)" :alt="product.title" />
        <div>
          <strong class="ellipsis-2">{{ product.title }}</strong>
          <p class="price">{{ formatPrice(product.price) }}</p>
        </div>
      </div>
      <el-form label-position="top">
        <el-form-item label="交易方式">
          <el-radio-group v-model="orderForm.tradeType">
            <el-radio-button value="meet">当面交易</el-radio-button>
            <el-radio-button value="pickup">校内自提</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="给卖家留言（选填）">
          <el-input v-model="orderForm.remark" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="如：周六下午方便在校门口交易吗？" />
        </el-form-item>
      </el-form>
      <el-alert type="info" :closable="false" show-icon title="下单后商品将为你锁定，等待卖家确认。请在校内当面验货后再确认完成，切勿提前转账。" />
      <template #footer>
        <el-button @click="buyVisible = false">再想想</el-button>
        <el-button type="primary" :loading="ordering" @click="submitOrder">确认下单</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { useUserStore } from '../../stores/user';
import {
  formatPrice,
  formatDate,
  formatDateTime,
  timeAgo,
  productStatusLabel
} from '../../utils/format';
import ProductCard from '../../components/ProductCard.vue';
import SectionTitle from '../../components/SectionTitle.vue';
import EmptyState from '../../components/EmptyState.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const loading = ref(true);
const product = ref(null);
const seller = ref({});
const related = ref([]);
const favorited = ref(false);
const activeIndex = ref(0);
const viewerVisible = ref(false);

const comments = ref([]);
const newComment = ref('');
const replyContent = ref('');
const replyingId = ref(null);
const replyingToParent = ref(null);
const posting = ref(false);

const buyVisible = ref(false);
const ordering = ref(false);
const orderForm = reactive({ tradeType: 'meet', remark: '' });

const isOwner = computed(() => userStore.user && product.value && userStore.user.id === product.value.seller_id);
const imageUrls = computed(() => {
  const imgs = product.value?.images?.length ? product.value.images : product.value?.cover ? [product.value.cover] : [];
  const list = imgs.map(fileUrl);
  return list.length ? list : [''];
});
const currentImage = computed(() => imageUrls.value[activeIndex.value] || '');
const discountText = computed(() => {
  const p = product.value;
  if (!p || !(p.original_price > p.price)) return '';
  const zhe = ((p.price / p.original_price) * 10).toFixed(1);
  return `比原价省 ${formatPrice(p.original_price - p.price)} · ${Number(zhe)} 折`;
});
const statusAlert = computed(() => {
  const s = product.value?.status;
  if (s === 'locked') return { type: 'warning', title: '该商品正在交易中，若交易取消会重新上架' };
  if (s === 'sold') return { type: 'info', title: '该商品已售出，看看其他同类好物吧' };
  if (s === 'off_shelf') return { type: 'info', title: '该商品已下架，暂不可购买' };
  if (s === 'violation') return { type: 'error', title: '该商品因违规已被平台下架' };
  return { type: 'info', title: '' };
});

const topComments = computed(() => comments.value.filter((c) => !c.parent_id));
function repliesOf(id) {
  return comments.value.filter((c) => c.parent_id === id);
}
function canDelete(c) {
  if (!userStore.user || userStore.user.role === 'admin') return false;
  return userStore.user.id === c.user_id || userStore.user.id === product.value?.seller_id || userStore.user.role === 'admin';
}

function prevImage() {
  activeIndex.value = (activeIndex.value - 1 + imageUrls.value.length) % imageUrls.value.length;
}
function nextImage() {
  activeIndex.value = (activeIndex.value + 1) % imageUrls.value.length;
}

function goLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } });
}

async function loadDetail(id) {
  loading.value = true;
  product.value = null;
  try {
    const data = await api.getProduct(id);
    product.value = data.product;
    seller.value = data.seller;
    favorited.value = data.favorited;
    related.value = data.related;
    activeIndex.value = 0;
    document.title = `${data.product.title} - 校园二手市场销售系统`;
    await loadComments(id);
  } catch {
    product.value = null;
  } finally {
    loading.value = false;
  }
}

async function loadComments(id) {
  try {
    comments.value = await api.getComments(id);
  } catch {
    comments.value = [];
  }
}

async function toggleFavorite() {
  if (!userStore.isLogin) return goLogin();
  if (userStore.isAdmin) return ElMessage.warning('管理员账号只能浏览前台，不能进行此操作');
  try {
    if (favorited.value) {
      await api.removeFavorite(product.value.id);
      favorited.value = false;
    } else {
      await api.addFavorite(product.value.id);
      favorited.value = true;
    }
  } catch {
  }
}

function openBuy() {
  if (!userStore.isLogin) return goLogin();
  if (userStore.isAdmin) return ElMessage.warning('管理员账号不能购买商品');
  orderForm.tradeType = 'meet';
  orderForm.remark = '';
  buyVisible.value = true;
}

async function submitOrder() {
  ordering.value = true;
  try {
    await api.createOrder({ productId: product.value.id, tradeType: orderForm.tradeType, remark: orderForm.remark });
    ElMessage.success('下单成功，等待卖家确认');
    buyVisible.value = false;
    router.push({ path: '/user/orders', query: { type: 'buy' } });
  } catch {
    // 可能商品已被他人下单，刷新详情
    loadDetail(product.value.id);
  } finally {
    ordering.value = false;
  }
}

async function submitComment(parentId) {
  if (userStore.isAdmin) return ElMessage.warning('管理员账号只能浏览前台，不能进行此操作');
  const content = newComment.value.trim();
  if (!content) return ElMessage.warning('请先输入留言内容');
  if (!userStore.isLogin) return goLogin();
  posting.value = true;
  try {
    await api.addComment(product.value.id, { content });
    newComment.value = '';
    ElMessage.success(parentId ? '回复成功' : '留言成功');
    await loadComments(product.value.id);
  } catch {
  } finally {
    posting.value = false;
  }
}

function startReply(replyId, topId) {
  const top = topId || replyId; // 所有回复都挂在顶层留言下
  if (replyingId.value === replyId) return cancelReply();
  replyingId.value = replyId;
  replyingToParent.value = top;
  replyContent.value = '';
}

function cancelReply() {
  replyingId.value = null;
  replyingToParent.value = null;
  replyContent.value = '';
}

async function submitReply(topId) {
  if (userStore.isAdmin) return ElMessage.warning('管理员账号只能浏览前台，不能进行此操作');
  const content = replyContent.value.trim();
  if (!content) return ElMessage.warning('请先输入回复内容');
  posting.value = true;
  try {
    await api.addComment(product.value.id, { content, parentId: topId });
    cancelReply();
    ElMessage.success('回复成功');
    await loadComments(product.value.id);
  } catch {
  } finally {
    posting.value = false;
  }
}

async function removeComment(c) {
  if (userStore.isAdmin) return ElMessage.warning('管理员账号只能浏览前台，不能进行此操作');
  try {
    await ElMessageBox.confirm('确定删除这条留言吗？其下的回复也会一并删除。', '删除留言', { type: 'warning' });
  } catch {
    return;
  }
  try {
    await api.deleteComment(c.id);
    ElMessage.success('已删除');
    await loadComments(product.value.id);
  } catch {
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (id && route.name === 'product-detail') loadDetail(id);
  }
);

onMounted(() => {
  if (route.params.id) loadDetail(route.params.id);
});
onBeforeUnmount(() => {
  document.title = '校园二手市场销售系统';
});
</script>

<style scoped>
.crumb {
  margin-bottom: 16px;
}
.detail-main {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 32px;
  padding: 24px;
}
.gallery-main {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  background: #eef2f1;
  aspect-ratio: 4 / 3;
  cursor: zoom-in;
}
.gallery-main img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.gallery-counter {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 2px 10px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.6);
  color: #fff;
  font-size: 12px;
}
.gallery-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.85);
  color: var(--c-title);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: background 0.2s;
}
.gallery-arrow:hover {
  background: #fff;
  color: var(--c-primary);
}
.gallery-arrow.left {
  left: 10px;
}
.gallery-arrow.right {
  right: 10px;
}
.gallery-thumbs {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}
.gallery-thumb {
  width: 76px;
  height: 58px;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid transparent;
  cursor: pointer;
  opacity: 0.75;
  transition: all 0.2s;
}
.gallery-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.gallery-thumb.active,
.gallery-thumb:hover {
  border-color: var(--c-primary);
  opacity: 1;
}

.status-alert {
  margin-bottom: 12px;
}
.title {
  font-size: 24px;
  line-height: 1.35;
  margin-bottom: 14px;
}
.price-box {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px 16px;
  border-radius: 12px;
  background: linear-gradient(90deg, #fff3ea, #fffaf6);
  margin-bottom: 14px;
}
.price-now {
  font-size: 32px;
  line-height: 1;
}
.price-origin {
  color: #9ca3af;
  text-decoration: line-through;
  font-size: 14px;
}
.tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.meta {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12.5px;
  color: var(--c-muted);
}
.info-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0;
  border-top: 1px dashed var(--c-border);
  border-bottom: 1px dashed var(--c-border);
  margin-bottom: 16px;
  font-size: 13.5px;
}
.info-list li {
  display: flex;
  gap: 12px;
}
.info-list .label {
  width: 64px;
  color: var(--c-muted);
  flex-shrink: 0;
}
.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}
.actions .el-button {
  margin-left: 0;
}
.fav-btn {
  min-width: 104px;
}
.buy-btn {
  flex: 1;
  min-width: 160px;
  font-size: 16px;
  font-weight: 700;
  min-height: 44px;
}
.own-tip {
  font-size: 12.5px;
  margin-top: 8px;
}
.seller-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f8fafb;
  margin-top: 16px;
}
.seller-info strong {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--c-title);
}
.seller-info span {
  font-size: 12.5px;
}
.safe-tip {
  margin-top: 14px;
}

.block {
  margin-top: 18px;
}
.block-title {
  font-size: 18px;
  margin-bottom: 14px;
  padding-left: 12px;
  border-left: 4px solid var(--c-primary);
  line-height: 1.3;
}
.desc-text {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 15px;
  line-height: 1.9;
  color: var(--c-text);
}

.comment-form {
  display: flex;
  gap: 12px;
  margin-bottom: 18px;
}
.comment-form-main {
  flex: 1;
}
.form-btns {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
.login-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 10px;
  background: var(--c-primary-light);
  color: var(--c-primary-dark);
  margin-bottom: 16px;
  font-size: 13.5px;
  flex-wrap: wrap;
}
.comment-list {
  display: flex;
  flex-direction: column;
}
.comment-item {
  display: flex;
  gap: 12px;
  padding: 16px 0;
  border-top: 1px solid #f0f2f4;
}
.comment-body {
  flex: 1;
  min-width: 0;
}
.comment-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13.5px;
}
.comment-head strong {
  color: var(--c-title);
}
.comment-head .time {
  font-size: 12px;
  margin-left: 4px;
}
.comment-content {
  margin-top: 4px;
  font-size: 14px;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--c-text);
}
.comment-actions {
  margin-top: 2px;
}
.comment-actions .el-button {
  padding: 2px 4px;
  height: auto;
}
.reply-list {
  margin-top: 8px;
  background: #f7f9fa;
  border-radius: 10px;
  padding: 4px 12px;
}
.reply-item {
  display: flex;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px dashed #e8ecee;
}
.reply-item:last-child {
  border-bottom: none;
}
.reply-body {
  flex: 1;
  min-width: 0;
}
.reply-form {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}
.reply-form .el-input {
  flex: 1;
  min-width: 180px;
}

.buy-product {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px;
  border-radius: 10px;
  background: #f8fafb;
  margin-bottom: 16px;
}
.buy-product img {
  width: 76px;
  height: 60px;
  object-fit: cover;
  border-radius: 8px;
  flex-shrink: 0;
}
.buy-product strong {
  color: var(--c-title);
}
.buy-product .price {
  font-size: 18px;
  margin-top: 2px;
}

@media (max-width: 900px) {
  .detail-main {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 16px;
  }
}
@media (max-width: 768px) {
  .title {
    font-size: 20px;
  }
  .price-now {
    font-size: 26px;
  }
  .gallery-thumb {
    width: 60px;
    height: 46px;
  }
}
</style>
