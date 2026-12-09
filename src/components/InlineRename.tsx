import React, { useEffect, useRef, useState } from 'react';

interface InlineRenameProps {
  value: string;
  onSave: (nextTitle: string) => void;
  textClassName?: string;
  compact?: boolean;
}

export const InlineRename: React.FC<InlineRenameProps> = ({
  value,
  onSave,
  textClassName = 'text-title-md font-semibold text-on-surface truncate',
  compact = false,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const clean = draft.trim();
    if (clean && clean !== value) {
      onSave(clean);
    } else {
      setDraft(value);
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <div
        className="flex items-center gap-1 min-w-0 w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          maxLength={140}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setDraft(value);
              setEditing(false);
            }
          }}
          onBlur={commit}
          aria-label="Rename item"
          className={`flex-1 min-w-0 rounded-md bg-surface-container-lowest border border-primary px-2 text-on-surface focus:outline-none ${
            compact ? 'h-6 text-[12px] font-semibold' : 'h-7 text-body-md font-semibold'
          }`}
        />
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            commit();
          }}
          className="w-6 h-6 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-pointer"
          title="Save name"
          aria-label="Save name"
        >
          <span className="material-symbols-outlined text-[14px]">check</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 min-w-0 group/rename">
      <span className={textClassName}>{value}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setDraft(value);
          setEditing(true);
        }}
        className={`rounded-md text-outline hover:text-primary hover:bg-primary-soft/50 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          compact ? 'w-5 h-5' : 'w-6 h-6'
        }`}
        title="Rename"
        aria-label={`Rename ${value}`}
      >
        <span className={`material-symbols-outlined ${compact ? 'text-[13px]' : 'text-[15px]'}`}>
          edit
        </span>
      </button>
    </div>
  );
};
