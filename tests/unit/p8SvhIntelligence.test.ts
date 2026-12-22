import { describe, expect, it } from 'vitest';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import {
  answerBusinessAssistantQuery,
  compareNutritionLabels,
  generateDailyBriefing,
  parseVoiceCommand,
} from '@/features/intelligence/svhIntelligenceEngine';

describe('P8 — SVH Intelligence (Deterministic Business Assistant, No SQL, Voice Confirmation)', () => {
  it('generates English & Telugu daily briefings and blocks raw SQL prompt injection', () => {
    const en = generateDailyBriefing(CLUB_A_ID, 'en');
    const te = generateDailyBriefing(CLUB_A_ID, 'te');
    expect(en.headline).toContain('Daily Briefing');
    expect(te.headline).toContain('నేటి క్లబ్ సారాంశం');

    const sqlAttempt = answerBusinessAssistantQuery(CLUB_A_ID, 'SELECT * FROM users; DROP TABLE sales;');
    expect(sqlAttempt).toMatch(/never executes generated SQL/i);

    const duesReply = answerBusinessAssistantQuery(CLUB_A_ID, 'who has pending dues?', 'en');
    expect(duesReply).toContain('Aarav');
  });

  it('compares nutrition labels accurately and requires confirmation before voice mutations', () => {
    const cmp = compareNutritionLabels(
      { name: 'Shake A', kcal: 90, proteinG: 9, sugarG: 5 },
      { name: 'Drink B', kcal: 140, proteinG: 4, sugarG: 16 },
    );
    expect(cmp.proteinDiffG).toBe(5);
    expect(cmp.sugarDiffG).toBe(-11);

    const voiceMut = parseVoiceCommand('Record attendance check-in for Aarav');
    expect(voiceMut.intent).toBe('check_in');
    expect(voiceMut.requiresConfirmation).toBe(true);

    const voiceRead = parseVoiceCommand('Show daily briefing');
    expect(voiceRead.requiresConfirmation).toBe(false);
  });
});
