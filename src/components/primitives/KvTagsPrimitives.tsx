import React, { useState } from 'react';
import { Check, Plus, Tag, X } from './Icons';
import { sliceVisibleKvTags } from '../../utils/iiotLogic';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { Input } from '../ui/input';
import { cn } from '../../lib/utils';

/**
 * Compact hairline KV tag capsules for cards and table rows.
 * Renders up to `maxVisible` (default 3) pills and folds overflow into `+N` with tooltip.
 */
export function KvTagPills({
  tags,
  maxVisible = 3,
  nowrap = false,
  className,
}: {
  tags: Record<string, string>;
  maxVisible?: number;
  nowrap?: boolean;
  className?: string;
}) {
  const { visible, hidden, overflowCount } = sliceVisibleKvTags(tags, maxVisible);
  if (visible.length === 0) return null;

  const hiddenTooltip = hidden.map(([k, v]) => `${k}=${v}`).join(' · ');

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 min-w-0',
        nowrap ? 'flex-nowrap' : 'flex-wrap',
        className
      )}
    >
      {visible.map(([k, v]) => (
        <span
          key={k}
          title={`${k}=${v}`}
          className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] bg-secondary/80 border border-border text-[11px] font-num text-foreground/80 whitespace-nowrap leading-tight"
        >
          <span className="text-muted-foreground">{k}=</span>
          <span>{v}</span>
        </span>
      ))}
      {overflowCount > 0 && (
        <span
          title={hiddenTooltip}
          aria-label={`其余 ${overflowCount} 个标签：${hiddenTooltip}`}
          className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] bg-secondary/50 border border-border text-[11px] font-num text-muted-foreground whitespace-nowrap leading-tight"
        >
          +{overflowCount}
        </span>
      )}
    </div>
  );
}

/**
 * Multi-select KV Tag filter pill strip for list/grid toolbars.
 * Styled in the 95/5 neutral hairline design language matching Device Management.
 */
export function KvTagFilterBar({
  allTags,
  selectedTags,
  onToggleTag,
  onClear,
  className,
}: {
  allTags: string[];
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  onClear: () => void;
  className?: string;
}) {
  const { t } = useAppPreferences();
  if (allTags.length === 0) return null;

  return (
    <div
      role="group"
      aria-label={t('按 KV 标签多选筛选', 'Filter by KV tags')}
      className={cn('flex flex-wrap items-center gap-1.5', className)}
    >
      <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground pr-1 whitespace-nowrap">
        <Tag className="w-3.5 h-3.5 text-jewel-teal shrink-0" />
        <span>{t('KV 标签', 'KV Tags')}</span>
      </span>

      {allTags.map((tag) => {
        const active = selectedTags.includes(tag);
        const eqIdx = tag.indexOf('=');
        const keyPart = eqIdx > 0 ? tag.slice(0, eqIdx) : tag;
        const valPart = eqIdx > 0 ? tag.slice(eqIdx + 1) : '';
        return (
          <button
            key={tag}
            type="button"
            aria-pressed={active}
            onClick={() => onToggleTag(tag)}
            className={cn(
              'h-7 px-2 rounded-[6px] border text-[11.5px] font-num inline-flex items-center gap-1 whitespace-nowrap transition-all duration-150 cursor-pointer',
              active
                ? 'bg-foreground text-background border-foreground shadow-2xs'
                : 'bg-card text-foreground/80 border-border hover:border-border-hover hover:bg-secondary/60'
            )}
          >
            {active && <Check className="w-3 h-3 shrink-0" />}
            <span>
              <span className={active ? 'opacity-75' : 'text-muted-foreground'}>
                {keyPart}
                {eqIdx > 0 ? '=' : ''}
              </span>
              {valPart}
            </span>
          </button>
        );
      })}

      {selectedTags.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="h-7 px-2 rounded-[6px] text-[11.5px] text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap cursor-pointer"
        >
          {t('清空标签', 'Clear tags')} ({selectedTags.length})
        </button>
      )}
    </div>
  );
}

/**
 * Inspector KV Tags editor section: sits below KeyValueMetaList,
 * supports inline adding and removing KV tags with live updates.
 */
export function KvTagInspectorSection({
  tags,
  onUpdateTags,
}: {
  tags: Record<string, string>;
  onUpdateTags: (nextTags: Record<string, string>) => void;
}) {
  const { t } = useAppPreferences();
  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');
  const [error, setError] = useState<string | null>(null);

  const entries = Object.entries(tags);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const k = newKey.trim();
    const v = newVal.trim();
    if (!k || !v) {
      setError(t('请填写完整的键名与键值', 'Enter both key and value'));
      return;
    }
    onUpdateTags({ ...tags, [k]: v });
    setNewKey('');
    setNewVal('');
    setError(null);
  };

  const handleRemove = (keyToRemove: string) => {
    const next = { ...tags };
    delete next[keyToRemove];
    onUpdateTags(next);
  };

  return (
    <div className="border-t border-border pt-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
          <Tag className="w-3.5 h-3.5 text-jewel-teal shrink-0" />
          <span>{t('KV 标签', 'KV Tags')}</span>
        </div>
        <span className="text-[11px] font-num text-muted-foreground">{entries.length}</span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-border px-2.5 py-2 text-[11.5px] text-muted-foreground">
          {t('暂无 KV 标签，可在下方行内添加', 'No KV tags yet')}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {entries.map(([k, v]) => (
            <span
              key={k}
              className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-[6px] bg-secondary/80 border border-border text-[11.5px] font-num text-foreground/90 whitespace-nowrap"
            >
              <span>
                <span className="text-muted-foreground">{k}=</span>
                {v}
              </span>
              <button
                type="button"
                aria-label={`${t('删除标签', 'Remove tag')} ${k}=${v}`}
                onClick={() => handleRemove(k)}
                className="w-4 h-4 rounded-[4px] inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="space-y-1.5 pt-0.5">
        <div className="flex items-center gap-1.5">
          <Input
            type="text"
            aria-label={t('新增标签键名', 'New tag key')}
            value={newKey}
            onChange={(e) => {
              setNewKey(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t('键名 (如 vendor)', 'Key')}
            className="h-7 px-2 text-[11.5px] font-num flex-1 min-w-0"
          />
          <Input
            type="text"
            aria-label={t('新增标签键值', 'New tag value')}
            value={newVal}
            onChange={(e) => {
              setNewVal(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t('键值 (如 台达)', 'Value')}
            className="h-7 px-2 text-[11.5px] font-num flex-1 min-w-0"
          />
          <button
            type="submit"
            aria-label={t('添加标签', 'Add tag')}
            className="h-7 px-2 rounded-[7px] bg-primary text-primary-foreground hover:bg-primary/90 text-[11.5px] font-medium inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        {error && (
          <div role="alert" className="text-[11px] text-destructive">
            {error}
          </div>
        )}
      </form>
    </div>
  );
}
