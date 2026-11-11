import { createRouter, createWebHashHistory } from 'vue-router';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
    },
    {
      path: '/design-system',
      name: 'design-system',
      component: () => import('@/views/DesignSystemView.vue'),
    },
    /* 组件库：单页平铺（对齐旧 08 节），组件文件分节独立 */
    {
      path: '/components',
      name: 'components',
      component: () => import('@/views/ComponentsView.vue'),
    },
    {
      path: '/layout',
      name: 'layout',
      component: () => import('@/views/LayoutView.vue'),
    },
    /* 页面原型：侧栏切页 + 主区换内容，后续各业务页面在此逐个填充 */
    {
      path: '/pages',
      name: 'pages',
      component: () => import('@/views/PagesView.vue'),
    },
  ],
});
