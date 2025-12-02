import React from 'react';
import { HardDrive, CheckCircle } from 'lucide-react';
import { DRIVE_PATH_ROOT } from '../types';

export const DriveIndicator: React.FC<{ subfolder?: string }> = ({ subfolder }) => {
  return (
    <div className="flex items-center space-x-2 text-xs text-green-600 bg-green-50 border border-green-200 px-3 py-1 rounded-full w-fit">
      <HardDrive size={14} />
      <span className="font-mono">
        Synced: {DRIVE_PATH_ROOT}{subfolder ? `\\${subfolder}` : ''}
      </span>
      <CheckCircle size={14} />
    </div>
  );
};