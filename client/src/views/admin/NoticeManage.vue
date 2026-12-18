<template>
  <div class="card manage-page">
    <div class="page-head">
      <div>
        <h2>公告与轮播管理</h2>
        <p class="text-muted">公告展示在首页「平台公告」；轮播图展示在首页顶部轮播位，可关联商品作为跳转目标</p>
      </div>
    </div>

    <el-tabs v-model="tab">
      <!-- 公告 -->
      <el-tab-pane label="平台公告" name="notices">
        <div class="pane-toolbar">
          <el-button type="primary" round @click="openNotice()"><el-icon style="margin-right: 4px"><Plus /></el-icon>发布公告</el-button>
        </div>
        <el-table :data="notices" v-loading="loadingNotices" stripe>
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="title" label="标题" min-width="160" />
          <el-table-column prop="content" label="内容" min-width="320" show-overflow-tooltip />
          <el-table-column label="发布时间" width="130">
            <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="160" align="center">
            <template #default="{ row }">
              <el-button size="small" type="primary" plain round @click="openNotice(row)">编辑</el-button>
              <el-button size="small" type="danger" plain round @click="removeNotice(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 轮播图 -->
      <el-tab-pane label="首页轮播图" name="banners">
        <div class="pane-toolbar">
          <el-button type="primary" round @click="openBanner()"><el-icon style="margin-right: 4px"><Plus /></el-icon>添加轮播图</el-button>
        </div>
        <el-table :data="banners" v-loading="loadingBanners" stripe>
          <el-table-column label="图片" width="150">
            <template #default="{ row }"><img :src="fileUrl(row.image)" :alt="row.title" class="banner-img" /></template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="150" />
          <el-table-column prop="subtitle" label="副标题" min-width="200" show-overflow-tooltip />
          <el-table-column label="关联商品" min-width="150">
            <template #default="{ row }">
              <span v-if="row.product_id">商品 ID：{{ row.product_id }}</span>
              <span v-else class="text-muted">未关联（点击跳转全部闲置）</span>
            </template>
          </el-table-column>
          <el-table-column prop="sort" label="排序" width="80" align="center" />
          <el-table-column label="操作" width="160" align="center">
            <template #default="{ row }">
              <el-button size="small" type="primary" plain round @click="openBanner(row)">编辑</el-button>
              <el-button size="small" type="danger" plain round @click="removeBanner(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 公告弹窗 -->
    <el-dialog v-model="noticeVisible" :title="noticeForm.id ? '编辑公告' : '发布公告'" width="520px" :close-on-click-modal="false">
      <el-form ref="noticeRef" :model="noticeForm" :rules="noticeRules" label-position="top">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="noticeForm.title" maxlength="50" show-word-limit placeholder="请输入公告标题" />
        </el-form-item>
        <el-form-item label="公告内容" prop="content">
          <el-input v-model="noticeForm.content" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入公告内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="noticeVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveNotice">保存</el-button>
      </template>
    </el-dialog>

    <!-- 轮播图弹窗 -->
    <el-dialog v-model="bannerVisible" :title="bannerForm.id ? '编辑轮播图' : '添加轮播图'" width="520px" :close-on-click-modal="false">
      <el-form ref="bannerRef" :model="bannerForm" :rules="bannerRules" label-position="top">
        <el-form-item label="轮播标题" prop="title">
          <el-input v-model="bannerForm.title" maxlength="30" show-word-limit placeholder="请输入轮播标题" />
        </el-form-item>
        <el-form-item label="副标题（选填，显示在标题下方）" prop="subtitle">
          <el-input v-model="bannerForm.subtitle" maxlength="60" show-word-limit placeholder="例如：让闲置好物遇见新主人，低至 3 折起" />
        </el-form-item>
        <el-form-item label="轮播图片" prop="image">
          <div class="banner-upload" v-loading="uploading">
            <img v-if="bannerForm.image" :src="fileUrl(bannerForm.image)" alt="轮播预览" class="banner-preview" />
            <el-upload :show-file-list="false" :http-request="handleBannerUpload" :before-upload="beforeBannerUpload" accept="image/jpeg,image/png,image/gif,image/webp">
              <el-button>{{ bannerForm.image ? '更换图片' : '上传图片' }}</el-button>
            </el-upload>
            <span class="text-muted tip">建议尺寸 1200×400（3:1），jpg/png/webp，≤ 2MB</span>
          </div>
        </el-form-item>
        <el-form-item label="关联商品 ID（选填，点击轮播可跳转到该商品详情）" prop="productId">
          <el-input v-model="bannerForm.productId" placeholder="例如：15，留空则跳转全部闲置" clearable />
        </el-form-item>
        <el-form-item label="排序值（数字越小越靠前）" prop="sort">
          <el-input-number v-model="bannerForm.sort" :min="0" :max="999" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="bannerVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveBanner">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { formatDateTime } from '../../utils/format';

const tab = ref('notices');
const notices = ref([]);
const banners = ref([]);
const loadingNotices = ref(true);
const loadingBanners = ref(true);
const saving = ref(false);
const uploading = ref(false);

const noticeVisible = ref(false);
const noticeRef = ref();
const noticeForm = reactive({ id: null, title: '', content: '' });
const noticeRules = {
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入公告内容', trigger: 'blur' }]
};

const bannerVisible = ref(false);
const bannerRef = ref();
const bannerForm = reactive({ id: null, title: '', subtitle: '', image: '', productId: '', sort: 10 });
const bannerRules = {
  title: [{ required: true, message: '请输入轮播标题', trigger: 'blur' }],
  image: [{ required: true, message: '请上传轮播图片', trigger: 'change' }]
};

async function fetchNotices() {
  loadingNotices.value = true;
  try {
    notices.value = await api.getNotices();
  } catch {
    notices.value = [];
  } finally {
    loadingNotices.value = false;
  }
}

async function fetchBanners() {
  loadingBanners.value = true;
  try {
    banners.value = await api.getBanners();
  } catch {
    banners.value = [];
  } finally {
    loadingBanners.value = false;
  }
}

/* ---------- 公告 ---------- */
function openNotice(row) {
  if (row) Object.assign(noticeForm, { id: row.id, title: row.title, content: row.content });
  else Object.assign(noticeForm, { id: null, title: '', content: '' });
  noticeVisible.value = true;
  noticeRef.value?.clearValidate();
}

async function saveNotice() {
  try {
    await noticeRef.value.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    const payload = { title: noticeForm.title.trim(), content: noticeForm.content.trim() };
    if (noticeForm.id) await api.updateNotice(noticeForm.id, payload);
    else await api.addNotice(payload);
    ElMessage.success(noticeForm.id ? '公告已更新' : '公告已发布');
    noticeVisible.value = false;
    fetchNotices();
  } catch {
    /* 已提示 */
  } finally {
    saving.value = false;
  }
}

async function removeNotice(row) {
  try {
    await ElMessageBox.confirm(`确定删除公告「${row.title}」吗？`, '删除公告', { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' });
  } catch {
    return;
  }
  try {
    await api.deleteNotice(row.id);
    ElMessage.success('公告已删除');
    fetchNotices();
  } catch {
    /* 已提示 */
  }
}

/* ---------- 轮播图 ---------- */
function openBanner(row) {
  if (row) Object.assign(bannerForm, { id: row.id, title: row.title, subtitle: row.subtitle || '', image: row.image, productId: row.product_id ? String(row.product_id) : '', sort: row.sort });
  else Object.assign(bannerForm, { id: null, title: '', subtitle: '', image: '', productId: '', sort: (banners.value.length + 1) * 10 });
  bannerVisible.value = true;
  bannerRef.value?.clearValidate();
}

function beforeBannerUpload(file) {
  const ok = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type);
  if (!ok) {
    ElMessage.error('仅支持 jpg / png / gif / webp 格式的图片');
    return false;
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过 2MB');
    return false;
  }
  return true;
}

async function handleBannerUpload({ file }) {
  uploading.value = true;
  try {
    const data = await api.uploadImage(file);
    bannerForm.image = data.url;
    bannerRef.value?.validateField('image').catch(() => {});
  } catch {
    /* 已提示 */
  } finally {
    uploading.value = false;
  }
}

async function saveBanner() {
  try {
    await bannerRef.value.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    const payload = {
      title: bannerForm.title.trim(),
      subtitle: bannerForm.subtitle.trim(),
      image: bannerForm.image,
      productId: bannerForm.productId ? Number(bannerForm.productId) : null,
      sort: Number(bannerForm.sort) || 0
    };
    if (bannerForm.id) await api.updateBanner(bannerForm.id, payload);
    else await api.addBanner(payload);
    ElMessage.success(bannerForm.id ? '轮播图已更新' : '轮播图已添加');
    bannerVisible.value = false;
    fetchBanners();
  } catch {
    /* 已提示 */
  } finally {
    saving.value = false;
  }
}

async function removeBanner(row) {
  try {
    await ElMessageBox.confirm(`确定删除轮播图「${row.title}」吗？`, '删除轮播图', { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' });
  } catch {
    return;
  }
  try {
    await api.deleteBanner(row.id);
    ElMessage.success('轮播图已删除');
    fetchBanners();
  } catch {
    /* 已提示 */
  }
}

onMounted(() => {
  fetchNotices();
  fetchBanners();
});
</script>

<style scoped>
.manage-page {
  min-height: 460px;
}
.page-head {
  margin-bottom: 8px;
}
.page-head h2 {
  font-size: 19px;
}
.page-head p {
  font-size: 13px;
  margin-top: 2px;
}
.pane-toolbar {
  margin-bottom: 12px;
}
.banner-img {
  width: 126px;
  height: 42px;
  object-fit: cover;
  border-radius: 6px;
}
.banner-upload {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
  width: 100%;
}
.banner-preview {
  width: 100%;
  max-width: 420px;
  aspect-ratio: 3 / 1;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid var(--c-border);
}
.tip {
  font-size: 12px;
}
</style>
