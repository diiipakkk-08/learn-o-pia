/**
 * CreatorStudio.jsx
 * Modernized Creator, Educator & Academic Studio Workspace.
 * 
 * Features:
 * 1. Curate & Link YouTube Playlists & Courses (with automatic YouTube metadata curation)
 * 2. Upload Open Study Vault Materials (Notes, Formulas, PYQs, Code)
 * 3. Campus Broadcast & Notice Publishing (with custom author and resource attachments)
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactDOM from 'react-dom';
import {
  useDatabase,
  extractYoutubePlaylistId,
  fetchYoutubePlaylistVideos,
  fetchYoutubeMetadata,
  getUserDesignation
} from '../../context/DatabaseContext';
import {
  Plus, BookOpen, Trash2, ChevronDown, Check, X, Copy,
  Video, Tag, Globe, Lock, ExternalLink,
  Sparkles, FileText, Loader2, Play, AlertCircle, ArrowLeft,
  Search, LayoutList, LayoutGrid
} from 'lucide-react';
import { resolveCourseBanner, resolveCourseLectureCount } from '../../utils/courseMetadata';

// ── Portal Dropdown Helper ──────────────────────────────────────────────────
function PortalDropdown({ triggerRef, menuRef, isOpen, children }) {
  const [style, setStyle] = useState({});

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      setStyle({
        position: 'absolute',
        top: r.bottom + window.scrollY + 4,
        left: r.left + window.scrollX,
        width: r.width,
        zIndex: 99999,
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: '10px',
        padding: '6px 0',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '260px',
        overflowY: 'auto'
      });
    }
  }, [isOpen, triggerRef]);

  if (!isOpen) return null;
  return ReactDOM.createPortal(
    <div ref={menuRef} style={style}>{children}</div>,
    document.body
  );
}

// ── Custom Dropdown Select ───────────────────────────────────────────────────
function CustomStudioSelect({ label, value, options, onChange, placeholder = 'Select Option' }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      const clickedTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const clickedMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!clickedTrigger && !clickedMenu) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [isOpen]);

  const activeOption = options.find(opt => String(opt.value) === String(value));

  return (
    <div style={{ width: '100%' }}>
      {label && <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600 }}>{label}</label>}
      <div
        ref={triggerRef}
        className="custom-dropdown-trigger"
        onClick={() => setIsOpen(o => !o)}
        style={{
          width: '100%',
          height: '38px',
          padding: '6px 12px',
          fontSize: '0.8rem',
          background: 'var(--bg-surface)',
          borderRadius: '8px',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer'
        }}
      >
        <span style={{ color: activeOption ? 'var(--text-primary)' : 'var(--text-muted)' }}>
          {activeOption ? activeOption.label : placeholder}
        </span>
        <ChevronDown size={14} style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s', opacity: 0.6 }} />
      </div>
      <PortalDropdown triggerRef={triggerRef} menuRef={menuRef} isOpen={isOpen}>
        {options.map(opt => (
          <button
            key={opt.value}
            type="button"
            onClick={() => { onChange(opt.value); setIsOpen(false); }}
            style={{
              padding: '10px 16px',
              fontSize: '0.85rem',
              textAlign: 'left',
              background: String(value) === String(opt.value) ? 'var(--primary)' : 'transparent',
              color: String(value) === String(opt.value) ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: String(value) === String(opt.value) ? 600 : 400,
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              transition: 'background 0.15s',
              width: '100%'
            }}
          >
            {opt.label}
          </button>
        ))}
      </PortalDropdown>
    </div>
  );
}

// ── Error Boundary ───────────────────────────────────────────────────────────
class StudioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Creator Studio caught error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-4xl mx-auto p-8 my-10 rounded-xl border border-border-subtle bg-surface text-center space-y-4 animate-fade-in">
          <h2 className="text-xl font-semibold text-text-primary">Studio</h2>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            A temporary view update was caught cleanly. Reload your studio or return to courses.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-5 min-h-[44px] rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Main Creator Studio Workspace ─────────────────────────────────────────────
function CreatorStudioInner({ setCurrentView, setSelectedPlaylistId }) {
  const {
    currentUser,
    courses,
    subjects,
    createCourseWithPlaylist,
    deleteCourseCatalogItem,
    deleteCourse,
    deleteSubject,
    deleteSubjectPlaylist,
    enrollInPlaylist,
    standaloneResources,
    addStandaloneResource,
    deleteStandaloneResource
  } = useDatabase();

  const isAdmin = currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner' || currentUser.isAdmin);

  // Active Studio Tab: 'courses' | 'resources'
  const [activeTab, setActiveTab] = useState('courses');
  const [studioPage, setStudioPage] = useState(1);
  const STUDIO_PAGE_SIZE = 16;

  // ── COURSES & PLAYLISTS STATE ──────────────────────────────────────────────
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [courseYtUrl, setCourseYtUrl] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseAuthor, setCourseAuthor] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseCategory, setCourseCategory] = useState('Computer Science & IT');
  const [courseCustomCategory, setCourseCustomCategory] = useState('');
  const [courseKeywords, setCourseKeywords] = useState('');
  const [courseBanner, setCourseBanner] = useState('');
  const [courseIsPublic, setCourseIsPublic] = useState(true);
  const [isCuratingYt, setIsCuratingYt] = useState(false);
  const [courseError, setCourseError] = useState('');
  const [courseToast, setCourseToast] = useState('');

  // Auto-Curate Metadata when YouTube URL is pasted / typed
  const handleYoutubeUrlChange = async (url) => {
    setCourseYtUrl(url);
    setCourseError('');
    const trimmed = url.trim();
    if (!trimmed) return;

    if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be') || trimmed.startsWith('PL')) {
      setIsCuratingYt(true);
      try {
        const meta = await fetchYoutubeMetadata(trimmed);
        if (meta) {
          if (!courseTitle.trim() && meta.title) setCourseTitle(meta.title);
          if (!courseAuthor.trim() && meta.author) setCourseAuthor(meta.author);
          if (!courseDesc.trim() && meta.description) setCourseDesc(meta.description);
          if (meta.thumbnailUrl && !courseBanner) setCourseBanner(meta.thumbnailUrl);
        }
      } catch (err) {
        console.warn('Auto metadata curation notice:', err);
      } finally {
        setIsCuratingYt(false);
      }
    }
  };

  const handleCreateCourseSubmit = async (e) => {
    e.preventDefault();
    setCourseError('');
    if (!courseTitle.trim() || !courseYtUrl.trim()) {
      setCourseError('Please provide a course title and a YouTube playlist or video link.');
      return;
    }

    let cleanPlId = extractYoutubePlaylistId(courseYtUrl);
    if (!cleanPlId) {
      // Also accept direct YouTube video link
      const vidMatch = courseYtUrl.match(/(?:watch\?v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
      if (vidMatch && vidMatch[1]) {
        cleanPlId = vidMatch[1];
      }
    }

    if (!cleanPlId) {
      setCourseError('Please provide a valid YouTube playlist URL (?list=...) or lecture video link.');
      return;
    }

    try {
      const finalCategory = courseCategory === 'Others' ? (courseCustomCategory.trim() || 'Others') : courseCategory;
      if (createCourseWithPlaylist) {
        const res = await createCourseWithPlaylist({
          title: courseTitle.trim(),
          author: courseAuthor.trim() || currentUser?.name || 'Faculty Educator',
          description: courseDesc.trim() || `Complete lecture series for ${courseTitle.trim()}.`,
          category: finalCategory,
          department: finalCategory,
          youtubePlaylistUrl: courseYtUrl.trim(),
          isPublic: courseIsPublic,
          bannerUrl: courseBanner.trim() || '',
          keywords: courseKeywords.trim()
        });

        if (res?.playlistId && typeof enrollInPlaylist === 'function') {
          enrollInPlaylist(res.playlistId);
        }
      }

      setCourseToast(`Published course "${courseTitle.trim()}" successfully!`);
      setCourseTitle('');
      setCourseAuthor('');
      setCourseDesc('');
      setCourseYtUrl('');
      setCourseBanner('');
      setCourseCustomCategory('');
      setCourseKeywords('');
      setCourseIsPublic(true);
      setShowCourseModal(false);
      setTimeout(() => setCourseToast(''), 4000);
    } catch (err) {
      setCourseError('Failed to publish course. Please check your internet connection.');
    }
  };

  const handleDeleteCourseItem = async (item) => {
    if (!window.confirm(`Are you sure you want to delete "${item.title}" from the catalog?`)) return;
    try {
      if (deleteCourseCatalogItem) {
        await deleteCourseCatalogItem({
          courseId: item.courseId || item.id,
          subjectId: item.subjectId,
          playlistId: item.playlistId || item.id
        });
      } else {
        if (item.playlistId) await deleteSubjectPlaylist(item.playlistId);
        if (item.subjectId) await deleteSubject(item.subjectId);
        if (item.id) await deleteCourse(item.id);
      }
      setCourseToast(`Removed "${item.title}".`);
      setTimeout(() => setCourseToast(''), 3000);
    } catch (err) {
      console.error('Delete item error:', err);
    }
  };

  // Compile all courses & playlists for Studio display
  const allStudioCourses = useMemo(() => {
    const list = [];
    const seen = new Set();

    (subjects || []).forEach(sub => {
      (sub.playlists || []).forEach(pl => {
        if (!pl.id || seen.has(pl.id)) return;
        seen.add(pl.id);
        const isAuthored = (pl.author && pl.author.toLowerCase() === (currentUser?.name || '').toLowerCase()) ||
                           pl.author === 'Faculty Educator' ||
                           isAdmin;
        if (isAuthored) {
          list.push({
            id: pl.id,
            playlistId: pl.id,
            subjectId: sub.id,
            courseId: sub.courseId,
            title: pl.title,
            author: pl.author || 'Educator',
            description: pl.description || '',
            category: sub.title || 'University Course',
            lectureCount: resolveCourseLectureCount(pl),
            isPublic: pl.isPublic !== false && pl.is_public !== false,
            youtubePlaylistId: pl.youtubePlaylistId || pl.youtube_playlist_id || '',
            bannerUrl: resolveCourseBanner(pl)
          });
        }
      });
    });

    (courses || []).forEach(c => {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        const isAuthored = (c.author && c.author.toLowerCase() === (currentUser?.name || '').toLowerCase()) ||
                           (c.creatorName && c.creatorName.toLowerCase() === (currentUser?.name || '').toLowerCase()) ||
                           (c.creatorId && c.creatorId === currentUser?.id) ||
                           (!currentUser && (c.creatorId === 'admin' || c.creatorId === 'guest' || !c.creatorId)) ||
                           isAdmin;
        if (isAuthored) {
          list.push({
            id: c.id,
            playlistId: c.youtubePlaylistId || c.id,
            courseId: c.id,
            title: c.title,
            author: c.author || c.creatorName || 'Instructor',
            description: c.description || '',
            category: c.department || 'Core Engineering',
            lectureCount: resolveCourseLectureCount(c),
            isPublic: c.isPublic !== false && c.is_public !== false,
            youtubePlaylistId: c.youtubePlaylistId || '',
            bannerUrl: resolveCourseBanner(c),
            keywords: c.keywords || ''
          });
        }
      }
    });

    return list;
  }, [subjects, courses, currentUser, isAdmin]);

  // ── STUDIO COURSES FILTER & VIEW STATE ────────────────────────────────────
  const [studioSearch, setStudioSearch] = useState('');
  const [studioCategory, setStudioCategory] = useState('all');
  const [studioViewMode, setStudioViewMode] = useState('list'); // 'list' (default directory ledger) | 'grid'

  const filteredStudioCourses = useMemo(() => {
    let res = allStudioCourses;
    const q = (studioSearch || '').trim().toLowerCase();
    if (q) {
      res = res.filter(c =>
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.author && c.author.toLowerCase().includes(q)) ||
        (c.category && c.category.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
      );
    }
    if (studioCategory !== 'all') {
      res = res.filter(c => {
        const text = ((c.category || '') + ' ' + (c.title || '') + ' ' + (c.description || '')).toLowerCase();
        if (studioCategory === 'sem-1') return text.includes('sem 1') || text.includes('semester 1') || text.includes('first year') || text.includes('1st sem');
        if (studioCategory === 'sem-2') return text.includes('sem 2') || text.includes('semester 2') || text.includes('2nd sem');
        if (studioCategory === 'sem-3') return text.includes('sem 3') || text.includes('semester 3') || text.includes('3rd sem');
        if (studioCategory === 'sem-4') return text.includes('sem 4') || text.includes('semester 4') || text.includes('4th sem');
        if (studioCategory === 'sem-5') return text.includes('sem 5') || text.includes('semester 5') || text.includes('5th sem');
        if (studioCategory === 'sem-6') return text.includes('sem 6') || text.includes('semester 6') || text.includes('6th sem');
        if (studioCategory === 'sem-7') return text.includes('sem 7') || text.includes('semester 7') || text.includes('7th sem');
        if (studioCategory === 'sem-8') return text.includes('sem 8') || text.includes('semester 8') || text.includes('8th sem');
        if (studioCategory === 'cs') return text.includes('cs') || text.includes('computer') || text.includes('web') || text.includes('dsa') || text.includes('programming') || text.includes('software');
        if (studioCategory === 'math-physics') return text.includes('math') || text.includes('physic') || text.includes('calculus');
        return true;
      });
    }
    return res;
  }, [allStudioCourses, studioSearch, studioCategory]);

  // ── STUDY VAULT & RESOURCES STATE ──────────────────────────────────────────
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resType, setResType] = useState('pdf');
  const [resCategory, setResCategory] = useState('Formula Sheet & Quick Reference');
  const [resCustomCategory, setResCustomCategory] = useState('');
  const [resKeywords, setResKeywords] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resIsPublic, setResIsPublic] = useState(true);
  const [resToast, setResToast] = useState('');

  const handlePublishResource = (e) => {
    e.preventDefault();
    if (!resTitle.trim() || !resUrl.trim()) return;

    const finalCategory = resCategory === 'Others' ? (resCustomCategory.trim() || 'Others') : resCategory;
    if (typeof addStandaloneResource === 'function') {
      addStandaloneResource({
        title: resTitle.trim(),
        url: resUrl.trim(),
        type: resType,
        category: finalCategory,
        description: resDesc.trim(),
        author: currentUser?.name || 'Educator',
        isPublic: resIsPublic,
        keywords: resKeywords.trim()
      });
    }

    setResTitle('');
    setResUrl('');
    setResDesc('');
    setResCustomCategory('');
    setResKeywords('');
    setResIsPublic(true);
    setShowResourceModal(false);
    setResToast('Study resource published to Academic Vault!');
    setTimeout(() => setResToast(''), 3500);
  };

  const myVaultResources = useMemo(() => {
    return (standaloneResources || []).filter(res => {
      return (res.author && res.author.toLowerCase() === (currentUser?.name || '').toLowerCase()) ||
             res.uploaderId === currentUser?.id ||
             isAdmin;
    });
  }, [standaloneResources, currentUser, isAdmin]);

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-8 animate-fade-in text-left overflow-x-hidden">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[30px] sm:text-[36px] font-semibold text-text-primary tracking-[-0.03em] leading-[1.12]">
              Studio
            </h1>
            {isAdmin && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-sunken text-text-secondary">
                Admin
              </span>
            )}
          </div>
          <p className="text-sm text-text-secondary mt-1">
            Publish curated lecture playlists and study documents.
          </p>
        </div>

        {(courseToast || resToast) && (
          <div role="status" className="px-4 py-2 rounded-xl text-sm font-medium bg-surface-sunken text-text-primary animate-fade-in flex items-center gap-2">
            <Check size={15} className="text-accent-forest" />
            <span>{courseToast || resToast}</span>
          </div>
        )}
      </div>

      {/* Studio Mode Tabs */}
      <div className="flex items-center gap-2 border-b border-border-subtle pb-4 overflow-x-auto">
        <button
          type="button"
          onClick={() => {
            setActiveTab('courses');
            setShowCourseModal(false);
            setShowResourceModal(false);
          }}
          className={`px-4 h-10 rounded-full text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'courses'
              ? 'bg-accent-ink text-text-on-dark'
              : 'bg-surface-sunken text-text-secondary hover:bg-surface-hover hover:text-text-primary'
          }`}
        >
          <Video size={15} />
          <span>Courses ({allStudioCourses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('resources');
            setShowCourseModal(false);
            setShowResourceModal(false);
          }}
          className={`px-4 h-10 rounded-full text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'resources'
              ? 'bg-accent-ink text-text-on-dark'
              : 'bg-surface-sunken text-text-secondary hover:bg-surface-hover hover:text-text-primary'
          }`}
        >
          <FileText size={15} />
          <span>Documents ({myVaultResources.length})</span>
        </button>
      </div>

      {/* =================================================================
          TAB 1: COURSES & PLAYLISTS
      ================================================================= */}
      {activeTab === 'courses' && (
        showCourseModal ? (
          <div className="rounded-xl border border-border-subtle bg-surface p-6 space-y-6 animate-fade-in max-w-3xl">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <button
                type="button"
                onClick={() => setShowCourseModal(false)}
                className="px-4 min-h-[44px] rounded-lg border border-border-subtle text-sm font-medium bg-canvas hover:bg-surface-hover text-text-primary flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft size={15} />
                <span>Back to courses</span>
              </button>
              <span className="text-xs font-medium text-text-secondary">New playlist</span>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-text-primary">Add a YouTube playlist</h2>
              <p className="text-sm text-text-secondary leading-relaxed">
                Paste a YouTube playlist or lecture video link. Titles and syllabus episodes are fetched automatically. Public courses appear in the community catalog.
              </p>
            </div>

            {courseError && (
              <div role="alert" className="px-4 py-3 rounded-lg border border-ink text-sm bg-caution text-ink font-semibold">
                {courseError}
              </div>
            )}

            <form onSubmit={handleCreateCourseSubmit} className="space-y-4">
              <div>
                <label htmlFor="studio-yt-url" className="text-sm font-medium text-text-primary block mb-1.5">
                  YouTube playlist or video link
                </label>
                <div className="relative">
                  <input
                    id="studio-yt-url"
                    type="url"
                    placeholder="https://www.youtube.com/playlist?list=PL..."
                    value={courseYtUrl}
                    onChange={(e) => handleYoutubeUrlChange(e.target.value)}
                    className="w-full h-11 px-3.5 pr-28 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong font-mono-tabular"
                    required
                  />
                  {isCuratingYt && (
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-xs text-text-secondary font-medium">
                      <Loader2 size={14} className="animate-spin" />
                      <span>Fetching...</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="studio-course-title" className="text-sm font-medium text-text-primary block mb-1.5">
                    Course title
                  </label>
                  <input
                    id="studio-course-title"
                    type="text"
                    placeholder="e.g. Data Structures and Algorithms"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="studio-course-author" className="text-sm font-medium text-text-primary block mb-1.5">
                    Instructor or channel
                  </label>
                  <input
                    id="studio-course-author"
                    type="text"
                    placeholder="e.g. MIT OpenCourseWare"
                    value={courseAuthor}
                    onChange={(e) => setCourseAuthor(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="studio-course-cat" className="text-sm font-medium text-text-primary block mb-1.5">
                    Department / category
                  </label>
                  <select
                    id="studio-course-cat"
                    value={courseCategory}
                    onChange={(e) => setCourseCategory(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  >
                    <option value="Computer Science & IT">Computer Science & IT</option>
                    <option value="Electronics & Communication">Electronics & Communication</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                    <option value="Applied Sciences & Maths">Applied Sciences & Maths</option>
                    <option value="General & Foundational">General & Foundational</option>
                    <option value="Others">Others (Custom Category)</option>
                  </select>
                </div>

                <div>
                  <span className="text-sm font-medium text-text-primary block mb-1.5">
                    Visibility
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCourseIsPublic(true)}
                      className={`flex-1 h-11 px-3 rounded-xl text-sm font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        courseIsPublic
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary'
                      }`}
                    >
                      <Globe size={14} />
                      <span>Public</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCourseIsPublic(false)}
                      className={`flex-1 h-11 px-3 rounded-xl text-sm font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        !courseIsPublic
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary'
                      }`}
                    >
                      <Lock size={14} />
                      <span>Private</span>
                    </button>
                  </div>
                </div>
              </div>

              {courseCategory === 'Others' && (
                <div>
                  <label htmlFor="studio-custom-cat" className="text-sm font-medium text-text-primary block mb-1.5">
                    Custom category
                  </label>
                  <input
                    id="studio-custom-cat"
                    type="text"
                    placeholder="e.g. Artificial Intelligence"
                    value={courseCustomCategory}
                    onChange={(e) => setCourseCustomCategory(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="studio-course-keywords" className="text-sm font-medium text-text-primary block mb-1.5">
                    Tags <span className="text-text-muted font-normal">(optional)</span>
                  </label>
                  <input
                    id="studio-course-keywords"
                    type="text"
                    placeholder="c++, trees, graphs"
                    value={courseKeywords}
                    onChange={(e) => setCourseKeywords(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  />
                </div>

                <div>
                  <label htmlFor="studio-course-banner" className="text-sm font-medium text-text-primary block mb-1.5">
                    Thumbnail URL <span className="text-text-muted font-normal">(optional)</span>
                  </label>
                  <input
                    id="studio-course-banner"
                    type="url"
                    placeholder="Auto-fetched from YouTube"
                    value={courseBanner}
                    onChange={(e) => setCourseBanner(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="studio-course-desc" className="text-sm font-medium text-text-primary block mb-1.5">
                  Syllabus overview <span className="text-text-muted font-normal">(optional)</span>
                </label>
                <textarea
                  id="studio-course-desc"
                  rows={3}
                  placeholder="Topics covered, prerequisites, or target semester..."
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong resize-vertical"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="px-4 h-10 rounded-xl text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={15} />
                  <span>Publish course</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {/* Toolbar */}
            {(allStudioCourses.length > 0 || studioSearch || studioCategory !== 'all') && <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="text-sm text-text-muted font-mono-tabular">
                {filteredStudioCourses.length} of {allStudioCourses.length} courses
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                <div className="relative w-full sm:w-56">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type="search"
                    aria-label="Search courses or instructor"
                    placeholder="Search courses..."
                    value={studioSearch}
                    onChange={(e) => {
                      setStudioSearch(e.target.value);
                      setStudioPage(1);
                    }}
                    className="w-full h-10 pl-9 pr-8 rounded-xl border border-border-subtle bg-surface-sunken text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  />
                  {studioSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudioSearch('');
                        setStudioPage(1);
                      }}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  aria-label="Filter courses by category"
                  value={studioCategory}
                  onChange={(e) => {
                    setStudioCategory(e.target.value);
                    setStudioPage(1);
                  }}
                  className="max-w-full h-10 px-3 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none cursor-pointer"
                >
                  <option value="all">All departments</option>
                  <option value="sem-1">Semester 1</option>
                  <option value="sem-2">Semester 2</option>
                  <option value="sem-3">Semester 3</option>
                  <option value="sem-4">Semester 4</option>
                  <option value="sem-5">Semester 5</option>
                  <option value="sem-6">Semester 6</option>
                  <option value="sem-7">Semester 7</option>
                  <option value="sem-8">Semester 8</option>
                  <option value="cs">Computer Science & IT</option>
                  <option value="math-physics">Math & Physics</option>
                </select>

                <div className="flex items-center rounded-xl bg-surface-sunken p-1">
                  <button
                    type="button"
                    onClick={() => setStudioViewMode('list')}
                    aria-label="List view"
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      studioViewMode === 'list'
                        ? 'bg-accent-ink text-text-on-dark'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                    title="List view"
                  >
                    <LayoutList size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioViewMode('grid')}
                    aria-label="Grid view"
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      studioViewMode === 'grid'
                        ? 'bg-accent-ink text-text-on-dark'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                    title="Grid view"
                  >
                    <LayoutGrid size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCourseModal(true)}
                  className="px-4 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                >
                  <Plus size={15} />
                  <span>Add course</span>
                </button>
              </div>
            </div>}

            {filteredStudioCourses.length === 0 ? (
              <div className="resource-empty">
                <span className="resource-empty__icon"><Video size={26} /></span>
                <h2 className="text-lg font-semibold text-text-primary">
                  {studioSearch || studioCategory !== 'all' ? 'No matching courses' : 'No courses added yet'}
                </h2>
                <p className="text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
                  {studioSearch || studioCategory !== 'all'
                    ? 'Clear your search terms or switch department filters.'
                    : 'Paste a YouTube playlist URL to import lectures and organize a course here.'}
                </p>
                {studioSearch || studioCategory !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStudioSearch('');
                      setStudioCategory('all');
                    }}
                    className="px-4 h-10 rounded-xl text-sm font-medium border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary cursor-pointer"
                  >
                    Reset filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCourseModal(true)}
                    className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus size={15} />
                    <span>Add your first course</span>
                  </button>
                )}
              </div>
            ) : studioViewMode === 'list' ? (
              (() => {
                const totalPages = Math.max(1, Math.ceil(filteredStudioCourses.length / STUDIO_PAGE_SIZE));
                const currentPage = Math.min(studioPage, totalPages);
                const paginatedStudioCourses = filteredStudioCourses.slice(
                  (currentPage - 1) * STUDIO_PAGE_SIZE,
                  currentPage * STUDIO_PAGE_SIZE
                );

                return (
                  <div className="space-y-6">
                    <div className="divide-y divide-border-subtle border-y border-border-subtle">
                      <div className="hidden sm:grid sm:grid-cols-12 gap-3 py-3 text-xs font-medium text-text-muted">
                        <div className="sm:col-span-5">Course</div>
                        <div className="sm:col-span-3">Department</div>
                        <div className="sm:col-span-2">Instructor</div>
                        <div className="sm:col-span-2 text-right">Actions</div>
                      </div>

                      {paginatedStudioCourses.map((c) => (
                        <div
                          key={c.id}
                          className="py-3.5 px-2 -mx-2 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 sm:items-center hover:bg-surface-hover/50 transition-colors min-w-0"
                        >
                          <div className="sm:col-span-5 flex items-center gap-3 min-w-0">
                            <div className="w-16 h-10 rounded-lg overflow-hidden bg-surface-sunken shrink-0">
                              {c.bannerUrl ? (
                                <img src={c.bannerUrl} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-text-muted">
                                  <Video size={14} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <h3 className="text-sm font-semibold text-text-primary truncate" title={c.title}>
                                  {c.title}
                                </h3>
                                {c.lectureCount > 0 && (
                                  <span className="text-xs font-mono-tabular text-text-muted shrink-0 hidden md:inline">
                                    • {c.lectureCount}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-text-muted truncate mt-0.5">
                                {c.description || 'Playlist course'}
                              </p>
                            </div>
                          </div>

                          <div className="sm:col-span-3 flex flex-wrap items-center gap-2 min-w-0">
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-sunken text-text-secondary truncate max-w-[180px]">
                              {c.category}
                            </span>
                            <span className="text-xs text-text-muted inline-flex items-center gap-1 shrink-0">
                              {c.isPublic ? <Globe size={11} /> : <Lock size={11} />}
                              <span>{c.isPublic ? 'Public' : 'Private'}</span>
                            </span>
                          </div>

                          <div className="sm:col-span-2 text-xs text-text-secondary truncate">
                            {c.author}
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-start sm:justify-end gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const ytLink = `https://www.youtube.com/playlist?list=${(c.playlistId || c.id).replace('pl-', '')}`;
                                navigator.clipboard.writeText(ytLink);
                                setCourseToast(`Copied playlist link for "${c.title}"`);
                                setTimeout(() => setCourseToast(''), 3000);
                              }}
                              aria-label={`Copy playlist URL for ${c.title}`}
                              className="w-10 h-10 rounded-xl hover:bg-surface-hover text-text-muted hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
                              title="Copy YouTube Playlist URL"
                            >
                              <Copy size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCourseItem(c)}
                              aria-label={`Delete ${c.title}`}
                              className="w-11 h-11 rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                              title="Delete course"
                            >
                              <Trash2 size={14} />
                            </button>

                            {setSelectedPlaylistId && setCurrentView && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPlaylistId(c.playlistId || c.id);
                                  setCurrentView('learning-player');
                                }}
                                className="px-3.5 h-9 rounded-xl text-xs font-semibold bg-accent-ink text-text-on-dark flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                              >
                                <Play size={11} fill="currentColor" />
                                <span>Open</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {totalPages > 1 && (
                      <div className="flex items-center justify-between pt-2 text-sm">
                        <span className="font-mono-tabular text-text-muted">Page {currentPage} of {totalPages}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setStudioPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage <= 1}
                            className="px-4 h-10 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
                          >
                            Previous
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudioPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage >= totalPages}
                            className="px-4 h-10 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              /* VIEW MODE 2: BORDERLESS GRID VIEW */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
                {filteredStudioCourses.map((c) => (
                  <article key={c.id} className="flex flex-col space-y-2.5 group">
                    <div className="relative aspect-video w-full rounded-xl bg-surface-sunken overflow-hidden">
                      {c.bannerUrl ? (
                        <img
                          src={c.bannerUrl}
                          alt=""
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-text-muted">
                          <Video size={24} />
                        </div>
                      )}
                      {c.lectureCount > 0 && (
                        <span className="absolute bottom-2 right-2 text-xs font-mono-tabular px-2 py-0.5 rounded-md bg-black/80 text-white">
                          {c.lectureCount} videos
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between text-xs text-text-muted">
                        <span className="truncate">{c.category}</span>
                        <span>{c.isPublic ? 'Public' : 'Private'}</span>
                      </div>
                      <h3 className="text-base font-semibold text-text-primary line-clamp-1" title={c.title}>
                        {c.title}
                      </h3>
                      <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                        {c.description || 'University playlist series.'}
                      </p>
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-2">
                      <span className="text-xs text-text-muted truncate max-w-[140px]">
                        {c.author}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const ytLink = `https://www.youtube.com/playlist?list=${(c.playlistId || c.id).replace('pl-', '')}`;
                            navigator.clipboard.writeText(ytLink);
                            setCourseToast('Copied playlist link');
                            setTimeout(() => setCourseToast(''), 3000);
                          }}
                          aria-label={`Copy link for ${c.title}`}
                          className="w-9 h-9 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                          title="Copy playlist link"
                        >
                          <Copy size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCourseItem(c)}
                          aria-label={`Delete ${c.title}`}
                          className="w-11 h-11 rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                          title="Delete course"
                        >
                          <Trash2 size={14} />
                        </button>

                        {setSelectedPlaylistId && setCurrentView && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPlaylistId(c.playlistId || c.id);
                              setCurrentView('learning-player');
                            }}
                            className="px-3.5 h-9 rounded-xl text-xs font-semibold bg-accent-ink text-text-on-dark flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                          >
                            <Play size={11} fill="currentColor" />
                            <span>Open</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )
      )}

      {/* =================================================================
          TAB 2: DOCUMENTS
      ================================================================= */}
      {activeTab === 'resources' && (
        showResourceModal ? (
          <div className="rounded-xl border border-border-subtle bg-surface p-6 space-y-6 animate-fade-in max-w-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <button
                type="button"
                onClick={() => setShowResourceModal(false)}
                className="px-3.5 h-10 rounded-xl text-sm font-medium bg-surface hover:bg-surface-hover text-text-primary flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft size={15} />
                <span>Back to documents</span>
              </button>
              <span className="text-xs font-medium text-text-muted">Publish document</span>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-text-primary">Publish study document</h2>
              <p className="text-sm text-text-secondary leading-relaxed">
                Share formula sheets, lecture notes, or past question paper links.
              </p>
            </div>

            <form onSubmit={handlePublishResource} className="space-y-4">
              <div>
                <label htmlFor="studio-res-title" className="text-sm font-medium text-text-primary block mb-1.5">
                  Document title
                </label>
                <input
                  id="studio-res-title"
                  type="text"
                  placeholder="e.g. Engineering Mathematics Formula Sheet"
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  required
                />
              </div>

              <div>
                <label htmlFor="studio-res-url" className="text-sm font-medium text-text-primary block mb-1.5">
                  File URL
                </label>
                <input
                  id="studio-res-url"
                  type="url"
                  placeholder="https://drive.google.com/... or https://example.com/notes.pdf"
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong font-mono-tabular"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="studio-res-cat" className="text-sm font-medium text-text-primary block mb-1.5">
                    Category
                  </label>
                  <select
                    id="studio-res-cat"
                    value={resCategory}
                    onChange={(e) => setResCategory(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                  >
                    <option value="Formula Sheet & Quick Reference">Formula Sheet & Quick Reference</option>
                    <option value="Semester Organizer & PYQ">Semester Organizer & PYQ</option>
                    <option value="Handwritten Lecture Notes">Handwritten Lecture Notes</option>
                    <option value="Lab Manual & Viva Code">Lab Manual & Viva Code</option>
                    <option value="Others">Others (Custom Category)</option>
                  </select>
                </div>

                <div>
                  <span className="text-sm font-medium text-text-primary block mb-1.5">
                    Visibility
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResIsPublic(true)}
                      className={`flex-1 h-11 px-3 rounded-xl text-sm font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        resIsPublic
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary'
                      }`}
                    >
                      <Globe size={14} />
                      <span>Public</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResIsPublic(false)}
                      className={`flex-1 h-11 px-3 rounded-xl text-sm font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        !resIsPublic
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary'
                      }`}
                    >
                      <Lock size={14} />
                      <span>Private</span>
                    </button>
                  </div>
                </div>
              </div>

              {resCategory === 'Others' && (
                <div>
                  <label htmlFor="studio-res-custom-cat" className="text-sm font-medium text-text-primary block mb-1.5">
                    Custom category
                  </label>
                  <input
                    id="studio-res-custom-cat"
                    type="text"
                    placeholder="e.g. Project Reports"
                    value={resCustomCategory}
                    onChange={(e) => setResCustomCategory(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor="studio-res-keywords" className="text-sm font-medium text-text-primary block mb-1.5">
                  Tags <span className="text-text-muted font-normal">(optional)</span>
                </label>
                <input
                  id="studio-res-keywords"
                  type="text"
                  placeholder="formulas, pyq, unit 1"
                  value={resKeywords}
                  onChange={(e) => setResKeywords(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong"
                />
              </div>

              <div>
                <label htmlFor="studio-res-desc" className="text-sm font-medium text-text-primary block mb-1.5">
                  Description <span className="text-text-muted font-normal">(optional)</span>
                </label>
                <textarea
                  id="studio-res-desc"
                  rows={3}
                  placeholder="Summary of topics included..."
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-border-subtle bg-surface text-text-primary text-sm focus:outline-none focus:border-border-strong resize-vertical"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowResourceModal(false)}
                  className="px-4 h-10 rounded-xl text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={15} />
                  <span>Publish document</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {myVaultResources.length > 0 && <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-sm text-text-secondary">
                Documents you publish become available across student resource searches.
              </p>
              <button
                type="button"
                onClick={() => setShowResourceModal(true)}
                className="px-4 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <Plus size={15} />
                <span>Publish document</span>
              </button>
            </div>}

            {myVaultResources.length === 0 ? (
              <div className="resource-empty">
                <span className="resource-empty__icon"><FileText size={26} /></span>
                <h2 className="text-lg font-semibold text-text-primary">No documents published yet</h2>
                <p className="text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
                  Share links to formula sheets, lecture PDFs, or past year exam papers.
                </p>
                <button
                  type="button"
                  onClick={() => setShowResourceModal(true)}
                  className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus size={15} />
                  <span>Publish document</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-border-subtle border-y border-border-subtle">
                {myVaultResources.map((res) => (
                  <div key={res.id} className="py-4 px-2 -mx-2 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-hover/50 transition-colors">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-text-muted">
                        <span className="px-2 py-0.5 rounded-full bg-surface-sunken text-text-secondary font-medium">
                          {res.category || 'Reference'}
                        </span>
                        <span className="font-mono-tabular uppercase">{res.type || 'PDF'}</span>
                        <span>•</span>
                        <span>{res.isPublic !== false ? 'Public' : 'Private'}</span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-text-primary truncate">{res.title}</h3>
                      <p className="text-xs text-text-secondary truncate">{res.description || res.url}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      {res.url && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 h-10 rounded-xl text-sm font-medium bg-surface-sunken hover:bg-surface-hover text-text-primary flex items-center gap-1.5 transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink size={13} />
                        </a>
                      )}
                      {deleteStandaloneResource && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete "${res.title}"?`)) {
                              deleteStandaloneResource(res.id);
                            }
                          }}
                          aria-label={`Delete ${res.title}`}
                          className="w-11 h-11 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover flex items-center justify-center cursor-pointer transition-colors"
                          title="Delete document"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}

export default function CreatorStudio(props) {
  return (
    <StudioErrorBoundary {...props}>
      <CreatorStudioInner {...props} />
    </StudioErrorBoundary>
  );
}
