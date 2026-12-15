import { createClient } from '@/lib/supabase-server'
import { safeNextPath } from '@/lib/routes'
import { redirectWithinSite } from '@/lib/site-redirect'

// Google 登入後導回這裡,用授權碼換取 session 並寫入 cookie
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  // 相對轉址保留手機使用的 .local 主機；仍須排除 //host 等外站路徑。
  const next = safeNextPath(searchParams.get('next'))
  const authHeaders = new Headers()

  const finalize = (target: string) => {
    const res = redirectWithinSite(target)
    authHeaders.forEach((value, key) => {
      res.headers.set(key, value)
    })
    const cc = (res.headers.get('cache-control') ?? '').toLowerCase()
    if (!cc.includes('private') || !cc.includes('no-store')) {
      res.headers.set('Cache-Control', 'private, no-store')
    }
    return res
  }

  if (code) {
    try {
      const supabase = await createClient({ responseHeaders: authHeaders })
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return finalize(next)
    } catch {
      // 交換授權碼時斷線也提供相同的安全重試入口。
    }
  }

  return finalize(next === '/' ? '/?error=auth' : `/?error=auth&next=${encodeURIComponent(next)}`)
}
