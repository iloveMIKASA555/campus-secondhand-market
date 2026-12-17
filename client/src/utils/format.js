/** 价格格式化 */
export function formatPrice(n) {
  return `¥${Number(n || 0).toFixed(2)}`;
}

function toDate(s) {
  if (!s) return null;
  const d = new Date(String(s).replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 相对时间：刚刚 / x 分钟前 / x 小时前 / x 天前 / 日期 */
export function timeAgo(s) {
  const d = toDate(s);
  if (!d) return '';
  const diff = Date.now() - d.getTime();
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 24 * 3600 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 7 * 24 * 3600 * 1000) return `${Math.floor(diff / 86400000)} 天前`;
  return String(s).slice(0, 10);
}

/** 日期时间：YYYY-MM-DD HH:mm */
export function formatDateTime(s) {
  if (!s) return '';
  return String(s).slice(0, 16);
}

export function formatDate(s) {
  if (!s) return '';
  return String(s).slice(0, 10);
}

/* ---------- 状态映射 ---------- */
export const CONDITION_LIST = ['全新', '九成新', '八成新', '七成新及以下'];

export const PRODUCT_STATUS = {
  on_sale: { label: '在售', type: 'success' },
  locked: { label: '交易中', type: 'warning' },
  sold: { label: '已售出', type: 'info' },
  off_shelf: { label: '已下架', type: 'info' },
  violation: { label: '违规下架', type: 'danger' }
};

export const ORDER_STATUS = {
  pending: { label: '待卖家确认', type: 'warning' },
  confirmed: { label: '待完成交易', type: 'primary' },
  completed: { label: '已完成', type: 'success' },
  cancelled: { label: '已取消', type: 'info' }
};

export const TRADE_TYPE = {
  meet: '当面交易',
  pickup: '校内自提'
};

export function productStatusLabel(status) {
  return PRODUCT_STATUS[status]?.label || status;
}
