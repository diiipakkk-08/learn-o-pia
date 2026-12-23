/**
 * MyLearningView.jsx
 * Unified student command center dashboard displaying:
 * - Resume study card (last played video/playlist)
 * - 4 Fixed root folders file manager (Academic, Document, Important Links, Personal)
 * - Attendance quick buffer & status
 * - Timetable routine schedule
 */

import React, { useState, useEffect, useMemo } from 'react';
import CourseCover from './CourseCover';
import { useDatabase } from '../../context/DatabaseContext';
import {
  Play,
  ArrowRight,
  ArrowLeft,
  Calendar,
  FileText,
  Clock,
  CalendarDays,
  ChevronRight,
  Folder,
  FolderPlus,
  FolderOpen,
  Plus,
  Trash2,
  X,
  ExternalLink,
  Link2,
  Code2,
  GraduationCap,
  Lock,
  Globe,
  Copy,
  Pin,
  Star
} from 'lucide-react';
import { calculateAttendanceMetrics, getLiveAttendanceSummary } from '../../utils/attendanceMath';
import { DEFAULT_ROUTINE, formatLocalDate, removeStarterRoutineItems } from '../AttendanceTracker';
import {
  getWorkspaceFolders,
  saveWorkspaceFolders,
  getPinnedSemester,
  setPinnedSemester,
  setAcademicSemestersCount
} from '../../utils/workspaceFolders';
import { resolveCourseBanner, resolveCourseLectureCount } from '../../utils/courseMetadata';
import { ensureGuestAttendanceDemo } from '../../utils/guestAttendanceDemo';

const ANALYTICS_CATEGORIES = ['theory', 'lab', 'habit', 'occasional'];
const ANALYTICS_CATEGORY_LABELS = { theory: 'Theory', lab: 'Lab', habit: 'Habit', occasional: 'Occasional' };
const analyticsCategoryFor = (item) => item?.kind === 'habit'
  ? 'habit'
  : item?.kind === 'occasional'
  ? 'occasional'
  : (item?.isLab || item?.kind === 'lab')
  ? 'lab'
  : 'theory';

export default function MyLearningView({
  setCurrentView,
  setSelectedPlaylistId,
  setSelectedVideoIndex
}) {
  const {
    currentUser,
    courses,
    subjects,
    lastPlayed,
    routine,
    addStandaloneResource,
    saveUserFoldersToDb
  } = useDatabase();

  const userId = currentUser?.id || 'guest';
  const guestDemo = useMemo(() => userId === 'guest' ? ensureGuestAttendanceDemo() : null, [userId]);
  const [analyticsCategories, setAnalyticsCategories] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`learnopia_analytics_categories_${userId}`) || 'null');
      return Array.isArray(saved) ? saved.filter((category) => ANALYTICS_CATEGORIES.includes(category)) : [...ANALYTICS_CATEGORIES];
    } catch { return [...ANALYTICS_CATEGORIES]; }
  });
  const toggleAnalyticsCategory = (category) => {
    const next = analyticsCategories.includes(category)
      ? analyticsCategories.filter((entry) => entry !== category)
      : [...analyticsCategories, category];
    setAnalyticsCategories(next);
    try {
      localStorage.setItem(`learnopia_analytics_categories_${userId}`, JSON.stringify(next));
      window.dispatchEvent(new Event('learnopia_analytics_categories_updated'));
    } catch {}
  };

  // Enrolled subjects & courses from DB
  const enrolledSubjectCourses = useMemo(() => {
    const list = [];
    const seen = new Set();
    const enrolledPlIds = currentUser?.enrolledPlaylists || [];
    const enrolledCourseIds = currentUser?.enrolledCourses || [];

    // Subjects with playlists
    (subjects || []).forEach((sub) => {
      (sub.playlists || []).forEach((pl) => {
        if (!pl.id || seen.has(pl.id)) return;
        const isEnrolled = enrolledPlIds.includes(pl.id) || enrolledCourseIds.includes(sub.courseId);
        if (isEnrolled) {
          seen.add(pl.id);
          const thumb = resolveCourseBanner(pl);
          const vCount = resolveCourseLectureCount(pl);

          list.push({
            id: pl.id,
            playlistId: pl.id,
            title: pl.title,
            subjectTitle: sub.title,
            author: pl.author || 'Faculty',
            videoCount: vCount,
            thumbnailUrl: thumb,
          });
        }
      });
    });

    // Standalone courses
    (courses || []).forEach((c) => {
      if (!c.isDegree && enrolledCourseIds.includes(c.id) && !seen.has(c.id)) {
        list.push({
          id: c.id,
          playlistId: c.id,
          title: c.title,
          subjectTitle: c.department || 'Computer Science',
          author: c.creatorName || 'Instructor',
          videoCount: resolveCourseLectureCount(c),
          thumbnailUrl: resolveCourseBanner(c),
        });
      }
    });

    return list;
  }, [subjects, courses, currentUser]);

  const [lastPlayedState, setLastPlayedState] = useState(lastPlayed);

  useEffect(() => {
    setLastPlayedState(lastPlayed);
  }, [lastPlayed]);

  useEffect(() => {
    const handleLastPlayed = (e) => {
      if (e && e.detail) {
        setLastPlayedState(e.detail);
      }
    };
    window.addEventListener('learnopia_last_played_updated', handleLastPlayed);
    return () => window.removeEventListener('learnopia_last_played_updated', handleLastPlayed);
  }, []);

  // Continue course only when a real last-opened course exists (never fabricate history).
  const activeHero = useMemo(() => {
    if (lastPlayedState && (lastPlayedState.playlistId || lastPlayedState.courseId)) {
      return {
        id: lastPlayedState.playlistId || lastPlayedState.courseId,
        title: lastPlayedState.playlistTitle || lastPlayedState.courseTitle || 'Course playlist',
        moduleTitle: lastPlayedState.videoTitle || 'Selected lecture',
        videoIndex: lastPlayedState.videoIndex || 0,
        thumbnail: lastPlayedState.thumbnail || lastPlayedState.videoThumbnail || null,
      };
    }

    return null;
  }, [lastPlayedState]);

  const handleResumeHero = () => {
    if (setSelectedPlaylistId) setSelectedPlaylistId(activeHero.id);
    if (setSelectedVideoIndex) setSelectedVideoIndex(activeHero.videoIndex || 0);
    setCurrentView('learning-player');
  };

  const [attendanceSyncVersion, setAttendanceSyncVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setAttendanceSyncVersion(v => v + 1);
    window.addEventListener('learnopia_attendance_updated', handleUpdate);
    return () => window.removeEventListener('learnopia_attendance_updated', handleUpdate);
  }, []);

  // User Attendance Metrics (100% synchronized with AttendanceTracker analytics)
  const attendanceMetrics = useMemo(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(`learnopia_attendance_analytics_${userId}`) || 'null');
      if (cached?.categories) {
        const attended = analyticsCategories.reduce((sum, category) => sum + (Number(cached.categories[category]?.attended) || 0), 0);
        const total = analyticsCategories.reduce((sum, category) => sum + (Number(cached.categories[category]?.total) || 0), 0);
        return { ...calculateAttendanceMetrics(attended, total, 0.75), attended, total };
      }
    } catch {}

    // 1. First, check if AttendanceTracker has broadcasted its official analytics
    const liveSummary = getLiveAttendanceSummary(userId);
    if (liveSummary) {
      return liveSummary;
    }

    // 2. If not yet broadcasted, compute from local logs
    let attended = 0;
    let total = 0;

    try {
      const logsRaw = localStorage.getItem(`learnopia_attendance_logs_${userId}`);
      if (logsRaw) {
        const parsed = JSON.parse(logsRaw);
        let calcAttended = 0;
        let calcTotal = 0;
        Object.values(parsed).forEach((day) => {
          if (!day || day.isHoliday) return;
          if (day.classes) {
            Object.values(day.classes).forEach((st) => {
              if (st === 'attended') {
                calcAttended++;
                calcTotal++;
              } else if (st === 'absent' || st === 'bunked' || st === 'massbunk') {
                calcTotal++;
              }
            });
          }
        });
        if (calcTotal > 0) {
          attended = calcAttended;
          total = calcTotal;
        }
      }
    } catch {}

    const math = calculateAttendanceMetrics(attended, total, 0.75);
    return {
      ...math,
      attended,
      total
    };
  }, [userId, attendanceSyncVersion, analyticsCategories]);

  // Timetable Routine Management & Today's Schedule
  const [userRoutine, setUserRoutine] = useState(() => {
    try {
      const saved = localStorage.getItem(`learnopia_attendance_routine_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const cleaned = removeStarterRoutineItems(parsed);
          localStorage.setItem(`learnopia_attendance_routine_${userId}`, JSON.stringify(cleaned));
          return cleaned;
        }
      }
      if (userId !== 'guest') {
        const guestSaved = localStorage.getItem('learnopia_attendance_routine_guest');
        if (guestSaved) {
          const parsed = JSON.parse(guestSaved);
          if (parsed && typeof parsed === 'object') {
          const cleaned = removeStarterRoutineItems(parsed);
          localStorage.setItem('learnopia_attendance_routine_guest', JSON.stringify(cleaned));
          return cleaned;
          }
        }
      }
    } catch {}
    return guestDemo?.routine || DEFAULT_ROUTINE;
  });

  useEffect(() => {
    const syncRoutine = () => {
      try {
        const saved = localStorage.getItem(`learnopia_attendance_routine_${userId}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            const cleaned = removeStarterRoutineItems(parsed);
            localStorage.setItem(`learnopia_attendance_routine_${userId}`, JSON.stringify(cleaned));
            setUserRoutine(cleaned);
            return;
          }
        }
      } catch {}
      setUserRoutine(DEFAULT_ROUTINE);
    };

    const handleRoutineEvent = (e) => {
      if (e?.detail?.routine) {
        setUserRoutine(removeStarterRoutineItems(e.detail.routine));
      } else {
        syncRoutine();
      }
    };

    window.addEventListener('learnopia_routine_updated', handleRoutineEvent);
    window.addEventListener('storage', syncRoutine);
    return () => {
      window.removeEventListener('learnopia_routine_updated', handleRoutineEvent);
      window.removeEventListener('storage', syncRoutine);
    };
  }, [userId]);

  // Today's Routine Schedule with live status from Attendance logs
  const todayClasses = useMemo(() => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = days[new Date().getDay()];
    const activeSchedule = userRoutine || DEFAULT_ROUTINE;
    const rawClasses = activeSchedule ? activeSchedule[currentDay] || [] : [];

    // Check today's marked status in attendance logs
    let todayLogMap = {};
    try {
      const todayDateStr = formatLocalDate(new Date());
      const logsRaw = localStorage.getItem(`learnopia_attendance_logs_${userId}`);
      if (logsRaw) {
        const parsedLogs = JSON.parse(logsRaw);
        if (parsedLogs[todayDateStr]?.classes) {
          todayLogMap = parsedLogs[todayDateStr].classes;
        }
      }
    } catch {}

    const classesWithStatus = rawClasses.map(cls => ({
      ...cls,
      status: todayLogMap[cls.id] || null
    }));

    return { currentDay, dayClasses: classesWithStatus };
  }, [userRoutine, userId, attendanceSyncVersion]);
  const visibleTodayClasses = useMemo(
    () => todayClasses.dayClasses.filter((item) => analyticsCategories.includes(analyticsCategoryFor(item))),
    [todayClasses, analyticsCategories]
  );

  // =================================================================
  // 4 FIXED ROOT FOLDERS SYSTEM: Academic, Docs, Links, Personal
  // =================================================================
  const [folders, setFolders] = useState(() => getWorkspaceFolders(userId));
  const [pinnedSemesterState, setPinnedSemesterState] = useState(() => getPinnedSemester(userId));

  useEffect(() => {
    setFolders(getWorkspaceFolders(userId));
    setPinnedSemesterState(getPinnedSemester(userId));
  }, [userId]);

  useEffect(() => {
    const handlePinned = (e) => {
      if (e?.detail?.pinnedSemester) {
        setPinnedSemesterState(e.detail.pinnedSemester);
      }
    };
    window.addEventListener('learnopia_pinned_semester_updated', handlePinned);
    return () => window.removeEventListener('learnopia_pinned_semester_updated', handlePinned);
  }, []);

  // Explorer Navigation State
  const [activeRootFolderId, setActiveRootFolderId] = useState(null); // 'academic' | 'document' | 'links' | 'personal' | null
  const [subfolderPath, setSubfolderPath] = useState([]); // Array of subfolder IDs
  // Inline Add Form State ('subfolder' | 'item' | null)
  const [inlineAddType, setInlineAddType] = useState(null);
  const [newSubfolderName, setNewSubfolderName] = useState('');
  const [subfolderIsPublic, setSubfolderIsPublic] = useState(true); // Default Public
  const [itemTitle, setItemTitle] = useState('');
  const [itemUrl, setItemUrl] = useState('');
  const [itemType, setItemType] = useState('playlist');
  const [itemAuthor, setItemAuthor] = useState('');
  const [publishPublicly, setPublishPublicly] = useState(true); // Default Public
  const [folderNotice, setFolderNotice] = useState('');

  const saveFolders = (newFolders) => {
    setFolders(newFolders);
    saveWorkspaceFolders(userId, newFolders);
    if (saveUserFoldersToDb && userId && userId !== 'guest') {
      saveUserFoldersToDb(userId, newFolders);
    }
  };

  // Helper: recursively update a node at given subfolderPath
  const updateFolderNode = (folderList, rootId, path, updateFn) => {
    return folderList.map(root => {
      if (root.id !== rootId) return root;

      const recurse = (node, depth) => {
        if (depth === path.length) {
          return updateFn(node);
        }
        const targetSeg = path[depth];
        return {
          ...node,
          subfolders: (node.subfolders || []).map(sf =>
            sf.id === targetSeg ? recurse(sf, depth + 1) : sf
          )
        };
      };

      return recurse(root, 0);
    });
  };

  // Active root folder object
  const activeRootFolder = useMemo(() => {
    return folders.find(f => f.id === activeRootFolderId) || null;
  }, [folders, activeRootFolderId]);

  // Current active node (subfolder or root)
  const activeNode = useMemo(() => {
    if (!activeRootFolder) return null;
    let curr = activeRootFolder;
    for (const segId of subfolderPath) {
      const next = (curr.subfolders || []).find(sf => sf.id === segId);
      if (next) {
        curr = next;
      } else {
        break;
      }
    }
    return curr;
  }, [activeRootFolder, subfolderPath]);

  // Breadcrumb path title segments
  const currentPathDetails = useMemo(() => {
    if (!activeRootFolder) return [];
    const crumbs = [];
    let curr = activeRootFolder;
    for (const segId of subfolderPath) {
      const next = (curr.subfolders || []).find(sf => sf.id === segId);
      if (next) {
        crumbs.push({ id: next.id, title: next.title });
        curr = next;
      }
    }
    return crumbs;
  }, [activeRootFolder, subfolderPath]);

  // Subfolders & items inside current active node
  const filteredSubfolders = useMemo(() => {
    return activeNode?.subfolders || [];
  }, [activeNode]);

  const filteredItems = useMemo(() => {
    return activeNode?.items || [];
  }, [activeNode]);

  // Explorer Handlers
  const handleSemesterCountChange = (e) => {
    const newCount = parseInt(e.target.value, 10);
    const updated = setAcademicSemestersCount(userId, newCount);
    setFolders(updated);
    if (saveUserFoldersToDb && userId && userId !== 'guest') {
      saveUserFoldersToDb(userId, updated);
    }
    setFolderNotice(`Academic program set to ${newCount} Semesters.`);
    setTimeout(() => setFolderNotice(''), 3000);
  };

  const handlePinSemester = (semId, semTitle) => {
    setPinnedSemester(userId, semId);
    setPinnedSemesterState(semId);
    setFolderNotice(`Pinned ${semTitle} as your Current Semester!`);
    setTimeout(() => setFolderNotice(''), 3000);
  };

  const handleCreateSubfolder = (e) => {
    e.preventDefault();
    if (!newSubfolderName.trim() || !activeRootFolderId) return;
    // Subfolders are ONLY allowed at root level of Docs and Personal (max 1 level depth)
    // Academic uses fixed semesters; Links is strictly flat.
    if (activeRootFolderId === 'academic' || activeRootFolderId === 'links') return;
    if (subfolderPath.length >= 1) return;

    const newSub = {
      id: `sub-${Date.now()}`,
      title: newSubfolderName.trim(),
      isPublic: subfolderIsPublic,
      subfolders: [],
      items: []
    };

    const updated = updateFolderNode(folders, activeRootFolderId, subfolderPath, (node) => ({
      ...node,
      subfolders: [...(node.subfolders || []), newSub]
    }));

    saveFolders(updated);
    setNewSubfolderName('');
    setSubfolderIsPublic(true);
    setInlineAddType(null);
    setFolderNotice(`Subfolder "${newSub.title}" created (${subfolderIsPublic ? 'Public' : 'Private'})!`);
    setTimeout(() => setFolderNotice(''), 3000);
  };

  const handleDeleteSubfolder = (subfolderId) => {
    // Semesters in Academic cannot be deleted manually
    if (activeRootFolderId === 'academic') return;

    const updated = updateFolderNode(folders, activeRootFolderId, subfolderPath, (node) => ({
      ...node,
      subfolders: (node.subfolders || []).filter(sf => sf.id !== subfolderId)
    }));
    saveFolders(updated);
    setFolderNotice('Subfolder removed.');
    setTimeout(() => setFolderNotice(''), 3000);
  };

  const handleAddItemToFolder = (e) => {
    e.preventDefault();
    if (!itemTitle.trim() || !itemUrl.trim() || !activeRootFolderId) return;
    // Direct root items not allowed in Academic — must be inside a semester
    if (activeRootFolderId === 'academic' && subfolderPath.length === 0) {
      setFolderNotice('Please open a Semester folder first to add academic materials.');
      setTimeout(() => setFolderNotice(''), 3500);
      return;
    }

    const newItem = {
      id: `item-${Date.now()}`,
      title: itemTitle.trim(),
      url: itemUrl.trim(),
      type: itemType,
      isPublic: publishPublicly,
      author: itemAuthor.trim() || currentUser?.name || 'Scholar',
      count:
        itemType === 'playlist'
          ? 'Video Series'
          : itemType === 'source'
          ? 'Code Repository'
          : itemType === 'document'
          ? 'Document'
          : 'Web Resource',
      date: 'Added recently'
    };

    // If YouTube playlist URL, extract playlistId
    const listMatch = itemUrl.match(/[?&]list=([^#&]+)/);
    if (listMatch && listMatch[1]) {
      newItem.playlistId = listMatch[1];
      const playlistId = listMatch[1];
      const playlist = (subjects || []).flatMap((subject) => subject.playlists || []).find((entry) => entry.id === playlistId || entry.playlistId === playlistId || entry.youtubePlaylistId === playlistId || String(entry.id || '').replace(/^pl-/, '') === playlistId);
      const course = (courses || []).find((entry) => entry.id === playlistId || entry.playlistId === playlistId || entry.youtubePlaylistId === playlistId || entry.youtube_playlist_id === playlistId || String(entry.id || '').replace(/^pl-/, '') === playlistId);
      const catalogEntry = playlist || course;
      const videoId = (itemUrl.match(/[?&]v=([^&#]+)/) || [])[1];
      newItem.thumbnailUrl = catalogEntry ? resolveCourseBanner(catalogEntry) : (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '');
    }

    if (publishPublicly && typeof addStandaloneResource === 'function') {
      addStandaloneResource({
        title: itemTitle.trim(),
        url: itemUrl.trim(),
        type: itemType === 'document' ? 'pdf' : 'link',
        category: activeRootFolderId === 'academic' ? 'Academic Vault Course Resource' : 'Community Shared Resource',
        description: `Shared by ${currentUser?.name || 'Scholar'} from ${activeNode?.title || 'Academics'}`,
        author: itemAuthor.trim() || currentUser?.name || 'Scholar',
        keywords: ['campus', 'academic', itemTitle.toLowerCase()]
      });
    }

    const updated = updateFolderNode(folders, activeRootFolderId, subfolderPath, (node) => ({
      ...node,
      items: [newItem, ...(node.items || [])]
    }));

    saveFolders(updated);
    setItemTitle('');
    setItemUrl('');
    setItemAuthor('');
    setItemType('playlist');
    setPublishPublicly(true);
    setInlineAddType(null);
    setFolderNotice(`Added "${newItem.title}" (${publishPublicly ? 'Public' : 'Private'})!`);
    setTimeout(() => setFolderNotice(''), 3000);
  };

  const handleDeleteItem = (itemId) => {
    const updated = updateFolderNode(folders, activeRootFolderId, subfolderPath, (node) => ({
      ...node,
      items: (node.items || []).filter(item => item.id !== itemId)
    }));
    saveFolders(updated);
    setFolderNotice('Resource removed.');
    setTimeout(() => setFolderNotice(''), 3000);
  };

  const handlePlayItem = (item) => {
    if (item.playlistId) {
      if (setSelectedPlaylistId) setSelectedPlaylistId(item.playlistId);
      if (setSelectedVideoIndex) setSelectedVideoIndex(0);
      setCurrentView('learning-player');
      return;
    }

    if (item.url) {
      const listMatch = item.url.match(/[?&]list=([^#&]+)/);
      if (listMatch && listMatch[1]) {
        if (setSelectedPlaylistId) setSelectedPlaylistId(listMatch[1]);
        if (setSelectedVideoIndex) setSelectedVideoIndex(0);
        setCurrentView('learning-player');
        return;
      }
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
  };

  const getFolderItemThumbnail = (item) => {
    if (item.thumbnailUrl) return item.thumbnailUrl;
    const playlistId = item.playlistId || (item.url?.match(/[?&]list=([^#&]+)/) || [])[1];
    if (playlistId) {
      const playlist = (subjects || []).flatMap((subject) => subject.playlists || []).find((entry) => entry.id === playlistId || entry.playlistId === playlistId || entry.youtubePlaylistId === playlistId || String(entry.id || '').replace(/^pl-/, '') === playlistId);
      const course = (courses || []).find((entry) => entry.id === playlistId || entry.playlistId === playlistId || entry.youtubePlaylistId === playlistId || entry.youtube_playlist_id === playlistId || String(entry.id || '').replace(/^pl-/, '') === playlistId);
      const catalogEntry = playlist || course;
      if (catalogEntry) return resolveCourseBanner(catalogEntry);
    }
    const videoId = (item.url?.match(/[?&]v=([^&#]+)/) || [])[1];
    return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';
  };

  const handleCopyLink = (url) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setFolderNotice('Link copied to clipboard!');
    setTimeout(() => setFolderNotice(''), 3000);
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-10 animate-fade-in">
      {/* Toast Notice */}
      {folderNotice && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl border border-border-strong text-sm font-medium bg-accent-ink text-text-on-dark"
        >
          {folderNotice}
        </div>
      )}

      {/* =================================================================
          VIEW CONDITION 1: FULL-SCREEN FILE EXPLORER VIEW (OPEN, NO BOX-IN-BOX)
      ================================================================= */}
      {activeRootFolderId && activeRootFolder ? (
        <div className="w-full space-y-8">
          {/* Open Header & Breadcrumb Toolbar */}
          <div className="pb-5 border-b border-border-subtle space-y-4">
            <nav aria-label="Folder breadcrumbs" className="flex items-center gap-1.5 text-sm overflow-x-auto py-1">
              <button
                type="button"
                onClick={() => {
                  setActiveRootFolderId(null);
                  setSubfolderPath([]);
                }}
                className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer font-medium px-1.5 py-1 rounded-md"
              >
                Study
              </button>

              <ChevronRight size={14} className="text-text-muted shrink-0" />

              <button
                type="button"
                onClick={() => setSubfolderPath([])}
                className={`transition-colors cursor-pointer px-1.5 py-1 rounded-md ${
                  subfolderPath.length === 0
                    ? 'text-text-primary font-semibold'
                    : 'text-text-secondary hover:text-text-primary font-medium'
                }`}
              >
                {activeRootFolder.title}
              </button>

              {currentPathDetails.map((crumb, idx) => (
                <React.Fragment key={crumb.id}>
                  <ChevronRight size={14} className="text-text-muted shrink-0" />
                  <button
                    type="button"
                    onClick={() => setSubfolderPath(subfolderPath.slice(0, idx + 1))}
                    className={`transition-colors cursor-pointer px-1.5 py-1 rounded-md ${
                      idx === currentPathDetails.length - 1
                        ? 'text-text-primary font-semibold'
                        : 'text-text-secondary hover:text-text-primary font-medium'
                    }`}
                  >
                    {crumb.title}
                  </button>
                </React.Fragment>
              ))}
            </nav>

            {/* Current Folder Heading & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-surface-sunken flex items-center justify-center text-text-primary shrink-0">
                  {activeRootFolder.id === 'academic' ? (
                    <GraduationCap size={20} />
                  ) : activeRootFolder.id === 'document' ? (
                    <FileText size={20} />
                  ) : activeRootFolder.id === 'links' ? (
                    <Link2 size={20} />
                  ) : (
                    <Lock size={20} />
                  )}
                </div>
                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-normal text-text-primary tracking-tight">
                    {activeNode?.title}
                  </h1>
                  <p className="text-sm text-text-muted mt-0.5">
                    {activeRootFolder.id === 'links'
                      ? `${filteredItems.length} saved ${filteredItems.length === 1 ? 'link' : 'links'}`
                      : activeRootFolder.id === 'academic' && subfolderPath.length === 0
                      ? `${filteredSubfolders.length} ${filteredSubfolders.length === 1 ? 'semester' : 'semesters'}`
                      : subfolderPath.length === 0
                      ? `${filteredSubfolders.length} ${filteredSubfolders.length === 1 ? 'subfolder' : 'subfolders'} • ${filteredItems.length} ${filteredItems.length === 1 ? 'item' : 'items'}`
                      : `${filteredItems.length} ${filteredItems.length === 1 ? 'item' : 'items'}`}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {activeRootFolder.id === 'academic' && subfolderPath.length === 0 && (
                  <label className="flex items-center gap-2 bg-surface-sunken px-3 h-10 rounded-xl text-sm text-text-secondary">
                    <span>Semesters:</span>
                    <select
                      value={filteredSubfolders.length || 8}
                      onChange={handleSemesterCountChange}
                      className="bg-transparent text-sm font-semibold text-text-primary focus:outline-none cursor-pointer"
                      aria-label="Number of semesters in degree program"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                        <option key={num} value={num} className="bg-surface text-text-primary">
                          {num}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {subfolderPath.length === 0 && (activeRootFolder.id === 'document' || activeRootFolder.id === 'personal') && (
                  <button
                    type="button"
                    onClick={() => setInlineAddType(prev => prev === 'subfolder' ? null : 'subfolder')}
                    className={`px-4 h-10 rounded-xl border text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                      inlineAddType === 'subfolder'
                        ? 'bg-accent-ink text-text-on-dark border-accent-ink'
                        : 'border-border-subtle bg-surface hover:bg-surface-hover text-text-primary'
                    }`}
                  >
                    <FolderPlus size={15} />
                    <span>New subfolder</span>
                  </button>
                )}

                {!(activeRootFolder.id === 'academic' && subfolderPath.length === 0) && (
                  <button
                    type="button"
                    onClick={() => setInlineAddType(prev => prev === 'item' ? null : 'item')}
                    className="px-4 h-10 rounded-xl text-sm font-medium bg-accent-ink text-text-on-dark hover:opacity-90 flex items-center gap-2 cursor-pointer transition-opacity"
                  >
                    <Plus size={15} />
                    <span>{activeRootFolder.id === 'links' ? 'Add link' : 'Add item'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* INLINE SECTION: CREATE NEW SUBFOLDER */}
          {inlineAddType === 'subfolder' && subfolderPath.length === 0 && (activeRootFolder.id === 'document' || activeRootFolder.id === 'personal') && (
            <div className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2 font-semibold text-sm text-text-primary">
                  <FolderPlus size={16} />
                  <span>New subfolder in {activeNode?.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInlineAddType(null)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover cursor-pointer"
                  aria-label="Close subfolder form"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateSubfolder} className="space-y-4">
                <div>
                  <label htmlFor="new-subfolder-name" className="block text-sm font-medium text-text-secondary mb-1.5">
                    Subfolder name
                  </label>
                  <input
                    id="new-subfolder-name"
                    type="text"
                    required
                    placeholder="e.g. Unit 2: Quantum Physics, Lab Assignments"
                    value={newSubfolderName}
                    onChange={(e) => setNewSubfolderName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface focus:border-border-strong focus:outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <span className="block text-sm font-medium text-text-secondary mb-1.5">
                    Visibility
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSubfolderIsPublic(true)}
                      className={`flex items-center gap-2 px-3.5 h-11 rounded-xl border text-sm cursor-pointer transition-colors ${
                        subfolderIsPublic
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      <Globe size={15} />
                      <span>Public (Campus)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubfolderIsPublic(false)}
                      className={`flex items-center gap-2 px-3.5 h-11 rounded-xl border text-sm cursor-pointer transition-colors ${
                        !subfolderIsPublic
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      <Lock size={15} />
                      <span>Private (Only me)</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => {
                      setInlineAddType(null);
                      setNewSubfolderName('');
                    }}
                    className="px-4 h-10 rounded-xl text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
                  >
                    Create subfolder
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* INLINE SECTION: ADD ITEM / RESOURCE */}
          {inlineAddType === 'item' && (
            <div className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2 font-semibold text-sm text-text-primary">
                  <Plus size={16} />
                  <span>Add resource to {activeNode?.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInlineAddType(null)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover cursor-pointer"
                  aria-label="Close add resource form"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleAddItemToFolder} className="space-y-4">
                <div>
                  <label htmlFor="folder-item-title" className="block text-sm font-medium text-text-secondary mb-1.5">
                    Title or subject name
                  </label>
                  <input
                    id="folder-item-title"
                    type="text"
                    required
                    placeholder="e.g. Operating Systems Lecture Series"
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface focus:border-border-strong focus:outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label htmlFor="folder-item-url" className="block text-sm font-medium text-text-secondary mb-1.5">
                    Resource URL
                  </label>
                  <input
                    id="folder-item-url"
                    type="url"
                    required
                    placeholder="https://www.youtube.com/playlist?list=... or https://..."
                    value={itemUrl}
                    onChange={(e) => setItemUrl(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface focus:border-border-strong focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="folder-item-type" className="block text-sm font-medium text-text-secondary mb-1.5">
                      Resource type
                    </label>
                    <select
                      id="folder-item-type"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface text-text-primary focus:border-border-strong focus:outline-none"
                    >
                      <option value="playlist">YouTube Video / Playlist</option>
                      <option value="document">Document / PDF Note</option>
                      <option value="source">Code Repository / Source</option>
                      <option value="link">Web Link / Article</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="folder-item-author" className="block text-sm font-medium text-text-secondary mb-1.5">
                      Author or source <span className="text-text-muted font-normal">(optional)</span>
                    </label>
                    <input
                      id="folder-item-author"
                      type="text"
                      placeholder="e.g. NPTEL / MIT OpenCourseWare"
                      value={itemAuthor}
                      onChange={(e) => setItemAuthor(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle text-sm bg-surface focus:border-border-strong focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-sm font-medium text-text-secondary mb-1.5">
                    Visibility
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPublishPublicly(true)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                        publishPublicly
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      <Globe size={16} className="shrink-0" />
                      <div className="text-left">
                        <div>Public (Campus)</div>
                        <div className="text-xs text-text-muted font-normal">Shared with students on Learnopia</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPublishPublicly(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                        !publishPublicly
                          ? 'border-border-strong bg-surface text-text-primary font-semibold'
                          : 'border-border-subtle bg-transparent text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      <Lock size={16} className="shrink-0" />
                      <div className="text-left">
                        <div>Private</div>
                        <div className="text-xs text-text-muted font-normal">Only visible in your workspace</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => {
                      setInlineAddType(null);
                      setItemTitle('');
                      setItemUrl('');
                      setItemAuthor('');
                    }}
                    className="px-4 h-10 rounded-xl text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
                  >
                    Save to folder
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Section 1: Subfolders / Semesters List (Clean Semantic Rows, Zero Box-in-Box) */}
          {filteredSubfolders.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-text-secondary flex items-center gap-2">
                <FolderOpen size={15} className="text-text-primary" />
                <span>
                  {activeRootFolder.id === 'academic' && subfolderPath.length === 0
                    ? `Semesters (${filteredSubfolders.length})`
                    : `Subfolders (${filteredSubfolders.length})`}
                </span>
              </h2>

              <div className="space-y-2">
                {filteredSubfolders.map((sf) => {
                  const isAcademic = activeRootFolder.id === 'academic';
                  const isPinned = isAcademic && sf.id === pinnedSemesterState;

                  return (
                    <div
                      key={sf.id}
                      className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-surface hover:bg-surface-hover transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setInlineAddType(null);
                          setSubfolderPath(prev => [...prev, sf.id]);
                        }}
                        className="flex-1 min-w-0 flex items-center gap-3.5 text-left py-1 cursor-pointer group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-surface-sunken flex items-center justify-center text-text-primary group-hover:bg-accent-ink group-hover:text-text-on-dark transition-colors shrink-0">
                          <Folder size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[15px] font-medium text-text-primary truncate">
                              {sf.title}
                            </span>
                            {isPinned && (
                              <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full bg-surface-sunken text-text-primary inline-flex items-center gap-1">
                                <Star size={11} className="fill-current" /> Current
                              </span>
                            )}
                            {sf.isPublic === false && (
                              <Lock size={12} className="text-text-muted shrink-0" aria-label="Private subfolder" />
                            )}
                          </div>
                          <span className="text-xs font-mono-tabular text-text-muted block mt-0.5">
                            {(sf.items?.length || 0)} {(sf.items?.length || 0) === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        <ChevronRight size={16} className="text-text-muted group-hover:text-text-primary shrink-0" />
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {isAcademic && (
                          <button
                            type="button"
                            onClick={() => handlePinSemester(sf.id, sf.title)}
                            className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                              isPinned
                                ? 'text-text-primary bg-surface-sunken'
                                : 'text-text-muted hover:text-text-primary hover:bg-surface-hover'
                            }`}
                            aria-label={isPinned ? `${sf.title} is pinned as current semester` : `Pin ${sf.title} as current semester`}
                            title={isPinned ? 'Current semester' : 'Set as current semester'}
                          >
                            <Pin size={15} className={isPinned ? 'fill-current' : ''} />
                          </button>
                        )}

                        {!sf.isSystem && !isAcademic && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSubfolder(sf.id)}
                            className="w-11 h-11 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer transition-colors"
                            aria-label={`Delete ${sf.title}`}
                            title="Delete subfolder"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 2: Items / Files List (Hairline-Divided Open List) */}
          {filteredItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-text-secondary flex items-center gap-2">
                <FileText size={15} className="text-text-primary" />
                <span>Resources ({filteredItems.length})</span>
              </h2>

              <div className="space-y-2">
                {filteredItems.map((item) => {
                  const isPlaylistItem = item.type === 'playlist' || Boolean(item.playlistId);
                  const thumbnailUrl = isPlaylistItem ? getFolderItemThumbnail(item) : '';
                  return (
                  <div
                    key={item.id}
                    role={isPlaylistItem ? 'button' : undefined}
                    tabIndex={isPlaylistItem ? 0 : undefined}
                    onClick={isPlaylistItem ? () => handlePlayItem(item) : undefined}
                    onKeyDown={isPlaylistItem ? (event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); handlePlayItem(item); } } : undefined}
                    className={`py-3.5 px-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface hover:bg-surface-hover transition-colors ${isPlaylistItem ? 'cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-ink' : ''}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {thumbnailUrl ? (
                        <img src={thumbnailUrl} alt="" loading="lazy" className="w-24 h-14 rounded-lg object-cover shrink-0" />
                      ) : <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-text-primary shrink-0 ${isPlaylistItem ? 'bg-accent-plum-bg text-accent-plum' : 'bg-surface-sunken'}`}>
                        {isPlaylistItem ? (
                          <Play size={15} fill="currentColor" />
                        ) : item.type === 'source' ? (
                          <Code2 size={15} />
                        ) : item.type === 'document' ? (
                          <FileText size={15} />
                        ) : (
                          <Link2 size={15} />
                        )}
                      </div>}

                      <div className="min-w-0">
                        <h3 className="text-[15px] font-medium text-text-primary truncate">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5 flex-wrap">
                          <span>{item.author || 'University Resource'}</span>
                          <span>•</span>
                          <span>{item.count || (item.type === 'playlist' ? 'Video Series' : 'Resource')}</span>
                          <span>•</span>
                          <span>{item.isPublic === false ? 'Private' : 'Public'}</span>
                          {item.date && (
                            <>
                              <span>•</span>
                              <span className="font-mono-tabular">{item.date}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      {item.type === 'playlist' || item.playlistId ? (
                        <button
                          type="button"
                          onClick={(event) => { event.stopPropagation(); handlePlayItem(item); }}
                          className="px-4 h-10 rounded-xl text-sm font-medium bg-accent-ink text-text-on-dark flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                        >
                          <Play size={13} fill="currentColor" />
                          <span>Open</span>
                        </button>
                      ) : item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(event) => event.stopPropagation()}
                          className="px-4 h-10 rounded-xl text-sm font-medium bg-surface-sunken hover:bg-surface-hover text-text-primary flex items-center gap-1.5 transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink size={13} />
                        </a>
                      ) : null}

                      {item.url && (
                        <button
                          type="button"
                          onClick={(event) => { event.stopPropagation(); handleCopyLink(item.url); }}
                          className="w-10 h-10 rounded-xl hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
                          aria-label={`Copy link for ${item.title}`}
                          title="Copy resource URL"
                        >
                          <Copy size={15} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(event) => { event.stopPropagation(); handleDeleteItem(item.id); }}
                        className="w-11 h-11 rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={`Remove ${item.title}`}
                        title="Remove from folder"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 3: Compact Empty State */}
          {filteredSubfolders.length === 0 && filteredItems.length === 0 && (
            <div className="py-12 px-5 rounded-xl text-center space-y-4 bg-surface-sunken">
              <FolderOpen size={28} className="text-text-muted mx-auto" />
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-base font-semibold text-text-primary">
                  {subfolderPath.length === 0 ? 'This folder is empty' : `No items in ${activeNode?.title || 'this folder'}`}
                </h3>
                <p className="text-sm text-text-secondary">
                  {subfolderPath.length === 0
                    ? 'Create a subfolder or save links, playlists, and notes here.'
                    : 'Add lecture playlists, course notes, or study links to this folder.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                {subfolderPath.length === 0 && (activeRootFolder?.id === 'document' || activeRootFolder?.id === 'personal') && (
                  <button
                    type="button"
                    onClick={() => setInlineAddType('subfolder')}
                    className="px-4 h-10 rounded-xl text-sm font-medium border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderPlus size={15} />
                    <span>New subfolder</span>
                  </button>
                )}
                {!(activeRootFolder?.id === 'academic' && subfolderPath.length === 0) && (
                  <button
                    type="button"
                    onClick={() => setInlineAddType('item')}
                    className="px-4 h-10 rounded-xl text-sm font-medium bg-accent-ink text-text-on-dark flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>{activeRootFolder?.id === 'links' ? 'Add link' : 'Add item'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =================================================================
            VIEW CONDITION 2: HOME DASHBOARD (Dashboard sequence)
            Order: Resume course -> Workspace folders -> Attendance at a glance
        ================================================================= */
        <div className="w-full space-y-10">
          {/* Dashboard heading */}
          <header className="space-y-2">
            <h1 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.12] text-text-primary">
              Dashboard
            </h1>
          </header>

          {/* 4. CONTINUE COURSE (ONLY WHEN REAL HISTORY EXISTS) */}
          {activeHero ? (
            <section aria-label="Continue course">
              <div className="study-resume">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={handleResumeHero}
                    aria-label={`Resume ${activeHero.title}`}
                    className="relative w-[72px] sm:w-40 aspect-video rounded-lg overflow-hidden shrink-0 cursor-pointer border border-border-subtle"
                  >
                    <CourseCover title={activeHero.title} category={activeHero.moduleTitle} thumbnailUrl={activeHero.thumbnail} compact />
                  </button>

                  <div className="min-w-0 flex-1">
                    <h2 className="text-base sm:text-lg font-semibold tracking-tight text-text-primary line-clamp-1">
                      {activeHero.title}
                    </h2>
                    <p className="text-sm text-text-secondary mt-0.5 line-clamp-1">
                      {activeHero.moduleTitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResumeHero}
                  className="btn btn-primary shrink-0"
                >
                  <span className="sm:hidden">Resume</span>
                  <span className="hidden sm:inline">Resume course</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </section>
          ) : (
            <section className="p-5 sm:p-6 rounded-xl bg-accent-blue-bg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-text-primary">Courses</h2>
                <p className="text-sm text-text-secondary mt-0.5">
                  Browse structured video playlists to open lectures alongside notes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('learning')}
                className="btn shrink-0 self-start sm:self-center"
              >
                <span>Browse courses</span>
                <ArrowRight size={15} />
              </button>
            </section>
          )}

          {/* Workspace folders */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-text-primary">
                Workspace folders
              </h2>
              <span className="text-xs font-medium text-text-muted flex items-center gap-1">
                <Star size={12} className="fill-current" />
                {pinnedSemesterState ? `Sem ${pinnedSemesterState.replace('sem-', '')}` : 'Sem 1'}
              </span>
            </div>

            <div className="folder-list">
              {folders.map((folder) => {
                const linksCount = folder.items?.length || 0;
                const semCount = folder.subfolders?.length || 8;
                const config = {
                  academic: {
                    title: 'Academics',
                    icon: <GraduationCap size={17} />,
                    badge: pinnedSemesterState ? `Sem ${pinnedSemesterState.replace('sem-', '')}` : null,
                    subtitle: `${semCount} ${semCount === 1 ? 'semester' : 'semesters'} · syllabus & PYQs`
                  },
                  document: {
                    title: 'Docs',
                    icon: <FileText size={17} />,
                    badge: null,
                    subtitle: `${folder.subfolders?.length || 0} folders · ${folder.items?.length || 0} items`
                  },
                  links: {
                    title: 'Links',
                    icon: <Link2 size={17} />,
                    badge: null,
                    subtitle: `${linksCount} saved ${linksCount === 1 ? 'link' : 'links'}`
                  },
                  personal: {
                    title: 'Personal',
                    icon: <Star size={17} />,
                    badge: null,
                    subtitle: `${folder.subfolders?.length || 0} folders · ${folder.items?.length || 0} items`
                  }
                }[folder.id] || {
                  title: folder.title,
                  icon: <Folder size={17} />,
                  badge: null,
                  subtitle: `${folder.items?.length || 0} ${(folder.items?.length || 0) === 1 ? 'item' : 'items'}`
                };

                return (
                  <button
                    type="button"
                    key={folder.id}
                    onClick={() => {
                      setActiveRootFolderId(folder.id);
                      setSubfolderPath([]);
                    }}
                    className={`folder-row folder-row--${folder.id} group`}
                  >
                    <div className="folder-row__top">
                      <div className="folder-icon">{config.icon}</div>
                      <ChevronRight size={17} className="opacity-75 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="folder-row__title">
                          {config.title}
                        </span>
                        {config.badge && (
                          <span className="folder-row__badge">
                            {config.badge}
                          </span>
                        )}
                      </div>
                      <div className="folder-row__meta">
                        {config.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Attendance at a glance and today's classes */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* ATTENDANCE AT A GLANCE */}
            <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-surface-sunken text-text-primary flex flex-col justify-between gap-5 shadow-sm">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar size={17} className="text-text-secondary" />
                    <h2 className="text-base font-semibold text-text-primary">
                      Attendance at a glance
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentView('attendance')}
                    className="min-h-[44px] px-2 text-sm font-medium text-text-primary underline underline-offset-4 hover:text-text-secondary cursor-pointer"
                  >
                    Open tracker
                  </button>
                </div>

                <fieldset className="mt-4">
                  <legend className="text-xs font-medium text-text-muted mb-2">Include in overview</legend>
                  <div className="flex flex-wrap gap-x-3 gap-y-2">
                    {ANALYTICS_CATEGORIES.map((category) => (
                      <label key={category} className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary cursor-pointer">
                        <input type="checkbox" checked={analyticsCategories.includes(category)} onChange={() => toggleAnalyticsCategory(category)} className="size-4 accent-[var(--accent-ink)]" />
                        {ANALYTICS_CATEGORY_LABELS[category]}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {attendanceMetrics.total > 0 ? (
                  <>
                    <div className="grid grid-cols-3 gap-2.5 mt-5">
                      <div className="rounded-xl bg-surface p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Attendance</p>
                        <p className="mt-1 text-xl font-bold font-mono-tabular text-text-primary">{attendanceMetrics.percentage === '—' ? '—' : `${attendanceMetrics.percentage}%`}</p>
                      </div>
                      <div className="rounded-xl bg-surface p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Attended</p>
                        <p className="mt-1 text-xl font-bold font-mono-tabular text-accent-forest">{attendanceMetrics.attended}</p>
                      </div>
                      <div className="rounded-xl bg-surface p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Missed</p>
                        <p className="mt-1 text-xl font-bold font-mono-tabular text-accent-danger">{Math.max(0, attendanceMetrics.total - attendanceMetrics.attended)}</p>
                      </div>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 mt-4 flex-wrap">
                      <span className="text-sm text-text-secondary font-mono-tabular">{attendanceMetrics.attended} of {attendanceMetrics.total} recorded sessions · 75% target</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          attendanceMetrics.isSafe
                            ? 'border-white/30 bg-white text-accent-forest'
                            : 'border-ink bg-caution text-ink'
                        }`}
                      >
                        {attendanceMetrics.isSafe ? 'On target' : 'Below target'}
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-2">
                      <div className="w-full h-2 rounded-full overflow-hidden bg-surface-hover">
                        <div
                          className={`h-full transition-all duration-300 ${
                            attendanceMetrics.isSafe ? 'bg-accent-forest' : 'bg-accent-danger'
                          }`}
                          style={{
                            width: `${attendanceMetrics.total > 0 ? Math.min(100, Math.max(5, parseFloat(attendanceMetrics.percentage) || 0)) : 0}%`
                          }}
                        />
                      </div>
                      <p className="text-sm text-text-secondary leading-relaxed">
                        {attendanceMetrics.pillText}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 space-y-2">
                    <div className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-border-subtle bg-surface text-xs font-semibold text-text-secondary">
                      Not started
                    </div>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      Add your weekly schedule and log a session to see safe miss counts and percentages here.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setCurrentView(visibleTodayClasses.length === 0 && attendanceMetrics.total === 0 ? 'timetable' : 'attendance')}
                className="w-full min-h-[46px] px-4 rounded-lg bg-accent-plum hover:brightness-105 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <CalendarDays size={15} />
                <span>
                  {visibleTodayClasses.length === 0 && attendanceMetrics.total === 0
                    ? 'Set up timetable'
                    : "Log today's attendance"}
                </span>
              </button>
            </div>

            {/* TODAY'S CLASSES */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Clock size={16} className="text-accent-blue" />
                  <h2 className="text-base font-semibold text-text-primary">
                    Today — {todayClasses.currentDay}
                  </h2>
                  {visibleTodayClasses.length > 0 && (
                    <span className="text-xs font-mono-tabular text-text-muted">
                      ({visibleTodayClasses.length})
                    </span>
                  )}
                </div>
              </div>

              {visibleTodayClasses.length > 0 ? (
                <div className="space-y-2">
                  {visibleTodayClasses.map((item, idx) => {
                    const kindTone = item.kind === 'habit' ? 'habit' : item.kind === 'occasional' ? 'occasional' : (item.isLab || item.kind === 'lab') ? 'lab' : 'theory';
                    const isAttended = item.status === 'attended';
                    const isAbsent = item.status === 'absent';
                    const isBunked = item.status === 'bunked' || item.status === 'massbunk';
                    const isCancelled = item.status === 'cancelled';

                    const statusLabel = isAttended
                      ? 'Attended'
                      : isAbsent
                      ? 'Absent'
                      : isBunked
                      ? 'Mass bunk'
                      : isCancelled
                      ? 'Cancelled'
                      : 'Scheduled';

                    const statusBadge = isAttended
                      ? 'px-2.5 py-1 rounded-full bg-accent-forest-bg text-accent-forest font-semibold'
                      : isAbsent
                      ? 'px-2.5 py-1 rounded-full bg-caution text-ink font-semibold'
                      : isBunked
                      ? 'px-2.5 py-1 rounded-full bg-accent-danger-bg text-accent-danger font-semibold'
                      : 'text-text-secondary font-medium';

                    return (
                      <button
                        type="button"
                        key={item.id || idx}
                        onClick={() => setCurrentView('attendance')}
                        className={`attendance-kind-${kindTone} w-full min-h-[72px] py-3 px-4 flex items-center justify-between gap-4 rounded-xl hover:brightness-[0.98] transition-colors cursor-pointer text-left`}
                      >
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium text-text-primary flex flex-wrap items-center gap-2">
                            <span>{item.subject || item.subjectName || item.title || 'Lecture'}</span>
                            <span className={`attendance-kind-label attendance-kind-label-${kindTone}`}>{item.kind === 'habit' ? 'Habit' : item.kind === 'occasional' ? 'Occasional' : (item.isLab || item.kind === 'lab') ? 'Lab' : 'Theory'}</span>
                          </div>
                          <span className="text-xs font-mono-tabular text-text-secondary block mt-0.5">
                            {[item.startTime && item.endTime ? `${item.startTime} – ${item.endTime}` : item.startTime, item.room].filter(Boolean).join(' • ')}
                          </span>
                        </div>

                        <span className={`text-xs shrink-0 ${statusBadge}`}>
                          {statusLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="py-5 px-4 rounded-lg bg-surface-sunken text-sm text-text-secondary">
                  {analyticsCategories.length ? `No classes scheduled for ${todayClasses.currentDay}.` : 'Select a category to show today’s sessions.'}
                </div>
              )}
            </div>
          </section>


        </div>
      )}
    </div>
  );
}
