'use client'

import { useRouter } from 'next/navigation'

export function LogoutButton() {
  const router = useRouter()

  const handleLogout = async () => {
    const { createClient } = await import('@/lib/supabase')
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
  }

  return (
    <button
      onClick={handleLogout}
      type="button"
      className="relative text-meta text-blue-deep underline after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']"
    >
      登出
    </button>
  )
}
