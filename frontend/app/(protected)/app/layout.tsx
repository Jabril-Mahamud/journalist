export const dynamic = 'force-dynamic'

import { Prefetcher } from './prefetcher'
import { AppShell } from '@/components/app-sidebar'
import { JournalActionsProvider } from '@/components/journal-actions'

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <JournalActionsProvider>
            <AppShell>
                <Prefetcher />
                {children}
            </AppShell>
        </JournalActionsProvider>
    )
}
