import { GuestBadge } from '@/components/auth/guest-badge';
import { SessionGuard } from '@/components/auth/session-guard';
import { BoardView } from '@/components/board/board-view';

export default function Home() {
  return (
    <div className="app-root">
      <div className="ambient-glow" aria-hidden="true" />

      <header className="app-header">
        <div>
          <p className="eyebrow">Next Play Games Assessment</p>
          <h1>Task Command Board</h1>
        </div>

        <div className="header-actions auth-ready">
          <GuestBadge />
          <button type="button" className="btn ghost" disabled>
            Filters
          </button>
          <button type="button" className="btn primary" disabled>
            + New Task
          </button>
        </div>
      </header>

      <SessionGuard>
        <BoardView />
      </SessionGuard>
    </div>
  );
}
