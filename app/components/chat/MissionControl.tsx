import { useEffect, useState } from 'react';
import { workbenchStore, type WorkbenchViewType } from '~/lib/stores/workbench';

type MissionAction = {
  id: string;
  label: string;
  detail: string;
  icon: string;
  run: () => void;
};

export function MissionControl() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');

  const openView = (view: WorkbenchViewType) => {
    workbenchStore.showWorkbench.set(true);
    workbenchStore.selectWorkbenchView(view, { userInitiated: true });
  };

  const actions: MissionAction[] = [
    {
      id: 'preview',
      label: 'Open Preview',
      detail: 'View the running application',
      icon: 'i-ph:eye',
      run: () => openView('preview'),
    },
    {
      id: 'code',
      label: 'Open Code',
      detail: 'Edit project files',
      icon: 'i-ph:code',
      run: () => openView('code'),
    },
    {
      id: 'design',
      label: 'Design Inspector',
      detail: 'Select and edit elements in the live Preview',
      icon: 'i-ph:paint-brush',
      run: () => {
        workbenchStore.designMode.set(true);
        openView('preview');
      },
    },
    {
      id: 'logs',
      label: 'Open Logs',
      detail: 'Show the integrated terminal and runtime output',
      icon: 'i-ph:terminal-window',
      run: () => {
        workbenchStore.showWorkbench.set(true);
        workbenchStore.toggleTerminal(true);
      },
    },
    {
      id: 'diff',
      label: 'Review Changes',
      detail: 'Inspect modified files',
      icon: 'i-ph:git-diff',
      run: () => openView('diff'),
    },
  ];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        setQuery('');
      }

      if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredActions = actions.filter((action) =>
    `${action.label} ${action.detail}`.toLowerCase().includes(query.toLowerCase()),
  );

  const runAction = (action: MissionAction) => {
    action.run();
    setPaletteOpen(false);
    setQuery('');
  };

  return (
    <>
      <nav className="novaris-mission-rail" aria-label="Workspace navigation">
        <span className="novaris-rail-label">WORKSPACE</span>
        <button type="button" title="Preview" aria-label="Open Preview" onClick={() => openView('preview')}>
          <i className="i-ph:eye" />
          <span>Preview</span>
        </button>
        <button type="button" title="Code" aria-label="Open Code" onClick={() => openView('code')}>
          <i className="i-ph:code" />
          <span>Code</span>
        </button>
        <button
          type="button"
          title="Design inspector"
          aria-label="Open Design Inspector"
          onClick={() => {
            workbenchStore.designMode.set(true);
            openView('preview');
          }}
        >
          <i className="i-ph:paint-brush" />
          <span>Design</span>
        </button>
        <button
          type="button"
          title="Logs"
          aria-label="Open Logs"
          onClick={() => {
            workbenchStore.showWorkbench.set(true);
            workbenchStore.toggleTerminal(true);
          }}
        >
          <i className="i-ph:terminal-window" />
          <span>Logs</span>
        </button>
        <div className="novaris-rail-spacer" />
        <button
          type="button"
          title="Command menu (Ctrl+K)"
          aria-label="Open command menu"
          onClick={() => setPaletteOpen(true)}
        >
          <i className="i-ph:command" />
          <span>Commands</span>
        </button>
      </nav>

      {paletteOpen && (
        <div
          className="novaris-command-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setPaletteOpen(false);
            }
          }}
        >
          <section className="novaris-command-palette" role="dialog" aria-modal="true" aria-label="Command menu">
            <div className="novaris-command-search">
              <i className="i-ph:magnifying-glass" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search commands and workspace views…"
                aria-label="Search commands"
              />
              <kbd>ESC</kbd>
            </div>
            <div className="novaris-command-caption">NAVIGATE WORKSPACE</div>
            <div className="novaris-command-results">
              {filteredActions.map((action) => (
                <button type="button" key={action.id} onClick={() => runAction(action)}>
                  <span className="novaris-command-icon">
                    <i className={action.icon} />
                  </span>
                  <span className="novaris-command-copy">
                    <strong>{action.label}</strong>
                    <small>{action.detail}</small>
                  </span>
                  <i className="i-ph:arrow-up-right novaris-command-arrow" />
                </button>
              ))}
              {filteredActions.length === 0 && <p className="novaris-command-empty">No matching commands.</p>}
            </div>
            <footer>
              <span>
                <kbd>CTRL</kbd> + <kbd>K</kbd> to toggle
              </span>
              <span>
                <kbd>ESC</kbd> to close
              </span>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
