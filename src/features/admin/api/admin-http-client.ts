import axios, { AxiosError } from 'axios'

import { getAdminToken, useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { resolveApiBaseUrl } from '@/lib/api/http-client'
import i18n from '@/lib/i18n'
import { getAppLanguage } from '@/lib/i18n/format'

export const adminHttpClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

adminHttpClient.interceptors.request.use((config) => {
  const token = getAdminToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  config.headers['Accept-Language'] = getAppLanguage(i18n.resolvedLanguage ?? i18n.language)

  return config
})

adminHttpClient.interceptors.response.use(undefined, (error) => {
  // An expired or revoked token sends the admin back to the login screen.
  if (error instanceof AxiosError && error.response?.status === 401 && getAdminToken()) {
    useAdminSessionStore.getState().clearSession()
  }

  return Promise.reject(error)
})
