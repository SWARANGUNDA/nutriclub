import * as React from 'react';
import QRCode from 'qrcode';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function QrCodeCard({
  value,
  title,
  subtitle,
  codeLabel,
}: {
  value: string;
  title: string;
  subtitle: string;
  codeLabel?: string;
}) {
  const [dataUrl, setDataUrl] = React.useState<string>('');
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, {
      width: 180,
      margin: 1,
      color: { dark: '#153F32', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  return (
    <div className="flex flex-col items-center rounded-2xl border border-[#D4EDE0] bg-[#EEF9F3] p-5 text-center">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
      <div className="my-4 rounded-xl border border-line bg-white p-3 shadow-sm">
        {dataUrl ? (
          <img src={dataUrl} alt={`QR code for ${title}`} className="h-36 w-36" />
        ) : (
          <div className="flex h-36 w-36 items-center justify-center text-xs text-ink-muted">Generating QR...</div>
        )}
      </div>
      {codeLabel ? (
        <span className="mb-2 rounded-full bg-white px-3 py-1 font-mono text-xs font-semibold text-brand-primary shadow-sm">
          {codeLabel}
        </span>
      ) : null}
      <Button type="button" size="sm" variant="outline" onClick={() => void handleCopy()}>
        {copied ? <Check className="h-3.5 w-3.5 text-semantic-success" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? 'Copied Link / Code' : 'Copy Code / Link'}
      </Button>
    </div>
  );
}
