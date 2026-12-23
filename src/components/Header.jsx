import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Bell,
  User,
  Moon,
  Sun,
  LogOut,
  ShieldAlert,
  Info,
  X,
  ExternalLink,
  LayoutGrid,
  BookOpen,
  Calendar,
  FileText,
  Layers,
  FileCheck2,
  House
} from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';

/**
 * Calm workspace top bar. Contains search, announcements trigger, account controls,
 * and on mobile/tablet (< 1024px) opens the full-height white left navigation drawer.
 */
export default function Header({
  currentView,
  setCurrentView,
  isSidebarCollapsed = false,
  cinemaMode,
  setCinemaMode
}) {
  const {
    currentUser,
    logout,
    globalSearchQuery,
    setGlobalSearchQuery,
    announcements,
    unreadAnnouncementsCount,
    markAnnouncementsRead
  } = useDatabase();

  const searchInputRef = useRef(null);
  const announcementsRef = useRef(null);
  const profileRef = useRef(null);

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showAnnouncementsDropdown, setShowAnnouncementsDropdown] = useState(false);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';
  const brandDestination = currentUser ? 'my-learning' : 'learning';

  const initials = currentUser?.name
    ? currentUser.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'L';

  useEffect(() => {
    const handleOpenAnnouncements = () => {
      setShowAnnouncementsDropdown(true);
      setShowProfileMenu(false);
      markAnnouncementsRead?.();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowAnnouncementsDropdown(false);
        setShowProfileMenu(false);
        setShowMobileDrawer(false);
      }
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    const handleClickOutside = (e) => {
      if (announcementsRef.current && !announcementsRef.current.contains(e.target)) {
        setShowAnnouncementsDropdown(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };

    window.addEventListener('learnopia_open_announcements', handleOpenAnnouncements);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('learnopia_open_announcements', handleOpenAnnouncements);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [markAnnouncementsRead]);

  const handleSearchChange = (value) => {
    setGlobalSearchQuery?.(value);
    if (value.trim() && !['learning', 'resources', 'studio', 'my-learning'].includes(currentView)) {
      setCurrentView?.('learning');
    }
  };

  const navigateFromDrawer = (view) => {
    setShowMobileDrawer(false);
    setCurrentView?.(view);
  };

  const DRAWER_LINKS = [
    { id: 'my-learning', label: 'Study', icon: LayoutGrid },
    { id: 'learning', label: 'Courses', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'resources', label: 'Resources', icon: FileText },
    { id: 'studio', label: 'Studio', icon: Layers },
  ];

  return (
    <>
      <header className="relative z-30 bg-surface-sunken px-4 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-3 shrink-0 shadow-[0_5px_18px_rgba(20,20,22,0.08)]">
        {/* Left: Mobile/Tablet Drawer Trigger + Brand (Hidden on Desktop where Sidebar shows Brand) */}
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <button
            type="button"
            onClick={() => setCurrentView?.(brandDestination)}
            className="flex items-center gap-2 min-h-[44px] pr-2 bg-transparent border-0 cursor-pointer text-text-primary"
          >
            <img
              src={cinemaMode ? '/learnopia-logo-dark-on.svg' : '/learnopia-logo-light-off.svg'}
              alt=""
              className="w-6 h-6 shrink-0"
            />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">Learnopia</span>
          </button>
        </div>

        {/* Center/Left Search (Desktop & Tablet) */}
        <div
          className="workspace-global-search hidden md:flex flex-1 max-w-md relative md:mx-auto lg:absolute lg:top-1/2 lg:flex-none lg:w-full"
          style={{ '--workspace-sidebar-half': isSidebarCollapsed ? '34px' : '124px' }}
        >
          <Search
            size={15}
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="search"
            aria-label="Search courses and resources"
            placeholder="Search courses and documents..."
            value={globalSearchQuery || ''}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full h-11 pl-10 pr-9 rounded-xl bg-surface text-sm text-text-primary placeholder:text-text-muted shadow-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
          />
          {globalSearchQuery && (
            <button
              type="button"
              onClick={() => setGlobalSearchQuery?.('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Right: Search toggle (phone) + Announcements + Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
          <button
            type="button"
            onClick={() => setCinemaMode?.(!cinemaMode)}
            aria-label={cinemaMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="md:hidden w-10 h-10 rounded-full bg-caution text-ink flex items-center justify-center hover:brightness-95 cursor-pointer shadow-xs"
          >
            {cinemaMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Announcements Bell */}
          <div className="relative" ref={announcementsRef}>
            <button
              type="button"
              onClick={() => {
                const next = !showAnnouncementsDropdown;
                setShowAnnouncementsDropdown(next);
                setShowProfileMenu(false);
                if (next) markAnnouncementsRead?.();
              }}
              aria-label={`Notices${unreadAnnouncementsCount > 0 ? ` (${unreadAnnouncementsCount} unread)` : ''}`}
              aria-expanded={showAnnouncementsDropdown}
              className="relative w-11 h-11 rounded-lg flex items-center justify-center text-text-primary hover:bg-surface cursor-pointer"
            >
              <Bell size={18} />
              {unreadAnnouncementsCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-caution border border-ink"
                />
              )}
            </button>

            {showAnnouncementsDropdown && (
              <div
                role="region"
                aria-label="Campus announcements"
                className="fixed sm:absolute right-3 left-3 sm:left-auto sm:right-0 top-[70px] sm:top-full sm:mt-2 sm:w-80 rounded-2xl bg-surface p-4 z-40 space-y-3 shadow-md"
              >
                <div className="flex items-center justify-between pb-2">
                  <span className="text-sm font-semibold text-text-primary">Announcements</span>
                  <button
                    type="button"
                    onClick={() => setShowAnnouncementsDropdown(false)}
                    aria-label="Close announcements"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-hover cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>

                {!announcements || announcements.length === 0 ? (
                  <p className="text-sm text-text-secondary py-4 text-center">No announcements yet.</p>
                ) : (
                  <div className="divide-y divide-border-subtle max-h-72 overflow-y-auto">
                    {announcements.slice(0, 6).map((ann) => (
                      <div key={ann.id} className="py-2.5 space-y-1 text-left">
                        <div className="text-sm font-medium text-text-primary">{ann.title}</div>
                        <p className="text-xs text-text-secondary leading-relaxed">{ann.message}</p>
                        {(ann.link || ann.resourceUrl) && (
                          <a
                            href={ann.link || ann.resourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-text-primary underline"
                          >
                            <span>{ann.resourceTitle || 'Open link'}</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Account Menu / Sign in */}
          {currentUser ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((v) => !v);
                  setShowAnnouncementsDropdown(false);
                }}
                aria-label="Account menu"
                aria-expanded={showProfileMenu}
            className="min-h-[44px] px-2 rounded-lg flex items-center gap-2 hover:bg-surface-hover cursor-pointer text-text-primary"
              >
                {currentUser.picture ? (
                  <img
                    src={currentUser.picture}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover border border-border-subtle shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-accent-ink text-text-on-dark flex items-center justify-center text-xs font-semibold shrink-0">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline text-sm font-medium max-w-[120px] truncate">
                  {currentUser.name || 'Account'}
                </span>
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-surface p-2 z-40 space-y-1 text-left shadow-md">
                  <div className="px-3 py-2">
                    <div className="text-sm font-semibold text-text-primary truncate">
                      {currentUser.name || 'Student'}
                    </div>
                    <div className="text-xs text-text-secondary truncate">{currentUser.email || 'Guest mode'}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setCurrentView?.('landing');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-sm text-text-primary hover:bg-surface-hover cursor-pointer"
                  >
                    <House size={15} />
                    <span>Landing page</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setCurrentView?.('profile');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-sm text-text-primary hover:bg-surface-hover cursor-pointer"
                  >
                    <User size={15} />
                    <span>Profile & settings</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        setCurrentView?.('admin');
                      }}
                      className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-sm text-text-primary hover:bg-surface-hover cursor-pointer"
                    >
                      <ShieldAlert size={15} />
                      <span>Admin</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      logout?.();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium text-accent-danger hover:bg-accent-danger-bg cursor-pointer mt-1"
                  >
                    <LogOut size={15} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentView?.('auth')}
              className="min-h-[44px] px-4 rounded-full bg-accent-ink text-text-on-dark text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* Non-Overlapping In-Flow Mobile Search Row */}
      {showMobileSearch && (
        <div className="md:hidden px-4 py-2.5 bg-canvas shadow-sm">
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            />
            <input
              type="search"
              autoFocus
              aria-label="Search courses and resources"
              placeholder="Search courses and documents..."
              value={globalSearchQuery || ''}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-surface text-sm text-text-primary placeholder:text-text-muted shadow-xs focus:outline-none focus:ring-2 focus:ring-accent-blue"
            />
            {globalSearchQuery && (
              <button
                type="button"
                onClick={() => setGlobalSearchQuery?.('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* White Full-Height Left-Aligned Navigation Drawer (< 1024px) via Portal so iframes never cover it */}
      {showMobileDrawer && typeof document !== 'undefined' && createPortal(
        <div
          className="lg:hidden fixed inset-0 z-[99999] flex bg-ink/55"
          onClick={() => setShowMobileDrawer(false)}
        >
          <nav
            aria-label="Navigation drawer"
            className="w-[290px] max-w-[85vw] h-full bg-surface flex flex-col text-left shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 text-text-primary">
                <img
                  src={cinemaMode ? '/learnopia-logo-dark-on.svg' : '/learnopia-logo-light-off.svg'}
                  alt=""
                  className="w-6 h-6 shrink-0"
                />
                <span className="text-[17px] font-semibold tracking-[-0.02em]">Learnopia</span>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileDrawer(false)}
                aria-label="Close navigation menu"
                className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {DRAWER_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentView === item.id ||
                  (item.id === 'learning' && currentView === 'learning-player') ||
                  (item.id === 'attendance' && currentView === 'timetable');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateFromDrawer(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[48px] px-3.5 rounded-lg flex items-center gap-3 text-base cursor-pointer ${
                      isActive
                        ? 'bg-accent-ink text-text-on-dark font-semibold'
                        : 'text-text-primary hover:bg-surface-hover font-medium'
                    }`}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-3 mt-3 space-y-1">
                <button
                  type="button"
                  onClick={() => navigateFromDrawer('about')}
                  className={`w-full min-h-[48px] px-3.5 rounded-lg flex items-center gap-3 text-base cursor-pointer ${
                    currentView === 'about'
                      ? 'bg-accent-ink text-text-on-dark font-semibold'
                      : 'text-text-primary hover:bg-surface-hover font-medium'
                  }`}
                >
                  <Info size={18} aria-hidden="true" />
                  <span>About</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateFromDrawer('terms')}
                  className={`w-full min-h-[48px] px-3.5 rounded-lg flex items-center gap-3 text-base cursor-pointer ${
                    currentView === 'terms'
                      ? 'bg-accent-ink text-text-on-dark font-semibold'
                      : 'text-text-primary hover:bg-surface-hover font-medium'
                  }`}
                >
                  <FileCheck2 size={18} aria-hidden="true" />
                  <span>Terms</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigateFromDrawer('admin')}
                    className={`w-full min-h-[48px] px-3.5 rounded-lg flex items-center gap-3 text-base cursor-pointer ${
                      currentView === 'admin'
                        ? 'bg-accent-ink text-text-on-dark font-semibold'
                        : 'text-text-primary hover:bg-surface-hover font-medium'
                    }`}
                  >
                    <ShieldAlert size={18} aria-hidden="true" />
                    <span>Admin</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 space-y-1 shrink-0">
              <button
                type="button"
                onClick={() => setCinemaMode?.(!cinemaMode)}
                className="w-full min-h-[44px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
              >
                {cinemaMode ? <Sun size={16} /> : <Moon size={16} />}
                <span>{cinemaMode ? 'Switch to light theme' : 'Switch to dark theme'}</span>
              </button>
            </div>
          </nav>
        </div>,
        document.body
      )}
    </>
  );
}
