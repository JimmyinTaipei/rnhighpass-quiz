'use client'

import { useRouter } from 'next/navigation'
import { useViewer } from '@/components/viewer/ViewerProvider'
import { clearLocalActivityOnLogout } from '@/lib/logout-cleanup'

export function LogoutButton() {
  const router = useRouter()
  const viewer = useViewer()

  const handleLogout = async () => {
    const { createClient } = await import('@/lib/supabase')
    const supabase = createClient()
    try {
      await supabase.auth.signOut()
    } finally {
      clearLocalActivityOnLogout()
      await viewer.refresh()
      router.refresh()
    }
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
