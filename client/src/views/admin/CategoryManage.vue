<template>
  <div class="card manage-page">
    <div class="page-head">
      <div>
        <h2>分类管理</h2>
        <p class="text-muted">维护首页与筛选使用的商品分类；分类下还有商品时不能删除</p>
      </div>
      <el-button type="primary" round @click="openDialog()"><el-icon style="margin-right: 4px"><Plus /></el-icon>新增分类</el-button>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width: 100%">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column label="图标" width="90" align="center">
        <template #default="{ row }"><span class="cat-icon"><CategoryIcon :name="row.icon" :size="22" /></span></template>
      </el-table-column>
      <el-table-column prop="name" label="分类名称" min-width="140" />
      <el-table-column prop="sort" label="排序值" width="100" align="center" />
      <el-table-column label="在售商品数" width="120" align="center">
        <template #default="{ row }">{{ row.product_count }} 件</template>
      </el-table-column>
      <el-table-column label="操作" width="170" align="center">
        <template #default="{ row }">
          <el-button size="small" type="primary" plain round @click="openDialog(row)">编辑</el-button>
          <el-button size="small" type="danger" plain round @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑分类' : '新增分类'" width="480px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" maxlength="10" show-word-limit placeholder="例如：教材书籍" />
        </el-form-item>
        <el-form-item label="分类图标" prop="icon">
          <div class="icon-picker">
            <button v-for="it in iconList" :key="it.name" type="button" class="icon-btn" :class="{ active: form.icon === it.name }" :title="it.label" @click="form.icon = it.name">
              <el-icon :size="20"><component :is="it.name" /></el-icon>
              <span>{{ it.label }}</span>
            </button>
          </div>
        </el-form-item>
        <el-form-item label="排序值（数字越小越靠前）" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import CategoryIcon from '../../components/CategoryIcon.vue';

const list = ref([]);
const loading = ref(true);
const dialogVisible = ref(false);
const saving = ref(false);
const formRef = ref();

// 可选图标（名称与 Element Plus 图标组件一致，由 CategoryIcon 校验映射）
const iconList = [
  { name: 'Reading', label: '书籍' },
  { name: 'Notebook', label: '文具' },
  { name: 'Monitor', label: '数码' },
  { name: 'Iphone', label: '手机' },
  { name: 'Headset', label: '耳机' },
  { name: 'Camera', label: '摄影' },
  { name: 'House', label: '生活' },
  { name: 'Coffee', label: '饮品' },
  { name: 'Basketball', label: '运动' },
  { name: 'Bicycle', label: '代步' },
  { name: 'ShoppingBag', label: '服饰' },
  { name: 'Brush', label: '美妆' },
  { name: 'Suitcase', label: '箱包' },
  { name: 'Trophy', label: '奖品' },
  { name: 'Box', label: '闲置' },
  { name: 'CollectionTag', label: '其他' }
];

const form = reactive({ id: null, name: '', icon: 'CollectionTag', sort: 10 });
const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  icon: [{ required: true, message: '请选择分类图标', trigger: 'change' }]
};

async function fetchList() {
  loading.value = true;
  try {
    list.value = await api.getCategories();
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function openDialog(row) {
  if (row) Object.assign(form, { id: row.id, name: row.name, icon: row.icon, sort: row.sort });
  else Object.assign(form, { id: null, name: '', icon: 'CollectionTag', sort: (list.value.length + 1) * 10 });
  dialogVisible.value = true;
  formRef.value?.clearValidate();
}

async function save() {
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    const payload = { name: form.name.trim(), icon: form.icon, sort: Number(form.sort) || 0 };
    if (form.id) await api.updateCategory(form.id, payload);
    else await api.addCategory(payload);
    ElMessage.success(form.id ? '分类已更新' : '分类已添加');
    dialogVisible.value = false;
    fetchList();
  } catch {
    /* 已提示 */
  } finally {
    saving.value = false;
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定删除分类「${row.name}」吗？`, '删除分类', { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' });
  } catch {
    return;
  }
  try {
    await api.deleteCategory(row.id);
    ElMessage.success('分类已删除');
    fetchList();
  } catch {
    /* 已提示（如有商品会被后端拦截） */
  }
}

onMounted(fetchList);
</script>

<style scoped>
.manage-page {
  min-height: 460px;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.page-head h2 {
  font-size: 19px;
}
.page-head p {
  font-size: 13px;
  margin-top: 2px;
}
.cat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--c-primary-light);
  color: var(--c-primary);
}
.icon-picker {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  width: 100%;
}
.icon-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 4px;
  border-radius: 8px;
  border: 1px solid var(--c-border);
  background: #fff;
  color: var(--c-text);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
}
.icon-btn:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
}
.icon-btn.active {
  border-color: var(--c-primary);
  background: var(--c-primary-light);
  color: var(--c-primary);
  font-weight: 600;
}
</style>
