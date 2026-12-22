import * as React from 'react';
import { Bot, Mic, Sparkles, Volume2 } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import {
  answerBusinessAssistantQuery,
  generateDailyBriefing,
  parseVoiceCommand,
  type ParsedVoiceCommand,
} from '@/features/intelligence/svhIntelligenceEngine';
import { speakWellnessText } from '@/features/ai-wellness/engine/voiceOutput';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/FormControls';
import type { AppLanguage } from '@/types/domain';

export function SvhIntelligenceCard() {
  const { session } = useAuth();
  const clubId = session?.activeClubId ?? '';
  const [lang, setLang] = React.useState<AppLanguage>(session?.user.preferredLanguage ?? 'en');
  const [query, setQuery] = React.useState('');
  const [reply, setReply] = React.useState<string | null>(null);
  const [voiceCmd, setVoiceCmd] = React.useState<ParsedVoiceCommand | null>(null);

  if (!clubId) return null;
  const briefing = generateDailyBriefing(clubId, lang);

  return (
    <Card className="border-[#CBE0D5] bg-gradient-to-br from-[#F1FAF5] via-white to-[#EEF9F3]">
      <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-brand-secondary" />
            SVH Intelligence — Daily Briefing &amp; Business Assistant
          </CardTitle>
          <CardDescription>{briefing.headline}</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Briefing language"
            value={lang}
            onChange={(e) => setLang(e.target.value as AppLanguage)}
            className="h-8 rounded-md border border-line bg-white px-2 text-xs"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिन्दी</option>
          </select>
          <Button size="sm" variant="outline" onClick={() => speakWellnessText(briefing.headline, lang)}>
            <Volume2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-2">
          {briefing.highlights.map((h) => (
            <Badge key={h} variant="success">{h}</Badge>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!query.trim()) return;
            setReply(answerBusinessAssistantQuery(clubId, query, lang));
            const cmd = parseVoiceCommand(query);
            setVoiceCmd(cmd.requiresConfirmation ? cmd : null);
          }}
          className="flex flex-wrap gap-2"
        >
          <Input
            className="h-9 flex-1 bg-white text-xs"
            placeholder="Ask in English or Telugu: e.g., Who has pending dues? / Show inactive members"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button type="submit" size="sm">
            <Bot className="h-3.5 w-3.5" /> Ask
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setVoiceCmd(parseVoiceCommand('Record attendance check-in'))}
            title="Voice confirmation demo"
          >
            <Mic className="h-3.5 w-3.5" /> Voice Gate
          </Button>
        </form>
        {reply ? <p className="rounded-lg border border-line bg-white p-3 text-ink">{reply}</p> : null}
        {voiceCmd ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-[#92400E]">
            <span>{voiceCmd.summary}</span>
            <Button size="sm" variant="outline" onClick={() => setVoiceCmd(null)}>Dismiss</Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
