import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from '../primitives/Icons';
import { cn } from '../../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  leadingIcon?: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  disabled?: boolean;
}

interface PopoverRect {
  top: number;
  left: number;
  width: number;
  placement: 'bottom' | 'top';
}

export function Select({
  id,
  ariaLabel,
  value,
  onValueChange,
  options,
  placeholder = '请选择',
  leadingIcon,
  className,
  triggerClassName,
  contentClassName,
  disabled = false,
}: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState<number>(-1);
  const [rect, setRect] = React.useState<PopoverRect | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listboxRef = React.useRef<HTMLDivElement>(null);
  const generatedId = React.useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const selectedIndex = React.useMemo(
    () => options.findIndex((opt) => opt.value === value),
    [options, value]
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const estimatedHeight = Math.min(options.length * 32 + 12, 264);
    const spaceBelow = window.innerHeight - r.bottom - 8;
    const spaceAbove = r.top - 8;
    const flipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const width = Math.max(r.width, 148);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    setRect({
      top: flipUp ? Math.max(8, r.top - Math.min(estimatedHeight, spaceAbove) - 4) : r.bottom + 4,
      left: Math.min(Math.max(8, r.left), maxLeft),
      width,
      placement: flipUp ? 'top' : 'bottom',
    });
  }, [options.length]);

  React.useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex, updatePosition]);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        listboxRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => {
          if (options.length === 0) return -1;
          return prev < options.length - 1 ? prev + 1 : 0;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => {
          if (options.length === 0) return -1;
          return prev > 0 ? prev - 1 : options.length - 1;
        });
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveIndex(options.length - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const chosen = options[activeIndex];
        if (chosen && !chosen.disabled) {
          onValueChange(chosen.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      } else if (e.key === 'Tab') {
        setOpen(false);
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (e.type === 'scroll' && listboxRef.current?.contains(e.target as Node)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, activeIndex, options, onValueChange, updatePosition]);

  return (
    <div className={cn('relative inline-flex w-full', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          'inline-flex h-8 w-full items-center justify-between gap-2 rounded-[8px] border border-border bg-card px-2.5 text-[12.5px] text-foreground transition-all duration-150 hover:border-border-hover focus-visible:outline-none focus-visible:border-ring/60 focus-visible:ring-2 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
          open && 'border-ring/60 ring-2 ring-ring/15',
          triggerClassName
        )}
      >
        <span className="flex items-center gap-1.5 min-w-0 flex-1 text-left">
          {leadingIcon && <span className="shrink-0 inline-flex items-center">{leadingIcon}</span>}
          <span
            className={cn(
              'truncate',
              !selectedOption && 'text-muted-foreground'
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200 ease-out',
            open && 'rotate-180 text-foreground'
          )}
        />
      </button>

      {open &&
        rect &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              top: rect.top,
              left: rect.left,
              minWidth: rect.width,
              maxWidth: Math.max(rect.width, 280),
            }}
            className={cn(
              'fixed z-[80] rounded-[10px] border border-border bg-popover p-1 text-popover-foreground shadow-xs max-h-[260px] overflow-y-auto animate-popover-in',
              contentClassName
            )}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    if (opt.disabled) return;
                    onValueChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={cn(
                    'w-full min-h-[30px] px-2.5 py-1.5 rounded-[7px] flex items-center justify-between gap-2 text-left text-[12.5px] transition-colors duration-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                    isSelected
                      ? 'bg-accent text-foreground font-medium'
                      : isHighlighted
                      ? 'bg-accent/70 text-foreground'
                      : 'text-foreground/85 hover:bg-accent/70 hover:text-foreground'
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
