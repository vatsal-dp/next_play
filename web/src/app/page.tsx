const INITIAL_COLUMNS = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'in_review', title: 'In Review' },
  { id: 'done', title: 'Done' },
] as const;

export default function Home() {
  return (
    <div className="app-root">
      <div className="ambient-glow" aria-hidden="true" />

      <header className="app-header">
        <div>
          <p className="eyebrow">Next Play Games Assessment</p>
          <h1>Task Command Board</h1>
        </div>

        <div className="header-actions">
          <button type="button" className="btn ghost" disabled>
            Filters
          </button>
          <button type="button" className="btn primary" disabled>
            + New Task
          </button>
        </div>
      </header>

      <main className="board-layout">
        <aside className="sidebar-card" aria-label="Board summary">
          <h2>Overview</h2>
          <ul>
            <li>
              <span>Total tasks</span>
              <strong>0</strong>
            </li>
            <li>
              <span>In progress</span>
              <strong>0</strong>
            </li>
            <li>
              <span>Completed</span>
              <strong>0</strong>
            </li>
          </ul>
          <p>
            This shell establishes the design system and structure for the full drag-and-drop board.
          </p>
        </aside>

        <section className="kanban-grid" aria-label="Kanban board">
          {INITIAL_COLUMNS.map((column) => (
            <article key={column.id} className="column-card" aria-label={`${column.title} column`}>
              <div className="column-head">
                <h3>{column.title}</h3>
                <span className="pill">0</span>
              </div>

              <div className="empty-dropzone" role="status">
                <p>No tasks yet</p>
                <small>Cards will appear here after creation.</small>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
