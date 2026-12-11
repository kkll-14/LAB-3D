import request from '@/utils/request'

/**
 * 用户登录。
 * data：{ username: string, password: string }
 * 成功时 Promise 解析为后端业务 JSON：{ code, message, data }
 */
export function loginApi(data) {
  return request({
    url: '/api/auth/login',
    method: 'post',
    data,
  })
}

/**
 * 用户注册。
 * data：{ username, password, confirm_password, name? }
 */
export function registerApi(data) {
  return request({
    url: '/api/auth/register',
    method: 'post',
    data,
  })
}
