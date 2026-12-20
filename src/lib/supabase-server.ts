import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export interface CreateServerClientOptions {
  /** Route Handler 若需把 Supabase setAll 提供的快取控制標頭套到實際回應，傳入此 Headers 收集 */
  responseHeaders?: Headers
  /** 唯讀預覽禁止更新 session，過期時視為未登入 */
  readOnly?: boolean
}

function runtimeServerEnv(key: string, buildFallback: string | undefined): string {
  return process.env[key] || buildFallback!
}

// Server 端(Server Component / Route Handler)使用的 Supabase client。
// setAll 包 try/catch:在 Server Component 裡呼叫會因為無法寫入 response 而丟錯,
// 可以忽略——真正的 session 刷新交給 src/proxy.ts 處理。
export async function createClient(options?: CreateServerClientOptions) {
  const cookieStore = await cookies()
  const supabaseUrl = runtimeServerEnv('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
  const supabaseAnonKey = runtimeServerEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: options?.readOnly ? {
        fetch: (input, init) => {
          const method = init?.method ?? (input instanceof Request ? input.method : 'GET')
          if (method !== 'GET' && method !== 'HEAD') {
            return Promise.resolve(Response.json({ message: 'Read only' }, { status: 403 }))
          }
          return fetch(input, { ...init, cache: 'no-store' })
        },
      } : undefined,
      cookieOptions: { secure: process.env.NODE_ENV === 'production' },
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet, headers) {
          if (options?.readOnly) return
          try {
            cookiesToSet.forEach(({ name, value, options: cookieOpts }) =>
              cookieStore.set(name, value, cookieOpts)
            )
          } catch {
            // Server Component 呼叫時預期會丟錯,可忽略
          }
          if (options?.responseHeaders) {
            if (headers) {
              for (const [key, value] of Object.entries(headers)) {
                options.responseHeaders.set(key, value)
              }
            }
            if (cookiesToSet.length > 0) {
              const cc = (options.responseHeaders.get('cache-control') ?? '').toLowerCase()
              if (!cc.includes('private') || !cc.includes('no-store')) {
                options.responseHeaders.set('Cache-Control', 'private, no-store')
              }
            }
          }
        },
      },
    }
  )
}
