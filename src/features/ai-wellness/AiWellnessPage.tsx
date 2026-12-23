import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bot,
  Camera,
  CheckCircle2,
  FileScan,
  Save,
  ShieldAlert,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p4Service } from '@/services/p4/p4Service';
import { analyzeBodyReportDeterministically } from '@/features/ai-wellness/engine/deterministicEngine';
import {
  assertOcrDraftConfirmed,
  parseBodySlipText,
  parseNutritionLabelText,
  runBrowserOcr,
  type NutritionLabelDraft,
  type OcrBodyDraft,
} from '@/features/ai-wellness/engine/ocrExtractor';
import {
  analyseIndianFoodPlate,
  generateIndianWellnessMealPlan,
  INDIAN_FOOD_ITEMS,
  VERIFIED_KNOWLEDGE_BASE,
} from '@/features/ai-wellness/engine/wellnessTools';
import {
  scanFoodPlateOnDevice,
  type FoodScanDetectionResult,
} from '@/features/ai-wellness/engine/foodVisionScanner';
import { compressImageToWebP } from '@/lib/imageCompression';
import {
  askWellnessAssistant,
  hasAiProcessingConsent,
  listAiAssessments,
  persistAiAssessment,
} from '@/features/ai-wellness/providers/aiProvider';
import { V2AiChatPanel } from '@/features/v2/V2AiChatPanel';
import { isSpeechSupported, speakWellnessText, stopSpeaking } from '@/features/ai-wellness/engine/voiceOutput';
import { MANDATORY_BIA_DISCLOSURE } from '@/features/ai-wellness/engine/safetyGuardrails';
import { formatShortDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';
import type { AppLanguage } from '@/types/domain';

export function AiWellnessPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const clubId = session?.activeClubId ?? '';

  const entitlementQuery = useQuery({
    queryKey: ['club-entitlements', clubId],
    queryFn: () => p4Service.getClubEntitlements(clubId),
    enabled: Boolean(clubId),
  });

  const [explainLang, setExplainLang] = React.useState<AppLanguage>(session?.user.preferredLanguage ?? 'en');
  const [isSpeaking, setIsSpeaking] = React.useState(false);

  // OCR Body Report State
  const [ocrRunning, setOcrRunning] = React.useState(false);
  const [bodyDraft, setBodyDraft] = React.useState<OcrBodyDraft | null>(null);

  // Food Plate Scanner State
  const [selectedFoodMap, setSelectedFoodMap] = React.useState<Record<string, number>>({
    'roti-2': 1,
    'dal-1b': 1,
    'veg-sabzi': 1,
  });
  const [platePhotoPreview, setPlatePhotoPreview] = React.useState<string | null>(null);
  const [plateScanLoading, setPlateScanLoading] = React.useState(false);
  const [plateScanResult, setPlateScanResult] = React.useState<FoodScanDetectionResult | null>(null);

  // Meal Planner State
  const [dietPref, setDietPref] = React.useState<'vegetarian' | 'eggetarian' | 'non_vegetarian'>('vegetarian');
  const [budget, setBudget] = React.useState<'low_cost' | 'moderate'>('low_cost');
  const [ingredients, setIngredients] = React.useState('palak, moong dal, tomato');

  // Label Scanner State
  const [labelDraft, setLabelDraft] = React.useState<NutritionLabelDraft | null>(null);

  // Assistant State
  const [prompt, setPrompt] = React.useState('');
  const [assistantReply, setAssistantReply] = React.useState<{
    answer: string;
    citations: string[];
    disclaimer: string;
    severity: string;
  } | null>(null);

  const customersQuery = useQuery({
    queryKey: ['ai-customer', clubId, session?.user.id, session?.activeRole],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, session!.activeRole),
    enabled: Boolean(session && clubId),
  });

  const customer = customersQuery.data?.find((c) => c.userId === session?.user.id) ?? customersQuery.data?.[0];

  const reportsQuery = useQuery({
    queryKey: ['ai-reports', clubId, customer?.id],
    queryFn: () => p1Service.listBodyReports(clubId, session!.user.id, session!.activeRole, customer?.id),
    enabled: Boolean(session && clubId && customer?.id),
  });

  const historyQuery = useQuery({
    queryKey: ['ai-history', clubId, customer?.id],
    queryFn: () => listAiAssessments(clubId, customer!.id),
    enabled: Boolean(session && clubId && customer?.id),
  });

  const saveAssessmentMutation = useMutation({
    mutationFn: async (payload: {
      assessmentType: 'report_explanation' | 'food_plate' | 'meal_plan' | 'label_scan' | 'assistant';
      explanationText: string;
    }) => {
      if (!customer) throw new Error('No customer profile found');
      await persistAiAssessment({
        clubId,
        customerId: customer.id,
        userId: session!.user.id,
        assessmentType: payload.assessmentType,
        language: explainLang,
        providerUsed: 'rule_based',
        explanationText: payload.explanationText,
        safetyFlags: [],
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-history', clubId, customer?.id] });
      toast({ title: 'AI wellness insight saved to history', variant: 'success' });
    },
  });

  const saveOcrReportMutation = useMutation({
    mutationFn: async (draft: OcrBodyDraft) => {
      assertOcrDraftConfirmed(draft);
      if (!customer) throw new Error('No customer profile selected');
      return p1Service.createBodyReport(
        clubId,
        session!.user.id,
        session!.user.fullName,
        session!.activeRole === 'coach' ? 'coach' : 'club_admin',
        {
          customerId: customer.id,
          reportType: 'weekly',
          deviceModel: 'OCR-Scanned BIA Slip',
          weightKg: draft.extracted.weightKg ?? 75,
          heightCm: draft.extracted.heightCm ?? customer.heightCm,
          bodyFatPct: draft.extracted.bodyFatPct ?? 25,
          visceralFat: draft.extracted.visceralFat ?? 10,
          subcutaneousFatPct: draft.extracted.subcutaneousFatPct ?? 20,
          bmrKcal: draft.extracted.bmrKcal ?? 1650,
          metabolicAge: draft.extracted.metabolicAge ?? 34,
          skeletalMusclePct: draft.extracted.skeletalMusclePct ?? 30,
        },
        'ocr_confirmed',
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-reports', clubId, customer?.id] });
      void queryClient.invalidateQueries({ queryKey: ['p1-my-reports'] });
      toast({ title: 'Confirmed OCR report saved to member history', variant: 'success' });
      setBodyDraft(null);
    },
    onError: (err) => {
      toast({ title: 'Save blocked', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  if (!session) return null;

  const aiConsentGranted = clubId ? hasAiProcessingConsent(clubId, session.user.id) : false;
  const reports = reportsQuery.data ?? [];
  const requestedId = searchParams.get('reportId');
  const currentReport = reports.find((r) => r.id === requestedId) ?? reports[0];
  const previousReport =
    reports.length >= 2 ? reports.find((r) => r.id !== currentReport?.id) ?? null : null;

  const deterministicAnalysis =
    currentReport && customer
      ? analyzeBodyReportDeterministically(currentReport, previousReport, customer.wellnessGoal, explainLang)
      : null;

  const plateSelections = Object.entries(selectedFoodMap).map(([id, multiplier]) => ({ id, multiplier }));
  const plateAnalysis = analyseIndianFoodPlate(
    plateSelections,
    plateScanResult?.engineUsed === 'browser_mobilenet' || plateScanResult?.engineUsed === 'ollama_vision',
  );

  const runPlatePhotoAnalysis = async (dataUrl: string) => {
    setPlatePhotoPreview(dataUrl);
    setPlateScanLoading(true);
    try {
      const scan = await scanFoodPlateOnDevice(dataUrl);
      setPlateScanResult(scan);
      if (scan.suggestedItemIds.length > 0) {
        setSelectedFoodMap((prev) => {
          const next = { ...prev };
          for (const id of scan.suggestedItemIds) {
            if (!next[id]) next[id] = 1;
          }
          return next;
        });
      }
      toast({
        title: 'Food plate scanned on-device',
        description: scan.note,
        variant: 'info',
      });
    } finally {
      setPlateScanLoading(false);
    }
  };

  const handleFoodPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToWebP(file, 800, 0.8);
      await runPlatePhotoAnalysis(compressed.dataUrl);
    } catch (err) {
      toast({
        title: 'Photo upload error',
        description: err instanceof Error ? err.message : 'Invalid image',
        variant: 'error',
      });
    }
  };
  const mealPlan = generateIndianWellnessMealPlan({
    dietaryPreference: dietPref,
    budget,
    allergies: customer?.allergies ?? [],
    medicalFlags: customer?.medicalFlags ?? [],
    availableIngredients: ingredients,
  });

  const handleReportSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrRunning(true);
    try {
      const text = await runBrowserOcr(file);
      setBodyDraft(parseBodySlipText(text));
      toast({
        title: 'OCR extraction complete (Draft)',
        description: 'Review and confirm every extracted metric before saving.',
        variant: 'info',
      });
    } catch (err) {
      toast({
        title: 'OCR error',
        description: err instanceof Error ? err.message : 'Unable to scan image',
        variant: 'error',
      });
    } finally {
      setOcrRunning(false);
    }
  };

  const handleLabelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrRunning(true);
    try {
      const text = await runBrowserOcr(file);
      setLabelDraft(parseNutritionLabelText(text));
      toast({ title: 'Nutrition label scanned (Draft)', description: 'Verify extracted values.', variant: 'info' });
    } catch (err) {
      toast({
        title: 'Label scan failed',
        description: err instanceof Error ? err.message : 'Unable to scan label',
        variant: 'error',
      });
    } finally {
      setOcrRunning(false);
    }
  };

  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    speakWellnessText(text, explainLang);
    setIsSpeaking(true);
  };

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    try {
      const res = await askWellnessAssistant({
        clubId,
        userId: session.user.id,
        customerId: customer?.id,
        prompt,
        language: explainLang,
        medicalFlags: customer?.medicalFlags ?? [],
      });
      void queryClient.invalidateQueries({ queryKey: ['ai-history', clubId, customer?.id] });
      setAssistantReply({
        answer: res.answer,
        citations: res.citations,
        disclaimer: res.disclaimer,
        severity: res.safetySeverity,
      });
    } catch (err) {
      toast({
        title: 'Assistant blocked',
        description: err instanceof Error ? err.message : 'Consent required',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">AI Wellness Hub</h1>
          <p className="text-sm text-ink-muted">
            Deterministic body report intelligence, browser OCR, Indian meal guidance & safety-filtered wellness support.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Label htmlFor="ai-lang" className="text-xs text-ink-muted">
            Explanation Language
          </Label>
          <select
            id="ai-lang"
            value={explainLang}
            onChange={(e) => setExplainLang(e.target.value as AppLanguage)}
            className="h-9 rounded-md border border-line bg-surface px-2.5 text-xs text-ink"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>
      </div>

      {entitlementQuery.data && !entitlementQuery.data.entitlements.aiExplanations ? (
        <Card className="border-[#FCD34D] bg-[#FFFBEB]">
          <CardHeader>
            <CardTitle className="text-base text-[#92400E]">
              AI Report Explanations Require Professional or Business Plan
            </CardTitle>
            <CardDescription>
              This club is currently on <strong>{entitlementQuery.data.planName}</strong>. Upgrade to unlock automated AI
              explanations.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {!aiConsentGranted ? (
        <Card className="border-[#F5C2C7] bg-[#FFF5F5]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-semantic-error">
              <ShieldAlert className="h-5 w-5" />
              AI Processing Consent Withdrawn
            </CardTitle>
            <CardDescription>
              You have disabled optional AI Wellness processing. Enable &ldquo;AI Wellness Explanations &amp; Analysis&rdquo; in{' '}
              <Link to="/account/privacy" className="font-semibold text-brand-primary underline">
                Privacy &amp; Consent
              </Link>{' '}
              to unlock automated report explanations and assistant queries.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Tabs.Root defaultValue="reports" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'reports', label: 'Report Analyser & OCR' },
            { value: 'plate', label: 'Food Plate Analyser' },
            { value: 'meals', label: 'Wellness Meal Planner' },
            { value: 'label', label: 'Nutrition Label Scanner' },
            { value: 'assistant', label: 'Knowledge & Assistant' },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted data-[state=active]:bg-brand-primary data-[state=active]:text-white"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* TAB 1: Report Analyser & Browser OCR */}
        <Tabs.Content value="reports" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Deterministic Report Explanation</CardTitle>
                <Badge variant="success">Zero LLM Math</Badge>
              </div>
              <CardDescription>
                {currentReport
                  ? `Analysing ${currentReport.reportType} report (${formatShortDate(currentReport.measuredAt)})`
                  : 'No confirmed body report selected'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {deterministicAnalysis && aiConsentGranted ? (
                <>
                  <div className="rounded-md border border-line bg-canvas p-4 text-sm leading-relaxed text-ink">
                    {deterministicAnalysis.explanationText}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {isSpeechSupported() ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSpeak(deterministicAnalysis.explanationText)}
                      >
                        {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                        {isSpeaking ? 'Stop Voice' : 'Listen in Selected Language'}
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saveAssessmentMutation.isPending}
                      onClick={() =>
                        saveAssessmentMutation.mutate({
                          assessmentType: 'report_explanation',
                          explanationText: deterministicAnalysis.explanationText,
                        })
                      }
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save to Assessment History
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    {deterministicAnalysis.deltas.map((d) => (
                      <div key={d.key} className="flex items-center justify-between rounded bg-canvas px-3 py-1.5 text-xs">
                        <span className="font-medium text-ink">{d.label}</span>
                        <span className="text-ink-muted">
                          {d.current}{' '}
                          {d.absoluteDelta !== null ? (
                            <span className="font-semibold text-brand-primary">
                              ({d.absoluteDelta > 0 ? `+${d.absoluteDelta}` : d.absoluteDelta})
                            </span>
                          ) : null}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-ink-muted">
                  Grant AI Processing consent and ensure at least one body report is recorded.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileScan className="h-4 w-4 text-brand-primary" />
                Browser OCR Body Slip Reader (Tesseract.js)
              </CardTitle>
              <CardDescription>
                Runs locally in your browser (₹0). Extracted values stay Draft until confirmed by a human.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="ocr-slip">Upload BIA / Body Analysis Slip Image (JPEG/PNG/WebP)</Label>
                <Input
                  id="ocr-slip"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleReportSlipUpload(e)}
                  disabled={ocrRunning}
                  className="mt-1.5"
                />
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setBodyDraft(
                    parseBodySlipText(
                      'Weight: 79.4 kg\nHeight: 174 cm\nBMI: 26.2\nBody Fat: 25.1%\nVisceral Fat: 10\nBMR: 1715 kcal\nMetabolic Age: 34\nSkeletal Muscle: 31.0%',
                    ),
                  )
                }
              >
                Test Sample Slip Extraction (Synthetic)
              </Button>

              {bodyDraft ? (
                <div className="space-y-3 rounded-md border border-line bg-canvas p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">Extracted Values</span>
                    <Badge variant={bodyDraft.confirmed ? 'success' : 'warning'}>
                      {bodyDraft.confirmed ? 'Human Confirmed' : 'Draft — Confirmation Required'}
                    </Badge>
                  </div>
                  <pre className="overflow-x-auto rounded bg-surface p-2 text-[11px]">
                    {JSON.stringify(bodyDraft.extracted, null, 2)}
                  </pre>
                  {bodyDraft.consistencyWarnings.length > 0 ? (
                    <p className="text-semantic-warning">{bodyDraft.consistencyWarnings.join(' ')}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => setBodyDraft({ ...bodyDraft, confirmed: true })}
                      disabled={bodyDraft.confirmed}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Extracted Values
                    </Button>
                    {(session.activeRole === 'coach' || session.activeRole === 'club_admin') ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!bodyDraft.confirmed || saveOcrReportMutation.isPending}
                        onClick={() => saveOcrReportMutation.mutate(bodyDraft)}
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save Confirmed Report
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        try {
                          assertOcrDraftConfirmed(bodyDraft);
                          toast({
                            title: 'Verified OCR ready',
                            description: 'Values passed confirmation gate.',
                            variant: 'success',
                          });
                        } catch (err) {
                          toast({
                            title: 'Blocked by confirmation gate',
                            description: err instanceof Error ? err.message : 'Confirm first',
                            variant: 'error',
                          });
                        }
                      }}
                    >
                      Validate Save Gate
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 2: Cross-Device Zero-Rate-Limit Food Plate Scanner */}
        <Tabs.Content value="plate" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-brand-primary" />
                  Cross-Device Food Plate Scanner
                </CardTitle>
                <Badge variant="success">On-Device • Zero Rate Limits</Badge>
              </div>
              <CardDescription>{plateAnalysis.uncertaintyNotice}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 rounded-xl border border-[#D4EDE0] bg-[#EEF9F3] p-4">
                <Label htmlFor="plate-camera" className="text-xs font-semibold text-ink">
                  Scan with Mobile Camera or Upload Photo (Laptop / Desktop / Tablet)
                </Label>
                <Input
                  id="plate-camera"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={(e) => void handleFoodPhotoUpload(e)}
                  disabled={plateScanLoading}
                  className="bg-white"
                />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={plateScanLoading}
                    onClick={() => void runPlatePhotoAnalysis('/images/carousel-plate.jpg')}
                  >
                    {plateScanLoading ? 'Scanning on device...' : 'Test Scan on Sample Balanced Plate'}
                  </Button>
                </div>

                {platePhotoPreview ? (
                  <div className="mt-2 flex items-start gap-3 rounded-lg border border-line bg-white p-2.5">
                    <img
                      src={platePhotoPreview}
                      alt="Scanned food plate preview"
                      className="h-20 w-24 shrink-0 rounded-md object-cover"
                    />
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-ink">
                        Engine: {plateScanLoading ? 'Running browser vision...' : plateScanResult?.engineUsed.replace('_', ' ')}
                      </p>
                      <p className="text-ink-muted">{plateScanResult?.note}</p>
                      {plateScanResult && plateScanResult.rawPredictions.length > 0 ? (
                        <p className="text-[11px] text-ink-subtle">
                          Raw visual cues:{' '}
                          {plateScanResult.rawPredictions
                            .slice(0, 3)
                            .map((p) => `${p.label} (${Math.round(p.probability * 100)}%)`)
                            .join(', ')}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Confirm or Adjust Plate Items &amp; Portions
                </p>
                <div className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {INDIAN_FOOD_ITEMS.map((item) => {
                    const mult = selectedFoodMap[item.id];
                    const checked = mult !== undefined;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                          checked ? 'border-brand-secondary bg-[#EEF9F3]' : 'border-line bg-canvas'
                        }`}
                      >
                        <label className="flex flex-1 cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedFoodMap((prev) => {
                                const next = { ...prev };
                                if (checked) {
                                  delete next[item.id];
                                } else {
                                  next[item.id] = 1;
                                }
                                return next;
                              })
                            }
                            className="accent-brand-primary"
                          />
                          <span className="leading-snug">{item.name}</span>
                        </label>
                        {checked ? (
                          <select
                            aria-label={`Portion for ${item.name}`}
                            value={mult}
                            onChange={(e) =>
                              setSelectedFoodMap((prev) => ({
                                ...prev,
                                [item.id]: Number(e.target.value),
                              }))
                            }
                            className="h-7 rounded border border-line bg-white px-1 text-[11px] font-semibold"
                          >
                            <option value={0.5}>0.5×</option>
                            <option value={1}>1×</option>
                            <option value={1.5}>1.5×</option>
                            <option value={2}>2×</option>
                          </select>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nutritional Content &amp; Plate Balance</CardTitle>
              <CardDescription>
                Estimated ranges from {plateAnalysis.itemsCount} confirmed item(s). Hidden oil/ghee alters totals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#D4EDE0] bg-[#EEF9F3] p-3">
                  <p className="text-xs text-ink-muted">Energy</p>
                  <p className="tabular-nums text-lg font-bold text-ink">
                    {plateAnalysis.estimatedKcalRange[0]}–{plateAnalysis.estimatedKcalRange[1]} kcal
                  </p>
                </div>
                <div className="rounded-xl border border-[#E3DBFA] bg-[#F4F1FE] p-3">
                  <p className="text-xs text-ink-muted">Protein</p>
                  <p className="tabular-nums text-lg font-bold text-ink">
                    {plateAnalysis.estimatedProteinRangeG[0]}–{plateAnalysis.estimatedProteinRangeG[1]} g
                  </p>
                </div>
                <div className="rounded-xl border border-[#FDE1CA] bg-[#FFF4EB] p-3">
                  <p className="text-xs text-ink-muted">Carbohydrates</p>
                  <p className="tabular-nums text-lg font-bold text-ink">
                    {plateAnalysis.estimatedCarbsRangeG[0]}–{plateAnalysis.estimatedCarbsRangeG[1]} g
                  </p>
                </div>
                <div className="rounded-xl border border-[#D5E7FE] bg-[#EFF6FF] p-3">
                  <p className="text-xs text-ink-muted">Total Fat</p>
                  <p className="tabular-nums text-lg font-bold text-ink">
                    {plateAnalysis.estimatedFatRangeG[0]}–{plateAnalysis.estimatedFatRangeG[1]} g
                  </p>
                </div>
                <div className="rounded-xl border border-[#CCF3E7] bg-[#F0FDF9] p-3">
                  <p className="text-xs text-ink-muted">Dietary Fibre</p>
                  <p className="tabular-nums text-lg font-bold text-ink">
                    {plateAnalysis.estimatedFibreRangeG[0]}–{plateAnalysis.estimatedFibreRangeG[1]} g
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-line bg-canvas p-3.5 text-xs">
                <p className="font-semibold text-ink">Food-Group Coverage</p>
                <div className="grid grid-cols-2 gap-2">
                  <span>Vegetables &amp; Fruit: <strong>{plateAnalysis.groupCounts.vegetables}</strong></span>
                  <span>Protein Sources: <strong>{plateAnalysis.groupCounts.protein}</strong></span>
                  <span>Whole Grains / Millets: <strong>{plateAnalysis.groupCounts.whole_grains}</strong></span>
                  <span>Healthy Fats: <strong>{plateAnalysis.groupCounts.healthy_fats}</strong></span>
                </div>
              </div>

              <ul className="space-y-1.5 text-xs text-ink-muted">
                {plateAnalysis.recommendations.map((rec) => (
                  <li key={rec} className="rounded-lg bg-brand-tint/45 px-3 py-2 text-ink">
                    • {rec}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 3: General Wellness Meal Planner */}
        <Tabs.Content value="meals" className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-brand-primary" />
                Meal Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="m-diet">Dietary Preference</Label>
                <select
                  id="m-diet"
                  value={dietPref}
                  onChange={(e) => setDietPref(e.target.value as typeof dietPref)}
                  className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm"
                >
                  <option value="vegetarian">Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <Label htmlFor="m-budget">Food Budget</Label>
                <select
                  id="m-budget"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value as typeof budget)}
                  className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm"
                >
                  <option value="low_cost">Budget-Friendly Indian Home Meals</option>
                  <option value="moderate">Moderate Budget</option>
                </select>
              </div>
              <div>
                <Label htmlFor="m-ing">Available Ingredients</Label>
                <Input id="m-ing" value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Affordable Indian General Wellness Meal Ideas</CardTitle>
              <CardDescription>{mealPlan.disclaimer}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {mealPlan.blockedForMedicalCondition ? (
                <div className="flex items-start gap-2 rounded-md border border-[#F5C2C7] bg-[#FFF5F5] p-3 text-xs text-semantic-error">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{mealPlan.disclaimer}</span>
                </div>
              ) : (
                mealPlan.meals.map((m) => (
                  <div key={m.slot} className="rounded-md border border-line bg-canvas p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink">{m.slot}</span>
                      <Badge variant="outline">{m.estimatedCostNote}</Badge>
                    </div>
                    <p className="mt-1 text-ink-muted">{m.suggestion}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 4: Nutrition Label Scanner */}
        <Tabs.Content value="label" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Nutrition Label Scanner (OCR + Confirmation)</CardTitle>
              <CardDescription>Extracts serving size, energy, protein, carbs, fat, sugar, fibre, sodium & allergens.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleLabelUpload(e)}
                disabled={ocrRunning}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setLabelDraft(
                    parseNutritionLabelText(
                      'Serving Size: 25 g\nEnergy: 90 kcal\nProtein: 9 g\nCarbohydrates: 11 g\nTotal Fat: 1.0 g\nSugar: 5 g\nDietary Fibre: 3 g\nSodium: 110 mg\nIngredients: Soy protein isolate, fructose, oat fibre\nAllergens: Soy',
                    ),
                  )
                }
              >
                Load Sample Label Scan
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Extracted Label Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="text-xs">
              {labelDraft ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded bg-canvas p-2">Serving: {labelDraft.servingSize || '—'}</div>
                    <div className="rounded bg-canvas p-2">Energy: {labelDraft.energyKcal || '—'}</div>
                    <div className="rounded bg-canvas p-2">Protein: {labelDraft.proteinG || '—'}</div>
                    <div className="rounded bg-canvas p-2">Carbs: {labelDraft.carbohydratesG || '—'}</div>
                    <div className="rounded bg-canvas p-2">Sugar: {labelDraft.sugarG || '—'}</div>
                    <div className="rounded bg-canvas p-2">Fibre: {labelDraft.fibreG || '—'}</div>
                    <div className="rounded bg-canvas p-2">Sodium: {labelDraft.sodiumMg || '—'}</div>
                    <div className="rounded bg-canvas p-2">Allergens: {labelDraft.allergens || '—'}</div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setLabelDraft({ ...labelDraft, confirmed: true })}
                    disabled={labelDraft.confirmed}
                  >
                    {labelDraft.confirmed ? 'Label Confirmed' : 'Confirm Extracted Label'}
                  </Button>
                </div>
              ) : (
                <p className="text-ink-muted">Upload a nutrition label image or load the sample scan.</p>
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 5: Verified Knowledge Base & Safety-Guarded Assistant */}
        <Tabs.Content value="assistant" className="grid gap-6 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <V2AiChatPanel mode="customer" />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-brand-primary" />
                Multilingual Wellness & Product Assistant
              </CardTitle>
              <CardDescription>{MANDATORY_BIA_DISCLOSURE}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={(e) => void handleAskAssistant(e)} className="space-y-3">
                <Textarea
                  placeholder="Ask about Formula 1 ingredients, Afresh caffeine, or balanced Indian meals..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
                <Button type="submit" disabled={!aiConsentGranted}>
                  Ask Wellness Assistant
                </Button>
              </form>

              {assistantReply ? (
                <div className="space-y-2 rounded-md border border-line bg-canvas p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">Response</span>
                    <Badge
                      variant={
                        assistantReply.severity === 'blocked'
                          ? 'error'
                          : assistantReply.severity === 'escalate'
                            ? 'warning'
                            : 'success'
                      }
                    >
                      Safety: {assistantReply.severity}
                    </Badge>
                  </div>
                  <p className="whitespace-pre-line text-sm text-ink">{assistantReply.answer}</p>
                  {assistantReply.citations.length > 0 ? (
                    <p className="text-[11px] text-ink-muted">Sources: {assistantReply.citations.join(' | ')}</p>
                  ) : null}
                  <p className="border-t border-line pt-2 text-[11px] text-ink-muted">{assistantReply.disclaimer}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Verified Knowledge Sources</CardTitle>
              <CardDescription>Approved, versioned references with zero invented citations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {VERIFIED_KNOWLEDGE_BASE.map((kb) => (
                <div key={kb.id} className="rounded-md border border-line bg-canvas p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{kb.title}</span>
                    <Badge variant="outline">{kb.sourceVersion}</Badge>
                  </div>
                  <p className="mt-1 text-ink-muted">{kb.summary}</p>
                  <p className="mt-1.5 text-[11px] text-ink-subtle">
                    Source: {kb.sourceReference} • Reviewed {kb.reviewedAt}
                  </p>
                </div>
              ))}

              <div className="border-t border-line pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Saved AI Assessment History ({historyQuery.data?.length ?? 0})
                </p>
                {(historyQuery.data ?? []).length === 0 ? (
                  <p className="text-xs text-ink-muted">No saved wellness assessments yet.</p>
                ) : (
                  <div className="space-y-2">
                    {(historyQuery.data ?? []).slice(0, 5).map((item) => (
                      <div key={item.id} className="rounded-lg border border-line bg-canvas p-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="capitalize">
                            {item.assessmentType.replace('_', ' ')}
                          </Badge>
                          <span className="text-[11px] text-ink-subtle">{formatShortDate(item.createdAt)}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-ink-muted">{item.explanationText}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
