import React, { lazy, Suspense, useState, useEffect } from 'react';
import { DatabaseProvider, useDatabase } from './context/DatabaseContext';

// Navigation & Shell Components
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';

// Core Workspace Views
import LandingPage from './components/LandingPage';
import NotFound404 from './components/NotFound404';
import TermsModal from './components/TermsModal';
import AdDonationModal from './components/AdDonationModal';
import BroadcastToast from './components/BroadcastToast';
import UserProfileModal from './components/common/UserProfileModal';

import { ShieldAlert, ArrowLeft, X } from 'lucide-react';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '1047648439401-mockclientidforlearnopia.apps.googleusercontent.com';

const MyLearningView = lazy(() => import('./components/learning/MyLearningView'));
const CoursesDashboard = lazy(() => import('./components/learning/CoursesDashboard'));
const LearningPlayer = lazy(() => import('./components/learning/LearningPlayer'));
const AttendanceTracker = lazy(() => import('./components/AttendanceTracker'));
const ResourcesView = lazy(() => import('./components/resources/ResourcesView'));
const CreatorStudio = lazy(() => import('./components/creator/CreatorStudio'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const Profile = lazy(() => import('./components/Profile'));
const About = lazy(() => import('./components/About'));
const Auth = lazy(() => import('./components/Auth'));
const OnboardingModal = lazy(() => import('./components/OnboardingModal'));

function PageLoading() {
  return <div role="status" className="px-5 py-8 text-sm text-text-secondary">Loading workspace…</div>;
}

function AccessDenied({ requiredRole, setCurrentView }) {
  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 py-16 sm:py-24 text-left" aria-labelledby="access-denied-title">
      <div className="max-w-[52ch] space-y-5">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-caution text-ink text-xs font-semibold uppercase tracking-[0.08em]">
          <ShieldAlert size={13} aria-hidden="true" />
          Restricted area
        </span>
        <h1 id="access-denied-title" className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.12] text-text-primary">
          This area is for {requiredRole.toLowerCase()}s only.
        </h1>
        <p className="text-base leading-[1.55] text-text-secondary">
          Your current account does not include administrator permissions. Return to your study home or ask an administrator if your role needs an update.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setCurrentView('my-learning')}
            className="min-h-[44px] px-5 rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark inline-flex items-center gap-2 hover:opacity-90 cursor-pointer"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Go to study home</span>
          </button>
        </div>
      </div>
    </section>
  );
}


function AppContent() {
  const { currentUser, authLoading, logout, loginAsGuest, viewingProfileUser, closeUserProfile } = useDatabase();

  const [currentView, setCurrentView] = useState(() => {
    return localStorage.getItem('learnopia_view') || 'landing';
  });
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [documentPath, setDocumentPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const handlePathChange = () => setDocumentPath(window.location.pathname);
    window.addEventListener('popstate', handlePathChange);
    return () => window.removeEventListener('popstate', handlePathChange);
  }, []);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(() => {
    return localStorage.getItem('learnopia_selected_playlist') || null;
  });
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(() => {
    const val = localStorage.getItem('learnopia_selected_video');
    return val ? parseInt(val, 10) : 0;
  });

  const [cinemaMode, setCinemaMode] = useState(() => {
    try {
      return localStorage.getItem('learnopia_theme') === 'cinema';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('learnopia_theme', cinemaMode ? 'cinema' : 'default');
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', cinemaMode ? 'cinema' : 'default');
        document.documentElement.classList.toggle('dark', cinemaMode);
        document.body.classList.toggle('cinema-mode', cinemaMode);
      }
    } catch {}
  }, [cinemaMode]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('learnopia_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  // Modals state
  const [showAdModal, setShowAdModal] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [showGuestNotice, setShowGuestNotice] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem('learnopia_sidebar_collapsed', isSidebarCollapsed ? 'true' : 'false');
    } catch {}
  }, [isSidebarCollapsed]);

  useEffect(() => {
    if (currentUser?.id) {
      const stored = typeof window !== 'undefined' ? localStorage.getItem(`learnopia_onboarding_done_${currentUser.id}`) : null;
      setOnboardingDone(Boolean(currentUser.onboardingCompleted || stored === 'true'));
    } else {
      setOnboardingDone(false);
    }
  }, [currentUser?.id, currentUser?.onboardingCompleted]);

  // Immediately eject and notify if account is marked suspended
  useEffect(() => {
    if (currentUser && currentUser.status === 'suspended') {
      try {
        sessionStorage.setItem('learnopia_auth_notice', JSON.stringify({
          type: 'error',
          message: 'Your account is suspended. Please contact the administrator.'
        }));
      } catch {}
      if (typeof logout === 'function') logout();
      setCurrentView('auth');
    }
  }, [currentUser, logout]);

  // Handle Supabase OAuth / recovery hash
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      if (
        window.location.hash.includes('access_token=') ||
        window.location.hash.includes('type=signup') ||
        window.location.hash.includes('type=recovery')
      ) {
        const timer = setTimeout(() => {
          try {
            window.history.replaceState(null, '', window.location.pathname);
          } catch {}
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  // Sync view states to localStorage & reset scroll to top on view switch
  useEffect(() => {
    localStorage.setItem('learnopia_view', currentView);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [currentView]);

  useEffect(() => {
    if (selectedPlaylistId) {
      localStorage.setItem('learnopia_selected_playlist', selectedPlaylistId);
    } else {
      localStorage.removeItem('learnopia_selected_playlist');
    }
  }, [selectedPlaylistId]);

  useEffect(() => {
    localStorage.setItem('learnopia_selected_video', selectedVideoIndex.toString());
  }, [selectedVideoIndex]);

  // Auto redirect to workspace if logged in while on auth page
  useEffect(() => {
    if (authLoading) return;
    if (currentUser && currentView === 'auth') {
      setCurrentView('my-learning');
    }
  }, [currentUser, authLoading, currentView]);

  // Unknown document paths and workspace views get a useful recovery page.
  const knownViews = ['landing', 'auth', 'my-learning', 'learning', 'learning-player',
    'attendance', 'timetable', 'resources', 'discussions', 'studio', 'admin', 'profile', 'about', 'terms'];
  const isDocumentPath = documentPath === '/' || documentPath === '/index.html';
  if (!isDocumentPath || !knownViews.includes(currentView)) {
    return (
      <div data-theme={cinemaMode ? 'cinema' : 'default'} className="min-h-screen bg-canvas text-text-primary">
        <NotFound404 setCurrentView={(view) => {
          if (!isDocumentPath) {
            window.history.replaceState(null, '', '/');
            setDocumentPath('/');
          }
          setCurrentView(view);
        }} />
      </div>
    );
  }

  // Standalone Public Landing Page
  if (currentView === 'landing') {
    return (
      <div data-theme={cinemaMode ? 'cinema' : 'default'} className="min-h-screen bg-canvas text-text-primary">
        <BroadcastToast />
        <LandingPage
          setCurrentView={setCurrentView}
          onEnterApp={() => setCurrentView(currentUser ? 'my-learning' : 'auth')}
          onOpenAuth={(mode = 'login') => { setAuthInitialMode(mode); setCurrentView('auth'); }}
          onBrowseCourses={() => setCurrentView('learning')}
          cinemaMode={cinemaMode}
          onToggleTheme={() => setCinemaMode(!cinemaMode)}
        />
      </div>
    );
  }

  // Standalone Auth Page
  if (currentView === 'auth') {
    return (
      <div data-theme={cinemaMode ? 'cinema' : 'default'} className="min-h-screen bg-canvas text-text-primary">
        <BroadcastToast />
        <Suspense fallback={<PageLoading />}><GoogleAuthPage
          setCurrentView={setCurrentView}
          cinemaMode={cinemaMode}
          initialMode={authInitialMode}
          onToggleTheme={() => setCinemaMode(!cinemaMode)}
        /></Suspense>
      </div>
    );
  }

  // Standalone Full-Page Onboarding for New Accounts
  const showOnboardingPage = !!currentUser && !currentUser.onboardingCompleted && !onboardingDone;
  if (showOnboardingPage) {
    return (
      <div data-theme={cinemaMode ? 'cinema' : 'default'} className="min-h-screen bg-canvas text-text-primary">
        <BroadcastToast />
        <Suspense fallback={<PageLoading />}><OnboardingModal
          user={currentUser}
          onComplete={() => setOnboardingDone(true)}
          cinemaMode={cinemaMode}
          onToggleTheme={() => setCinemaMode(!cinemaMode)}
        /></Suspense>
      </div>
    );
  }

  const isAdmin = currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner');

  return (
    <div
      className="h-[100dvh] flex flex-row overflow-hidden transition-colors duration-200 bg-canvas text-text-primary"
      data-theme={cinemaMode ? 'cinema' : 'default'}
    >
      <BroadcastToast />

      {/* Full-Height Gemini-Style Collapsing Left Rail (Desktop >= lg) */}
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        onOpenProfile={() => setCurrentView('profile')}
        cinemaMode={cinemaMode}
        setCinemaMode={setCinemaMode}
      />

      {/* Right Main Column (In-flow next to Sidebar — zero overlap at any width) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header
          currentView={currentView}
          setCurrentView={setCurrentView}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          cinemaMode={cinemaMode}
          setCinemaMode={setCinemaMode}
        />

        {/* Main View Container */}
        <main className="flex-1 w-full overflow-y-auto pb-mobile-nav-clear lg:pb-12">
          {currentUser?.id === 'guest' && showGuestNotice && (
            <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-3">
              <div role="status" className="flex items-center gap-3 rounded-xl bg-accent-blue-bg px-4 py-2.5 text-sm text-text-primary shadow-xs">
                <span className="h-2.5 w-2.5 rounded-full bg-accent-ink shrink-0" aria-hidden="true" />
                <p className="flex-1"><strong className="font-semibold">Guest preview.</strong> Sample timetable and attendance; changes stay in this browser.</p>
                <button type="button" onClick={() => setShowGuestNotice(false)} aria-label="Dismiss guest preview message" className="grid size-8 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-surface-hover"><X size={16} /></button>
              </div>
            </div>
          )}
          {/* Unauthenticated Wall for Protected Views (Allow public browsing of catalog, vault, player, about, and terms) */}
          {!currentUser && !['about', 'terms', 'learning', 'resources', 'learning-player'].includes(currentView) ? (
            <div className="max-w-md mx-auto my-12 px-4 sm:px-6">
              <div className="p-6 sm:p-8 rounded-xl border border-border-subtle bg-surface text-left space-y-4">
                <h1 className="text-2xl font-semibold tracking-[-0.02em] text-text-primary">
                  {currentView === 'attendance'
                    ? 'Sign in to track attendance'
                    : currentView === 'studio'
                    ? 'Sign in to open Studio'
                    : currentView === 'profile'
                    ? 'Sign in to view your profile'
                    : 'Sign in to your study workspace'}
                </h1>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {currentView === 'attendance'
                    ? 'Save your weekly timetable, log daily classes, and monitor your attendance target.'
                    : currentView === 'studio'
                    ? 'Publish playlists and share study documents with learners.'
                    : 'Open your semester folders, today’s schedule, and saved courses.'}
                </p>
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentView('auth')}
                    className="w-full min-h-[44px] px-5 rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
                  >
                    Sign in to workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (loginAsGuest) loginAsGuest();
                    }}
                    className="w-full min-h-[44px] px-4 rounded-lg text-sm font-medium border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary cursor-pointer"
                  >
                    Preview as guest (local only)
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Suspense fallback={<PageLoading />}>
              {currentView === 'my-learning' && (
                <MyLearningView
                  isSidebarCollapsed={isSidebarCollapsed}
                  setCurrentView={setCurrentView}
                  setSelectedPlaylistId={setSelectedPlaylistId}
                  setSelectedVideoIndex={setSelectedVideoIndex}
                />
              )}

              {currentView === 'learning' && (
                <CoursesDashboard
                  isSidebarCollapsed={isSidebarCollapsed}
                  setSelectedPlaylistId={setSelectedPlaylistId}
                  setSelectedVideoIndex={setSelectedVideoIndex}
                  setCurrentView={setCurrentView}
                />
              )}

              {currentView === 'learning-player' && (
                <LearningPlayer
                  isSidebarCollapsed={isSidebarCollapsed}
                  playlistId={selectedPlaylistId}
                  activeVideoIndex={selectedVideoIndex}
                  setActiveVideoIndex={setSelectedVideoIndex}
                  setCurrentView={setCurrentView}
                  cinemaMode={cinemaMode}
                  setCinemaMode={setCinemaMode}
                />
              )}

              {(currentView === 'attendance' || currentView === 'timetable') && (
                <AttendanceTracker
                  key={currentView}
                  initialTab={currentView === 'timetable' ? 'routine' : 'tracker'}
                  isSidebarCollapsed={isSidebarCollapsed}
                  setCurrentView={setCurrentView}
                />
              )}

              {(currentView === 'resources' || currentView === 'discussions') && (
                <ResourcesView
                  isSidebarCollapsed={isSidebarCollapsed}
                  setCurrentView={setCurrentView}
                  setSelectedPlaylistId={setSelectedPlaylistId}
                />
              )}

              {currentView === 'studio' && (
                <CreatorStudio
                  isSidebarCollapsed={isSidebarCollapsed}
                  setCurrentView={setCurrentView}
                  setSelectedPlaylistId={setSelectedPlaylistId}
                />
              )}

              {currentView === 'admin' && (
                isAdmin ? (
                  <AdminDashboard
                    isSidebarCollapsed={isSidebarCollapsed}
                    setCurrentView={setCurrentView}
                  />
                ) : (
                  <AccessDenied requiredRole="Administrator" setCurrentView={setCurrentView} />
                )
              )}

              {currentView === 'profile' && (
                <Profile
                  setCurrentView={setCurrentView}
                  setSelectedPlaylistId={setSelectedPlaylistId}
                />
              )}

              {currentView === 'about' && (
                <About setCurrentView={setCurrentView} />
              )}

              {currentView === 'terms' && (
                <TermsModal standalone setCurrentView={setCurrentView} />
              )}

              {(['404', 'results-404', 'discussions-404'].includes(currentView) ||
                !['my-learning', 'learning', 'attendance', 'timetable', 'learning-player', 'player', 'resources', 'discussions', 'studio', 'admin', 'profile', 'about', 'terms'].includes(currentView)) && (
                <NotFound404 setCurrentView={setCurrentView} />
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <MobileBottomNav currentView={currentView} setCurrentView={setCurrentView} cinemaMode={cinemaMode} />

      {/* Community Ad & Server Free Pledge Modal */}
      {showAdModal && (
        <AdDonationModal
          isOpen={showAdModal}
          onClose={() => setShowAdModal(false)}
        />
      )}

      {/* Dynamic Profile Viewer Modal */}
      {viewingProfileUser && (
        <UserProfileModal
          user={viewingProfileUser}
          onClose={closeUserProfile}
        />
      )}
    </div>
  );
}

const GoogleAuthPage = lazy(async () => {
  const [{ GoogleOAuthProvider }, { default: AuthView }] = await Promise.all([
    import('@react-oauth/google'),
    import('./components/Auth'),
  ]);
  return {
      default: ({ setCurrentView, cinemaMode, initialMode, onToggleTheme }) => (
      <GoogleOAuthProvider clientId={googleClientId}>
        <AuthView
          setCurrentView={setCurrentView}
          cinemaMode={cinemaMode}
          initialMode={initialMode}
          onToggleTheme={onToggleTheme}
        />
      </GoogleOAuthProvider>
    ),
  };
});

export default function App() {
  return (
    <DatabaseProvider>
      <AppContent />
    </DatabaseProvider>
  );
}
