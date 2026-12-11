import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-brand-tint text-brand-primary',
        success: 'border-transparent bg-[#E6F6EE] text-[#146C43]',
        warning: 'border-transparent bg-[#FEF3C7] text-[#92400E]',
        error: 'border-transparent bg-[#FEE2E2] text-[#991B1B]',
        info: 'border-transparent bg-[#E0F2FE] text-[#075985]',
        outline: 'border-line bg-surface text-ink-muted',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
