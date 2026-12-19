/**
 * Eastrong Dashboard 预览模式
 *
 * 仅开发服务器允许用 ?preview=1 启动独立的演示页面。
 * 模式在应用启动时确定，去掉参数并刷新即退出，不跨页面加载复用模拟会话。
 */
import { EASTRONG_BRAND } from '@/constants/eastrongDashboardMock'

const DESIGN_MENU_KEY = 'eastrong_design_menu'
export const previewMode = import.meta.env.DEV && typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === '1'

/**
 * 是否启用设计稿左侧菜单（正常登录模式也生效）
 * 默认开启；设置 localStorage 该项为 '0' 可恢复项目原有菜单。
 */
export function useDesignMenu() {
  if (typeof window === 'undefined') {
    return true
  }
  return localStorage.getItem(DESIGN_MENU_KEY) !== '0'
}

/** mock 的左侧菜单（对应设计稿，已移除 Invoices & Profit、Documents） */
export function previewMenus() {
  // path 指向四份静态页面的真实路由，点击可切换。
  const menus = [
    { code: 'dashboard', titleKey: '$vuetify.custom.eastrong.menu.dashboard', icon: 'mdi-view-dashboard', path: '/', order: 0 },
    { code: 'shipments', titleKey: '$vuetify.custom.eastrong.menu.shipments', icon: 'mdi-package-variant-closed', path: '/shipments', order: 1 },
    { code: 'analytics', titleKey: '$vuetify.custom.eastrong.menu.analytics', icon: 'mdi-chart-bar', path: '/analytics', order: 2 },
    { code: 'uploadCenter', titleKey: '$vuetify.custom.eastrong.menu.uploadCenter', icon: 'mdi-cloud-upload-outline', path: '/upload-center', order: 3 },
    { code: 'settings', titleKey: '$vuetify.custom.eastrong.menu.settings', icon: 'mdi-cog-outline', path: '/settings', order: 4 },
  ]
  return menus.map(menu => ({ ...menu, title: menu.titleKey, children: [] }))
}

const previewRoutes = new Set(previewMenus().map(menu => menu.code))

export function previewNavigation(to) {
  if (!previewRoutes.has(to.name)) {
    return { name: 'dashboard', query: { preview: '1' } }
  }
  if (to.query.preview === '1') {
    return true
  }
  return { path: to.path, query: { ...to.query, preview: '1' }, hash: to.hash }
}

/** mock 的会话信息（供顶部头像 / 品牌区展示） */
export function previewUserSession() {
  return {
    full_name: EASTRONG_BRAND.name,
    login_name: 'admin',
    email_address: 'admin@eastrong.com',
    org_header_code: 'EASTRONG',
    org_header_name: EASTRONG_BRAND.subtitle,
    company_pk: 1,
    branch_pk: 1,
  }
}

/** mock 的 app config */
export function previewConfig() {
  return {
    auth: { allPermissions: {}, grantedPermissions: {} },
    localization: { currentCulture: {}, currentLanguage: {}, languages: [], sources: [], values: {} },
    setting: { values: {} },
    custom: {
      isAuthenticated: true,
      userSession: previewUserSession(),
      defaultSourceName: '',
    },
  }
}
