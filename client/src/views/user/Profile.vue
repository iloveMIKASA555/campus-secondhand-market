<template>
  <div class="profile">
    <!-- 基本资料 -->
    <div class="card block">
      <h2 class="block-title">基本资料</h2>
      <div class="profile-body">
        <div class="avatar-col">
          <el-upload :show-file-list="false" :http-request="handleAvatar" :before-upload="beforeAvatar" accept="image/jpeg,image/png,image/gif,image/webp">
            <div class="avatar-wrap">
              <el-avatar :size="96" :src="fileUrl(form.avatar)">{{ form.nickname?.slice(0, 1) }}</el-avatar>
              <div class="avatar-mask">更换头像</div>
            </div>
          </el-upload>
          <p class="text-muted">支持 jpg/png/gif/webp，≤ 2MB</p>
        </div>

        <el-form ref="infoRef" :model="form" :rules="infoRules" label-position="top" class="info-form">
          <div class="row-2">
            <el-form-item label="用户名">
              <el-input :model-value="userStore.user?.username" disabled />
            </el-form-item>
            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="form.nickname" maxlength="20" placeholder="请输入昵称" />
            </el-form-item>
          </div>
          <div class="row-2">
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="form.phone" maxlength="11" placeholder="用于线下交易联系" />
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="form.email" maxlength="50" placeholder="请输入邮箱" />
            </el-form-item>
          </div>
          <el-form-item label="注册时间">
            <el-input :model-value="formatDateTime(userStore.user?.created_at)" disabled />
          </el-form-item>
          <el-button type="primary" :loading="saving" @click="saveInfo">保存资料</el-button>
        </el-form>
      </div>
    </div>

    <!-- 修改密码 -->
    <div class="card block">
      <h2 class="block-title">修改密码</h2>
      <el-form ref="pwdRef" :model="pwd" :rules="pwdRules" label-position="top" class="pwd-form">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input v-model="pwd.oldPassword" type="password" show-password placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwd.newPassword" type="password" show-password placeholder="6-20 位新密码" />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input v-model="pwd.confirmPassword" type="password" show-password placeholder="再次输入新密码" />
        </el-form-item>
        <el-button type="warning" :loading="changing" @click="changePwd">修改密码</el-button>
        <p class="text-muted pwd-tip">修改成功后需要重新登录</p>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { useUserStore } from '../../stores/user';
import { formatDateTime } from '../../utils/format';

const router = useRouter();
const userStore = useUserStore();

const infoRef = ref();
const pwdRef = ref();
const saving = ref(false);
const changing = ref(false);

const form = reactive({ nickname: '', phone: '', email: '', avatar: '' });
const pwd = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });

const infoRules = {
  nickname: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { max: 20, message: '昵称不超过 20 个字', trigger: 'blur' }
  ],
  phone: [{ pattern: /^1\d{10}$/, message: '请输入 11 位手机号', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }]
};

const pwdRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: (r, v, cb) => (v === pwd.newPassword ? cb() : cb(new Error('两次输入的新密码不一致'))), trigger: 'blur' }
  ]
};

function fillForm() {
  const u = userStore.user || {};
  form.nickname = u.nickname || '';
  form.phone = u.phone || '';
  form.email = u.email || '';
  form.avatar = u.avatar || '';
}

function beforeAvatar(file) {
  const ok = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type);
  if (!ok) {
    ElMessage.error('仅支持 jpg / png / gif / webp 格式的图片');
    return false;
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.error('头像大小不能超过 2MB');
    return false;
  }
  return true;
}

async function handleAvatar({ file }) {
  try {
    const data = await api.uploadImage(file);
    form.avatar = data.url;
    ElMessage.success('头像已上传，记得点击「保存资料」');
  } catch {
    /* 已提示 */
  }
}

async function saveInfo() {
  try {
    await infoRef.value.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    const user = await api.updateProfile({ ...form });
    userStore.setAuth(userStore.token, user);
    ElMessage.success('个人资料已更新');
  } catch {
    /* 已提示 */
  } finally {
    saving.value = false;
  }
}

async function changePwd() {
  try {
    await pwdRef.value.validate();
  } catch {
    return;
  }
  changing.value = true;
  try {
    await api.updatePassword({ oldPassword: pwd.oldPassword, newPassword: pwd.newPassword });
    ElMessage.success('密码修改成功，请重新登录');
    setTimeout(() => {
      userStore.logout();
      router.push('/login');
    }, 600);
  } catch {
    /* 已提示 */
  } finally {
    changing.value = false;
  }
}

onMounted(fillForm);
</script>

<style scoped>
.block {
  margin-bottom: 18px;
}
.block-title {
  font-size: 17px;
  margin-bottom: 18px;
  padding-left: 12px;
  border-left: 4px solid var(--c-primary);
  line-height: 1.3;
}
.profile-body {
  display: flex;
  gap: 28px;
  align-items: flex-start;
}
.avatar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  width: 120px;
}
.avatar-wrap {
  position: relative;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
}
.avatar-mask {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.55);
  color: #fff;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
}
.avatar-wrap:hover .avatar-mask {
  opacity: 1;
}
.avatar-col p {
  font-size: 11.5px;
  text-align: center;
}
.info-form {
  flex: 1;
  min-width: 0;
}
.row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.pwd-form {
  max-width: 420px;
}
.pwd-tip {
  font-size: 12px;
  margin-top: 8px;
}
@media (max-width: 768px) {
  .profile-body {
    flex-direction: column;
    gap: 12px;
  }
  .avatar-col {
    width: 100%;
  }
  .info-form {
    width: 100%;
  }
  .row-2 {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
