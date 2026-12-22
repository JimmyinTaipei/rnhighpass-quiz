'use client'

import { useId, useState } from 'react'
import { buttonClass } from '@/components/ui/primitives'

interface GoogleLoginButtonProps {
  /** 登入完成後要回到的站內路徑，會交給 /auth/callback 處理 */
  next?: string
  /** 導覽列用的小尺寸樣式 */
  compact?: boolean
  /** 大尺寸時的層級：首頁「開始讀書」才是主要動作，登入用白底的次要樣式。
   *  主要樣式和全站主要按鈕一樣用粉彩底深字(深藍實心看起來比主要按鈕還重，會搶走層級) */
  tone?: 'primary' | 'secondary'
  /** 點擊登入前執行的選填回呼（回傳 false 時中止登入導頁，例如本機交卷快照寫入驗證失敗；回傳字串覆蓋 next 路徑） */
  onBeforeLogin?: () => string | false | void
  /** 放進格線時填滿所在欄位寬度（不套固定 220px） */
  fill?: boolean
}

export function GoogleLoginButton({ next, compact = false, tone = 'primary', onBeforeLogin, fill = false }: GoogleLoginButtonProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const errorId = useId()

  const handleLogin = async () => {
    if (pending) return
    const nextOverride = onBeforeLogin?.()
    if (nextOverride === false) return
    const resolvedNext = typeof nextOverride === 'string' && nextOverride ? nextOverride : next
    setPending(true)
    setError(null)
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const { createClient } = await import('@/lib/supabase')
      const supabase = createClient()
      const callback = new URL('/auth/callback', window.location.origin)
      if (resolvedNext) callback.searchParams.set('next', resolvedNext)
      const result = await Promise.race([
        supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: callback.toString(),
            queryParams: { prompt: 'select_account' },
            // Only navigate after this attempt succeeds, never after a timed-out attempt.
            skipBrowserRedirect: true,
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('連線逾時，請確認網路後再試一次')), 12000)
        }),
      ])
      if (result.error) throw result.error
      if (!result.data.url) throw new Error('未取得 Google 登入網址，請再試一次')
      window.location.assign(result.data.url)
    } catch (cause) {
      // 只顯示自己寫的中文說明；登入服務、網路或載入失敗的英文原文留在 console
      console.error('[login]', cause)
      const reason = cause instanceof Error && /[\u4e00-\u9fff]/.test(cause.message)
        ? cause.message
        : '請確認網路，或重新整理頁面後再試一次'
      setError(`無法開啟登入：${reason}`)
    } finally {
      if (timer !== undefined) clearTimeout(timer)
      setPending(false)
    }
  }

  return (
    <span className={compact ? 'relative inline-flex' : fill ? 'relative inline-flex w-full' : 'relative inline-flex w-full md:w-auto'}>
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        aria-describedby={error ? errorId : undefined}
        data-next={next || undefined}
        onClick={handleLogin}
        className={
          compact
            ? buttonClass({ variant: 'primary' })
            : tone === 'secondary'
              ? `flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-card px-5 text-ui font-medium text-blue-deep transition-colors hover:bg-hover${fill ? '' : ' md:w-[220px]'}`
              : buttonClass({ variant: 'primary', size: 'lg', className: fill ? 'h-12 w-full' : 'h-12 w-full md:w-[220px]' })
        }
      >
        {pending ? '開啟登入中…' : compact ? '登入' : '使用 Google 登入'}
      </button>
      {error && (
        <span id={errorId} role="alert" className="absolute top-full right-0 z-50 mt-2 w-64 rounded-btn bg-card p-3 text-left text-meta text-incorrect-ink shadow-pop">
          {error}
        </span>
      )}
    </span>
  )
}
