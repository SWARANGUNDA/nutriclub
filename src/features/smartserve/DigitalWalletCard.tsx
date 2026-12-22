import * as React from 'react';
import { CreditCard, PauseCircle, QrCode, RefreshCw } from 'lucide-react';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QrCodeCard } from '@/components/shared/QrCodeCard';
import type { WalletMembershipSummary } from '@/types/p5';

export function DigitalWalletCard({
  wallet,
  compact = false,
  actions,
}: {
  wallet: WalletMembershipSummary;
  compact?: boolean;
  actions?: React.ReactNode;
}) {
  const [showQr, setShowQr] = React.useState(false);
  const f1Pct = wallet.f1Total > 0 ? Math.round((wallet.f1Remaining / wallet.f1Total) * 100) : 0;
  const afPct = wallet.afreshTotal > 0 ? Math.round((wallet.afreshRemaining / wallet.afreshTotal) * 100) : 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#1E5241] bg-gradient-to-br from-[#153F32] via-[#1B4E3E] to-[#0E2D23] p-5 text-white shadow-elevated">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#F5C542]" />
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#F7E5AE]">
              SVH SmartServe Wallet
            </span>
            {wallet.frozenAt ? (
              <Badge variant="warning" className="gap-1">
                <PauseCircle className="h-3 w-3" /> Frozen
              </Badge>
            ) : (
              <Badge className="border-white/20 bg-white/10 text-white capitalize">{wallet.status}</Badge>
            )}
          </div>
          <h3 className="text-lg font-bold tracking-tight">{wallet.customerName.split(' (')[0]}</h3>
          <p className="text-xs text-white/75">
            {wallet.planName} • <span className="font-mono text-[#F7E5AE]">{wallet.membershipCode}</span>
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          onClick={() => setShowQr((v) => !v)}
        >
          <QrCode className="h-3.5 w-3.5" />
          {showQr ? 'Hide QR' : 'Wallet QR'}
        </Button>
      </div>

      {showQr ? (
        <div className="mt-4 rounded-xl bg-white p-3 text-ink">
          <QrCodeCard
            value={wallet.membershipQrCode}
            title={wallet.membershipCode}
            subtitle="Scan at SmartServe kiosk or reception desk"
            codeLabel={wallet.membershipCode}
          />
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/80">Formula 1 Shakes</span>
            <span className="tabular-nums font-bold text-[#F7E5AE]">
              {wallet.f1Remaining} / {wallet.f1Total}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#34D399]" style={{ width: `${Math.min(100, f1Pct)}%` }} />
          </div>
        </div>
        <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/80">Afresh Energy</span>
            <span className="tabular-nums font-bold text-[#F7E5AE]">
              {wallet.afreshRemaining} / {wallet.afreshTotal}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#F5C542]" style={{ width: `${Math.min(100, afPct)}%` }} />
          </div>
        </div>
      </div>

      {!compact ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-xs text-white/80">
          <span className="flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5 text-[#34D399]" />
            Valid: <strong className="text-white">{formatShortDate(wallet.startsOn)}</strong> –{' '}
            <strong className="text-white">{formatShortDate(wallet.endsOn)}</strong>
            {wallet.carryForwardEnabled ? ' • Carry-forward ON' : ''}
            {wallet.totalFrozenDays > 0 ? ` • +${wallet.totalFrozenDays}d frozen` : ''}
          </span>
          <span className="tabular-nums font-semibold">
            {wallet.amountDuePaise > 0 ? (
              <span className="text-[#FDE68A]">Due: {formatPaiseToInr(wallet.amountDuePaise)}</span>
            ) : (
              <span className="text-[#86EFAC]">Paid in full ({formatPaiseToInr(wallet.paidPaise)})</span>
            )}
          </span>
        </div>
      ) : null}

      {actions ? <div className="mt-3 flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
