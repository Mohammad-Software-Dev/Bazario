import Pusher, { type Channel } from 'pusher-js'

import { getAuthToken } from '@/lib/auth/auth-storage'
import { resolveApiBaseUrl } from '@/lib/api/http-client'

function getPusherConfig() {
  const key = import.meta.env.VITE_PUSHER_KEY ?? '886ffa931b99f50946be'
  const cluster = import.meta.env.VITE_PUSHER_CLUSTER ?? 'mt1'

  if (!key) {
    return null
  }

  return { key, cluster }
}

function getBroadcastAuthEndpoint() {
  const baseUrl = resolveApiBaseUrl().replace(/\/+$/, '')
  return `${baseUrl}/broadcasting/auth`
}

export interface RealtimeConnection {
  subscribe: (name: string, onSubscribed?: (channel: Channel) => void) => Channel | null
  unsubscribe: (name: string) => void
  destroy: () => void
}

// One Pusher connection per sign-in: the marketplace and the staff
// dashboard each authorize private channels with their own token.
export function createRealtimeConnection(getToken: () => string | null): RealtimeConnection {
  let client: Pusher | null = null

  function getClient() {
    const token = getToken()
    const config = getPusherConfig()

    if (!token || !config) {
      return null
    }

    if (client) {
      return client
    }

    client = new Pusher(config.key, {
      cluster: config.cluster,
      authEndpoint: getBroadcastAuthEndpoint(),
      auth: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    })

    return client
  }

  return {
    subscribe(name, onSubscribed) {
      const pusher = getClient()

      if (!pusher) {
        return null
      }

      const channel = pusher.subscribe(name)
      onSubscribed?.(channel)

      return channel
    },
    unsubscribe(name) {
      client?.unsubscribe(name)
    },
    destroy() {
      client?.disconnect()
      client = null
    },
  }
}

const marketplaceConnection = createRealtimeConnection(getAuthToken)

export const subscribePrivateChannel = marketplaceConnection.subscribe
export const unsubscribePrivateChannel = marketplaceConnection.unsubscribe
export const destroyPusherClient = marketplaceConnection.destroy
