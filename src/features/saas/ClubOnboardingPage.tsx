import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p0Service } from '@/services/p0/p0Service';
import { clubOnboardingSchema, type ClubOnboardingInput } from '@/schemas/p0';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

export function ClubOnboardingPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ClubOnboardingInput>({
    resolver: zodResolver(clubOnboardingSchema),
  });

  const onSubmit = async (values: ClubOnboardingInput) => {
    if (!session) {
      toast({
        title: 'Sign in first',
        description: 'Please sign in (or select a demo account) before registering a new nutrition club.',
        variant: 'info',
      });
      navigate('/login');
      return;
    }
    try {
      const club = await p0Service.onboardClub(session, values);
      toast({
        title: 'Club application submitted',
        description: `${club.name} is now pending Super Admin approval.`,
        variant: 'success',
      });
      navigate('/platform/clubs');
    } catch (err) {
      toast({
        title: 'Onboarding failed',
        description: err instanceof Error ? err.message : 'Unable to register club',
        variant: 'error',
      });
    }
  };

  return (
    <div className="mx-auto max-w-xl py-4">
      <Card className="shadow-elevated">
        <CardHeader className="border-b border-line bg-gradient-to-r from-[#153F32] to-[#1F5C49] text-white">
          <Badge className="mb-2 w-fit border-white/20 bg-white/10 text-white">Independent Nutrition Club SaaS</Badge>
          <CardTitle className="flex items-center gap-2 text-xl text-white">
            <Building2 className="h-5 w-5" />
            Onboard Your Nutrition Centre on SVH 360
          </CardTitle>
          <CardDescription className="text-white/80">
            Creates an isolated tenant workspace pending Super Admin verification.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ob-name">Nutrition Club Name</Label>
              <Input id="ob-name" placeholder="e.g. GreenLeaf Nutrition Centre" {...register('name')} />
              {errors.name ? <p className="text-xs text-semantic-error">{errors.name.message}</p> : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ob-slug">Unique Club Slug (URL identifier)</Label>
              <Input id="ob-slug" placeholder="greenleaf-hyd" {...register('slug')} />
              {errors.slug ? <p className="text-xs text-semantic-error">{errors.slug.message}</p> : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-city">City</Label>
                <Input id="ob-city" {...register('city')} />
                {errors.city ? <p className="text-xs text-semantic-error">{errors.city.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-state">State</Label>
                <Input id="ob-state" {...register('state')} />
                {errors.state ? <p className="text-xs text-semantic-error">{errors.state.message}</p> : null}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-email">Club Contact Email</Label>
                <Input id="ob-email" type="email" {...register('contactEmail')} />
                {errors.contactEmail ? (
                  <p className="text-xs text-semantic-error">{errors.contactEmail.message}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-phone">Club Contact Phone</Label>
                <Input id="ob-phone" placeholder="+91-9000000000" {...register('contactPhone')} />
                {errors.contactPhone ? (
                  <p className="text-xs text-semantic-error">{errors.contactPhone.message}</p>
                ) : null}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <CheckCircle2 className="h-4 w-4" />
              {isSubmitting ? 'Submitting...' : 'Submit Club Onboarding Application'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
