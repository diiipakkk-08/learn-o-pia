/**
 * CoursesDashboard.jsx
 * Browse, search, filter, and enroll into university course subjects and playlist lecture series.
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useDatabase, cleanCourseTitle } from '../../context/DatabaseContext';
import { getWorkspaceFolders, saveWorkspaceFolders, getPinnedSemester } from '../../utils/workspaceFolders';
import { resolveCourseBanner, resolveCourseLectureCount } from '../../utils/courseMetadata';
import CourseCover from './CourseCover';
import {
  FileText,
  Search,
  BookOpen,
  Play,
  Check,
  Copy,
  ChevronRight,
  ChevronLeft,
  Heart,
  X,
  ArrowRight,
  FolderPlus,
  SlidersHorizontal,
  GraduationCap,
  Link2,
  Lock,
  Trash2,
  AlertTriangle
} from 'lucide-react';

const getCuratedCourseThumbnail = (title = '', department = '') => {
  const t = (title + ' ' + department).toLowerCase();
  if (t.includes('physic')) return 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=900&q=80'; // Physics & Optics
  if (t.includes('math') || t.includes('calculus') || t.includes('algebra')) return 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=900&q=80'; // Mathematics & Geometry
  if (t.includes('chem')) return 'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?auto=format&fit=crop&w=900&q=80'; // Chemistry Lab
  if (t.includes('electr') || t.includes('circuit') || t.includes('analog') || t.includes('digital') || t.includes('microprocessor') || t.includes('iot')) return 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80'; // Microchip & Circuits
  if (t.includes('mechanic') || t.includes('graphics') || t.includes('drawing') || t.includes('cad') || t.includes('draft')) return 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80'; // Mechanical & Drafter
  if (t.includes('civil') || t.includes('survey') || t.includes('structure')) return 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80'; // Civil Engineering & Architecture
  if (t.includes('web') || t.includes('sigma') || t.includes('frontend') || t.includes('fullstack') || t.includes('full-stack') || t.includes('javascript') || t.includes('react')) return 'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=900&q=80'; // Modern Web Development
  if (t.includes('data structure') || t.includes('algorithm') || t.includes('dsa') || t.includes('c++') || t.includes('java')) return 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80'; // Algorithms & Code
  if (t.includes('network') || t.includes('cloud') || t.includes('security') || t.includes('os') || t.includes('operating')) return 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80'; // Cloud & Networks
  return 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80'; // University Study Library
};

class CoursesDashboardErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, errorInfo) {
    console.error('CoursesDashboard error caught:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-4xl mx-auto p-8 my-10 rounded-xl border border-border-subtle bg-surface text-center space-y-4 animate-fade-in">
          <h2 className="text-xl font-semibold text-text-primary">Course catalog</h2>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            The course catalog was updated. Reload to continue.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
            className="px-5 min-h-[44px] rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
          >
            Reload catalog
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function CoursesDashboardInner({
  setSelectedPlaylistId,
  setSelectedVideoIndex,
  setCurrentView
}) {
  const {
    courses,
    subjects,
    currentUser,
    enrollInCourse,
    enrollInPlaylist,
    globalSearchQuery,
    setGlobalSearchQuery,
    deleteCourseCatalogItem,
    deleteSubject,
    deleteCourse,
    saveUserFoldersToDb
  } = useDatabase();

  const userId = currentUser?.id || 'guest';
  const isAdmin = currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner' || currentUser.isAdmin);

  const [localSearch, setLocalSearch] = useState(globalSearchQuery || '');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [page, setPage] = useState(1);
  const COURSES_PER_PAGE = 16;
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [copiedPlId, setCopiedPlId] = useState(null);
  const [enrollNotice, setEnrollNotice] = useState(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const sliderRef = useRef(null);
  const filterMenuRef = useRef(null);

  // Folder assignment modal state
  const [courseToAddToFolder, setCourseToAddToFolder] = useState(null);
  const [targetFolderId, setTargetFolderId] = useState('academic');
  const [targetSubfolderId, setTargetSubfolderId] = useState('');

  // Load explorer folders to know if courses are assigned
  // Explorer workspace folders
  const [userFolders, setUserFolders] = useState(() => getWorkspaceFolders(userId));

  // Sync user folders whenever the active user account changes
  useEffect(() => {
    setUserFolders(getWorkspaceFolders(userId));
  }, [userId]);

  // Listen for folder updates across components
  useEffect(() => {
    const handleFoldersUpdated = (e) => {
      if (!e.detail?.userId || e.detail.userId === userId) {
        setUserFolders(getWorkspaceFolders(userId));
      }
    };
    window.addEventListener('learnopia_workspace_folders_updated', handleFoldersUpdated);
    return () => window.removeEventListener('learnopia_workspace_folders_updated', handleFoldersUpdated);
  }, [userId]);

  useEffect(() => {
    if (courseToAddToFolder) {
      setUserFolders(getWorkspaceFolders(userId));
      setTargetFolderId('academic');
      setTargetSubfolderId('');
    }
  }, [courseToAddToFolder, userId]);

  const handleSelectFolder = (folderId) => {
    setTargetFolderId(folderId);
    if (folderId === 'academic') {
      setTargetSubfolderId(getPinnedSemester(userId));
    } else {
      setTargetSubfolderId('');
    }
  };

  // Persistent user course likes (all values start at 0!)
  const [likedCourses, setLikedCourses] = useState(() => {
    try {
      const saved = localStorage.getItem('learnopia_liked_courses');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (globalSearchQuery !== undefined) {
      setLocalSearch(globalSearchQuery);
    }
  }, [globalSearchQuery]);

  useEffect(() => {
    setPage(1);
  }, [localSearch, selectedCategory]);

  // Click outside to close filter menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target)) {
        setShowFilterMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleLike = (courseId, e) => {
    if (e) e.stopPropagation();
    setLikedCourses((prev) => {
      const next = { ...prev, [courseId]: !prev[courseId] };
      try {
        localStorage.setItem('learnopia_liked_courses', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleCopyCourseLink = (course, e) => {
    if (e) e.stopPropagation();
    const ytLink = `https://www.youtube.com/playlist?list=${(course.playlistId || course.id).replace('pl-', '')}`;
    navigator.clipboard.writeText(ytLink);
    setCopiedPlId(course.id);
    setEnrollNotice(`Copied direct link for "${course.title}"!`);
    setTimeout(() => {
      setCopiedPlId(null);
      setEnrollNotice(null);
    }, 2500);
  };

  const scrollSlider = (direction) => {
    if (sliderRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      sliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const query = (localSearch || '').trim().toLowerCase();

  // Unified Subject Courses (Base likes are strictly 0!)
  const allSubjectCourses = useMemo(() => {
    const list = [];
    const seen = new Set();

    // 1. Ingest all semester subjects from DatabaseContext as first-class courses
    (subjects || []).forEach((sub) => {
      const parentCourse = (courses || []).find((c) => c.id === sub.courseId);
      const primaryPl = (sub.playlists && sub.playlists[0]) || null;
      const firstVid = primaryPl?.videos && primaryPl.videos[0];
      const videoId = (firstVid?.youtubeId && !firstVid.youtubeId.startsWith('PL'))
        ? firstVid.youtubeId
        : (firstVid?.url ? (firstVid.url.match(/[?&]v=([^#&]+)/) || [])[1] : null);

      const thumb = videoId
        ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
        : resolveCourseBanner(primaryPl || sub);
      const totalVideos = resolveCourseLectureCount(primaryPl || sub);

      const isEnrolled =
        (currentUser?.enrolledPlaylists || []).includes(primaryPl?.id) ||
        (currentUser?.enrolledCourses || []).includes(sub.courseId);

      const targetPlaylistId = primaryPl?.id || sub.id;

      // Base likes are strictly 0!
      const baseLikes = 0;

      list.push({
        id: targetPlaylistId,
        subjectId: sub.id,
        playlistId: targetPlaylistId,
        title: cleanCourseTitle(sub.title),
        description:
          primaryPl?.description ||
          `Comprehensive university lecture series and curriculum syllabus for ${sub.title}.`,
        category: sub.semester ? `Semester ${sub.semester}` : (parentCourse?.department || 'Core Engineering'),
        department: parentCourse?.department || (sub.title.toLowerCase().includes('physics') || sub.title.toLowerCase().includes('math') ? 'Physics & Math' : 'Engineering Core'),
        author: primaryPl?.author || parentCourse?.creatorName || 'Faculty Instructor',
        lectureCount: totalVideos,
        thumbnailUrl: thumb,
        isEnrolled,
        semester: sub.semester,
        baseLikes,
        keywords: [
          'makaut', 'wbut', 'btech', 'b.tech', 'engineering',
          sub.title.toLowerCase(),
          sub.semester ? `semester ${sub.semester}` : 'core',
          sub.semester ? `sem ${sub.semester}` : 'core',
          parentCourse?.title?.toLowerCase() || '',
          parentCourse?.department?.toLowerCase() || '',
          ...(Array.isArray(sub.keywords) ? sub.keywords : (sub.keywords ? String(sub.keywords).split(',').map(s => s.trim().toLowerCase()) : []))
        ].filter(Boolean)
      });

      if (primaryPl?.id) seen.add(primaryPl.id);
      seen.add(sub.id);
    });

    // 2. Ingest all catalog courses and playlists from courses
    (courses || []).forEach((c) => {
      if (!c || seen.has(c.id)) return;
      const isPublic = c.isPublic !== false && c.is_public !== false;
      if (!isPublic && !isAdmin) return;

      // Skip container-only degree shells that have no playlist, no URL, and no videos
      const hasContent = Boolean(
        c.youtubePlaylistId ||
        c.youtube_playlist_id ||
        c.youtubePlaylistUrl ||
        c.youtube_playlist_url ||
        c.playlistUrl ||
        c.playlist_url ||
        (Array.isArray(c.videos) && c.videos.length > 0) ||
        !c.isDegree
      );
      if (!hasContent) return;

      seen.add(c.id);
      const isEnrolled = (currentUser?.enrolledCourses || []).includes(c.id);
      const baseLikes = 0; // Strictly 0!

      // Resolve semester number
      const semMatch = String(c.semester || c.department || c.title || '').match(/Semester\s*(\d+)|Sem\s*(\d+)/i);
      const semNum = semMatch ? parseInt(semMatch[1] || semMatch[2], 10) : (c.semester ? parseInt(c.semester, 10) : null);

      // Resolve accurate lecture count and first-video playlist banner
      const lectureCount = resolveCourseLectureCount(c);
      const rawPlaylistId = c.youtubePlaylistId || c.youtube_playlist_id || c.id;
      const thumb = resolveCourseBanner(c);

      const rawKw = Array.isArray(c.keywords) ? c.keywords : (c.keywords ? String(c.keywords).split(',').map(s => s.trim().toLowerCase()) : []);
      const kwList = [
        'makaut', 'wbut', 'btech', 'engineering',
        c.title.toLowerCase(),
        (c.department || '').toLowerCase(),
        (c.author || c.creatorName || '').toLowerCase(),
        semNum ? `semester ${semNum}` : '',
        semNum ? `sem ${semNum}` : '',
        c.subjectCode ? String(c.subjectCode).toLowerCase() : '',
        c.courseCategory ? String(c.courseCategory).toLowerCase() : '',
        ...rawKw
      ].filter(Boolean);

      list.push({
        id: c.id,
        subjectId: c.id,
        playlistId: rawPlaylistId,
        title: cleanCourseTitle(c.title),
        description: c.description || 'Comprehensive university subject course.',
        category: c.department || (semNum ? `Semester ${semNum}` : 'Core Engineering'),
        department: c.department || (semNum ? `CSE & IT (Semester ${semNum})` : 'Engineering Core'),
        author: c.author || c.creatorName || 'Faculty Instructor',
        lectureCount,
        thumbnailUrl: thumb,
        isEnrolled,
        semester: semNum,
        baseLikes,
        keywords: kwList
      });
    });

    return list;
  }, [subjects, courses, currentUser]);

  // Map courses to folder presence
  const isCourseInFolders = useMemo(() => {
    const map = {};
    const scan = (node) => {
      (node.items || []).forEach((item) => {
        if (item.playlistId) map[item.playlistId] = true;
        if (item.id) map[item.id] = true;
      });
      (node.subfolders || []).forEach(scan);
    };
    (userFolders || []).forEach(scan);
    return map;
  }, [userFolders]);

  // List of enrolled courses for the horizontal top slider
  const enrolledCoursesList = useMemo(() => {
    return allSubjectCourses.filter((c) => c.isEnrolled);
  }, [allSubjectCourses]);

  // Filter and sort courses
  const filteredCourses = useMemo(() => {
    const list = allSubjectCourses.filter((course) => {
      // Query filter
      if (query) {
        const matchTitle = course.title.toLowerCase().includes(query);
        const matchAuthor = course.author.toLowerCase().includes(query);
        const matchDesc = course.description.toLowerCase().includes(query);
        const matchCategory = course.category.toLowerCase().includes(query);
        const matchDept = (course.department || '').toLowerCase().includes(query);
        const matchKeywords = (course.keywords || []).some(k => k.includes(query));
        if (!matchTitle && !matchAuthor && !matchDesc && !matchCategory && !matchDept && !matchKeywords) return false;
      }

      // Category filter
      if (selectedCategory === 'enrolled') {
        return course.isEnrolled;
      }
      if (selectedCategory.startsWith('sem-')) {
        const semNum = parseInt(selectedCategory.replace('sem-', ''), 10);
        return (
          course.semester === semNum ||
          (course.category && course.category.toLowerCase().includes(`semester ${semNum}`)) ||
          (course.department && course.department.toLowerCase().includes(`semester ${semNum}`)) ||
          (course.title && (course.title.toLowerCase().includes(`sem ${semNum}`) || course.title.toLowerCase().includes(`sem-${semNum}`) || course.title.toLowerCase().includes(`semester ${semNum}`))) ||
          (course.keywords || []).some(k => k.includes(`sem ${semNum}`) || k.includes(`semester ${semNum}`) || k.includes(`sem${semNum}`))
        );
      }
      if (selectedCategory === 'labs') {
        return (
          course.title.toLowerCase().includes('lab') ||
          course.title.toLowerCase().includes('practical') ||
          course.category.toLowerCase().includes('lab') ||
          (course.keywords || []).some(k => k.includes('lab') || k.includes('practical'))
        );
      }
      if (selectedCategory === 'cs') {
        return (
          (course.department && (course.department.toLowerCase().includes('computer') || course.department.toLowerCase().includes('cse') || course.department.toLowerCase().includes('it'))) ||
          (course.category && (course.category.toLowerCase().includes('computer') || course.category.toLowerCase().includes('cse') || course.category.toLowerCase().includes('it'))) ||
          course.title.toLowerCase().includes('data') ||
          course.title.toLowerCase().includes('algorithm') ||
          course.title.toLowerCase().includes('programming') ||
          course.title.toLowerCase().includes('java') ||
          course.title.toLowerCase().includes('c++') ||
          course.title.toLowerCase().includes('python') ||
          course.title.toLowerCase().includes('web')
        );
      }
      if (selectedCategory === 'math-physics') {
        return (
          (course.department && (course.department.toLowerCase().includes('physics') || course.department.toLowerCase().includes('math'))) ||
          course.title.toLowerCase().includes('physics') ||
          course.title.toLowerCase().includes('mathematics') ||
          course.title.toLowerCase().includes('calculus') ||
          course.title.toLowerCase().includes('algebra')
        );
      }
      if (selectedCategory === 'core') {
        return (
          (course.department && course.department.toLowerCase().includes('engineering')) ||
          (course.category && course.category.toLowerCase().includes('semester')) ||
          course.title.toLowerCase().includes('electrical') ||
          course.title.toLowerCase().includes('electronics') ||
          course.title.toLowerCase().includes('mechanical')
        );
      }

      return true;
    });

    return list.sort((a, b) => {
      const aLikes = (likedCourses[a.id] ? 1 : 0);
      const bLikes = (likedCourses[b.id] ? 1 : 0);
      return bLikes - aLikes;
    });
  }, [allSubjectCourses, query, selectedCategory, likedCourses]);

  const handleOpenCourse = (course) => {
    if (setSelectedPlaylistId) setSelectedPlaylistId(course.playlistId);
    if (setSelectedVideoIndex) setSelectedVideoIndex(0);
    setCurrentView('learning-player');
  };

  const handleDeleteItem = (course, e) => {
    if (e) e.stopPropagation();
    setDeleteConfirmItem(course);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmItem) return;
    setIsDeleting(true);
    try {
      if (deleteCourseCatalogItem) {
        await deleteCourseCatalogItem({
          courseId: deleteConfirmItem.id,
          subjectId: deleteConfirmItem.subjectId,
          playlistId: deleteConfirmItem.playlistId
        });
      } else {
        if (deleteSubject && deleteConfirmItem.subjectId) {
          await deleteSubject(deleteConfirmItem.subjectId);
        }
        if (deleteCourse && deleteConfirmItem.id) {
          await deleteCourse(deleteConfirmItem.id);
        }
      }
      setEnrollNotice(`Removed "${deleteConfirmItem.title}" from catalog.`);
      setTimeout(() => setEnrollNotice(null), 3000);
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setIsDeleting(false);
      setDeleteConfirmItem(null);
    }
  };

  // Open "Add to Folder" modal
  const handleOpenAddToFolder = (course, e) => {
    if (e) e.stopPropagation();
    setUserFolders(getWorkspaceFolders(userId));
    setCourseToAddToFolder(course);
    setTargetFolderId('academic');
    setTargetSubfolderId(getPinnedSemester(userId));
  };

  // Confirm adding course to folder
  const handleSaveToFolder = (e) => {
    e.preventDefault();
    if (!courseToAddToFolder) return;

    const currentFolders = getWorkspaceFolders(userId);
    const ytPlaylistUrl = `https://www.youtube.com/playlist?list=${(courseToAddToFolder.playlistId || courseToAddToFolder.id).replace('pl-', '')}`;

    const newItem = {
      id: `item-${Date.now()}`,
      title: courseToAddToFolder.title,
      url: ytPlaylistUrl,
      playlistId: courseToAddToFolder.playlistId,
      thumbnailUrl: courseToAddToFolder.thumbnailUrl || '',
      type: 'playlist',
      author: courseToAddToFolder.author || 'University Faculty',
      count: `${courseToAddToFolder.lectureCount} Lectures`,
      date: 'Added from Catalog'
    };

    // For Academic, items must always reside in a semester
    const effectiveSubfolderId = (targetFolderId === 'academic' && !targetSubfolderId)
      ? getPinnedSemester(userId)
      : targetSubfolderId;

    // Update folder tree
    const updated = currentFolders.map((root) => {
      if (root.id !== targetFolderId) return root;

      if (effectiveSubfolderId && root.subfolders?.length > 0) {
        let matched = false;
        const newSubfolders = root.subfolders.map((sf) => {
          if (sf.id === effectiveSubfolderId) {
            matched = true;
            return {
              ...sf,
              items: [newItem, ...(sf.items || [])]
            };
          }
          return sf;
        });
        if (matched) {
          return {
            ...root,
            subfolders: newSubfolders
          };
        }
      }

      // Default: Direct to root items
      return {
        ...root,
        items: [newItem, ...(root.items || [])]
      };
    });

    saveWorkspaceFolders(userId, updated);
    if (saveUserFoldersToDb && userId && userId !== 'guest') {
      saveUserFoldersToDb(userId, updated);
    }
    setUserFolders(updated);

    // Auto-enroll user in course
    if (courseToAddToFolder.playlistId && enrollInPlaylist) {
      enrollInPlaylist(courseToAddToFolder.playlistId);
    } else if (courseToAddToFolder.id && enrollInCourse) {
      enrollInCourse(courseToAddToFolder.id);
    }

    const activeFolderObj = updated.find(f => f.id === targetFolderId);
    const activeSubfolderObj = targetSubfolderId ? activeFolderObj?.subfolders?.find(sf => sf.id === targetSubfolderId) : null;
    const folderName = activeSubfolderObj
      ? `${activeFolderObj?.title || 'Academic'} / ${activeSubfolderObj.title}`
      : (activeFolderObj?.title || 'Academic');

    setEnrollNotice(`Saved "${courseToAddToFolder.title}" to ${folderName}!`);
    setTimeout(() => setEnrollNotice(null), 3000);
    setCourseToAddToFolder(null);
  };

  const CATEGORIES = [
    { id: 'all', label: `All Courses (${allSubjectCourses.length})` },
    { id: 'enrolled', label: `Enrolled (${enrolledCoursesList.length})` },
    { id: 'sem-1', label: 'Semester 1' },
    { id: 'sem-2', label: 'Semester 2' },
    { id: 'sem-3', label: 'Semester 3' },
    { id: 'sem-4', label: 'Semester 4' },
    { id: 'sem-5', label: 'Semester 5' },
    { id: 'sem-6', label: 'Semester 6' },
    { id: 'sem-7', label: 'Semester 7' },
    { id: 'sem-8', label: 'Semester 8' },
    { id: 'cs', label: 'Computer Science & IT' },
    { id: 'math-physics', label: 'Physics & Math' },
    { id: 'core', label: 'Engineering Core' },
    { id: 'labs', label: 'Practical & Labs' }
  ];

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-6 animate-fade-in">
      {/* Toast Notice */}
      {enrollNotice && (
        <div role="status" className="fixed top-20 right-6 z-50 px-4 py-2.5 rounded-xl border border-border-strong text-xs font-semibold bg-accent-ink text-text-on-dark">
          {enrollNotice}
        </div>
      )}

      {/* =================================================================
          1. TOP ENROLLED COURSES SLIDER (Spacious & Generous Length)
      ================================================================= */}
      {enrolledCoursesList.length > 0 && (
        <section className="space-y-3 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent-forest animate-pulse" />
              <h2 className="text-base font-semibold text-text-primary">
                Enrolled courses ({enrolledCoursesList.length})
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollSlider('left')}
                className="w-10 h-10 rounded-full hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
                title="Scroll Left"
                aria-label="Scroll enrolled courses left"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollSlider('right')}
                className="w-10 h-10 rounded-full hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
                title="Scroll Right"
                aria-label="Scroll enrolled courses right"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div
            ref={sliderRef}
            className="flex items-center gap-4 overflow-x-auto pb-2 scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {enrolledCoursesList.map((course) => (
              <button
                type="button"
                key={`slider-${course.id}`}
                onClick={() => handleOpenCourse(course)}
                className="w-[300px] sm:w-[390px] shrink-0 p-3 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover transition-colors cursor-pointer flex items-center gap-3.5 text-left group"
              >
                <div className="relative w-28 sm:w-36 aspect-video rounded-lg overflow-hidden shrink-0">
                  <CourseCover title={course.title} category={course.category} thumbnailUrl={course.thumbnailUrl} compact />
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[11px] font-mono-tabular bg-ink text-surface">
                    {course.lectureCount}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <span className="text-xs font-medium text-text-muted block truncate">
                    {course.category}
                  </span>
                  <div className="text-sm font-semibold text-text-primary line-clamp-2 mt-0.5 leading-snug">
                    {course.title}
                  </div>
                  <p className="text-xs text-text-secondary truncate mt-1">
                    {course.author}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* =================================================================
          2. SEARCH & FILTER TOOLBAR
      ================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        {/* Mobile-Only Search Box */}
        <div className="relative flex-1 min-w-[200px] md:hidden">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            aria-label="Search courses and university subjects"
            placeholder="Search courses..."
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              if (setGlobalSearchQuery) setGlobalSearchQuery(e.target.value);
            }}
            className="w-full h-11 pl-10 pr-10 rounded-full border border-border-subtle bg-surface-sunken text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-border-strong"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                if (setGlobalSearchQuery) setGlobalSearchQuery('');
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Desktop Title & Count */}
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 w-full md:w-auto order-first">
          <h1 className="text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight">
            Courses
          </h1>
          <span className="text-sm text-text-muted font-mono-tabular whitespace-nowrap">
            {filteredCourses.length} available
          </span>
          {query && (
            <div className="flex items-center gap-2 text-sm text-text-secondary w-full md:w-auto">
              <span className="break-all">Matching "{query}"</span>
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  if (setGlobalSearchQuery) setGlobalSearchQuery('');
                }}
                className="text-text-primary underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Filter Button + Popover */}
        <div className="relative" ref={filterMenuRef}>
          <button
            type="button"
            onClick={() => setShowFilterMenu(!showFilterMenu)}
            aria-expanded={showFilterMenu}
            className={`px-4 h-10 rounded-full text-sm font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
              selectedCategory !== 'all'
                ? 'bg-accent-ink text-text-on-dark border-transparent'
                : 'bg-surface border-border-subtle text-text-primary hover:bg-surface-hover'
            }`}
          >
            <SlidersHorizontal size={15} />
            <span>{selectedCategory === 'all' ? 'All subjects' : CATEGORIES.find(c => c.id === selectedCategory)?.label || 'Filtered'}</span>
          </button>

          {showFilterMenu && (
            <div className="absolute right-0 mt-2 w-60 max-h-80 overflow-y-auto rounded-xl border border-border-strong bg-surface p-2 z-30 space-y-0.5 animate-fade-in">
              <div className="px-3 py-1.5 text-xs font-medium text-text-muted">
                Subject category
              </div>
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setShowFilterMenu(false);
                  }}
                  className={`w-full text-left px-3 h-10 rounded-xl text-sm transition-colors flex items-center justify-between cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-surface-sunken text-text-primary font-semibold'
                      : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  <span>{cat.label}</span>
                  {selectedCategory === cat.id && <Check size={14} />}
                </button>
              ))}
              {selectedCategory !== 'all' && (
                <div className="pt-1 mt-1 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setShowFilterMenu(false);
                    }}
                    className="w-full text-left px-3 h-10 rounded-xl text-sm text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
                  >
                    Reset filter
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* =================================================================
          3. BORDERLESS 3-COLUMN COURSE CATALOG
      ================================================================= */}
      {(() => {
        const totalPages = Math.max(1, Math.ceil(filteredCourses.length / COURSES_PER_PAGE));
        const currentPage = Math.min(page, totalPages);
        const paginatedCourses = filteredCourses.slice(
          (currentPage - 1) * COURSES_PER_PAGE,
          currentPage * COURSES_PER_PAGE
        );

        return filteredCourses.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
              {paginatedCourses.map((course) => {
                const isLiked = !!likedCourses[course.id];
                const isInFolder = !!isCourseInFolders[course.playlistId] || !!isCourseInFolders[course.id];

                return (
                  <article
                    key={course.id}
                    className="flex flex-col group"
                  >
                    {/* Clickable Thumbnail + Details */}
                    <button
                      type="button"
                      onClick={() => handleOpenCourse(course)}
                      className="text-left cursor-pointer space-y-3 rounded-xl"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden">
                        <CourseCover title={course.title} category={course.category} thumbnailUrl={course.thumbnailUrl} />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-xs font-mono-tabular bg-black/80 text-white">
                          {course.lectureCount} {course.lectureCount === 1 ? 'lecture' : 'lectures'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-xs font-medium text-text-muted">
                          {course.category}
                        </div>
                        <h3 className="text-[16px] font-semibold text-text-primary group-hover:underline leading-snug line-clamp-2">
                          {course.title}
                        </h3>
                      </div>
                    </button>

                    {/* Clean Quiet Author + Inline Action Strip (No Card Footer Box) */}
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="text-sm text-text-secondary truncate">
                        {course.author}
                      </span>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => toggleLike(course.id, e)}
                          aria-label={isLiked ? `Remove like from ${course.title}` : `Like ${course.title}`}
                          aria-pressed={isLiked}
                          className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            isLiked
                              ? 'text-text-primary'
                              : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                          }`}
                          title={isLiked ? 'Liked' : 'Like course'}
                        >
                          <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleOpenAddToFolder(course, e)}
                          aria-label={isInFolder ? `${course.title} saved in folder` : `Save ${course.title} to folder`}
                          className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            isInFolder
                              ? 'text-accent-forest'
                              : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                          }`}
                          title={isInFolder ? 'Saved in workspace folder' : 'Save to folder'}
                        >
                          {isInFolder ? <Check size={16} /> : <FolderPlus size={16} />}
                        </button>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteItem(course, e)}
                            aria-label={`Delete ${course.title} from catalog`}
                            className="w-11 h-11 rounded-full flex items-center justify-center text-accent-danger hover:bg-accent-danger-bg transition-colors cursor-pointer"
                            title="Delete course (Admin)"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-6 border-t border-border-subtle text-sm">
                <span className="text-text-muted font-mono-tabular">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={currentPage <= 1}
                    className="px-4 h-10 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-text-primary font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft size={15} />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={currentPage >= totalPages}
                    className="px-4 h-10 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-text-primary font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-16 border-y border-border-subtle space-y-3">
            <BookOpen size={32} className="text-text-muted mx-auto" />
            <h2 className="text-lg font-semibold text-text-primary">No matching courses found</h2>
            <p className="text-sm text-text-secondary max-w-sm mx-auto">
              Try adjusting your search terms or reset the subject filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                if (setGlobalSearchQuery) setGlobalSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        );
      })()}

      {/* =================================================================
          ADD COURSE TO STUDY FOLDER MODAL
      ================================================================= */}
      {courseToAddToFolder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-folder-modal-title"
          onClick={() => setCourseToAddToFolder(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-surface p-6 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <div className="flex items-center gap-2">
                <FolderPlus size={18} className="text-text-primary" />
                <h3 id="save-folder-modal-title" className="text-base font-semibold text-text-primary">
                  Save to workspace folder
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCourseToAddToFolder(null)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-sunken space-y-1">
              <span className="text-xs font-medium text-text-muted">
                {courseToAddToFolder.category}
              </span>
              <h4 className="text-sm font-semibold text-text-primary line-clamp-1">
                {courseToAddToFolder.title}
              </h4>
              <p className="text-xs text-text-secondary truncate">
                {courseToAddToFolder.author} • {courseToAddToFolder.lectureCount} lectures
              </p>
            </div>

            <form onSubmit={handleSaveToFolder} className="space-y-4">
              <div>
                <span className="block text-sm font-medium text-text-secondary mb-2">
                  Workspace
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'academic', title: 'Academic', icon: <GraduationCap size={15} /> },
                    { id: 'document', title: 'Docs', icon: <FileText size={15} /> },
                    { id: 'links', title: 'Links', icon: <Link2 size={15} /> },
                    { id: 'personal', title: 'Personal', icon: <Lock size={15} /> }
                  ].map((f) => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => handleSelectFolder(f.id)}
                      className={`h-11 px-3 rounded-xl border text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        targetFolderId === f.id
                          ? 'border-border-strong bg-accent-ink text-text-on-dark'
                          : 'border-border-subtle bg-surface hover:bg-surface-hover text-text-primary'
                      }`}
                    >
                      {f.icon}
                      <span>{f.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="course-subfolder-picker" className="block text-sm font-medium text-text-secondary mb-1.5">
                  {targetFolderId === 'academic' ? 'Semester' : 'Subfolder'}
                </label>
                {(() => {
                  const activeRoot = userFolders.find(f => f.id === targetFolderId);
                  const availableSubfolders = activeRoot?.subfolders || [];
                  const pinnedSem = getPinnedSemester(userId);

                  if (targetFolderId === 'academic') {
                    return (
                      <select
                        id="course-subfolder-picker"
                        value={targetSubfolderId || pinnedSem}
                        onChange={(e) => setTargetSubfolderId(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface text-text-primary focus:border-border-strong focus:outline-none"
                      >
                        {availableSubfolders.map((sf) => (
                          <option key={sf.id} value={sf.id}>
                            {sf.title} {sf.id === pinnedSem ? '(Current semester)' : ''}
                          </option>
                        ))}
                      </select>
                    );
                  }

                  if (availableSubfolders.length > 0) {
                    return (
                      <select
                        id="course-subfolder-picker"
                        value={targetSubfolderId}
                        onChange={(e) => setTargetSubfolderId(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface text-text-primary focus:border-border-strong focus:outline-none"
                      >
                        <option value="">Direct to {activeRoot?.title || 'Root'}</option>
                        {availableSubfolders.map((sf) => (
                          <option key={sf.id} value={sf.id}>
                            {sf.title}
                          </option>
                        ))}
                      </select>
                    );
                  }

                  return (
                    <div className="text-xs text-text-muted bg-surface-sunken px-3.5 py-2.5 rounded-xl">
                      Saves inside <strong>{targetFolderId === 'links' ? 'Links' : (activeRoot?.title || 'Root')}</strong>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setCourseToAddToFolder(null)}
                  className="px-4 h-10 rounded-xl text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                >
                  <FolderPlus size={14} />
                  <span>Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
          ADMIN CONFIRM DELETE MODAL
      ================================================================= */}
      {deleteConfirmItem && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-course-modal-title"
          onClick={() => setDeleteConfirmItem(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-surface p-6 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-border-subtle">
              <div className="w-10 h-10 rounded-lg border border-ink bg-caution text-ink flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 id="delete-course-modal-title" className="text-base font-semibold text-text-primary">
                  Delete course from catalog
                </h3>
                <p className="text-xs text-text-secondary">Admin moderation action</p>
              </div>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed">
              Permanently remove <strong>"{deleteConfirmItem.title}"</strong> from the public catalog? This deletes its indexed playlist records.
            </p>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-border-subtle">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteConfirmItem(null)}
                className="px-4 min-h-[44px] rounded-lg border border-border-subtle bg-surface text-sm font-medium hover:bg-surface-hover text-text-primary cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 min-h-[44px] rounded-lg bg-accent-danger text-white text-sm font-semibold hover:opacity-90 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 size={14} />
                <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CoursesDashboard(props) {
  return (
    <CoursesDashboardErrorBoundary>
      <CoursesDashboardInner {...props} />
    </CoursesDashboardErrorBoundary>
  );
}
