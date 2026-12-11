import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flag, MessageSquarePlus, Star } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p3Service } from '@/services/p3/p3Service';
import { formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { EmptyState } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';

export function ResultStoriesPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = React.useState('');
  const [storyText, setStoryText] = React.useState('');
  const [rating, setRating] = React.useState(5);

  const storiesQuery = useQuery({
    queryKey: ['published-stories'],
    queryFn: () => p3Service.listPublishedStories(),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      const club = session!.memberships.find((m) => m.clubId === session!.activeClubId);
      return p3Service.submitResultStory({
        clubId: session!.activeClubId!,
        clubName: club?.clubName ?? 'SVH Nutrition Centre',
        userId: session!.user.id,
        authorDisplayName: session!.user.fullName.split(' ')[0] ?? 'Member',
        title,
        storyText,
        rating,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['published-stories'] });
      toast({
        title: 'Story submitted for moderation',
        description: 'Club Admin will verify consent and claims before publishing.',
        variant: 'success',
      });
      setTitle('');
      setStoryText('');
    },
    onError: (err) => {
      toast({
        title: 'Submission blocked',
        description: err instanceof Error ? err.message : 'Unable to submit story',
        variant: 'error',
      });
    },
  });

  const reportMutation = useMutation({
    mutationFn: (storyId: string) => p3Service.reportStory(storyId),
    onSuccess: () => {
      toast({ title: 'Story flagged for Club Admin review', variant: 'info' });
    },
  });

  const stories = storiesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#CBE0D5] bg-gradient-to-r from-[#153F32] to-[#1F5C49] p-6 text-white shadow-card">
        <Badge className="mb-2 border-white/20 bg-white/10 text-white">Verified Member Voices</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">Community Result Stories</h1>
        <p className="mt-1 text-sm text-white/80">
          Authentic, moderated member experiences published only with explicit consent.
        </p>
      </div>

      {stories.length === 0 ? (
        <EmptyState title="No published stories yet" description="Approved member stories will appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {stories.map((story) => (
            <Card key={story.id} className="border-l-4 border-l-brand-secondary transition-shadow hover:shadow-elevated">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{story.clubName}</Badge>
                  <span className="flex items-center gap-1 rounded-full bg-brand-goldTint px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {story.rating}/5
                  </span>
                </div>
                <CardTitle className="pt-2 text-lg">{story.title}</CardTitle>
                <CardDescription className="flex items-center gap-2 pt-0.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-tint text-[11px] font-semibold text-brand-primary">
                    {story.authorDisplayName.charAt(0).toUpperCase()}
                  </span>
                  {story.authorDisplayName} • {formatShortDate(story.createdAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed text-ink-muted">{story.storyText}</p>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => reportMutation.mutate(story.id)}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report Concern
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {session && session.activeClubId ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-brand-primary" />
              Share Your Wellness Experience
            </CardTitle>
            <CardDescription>
              Submissions undergo Club Admin moderation and require Published Result Stories consent in Privacy &amp;
              Consent. Never include medical cure claims.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Label htmlFor="st-title">Story Headline</Label>
                  <Input id="st-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="st-rating">Rating (1–5)</Label>
                  <Input
                    id="st-rating"
                    type="number"
                    min={1}
                    max={5}
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="st-body">Your Experience</Label>
                <Textarea id="st-body" required value={storyText} onChange={(e) => setStoryText(e.target.value)} />
              </div>
              <Button type="submit" disabled={submitMutation.isPending}>
                Submit for Moderation
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
