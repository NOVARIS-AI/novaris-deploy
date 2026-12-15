import { useNavigate } from 'react-router';
import { ControlPanel } from '~/components/@settings/core/ControlPanel';

export default function SettingsPage() {
  const navigate = useNavigate();

  return (
    <main className="novaris-settings-route">
      <ControlPanel
        open
        onClose={() => navigate('/', { viewTransition: true })}
        onOpenDocs={() => window.open('https://github.com/NOVARIS-AI/novaris-deploy', '_blank', 'noopener,noreferrer')}
      />
    </main>
  );
}
