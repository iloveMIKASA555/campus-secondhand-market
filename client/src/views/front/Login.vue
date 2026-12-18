<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- 左侧品牌区 -->
      <div class="auth-brand hide-mobile">
        <router-link to="/" class="brand-logo">
          <span class="logo-icon"><el-icon :size="18"><PriceTag /></el-icon></span>
          <span>校园二手市场销售系统</span>
        </router-link>
        <h2>欢迎回来</h2>
        <p>登录后即可发布闲置、收藏好物、下单购买，还能在留言区和同学交流。</p>
        <ul class="brand-points">
          <li><span><el-icon><School /></el-icon></span>校内同学面对面交易，安全放心</li>
          <li><span><el-icon><PriceTag /></el-icon></span>让闲置循环起来，绿色又省钱</li>
          <li><span><el-icon><ChatDotRound /></el-icon></span>留言问答、订单进度站内消息提醒</li>
        </ul>
      </div>

      <!-- 右侧表单区 -->
      <div class="auth-form">
        <router-link to="/" class="back-home"><el-icon><ArrowLeft /></el-icon>返回首页</router-link>
        <h1>登录</h1>
        <p class="sub text-muted">还没有账号？<router-link :to="{ path: '/register', query: route.query }" class="link">立即注册</router-link></p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large" @keyup.enter="submit">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" clearable>
              <template #prefix><el-icon><User /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password>
              <template #prefix><el-icon><Lock /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="submit">登 录</el-button>
        </el-form>

        <div class="demo-box">
          <p>演示账号（点击快速填充）：</p>
          <div class="demo-list">
            <button type="button" @click="fill('zhangsan')"><el-icon><User /></el-icon>学生 zhangsan / 123456</button>
            <button type="button" @click="fill('lisi')"><el-icon><User /></el-icon>学生 lisi / 123456</button>
            <button type="button" @click="fill('admin')"><el-icon><Setting /></el-icon>管理员 admin / 123456</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '../../stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const formRef = ref();
const loading = ref(false);
const form = reactive({ username: '', password: '' });

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 位', trigger: 'blur' }
  ]
};

function fill(username) {
  form.username = username;
  form.password = '123456';
}

async function submit() {
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  loading.value = true;
  try {
    const user = await userStore.login({ username: form.username.trim(), password: form.password });
    ElMessage.success(`欢迎回来，${user.nickname}`);
    userStore.fetchUnread();
    const redirect = route.query.redirect ? decodeURIComponent(String(route.query.redirect)) : '';
    if (redirect) router.replace(redirect);
    else router.replace(user.role === 'admin' ? '/admin/dashboard' : '/');
  } catch {
    /* 错误提示已由拦截器处理 */
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: radial-gradient(circle at 15% 15%, rgba(94, 234, 212, 0.25), transparent 40%),
    radial-gradient(circle at 85% 85%, rgba(255, 138, 61, 0.18), transparent 40%), linear-gradient(135deg, #e8f6f3, #f5f7f8 60%);
}
.auth-card {
  width: 100%;
  max-width: 880px;
  background: #fff;
  border-radius: 20px;
  overflow: hidden;
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.14);
}
.auth-brand {
  background: linear-gradient(150deg, #0b4f46, #0f766e 50%, #16a085);
  color: #fff;
  padding: 44px 36px;
  display: flex;
  flex-direction: column;
}
.brand-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 15px;
  margin-bottom: 44px;
}
.logo-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.auth-brand h2 {
  color: #fff;
  font-size: 30px;
  margin-bottom: 12px;
}
.auth-brand p {
  color: rgba(255, 255, 255, 0.82);
  font-size: 14px;
  line-height: 1.8;
}
.brand-points {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 30px;
}
.brand-points li {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  color: rgba(255, 255, 255, 0.92);
}
.brand-points span {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.auth-form {
  padding: 40px 44px 34px;
  display: flex;
  flex-direction: column;
}
.back-home {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--c-muted);
  margin-bottom: 18px;
  align-self: flex-start;
}
.back-home:hover {
  color: var(--c-primary);
}
.auth-form h1 {
  font-size: 28px;
}
.auth-form .sub {
  margin: 6px 0 22px;
  font-size: 13.5px;
}
.link {
  color: var(--c-primary);
  font-weight: 600;
}
.submit-btn {
  width: 100%;
  height: 46px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 12px;
  margin-top: 4px;
}
.demo-box {
  margin-top: 22px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f6f9f9;
  border: 1px dashed #cfe3df;
  font-size: 12.5px;
  color: var(--c-muted);
}
.demo-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.demo-list button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid #d5e5e2;
  background: #fff;
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 12px;
  color: var(--c-text);
  cursor: pointer;
  transition: all 0.18s;
}
.demo-list button:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
}
@media (max-width: 768px) {
  .auth-card {
    grid-template-columns: 1fr;
  }
  .auth-form {
    padding: 26px 22px 24px;
  }
}
</style>
