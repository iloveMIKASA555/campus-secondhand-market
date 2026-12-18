<template>
  <div class="dashboard" v-loading="loading">
    <!-- 统计卡片 -->
    <div class="stat-cards">
      <div class="s-card" v-for="c in cards" :key="c.key">
        <div class="s-icon" :style="{ background: c.bg, color: c.color }"><el-icon :size="26"><component :is="c.icon" /></el-icon></div>
        <div class="s-info">
          <span class="s-label">{{ c.label }}</span>
          <strong class="s-value">{{ c.value }}</strong>
          <span class="s-sub">{{ c.sub }}</span>
        </div>
      </div>
    </div>

    <!-- 图表 -->
    <div class="chart-grid">
      <div class="card chart-card">
        <h3>各分类在售商品分布</h3>
        <div ref="pieRef" class="chart"></div>
      </div>
      <div class="card chart-card">
        <h3>订单状态分布</h3>
        <div ref="statusRef" class="chart"></div>
      </div>
      <div class="card chart-card wide">
        <h3>近 7 天新增商品与完成订单</h3>
        <div ref="lineRef" class="chart"></div>
      </div>
      <div class="card chart-card wide">
        <h3>近 7 天成交额（元）</h3>
        <div ref="barRef" class="chart"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as echarts from 'echarts/core';
import { PieChart, LineChart, BarChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent, GridComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import * as api from '../../api';

echarts.use([PieChart, LineChart, BarChart, TooltipComponent, LegendComponent, GridComponent, CanvasRenderer]);
import { formatPrice } from '../../utils/format';

const loading = ref(true);
const stats = reactive({ cards: {}, categoryDist: [], trend: [], statusDist: [] });

const pieRef = ref();
const statusRef = ref();
const lineRef = ref();
const barRef = ref();
const charts = [];

const PALETTE = ['#16A085', '#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#0D9488', '#6366F1'];

const cards = computed(() => {
  const c = stats.cards || {};
  return [
    { key: 'user', icon: 'User', label: '注册用户', value: c.userCount ?? 0, sub: '位在校同学', bg: '#e8f6f3', color: '#16a085' },
    { key: 'product', icon: 'Goods', label: '在售商品', value: c.onSaleCount ?? 0, sub: `商品总数 ${c.productCount ?? 0} 件`, bg: '#fff3ea', color: '#ff8a3d' },
    { key: 'order', icon: 'Tickets', label: '累计订单', value: c.orderCount ?? 0, sub: `已完成 ${c.completedCount ?? 0} 笔`, bg: '#e0f2fe', color: '#0284c7' },
    { key: 'amount', icon: 'Wallet', label: '累计成交额', value: formatPrice(c.totalAmount ?? 0), sub: '已完成订单成交金额', bg: '#f3e8ff', color: '#7c3aed' }
  ];
});

function initChart(el, option) {
  if (!el) return null;
  const chart = echarts.init(el);
  chart.setOption(option);
  charts.push(chart);
  return chart;
}

function renderCharts() {
  // 1. 分类饼图（关闭入场/缩放动画，避免扇区标签在重绘瞬间错位）
  initChart(pieRef.value, {
    animation: false,
    color: PALETTE,
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 件（{d}%）' },
    legend: { bottom: 0, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { color: '#6b7280' } },
    series: [
      {
        name: '在售商品',
        type: 'pie',
        radius: ['42%', '66%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { formatter: '{b}\n{c} 件', color: '#374151', fontSize: 12 },
        data: stats.categoryDist.length ? stats.categoryDist : [{ name: '暂无数据', value: 0 }]
      }
    ]
  });

  // 2. 订单状态环形图
  const statusColors = { 待确认: '#F59E0B', 待完成: '#0EA5E9', 已完成: '#16A085', 已取消: '#9CA3AF' };
  initChart(statusRef.value, {
    tooltip: { trigger: 'item', formatter: '{b}：{c} 笔（{d}%）' },
    legend: { bottom: 0, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { color: '#6b7280' } },
    series: [
      {
        name: '订单状态',
        type: 'pie',
        radius: ['48%', '70%'],
        center: ['50%', '44%'],
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { formatter: '{b}\n{c} 笔', color: '#374151', fontSize: 12 },
        data: (stats.statusDist.length ? stats.statusDist : [{ name: '暂无数据', value: 0 }]).map((d) => ({
          ...d,
          itemStyle: { color: statusColors[d.name] || '#16A085' }
        }))
      }
    ]
  });

  // 3. 近 7 天折线图
  const dates = stats.trend.map((t) => t.date);
  initChart(lineRef.value, {
    color: ['#16A085', '#FF8A3D'],
    tooltip: { trigger: 'axis' },
    legend: { top: 0, right: 10, icon: 'roundRect', textStyle: { color: '#6b7280' } },
    grid: { left: 40, right: 24, top: 44, bottom: 30 },
    xAxis: { type: 'category', boundaryGap: false, data: dates, axisLine: { lineStyle: { color: '#d1d5db' } }, axisLabel: { color: '#6b7280' } },
    yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { type: 'dashed', color: '#e5e7eb' } }, axisLabel: { color: '#6b7280' } },
    series: [
      {
        name: '新增商品',
        type: 'line',
        smooth: true,
        symbolSize: 7,
        lineStyle: { width: 3 },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(22,160,133,0.25)' }, { offset: 1, color: 'rgba(22,160,133,0.02)' }]) },
        data: stats.trend.map((t) => t.products)
      },
      {
        name: '完成订单',
        type: 'line',
        smooth: true,
        symbolSize: 7,
        lineStyle: { width: 3 },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255,138,61,0.22)' }, { offset: 1, color: 'rgba(255,138,61,0.02)' }]) },
        data: stats.trend.map((t) => t.orders)
      }
    ]
  });

  // 4. 近 7 天成交额柱状图
  initChart(barRef.value, {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v) => `¥${Number(v).toFixed(2)}` },
    grid: { left: 56, right: 24, top: 24, bottom: 30 },
    xAxis: { type: 'category', data: dates, axisLine: { lineStyle: { color: '#d1d5db' } }, axisLabel: { color: '#6b7280' } },
    yAxis: { type: 'value', splitLine: { lineStyle: { type: 'dashed', color: '#e5e7eb' } }, axisLabel: { color: '#6b7280' } },
    series: [
      {
        name: '成交额',
        type: 'bar',
        barWidth: 26,
        itemStyle: { borderRadius: [8, 8, 0, 0], color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#FF9D5C' }, { offset: 1, color: '#FF8A3D' }]) },
        label: { show: true, position: 'top', color: '#FF8A3D', fontWeight: 600, formatter: (p) => (p.value > 0 ? `¥${p.value}` : '') },
        data: stats.trend.map((t) => t.amount)
      }
    ]
  });
}

function handleResize() {
  // 缩放时关闭过渡动画，避免重绘过程中出现短暂的空图表
  charts.forEach((c) => c.resize({ animation: { duration: 0 } }));
}

let initTimer = null;

onMounted(async () => {
  try {
    const data = await api.getStats();
    stats.cards = data.cards;
    stats.categoryDist = data.categoryDist;
    stats.statusDist = data.statusDist;
    stats.trend = data.trend;
  } catch {
    /* 已提示 */
  } finally {
    loading.value = false;
  }
  await nextTick();
  renderCharts();
  // 页面切换动画结束、布局稳定后再重绘一次，避免图表初始化时容器宽度尚未就绪
  initTimer = setTimeout(handleResize, 400);
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  clearTimeout(initTimer);
  window.removeEventListener('resize', handleResize);
  charts.forEach((c) => c.dispose());
});
</script>

<style scoped>
.dashboard {
  min-height: 400px;
}
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 18px;
}
.s-card {
  background: #fff;
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  transition: transform 0.2s, box-shadow 0.2s;
}
.s-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}
.s-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  flex-shrink: 0;
}
.s-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.s-label {
  font-size: 13px;
  color: var(--c-muted);
}
.s-value {
  font-size: 24px;
  line-height: 1.3;
  color: var(--c-title);
}
.s-sub {
  font-size: 12px;
  color: #9ca3af;
}
.chart-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.chart-card {
  padding: 18px 18px 10px;
}
.chart-card.wide {
  grid-column: span 2;
}
.chart-card h3 {
  font-size: 15px;
  margin-bottom: 6px;
  padding-left: 10px;
  border-left: 3px solid var(--c-primary);
  line-height: 1.3;
}
.chart {
  width: 100%;
  height: 300px;
}
@media (max-width: 1100px) {
  .stat-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 768px) {
  .stat-cards {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .chart-grid {
    grid-template-columns: 1fr;
  }
  .chart-card.wide {
    grid-column: span 1;
  }
  .chart {
    height: 260px;
  }
}
</style>
