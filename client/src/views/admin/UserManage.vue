<template>
  <div class="card manage-page">
    <div class="page-head">
      <div>
        <h2>用户管理</h2>
        <p class="text-muted">管理平台注册用户，可禁用或启用账号（禁用后该用户无法登录）</p>
      </div>
    </div>

    <div class="toolbar">
      <el-input v-model="keyword" placeholder="搜索用户名 / 昵称 / 手机号" clearable class="search-input" @keyup.enter="search">
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <el-button type="primary" @click="search">搜索</el-button>
      <el-button @click="reset">重置</el-button>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width: 100%">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column label="用户" min-width="170">
        <template #default="{ row }">
          <div class="user-cell">
            <el-avatar :size="34" :src="fileUrl(row.avatar)">{{ row.nickname?.slice(0, 1) }}</el-avatar>
            <div>
              <strong>{{ row.nickname }}</strong>
              <small class="text-muted">@{{ row.username }}</small>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="phone" label="手机号" min-width="120">
        <template #default="{ row }">{{ row.phone || '—' }}</template>
      </el-table-column>
      <el-table-column prop="email" label="邮箱" min-width="170" show-overflow-tooltip>
        <template #default="{ row }">{{ row.email || '—' }}</template>
      </el-table-column>
      <el-table-column label="角色" width="86" align="center">
        <template #default="{ row }">
          <el-tag :type="row.role === 'admin' ? 'danger' : 'primary'" effect="light" round size="small">{{ row.role === 'admin' ? '管理员' : '学生' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布/买到/卖出" width="130" align="center">
        <template #default="{ row }">{{ row.product_count }} / {{ row.buy_count }} / {{ row.sell_count }}</template>
      </el-table-column>
      <el-table-column label="状态" width="86" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light" round size="small">{{ row.status === 1 ? '正常' : '已禁用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="注册时间" width="130">
        <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="110" align="center" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="row.role !== 'admin'"
            size="small"
            :type="row.status === 1 ? 'danger' : 'success'"
            plain
            round
            @click="toggle(row)"
          >{{ row.status === 1 ? '禁用' : '启用' }}</el-button>
          <span v-else class="text-muted">—</span>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-if="total > pageSize" :current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" background @current-change="(p) => { page = p; fetchList() }" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { formatDate } from '../../utils/format';

const keyword = ref('');
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 8;
const loading = ref(true);

async function fetchList() {
  loading.value = true;
  try {
    const data = await api.getAdminUsers({ keyword: keyword.value.trim(), page: page.value, pageSize });
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function search() {
  page.value = 1;
  fetchList();
}

function reset() {
  keyword.value = '';
  search();
}

async function toggle(row) {
  const disabling = row.status === 1;
  try {
    await ElMessageBox.confirm(
      disabling ? `确定禁用用户「${row.nickname}（${row.username}）」吗？禁用后该用户将无法登录和使用平台。` : `确定重新启用用户「${row.nickname}（${row.username}）」吗？`,
      disabling ? '禁用用户' : '启用用户',
      { type: 'warning', confirmButtonText: disabling ? '确定禁用' : '确定启用', cancelButtonText: '取消' }
    );
  } catch {
    return;
  }
  try {
    const status = disabling ? 0 : 1;
    await api.setUserStatus(row.id, status);
    ElMessage.success(disabling ? '已禁用该用户' : '已启用该用户');
    fetchList();
  } catch {
    /* 已提示 */
  }
}

onMounted(fetchList);
</script>

<style scoped>
.manage-page {
  min-height: 460px;
}
.page-head {
  margin-bottom: 14px;
}
.page-head h2 {
  font-size: 19px;
}
.page-head p {
  font-size: 13px;
  margin-top: 2px;
}
.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.search-input {
  width: 280px;
}
.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}
.user-cell div {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}
.user-cell strong {
  color: var(--c-title);
  font-size: 13.5px;
}
.user-cell small {
  font-size: 12px;
}
@media (max-width: 768px) {
  .search-input {
    width: 100%;
  }
}
</style>
