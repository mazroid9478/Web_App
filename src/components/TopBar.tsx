import { Check, Copy } from 'lucide-react';
import { ActiveWorkspaceView } from '../types/builder';

interface TopBarProps {
  activeView: ActiveWorkspaceView;
  onSelectView: (view: ActiveWorkspaceView) => void;
  onQuickCopyBlogger: () => void;
  copiedQuick: boolean;
  submissionCount: number;
}

export function TopBar({
  activeView,
  onSelectView,
  onQuickCopyBlogger,
  copiedQuick,
  submissionCount,
}: TopBarProps) {
  const navItems: { id: ActiveWorkspaceView; label: string }[] = [
    { id: 'builder', label: 'Builder Form' },
    { id: 'blogger-export', label: 'Kode Blogger' },
    { id: 'apps-script', label: 'Apps Script' },
    { id: 'firebase', label: 'Firebase' },
    {
      id: 'submissions',
      label: submissionCount > 0 ? `Data Request (${submissionCount})` : 'Data Request',
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => onSelectView('builder')}
        className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
      >
        WebApp Builder
      </button>

      <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-5 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isActive
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onQuickCopyBlogger}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {copiedQuick ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Kode Disalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Salin Kode Blogger</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
