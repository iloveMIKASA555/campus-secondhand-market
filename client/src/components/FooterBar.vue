<template>
  <footer class="footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <div class="brand-line">
          <span class="brand-icon"><el-icon :size="22"><PriceTag /></el-icon></span>
          <strong>校园二手市场销售系统</strong>
        </div>
        <p>让闲置流动起来，让好物遇见新主人。<br />面向在校学生的闲置物品交易平台，倡导绿色低碳的校园生活方式。</p>
      </div>
      <div class="footer-col">
        <h4>快速导航</h4>
        <router-link to="/">首页</router-link>
        <router-link to="/products">全部闲置</router-link>
        <router-link to="/publish">发布闲置</router-link>
        <router-link to="/user/profile">个人中心</router-link>
      </div>
      <div class="footer-col">
        <h4>交易须知</h4>
        <span>优先选择校内公共场所当面交易</span>
        <span>当面验货、确认无误后再确认完成</span>
        <span>切勿向陌生人提前转账</span>
        <span>遇到违规商品请及时留言或联系管理员</span>
      </div>
      <div class="footer-col">
        <h4>联系我们</h4>
        <span>管理员邮箱：admin@campus.edu.cn</span>
        <span>服务时间：周一至周五 9:00-18:00</span>
        <span>Web 前端开发实践 · 综合项目</span>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container">© {{ year }} 校园二手市场销售系统 · 仅供课程教学实践使用</div>
    </div>
  </footer>
</template>

<script setup>
const year = new Date().getFullYear();
</script>

<style scoped>
.footer {
  background: #0f2b27;
  color: #b8cfca;
  margin-top: 24px;
}
.footer-grid {
  display: grid;
  grid-template-columns: 1.5fr 0.8fr 1.3fr 1.2fr;
  gap: 32px;
  padding-top: 40px;
  padding-bottom: 32px;
}
.footer-brand .brand-line {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
  font-size: 17px;
  margin-bottom: 12px;
}
.brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.12);
}
.footer-brand p {
  font-size: 13px;
  line-height: 1.8;
}
.footer-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
}
.footer-col h4 {
  color: #fff;
  font-size: 14px;
  margin-bottom: 4px;
}
.footer-col a:hover {
  color: #5eead4;
}
.footer-bottom {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 14px 0;
  font-size: 12px;
  text-align: center;
}
@media (max-width: 900px) {
  .footer-grid {
    grid-template-columns: 1fr 1fr;
    gap: 24px;
  }
}
@media (max-width: 560px) {
  .footer-grid {
    grid-template-columns: 1fr;
  }
}
</style>
