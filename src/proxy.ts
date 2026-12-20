import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isInvalidDynamicRoute } from '@/lib/route-validation'
import { legacyMistakesRedirect } from '@/lib/routes'
import { isMockOnly } from '@/lib/site-mode'
import { redirectFromProxy } from '@/lib/site-redirect'
import { PREVIEW_CACHE } from '@/lib/chapter-reading/policy'
import { mergedKnowledgeTableRedirect } from '@/lib/table-pairs'

const PROXY_AUTH_TIMEOUT_MS = 3500
const NOINDEX_HEADER_VALUE = 'noindex, nofollow'

function normalizeHostname(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim().toLowerCase()
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']')
    return end > 0 ? trimmed.slice(1, end) : trimmed
  }
  const colon = trimmed.indexOf(':')
  return colon >= 0 ? trimmed.slice(0, colon) : trimmed
}

/**
 * 判斷主機名稱是否必須強制帶 `X-Robots-Tag: noindex, nofollow`：
 * - `*.workers.dev`（含預覽網址）避免與正式站重複收錄
 * - `exam.rnhighpass.com` 模擬考獨立子網域維持不收錄，搜尋權重集中到 `quiz.rnhighpass.com`
 */
export function shouldNoindexHost(rawHost: string | null | undefined): boolean {
  const host = normalizeHostname(rawHost)
  if (!host) return false
  return host === 'exam.rnhighpass.com' || host === 'workers.dev' || host.endsWith('.workers.dev')
}

function shouldApplyNoindex(request: NextRequest): boolean {
  return (
    isMockOnly() ||
    shouldNoindexHost(request.nextUrl.hostname) ||
    shouldNoindexHost(request.headers.get('host'))
  )
}

function applyNoindexHeader(request: NextRequest, response: NextResponse): NextResponse {
  if (shouldApplyNoindex(request)) {
    response.headers.set('X-Robots-Tag', NOINDEX_HEADER_VALUE)
  }
  return response
}

function fetchWithTimeout(input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('Supabase auth timeout')), PROXY_AUTH_TIMEOUT_MS)
  const upstream = init?.signal
  const onUpstreamAbort = () => controller.abort(upstream?.reason)

  if (upstream) {
    if (upstream.aborted) {
      clearTimeout(timer)
      controller.abort(upstream.reason)
    } else {
      upstream.addEventListener('abort', onUpstreamAbort, { once: true })
    }
  }

  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    clearTimeout(timer)
    upstream?.removeEventListener('abort', onUpstreamAbort)
  })
}

// Next.js 16 把 middleware.ts 改名為 proxy.ts(export 函式名稱也改成 proxy)。
// 這裡負責每個請求前刷新 Supabase session,維持登入狀態。
export async function proxy(request: NextRequest) {
  return applyNoindexHeader(request, await handleProxy(request))
}

async function handleProxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl

  // 樣章不刷新 session。RSC 的 notFound() 可能以 HTTP 200 傳回，先攔未授權請求，頁面仍獨立驗權。
  if (pathname === '/dev/chapter-sample' || pathname.startsWith('/dev/chapter-sample/')) {
    const sample = !isMockOnly() && /^\/dev\/chapter-sample\/(390|403)$/.test(pathname)
      && (request.method === 'GET' || request.method === 'HEAD')
    const allowed = sample && await import('@/lib/dev-mode')
      .then(({ getDevMode }) => getDevMode('read-only'))
      .catch(() => false)
    const response = allowed ? NextResponse.next() : new NextResponse('Not Found', { status: 404 })
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  }

  // 模擬考站：只有 /mock-exam 存在，其餘路徑一律導回模擬考。
  // 這個模式沒有登入功能，也就不需要刷新 Supabase session。
  if (isMockOnly()) {
    if (pathname === '/mock-exam' || pathname.startsWith('/mock-exam/')) {
      if (await isInvalidDynamicRoute(pathname)) {
        return NextResponse.rewrite(new URL('/__not-found', request.url))
      }
      return NextResponse.next({ request })
    }
    return redirectFromProxy('/mock-exam', request)
  }

  // 正式環境直接對其餘 /dev/* 回傳 HTTP 404，不渲染頁面也不刷新 Supabase session
  // （避免 (site)/loading.tsx 串流成 200 soft-404 並露出 <title>）；開發環境照舊，/admin/* 不動。
  if (process.env.NODE_ENV === 'production') {
    if (pathname === '/dev' || pathname.startsWith('/dev/')) {
      return new NextResponse('Not Found', {
        status: 404,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      })
    }
  }

  // /k/<slug> 是公開知識面板入口，不需要刷新 Supabase session；
  // 先檢查 slug 是否存在（無效改寫到 404，有效直接放行避免打 Supabase 或帶 Set-Cookie）
  if (pathname === '/k' || pathname.startsWith('/k/')) {
    if (await isInvalidDynamicRoute(pathname)) {
      return NextResponse.rewrite(new URL('/__not-found', request.url))
    }
    return NextResponse.next({ request })
  }

  // 只收緊快取，頁面、slot、分段各自驗權。預覽請求不刷新 session。
  const api = pathname.startsWith('/api/chapter-reading/')
  const candidate = /^\/chapters\/\d+\/?$/.test(pathname) &&
    (request.cookies.get('devmode')?.value === '1' || request.nextUrl.searchParams.has('previewReading')) &&
    request.nextUrl.searchParams.get('view') !== 'quiz' && request.nextUrl.searchParams.get('legacy') !== '1'
  if (api || candidate) {
    const response = !api && await isInvalidDynamicRoute(pathname)
      ? NextResponse.rewrite(new URL('/__not-found', request.url)) : NextResponse.next()
    response.headers.set('Cache-Control', PREVIEW_CACHE)
    return response
  }

  // 已合併的知識頁表格網址 `/tables/knowledge/<kb-…>` 307 轉到比較表正式頁 `/tables/<tbl_…>`（公開頁，免先打一次 Supabase）
  const canonicalTableTarget = mergedKnowledgeTableRedirect(pathname, request.nextUrl.search)
  if (canonicalTableTarget) {
    return redirectFromProxy(canonicalTableTarget, request)
  }

  // 動態內容路由預先驗證靜態索引（D-2）：避免 (site)/loading.tsx 與 mock-exam/loading.tsx
  // 在 page 呼叫 notFound() 前先串流成 HTTP 200 soft-404，同時省下對無效網址的 Supabase 驗證請求。
  if (await isInvalidDynamicRoute(pathname)) {
    return NextResponse.rewrite(new URL('/__not-found', request.url))
  }

  const runtimeServerEnv = (key: string, buildFallback: string | undefined) => process.env[key] || buildFallback
  const supabaseUrl = runtimeServerEnv('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
  const supabaseAnonKey = runtimeServerEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

  // Supabase 專案尚未設定(.env.local 空白)時：開發模式放行避免卡住本機開發，
  // 正式環境直接記錄錯誤並回 500，不靜默放行受保護頁面
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === 'production') {
      console.error(
        '[proxy] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in production',
      )
      return new NextResponse('Service configuration error', {
        status: 500,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      })
    }
    return NextResponse.next({ request })
  }

  let response = NextResponse.next({ request })
  const authResponseHeaders = new Map<string, string>()
  let wroteAuthCookies = false

  const applyAuthCacheHeaders = (target: NextResponse): NextResponse => {
    for (const [key, value] of authResponseHeaders) {
      target.headers.set(key, value)
    }
    const hasSetCookie = wroteAuthCookies || target.headers.has('set-cookie')
    if (hasSetCookie) {
      const cc = (target.headers.get('cache-control') ?? '').toLowerCase()
      if (!cc.includes('private') || !cc.includes('no-store')) {
        target.headers.set('Cache-Control', 'private, no-store')
      }
    }
    return target
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: { fetch: fetchWithTimeout },
      cookieOptions: { secure: process.env.NODE_ENV === 'production' },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          if (cookiesToSet.length > 0) wroteAuthCookies = true
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
          if (headers) {
            for (const [key, value] of Object.entries(headers)) {
              authResponseHeaders.set(key, value)
            }
          }
          applyAuthCacheHeaders(response)
        },
      },
    }
  )

  // 觸發 token 刷新(過期時會透過 setAll 寫回新 cookie)；外加短逾時與 try/catch，
  // Supabase 變慢或故障時公開頁降級為未登入繼續渲染，避免整頁 500（K-1）。
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  try {
    const claimsPromise = supabase.auth.getClaims()
    // 若 Promise.race 先由逾時結束，確保後續 rejection 不會變成 unhandledRejection
    claimsPromise.catch(() => {})
    const result = await Promise.race([
      claimsPromise,
      new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), PROXY_AUTH_TIMEOUT_MS + 500)
      }),
    ])
    if (result === null) {
      console.warn('[proxy] getClaims timed out; degrading to unauthenticated')
    } else if (result.error) {
      console.warn('[proxy] getClaims returned error; degrading to unauthenticated')
    }
  } catch (err) {
    console.warn(
      '[proxy] getClaims failed; degrading to unauthenticated:',
      err instanceof Error ? err.message : 'unknown',
    )
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId)
  }

  // 舊版「我的題本」收藏分頁網址轉到「收藏本」(未登入也會先轉成新網址，登入後直接落到新頁)
  const { searchParams } = request.nextUrl
  const legacyTarget = legacyMistakesRedirect(pathname, searchParams)
  if (legacyTarget) {
    const redirectResponse = redirectFromProxy(legacyTarget, request)
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie)
    })
    return applyAuthCacheHeaders(redirectResponse)
  }

  // 錯題管理、測驗、收藏本與統計皆在各頁驗身分，訪客只顯示登入說明，不在 proxy 強制導走。

  return applyAuthCacheHeaders(response)
}

export const config = {
  matcher: [
    // 知識頁(/learn/<slug>)、比較表 API(/api/tables/…)、續答靜態題庫 API(/api/quiz/resume-questions)與靜態檔／資料
    // (manifest.webmanifest、robots.txt、sitemap.xml、quiz-index.json、knowledge-data、content-data、search-data)
    // 是公開內容，不需要刷新 session；跳過 proxy 以免每次請求跑 Supabase 驗證或帶上 Set-Cookie 導致 CDN 不快取；
    // /k/<slug> 進 proxy 只做靜態 slug 驗證（無效回 404、有效立即放行不碰 Supabase）；
    // /learn/<slug>/quiz 與需要保護的路徑仍會經過
    '/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|quiz-index\\.json$|learn/[^/]+/?$|knowledge-data/|content-data/|search-data/|api/tables/|api/quiz/resume-questions$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
