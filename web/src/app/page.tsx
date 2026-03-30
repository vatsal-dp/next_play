import { GuestBadge } from '@/components/auth/guest-badge';
import { SessionGuard } from '@/components/auth/session-guard';
import { BoardView } from '@/components/board/board-view';

export default function Home() {
  return (
    <div className="app-root">
      <div className="ambient-glow" aria-hidden="true" />

      <header className="app-header">
        <div className="header-copy">
          <p className="eyebrow">Next Play Games Assessment</p>
          <h1>Task Command Board</h1>
          <p className="header-kicker">Mission Control UI - Guest Session</p>
        </div>

        <div className="header-actions auth-ready">
          <GuestBadge />
          <button type="button" className="btn ghost" disabled>
            Filters Locked
          </button>
        </div>
      </header>

      <SessionGuard>
        <BoardView />
      </SessionGuard>
    </div>
  );
}
