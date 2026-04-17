/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Waves, Search } from 'lucide-react';
import NotificationsCenter from './NotificationsCenter';

interface TopBarProps {
  showSearch?: boolean;
  onLogoClick?: () => void;
}

export default function TopBar({ showSearch = true, onLogoClick }: TopBarProps) {
  return (
    <header className="fixed top-0 w-full z-50 bg-primary/90 backdrop-blur-md shadow-lg shadow-primary/10 flex justify-between items-center px-6 py-4">
      <div 
        className="flex items-center gap-3 cursor-pointer select-none active:scale-95 transition-transform" 
        onClick={onLogoClick}
      >
        <Waves className="text-white w-6 h-6" fill="currentColor" />
        <h1 className="text-lg font-bold tracking-wide text-white">Water Safe</h1>
      </div>
      <div className="flex items-center gap-2">
        {showSearch && (
          <button className="text-white/90 p-2 hover:bg-white/10 transition-colors rounded-full flex items-center justify-center">
            <Search className="w-5 h-5" />
          </button>
        )}
        <NotificationsCenter />
      </div>
    </header>
  );
}
