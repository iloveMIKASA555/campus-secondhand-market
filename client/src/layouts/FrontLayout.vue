<template>
  <div class="front-layout">
    <NavBar />
    <main class="front-main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <FooterBar />
    <el-backtop :right="24" :bottom="24" />
  </div>
</template>

<script setup>
import NavBar from '../components/NavBar.vue';
import FooterBar from '../components/FooterBar.vue';
</script>

<style scoped>
.front-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.front-main {
  flex: 1;
}
</style>
