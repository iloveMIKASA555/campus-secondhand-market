<template>
  <div class="home">
    <!-- 顶部搜索区 -->
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-text">
          <span class="hero-badge"><i class="badge-dot"></i>校园闲置 · 绿色循环 · 当面交易</span>
          <h1>让闲置流动起来<br /><em>让好物遇见新主人</em></h1>
          <p class="hero-desc">教材书籍、数码好物、代步工具、生活用品……同学之间当面交易，省钱、环保、更放心</p>
          <div class="hero-search">
            <el-input v-model="keyword" size="large" placeholder="搜索你想要的闲置好物，如：自行车、教材、耳机" clearable @keyup.enter="goSearch()">
              <template #prefix><el-icon><Search /></el-icon></template>
            </el-input>
            <el-button type="warning" size="large" class="search-btn" @click="goSearch()">
              <el-icon style="margin-right: 4px"><Search /></el-icon>搜索
            </el-button>
          </div>
          <div class="hot-words">
            <span>热门搜索：</span>
            <a v-for="w in hotWords" :key="w" @click="goSearch(w)">{{ w }}</a>
          </div>
        </div>
        <div class="hero-art hide-mobile" aria-hidden="true">
          <div v-for="(p, i) in heroPhotos" :key="p.id" class="art-card" :class="`a${i + 1}`">
            <img :src="fileUrl(p.cover)" :alt="p.title" />
            <small>{{ p.category_name }}</small>
          </div>
        </div>
      </div>
    </section>

    <!-- 轮播图 -->
    <section class="container carousel-wrap">
      <el-carousel :height="carouselHeight" :interval="4500" arrow="hover" indicator-position="inside" class="banner-carousel">
        <el-carousel-item v-for="b in home.banners" :key="b.id">
          <div class="banner-item" @click="openBanner(b)">
            <img :src="fileUrl(b.image)" :alt="b.title" />
            <div class="banner-overlay">
              <h3>{{ b.title }}</h3>
              <p v-if="b.subtitle">{{ b.subtitle }}</p>
              <span class="banner-btn">立即逛逛<el-icon><ArrowRight /></el-icon></span>
            </div>
          </div>
        </el-carousel-item>
      </el-carousel>
    </section>

    <!-- 平台数据 -->
    <section class="container">
      <div class="stats-strip card" v-reveal>
        <div class="stat-item">
          <div class="stat-icon"><el-icon :size="24"><Goods /></el-icon></div>
          <div>
            <strong><CountUp :value="home.stats.onSaleCount" /></strong>
            <span>件在售闲置</span>
          </div>
        </div>
        <div class="stat-item">
          <div class="stat-icon"><el-icon :size="24"><User /></el-icon></div>
          <div>
            <strong><CountUp :value="home.stats.userCount" /></strong>
            <span>位注册同学</span>
          </div>
        </div>
        <div class="stat-item">
          <div class="stat-icon"><el-icon :size="24"><CircleCheck /></el-icon></div>
          <div>
            <strong><CountUp :value="home.stats.completedCount" /></strong>
            <span>笔成功交易</span>
          </div>
        </div>
        <div class="stat-item stat-cta">
          <el-button type="primary" size="large" round @click="router.push('/publish')"><el-icon style="margin-right: 5px"><Plus /></el-icon>发布我的闲置</el-button>
        </div>
      </div>
    </section>

    <!-- 分类导航 -->
    <section class="container section">
      <SectionTitle title="闲置分类" subtitle="按分类快速找到心仪好物" to="/products" more-text="查看全部闲置" />
      <div class="category-grid" v-reveal>
        <router-link v-for="c in home.categories" :key="c.id" :to="{ path: '/products', query: { categoryId: c.id } }" class="category-item">
          <span class="category-icon"><CategoryIcon :name="c.icon" :size="26" /></span>
          <span class="category-name">{{ c.name }}</span>
          <span class="category-count">{{ c.product_count }} 件在售</span>
        </router-link>
      </div>
    </section>

    <!-- 热门闲置 -->
    <section class="container section">
      <SectionTitle title="热门闲置" subtitle="同学们都在看" :to="{ path: '/products', query: { sort: 'hot' } }" />
      <el-skeleton v-if="loading" :rows="5" animated />
      <div v-else-if="home.hot.length" class="product-grid">
        <div v-for="(p, i) in home.hot" :key="p.id" v-reveal="{ delay: (i % 4) * 80 }">
          <ProductCard :product="p" />
        </div>
      </div>
      <EmptyState v-else text="还没有在售的闲置，快来发布第一件吧" />
    </section>

    <!-- 视频介绍 + 交易流程 -->
    <section class="video-section">
      <div class="container video-inner">
        <div class="video-text" v-reveal>
          <span class="pill">校园短片</span>
          <h2>让闲置流动起来<br />四步完成一次校园交易</h2>
          <p>观看平台介绍短片，约一分半钟带你走完从发布闲置、搜索筛选到下单确认的完整流程；下方四步快速了解交易步骤。</p>
          <ol class="steps">
            <li><b>01</b><div><strong>发布闲置</strong><span>拍照上传，填写成色与价格</span></div></li>
            <li><b>02</b><div><strong>留言沟通</strong><span>留言提问，卖家在线回复</span></div></li>
            <li><b>03</b><div><strong>当面交易</strong><span>校内见面验货，安全可靠</span></div></li>
            <li><b>04</b><div><strong>确认完成</strong><span>买家确认收货，交易完成</span></div></li>
          </ol>
        </div>
        <div class="video-box" v-reveal="{ delay: 120 }">
          <video controls preload="metadata" poster="/video/poster.jpg" playsinline>
            <source src="/video/guide.mp4" type="video/mp4" />
            您的浏览器不支持 HTML5 视频播放。
          </video>
          <p class="video-caption">平台介绍短片（约 1 分 36 秒）· 画面取自系统实际界面，配音为合成旁白，仅用于课程演示</p>
        </div>
      </div>
    </section>

    <!-- 最新发布 -->
    <section class="container section">
      <SectionTitle title="最新发布" subtitle="新鲜好物抢先看" to="/products" />
      <el-skeleton v-if="loading" :rows="5" animated />
      <div v-else-if="home.latest.length" class="product-grid">
        <div v-for="(p, i) in home.latest" :key="p.id" v-reveal="{ delay: (i % 4) * 80 }">
          <ProductCard :product="p" />
        </div>
      </div>
      <EmptyState v-else text="暂无最新发布的闲置" />
    </section>

    <!-- 平台公告 -->
    <section class="container section">
      <SectionTitle title="平台公告" subtitle="交易前请先阅读" />
      <div class="notice-card card" v-reveal>
        <div v-for="n in home.notices" :key="n.id" class="notice-row">
          <el-tag type="success" effect="plain" round size="small">公告</el-tag>
          <div class="notice-main">
            <strong>{{ n.title }}</strong>
            <p>{{ n.content }}</p>
          </div>
          <span class="notice-time text-muted">{{ formatDate(n.created_at) }}</span>
        </div>
        <EmptyState v-if="!home.notices.length" text="暂无公告" />
      </div>
    </section>

    <!-- 底部号召 -->
    <section class="container">
      <div class="cta" v-reveal>
        <div>
          <h3>宿舍里是不是也有用不上的好物？</h3>
          <p>一键发布闲置，让它遇见真正需要的新主人，还能回血一笔生活费。</p>
        </div>
        <el-button type="warning" size="large" round @click="router.push('/publish')">立即发布闲置<el-icon style="margin-left: 4px"><ArrowRight /></el-icon></el-button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { getHome } from '../../api';
import { fileUrl } from '../../api/request';
import { formatDate } from '../../utils/format';
import ProductCard from '../../components/ProductCard.vue';
import SectionTitle from '../../components/SectionTitle.vue';
import EmptyState from '../../components/EmptyState.vue';
import CountUp from '../../components/CountUp.vue';
import CategoryIcon from '../../components/CategoryIcon.vue';

const router = useRouter();
const keyword = ref('');
const loading = ref(true);
const hotWords = ['自行车', '教材', '耳机', '考研', '台灯', '吉他'];
const carouselHeight = ref(window.innerWidth < 768 ? 170 : 340);

const home = reactive({
  banners: [],
  categories: [],
  hot: [],
  latest: [],
  notices: [],
  stats: { onSaleCount: 0, userCount: 0, completedCount: 0 }
});

/** 头图右侧的实拍商品照片拼贴：取首页热门商品的前 4 件 */
const heroPhotos = computed(() => home.hot.slice(0, 4));

function onResize() {
  carouselHeight.value = window.innerWidth < 768 ? 170 : 340;
}

function goSearch(word) {
  const kw = typeof word === 'string' ? word : keyword.value.trim();
  router.push({ path: '/products', query: kw ? { keyword: kw } : {} });
}

function openBanner(b) {
  if (b.product_id) router.push(`/products/${b.product_id}`);
  else router.push('/products');
}

onMounted(async () => {
  window.addEventListener('resize', onResize);
  try {
    const data = await getHome();
    Object.assign(home, data);
  } catch {
    /* 错误提示由拦截器处理 */
  } finally {
    loading.value = false;
  }
});
onBeforeUnmount(() => window.removeEventListener('resize', onResize));
</script>

<style scoped>
/* ---------- Hero ---------- */
.hero {
  background: radial-gradient(circle at 85% 20%, rgba(94, 234, 212, 0.28), transparent 40%),
    radial-gradient(circle at 10% 90%, rgba(255, 138, 61, 0.18), transparent 45%),
    linear-gradient(135deg, #0b4f46 0%, #0f766e 45%, #16a085 100%);
  color: #fff;
  padding: 56px 0 72px;
}
.hero-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
}
.hero-text {
  max-width: 640px;
}
.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 14px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 13px;
  margin-bottom: 18px;
}
.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #5eead4;
  box-shadow: 0 0 0 3px rgba(94, 234, 212, 0.25);
}
.hero h1 {
  color: #fff;
  font-size: 44px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: 1px;
}
.hero h1 em {
  font-style: normal;
  color: #ffd9b8;
}
.hero-desc {
  margin-top: 14px;
  font-size: 15px;
  color: rgba(255, 255, 255, 0.85);
}
.hero-search {
  display: flex;
  gap: 10px;
  margin-top: 26px;
}
.hero-search :deep(.el-input__wrapper) {
  border-radius: 12px;
  padding: 4px 14px;
  box-shadow: none;
}
.hero-search .search-btn {
  border-radius: 12px;
  padding: 0 26px;
  font-weight: 600;
}
.hot-words {
  margin-top: 14px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.75);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.hot-words a {
  cursor: pointer;
  padding: 2px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  transition: background 0.2s;
}
.hot-words a:hover {
  background: rgba(255, 255, 255, 0.28);
}
.hero-art {
  position: relative;
  width: 380px;
  height: 290px;
  flex-shrink: 0;
}
.art-card {
  position: absolute;
  width: 156px;
  padding: 6px 6px 5px;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 18px 36px rgba(3, 30, 26, 0.28);
  transition: transform 0.3s ease;
}
.art-card img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 9px;
  display: block;
  background: #dfe9e7;
}
.art-card small {
  display: block;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: #0f766e;
  padding-top: 4px;
  line-height: 1.4;
}
.art-card:hover {
  z-index: 2;
  transform: scale(1.04) rotate(0deg);
}
.art-card.a1 {
  top: 0;
  left: 8px;
  transform: rotate(-5deg);
}
.art-card.a2 {
  top: 24px;
  right: 0;
  transform: rotate(4deg);
}
.art-card.a3 {
  bottom: 0;
  left: 0;
  transform: rotate(3deg);
}
.art-card.a4 {
  bottom: 6px;
  right: 26px;
  transform: rotate(-3deg);
}

/* ---------- 轮播 ---------- */
.carousel-wrap {
  margin-top: -36px;
  position: relative;
  z-index: 5;
}
.banner-carousel {
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.16);
}
.banner-item {
  position: relative;
  width: 100%;
  height: 100%;
  cursor: pointer;
  overflow: hidden;
}
.banner-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 6s ease;
}
.banner-item:hover img {
  transform: scale(1.04);
}
.banner-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding-left: 56px;
  background: linear-gradient(90deg, rgba(6, 32, 28, 0.84) 0%, rgba(6, 32, 28, 0.58) 36%, rgba(6, 32, 28, 0.05) 68%);
  color: #fff;
}
.banner-overlay h3 {
  color: #fff;
  font-size: 36px;
  font-weight: 800;
  letter-spacing: 1px;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
}
.banner-overlay p {
  margin-top: 10px;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
  max-width: 460px;
  line-height: 1.6;
}
.banner-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 20px;
  padding: 8px 20px;
  border-radius: 22px;
  background: #fff;
  color: #0f7d68;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  transition: transform 0.2s;
}
.banner-item:hover .banner-btn {
  transform: translateX(3px);
}

/* ---------- 数据条 ---------- */
.stats-strip {
  margin-top: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 28px;
  flex-wrap: wrap;
}
.stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
}
.stat-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--c-primary-light);
  color: var(--c-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}
.stat-item strong {
  display: block;
  font-size: 26px;
  line-height: 1.1;
  color: var(--c-title);
}
.stat-item span {
  font-size: 13px;
  color: var(--c-muted);
}
.stat-cta {
  margin-left: auto;
}

/* ---------- 分类 ---------- */
.category-grid {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 14px;
}
.category-item {
  background: #fff;
  border-radius: var(--radius);
  padding: 18px 8px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  box-shadow: var(--shadow);
  transition: all 0.22s ease;
  border: 1px solid transparent;
}
.category-item:hover {
  transform: translateY(-4px);
  border-color: #b0e0d5;
  box-shadow: var(--shadow-hover);
}
.category-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: linear-gradient(135deg, #e8f6f3, #d3efe8);
  color: var(--c-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  margin-bottom: 4px;
}
.category-name {
  font-weight: 600;
  color: var(--c-title);
}
.category-count {
  font-size: 12px;
  color: var(--c-muted);
}

/* ---------- 视频区 ---------- */
.video-section {
  background: linear-gradient(180deg, #0f2b27, #123a34);
  color: #cfe3df;
  padding: 56px 0;
  margin: 20px 0;
}
.video-inner {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 44px;
  align-items: center;
}
.pill {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 14px;
  background: rgba(94, 234, 212, 0.14);
  color: #5eead4;
  font-size: 13px;
  margin-bottom: 12px;
}
.video-text h2 {
  color: #fff;
  font-size: 30px;
  line-height: 1.3;
}
.video-text > p {
  margin-top: 10px;
  color: #a9c6c1;
  font-size: 14px;
}
.steps {
  margin-top: 22px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.steps li {
  display: flex;
  gap: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 12px;
}
.steps b {
  color: #5eead4;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
}
.steps strong {
  display: block;
  color: #fff;
  font-size: 14px;
}
.steps span {
  font-size: 12px;
  color: #9bb8b3;
}
.video-box video {
  width: 100%;
  border-radius: 16px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.35);
  background: #000;
  aspect-ratio: 16 / 9;
  display: block;
}
.video-caption {
  margin-top: 8px;
  font-size: 12px;
  color: #8fb3ad;
  text-align: center;
}

/* ---------- 公告 ---------- */
.notice-card {
  padding: 6px 22px;
}
.notice-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px dashed var(--c-border);
}
.notice-row:last-child {
  border-bottom: none;
}
.notice-main {
  flex: 1;
  min-width: 0;
}
.notice-main strong {
  color: var(--c-title);
  font-size: 14.5px;
}
.notice-main p {
  font-size: 13px;
  color: var(--c-muted);
  margin-top: 2px;
}
.notice-time {
  font-size: 12px;
  flex-shrink: 0;
  padding-top: 2px;
}

/* ---------- CTA ---------- */
.cta {
  background: linear-gradient(120deg, #16a085, #0e8c74 55%, #0f766e);
  border-radius: 18px;
  padding: 34px 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  color: #fff;
  flex-wrap: wrap;
}
.cta h3 {
  color: #fff;
  font-size: 22px;
}
.cta p {
  color: rgba(255, 255, 255, 0.85);
  margin-top: 4px;
  font-size: 14px;
}

/* ---------- 响应式 ---------- */
@media (max-width: 1024px) {
  .category-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .hero h1 {
    font-size: 36px;
  }
}
@media (max-width: 900px) {
  .video-inner {
    grid-template-columns: 1fr;
    gap: 26px;
  }
}
@media (max-width: 768px) {
  .hero {
    padding: 34px 0 60px;
  }
  .hero h1 {
    font-size: 28px;
  }
  .hero-desc {
    font-size: 14px;
  }
  .hero-search {
    flex-direction: column;
  }
  .stats-strip {
    padding: 16px;
    gap: 14px;
    justify-content: space-between;
  }
  .stat-item strong {
    font-size: 21px;
  }
  .stat-cta {
    margin-left: 0;
    width: 100%;
  }
  .stat-cta .el-button {
    width: 100%;
  }
  .category-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  .category-item {
    padding: 12px 4px 10px;
  }
  .category-icon {
    width: 42px;
    height: 42px;
    font-size: 22px;
  }
  .category-name {
    font-size: 13px;
  }
  .steps {
    grid-template-columns: 1fr;
  }
  .banner-overlay {
    padding-left: 18px;
  }
  .banner-overlay h3 {
    font-size: 19px;
  }
  .banner-overlay p {
    font-size: 12px;
    margin-top: 4px;
    max-width: 230px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .banner-btn {
    margin-top: 10px;
    padding: 5px 14px;
    font-size: 12px;
  }
  .video-text h2 {
    font-size: 24px;
  }
  .notice-card {
    padding: 4px 14px;
  }
  .notice-time {
    display: none;
  }
  .cta {
    padding: 24px 20px;
  }
  .cta h3 {
    font-size: 18px;
  }
}
</style>
