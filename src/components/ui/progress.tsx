import * as React from 'react';
import { cn } from '../../lib/utils';

export function Progress({
  value = 0,
  markerPercent,
  barClassName,
  className,
}: {
  value?: number;
  markerPercent?: number;
  barClassName?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-accent',
        className
      )}
    >
      <div
        className={cn(
          'h-full rounded-full bg-jewel-cobalt transition-all duration-500 ease-out',
          barClassName
        )}
        style={{ width: `${clamped}%` }}
      />
      {markerPercent !== undefined && (
        <span
          className="absolute top-0 bottom-0 w-[1.5px] bg-foreground/50 transition-all duration-300"
          style={{ left: `${Math.max(2, Math.min(98, markerPercent))}%` }}
        />
      )}
    </div>
  );
}
