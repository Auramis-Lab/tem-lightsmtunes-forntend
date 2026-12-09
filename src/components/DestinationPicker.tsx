import React from 'react';
import { useStudio } from '../context/StudioContext';

export const DestinationPicker: React.FC = () => {
  const {
    screen,
    projects,
    activeProject,
    setActiveProjectId,
    openProjectPickerFor,
    showToast,
  } = useStudio();

  const handleChange = (nextId: string) => {
    if (nextId === '__new__') {
      openProjectPickerFor(screen, 'create');
      return;
    }
    setActiveProjectId(nextId);
    const proj = projects.find((p) => p.id === nextId);
    showToast(`Switched studio to "${proj?.name || 'Project'}"`);
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <label className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface-container-low border border-outline-variant/80 hover:border-primary transition-colors">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-outline shrink-0">
          <span className="material-symbols-outlined text-[15px] text-primary">folder_open</span>
          <span>Project:</span>
        </span>
        <select
          aria-label="Choose project"
          value={activeProject.id}
          onChange={(e) => handleChange(e.target.value)}
          className="bg-transparent text-label-sm font-semibold text-on-surface focus:outline-none cursor-pointer max-w-[190px] truncate"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
          <option value="__new__">+ Start New Project...</option>
        </select>
      </label>
      <button
        type="button"
        onClick={() => openProjectPickerFor(screen, 'create')}
        className="h-7 px-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:border-primary text-[11px] font-semibold text-primary inline-flex items-center gap-0.5 cursor-pointer"
        title="Start a brand new project"
      >
        <span className="material-symbols-outlined text-[15px]">add</span>
        <span className="hidden sm:inline">New</span>
      </button>
    </div>
  );
};
