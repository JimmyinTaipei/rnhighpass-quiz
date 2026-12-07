import { createBrowserClient } from '@supabase/ssr'

// 瀏覽器端使用的 Supabase client
// 環境變數需在 .env.local 設定(見 .env.local.example)
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { secure: process.env.NODE_ENV === 'production' },
    }
  )
}
