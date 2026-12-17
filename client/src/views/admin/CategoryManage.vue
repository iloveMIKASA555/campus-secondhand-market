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
        <template #default="{ row }"><span class="cat-icon">{{ row.icon }}</span></template>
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

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑分类' : '新增分类'" width="440px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" maxlength="10" show-word-limit placeholder="例如：教材书籍" />
        </el-form-item>
        <el-form-item label="图标（Emoji）" prop="icon">
          <el-input v-model="form.icon" maxlength="4" placeholder="输入一个 Emoji 作为分类图标" />
          <div class="emoji-picks">
            <button v-for="e in emojiList" :key="e" type="button" class="emoji-btn" :class="{ active: form.icon === e }" @click="form.icon = e">{{ e }}</button>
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

const list = ref([]);
const loading = ref(true);
const dialogVisible = ref(false);
const saving = ref(false);
const formRef = ref();
const emojiList = ['📚', '📱', '🧴', '🏀', '👟', '💄', '🚲', '📦', '🎸', '🎮', '🧸', '🪑', '💻', '🎧', '📷', '🍳'];

const form = reactive({ id: null, name: '', icon: '📦', sort: 10 });
const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  icon: [{ required: true, message: '请设置分类图标', trigger: 'blur' }]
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
  else Object.assign(form, { id: null, name: '', icon: '📦', sort: (list.value.length + 1) * 10 });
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
    await ElMessageBox.confirm(`确定删除分类「${row.icon} ${row.name}」吗？`, '删除分类', { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' });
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
  font-size: 24px;
}
.emoji-picks {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.emoji-btn {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid var(--c-border);
  background: #fff;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.15s;
}
.emoji-btn:hover,
.emoji-btn.active {
  border-color: var(--c-primary);
  background: var(--c-primary-light);
}
</style>
