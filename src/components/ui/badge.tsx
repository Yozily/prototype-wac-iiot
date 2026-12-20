import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[7px] px-2 py-0.5 text-[11.5px] font-medium transition-colors whitespace-nowrap select-none',
  {
    variants: {
      variant: {
        subtle: 'bg-secondary text-secondary-foreground border border-border/70',
        outline: 'bg-transparent text-muted-foreground border border-border',
        ghost: 'bg-transparent text-muted-foreground px-0',
      },
    },
    defaultVariants: {
      variant: 'subtle',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
