import { twMerge } from 'tailwind-merge';
import { clsx, type ClassValue } from 'clsx';
import dayjs from 'dayjs';
import CryptoJS from 'crypto-js';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, format: string = 'YYYY-MM-DD HH:mm:ss') {
  return dayjs(date).format(format);
}

export function formatCurrency(amount: number, currency: string = 'CNY') {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

export function encryptData(data: string, key: string): string {
  return CryptoJS.AES.encrypt(data, key).toString();
}

export function decryptData(encryptedData: string, key: string): string {
  const bytes = CryptoJS.AES.decrypt(encryptedData, key);
  return bytes.toString(CryptoJS.enc.Utf8);
}

export function generateEncryptionKey(): string {
  return CryptoJS.lib.WordArray.random(32).toString();
}

export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    published: 'bg-blue-100 text-blue-800',
    bidding: 'bg-yellow-100 text-yellow-800',
    closed: 'bg-orange-100 text-orange-800',
    evaluating: 'bg-purple-100 text-purple-800',
    result: 'bg-green-100 text-green-800',
    contract: 'bg-indigo-100 text-indigo-800',
    completed: 'bg-emerald-100 text-emerald-800',
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-gray-100 text-gray-800',
    pending: 'bg-yellow-100 text-yellow-800',
    paid: 'bg-green-100 text-green-800',
    overdue: 'bg-red-100 text-red-800',
    in_progress: 'bg-blue-100 text-blue-800',
    delayed: 'bg-red-100 text-red-800',
    signed: 'bg-green-100 text-green-800',
    executing: 'bg-blue-100 text-blue-800',
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
}

export function getStatusText(status: string): string {
  const textMap: Record<string, string> = {
    draft: '草稿',
    published: '已发布',
    bidding: '投标中',
    closed: '已截标',
    evaluating: '评标中',
    result: '结果公示',
    contract: '合同执行',
    completed: '已完成',
    active: '正常',
    inactive: '停用',
    pending: '待处理',
    paid: '已支付',
    overdue: '逾期',
    in_progress: '进行中',
    delayed: '已延期',
    signed: '已签订',
    executing: '执行中',
    public: '公开招标',
    invited: '邀请招标',
    single_source: '单一来源',
    technical: '技术分',
    business: '商务分',
    price: '价格分',
  };
  return textMap[status] || status;
}

export function getRoleText(role: string): string {
  const roleMap: Record<string, string> = {
    admin: '系统管理员',
    buyer: '采购方',
    supplier: '供应商',
    judge: '评委',
  };
  return roleMap[role] || role;
}

export function calculateCountdown(deadline: string): string {
  const now = dayjs();
  const end = dayjs(deadline);
  const diff = end.diff(now);
  
  if (diff <= 0) return '已截止';
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (days > 0) return `${days}天${hours}小时`;
  if (hours > 0) return `${hours}小时${minutes}分钟`;
  return `${minutes}分钟`;
}

export function hashPassword(password: string): string {
  return CryptoJS.SHA256(password).toString();
}

export function verifyPassword(password: string, hash: string): boolean {
  return CryptoJS.SHA256(password).toString() === hash;
}
