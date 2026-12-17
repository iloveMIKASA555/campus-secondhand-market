<template>
  <div class="image-upload-root">
    <div class="image-upload">
      <div v-for="(url, idx) in modelValue" :key="url + idx" class="thumb">
        <el-image :src="fileUrl(url)" fit="cover" :preview-src-list="modelValue.map(fileUrl)" :initial-index="idx" preview-teleported class="thumb-img" />
        <button type="button" class="thumb-del" title="删除图片" @click="remove(idx)"><el-icon><Close /></el-icon></button>
        <span v-if="idx === 0" class="thumb-cover">封面</span>
      </div>

      <el-upload
        v-if="modelValue.length < limit"
        class="uploader"
        :show-file-list="false"
        :http-request="handleUpload"
        :before-upload="beforeUpload"
        accept="image/jpeg,image/png,image/gif,image/webp"
        multiple
      >
        <div class="upload-tile" :class="{ loading: uploading }">
          <el-icon :size="26"><Plus /></el-icon>
          <span>{{ uploading ? '上传中...' : '上传图片' }}</span>
        </div>
      </el-upload>
    </div>
    <p class="tip">最多上传 {{ limit }} 张，第一张为封面；支持 jpg / png / gif / webp，单张不超过 2MB</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { uploadImage } from '../api';
import { fileUrl } from '../api/request';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  limit: { type: Number, default: 5 }
});
const emit = defineEmits(['update:modelValue']);
const uploading = ref(false);

function beforeUpload(file) {
  const okType = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type);
  if (!okType) {
    ElMessage.error('仅支持 jpg / png / gif / webp 格式的图片');
    return false;
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.error('单张图片大小不能超过 2MB');
    return false;
  }
  if (props.modelValue.length >= props.limit) {
    ElMessage.warning(`最多上传 ${props.limit} 张图片`);
    return false;
  }
  return true;
}

async function handleUpload({ file }) {
  uploading.value = true;
  try {
    const data = await uploadImage(file);
    if (props.modelValue.length >= props.limit) {
      ElMessage.warning(`最多上传 ${props.limit} 张图片`);
      return;
    }
    emit('update:modelValue', [...props.modelValue, data.url]);
  } catch {
    /* 错误提示已由请求拦截器统一处理 */
  } finally {
    uploading.value = false;
  }
}

function remove(idx) {
  const next = [...props.modelValue];
  next.splice(idx, 1);
  emit('update:modelValue', next);
}
</script>

<style scoped>
.image-upload-root {
  width: 100%;
}
.image-upload {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.thumb {
  position: relative;
  width: 108px;
  height: 108px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--c-border);
}
.thumb-img {
  width: 100%;
  height: 100%;
}
.thumb-del {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.65);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.thumb-cover {
  position: absolute;
  left: 0;
  bottom: 0;
  padding: 1px 8px;
  font-size: 11px;
  color: #fff;
  background: var(--c-primary);
  border-top-right-radius: 8px;
}
.upload-tile {
  width: 108px;
  height: 108px;
  border: 1.5px dashed #cbd5e1;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: var(--c-muted);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  background: #fafafa;
}
.upload-tile:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
  background: var(--c-primary-light);
}
.tip {
  font-size: 12px;
  color: var(--c-muted);
  margin-top: 6px;
  line-height: 1.6;
}
</style>
