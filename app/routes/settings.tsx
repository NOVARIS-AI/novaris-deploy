import { useNavigate } from 'react-router';
import { Header } from '~/components/header/Header';
import { ControlPanel } from '~/components/@settings/core/ControlPanel';

export default function SettingsPage() {
  const navigate = useNavigate();

  return (
    <div className="novaris-app-shell">
      <Header />
      <main className="novaris-settings-route">
        <div className="novaris-settings-route-heading">
          <span className="novaris-eyebrow">NOVARIS CONTROL CENTER</span>
          <h1>Workspace settings</h1>
          <p>Manage your account, AI providers, editor preferences and connected services.</p>
        </div>
        <ControlPanel
          open
          onClose={() => navigate('/', { viewTransition: true })}
          onOpenDocs={() => window.open('https://github.com/NOVARIS-AI/novaris-deploy', '_blank', 'noopener,noreferrer')}
        />
      </main>
    </div>
  );
}
