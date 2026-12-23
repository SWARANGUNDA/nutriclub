import * as React from 'react';
import { Send, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { askCoachAiAssistant, askCustomerAiAssistant } from '@/services/v2/v2AiService';
import { hasAiProcessingConsent } from '@/features/ai-wellness/providers/aiProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import type { EphemeralAiMessage } from '@/types/v2';

/**
 * Ephemeral Session-Only Two-Sided AI Chat Panel (Customer AI & Coach AI).
 * - ZERO persistent chat history: React memory ONLY.
 * - Automatically wiped on refresh, logout, login, account switch, or role switch.
 * - Zero AI subscription paywalls.
 */
export function V2AiChatPanel({ mode }: { mode: 'customer' | 'coach' }) {
  const { session } = useAuth();
  const [messages, setMessages] = React.useState<EphemeralAiMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [sending, setSending] = React.useState(false);

  // Security invariant (V2.19): Wipe temporary conversation whenever user, role, or club changes.
  React.useEffect(() => {
    setMessages([]);
    setInput('');
  }, [session?.user.id, session?.activeRole, session?.activeClubId, mode]);

  if (!session || !session.activeClubId) return null;

  const clubId = session.activeClubId;
  const userId = session.user.id;
  const aiConsent = hasAiProcessingConsent(clubId, userId);

  const samplePrompts =
    mode === 'coach'
      ? [
          'Ee month reward achieve cheyadaniki inka entha mandi customers kavali?',
          'నా customers లో last 5 days నుంచి ఎవరు రావట్లేదు?',
          'Show my monthly customer growth.',
        ]
      : [
          'Naa weight entha taggindi?',
          'How many shakes are remaining?',
          'Naa next body analysis eppudu?',
        ];

  const handleSend = async (promptText?: string) => {
    const clean = (promptText ?? input).trim();
    if (!clean || sending) return;
    setSending(true);
    setInput('');
    const userMsg: EphemeralAiMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      detectedLanguage: 'en',
      timestamp: new Date().toISOString(),
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    try {
      const reply =
        mode === 'coach'
          ? await askCoachAiAssistant({ clubId, userId, role: session.activeRole, prompt: clean })
          : await askCustomerAiAssistant({
              clubId,
              userId,
              role: session.activeRole,
              prompt: clean,
              hasAiConsent: aiConsent,
            });
      setMessages((prev) => [...prev, reply]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Card className="border-[#CBE2D6]">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-brand-secondary" />
              {mode === 'coach' ? 'Coach AI Assistant (Assigned Members Only)' : 'Personal Customer AI Assistant'}
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-primary" />
              Session-only memory • Telugu, English, Tenglish &amp; Hindi • Zero chat logs stored
            </CardDescription>
          </div>
          {messages.length > 0 ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMessages([]);
                setInput('');
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              End &amp; Clear Session
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {samplePrompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void handleSend(p)}
              className="rounded-full border border-[#CBE2D6] bg-[#EEF9F3] px-2.5 py-1 text-[11px] font-medium text-brand-primary hover:bg-[#D7F2E2]"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="max-h-60 space-y-2 overflow-y-auto rounded-xl border border-line bg-canvas/40 p-3">
          {messages.length === 0 ? (
            <p className="text-center text-ink-muted">
              Ask a question above. Conversations clear automatically when you refresh, sign out, or switch roles.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 ${
                  m.role === 'user' ? 'ml-auto max-w-[85%] bg-brand-primary text-white' : 'mr-auto max-w-[90%] border border-line bg-white text-ink'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.role === 'assistant' ? (
                  <Badge variant="outline" className="mt-1 text-[10px] uppercase">
                    {m.detectedLanguage}
                  </Badge>
                ) : null}
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSend();
            }}
            placeholder={
              mode === 'coach'
                ? 'Ask in Telugu, English, or Tenglish about assigned customers or rewards...'
                : 'Ask about your weight progress, remaining shakes, or next analysis...'
            }
          />
          <Button size="sm" onClick={() => void handleSend()} disabled={sending}>
            <Send className="h-3.5 w-3.5" />
            Ask
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
