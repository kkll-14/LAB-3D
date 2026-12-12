import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'
import { getToken, logout } from '@/utils/auth'

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,
})

function handleUnauthorized(message) {
  ElMessage.error(message)
  logout()

  // 已经在登录页时不重复跳转
  if (router.currentRoute.value.path !== '/login') {
    router.push('/login')
  }
}

service.interceptors.request.use(
  (config) => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

service.interceptors.response.use(
  (res) => {
    const data = res.data

    if (data.code !== 200) {
      if (data.code === 401) {
        handleUnauthorized('登录状态已失效，请重新登录')
      } else {
        ElMessage.error(data.message || '请求失败')
      }
      return Promise.reject(data)
    }

    return data
  },
  (error) => {
    if (error.response) {
      const httpCode = error.response.status
      if (httpCode === 401) {
        handleUnauthorized('登录状态已失效，请重新登录')
      } else {
        ElMessage.error(error.response.data?.message || '请求失败')
      }
    } else {
      ElMessage.error('网络连接异常，请稍后重试')
    }
    return Promise.reject(error)
  },
)

export default service
