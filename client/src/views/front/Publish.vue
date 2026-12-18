<template>
  <div class="page publish-page">
    <div class="container">
      <el-breadcrumb separator="/" class="crumb">
        <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: '/user/products' }">我的发布</el-breadcrumb-item>
        <el-breadcrumb-item>{{ isEdit ? '编辑闲置' : '发布闲置' }}</el-breadcrumb-item>
      </el-breadcrumb>

      <div class="publish-layout">
        <div class="card form-card">
          <div class="form-head">
            <h1><el-icon :size="22"><Edit v-if="isEdit" /><Plus v-else /></el-icon>{{ isEdit ? '编辑闲置' : '发布闲置' }}</h1>
            <p class="text-muted">{{ isEdit ? '修改商品信息后保存，买家将看到最新内容' : '把闲置好物的信息填完整，更容易被需要的同学看到' }}</p>
          </div>

          <el-alert v-if="blockedReason" type="warning" :title="blockedReason" :closable="false" show-icon style="margin-bottom: 16px" />

          <el-form ref="formRef" :model="form" :rules="rules" label-position="top" v-loading="loading" :disabled="!!blockedReason">
            <el-form-item label="商品标题" prop="title">
              <el-input v-model="form.title" maxlength="50" show-word-limit placeholder="例如：捷安特山地自行车 24 速，九成新" />
            </el-form-item>

            <div class="row-2">
              <el-form-item label="商品分类" prop="categoryId">
                <el-select v-model="form.categoryId" placeholder="请选择分类" style="width: 100%">
                  <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id">
                    <span class="cat-option"><CategoryIcon :name="c.icon" :size="15" />{{ c.name }}</span>
                  </el-option>
                </el-select>
              </el-form-item>
              <el-form-item label="成色" prop="condition">
                <el-select v-model="form.condition" placeholder="请选择成色" style="width: 100%">
                  <el-option v-for="c in conditions" :key="c" :label="c" :value="c" />
                </el-select>
              </el-form-item>
            </div>

            <div class="row-2">
              <el-form-item label="出售价（元）" prop="price">
                <el-input-number v-model="form.price" :min="0.01" :max="999999" :precision="2" :step="1" controls-position="right" placeholder="建议定价" style="width: 100%" />
              </el-form-item>
              <el-form-item label="原价（元，选填）" prop="originalPrice">
                <el-input-number v-model="form.originalPrice" :min="0" :max="999999" :precision="2" :step="1" controls-position="right" placeholder="入手时的价格" style="width: 100%" />
              </el-form-item>
            </div>

            <el-form-item label="商品描述" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="5"
                maxlength="1000"
                show-word-limit
                placeholder="介绍一下商品的新旧程度、使用情况、入手渠道、转手原因等，越详细越容易成交～"
              />
            </el-form-item>

            <el-form-item label="商品图片（最多 5 张）" prop="images">
              <ImageUpload v-model="form.images" :limit="5" />
            </el-form-item>

            <div class="row-2">
              <el-form-item label="交易地点" prop="tradeLocation">
                <el-input v-model="form.tradeLocation" maxlength="50" placeholder="例如：东区3号宿舍楼 / 图书馆门口" />
              </el-form-item>
              <el-form-item label="联系方式" prop="contact">
                <el-input v-model="form.contact" maxlength="50" placeholder="微信 / QQ / 手机号（选填，下单后买家可见）" />
              </el-form-item>
            </div>

            <div class="form-actions">
              <el-button size="large" @click="router.back()">取消</el-button>
              <el-button type="primary" size="large" :loading="submitting" @click="submit">
                {{ isEdit ? '保存修改' : '立即发布' }}
              </el-button>
            </div>
          </el-form>
        </div>

        <aside class="tips-card card">
          <h3><el-icon><InfoFilled /></el-icon>发布小贴士</h3>
          <ul>
            <li><b>真实描述</b>：如实说明使用痕迹和瑕疵，减少沟通成本与纠纷。</li>
            <li><b>图片清晰</b>：在光线充足的地方拍摄整体图和细节图，第一张作封面。</li>
            <li><b>合理定价</b>：参考原价和成色，二手物品一般为原价的 3~7 折。</li>
            <li><b>安全交易</b>：约在校内公共场所当面验货，切勿提前收取/支付定金。</li>
            <li><b>及时回复</b>：商品下的留言和订单会通过「消息通知」提醒你。</li>
          </ul>
          <div class="tips-note">
            <strong>发布后</strong>
            <p>商品会立即出现在「全部闲置」中；可在个人中心随时编辑、下架或重新上架。</p>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import * as api from '../../api';
import { useUserStore } from '../../stores/user';
import { CONDITION_LIST } from '../../utils/format';
import ImageUpload from '../../components/ImageUpload.vue';
import CategoryIcon from '../../components/CategoryIcon.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const formRef = ref();
const loading = ref(false);
const submitting = ref(false);
const categories = ref([]);
const conditions = CONDITION_LIST;
const blockedReason = ref('');

const isEdit = computed(() => !!route.query.id);

const form = reactive({
  title: '',
  categoryId: '',
  price: undefined,
  originalPrice: 0,
  condition: '九成新',
  description: '',
  images: [],
  tradeLocation: '',
  contact: ''
});

const rules = {
  title: [
    { required: true, message: '请输入商品标题', trigger: 'blur' },
    { min: 2, max: 50, message: '标题需为 2-50 个字', trigger: 'blur' }
  ],
  categoryId: [{ required: true, message: '请选择商品分类', trigger: 'change' }],
  condition: [{ required: true, message: '请选择成色', trigger: 'change' }],
  price: [{ required: true, message: '请输入出售价', trigger: 'change' }],
  description: [
    { required: true, message: '请输入商品描述', trigger: 'blur' },
    { min: 5, max: 1000, message: '商品描述需为 5-1000 个字', trigger: 'blur' }
  ],
  images: [
    {
      validator: (rule, value, cb) => (value && value.length ? cb() : cb(new Error('请至少上传 1 张商品图片'))),
      trigger: 'change'
    }
  ]
};

function resetForm() {
  Object.assign(form, { title: '', categoryId: '', price: undefined, originalPrice: 0, condition: '九成新', description: '', images: [], tradeLocation: '', contact: '' });
  blockedReason.value = '';
  formRef.value?.clearValidate();
}

async function loadForEdit(id) {
  loading.value = true;
  try {
    const data = await api.getProduct(id);
    const p = data.product;
    if (p.seller_id !== userStore.user?.id) {
      ElMessage.error('只能编辑自己发布的商品');
      router.replace(`/products/${id}`);
      return;
    }
    Object.assign(form, {
      title: p.title,
      categoryId: p.category_id,
      price: p.price,
      originalPrice: p.original_price || 0,
      condition: p.condition,
      description: p.description,
      images: p.images?.length ? [...p.images] : p.cover ? [p.cover] : [],
      tradeLocation: p.trade_location,
      contact: p.contact
    });
    if (['locked', 'sold'].includes(p.status)) blockedReason.value = '商品正在交易中或已售出，暂时无法编辑';
    else if (p.status === 'violation') blockedReason.value = '商品已被违规下架，暂时无法编辑，请联系管理员';
  } catch {
    router.replace('/user/products');
  } finally {
    loading.value = false;
  }
}

async function submit() {
  if (blockedReason.value) return;
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  submitting.value = true;
  const payload = {
    title: form.title,
    categoryId: form.categoryId,
    price: form.price,
    originalPrice: form.originalPrice || 0,
    condition: form.condition,
    description: form.description,
    images: form.images,
    tradeLocation: form.tradeLocation,
    contact: form.contact
  };
  try {
    if (isEdit.value) {
      const data = await api.updateProduct(route.query.id, payload);
      ElMessage.success('修改成功');
      router.push(`/products/${data.id}`);
    } else {
      const data = await api.createProduct(payload);
      ElMessage.success('发布成功！');
      router.push(`/products/${data.id}`);
    }
  } catch {
    /* 已提示 */
  } finally {
    submitting.value = false;
  }
}

watch(
  () => route.query.id,
  (id) => {
    resetForm();
    if (id) loadForEdit(id);
  }
);

onMounted(async () => {
  try {
    categories.value = await api.getCategories();
  } catch {
    /* 忽略 */
  }
  if (route.query.id) loadForEdit(route.query.id);
});
</script>

<style scoped>
.crumb {
  margin-bottom: 16px;
}
.publish-layout {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 20px;
  align-items: start;
}
.form-card {
  padding: 26px 28px;
}
.form-head {
  margin-bottom: 20px;
}
.form-head h1 {
  font-size: 24px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.form-head h1 .el-icon {
  color: var(--c-primary);
}
.cat-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.form-head p {
  margin-top: 4px;
  font-size: 13px;
}
.row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}
.tips-card {
  position: sticky;
  top: 84px;
  background: linear-gradient(180deg, #f0faf8, #ffffff 60%);
}
.tips-card h3 {
  font-size: 16px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.tips-card h3 .el-icon {
  color: var(--c-accent);
}
.tips-card ul {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tips-card li {
  font-size: 13px;
  color: var(--c-muted);
  line-height: 1.65;
}
.tips-card li b {
  color: var(--c-title);
  margin-right: 4px;
}
.tips-note {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed var(--c-border);
}
.tips-note strong {
  color: var(--c-title);
  font-size: 13.5px;
}
.tips-note p {
  font-size: 12.5px;
  color: var(--c-muted);
  margin-top: 4px;
}
@media (max-width: 900px) {
  .publish-layout {
    grid-template-columns: 1fr;
  }
  .tips-card {
    position: static;
  }
  .form-card {
    padding: 18px 16px;
  }
  .row-2 {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
