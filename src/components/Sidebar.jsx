import React from 'react';
import {
  LayoutGrid,
  BookOpen,
  Calendar,
  FileText,
  Layers,
  ShieldAlert,
  PanelLeftClose,
  PanelLeftOpen,
  Info,
  Sun,
  Moon,
  LogIn,
  FileCheck2,
  House
} from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';

/**
 * Full-height Gemini-style collapsing navigation rail.
 * Positioned in normal flex flow on desktop (>= 1024px) so it never overlaps
 * the top bar or main workspace content.
 */
export default function Sidebar({
  currentView,
  setCurrentView,
  isCollapsed,
  setIsCollapsed,
  onOpenProfile,
  cinemaMode,
  setCinemaMode
}) {
  const { currentUser } = useDatabase();

  const NAV_ITEMS = [
    { id: 'my-learning', label: 'Dashboard', icon: LayoutGrid },
    { id: 'learning', label: 'Courses', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'resources', label: 'Resources', icon: FileText },
    { id: 'studio', label: 'Studio', icon: Layers },
  ];

  const isAdminOrOwner = currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner');
  const brandDestination = currentUser ? 'my-learning' : 'learning';

  const userInitials = currentUser?.name
    ? currentUser.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?';

  const handleToggleCollapse = () => {
    setIsCollapsed?.(!isCollapsed);
  };

  return (
    <aside
      aria-label="Workspace navigation"
      className={`hidden lg:flex flex-col shrink-0 h-full bg-sidebar shadow-[5px_0_18px_rgba(20,20,22,0.05)] transition-[width] duration-200 select-none ${
        isCollapsed ? 'w-[68px]' : 'w-[248px]'
      }`}
    >
      {/* Top Header: Predictable Logo + Rail Toggle */}
      <div
        className={`h-16 flex items-center shrink-0 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setCurrentView?.(brandDestination)}
            title={currentUser ? 'Go to Study workspace' : 'Browse Courses'}
            className="flex items-center gap-2.5 min-h-[44px] pr-2 text-text-primary cursor-pointer bg-transparent border-0 text-left"
          >
            <img
              src={cinemaMode ? '/learnopia-logo-dark-on.svg' : '/learnopia-logo-light-off.svg'}
              alt=""
              className="w-6 h-6 shrink-0"
            />
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-text-primary">
              Learnopia
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleCollapse}
          aria-label={isCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
          aria-expanded={!isCollapsed}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="w-11 h-11 rounded-xl bg-surface-sunken flex items-center justify-center text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer transition-colors"
        >
          {isCollapsed ? <img src="/learnopia-logo-light-off.svg" alt="" className="w-6 h-6" /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav aria-label="Primary destinations" className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentView === item.id ||
            (item.id === 'learning' && currentView === 'learning-player') ||
            (item.id === 'attendance' && currentView === 'timetable');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentView?.(item.id)}
              title={isCollapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-full min-h-[44px] flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : 'px-3'
              } ${
                isActive
                  ? (cinemaMode ? 'bg-accent-plum-bg text-accent-plum font-semibold' : 'bg-caution text-ink font-semibold')
                  : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary font-medium'
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" className="shrink-0" />
              {!isCollapsed && (
                <span className="flex-1 text-left text-sm truncate">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}

        {/* Secondary Navigation Group */}
        <div className="pt-3 mt-3 space-y-1">
          <button
            type="button"
            onClick={() => setCurrentView?.('landing')}
            title={isCollapsed ? 'Landing page' : undefined}
            aria-label="Open landing page"
            aria-current={currentView === 'landing' ? 'page' : undefined}
            className={`w-full min-h-[44px] flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${isCollapsed ? 'justify-center px-0' : 'px-3'} ${currentView === 'landing' ? (cinemaMode ? 'bg-accent-plum-bg text-accent-plum font-semibold' : 'bg-caution text-ink font-semibold') : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary font-medium'}`}
          >
            <House size={18} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="flex-1 text-left text-sm">Landing page</span>}
          </button>
          <button
            type="button"
            onClick={() => setCurrentView?.('about')}
            title={isCollapsed ? 'About' : undefined}
            aria-label="About Learnopia"
            aria-current={currentView === 'about' ? 'page' : undefined}
            className={`relative w-full min-h-[44px] flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center px-0' : 'px-3'
            } ${
              currentView === 'about'
                ? (cinemaMode ? 'bg-accent-plum-bg text-accent-plum font-semibold' : 'bg-caution text-ink font-semibold')
                : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary font-medium'
            }`}
          >
            <Info size={18} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="flex-1 text-left text-sm">About</span>}
          </button>

          <button
            type="button"
            onClick={() => setCurrentView?.('terms')}
            title={isCollapsed ? 'Terms' : undefined}
            aria-label="Terms"
            aria-current={currentView === 'terms' ? 'page' : undefined}
            className={`relative w-full min-h-[44px] flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center px-0' : 'px-3'
            } ${
              currentView === 'terms'
                ? (cinemaMode ? 'bg-accent-plum-bg text-accent-plum font-semibold' : 'bg-caution text-ink font-semibold')
                : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary font-medium'
            }`}
          >
            <FileCheck2 size={18} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="flex-1 text-left text-sm">Terms</span>}
          </button>

          {isAdminOrOwner && (
            <button
              type="button"
              onClick={() => setCurrentView?.('admin')}
              title={isCollapsed ? 'Admin' : undefined}
              aria-label="Admin"
              aria-current={currentView === 'admin' ? 'page' : undefined}
              className={`relative w-full min-h-[44px] flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : 'px-3'
              } ${
                currentView === 'admin'
                  ? (cinemaMode ? 'bg-accent-plum-bg text-accent-plum font-semibold' : 'bg-caution text-ink font-semibold')
                  : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary font-medium'
              }`}
            >
              <ShieldAlert size={18} aria-hidden="true" className="shrink-0" />
              {!isCollapsed && <span className="flex-1 text-left text-sm">Admin</span>}
            </button>
          )}
        </div>
      </nav>

      {/* Bottom Theme & Account Controls */}
      <div className="p-2.5 space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => setCinemaMode?.(!cinemaMode)}
          title={cinemaMode ? 'Switch to light palette' : 'Switch to dark palette'}
          aria-label={cinemaMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className={`w-full min-h-[44px] flex items-center gap-3 rounded-lg text-text-secondary hover:bg-surface hover:text-text-primary cursor-pointer transition-colors ${
            isCollapsed ? 'justify-center px-0' : 'px-3'
          }`}
        >
          {cinemaMode ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          {!isCollapsed && (
            <span className="flex-1 text-left text-sm font-medium">
              {cinemaMode ? 'Light theme' : 'Dark theme'}
            </span>
          )}
        </button>

        {currentUser ? (
          <button
            type="button"
            onClick={onOpenProfile}
            title={isCollapsed ? `${currentUser.name || 'Account'}` : undefined}
            aria-label="Open profile and account settings"
            className={`w-full min-h-[44px] flex items-center gap-2.5 rounded-lg hover:bg-surface cursor-pointer transition-colors ${
              isCollapsed ? 'justify-center px-0' : 'px-2.5'
          } ${currentView === 'profile' ? (cinemaMode ? 'bg-accent-plum-bg' : 'bg-caution') : ''}`}
          >
            {currentUser.picture ? (
              <img
                src={currentUser.picture}
                alt=""
                className="w-7 h-7 rounded-full object-cover border border-border-subtle shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-accent-ink text-text-on-dark flex items-center justify-center text-xs font-semibold shrink-0">
                {userInitials}
              </div>
            )}
            {!isCollapsed && (
              <div className="flex-1 text-left min-w-0">
                <div className="text-sm font-medium text-text-primary truncate leading-tight">
                  {currentUser.name || 'Student'}
                </div>
                <div className="text-xs text-text-muted truncate leading-tight">
                  {currentUser.role === 'owner' ? 'Owner' : currentUser.role === 'admin' ? 'Admin' : 'Account'}
                </div>
              </div>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCurrentView?.('auth')}
            title={isCollapsed ? 'Sign in' : undefined}
            aria-label="Sign in to account"
            className={`w-full min-h-[44px] flex items-center gap-2.5 rounded-full bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer font-semibold text-sm ${
              isCollapsed ? 'justify-center px-0 w-11 mx-auto' : 'px-4 justify-center'
            }`}
          >
            <LogIn size={16} aria-hidden="true" />
            {!isCollapsed && <span>Sign in</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
