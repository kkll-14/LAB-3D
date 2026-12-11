import { createRouter, createWebHistory } from 'vue-router'
import { getToken, getUserInfo } from '@/utils/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/manager/home' },
    {
      path: '/manager',
      name: 'Layout',
      component: () => import('@/Layouts/Layout.vue'),
      children: [
        {
          path: 'home',
          name: 'Home',
          component: () => import('@/views/Home.vue'),
        },
        {
          path: 'profile',
          name: 'Profile',
          component: () => import('@/views/Profile.vue'),
        },
        {
          path: 'user',
          name: 'UserManage',
          component: () => import('@/views/User.vue'),
          meta: { roles: ['admin'] },
        },
        {
          path: 'lab',
          name: 'LabManage',
          component: () => import('@/views/Lab.vue'),
          meta: { roles: ['admin'] },
        },
        {
          path: 'equ',
          name: 'EquipmentManage',
          component: () => import('@/views/Equipment.vue'),
          meta: { roles: ['admin'] },
        },
        {
          path: 'ai-chat',
          name: 'AIChat',
          component: () => import('@/views/AIChat.vue')
        },
        {
          path: 'audit',
          name: 'ReservationAudit',
          component: () => import('@/views/Audit.vue'),
          meta: { roles: ['admin'] },
        },
        {
          path: 'lab-list',
          name: 'StudentLab',
          component: () => import('@/views/StudentLab.vue'),
          meta: { roles: ['student', 'admin'] },
        },
        {
          path: 'my-reservation',
          name: 'MyReservation',
          component: () => import('@/views/MyReservation.vue'),
          meta: { roles: ['student', 'admin'] },
        },
      ],
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('@/views/Register.vue'),
    },
  ],
})

router.beforeEach((to) => {
  if (to.path === '/login' || to.path === '/register') {
    return true
  }

  const token = getToken()
  if (!token) return '/login'

  const user = getUserInfo()
  const role = user?.role === 'admin' ? 'admin' : 'student'
  const roles = to.meta?.roles

  if (roles && !roles.includes(role)) {
    return role === 'admin' ? '/manager/home' : '/manager/lab-list'
  }

  return true
})

export default router
