/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProjectPickerModal } from './components/ProjectPickerModal';
import { StudioProvider, useStudio } from './context/StudioContext';
import { LandingAuthScreen } from './screens/LandingAuthScreen';
import { PendingApprovalScreen } from './screens/PendingApprovalScreen';
import { HomeDashboardScreen } from './screens/HomeDashboardScreen';
import { ProjectWorkspaceScreen } from './screens/ProjectWorkspaceScreen';
import { AIImageStudioScreen } from './screens/AIImageStudioScreen';
import { AIVideoStudioScreen } from './screens/AIVideoStudioScreen';
import { AIAudioStudioScreen } from './screens/AIAudioStudioScreen';
import { TimelineEditorScreen } from './screens/TimelineEditorScreen';
import { ExportSettingsScreen } from './screens/ExportSettingsScreen';
import { JobsQueueScreen } from './screens/JobsQueueScreen';
import { ComputeUsageScreen } from './screens/ComputeUsageScreen';
import { CreatorProfileScreen } from './screens/CreatorProfileScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AdminConsoleScreen } from './screens/AdminConsoleScreen';

const StudioRouter: React.FC = () => {
  const { screen, toast } = useStudio();

  const renderScreen = () => {
    switch (screen) {
      case 'landing':
        return <LandingAuthScreen />;
      case 'pending':
        return <PendingApprovalScreen />;
      case 'hub':
        return <HomeDashboardScreen />;
      case 'project':
        return <ProjectWorkspaceScreen />;
      case 'image':
        return <AIImageStudioScreen />;
      case 'video':
        return <AIVideoStudioScreen />;
      case 'audio':
        return <AIAudioStudioScreen />;
      case 'timeline':
        return <TimelineEditorScreen />;
      case 'export':
        return <ExportSettingsScreen />;
      case 'jobs':
        return <JobsQueueScreen />;
      case 'usage':
        return <ComputeUsageScreen />;
      case 'profile':
        return <CreatorProfileScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'admin':
        return <AdminConsoleScreen />;
      default:
        return <HomeDashboardScreen />;
    }
  };

  return (
    <>
      {renderScreen()}
      <ProjectPickerModal />
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-2.5 rounded-lg bg-inverse-surface text-inverse-on-surface text-body-md font-medium shadow-modal flex items-center gap-2.5"
        >
          <span className="material-symbols-outlined text-[18px] text-primary-soft">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StudioProvider>
        <StudioRouter />
      </StudioProvider>
    </ErrorBoundary>
  );
}
