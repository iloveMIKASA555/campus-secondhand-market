<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-brand hide-mobile">
        <router-link to="/" class="brand-logo">
          <span class="logo-icon"><el-icon :size="18"><PriceTag /></el-icon></span>
          <span>校园二手市场销售系统</span>
        </router-link>
        <h2>加入我们</h2>
        <p>注册一个账号，既是买家也是卖家，让宿舍里的闲置遇见真正需要它的同学。</p>
        <ul class="brand-points">
          <li><span><el-icon><Box /></el-icon></span>一键发布闲置，图片最多 5 张</li>
          <li><span><el-icon><Search /></el-icon></span>按关键词、分类、价格、成色搜索</li>
          <li><span><el-icon><CircleCheck /></el-icon></span>在线下单锁定商品，当面交易更安心</li>
        </ul>
      </div>

      <div class="auth-form">
        <router-link to="/" class="back-home"><el-icon><ArrowLeft /></el-icon>返回首页</router-link>
        <h1>注册账号</h1>
        <p class="sub text-muted">已有账号？<router-link :to="{ path: '/login', query: route.query }" class="link">直接登录</router-link></p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @keyup.enter="submit">
          <div class="row-2">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="form.username" placeholder="3-16 位字母/数字/下划线" clearable maxlength="16" />
            </el-form-item>
            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="form.nickname" placeholder="展示给其他同学的名字" clearable maxlength="20" />
            </el-form-item>
          </div>
          <div class="row-2">
            <el-form-item label="密码" prop="password">
              <el-input v-model="form.password" type="password" placeholder="6-20 位" show-password maxlength="20" />
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input v-model="form.confirmPassword" type="password" placeholder="再次输入密码" show-password maxlength="20" />
            </el-form-item>
          </div>
          <el-form-item label="手机号（选填）" prop="phone">
            <el-input v-model="form.phone" placeholder="用于线下交易联系（选填）" clearable maxlength="11" />
          </el-form-item>
          <el-form-item label="验证码" prop="captchaCode">
            <div class="captcha-row">
              <el-input v-model="form.captchaCode" placeholder="请输入右侧验证码" clearable maxlength="4" />
              <button type="button" class="captcha-img" title="看不清？点击刷新" @click="loadCaptcha">
                <span v-if="captchaSvg" v-html="captchaSvg"></span>
                <span v-else class="text-muted">加载中...</span>
              </button>
            </div>
          </el-form-item>
          <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="submit">注 册</el-button>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import * as api from '../../api';

const route = useRoute();
const router = useRouter();

const formRef = ref();
const loading = ref(false);
const captchaId = ref('');
const captchaSvg = ref('');

const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  phone: '',
  captchaCode: ''
});

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]{3,16}$/, message: '用户名为 3-16 位字母、数字或下划线', trigger: 'blur' }
  ],
  nickname: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { max: 20, message: '昵称不超过 20 个字', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (rule, value, cb) => (value === form.password ? cb() : cb(new Error('两次输入的密码不一致'))),
      trigger: 'blur'
    }
  ],
  phone: [{ pattern: /^1\d{10}$/, message: '请输入 11 位手机号', trigger: 'blur' }],
  captchaCode: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { len: 4, message: '验证码为 4 位', trigger: 'blur' }
  ]
};

async function loadCaptcha() {
  try {
    const data = await api.getCaptcha();
    captchaId.value = data.captchaId;
    captchaSvg.value = data.svg;
  } catch {
    captchaSvg.value = '';
  }
}

async function submit() {
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  loading.value = true;
  try {
    await api.register({
      username: form.username.trim(),
      nickname: form.nickname.trim(),
      password: form.password,
      phone: form.phone.trim(),
      captchaId: captchaId.value,
      captchaCode: form.captchaCode.trim()
    });
    ElMessage.success('注册成功，请登录');
    router.push({ path: '/login', query: route.query.redirect ? { redirect: route.query.redirect } : {} });
  } catch {
    form.captchaCode = '';
    loadCaptcha();
  } finally {
    loading.value = false;
  }
}

onMounted(loadCaptcha);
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
  max-width: 900px;
  background: #fff;
  border-radius: 20px;
  overflow: hidden;
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.14);
}
.auth-brand {
  background: linear-gradient(150deg, #0b4f46, #0f766e 50%, #16a085);
  color: #fff;
  padding: 44px 34px;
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
  padding: 32px 40px 30px;
  display: flex;
  flex-direction: column;
}
.back-home {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--c-muted);
  margin-bottom: 12px;
  align-self: flex-start;
}
.back-home:hover {
  color: var(--c-primary);
}
.auth-form h1 {
  font-size: 26px;
}
.auth-form .sub {
  margin: 6px 0 16px;
  font-size: 13.5px;
}
.link {
  color: var(--c-primary);
  font-weight: 600;
}
.row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.captcha-row {
  display: flex;
  gap: 10px;
  width: 100%;
}
.captcha-row .el-input {
  flex: 1;
}
.captcha-img {
  width: 120px;
  height: 40px;
  border-radius: 8px;
  border: 1px solid var(--c-border);
  background: #f1f5f9;
  cursor: pointer;
  overflow: hidden;
  padding: 0;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.captcha-img :deep(svg) {
  display: block;
}
.submit-btn {
  width: 100%;
  height: 46px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 12px;
  margin-top: 2px;
}
@media (max-width: 768px) {
  .auth-card {
    grid-template-columns: 1fr;
  }
  .auth-form {
    padding: 24px 20px;
  }
  .row-2 {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
