/**
 * AttendanceTracker.jsx
 * Comprehensive academic timetable routine manager, daily lecture ledger (attended/absent/bunked/cancelled),
 * cumulative semester percentage calculations, and minimum attendance margin projections.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { ensureGuestAttendanceDemo } from '../utils/guestAttendanceDemo';
import { Dialog, StatusLabel } from './ui/EditorialPrimitives';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Sun,
  Plus,
  Trash2,
  TrendingUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Settings,
  Archive,
  RefreshCw,
  CalendarCheck,
  Users,
  Timer,
  AlertTriangle,
  Share2,
  Download,
  Copy,
  Code,
  Check,
  X,
  Zap,
  Pencil
} from 'lucide-react';

const ANALYTICS_CATEGORIES = ['theory', 'lab', 'habit', 'occasional'];
const ANALYTICS_CATEGORY_LABELS = { theory: 'Theory', lab: 'Lab', habit: 'Habit', occasional: 'Occasional' };
const getAnalyticsCategory = (item) => item?.kind === 'habit'
  ? 'habit'
  : item?.kind === 'occasional'
  ? 'occasional'
  : (item?.isLab || item?.kind === 'lab')
  ? 'lab'
  : 'theory';
const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const DEFAULT_ROUTINE = {
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
  Friday: [],
  Saturday: [],
  Sunday: []
};

const STARTER_CLASS_IDS = new Set([
  'cls-mon-0', 'cls-mon-1', 'cls-tue-0', 'cls-tue-1', 'cls-wed-0', 'cls-wed-1',
  'cls-thu-0', 'cls-thu-1', 'cls-fri-0', 'cls-fri-1'
]);

export function removeStarterRoutineItems(routine = {}) {
  return Object.fromEntries(Object.keys(DEFAULT_ROUTINE).map((day) => [
    day,
    (Array.isArray(routine?.[day]) ? routine[day] : []).filter((item) => !STARTER_CLASS_IDS.has(item?.id))
  ]));
}

// Robust Parser & Sanitizer for Raw / AI-generated Routine JSON
function sanitizeAndFormatRoutineJson(rawJson) {
  let parsed = rawJson;
  if (typeof rawJson === 'string') {
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Invalid JSON format. Please paste valid JSON text.');
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Provided input is not a valid JSON object.');
  }

  // Handle various formats: { routine: { ... } }, { weeklySchedule: { ... } }, { timetable: { ... } }, or direct day mapping
  const routineObj = parsed.routine || parsed.weeklySchedule || parsed.timetable || parsed;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const formattedRoutine = {
    Monday: [],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
    Saturday: [],
    Sunday: []
  };

  let totalClassesCount = 0;

  for (const day of DAYS) {
    const key = Object.keys(routineObj).find(k => k.toLowerCase() === day.toLowerCase());
    const dayList = key && Array.isArray(routineObj[key]) ? routineObj[key] : [];

    formattedRoutine[day] = dayList.map((item, idx) => {
      totalClassesCount++;
      const subject = item.subject || item.name || item.course || item.title || `Class ${idx + 1}`;
      const startTime24 = item.startTime24 || item.time24 || item.start || '09:00';
      const durationHours = parseInt(item.durationHours ?? item.hours ?? 1, 10);
      const durationMins = parseInt(item.durationMins ?? item.mins ?? 0, 10);
      const room = item.room || item.venue || item.location || '';
      const minTarget = parseInt(item.minTarget ?? item.target ?? 75, 10);

      const isLab = Boolean(item.isLab || item.lab || (subject && String(subject).toLowerCase().includes('lab')));
      const rawPoints = item.points ? parseInt(item.points, 10) : (isLab ? 2 : 1);
      const points = isNaN(rawPoints) ? (isLab ? 2 : 1) : Math.max(1, Math.min(10, rawPoints));

      const startTime = item.startTime || format12HourTime(startTime24);
      const endTime = item.endTime || calculateEndTimeFromHM(startTime24, durationHours, durationMins);
      const durationText = item.durationText || formatDurationText(durationHours, durationMins);

      return {
        id: `cls-${day.toLowerCase().slice(0,3)}-${idx}-${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 6)}`,
        subject: String(subject).trim(),
        startTime24,
        durationHours,
        durationMins,
        startTime,
        endTime,
        durationText,
        room: String(room).trim(),
        minTarget,
        isLab,
        points
      };
    });
  }

  if (totalClassesCount === 0) {
    throw new Error('No valid class schedules found under Monday - Sunday in the provided JSON.');
  }

  const semesterStartDate = parsed.semester_start_date || parsed.semesterStartDate || null;

  return { routine: formattedRoutine, semesterStartDate, totalClassesCount };
}

// Runtime sanitizer to guarantee every single class object has a deterministic unique ID
function ensureRoutineHasUniqueIds(routineObj) {
  if (!routineObj || typeof routineObj !== 'object') return DEFAULT_ROUTINE;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const sanitized = {};

  for (const day of DAYS) {
    const list = Array.isArray(routineObj[day]) ? routineObj[day] : [];
    sanitized[day] = list.map((item, idx) => {
      const subject = item.subject || item.name || item.course || item.title || `Class ${idx + 1}`;
      const cleanSubject = String(subject).trim();
      const startTime24 = item.startTime24 || item.time24 || item.start || '09:00';
      const durationHours = parseInt(item.durationHours ?? item.hours ?? 1, 10);
      const durationMins = parseInt(item.durationMins ?? item.mins ?? 0, 10);
      const room = item.room || item.venue || item.location || '';
      const minTarget = parseInt(item.minTarget ?? item.target ?? 75, 10);

      const isLab = Boolean(item.isLab || item.lab || (cleanSubject && cleanSubject.toLowerCase().includes('lab')));
      const rawPoints = item.points ? parseInt(item.points, 10) : (isLab ? 2 : 1);
      const points = isNaN(rawPoints) ? (isLab ? 2 : 1) : Math.max(1, Math.min(10, rawPoints));

      const startTime = item.startTime || format12HourTime(startTime24);
      const endTime = item.endTime || calculateEndTimeFromHM(startTime24, durationHours, durationMins);
      const durationText = item.durationText || formatDurationText(durationHours, durationMins);

      // Deterministic unique ID for every class item
      const uniqueId = item.id || `cls-${day.toLowerCase().slice(0,3)}-${idx}-${cleanSubject.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

      return {
        ...item,
        id: uniqueId,
        subject: cleanSubject,
        startTime24,
        durationHours,
        durationMins,
        startTime,
        endTime,
        durationText,
        room: String(room).trim(),
        minTarget,
        isLab,
        points
      };
    });
  }
  return sanitized;
}

// Safe Local Date Helpers (prevents UTC shifts)
export const formatLocalDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseLocalDate = (dateStr) => {
  if (!dateStr) return new Date();
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
};

// Add or subtract days from a date string 'YYYY-MM-DD'
const addDaysToDateStr = (dateStr, days) => {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
};

const getDefaultSemesterStartDate = () => {
  const currentYear = new Date().getFullYear();
  return `${currentYear}-06-30`;
};

// Convert 24-hour time "09:30" to 12-hour "09:30 AM"
const format12HourTime = (time24) => {
  if (!time24) return '09:00 AM';
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return '09:00 AM';
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
};

// Calculate End Time from Start Time (24h) + Duration Hours & Minutes
const calculateEndTimeFromHM = (startTime24, durationHours, durationMins) => {
  if (!startTime24) return '10:00 AM';
  const [hStr, mStr] = startTime24.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return '10:00 AM';

  const totalDurationMins = (parseInt(durationHours, 10) || 0) * 60 + (parseInt(durationMins, 10) || 0);
  const safeMins = totalDurationMins <= 0 ? 60 : totalDurationMins;

  const totalMins = h * 60 + m + safeMins;
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  return format12HourTime(`${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`);
};

// Format duration into clean text "1 hr 30 mins" or "45 mins"
const formatDurationText = (durationHours, durationMins) => {
  const h = parseInt(durationHours, 10) || 0;
  const m = parseInt(durationMins, 10) || 0;
  if (h === 0 && m === 0) return '1 hr';
  let parts = [];
  if (h > 0) parts.push(`${h} ${h === 1 ? 'hr' : 'hrs'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'min' : 'mins'}`);
  return parts.join(' ');
};

// Sort routine classes chronologically by start time
const sortClassesByTime = (classList) => {
  if (!Array.isArray(classList)) return [];
  return [...classList].sort((a, b) => {
    const timeA = a.startTime24 || a.startTime || '';
    const timeB = b.startTime24 || b.startTime || '';
    return timeA.localeCompare(timeB);
  });
};

export default function AttendanceTracker({ initialTab = 'tracker' }) {
  const {
    currentUser,
    saveUserRoutineToDb,
    getUserRoutineFromDb,
    saveUserLogsToDb,
    getUserLogsFromDb,
    saveUserArchivesToDb,
    createSharedRoutine,
    getSharedRoutineByCode
  } = useDatabase();

  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  const [openMoreStatusId, setOpenMoreStatusId] = useState(null);
  const [editingSubjectKey, setEditingSubjectKey] = useState(null);
  const [showFullBreakdown, setShowFullBreakdown] = useState(false);
  const [showUnloggedSubjects, setShowUnloggedSubjects] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const userId = currentUser?.id || 'guest';
  const categoryStorageKey = `learnopia_analytics_categories_${userId}`;
  const [selectedCategories, setSelectedCategories] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(categoryStorageKey) || 'null');
      return Array.isArray(saved) ? saved.filter((category) => ANALYTICS_CATEGORIES.includes(category)) : [...ANALYTICS_CATEGORIES];
    } catch { return [...ANALYTICS_CATEGORIES]; }
  });
  useEffect(() => {
    try {
      localStorage.setItem(categoryStorageKey, JSON.stringify(selectedCategories));
      window.dispatchEvent(new Event('learnopia_analytics_categories_updated'));
    } catch {}
  }, [categoryStorageKey, selectedCategories]);
  const guestDemo = useMemo(() => userId === 'guest' ? ensureGuestAttendanceDemo() : null, [userId]);
  const routineKey = `learnopia_attendance_routine_${userId}`;
  const logsKey = `learnopia_attendance_logs_${userId}`;
  const archivesKey = `learnopia_archived_semesters_${userId}`;
  const startDateKey = `learnopia_semester_start_${userId}`;
  const classDurationKey = `learnopia_class_duration_mins_${userId}`;

  // Class Duration Setting (in minutes per point/class)
  const [classDurationMins, setClassDurationMins] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(classDurationKey) || localStorage.getItem('learnopia_class_duration_mins');
      if (saved) {
        const num = parseInt(saved, 10);
        if (!isNaN(num) && num > 0) return num;
      }
    }
    return 55;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(classDurationKey, classDurationMins.toString());
      localStorage.setItem('learnopia_class_duration_mins', classDurationMins.toString());
    }
  }, [classDurationMins, classDurationKey]);

  // Sharing & Import States
  const [showShareModal, setShowShareModal] = useState(false);
  const [activeShareCode, setActiveShareCode] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importCodeInput, setImportCodeInput] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');

  // Admin / Owner JSON Importer Modal State
  const [showAdminJsonModal, setShowAdminJsonModal] = useState(false);
  const [adminJsonInput, setAdminJsonInput] = useState('');
  const [adminJsonError, setAdminJsonError] = useState('');
  const [adminGeneratedCode, setAdminGeneratedCode] = useState('');
  const [adminCodeCopied, setAdminCodeCopied] = useState(false);

  const [routineToast, setRoutineToast] = useState('');

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'owner';

  const handleOpenShareModal = async () => {
    setShareLoading(true);
    try {
      if (createSharedRoutine) {
        const code = await createSharedRoutine(routine, semesterStartDate, `${currentUser?.name || 'Student'}'s Routine`);
        setActiveShareCode(code);
        setShareCopied(false);
        setShowShareModal(true);
      }
    } catch (err) {
      console.warn('Share error:', err);
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyShareCode = () => {
    if (activeShareCode && typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(activeShareCode);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 3000);
    }
  };

  const handleImportByCode = async (e) => {
    e.preventDefault();
    setImportError('');
    if (!importCodeInput.trim()) return;

    setImportLoading(true);
    try {
      const data = await getSharedRoutineByCode(importCodeInput.trim());
      if (!data || !data.routine) {
        setImportError('Routine ID not found. Please verify the 6-character code and try again.');
        return;
      }

      const sanitizedImport = sanitizeAndFormatRoutineJson(data.routine);
      setRoutine(sanitizedImport.routine);
      if (data.semesterStartDate || sanitizedImport.semesterStartDate) {
        const startDt = data.semesterStartDate || sanitizedImport.semesterStartDate;
        setSemesterStartDate(startDt);
        setTempStartDateInput(startDt);
      }

      setShowImportModal(false);
      setImportCodeInput('');
      setRoutineToast(`Routine ${data.shareCode} imported.`);
      setTimeout(() => setRoutineToast(''), 4500);
    } catch (err) {
      setImportError(err?.message || 'Failed to load routine. Please check the ID.');
    } finally {
      setImportLoading(false);
    }
  };

  const handleAdminGenerateFromJson = async (e) => {
    e.preventDefault();
    setAdminJsonError('');
    if (!adminJsonInput.trim()) return;

    try {
      const sanitized = sanitizeAndFormatRoutineJson(adminJsonInput.trim());
      const code = await createSharedRoutine(sanitized.routine, sanitized.semesterStartDate, 'Admin Curated Routine');
      setAdminGeneratedCode(code);
      setAdminCodeCopied(false);
      setRoutineToast(`Routine ${code} generated and saved.`);
      setTimeout(() => setRoutineToast(''), 4500);
    } catch (err) {
      setAdminJsonError(err.message || 'Invalid routine JSON format.');
    }
  };

  // Selected date state (defaults to today)
  const [selectedDate, setSelectedDate] = useState(() => formatLocalDate(new Date()));

  // Tab state: 'tracker' | 'routine' | 'analytics'
  const [activeTab, setActiveTab] = useState(initialTab);
  const [showEndSemModal, setShowEndSemModal] = useState(false);
  const [showStartDateModal, setShowStartDateModal] = useState(false);
  const [showAddClassForm, setShowAddClassForm] = useState(false);
  const [editingRoutineItem, setEditingRoutineItem] = useState(null);
  const [pendingDeleteRoutine, setPendingDeleteRoutine] = useState(null);
  const [pendingDeleteExtra, setPendingDeleteExtra] = useState(null);
  const [pendingDeleteArchive, setPendingDeleteArchive] = useState(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMoreStatusId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Semester Start Date State
  const [semesterStartDate, setSemesterStartDate] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(startDateKey);
      if (saved) return saved;
    }
    return getDefaultSemesterStartDate();
  });

  const [tempStartDateInput, setTempStartDateInput] = useState(semesterStartDate);

  // Setting: Should unmarked past classes count as absent? Default is FALSE (everything unchanged unless explicitly marked)
  const [autoMarkAbsent, setAutoMarkAbsent] = useState(() => {
    try {
      const saved = localStorage.getItem(`learnopia_auto_mark_absent_${userId}`);
      return saved === 'true'; // Default is false!
    } catch {
      return false;
    }
  });

  const toggleAutoMarkAbsent = () => {
    setAutoMarkAbsent((prev) => {
      const nextVal = !prev;
      try {
        localStorage.setItem(`learnopia_auto_mark_absent_${userId}`, String(nextVal));
      } catch {}
      return nextVal;
    });
  };

  // Timetable Routine State
  const [routine, setRoutine] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedUserRoutine = localStorage.getItem(routineKey);
      if (savedUserRoutine) {
        try {
          const parsed = JSON.parse(savedUserRoutine);
          if (parsed && typeof parsed === 'object') {
            const cleaned = removeStarterRoutineItems(parsed);
            localStorage.setItem(routineKey, JSON.stringify(cleaned));
            return cleaned;
          }
        } catch {}
      }
    }
    return guestDemo?.routine || DEFAULT_ROUTINE;
  });

  // Attendance Records Log State
  const [logs, setLogs] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedUserLogs = localStorage.getItem(logsKey);
      if (savedUserLogs) {
        try { return JSON.parse(savedUserLogs); } catch {}
      }
    }
    return guestDemo?.logs || {};
  });

  // Archived Semesters Summary State
  const [archivedSemesters, setArchivedSemesters] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedUserArchives = localStorage.getItem(archivesKey);
      if (savedUserArchives) {
        try { return JSON.parse(savedUserArchives); } catch {}
      }
    }
    return [];
  });

  const [isLoaded, setIsLoaded] = useState(false);

  // Load Supabase Database routine & logs on account login
  useEffect(() => {
    let isMounted = true;
    const fetchRemoteData = async () => {
      if (!userId || userId === 'guest') {
        if (isMounted) setIsLoaded(true);
        return;
      }
      try {
        if (getUserRoutineFromDb) {
          const dbRoutineData = await getUserRoutineFromDb(userId);
          if (dbRoutineData && isMounted) {
            if (dbRoutineData.routine_json) {
              const cleanedRoutine = removeStarterRoutineItems(dbRoutineData.routine_json);
              setRoutine(cleanedRoutine);
            }
            if (dbRoutineData.semester_start_date) {
              setSemesterStartDate(dbRoutineData.semester_start_date);
              setTempStartDateInput(dbRoutineData.semester_start_date);
            }
          }
        }
        if (getUserLogsFromDb) {
          const dbLogs = await getUserLogsFromDb(userId);
          if (dbLogs && isMounted) setLogs(dbLogs);
        }
      } catch (e) {
        console.warn('[Supabase Sync Warn]', e);
      } finally {
        if (isMounted) setIsLoaded(true);
      }
    };
    fetchRemoteData();
    return () => { isMounted = false; };
  }, [userId]);

  // Sync to User LocalStorage & Supabase (Only when isLoaded is true)
  useEffect(() => {
    if (typeof window !== 'undefined' && userId && isLoaded) {
      localStorage.setItem(routineKey, JSON.stringify(routine));
      localStorage.setItem(startDateKey, semesterStartDate);
      window.dispatchEvent(new CustomEvent('learnopia_routine_updated', {
        detail: { userId, routine }
      }));
      if (saveUserRoutineToDb) {
        saveUserRoutineToDb(userId, routine, semesterStartDate);
      }
    }
  }, [routine, semesterStartDate, userId, routineKey, startDateKey, isLoaded]);

  useEffect(() => {
    if (typeof window !== 'undefined' && userId && isLoaded) {
      localStorage.setItem(logsKey, JSON.stringify(logs));
      window.dispatchEvent(new CustomEvent('learnopia_attendance_updated', {
        detail: { userId, logs }
      }));
      if (saveUserLogsToDb) {
        saveUserLogsToDb(userId, logs);
      }
    }
  }, [logs, userId, logsKey, isLoaded]);

  useEffect(() => {
    if (typeof window !== 'undefined' && userId && isLoaded) {
      localStorage.setItem(archivesKey, JSON.stringify(archivedSemesters));
      if (saveUserArchivesToDb) {
        saveUserArchivesToDb(userId, archivedSemesters);
      }
    }
  }, [archivedSemesters, userId, archivesKey, isLoaded]);

  // Form State for Routine Manager
  const [editingDay, setEditingDay] = useState('Monday');
  const [selectedRoutineDays, setSelectedRoutineDays] = useState(['Monday']);
  const [newSubName, setNewSubName] = useState('');
  const [routineKind, setRoutineKind] = useState('theory');
  const [routineLink, setRoutineLink] = useState('');
  const [newStartTime24, setNewStartTime24] = useState('09:00');
  const [durationHours, setDurationHours] = useState('1'); // 1 hour default
  const [durationMins, setDurationMins] = useState('0'); // 0 mins default
  const [newRoom, setNewRoom] = useState('Room 101');
  const targetPercent = 75;

  // Extra Class Logger Form State
  const [showExtraClassForm, setShowExtraClassForm] = useState(false);
  const [extraSubName, setExtraSubName] = useState('');
  const [extraCustomSubName, setExtraCustomSubName] = useState('');
  const [extraStartTime24, setExtraStartTime24] = useState('10:00');
  const [extraDurationHours, setExtraDurationHours] = useState('1');
  const [extraDurationMins, setExtraDurationMins] = useState('0');
  const [extraRoom, setExtraRoom] = useState('Google Meet / Online');

  const allRoutineSubjects = useMemo(() => {
    const subs = new Set();
    Object.values(routine || {}).forEach((dayList) => {
      (dayList || []).forEach((cls) => {
        if (cls.subject) subs.add(cls.subject);
      });
    });
    return Array.from(subs);
  }, [routine]);

  const todayStr = formatLocalDate(new Date());
  const isSelectedPastDay = selectedDate < todayStr;

  const activeRoutine = useMemo(() => ensureRoutineHasUniqueIds(routine), [routine]);
  const hasAnyScheduledClasses = useMemo(
    () => Object.values(activeRoutine).some((classes) => classes.length > 0),
    [activeRoutine]
  );

  const dateObj = useMemo(() => parseLocalDate(selectedDate), [selectedDate]);
  const dayName = useMemo(() => DAYS_OF_WEEK[dateObj.getDay()], [dateObj]);

  const scheduledToday = useMemo(() => sortClassesByTime(activeRoutine[dayName] || []), [activeRoutine, dayName]);
  const dayLog = useMemo(() => logs[selectedDate] || { isHoliday: false, classes: {}, extraClasses: [] }, [logs, selectedDate]);

  const isAtSemesterStart = selectedDate <= semesterStartDate;

  useEffect(() => {
    if (selectedDate < semesterStartDate) {
      setSelectedDate(semesterStartDate);
    }
  }, [semesterStartDate, selectedDate]);

  // Step Date Forward/Backward (Cannot navigate earlier than semesterStartDate)
  const handlePrevDay = () => {
    if (selectedDate <= semesterStartDate) return;
    setSelectedDate((prev) => {
      const nextDate = addDaysToDateStr(prev, -1);
      return nextDate < semesterStartDate ? semesterStartDate : nextDate;
    });
  };
  const handleNextDay = () => setSelectedDate((prev) => addDaysToDateStr(prev, 1));

  // Mark class attendance status ('attended' | 'absent' | 'massbunk' | 'cancelled')
  const markClassStatus = (routineId, status) => {
    setLogs((prev) => {
      const currentDay = prev[selectedDate] || { isHoliday: false, classes: {}, extraClasses: [] };
      const nextClasses = { ...currentDay.classes };

      if (nextClasses[routineId] === status) {
        delete nextClasses[routineId];
      } else {
        nextClasses[routineId] = status;
      }

      const updatedLogs = {
        ...prev,
        [selectedDate]: {
          ...currentDay,
          classes: nextClasses
        }
      };

      if (userId && saveUserLogsToDb) {
        saveUserLogsToDb(userId, updatedLogs);
      }

      return updatedLogs;
    });
  };

  // Toggle Day Holiday Status
  const toggleHoliday = () => {
    setLogs((prev) => {
      const currentDay = prev[selectedDate] || { isHoliday: false, classes: {}, extraClasses: [] };
      const updatedLogs = {
        ...prev,
        [selectedDate]: {
          ...currentDay,
          isHoliday: !currentDay.isHoliday
        }
      };

      if (userId && saveUserLogsToDb) {
        saveUserLogsToDb(userId, updatedLogs);
      }

      return updatedLogs;
    });
  };

  // Add One-Time Extra Class for selectedDate
  const handleAddExtraClass = (e) => {
    e.preventDefault();
    const finalSubject = (extraSubName === '__custom__' ? extraCustomSubName : extraSubName).trim();
    if (!finalSubject) return;

    const startTimeFormatted = format12HourTime(extraStartTime24);
    const endTimeFormatted = calculateEndTimeFromHM(extraStartTime24, extraDurationHours, extraDurationMins);
    const totalMins = (parseInt(extraDurationHours, 10) || 0) * 60 + (parseInt(extraDurationMins, 10) || 0);

    const newExtraClass = {
      id: `ext-${Date.now()}`,
      subject: finalSubject,
      startTime24: extraStartTime24,
      startTime: startTimeFormatted,
      endTime: endTimeFormatted,
      durationHours: extraDurationHours,
      durationMins: extraDurationMins,
      durationText: formatDurationText(extraDurationHours, extraDurationMins),
      duration: totalMins || 60,
      room: extraRoom.trim() || 'Google Meet / Online',
      status: 'attended'
    };

    setLogs((prev) => {
      const currentDay = prev[selectedDate] || { isHoliday: false, classes: {}, extraClasses: [] };
      const currentExtra = currentDay.extraClasses || [];

      const updatedLogs = {
        ...prev,
        [selectedDate]: {
          ...currentDay,
          extraClasses: [...currentExtra, newExtraClass]
        }
      };

      if (userId && saveUserLogsToDb) {
        saveUserLogsToDb(userId, updatedLogs);
      }

      return updatedLogs;
    });

    setExtraSubName('');
    setExtraCustomSubName('');
    setShowExtraClassForm(false);
  };

  // Toggle Extra Class Attendance Status
  const markExtraClassStatus = (extraId, status) => {
    setLogs((prev) => {
      const currentDay = prev[selectedDate] || { isHoliday: false, classes: {}, extraClasses: [] };
      const currentExtra = currentDay.extraClasses || [];

      const updatedExtra = currentExtra.map((cls) => {
        if (cls.id === extraId) {
          return {
            ...cls,
            status: cls.status === status ? null : status
          };
        }
        return cls;
      });

      const updatedLogs = {
        ...prev,
        [selectedDate]: {
          ...currentDay,
          extraClasses: updatedExtra
        }
      };

      if (userId && saveUserLogsToDb) {
        saveUserLogsToDb(userId, updatedLogs);
      }

      return updatedLogs;
    });
  };

  // Delete Extra Class
  const handleDeleteExtraClass = (extraId) => {
    setLogs((prev) => {
      const currentDay = prev[selectedDate] || { isHoliday: false, classes: {}, extraClasses: [] };
      const currentExtra = currentDay.extraClasses || [];

      const updatedLogs = {
        ...prev,
        [selectedDate]: {
          ...currentDay,
          extraClasses: currentExtra.filter((cls) => cls.id !== extraId)
        }
      };

      if (userId && saveUserLogsToDb) {
        saveUserLogsToDb(userId, updatedLogs);
      }

      return updatedLogs;
    });
  };

  // Add Class to Routine with Flexible Hours & Minutes Duration
  const handleAddRoutineClass = (e) => {
    e.preventDefault();
    if (!newSubName.trim() || selectedRoutineDays.length === 0) return;

    const startTimeFormatted = format12HourTime(newStartTime24);
    const endTimeFormatted = calculateEndTimeFromHM(newStartTime24, durationHours, durationMins);
    const totalMins = (parseInt(durationHours, 10) || 0) * 60 + (parseInt(durationMins, 10) || 0);

    const newClass = {
      id: `r-${Date.now()}`,
      subject: newSubName.trim(),
      kind: routineKind === 'theory' ? 'class' : routineKind,
      isLab: routineKind === 'lab',
      attachmentUrl: routineLink.trim(),
      startTime24: newStartTime24,
      startTime: startTimeFormatted,
      endTime: endTimeFormatted,
      durationHours,
      durationMins,
      durationText: formatDurationText(durationHours, durationMins),
      duration: totalMins || 60,
      room: newRoom.trim() || 'Room 101',
      minTarget: parseInt(targetPercent, 10) || 75
    };

    const chosenDays = editingRoutineItem ? [editingRoutineItem.day] : selectedRoutineDays;
    const updatedRoutine = { ...routine };
    if (editingRoutineItem) {
      Object.keys(updatedRoutine).forEach((day) => {
        updatedRoutine[day] = sortClassesByTime((updatedRoutine[day] || []).map((item) => {
          const matchesEdit = (item.seriesId || item.id) === editingRoutineItem.seriesId;
          return matchesEdit ? { ...item, ...newClass, id: item.id, seriesId: item.seriesId || item.id } : item;
        }));
      });
    } else {
      chosenDays.forEach((day) => {
        updatedRoutine[day] = sortClassesByTime([...(updatedRoutine[day] || []), { ...newClass, seriesId: newClass.id, id: `r-${Date.now()}-${day}` }]);
      });
    }

    setRoutine(updatedRoutine);

    if (userId && saveUserRoutineToDb) {
      saveUserRoutineToDb(userId, updatedRoutine, semesterStartDate);
    }

    setNewSubName('');
    setRoutineLink('');
    setEditingRoutineItem(null);
    const [startHour, startMinute] = newStartTime24.split(':').map(Number);
    const nextStartSafe = (startHour * 60 + startMinute + (totalMins || 60)) % (24 * 60);
    setNewStartTime24(`${String(Math.floor(nextStartSafe / 60)).padStart(2, '0')}:${String(nextStartSafe % 60).padStart(2, '0')}`);
  };

  const handleEditRoutineItem = (day, item) => {
    setEditingRoutineItem({ day, id: item.id, seriesId: item.seriesId || item.id });
    setNewSubName(item.subject || '');
    setRoutineKind(item.kind === 'class' ? (item.isLab ? 'lab' : 'theory') : (item.kind || (item.isLab ? 'lab' : 'theory')));
    setRoutineLink(item.attachmentUrl || '');
    setNewStartTime24(item.startTime24 || '09:00');
    const total = Number(item.duration || 60);
    setDurationHours(String(Math.floor(total / 60)));
    setDurationMins(String(total % 60));
    setNewRoom(item.room || '');
    const seriesDays = Object.entries(routine)
      .filter(([, items]) => (items || []).some((entry) => (entry.seriesId || entry.id) === (item.seriesId || item.id)))
      .map(([dayName]) => dayName);
    setSelectedRoutineDays(seriesDays.length ? seriesDays : [day]);
    setShowAddClassForm(true);
  };

  // Delete class from routine
  const handleDeleteRoutineClass = (day, classId) => {
    const selected = (routine[day] || []).find((item) => item.id === classId);
    const seriesId = selected?.seriesId || classId;
    const updatedRoutine = Object.fromEntries(Object.entries(routine).map(([dayName, items]) => [
      dayName,
      sortClassesByTime((items || []).filter((item) => (item.seriesId || item.id) !== seriesId))
    ]));

    setRoutine(updatedRoutine);

    if (userId && saveUserRoutineToDb) {
      saveUserRoutineToDb(userId, updatedRoutine, semesterStartDate);
    }
  };

  // Dynamically Update Subject Weight / Lab Status across Routine (Data-safe & Backward Compatible)
  const handleUpdateSubjectConfig = (subName, newPoints, newIsLab) => {
    setRoutine((prevRoutine) => {
      const updatedRoutine = {};
      const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      for (const day of DAYS) {
        const list = prevRoutine[day] || [];
        updatedRoutine[day] = list.map((cls) => {
          if (cls.subject === subName) {
            return {
              ...cls,
              points: newPoints !== undefined && newPoints !== null ? Math.max(1, Math.min(10, parseInt(newPoints, 10) || 1)) : (cls.points || 1),
              isLab: newIsLab !== undefined ? Boolean(newIsLab) : Boolean(cls.isLab)
            };
          }
          return cls;
        });
      }
      if (userId && saveUserRoutineToDb) {
        saveUserRoutineToDb(userId, updatedRoutine, semesterStartDate);
      }
      return updatedRoutine;
    });
  };

  // Delete Archived Semester Record
  const handleDeleteArchive = (archiveId) => {
    const updatedArchives = archivedSemesters.filter((a) => a.id !== archiveId);
    setArchivedSemesters(updatedArchives);
    if (userId && saveUserArchivesToDb) {
      saveUserArchivesToDb(userId, updatedArchives);
    }
  };

  // ── OVERALL ATTENDANCE ANALYTICS (ONLY PASSED UNMARKED DAYS DEFAULT TO ABSENT) ──
  const subjectAnalytics = useMemo(() => {
    const statsMap = {};

    Object.values(activeRoutine).forEach((dayList) => {
      dayList.forEach((cls) => {
        if (!statsMap[cls.subject]) {
          statsMap[cls.subject] = {
            subject: cls.subject,
            // Count of physical sessions (classes or labs)
            attendedCount: 0,
            absentCount: 0,
            massbunkCount: 0,
            cancelledCount: 0,
            totalConductedCount: 0,
            // Weighted points (used in backend calculation for attendance %)
            attendedPoints: 0,
            absentPoints: 0,
            massbunkPoints: 0,
            totalConductedPoints: 0,

            target: cls.minTarget || 75,
            points: cls.points || 1,
            isLab: Boolean(cls.isLab),
            kind: cls.kind || 'class'
          };
        } else {
          if (cls.points) statsMap[cls.subject].points = cls.points;
          if (cls.isLab !== undefined) statsMap[cls.subject].isLab = cls.isLab;
          if (cls.kind) statsMap[cls.subject].kind = cls.kind;
        }
      });
    });

    const startObj = parseLocalDate(semesterStartDate);
    const todayObj = parseLocalDate(todayStr);
    const endDateObj = parseLocalDate(selectedDate) > todayObj ? parseLocalDate(selectedDate) : todayObj;

    const curr = new Date(startObj.getTime());

    while (curr <= endDateObj) {
      const dateStr = formatLocalDate(curr);
      const isPast = dateStr < todayStr;
      const dName = DAYS_OF_WEEK[curr.getDay()];
      const dayClasses = activeRoutine[dName] || [];
      const logData = logs[dateStr] || { isHoliday: false, classes: {} };

      if (!logData.isHoliday && dayClasses.length > 0) {
        dayClasses.forEach((cls) => {
          if (statsMap[cls.subject]) {
            const status = logData.classes ? logData.classes[cls.id] : undefined;
            const pts = parseInt(cls.points || statsMap[cls.subject].points || 1, 10);

            if (status === 'attended') {
              statsMap[cls.subject].attendedCount += 1;
              statsMap[cls.subject].totalConductedCount += 1;
              statsMap[cls.subject].attendedPoints += pts;
              statsMap[cls.subject].totalConductedPoints += pts;
            } else if (status === 'cancelled') {
              statsMap[cls.subject].cancelledCount += 1;
            } else if (status === 'massbunk') {
              statsMap[cls.subject].massbunkCount += 1;
              statsMap[cls.subject].totalConductedCount += 1;
              statsMap[cls.subject].massbunkPoints += pts;
              statsMap[cls.subject].totalConductedPoints += pts;
            } else if (status === 'absent' || (autoMarkAbsent && !status && isPast)) {
              // Counted as absent if explicitly marked 'absent', or if user opted into auto-marking unmarked past classes
              statsMap[cls.subject].absentCount += 1;
              statsMap[cls.subject].totalConductedCount += 1;
              statsMap[cls.subject].absentPoints += pts;
              statsMap[cls.subject].totalConductedPoints += pts;
            }
            // By default (autoMarkAbsent === false), unmarked classes are UNCHANGED and do NOT penalize attendance!
          }
        });
      }

      // Also process extra classes logged on this date
      if (logData.extraClasses && Array.isArray(logData.extraClasses)) {
        logData.extraClasses.forEach((extCls) => {
          if (!extCls.subject) return;
          if (!statsMap[extCls.subject]) {
            statsMap[extCls.subject] = {
              subject: extCls.subject,
              attendedCount: 0,
              absentCount: 0,
              massbunkCount: 0,
              cancelledCount: 0,
              totalConductedCount: 0,
              attendedPoints: 0,
              absentPoints: 0,
              massbunkPoints: 0,
              totalConductedPoints: 0,
              target: 75,
              points: extCls.points || 1,
              isLab: Boolean(extCls.isLab),
              kind: extCls.kind || 'class'
            };
          }

          const status = extCls.status;
          const pts = parseInt(extCls.points || statsMap[extCls.subject].points || 1, 10);

          if (status === 'attended') {
            statsMap[extCls.subject].attendedCount += 1;
            statsMap[extCls.subject].totalConductedCount += 1;
            statsMap[extCls.subject].attendedPoints += pts;
            statsMap[extCls.subject].totalConductedPoints += pts;
          } else if (status === 'cancelled') {
            statsMap[extCls.subject].cancelledCount += 1;
          } else if (status === 'massbunk') {
            statsMap[extCls.subject].massbunkCount += 1;
            statsMap[extCls.subject].totalConductedCount += 1;
            statsMap[extCls.subject].massbunkPoints += pts;
            statsMap[extCls.subject].totalConductedPoints += pts;
          } else if (status === 'absent') {
            statsMap[extCls.subject].absentCount += 1;
            statsMap[extCls.subject].totalConductedCount += 1;
            statsMap[extCls.subject].absentPoints += pts;
            statsMap[extCls.subject].totalConductedPoints += pts;
          }
        });
      }

      curr.setDate(curr.getDate() + 1);
    }

    return Object.values(statsMap).map((item) => {
      const pct = item.totalConductedPoints > 0 ? Math.round((item.attendedPoints / item.totalConductedPoints) * 100) : 100;
      const targetDecimal = item.target / 100;
      const pts = Math.max(1, parseInt(item.points, 10) || 1);

      let safeBunks = 0;
      let neededClasses = 0;

      if (pct >= item.target) {
        // Number of upcoming sessions of weight pts that can be bunked
        safeBunks = Math.floor((item.attendedPoints - targetDecimal * item.totalConductedPoints) / (targetDecimal * pts));
        if (safeBunks < 0) safeBunks = 0;
      } else {
        // Number of upcoming sessions of weight pts that must be attended
        neededClasses = Math.ceil((targetDecimal * item.totalConductedPoints - item.attendedPoints) / (pts * (1 - targetDecimal)));
        if (neededClasses < 0) neededClasses = 0;
      }

      return {
        ...item,
        // Backward-compatible fields
        attended: item.attendedCount,
        absent: item.absentCount,
        massbunk: item.massbunkCount,
        cancelled: item.cancelledCount,
        totalConducted: item.totalConductedCount,
        percentage: pct,
        safeBunks,
        neededClasses,
        isAlert: pct < item.target
      };
    });
  }, [activeRoutine, logs, semesterStartDate, selectedDate, todayStr, autoMarkAbsent]);

  // Analytics Category Counts & Filtered List
  const filteredSubjectAnalytics = useMemo(() => {
    return subjectAnalytics.filter((sub) => selectedCategories.includes(getAnalyticsCategory(sub)));
  }, [subjectAnalytics, selectedCategories]);
  const unloggedSubjectCount = filteredSubjectAnalytics.filter((sub) => !sub.totalConductedCount).length;
  const visibleSubjectAnalytics = showUnloggedSubjects
    ? filteredSubjectAnalytics
    : filteredSubjectAnalytics.filter((sub) => sub.totalConductedCount > 0);

  // Overall Total Summary & Multi-Metric Breakdown
  const overallStats = useMemo(() => {
    let totAttendedCount = 0;
    let totAbsentCount = 0;
    let totMassBunkCount = 0;
    let totCancelledCount = 0;
    let totConductedCount = 0;

    let totAttendedPoints = 0;
    let totAbsentPoints = 0;
    let totMassBunkPoints = 0;
    let totConductedPoints = 0;

    let theoryAttendedCount = 0;
    let theoryConductedCount = 0;
    let theoryAbsentCount = 0;
    let theoryMassBunkCount = 0;
    let theoryAttendedPoints = 0;
    let theoryConductedPoints = 0;

    let labAttendedCount = 0;
    let labConductedCount = 0;
    let labAbsentCount = 0;
    let labMassBunkCount = 0;
    let labAttendedPoints = 0;
    let labConductedPoints = 0;

    filteredSubjectAnalytics.forEach((s) => {
      totAttendedCount += s.attendedCount;
      totAbsentCount += s.absentCount;
      totMassBunkCount += s.massbunkCount;
      totCancelledCount += s.cancelledCount;
      totConductedCount += s.totalConductedCount;

      totAttendedPoints += s.attendedPoints;
      totAbsentPoints += s.absentPoints;
      totMassBunkPoints += s.massbunkPoints;
      totConductedPoints += s.totalConductedPoints;

      const category = getAnalyticsCategory(s);
      if (category === 'lab') {
        labAttendedCount += s.attendedCount;
        labConductedCount += s.totalConductedCount;
        labAbsentCount += s.absentCount;
        labMassBunkCount += s.massbunkCount;

        labAttendedPoints += s.attendedPoints;
        labConductedPoints += s.totalConductedPoints;
      } else if (category === 'theory') {
        theoryAttendedCount += s.attendedCount;
        theoryConductedCount += s.totalConductedCount;
        theoryAbsentCount += s.absentCount;
        theoryMassBunkCount += s.massbunkCount;

        theoryAttendedPoints += s.attendedPoints;
        theoryConductedPoints += s.totalConductedPoints;
      }
    });

    const pctOfficial = totConductedPoints > 0 ? Math.round((totAttendedPoints / totConductedPoints) * 100) : 100;
    const conductedPointsWithoutMassBunks = totConductedPoints - totMassBunkPoints;
    const pctWithoutMassBunks = conductedPointsWithoutMassBunks > 0 ? Math.round((totAttendedPoints / conductedPointsWithoutMassBunks) * 100) : 100;

    const theoryPct = theoryConductedPoints > 0 ? Math.round((theoryAttendedPoints / theoryConductedPoints) * 100) : null;
    const labPct = labConductedPoints > 0 ? Math.round((labAttendedPoints / labConductedPoints) * 100) : null;

    const totalMinutesStudied = totAttendedPoints * classDurationMins;
    const hoursStudied = Math.floor(totalMinutesStudied / 60);
    const minsStudied = totalMinutesStudied % 60;
    const hoursStudiedText = hoursStudied > 0 
      ? `${hoursStudied}h ${minsStudied}m` 
      : `${minsStudied} mins`;

    return { 
      totAttendedCount, 
      totAbsentCount, 
      totMassBunkCount, 
      totCancelledCount, 
      totConductedCount, 
      totAttendedPoints,
      totAbsentPoints,
      totMassBunkPoints,
      totConductedPoints,
      pct: pctOfficial, 
      pctWithoutMassBunks,
      theoryAttendedCount,
      theoryConductedCount,
      theoryAbsentCount,
      theoryMassBunkCount,
      theoryAttendedPoints,
      theoryConductedPoints,
      theoryPct,
      labAttendedCount,
      labConductedCount,
      labAbsentCount,
      labMassBunkCount,
      labAttendedPoints,
      labConductedPoints,
      labPct,
      totalMinutesStudied,
      hoursStudied,
      minsStudied,
      hoursStudiedText,
      // Backward compatibility fields
      totAttended: totAttendedCount,
      totAbsent: totAbsentCount,
      totMassBunk: totMassBunkCount,
      totCancelled: totCancelledCount,
      totConducted: totConductedCount,
      theoryAttended: theoryAttendedCount,
      theoryConducted: theoryConductedCount,
      labAttended: labAttendedCount,
      labConducted: labConductedCount
    };
  }, [filteredSubjectAnalytics, classDurationMins]);

  const categoryAnalytics = useMemo(() => Object.fromEntries(
    ANALYTICS_CATEGORIES.map((category) => {
      const matching = subjectAnalytics.filter((item) => getAnalyticsCategory(item) === category);
      const attended = matching.reduce((sum, item) => sum + item.attendedCount, 0);
      const total = matching.reduce((sum, item) => sum + item.totalConductedCount, 0);
      const absent = matching.reduce((sum, item) => sum + item.absentCount, 0);
      const massbunk = matching.reduce((sum, item) => sum + item.massbunkCount, 0);
      const pointsAttended = matching.reduce((sum, item) => sum + item.attendedPoints, 0);
      const pointsTotal = matching.reduce((sum, item) => sum + item.totalConductedPoints, 0);
      return [category, { attended, total, absent, massbunk, pointsAttended, pointsTotal }];
    })
  ), [subjectAnalytics]);

  // Synchronize official attendance analytics to localStorage & entire app
  useEffect(() => {
    if (typeof window !== 'undefined' && overallStats) {
      const summary = {
        percentage: overallStats.pct,
        percentageWithoutMassBunks: overallStats.pctWithoutMassBunks,
        attended: overallStats.totAttendedCount,
        total: overallStats.totConductedCount,
        attendedPoints: overallStats.totAttendedPoints,
        totalPoints: overallStats.totConductedPoints,
        theoryPct: overallStats.theoryPct,
        labPct: overallStats.labPct,
        hoursStudiedText: overallStats.hoursStudiedText,
        categories: categoryAnalytics,
        selectedCategories,
        updatedAt: Date.now()
      };
      try {
        localStorage.setItem(`learnopia_attendance_analytics_${userId}`, JSON.stringify(summary));
        window.dispatchEvent(new Event('learnopia_attendance_updated'));
      } catch (err) {
        console.warn('Failed to cache attendance analytics:', err);
      }
    }
  }, [overallStats, categoryAnalytics, selectedCategories, userId]);

  const handleExportAttendanceJson = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        semesterStartDate,
        routine,
        logs,
        archivedSemesters,
        summary: overallStats
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `learnopia-attendance-${semesterStartDate || 'backup'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {}
  };

  // Archive current semester snapshot, then reset active tracker for new semester
  const handleConfirmNewSemester = () => {
    if (!tempStartDateInput) return;

    const summaryRecord = {
      id: `sem-${Date.now()}`,
      archivedAt: new Date().toLocaleDateString(),
      startDate: semesterStartDate,
      endDate: formatLocalDate(new Date()),
      totalConducted: overallStats.totConducted,
      totalAttended: overallStats.totAttended,
      percentage: overallStats.pct,
      subjects: subjectAnalytics,
      routineSnapshot: routine,
      logsSnapshot: logs
    };

    const nextArchives = [summaryRecord, ...archivedSemesters];
    setArchivedSemesters(nextArchives);

    const emptyRoutine = {
      Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [], Saturday: [], Sunday: []
    };

    setRoutine(emptyRoutine);
    setLogs({});
    setSemesterStartDate(tempStartDateInput);
    setShowEndSemModal(false);

    if (userId) {
      if (saveUserArchivesToDb) saveUserArchivesToDb(userId, nextArchives);
      if (saveUserRoutineToDb) saveUserRoutineToDb(userId, emptyRoutine, tempStartDateInput);
      if (saveUserLogsToDb) saveUserLogsToDb(userId, {});
    }
  };

  const handleUpdateStartDateOnly = (e) => {
    e.preventDefault();
    if (!tempStartDateInput) return;
    setSemesterStartDate(tempStartDateInput);
    setShowStartDateModal(false);
  };

  return (
    <div className="attendance-page w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-20 animate-fade-in">
      {/* Consolidated Top Bar (Open, Hairline-Divided) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-7">
        {/* Tabs */}
        <div role="tablist" aria-label="Attendance views" className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-sunken p-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tracker'}
            onClick={() => setActiveTab('tracker')}
            className={`px-4 min-h-[44px] rounded-full text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'tracker'
                ? 'bg-accent-ink text-text-on-dark font-semibold'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface'
            }`}
          >
            <CalendarCheck size={15} />
            <span>Today</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'routine'}
            onClick={() => setActiveTab('routine')}
            className={`px-4 min-h-[44px] rounded-full text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'routine'
                ? 'bg-accent-ink text-text-on-dark font-semibold'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface'
            }`}
          >
            <Settings size={15} />
            <span>Schedules</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`px-4 min-h-[44px] rounded-full text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-accent-ink text-text-on-dark font-semibold'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface'
            }`}
          >
            <TrendingUp size={15} />
            <span>Analytics</span>
          </button>
        </div>

        {/* Semester Settings Entry (Progressive Disclosure) */}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => { setTempStartDateInput(semesterStartDate); setShowStartDateModal(true); }}
            className="min-h-[44px] px-4 rounded-lg text-sm font-semibold text-text-primary inline-flex items-center gap-2 cursor-pointer transition-colors hover:bg-surface-sunken"
          >
            <Calendar size={14} className="text-text-secondary shrink-0" />
            <span>Semester settings</span>
          </button>
        </div>
      </div>

      {/* TAB 1: DAILY ATTENDANCE LOGGER (OPEN LAYOUT, ZERO BOX-IN-BOX) */}
      {activeTab === 'tracker' && (
        <div className="max-w-4xl space-y-8 text-left">
          {/* Date Visual Anchor + Stepper */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-text-muted mb-1">Daily attendance</p>
              <h1 className="text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight">
                {dayName}, <span className="font-mono-tabular text-2xl">{selectedDate}</span>
              </h1>
              {!dayLog.isHoliday && scheduledToday.length > 0 && (() => {
                const markedCount = scheduledToday.filter((cls) => Boolean(dayLog.classes?.[cls.id])).length;
                const remainingCount = scheduledToday.length - markedCount;
                return (
                  <p className="text-sm text-text-secondary font-mono-tabular mt-1">
                    {scheduledToday.length} {scheduledToday.length === 1 ? 'class' : 'classes'} • {markedCount} marked{remainingCount > 0 ? ` • ${remainingCount} remaining` : ' • All marked'}
                  </p>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-border-subtle bg-surface overflow-hidden">
                <button
                  type="button"
                  onClick={handlePrevDay}
                  disabled={isAtSemesterStart}
                  aria-label="Previous day"
                  className="w-10 h-10 flex items-center justify-center text-text-primary hover:bg-surface-hover disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <input
                  type="date"
                  aria-label="Select attendance date"
                  value={selectedDate}
                  min={semesterStartDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    setSelectedDate(val < semesterStartDate ? semesterStartDate : val);
                  }}
                  className="h-10 px-2 bg-transparent text-sm font-mono-tabular text-text-primary border-x border-border-subtle focus:outline-none text-center"
                />
                <button
                  type="button"
                  onClick={handleNextDay}
                  aria-label="Next day"
                  className="w-10 h-10 flex items-center justify-center text-text-primary hover:bg-surface-hover cursor-pointer transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={toggleHoliday}
                aria-pressed={!!dayLog.isHoliday}
                className={`h-10 px-4 rounded-xl text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  dayLog.isHoliday
                    ? 'bg-accent-ink text-text-on-dark'
                    : 'bg-surface-sunken hover:bg-surface-hover text-text-primary'
                }`}
              >
                <Sun size={15} />
                <span>{dayLog.isHoliday ? 'Holiday on' : 'Mark holiday'}</span>
              </button>
            </div>
          </div>

          {dayLog.isHoliday ? (
            <div className="py-10 px-6 rounded-xl border border-border-subtle bg-surface text-center space-y-2">
              <Sun size={24} className="text-ink mx-auto" />
              <h2 className="text-base font-semibold text-text-primary">Holiday / Off day</h2>
              <p className="text-sm text-text-secondary max-w-md mx-auto">
                No classes count toward your attendance percentage on holidays.
              </p>
            </div>
          ) : scheduledToday.length === 0 ? (
            <div className="py-10 px-5 rounded-xl bg-surface-sunken text-center space-y-2">
              {hasAnyScheduledClasses ? (
                <>
                  <p className="text-base font-medium text-text-primary">No classes scheduled on {dayName}</p>
                  <p className="text-sm text-text-secondary">You can log a one-time extra session below.</p>
                </>
              ) : (
                <>
                  <Calendar size={23} className="mx-auto text-accent-ink" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-text-primary">Set up your timetable</h2>
                  <p className="text-sm text-text-secondary max-w-md mx-auto">
                    Add the classes you attend each week. Once they’re here, you can mark attendance from this page.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('routine')}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-ink px-4 text-sm font-semibold text-text-on-dark hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2"
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add your first class
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledToday.map((cls) => {
                const rawStatus = dayLog.classes ? dayLog.classes[cls.id] : undefined;
                const routineTone = cls.kind === 'habit' ? 'habit' : cls.kind === 'occasional' ? 'occasional' : cls.isLab ? 'lab' : 'theory';
                const isWeighted = (cls.points || 1) > 1;
                const moreOpen = openMoreStatusId === cls.id;

                const statusText = rawStatus === 'attended'
                  ? 'Present'
                  : rawStatus === 'absent'
                  ? 'Absent'
                  : rawStatus === 'massbunk'
                  ? 'Mass bunk'
                  : rawStatus === 'cancelled'
                  ? 'Cancelled'
                  : autoMarkAbsent && isSelectedPastDay
                  ? 'Unmarked (counted absent)'
                  : 'Unmarked';

                const statusTone = rawStatus === 'attended'
                  ? 'text-accent-forest font-semibold'
                  : rawStatus === 'absent'
                  ? 'px-2 py-0.5 rounded-full bg-caution text-ink font-semibold'
                  : rawStatus === 'massbunk'
                  ? 'text-text-primary font-medium'
                  : 'text-text-muted';

                return (
                  <div
                    key={cls.id}
                    className={`attendance-class-row attendance-kind-${routineTone} p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[15px] font-semibold text-text-primary">{cls.subject}</span>
                        <span className={`attendance-kind-label attendance-kind-label-${routineTone}`}>{cls.kind === 'habit' ? 'Habit' : cls.kind === 'occasional' ? 'Occasional' : cls.isLab ? 'Lab' : 'Theory'}</span>
                        {isWeighted && (
                          <span className="text-xs px-2 py-0.5 rounded-md border border-border-subtle bg-surface text-text-secondary font-mono-tabular">
                            {cls.points} pts
                          </span>
                        )}
                        <span className={`text-xs ${statusTone}`}>
                          {rawStatus === 'absent' ? statusText : `• ${statusText}`}
                        </span>
                      </div>
                      <p className="text-xs font-mono-tabular text-text-muted">
                        {cls.startTime} – {cls.endTime} ({cls.durationText || `${cls.duration || 60}m`}) {cls.room ? `• ${cls.room}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          markClassStatus(cls.id, 'attended');
                          setOpenMoreStatusId(null);
                        }}
                        aria-pressed={rawStatus === 'attended'}
                        className={`min-h-[44px] px-4 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          rawStatus === 'attended'
                            ? 'bg-accent-ink text-text-on-dark border border-accent-ink font-semibold'
                            : 'border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary'
                        }`}
                      >
                        <CheckCircle2 size={15} />
                        <span>Present</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          markClassStatus(cls.id, 'absent');
                          setOpenMoreStatusId(null);
                        }}
                        aria-pressed={rawStatus === 'absent'}
                        className={`min-h-[44px] px-4 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          rawStatus === 'absent'
                            ? 'bg-caution text-ink border border-ink font-semibold'
                            : 'border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary'
                        }`}
                      >
                        <XCircle size={15} />
                        <span>Absent</span>
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenMoreStatusId(moreOpen ? null : cls.id)}
                          aria-expanded={moreOpen}
                          className={`min-h-[44px] px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            rawStatus === 'massbunk' || rawStatus === 'cancelled'
                              ? 'bg-accent-ink text-text-on-dark border border-accent-ink font-semibold'
                              : 'border border-border-subtle bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          <span>
                            {rawStatus === 'massbunk' ? 'Mass bunk' : rawStatus === 'cancelled' ? 'Cancelled' : 'Other'}
                          </span>
                        </button>

                        {moreOpen && (
                          <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-border-strong bg-surface p-1.5 z-20 space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                markClassStatus(cls.id, 'massbunk');
                                setOpenMoreStatusId(null);
                              }}
                              className="w-full min-h-[44px] px-3 rounded-lg text-sm text-left flex items-center gap-2 hover:bg-surface-hover text-text-primary cursor-pointer"
                            >
                              <Users size={14} />
                              <span>Mass bunk</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                markClassStatus(cls.id, 'cancelled');
                                setOpenMoreStatusId(null);
                              }}
                              className="w-full min-h-[44px] px-3 rounded-lg text-sm text-left flex items-center gap-2 hover:bg-surface-hover text-text-primary cursor-pointer"
                            >
                              <MinusCircle size={14} />
                              <span>Cancelled</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Extra Classes Section */}
          <section className="pt-2 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
                <Zap size={16} className="text-text-muted" />
                <span>Extra classes ({dayLog.extraClasses?.length || 0})</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowExtraClassForm((prev) => !prev)}
                className="h-10 px-4 rounded-xl bg-surface-sunken hover:bg-surface-hover text-sm font-medium text-text-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {showExtraClassForm ? <X size={15} /> : <Plus size={15} />}
                <span>{showExtraClassForm ? 'Cancel' : 'Add'}</span>
              </button>
            </div>

            {showExtraClassForm && (
              <form
                onSubmit={handleAddExtraClass}
                className="p-5 rounded-xl border border-border-subtle bg-surface space-y-4 animate-fade-in"
              >
                <div className="text-sm font-semibold text-text-primary">
                  One-time extra class for {selectedDate}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="extra-sub-select" className="block text-sm font-medium text-text-secondary mb-1.5">Subject</label>
                    <select
                      id="extra-sub-select"
                      value={extraSubName}
                      onChange={(e) => setExtraSubName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none"
                      required
                    >
                      <option value="">Choose subject...</option>
                      {allRoutineSubjects.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                      <option value="__custom__">+ Custom subject name</option>
                    </select>
                  </div>

                  {extraSubName === '__custom__' && (
                    <div>
                      <label htmlFor="extra-custom-sub" className="block text-sm font-medium text-text-secondary mb-1.5">Custom subject name</label>
                      <input
                        id="extra-custom-sub"
                        type="text"
                        value={extraCustomSubName}
                        onChange={(e) => setExtraCustomSubName(e.target.value)}
                        placeholder="e.g. Quantum Physics Seminar"
                        className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none"
                        required
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="extra-start-time" className="block text-sm font-medium text-text-secondary mb-1.5">Start time</label>
                    <input
                      id="extra-start-time"
                      type="time"
                      value={extraStartTime24}
                      onChange={(e) => setExtraStartTime24(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-text-secondary mb-1.5">Duration</span>
                    <div className="grid grid-cols-2 gap-2">
                      <select aria-label="Duration hours" value={extraDurationHours} onChange={(e) => setExtraDurationHours(e.target.value)} className="h-11 px-2.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary">
                        {[0, 1, 2, 3, 4].map(h => <option key={h} value={h}>{h}h</option>)}
                      </select>
                      <select aria-label="Duration minutes" value={extraDurationMins} onChange={(e) => setExtraDurationMins(e.target.value)} className="h-11 px-2.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary">
                        <option value="0">0m</option>
                        <option value="15">15m</option>
                        <option value="30">30m</option>
                        <option value="45">45m</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="extra-room-input" className="block text-sm font-medium text-text-secondary mb-1.5">Room / link</label>
                    <input
                      id="extra-room-input"
                      type="text"
                      value={extraRoom}
                      onChange={(e) => setExtraRoom(e.target.value)}
                      placeholder="Room 302"
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button type="button" onClick={() => setShowExtraClassForm(false)} className="px-4 h-10 rounded-xl text-sm font-medium text-text-secondary hover:bg-surface-hover cursor-pointer">
                    Cancel
                  </button>
                  <button type="submit" className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer">
                    Save extra class
                  </button>
                </div>
              </form>
            )}

            {(!dayLog.extraClasses || dayLog.extraClasses.length === 0) ? (
              <p className="text-sm text-text-muted">
                No extra classes logged for {selectedDate}.
              </p>
            ) : (
              <div className="space-y-3">
                {dayLog.extraClasses.map((extCls) => {
                  const status = extCls.status;
                  const extraMoreOpen = openMoreStatusId === `ext-${extCls.id}`;
                  return (
                    <div
                      key={extCls.id}
                      className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[15px] font-semibold text-text-primary">{extCls.subject}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-surface-sunken text-text-secondary font-medium">
                            Extra
                          </span>
                        </div>
                        <span className="text-xs font-mono-tabular text-text-muted block">
                          {extCls.startTime} – {extCls.endTime} ({extCls.durationText || `${extCls.duration || 60}m`}) {extCls.room ? `• ${extCls.room}` : ''}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            markExtraClassStatus(extCls.id, 'attended');
                            setOpenMoreStatusId(null);
                          }}
                          className={`min-h-[44px] px-4 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            status === 'attended'
                              ? 'bg-accent-ink text-text-on-dark border border-accent-ink font-semibold'
                              : 'border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary'
                          }`}
                        >
                          <CheckCircle2 size={15} />
                          <span>Present</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markExtraClassStatus(extCls.id, 'absent');
                            setOpenMoreStatusId(null);
                          }}
                          className={`min-h-[44px] px-4 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            status === 'absent'
                              ? 'bg-caution text-ink border border-ink font-semibold'
                              : 'border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary'
                          }`}
                        >
                          <XCircle size={15} />
                          <span>Absent</span>
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenMoreStatusId(extraMoreOpen ? null : `ext-${extCls.id}`)}
                            className={`min-h-[44px] px-3.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                              status === 'massbunk' || status === 'cancelled'
                                ? 'bg-accent-ink text-text-on-dark border border-accent-ink font-semibold'
                                : 'border border-border-subtle bg-surface hover:bg-surface-hover text-text-secondary'
                            }`}
                          >
                            {status === 'massbunk' ? 'Mass bunk' : status === 'cancelled' ? 'Cancelled' : 'Other'}
                          </button>
                          {extraMoreOpen && (
                            <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-border-strong bg-surface p-1.5 z-20 space-y-1">
                              <button
                                type="button"
                                onClick={() => {
                                  markExtraClassStatus(extCls.id, 'massbunk');
                                  setOpenMoreStatusId(null);
                                }}
                                className="w-full min-h-[44px] px-3 rounded-lg text-sm text-left flex items-center gap-2 hover:bg-surface-hover text-text-primary cursor-pointer"
                              >
                                <Users size={14} />
                                <span>Mass bunk</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  markExtraClassStatus(extCls.id, 'cancelled');
                                  setOpenMoreStatusId(null);
                                }}
                                className="w-full min-h-[44px] px-3 rounded-lg text-sm text-left flex items-center gap-2 hover:bg-surface-hover text-text-primary cursor-pointer"
                              >
                                <MinusCircle size={14} />
                                <span>Cancelled</span>
                              </button>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteExtra(extCls)}
                          aria-label={`Delete ${extCls.subject}`}
                          className="w-11 h-11 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: WEEKLY TIMETABLE (SINGLE SHARED FRAME, QUIET EMPTY DAYS) */}
      {activeTab === 'routine' && (
        <div className="space-y-8 text-left">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-[30px] sm:text-[36px] font-semibold text-text-primary tracking-[-0.03em] leading-[1.12]">
                Schedules
              </h1>
              <p className="text-sm text-text-secondary mt-1 max-w-[60ch]">
                Plan classes, habits, and occasional work in one weekly view.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenShareModal}
                disabled={shareLoading}
                className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Share2 size={15} />
                <span>{shareLoading ? 'Generating...' : 'Share'}</span>
              </button>

              <button
                type="button"
                onClick={() => { setImportError(''); setImportCodeInput(''); setShowImportModal(true); }}
                className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download size={15} />
                <span>Import</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => { setAdminJsonError(''); setAdminGeneratedCode(''); setShowAdminJsonModal(true); }}
                  className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Code size={15} />
                  <span>JSON import</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => { setEditingRoutineItem(null); setShowAddClassForm(prev => !prev); }}
                className="min-h-[44px] px-5 rounded-full bg-accent-ink text-text-on-dark text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer transition-opacity"
              >
                {showAddClassForm ? <X size={15} /> : <Plus size={15} />}
                <span>{showAddClassForm ? 'Close' : 'Add'}</span>
              </button>
            </div>
          </div>

          {routineToast && (
            <div role="status" className="px-4 py-3 rounded-xl bg-surface-sunken text-sm text-text-primary flex items-center gap-2 animate-fade-in">
              <CheckCircle2 size={16} className="text-accent-forest" />
              <span>{routineToast}</span>
            </div>
          )}

          {/* INLINE EXPANDABLE ADD CLASS FORM */}
          {showAddClassForm && (
            <div className="rounded-2xl bg-surface shadow-md p-5 sm:p-6 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-text-primary">{editingRoutineItem ? 'Edit scheduled work' : 'Add work to your schedule'}</h2>
                <button
                  type="button"
                  onClick={() => setShowAddClassForm(false)}
                  aria-label="Close add class form"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleAddRoutineClass} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1.5">Schedule type</label>
                    <div className="flex flex-wrap gap-2">{[['theory','Theory'],['lab','Lab'],['habit','Habit'],['occasional','Occasional']].map(([key,label]) => <button key={key} type="button" onClick={() => setRoutineKind(key)} className={`min-h-10 px-3.5 rounded-full text-sm font-semibold ${routineKind === key ? 'bg-accent-plum text-white' : 'bg-surface-sunken text-text-secondary'}`}>{label}</button>)}</div>
                  </div>

                  <div>
                    <label htmlFor="routine-sub-input" className="block text-sm font-medium text-text-secondary mb-1.5">Name</label>
                    <input
                      id="routine-sub-input"
                      type="text"
                      placeholder="e.g. Read, lab, or study group"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      required
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <label className="block text-sm font-medium text-text-secondary">Days</label>
                    <div className="flex gap-2"><button type="button" disabled={Boolean(editingRoutineItem)} onClick={() => setSelectedRoutineDays(DAYS_OF_WEEK)} className="text-xs font-semibold text-accent-blue disabled:opacity-40">Every day</button><button type="button" disabled={Boolean(editingRoutineItem)} onClick={() => setSelectedRoutineDays(['Saturday','Sunday'])} className="text-xs font-semibold text-accent-blue disabled:opacity-40">Weekend</button></div>
                  </div>
                  <div className="flex flex-wrap gap-2">{DAYS_OF_WEEK.map((day) => { const active = selectedRoutineDays.includes(day); return <button key={day} type="button" disabled={Boolean(editingRoutineItem)} aria-pressed={active} onClick={() => setSelectedRoutineDays((prev) => active ? prev.filter((item) => item !== day) : [...prev, day])} className={`size-10 rounded-full text-xs font-bold disabled:cursor-default ${active ? 'bg-accent-plum-bg text-accent-ink' : 'bg-surface-sunken text-text-secondary'}`}>{day.slice(0,2)}</button>; })}</div>
                  {selectedRoutineDays.length === 0 && <p className="mt-2 text-xs font-medium text-accent-danger">Choose at least one day.</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="routine-start-time" className="block text-sm font-medium text-text-secondary mb-1.5">Start time</label>
                    <input
                      id="routine-start-time"
                      type="time"
                      value={newStartTime24}
                      onChange={(e) => setNewStartTime24(e.target.value)}
                      required
                      className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="routine-hours" className="block text-sm font-medium text-text-secondary mb-1.5">Hours</label>
                    <select id="routine-hours" className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary" value={durationHours} onChange={(e) => setDurationHours(e.target.value)}>
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                        <option key={h} value={h}>{h} {h === 1 ? 'Hour' : 'Hours'}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="routine-mins" className="block text-sm font-medium text-text-secondary mb-1.5">Minutes</label>
                    <select id="routine-mins" className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary" value={durationMins} onChange={(e) => setDurationMins(e.target.value)}>
                      {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => (
                        <option key={m} value={m}>{m} Mins</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label htmlFor="routine-room-input" className="block text-sm font-medium text-text-secondary mb-1.5">Room / Venue (optional)</label>
                    <input id="routine-room-input" type="text" placeholder="e.g. Lab 3, Room 102" value={newRoom} onChange={(e) => setNewRoom(e.target.value)} className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none" />
                  </div>
                  <div className="text-sm font-mono-tabular text-text-secondary py-2.5">
                    Time slot: {format12HourTime(newStartTime24)} – {calculateEndTimeFromHM(newStartTime24, durationHours, durationMins)} ({formatDurationText(durationHours, durationMins)})
                  </div>
                </div>

                <div>
                  <label htmlFor="routine-link-input" className="block text-sm font-medium text-text-secondary mb-1.5">Link or reference (optional)</label>
                  <input id="routine-link-input" type="url" placeholder="https://…" value={routineLink} onChange={(e) => setRoutineLink(e.target.value)} className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary focus:border-border-strong focus:outline-none" />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button type="button" onClick={() => setShowAddClassForm(false)} className="px-4 h-10 rounded-xl text-sm font-medium text-text-secondary hover:bg-surface-hover cursor-pointer">
                    Cancel
                  </button>
                  <button type="submit" disabled={!selectedRoutineDays.length} className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 disabled:opacity-50 cursor-pointer">
                    {editingRoutineItem ? 'Save changes' : 'Save to timetable'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SINGLE SHARED WEEKLY TIMETABLE FRAME (QUIET EMPTY DAYS) */}
          <div className="space-y-3">
            {DAYS_OF_WEEK.map((d) => {
              const dayClasses = sortClassesByTime(routine[d] || []);
              const isEmpty = dayClasses.length === 0;
              return (
                <div key={d} className={`py-2 grid grid-cols-1 md:grid-cols-12 gap-3 ${isEmpty ? 'opacity-70' : ''}`}>
                  <div className="md:col-span-3 flex items-baseline md:flex-col justify-between md:justify-start gap-1">
                    <span className="text-[15px] font-semibold text-text-primary">{d}</span>
                    <span className="text-xs font-mono-tabular text-text-muted">
                      {isEmpty ? 'No classes' : `${dayClasses.length} ${dayClasses.length === 1 ? 'class' : 'classes'}`}
                    </span>
                  </div>

                  <div className="md:col-span-9">
                    {isEmpty ? (
                      <span className="text-sm text-text-muted">Free day</span>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {dayClasses.map((c) => (
                          <div key={c.id} className={`attendance-kind-${c.kind === 'habit' ? 'habit' : c.kind === 'occasional' ? 'occasional' : c.isLab ? 'lab' : 'theory'} px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 min-w-0 transition-transform hover:-translate-y-0.5`}>
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-text-primary">{c.subject}</div>
                              <span className={`attendance-kind-label attendance-kind-label-${c.kind === 'habit' ? 'habit' : c.kind === 'occasional' ? 'occasional' : c.isLab ? 'lab' : 'theory'}`}>{c.kind === 'habit' ? 'Habit' : c.kind === 'occasional' ? 'Occasional' : c.isLab ? 'Lab' : 'Theory'}</span>
                              <div className="text-xs font-mono-tabular text-text-secondary mt-0.5">
                                {c.startTime} – {c.endTime}{c.room ? ` • ${c.room}` : ''}
                              </div>
                              {c.attachmentUrl && <a href={c.attachmentUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-accent-blue">Open reference</a>}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button type="button" onClick={() => handleEditRoutineItem(d, c)} aria-label={`Edit ${c.subject} on ${d}`} className="w-10 h-10 rounded-full flex items-center justify-center text-text-secondary hover:text-accent-ink hover:bg-white/70 cursor-pointer transition-colors"><Pencil size={15} /></button>
                              <button type="button" onClick={() => setPendingDeleteRoutine({ day: d, id: c.id, subject: c.subject })} aria-label={`Delete ${c.subject} on ${d}`} className="w-10 h-10 rounded-full flex items-center justify-center text-accent-danger hover:bg-accent-danger-bg shrink-0 cursor-pointer transition-colors"><Trash2 size={15} /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE ANALYTICS (PROGRESSIVE DISCLOSURE, NO CARD WALLS) */}
      {activeTab === 'analytics' && (
        <div className="space-y-8 text-left">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-[30px] sm:text-[36px] font-semibold text-text-primary tracking-[-0.03em] leading-[1.12]">
                Attendance analytics
              </h1>
              <p className="text-sm text-text-secondary mt-1 max-w-[60ch]">
                Current standing against your 75% target and subject-by-subject class margins.
              </p>
            </div>
          </div>

          <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-surface-sunken px-4 py-3">
            <legend className="sr-only">Include categories in attendance analytics</legend>
            <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">Include</span>
            {ANALYTICS_CATEGORIES.map((category) => (
              <label key={category} className="inline-flex items-center gap-2 min-h-9 text-sm font-medium text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category)}
                  onChange={() => setSelectedCategories((current) => current.includes(category)
                    ? current.filter((entry) => entry !== category)
                    : [...current, category])}
                  className="size-4 accent-[var(--accent-ink)]"
                />
                {ANALYTICS_CATEGORY_LABELS[category]}
              </label>
            ))}
          </fieldset>

          <div className="rounded-2xl bg-[#29292B] p-5 sm:p-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-white/75">
                  {selectedCategories.length === ANALYTICS_CATEGORIES.length ? 'Semester attendance' : selectedCategories.length ? 'Selected categories' : 'No categories selected'} · 75% target
                </span>
                {overallStats.totConductedCount > 0 && (
                  <StatusLabel className="border-0" tone={overallStats.pct < 75 ? 'caution' : 'neutral'}>
                    {overallStats.pct < 75 ? 'Below target' : 'On target'}
                  </StatusLabel>
                )}
              </div>

              {overallStats.totConductedCount > 0 ? (
                <>
                  <div className="text-[42px] sm:text-[54px] font-semibold font-mono-tabular tracking-[-0.04em] leading-none text-white">
                    {overallStats.pct}%
                  </div>
                  <p className="text-sm text-white/75">
                    {overallStats.totAttendedCount} of {overallStats.totConductedCount} sessions attended
                  </p>
                </>
              ) : (
                <p className="text-base font-medium text-white pt-1">
                  {selectedCategories.length === 0 ? 'Select a category to see attendance.' : 'Log a class to see attendance here.'}
                </p>
              )}
            </div>
            <div className="w-full sm:w-[min(320px,40%)]">
              <div className="flex items-center justify-between text-xs font-semibold text-white/75 mb-2">
                <span>Attendance against target</span>
                <span>{overallStats.totConductedCount ? `${overallStats.pct}%` : 'No sessions'}</span>
              </div>
              <div className="h-3 rounded-full bg-white/20 overflow-hidden">
                <div
                  className={`h-full rounded-full ${overallStats.pct < 75 && overallStats.totConductedCount ? 'bg-caution' : 'bg-white'}`}
                  style={{ width: `${overallStats.totConductedCount ? Math.min(100, overallStats.pct) : 0}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs text-white/70"><span>0%</span><span>75% target</span><span>100%</span></div>
            </div>
          </div>

          <section aria-label="Attendance breakdown" className="space-y-4">
            <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
              <article className="rounded-xl bg-accent-blue-bg p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.07em] text-accent-blue">Theory attendance</p>
                <p className="mt-2 text-[28px] font-semibold tracking-tight text-text-primary font-mono-tabular">{categoryAnalytics.theory.total ? `${Math.round(categoryAnalytics.theory.attended / categoryAnalytics.theory.total * 100)}%` : '—'}</p>
                <p className="text-sm text-text-secondary">{categoryAnalytics.theory.attended} of {categoryAnalytics.theory.total} sessions</p>
              </article>
              <article className="rounded-xl bg-accent-forest-bg p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.07em] text-accent-forest">Lab attendance</p>
                <p className="mt-2 text-[28px] font-semibold tracking-tight text-text-primary font-mono-tabular">{categoryAnalytics.lab.total ? `${Math.round(categoryAnalytics.lab.attended / categoryAnalytics.lab.total * 100)}%` : '—'}</p>
                <p className="text-sm text-text-secondary">{categoryAnalytics.lab.attended} of {categoryAnalytics.lab.total} sessions</p>
              </article>
              <article className="rounded-xl bg-accent-plum-bg p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.07em] text-accent-plum">Habit completion</p>
                <p className="mt-2 text-[28px] font-semibold tracking-tight text-text-primary font-mono-tabular">{categoryAnalytics.habit.total ? `${Math.round(categoryAnalytics.habit.attended / categoryAnalytics.habit.total * 100)}%` : '—'}</p>
                <p className="text-sm text-text-secondary">{categoryAnalytics.habit.attended} of {categoryAnalytics.habit.total} sessions</p>
              </article>
              <article className="rounded-xl bg-accent-gold-bg p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.07em] text-accent-gold">Occasional work</p>
                <p className="mt-2 text-[28px] font-semibold tracking-tight text-text-primary font-mono-tabular">{categoryAnalytics.occasional.total ? `${Math.round(categoryAnalytics.occasional.attended / categoryAnalytics.occasional.total * 100)}%` : '—'}</p>
                <p className="text-sm text-text-secondary">{categoryAnalytics.occasional.attended} of {categoryAnalytics.occasional.total} sessions</p>
              </article>
              <article className="rounded-xl bg-surface-sunken p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary">Productivity time</p>
                <p className="mt-2 text-[28px] font-semibold tracking-tight text-text-primary font-mono-tabular">{overallStats.hoursStudiedText}</p>
                <p className="text-sm text-text-secondary">From attended sessions</p>
              </article>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {[
                { label: 'Conducted sessions', value: overallStats.totConductedCount, tone: 'bg-surface text-text-primary' },
                { label: 'Attended sessions', value: overallStats.totAttendedCount, tone: 'bg-accent-forest-bg text-accent-forest' },
                { label: 'Absent', value: overallStats.totAbsentCount, tone: 'bg-accent-danger-bg text-accent-danger' },
                { label: 'Mass bunks', value: overallStats.totMassBunkCount, tone: 'bg-caution text-ink' },
                { label: 'Cancelled', value: overallStats.totCancelledCount, tone: 'bg-accent-blue-bg text-accent-blue' },
                { label: 'No-bunk score', value: overallStats.totConductedCount ? `${overallStats.pctWithoutMassBunks}%` : '—', tone: 'bg-surface-sunken text-text-primary' },
                { label: 'Points attended', value: `${overallStats.totAttendedPoints} / ${overallStats.totConductedPoints}`, tone: 'bg-surface text-text-primary' },
              ].map((metric) => (
                <article key={metric.label} className={`min-h-[100px] rounded-xl p-4 flex flex-col justify-between ${metric.tone}`}>
                  <p className="text-xs font-semibold leading-snug opacity-80">{metric.label}</p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight font-mono-tabular">{metric.value}</p>
                </article>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowFullBreakdown((prev) => !prev)}
              aria-expanded={showFullBreakdown}
              className="min-h-11 px-1 text-sm font-semibold text-accent-ink underline underline-offset-4"
            >
              {showFullBreakdown ? 'Hide calculation settings' : 'Calculation settings and subject counts'}
            </button>
            {showFullBreakdown && (
              <label className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
                <span>Class length used for time estimate:</span>
                <select
                  value={classDurationMins}
                  onChange={(e) => setClassDurationMins(parseInt(e.target.value, 10) || 55)}
                  className="h-11 px-3 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-primary cursor-pointer"
                >
                  {[30, 45, 50, 55, 60, 75, 90, 120].map((m) => (
                    <option key={m} value={m}>{m} mins / pt</option>
                  ))}
                </select>
              </label>
            )}
          </section>

          {/* SUBJECT-WISE BREAKDOWN */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-text-primary">Subject breakdown</h2>

            </div>

            {unloggedSubjectCount > 0 && (
              <button type="button" aria-expanded={showUnloggedSubjects}
                onClick={() => setShowUnloggedSubjects((prev) => !prev)}
                className="text-sm font-medium text-accent-ink underline underline-offset-4">
                {showUnloggedSubjects ? 'Hide unlogged subjects' : `Show unlogged subjects (${unloggedSubjectCount})`}
              </button>
            )}
            {visibleSubjectAnalytics.length === 0 ? (
              <div className="py-10 px-5 rounded-xl bg-surface-sunken text-center space-y-1">
                <p className="text-base font-medium text-text-primary">
                  {selectedCategories.length === 0 ? 'Select at least one category' : unloggedSubjectCount > 0 ? 'No sessions logged yet'
                    : selectedCategories.length === 1 && selectedCategories[0] === 'lab'
                    ? 'No lab subjects'
                    : selectedCategories.length === 1 && selectedCategories[0] === 'theory'
                    ? 'No theory subjects'
                    : 'No subjects tracked yet'}
                </p>
                <p className="text-sm text-text-secondary">
                  {unloggedSubjectCount > 0
                    ? 'Mark a class in the daily logger to see subject-level insights.'
                    : 'Add subjects to your weekly timetable to calculate attendance margins here.'}
                </p>
                {unloggedSubjectCount > 0 && <button type="button" onClick={() => setActiveTab('tracker')} className="btn btn-secondary mt-3">Open daily logger</button>}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleSubjectAnalytics.map((sub) => {
                  const isAlert = sub.isAlert;
                  const isWeighted = (sub.points || 1) > 1;
                  const unitLabel = sub.isLab ? 'lab' : 'class';
                  const unitLabelPlural = sub.isLab ? 'labs' : 'classes';
                  const isEditingThis = editingSubjectKey === sub.subject;

                  return (
                    <div key={sub.subject} className="p-4 sm:p-5 rounded-xl bg-surface space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[15px] font-semibold text-text-primary">{sub.subject}</span>
                            {sub.totalConductedCount > 0 && (
                              <StatusLabel tone={isAlert ? 'caution' : 'safe'}>
                                {isAlert ? 'Below target' : 'On target'}
                              </StatusLabel>
                            )}
                            {sub.isLab && (
                              <span className="text-xs px-2 py-0.5 rounded-md border border-border-subtle bg-surface text-text-secondary font-medium">
                                Lab
                              </span>
                            )}
                            {isWeighted && (
                              <span className="text-xs px-2 py-0.5 rounded-md border border-border-subtle bg-surface text-text-secondary font-mono-tabular">
                                {sub.points} pts
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-text-secondary">
                            {!sub.totalConductedCount ? 'No sessions logged yet' : isAlert
                              ? `Attend next ${sub.neededClasses} ${sub.neededClasses === 1 ? unitLabel : unitLabelPlural} to reach ${sub.target}%`
                              : `Safe: can miss up to ${sub.safeBunks} upcoming ${sub.safeBunks === 1 ? unitLabel : unitLabelPlural} (Target ${sub.target}%)`}
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                          <div className="text-left sm:text-right text-xs font-mono-tabular text-text-secondary">
                            <div>
                              {sub.totalConductedCount ? <><strong className="text-text-primary">{sub.attendedCount}</strong>/{sub.totalConductedCount} attended</> : 'No sessions logged'}
                            </div>
                            {showFullBreakdown && sub.totalConductedCount > 0 && (
                              <div>{sub.absentCount} absent • {sub.massbunkCount} bunks • {sub.cancelledCount} cancelled</div>
                            )}
                          </div>

                          <div className="text-xl font-semibold font-mono-tabular w-16 text-right text-text-primary">
                            {sub.totalConductedCount ? `${sub.percentage}%` : '—'}
                          </div>

                          <button
                            type="button"
                            onClick={() => setEditingSubjectKey(isEditingThis ? null : sub.subject)}
                            aria-expanded={isEditingThis}
                            className="min-h-11 px-3.5 rounded-xl bg-surface-sunken hover:bg-surface-hover text-sm font-medium text-text-primary cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2"
                          >
                            {isEditingThis ? 'Done' : 'Edit'}
                          </button>
                        </div>
                      </div>

                      {isEditingThis && (
                        <div className="pt-2 flex flex-wrap items-center gap-4 text-sm bg-surface-sunken px-4 py-3 rounded-xl">
                          <label className="flex items-center gap-2 text-text-secondary">
                            <span>Point weight:</span>
                            <select
                              value={sub.points || 1}
                              onChange={(e) => handleUpdateSubjectConfig(sub.subject, e.target.value, sub.isLab)}
                              className="h-9 px-2.5 rounded-lg border border-border-subtle bg-surface text-text-primary text-sm font-medium cursor-pointer"
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => (
                                <option key={p} value={p}>
                                  {p} {p === 1 ? 'pt' : 'pts'}
                                </option>
                              ))}
                            </select>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleUpdateSubjectConfig(sub.subject, sub.points, !sub.isLab)}
                            className={`h-9 px-3.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                              sub.isLab
                                ? 'bg-accent-ink text-text-on-dark'
                                : 'border border-border-subtle bg-surface text-text-primary hover:bg-surface-hover'
                            }`}
                          >
                            {sub.isLab ? 'Marked as Lab' : 'Mark as Lab'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Collapsible Archived Semesters History */}
          {archivedSemesters.length > 0 && (
            <details className="pt-4 border-t border-border-subtle">
              <summary className="min-h-[44px] inline-flex items-center gap-2 text-base font-semibold text-text-primary cursor-pointer list-none">
                <Archive size={16} className="text-text-secondary" />
                <span>Past semesters ({archivedSemesters.length})</span>
              </summary>
              <div className="mt-3 space-y-3">
                {archivedSemesters.map((arch) => (
                  <div key={arch.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-text-primary font-mono-tabular">
                        {arch.startDate} to {arch.endDate}
                      </div>
                      <div className="text-xs text-text-secondary font-mono-tabular mt-0.5">
                        {arch.percentage}% ({arch.totalAttended} / {arch.totalConducted} attended)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteArchive(arch)}
                      className="min-h-[44px] px-3.5 rounded-lg bg-accent-danger-bg hover:opacity-90 text-xs font-semibold text-accent-danger inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                      <Trash2 size={13} />
                      <span>Delete archive</span>
                    </button>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {/* CONFIRM DELETE ROUTINE / EXTRA CLASS / ARCHIVE DIALOGS */}
      <Dialog
        open={Boolean(pendingDeleteRoutine)}
        onClose={() => setPendingDeleteRoutine(null)}
        title="Remove scheduled class?"
        description="This removes the recurring slot from your weekly timetable. Existing daily attendance logs remain unchanged unless edited."
        titleId="confirm-delete-routine-title"
        maxWidth="max-w-md"
        footer={(
          <>
            <button type="button" onClick={() => setPendingDeleteRoutine(null)} className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-primary hover:bg-surface-hover cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingDeleteRoutine) {
                  handleDeleteRoutineClass(pendingDeleteRoutine.day, pendingDeleteRoutine.id);
                  setPendingDeleteRoutine(null);
                }
              }}
              className="min-h-[44px] px-4 rounded-lg bg-accent-danger text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Remove class
            </button>
          </>
        )}
      >
        <p className="text-sm text-text-secondary">
          Class: <strong className="text-text-primary">{pendingDeleteRoutine?.subject}</strong> ({pendingDeleteRoutine?.day})
        </p>
      </Dialog>

      <Dialog
        open={Boolean(pendingDeleteExtra)}
        onClose={() => setPendingDeleteExtra(null)}
        title="Remove extra class?"
        description="Deletes this one-time class entry from the selected date."
        titleId="confirm-delete-extra-title"
        maxWidth="max-w-md"
        footer={(
          <>
            <button type="button" onClick={() => setPendingDeleteExtra(null)} className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-primary hover:bg-surface-hover cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingDeleteExtra) {
                  handleDeleteExtraClass(pendingDeleteExtra.id);
                  setPendingDeleteExtra(null);
                }
              }}
              className="min-h-[44px] px-4 rounded-lg bg-accent-danger text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Delete entry
            </button>
          </>
        )}
      >
        <p className="text-sm text-text-secondary">
          Extra class: <strong className="text-text-primary">{pendingDeleteExtra?.subject}</strong>
        </p>
      </Dialog>

      <Dialog
        open={Boolean(pendingDeleteArchive)}
        onClose={() => setPendingDeleteArchive(null)}
        title="Delete archived semester?"
        description="Removes this archived semester record permanently."
        titleId="confirm-delete-archive-title"
        maxWidth="max-w-md"
        footer={(
          <>
            <button type="button" onClick={() => setPendingDeleteArchive(null)} className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-primary hover:bg-surface-hover cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingDeleteArchive) {
                  handleDeleteArchive(pendingDeleteArchive.id);
                  setPendingDeleteArchive(null);
                }
              }}
              className="min-h-[44px] px-4 rounded-lg bg-accent-danger text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Delete archive
            </button>
          </>
        )}
      >
        <p className="text-sm font-mono-tabular text-text-secondary">
          {pendingDeleteArchive?.startDate} to {pendingDeleteArchive?.endDate} ({pendingDeleteArchive?.percentage}%)
        </p>
      </Dialog>

      {/* ARCHIVE & START NEW SEMESTER MODAL */}
      <Dialog
        open={showEndSemModal}
        onClose={() => setShowEndSemModal(false)}
        title="Archive & start new semester"
        description="Moves current attendance stats into Past semesters and resets active weekly entries."
        titleId="archive-sem-title"
      >
        <div className="p-4 rounded-lg border border-border-subtle bg-canvas text-sm text-text-secondary space-y-3 leading-relaxed">
          <p>
            Copied to archive: summary ({overallStats.pct}% across {overallStats.totAttendedCount}/{overallStats.totConductedCount} sessions) and weekly timetable snapshot. Active logs reset after confirmation.
          </p>
          <button
            type="button"
            onClick={handleExportAttendanceJson}
            className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover text-xs font-medium text-text-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>Download JSON backup first</span>
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleConfirmNewSemester(); }} className="space-y-4">
          <div>
            <label htmlFor="new-sem-start-date" className="block text-sm font-medium text-text-secondary mb-1.5">
              New semester start date
            </label>
            <input
              id="new-sem-start-date"
              type="date"
              className="w-full h-11 px-3.5 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary"
              value={tempStartDateInput}
              onChange={(e) => setTempStartDateInput(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-border-subtle">
            <button
              type="button"
              className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium hover:bg-surface-hover text-text-primary cursor-pointer"
              onClick={() => setShowEndSemModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
            >
              <Archive size={15} />
              <span>Archive &amp; start new semester</span>
            </button>
          </div>
        </form>
      </Dialog>

      {/* SEMESTER SETTINGS MODAL */}
      <Dialog
        open={showStartDateModal}
        onClose={() => setShowStartDateModal(false)}
        title="Semester settings"
        description="Configure semester tracking start boundaries and rollover."
        titleId="sem-settings-title"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdateStartDateOnly} className="space-y-4">
          <div>
            <label htmlFor="sem-start-date-input" className="block text-sm font-medium text-text-secondary mb-1.5">
              Semester start date
            </label>
            <input
              id="sem-start-date-input"
              type="date"
              className="w-full h-11 px-3.5 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary"
              value={tempStartDateInput}
              onChange={(e) => setTempStartDateInput(e.target.value)}
              required
            />
            <p className="text-xs text-text-secondary mt-1">
              Attendance totals calculate from this date onward.
            </p>
          </div>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-border-subtle bg-canvas cursor-pointer text-sm text-text-primary">
            <input
              type="checkbox"
              checked={autoMarkAbsent}
              onChange={toggleAutoMarkAbsent}
              className="mt-1 w-4 h-4 cursor-pointer"
            />
            <span>
              <span className="font-medium block">Count unmarked past classes as absent</span>
              <span className="block text-xs text-text-secondary mt-0.5">
                When off, unmarked sessions do not affect your percentage.
              </span>
            </span>
          </label>

          <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setShowStartDateModal(false);
                setTempStartDateInput(formatLocalDate(new Date()));
                setShowEndSemModal(true);
              }}
              className="min-h-[44px] px-3.5 rounded-lg border border-ink bg-caution text-ink text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              End semester...
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium hover:bg-surface-hover text-text-primary cursor-pointer"
                onClick={() => setShowStartDateModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="min-h-[44px] px-5 rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer">
                Save
              </button>
            </div>
          </div>
        </form>
      </Dialog>

      {/* SHARE ROUTINE MODAL */}
      <Dialog
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share weekly timetable"
        description="Shares only your recurring class subjects, times, and rooms. Personal attendance counts stay private."
        titleId="share-routine-title"
        maxWidth="max-w-md"
        footer={(
          <button type="button" className="btn" onClick={() => setShowShareModal(false)}>Done</button>
        )}
      >
        <div className="p-5 rounded-lg border border-border-subtle bg-canvas text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-text-secondary block">
            Unique Timetable ID
          </span>
          <div className="text-3xl font-semibold text-text-primary font-mono-tabular tracking-[0.12em]">
            {activeShareCode}
          </div>
          <button
            type="button"
            onClick={handleCopyShareCode}
            className="btn btn-primary mx-auto"
          >
            {shareCopied ? <Check size={16} /> : <Copy size={16} />}
            <span>{shareCopied ? 'Copied code' : 'Copy Routine ID'}</span>
          </button>
        </div>
      </Dialog>

      {/* IMPORT SHARED ROUTINE MODAL */}
      <Dialog
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Import routine by ID"
        description="Loads a shared weekly timetable schedule into your workspace. Existing daily attendance logs remain unchanged."
        titleId="import-routine-title"
        maxWidth="max-w-md"
      >
        {importError && (
          <div role="alert" className="p-3 rounded-lg border border-ink bg-caution text-ink text-sm font-medium flex items-center gap-2">
            <AlertTriangle size={15} />
            <span>{importError}</span>
          </div>
        )}

        <form onSubmit={handleImportByCode} className="space-y-4">
          <div>
            <label htmlFor="import-routine-code" className="block text-sm font-medium text-text-secondary mb-1.5">Routine ID</label>
            <input
              id="import-routine-code"
              type="text"
              placeholder="e.g. RT-9X4K2A"
              value={importCodeInput}
              onChange={(e) => setImportCodeInput(e.target.value.toUpperCase())}
              className="w-full h-11 px-3.5 rounded-lg border border-border-subtle bg-surface text-base text-center uppercase tracking-[0.08em] font-mono-tabular text-text-primary"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
            <button type="button" className="btn" onClick={() => setShowImportModal(false)}>Cancel</button>
            <button type="submit" disabled={importLoading} className="btn btn-primary">
              {importLoading ? 'Loading...' : 'Load routine'}
            </button>
          </div>
        </form>
      </Dialog>

      {/* ADMIN / OWNER JSON ROUTINE CREATOR MODAL */}
      <Dialog
        open={showAdminJsonModal}
        onClose={() => setShowAdminJsonModal(false)}
        title="Admin JSON routine importer"
        description="Validates structured timetable JSON and creates a shareable Routine ID."
        titleId="admin-json-routine-title"
        maxWidth="max-w-2xl"
      >
        {adminJsonError && (
          <div role="alert" className="p-3 rounded-lg border border-ink bg-caution text-ink text-sm font-medium">
            {adminJsonError}
          </div>
        )}

        {adminGeneratedCode ? (
          <div className="p-5 rounded-lg border border-border-subtle bg-canvas text-center space-y-3">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-text-secondary block">
              Generated Routine ID
            </span>
            <div className="text-3xl font-semibold text-text-primary font-mono-tabular tracking-[0.12em]">
              {adminGeneratedCode}
            </div>
            <div className="flex justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined') {
                    navigator.clipboard.writeText(adminGeneratedCode);
                    setAdminCodeCopied(true);
                    setTimeout(() => setAdminCodeCopied(false), 3000);
                  }
                }}
                className="btn btn-primary"
              >
                {adminCodeCopied ? <Check size={16} /> : <Copy size={16} />}
                <span>{adminCodeCopied ? 'Copied code' : 'Copy Routine ID'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminGeneratedCode('');
                  setAdminJsonInput('');
                  setShowAdminJsonModal(false);
                }}
                className="btn"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAdminGenerateFromJson} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="admin-json-payload" className="text-sm font-medium text-text-secondary">Routine JSON payload</label>
                <button
                  type="button"
                  onClick={() => {
                    setAdminJsonInput(JSON.stringify({
                      semester_start_date: '2026-06-30',
                      routine: {
                        Monday: [
                          { subject: 'Data Structures & Algorithms', startTime24: '09:30', durationHours: 1, durationMins: 30, room: 'Lab 3' }
                        ],
                        Tuesday: [],
                        Wednesday: [],
                        Thursday: [],
                        Friday: [],
                        Saturday: [],
                        Sunday: []
                      }
                    }, null, 2));
                  }}
                  className="text-xs font-medium text-text-primary underline cursor-pointer"
                >
                  Insert example schema
                </button>
              </div>
              <textarea
                id="admin-json-payload"
                rows={9}
                placeholder="Paste valid JSON routine..."
                value={adminJsonInput}
                onChange={(e) => setAdminJsonInput(e.target.value)}
                className="w-full p-3.5 rounded-lg border border-border-subtle bg-surface text-xs font-mono-tabular text-text-primary resize-vertical"
                required
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-border-subtle">
              <button type="button" className="btn" onClick={() => setShowAdminJsonModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">
                Generate Routine ID
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

const styles = {
  container: {
    width: '100%',
    boxSizing: 'border-box'
  }
};
