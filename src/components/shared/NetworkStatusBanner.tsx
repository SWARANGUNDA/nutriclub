import * as React from 'react';
import { WifiOff, Wifi } from 'lucide-react';

export function NetworkStatusBanner() {
  const [online, setOnline] = React.useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [justReconnected, setJustReconnected] = React.useState(false);

  React.useEffect(() => {
    const handleOffline = () => {
      setOnline(false);
      setJustReconnected(false);
    };
    const handleOnline = () => {
      setOnline(true);
      setJustReconnected(true);
      window.setTimeout(() => setJustReconnected(false), 3000);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (online && !justReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-medium ${
        online
          ? 'bg-[#D6F3E2] text-[#146C43]'
          : 'bg-[#FEF3C7] text-[#92400E]'
      }`}
    >
      {online ? (
        <>
          <Wifi className="h-3.5 w-3.5" />
          Connection restored — live sync resumed.
        </>
      ) : (
        <>
          <WifiOff className="h-3.5 w-3.5" />
          You are offline — deterministic tools work locally; attendance check-ins will queue safely until reconnected.
        </>
      )}
    </div>
  );
}
