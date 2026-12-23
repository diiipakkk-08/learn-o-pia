/**
 * AdminDashboard.jsx
 * Administrator command console for verifying student profiles, moderating creator privileges,
 * configuring platform banners/ads, publishing notices, and generating campus shared routines.
 */

import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { resolveCourseLectureCount } from '../../utils/courseMetadata';
import {
  Users, BookOpen, ShieldCheck, Check, Award, Shield, X,
  ExternalLink, CheckCircle2, Heart, Video, Sliders, Clock, Sparkles,
  PowerOff, Power, Eye, Calendar, Copy, Trash2, CalendarDays, BookCheck,
  AlertCircle, RefreshCw, Megaphone, Save, Link2
} from 'lucide-react';

export default function AdminDashboard() {
  const {
    currentUser,
    users,
    courses,
    subjects,
    approveCreator,
    rejectCreator,
    makeAdmin,
    toggleUserStatus,
    changeUserRole,
    adminVerifyUser,
    adSettings,
    updateAdSettings,
    createSharedRoutine,
    getAllSharedRoutines,
    deleteSharedRoutine,
    broadcastAnnouncement,
    deleteAnnouncement,
    announcements,
    openUserProfile
  } = useDatabase();
  const [activeTab, setActiveTab] = useState('verification');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  // Inspect Verification Modal State
  const [selectedInspectStudent, setSelectedInspectStudent] = useState(null);

  // Admin Routine Generator State
  const [sharedRoutinesList, setSharedRoutinesList] = useState([]);
  const [sharedRoutinesLoading, setSharedRoutinesLoading] = useState(false);
  const [routineTitle, setRoutineTitle] = useState('CSE 3rd Sem Morning Routine');
  const [routineSemesterStart, setRoutineSemesterStart] = useState('2026-06-30');
  const [routineJsonInput, setRoutineJsonInput] = useState('');
  const [routineGenCode, setRoutineGenCode] = useState('');
  const [routineGenError, setRoutineGenError] = useState('');
  const [copiedRoutineId, setCopiedRoutineId] = useState('');
  const [routineSuccessToast, setRoutineSuccessToast] = useState('');

  // Ad Settings Form State
  const [adEnabled, setAdEnabled] = useState(adSettings?.enabled !== false);
  const [adInterval, setAdInterval] = useState(adSettings?.intervalMinutes || 15);
  const [adSkipDelay, setAdSkipDelay] = useState(adSettings?.skipDelaySeconds || 10);
  const [adYoutubeUrl, setAdYoutubeUrl] = useState(adSettings?.youtubeUrl || '');
  const [adTitle, setAdTitle] = useState(adSettings?.title || "Support Learnopia's Open Education Infrastructure");
  const [adMsg, setAdMsg] = useState(adSettings?.message || "Learnopia is built by students, for students. Help us keep all engineering degree curricula, attendance tracking, and lecture sync fast, open, and free for everyone.");
  const [adUrl, setAdUrl] = useState(adSettings?.targetUrl || "https://github.com/diiipakkk-08/learn-o-pia");
  const [adSavedToast, setAdSavedToast] = useState('');

  // Announcement Broadcaster Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annAuthor, setAnnAuthor] = useState(currentUser?.name || 'Academic Admin');
  const [annResourceTitle, setAnnResourceTitle] = useState('');
  const [annResourceUrl, setAnnResourceUrl] = useState('');
  const [annToast, setAnnToast] = useState('');

  const handleBroadcastSubmit = async (e) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;

    if (broadcastAnnouncement) {
      await broadcastAnnouncement({
        title: annTitle.trim(),
        message: annMessage.trim(),
        author: annAuthor.trim() || currentUser?.name || 'Academic Admin',
        resourceTitle: annResourceTitle.trim(),
        resourceUrl: annResourceUrl.trim(),
        link: annResourceUrl.trim()
      });

      setAnnToast('📢 Announcement broadcasted! Linked resources auto-synced to Resources section.');
      setAnnTitle('');
      setAnnMessage('');
      setAnnResourceTitle('');
      setAnnResourceUrl('');
      setTimeout(() => setAnnToast(''), 4500);
    }
  };

  // Sync state when remote adSettings from Supabase changes
  useEffect(() => {
    if (adSettings) {
      setAdEnabled(adSettings.enabled !== false);
      setAdInterval(adSettings.intervalMinutes || 15);
      setAdSkipDelay(adSettings.skipDelaySeconds || 10);
      setAdYoutubeUrl(adSettings.youtubeUrl || '');
      setAdTitle(adSettings.title || "Support Learnopia's Open Education Infrastructure");
      setAdMsg(adSettings.message || "Learnopia is built by students, for students. Help us keep all engineering degree curricula, attendance tracking, and lecture sync fast, open, and free for everyone.");
      setAdUrl(adSettings.targetUrl || "https://github.com/diiipakkk-08/learn-o-pia");
    }
  }, [adSettings]);

  const handleToggleAdSystemForever = async (targetState) => {
    setAdEnabled(targetState);
    if (updateAdSettings) {
      await updateAdSettings({
        enabled: targetState,
        intervalMinutes: parseInt(adInterval, 10) || 15,
        skipDelaySeconds: parseInt(adSkipDelay, 10) || 10,
        youtubeUrl: adYoutubeUrl.trim(),
        title: adTitle.trim(),
        message: adMsg.trim(),
        targetUrl: adUrl.trim()
      });
      setAdSavedToast(targetState ? '🟢 Ad System is now ENABLED and saved to Supabase!' : '🛑 Ad System is now COMPLETELY TURNED OFF FOREVER and saved to Supabase!');
      setTimeout(() => setAdSavedToast(''), 4500);
    }
  };

  const handleSaveAds = async (e) => {
    e.preventDefault();
    if (updateAdSettings) {
      await updateAdSettings({
        enabled: adEnabled,
        intervalMinutes: parseInt(adInterval, 10) || 15,
        skipDelaySeconds: parseInt(adSkipDelay, 10) || 10,
        youtubeUrl: adYoutubeUrl.trim(),
        title: adTitle.trim(),
        message: adMsg.trim(),
        targetUrl: adUrl.trim()
      });
      setAdSavedToast('Community ad settings saved.');
      setTimeout(() => setAdSavedToast(''), 4000);
    }
  };

  const loadAllRoutines = async () => {
    if (getAllSharedRoutines) {
      setSharedRoutinesLoading(true);
      try {
        const list = await getAllSharedRoutines();
        setSharedRoutinesList(list || []);
      } catch (e) {
        console.warn('Load routines err:', e);
      } finally {
        setSharedRoutinesLoading(false);
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'routines') {
      loadAllRoutines();
    }
  }, [activeTab]);

  const handleGenerateRoutine = async (e) => {
    e.preventDefault();
    setRoutineGenError('');
    if (!routineJsonInput.trim()) return;

    try {
      let parsed;
      try {
        parsed = JSON.parse(routineJsonInput.trim());
      } catch {
        throw new Error('Invalid JSON format. Please check for proper brackets and quotation marks.');
      }

      const routineObj = parsed.routine || parsed.weeklySchedule || parsed.timetable || parsed;
      if (!routineObj || typeof routineObj !== 'object') {
        throw new Error('JSON payload must contain routine day schedules (e.g. Monday, Tuesday).');
      }

      const semDate = parsed.semester_start_date || parsed.semesterStartDate || routineSemesterStart || null;
      const title = parsed.title || routineTitle.trim() || 'Curated Class Schedule';

      const code = await createSharedRoutine(routineObj, semDate, title);
      setRoutineGenCode(code);
      setRoutineSuccessToast(`Routine generated. ID: ${code}`);
      setTimeout(() => setRoutineSuccessToast(''), 4500);
      await loadAllRoutines();
    } catch (err) {
      setRoutineGenError(err.message || 'Failed to validate routine JSON.');
    }
  };

  const handleDeleteSharedRoutine = async (code) => {
    if (deleteSharedRoutine) {
      await deleteSharedRoutine(code);
      await loadAllRoutines();
    }
  };

  const totalCourses = courses.length;
  const totalVideos = subjects.reduce((acc, s) => {
    const plVideos = s.playlists ? s.playlists.reduce((sum, pl) => sum + resolveCourseLectureCount(pl), 0) : 0;
    return acc + plVideos;
  }, 0) + courses.reduce((acc, c) => acc + resolveCourseLectureCount(c), 0);
  const totalUsers = users.length;
  const learners = users.filter(u => u.role === 'learner');
  const admins = users.filter(u => u.role === 'admin' || u.role === 'owner');
  const pendingCreators = users.filter(u => u.creatorStatus === 'pending' || (u.role === 'creator' && u.status === 'pending'));
  const pendingStudentVerifications = users.filter(u => u.verificationStatus === 'pending');

  const filteredUsers = users.filter(u => {
    if (!userSearchQuery.trim()) return true;
    const q = userSearchQuery.toLowerCase().trim();
    return (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
  });

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-8 animate-fade-in text-left">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-[30px] sm:text-[36px] font-semibold text-text-primary tracking-[-0.03em] leading-[1.12]">
          Admin operations
        </h1>
        <p className="text-sm text-text-secondary">
          Review verification queues, manage accounts, and publish campus broadcasts.
        </p>
      </header>

      <details className="admin-overview">
        <summary className="min-h-[44px] inline-flex items-center text-sm font-medium text-text-primary cursor-pointer">Workspace summary</summary>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 sm:divide-x divide-border-subtle py-4 border-y border-border-subtle">
        <div className="sm:pr-6">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Total accounts</span>
            <Users size={15} />
          </div>
          <div className="text-3xl font-semibold font-mono-tabular text-text-primary mt-1">{totalUsers}</div>
          <div className="text-xs text-text-secondary mt-1">
            {learners.length} students • {admins.length} admins
          </div>
        </div>

        <div className="sm:px-6">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Published courses</span>
            <BookOpen size={15} />
          </div>
          <div className="text-3xl font-semibold font-mono-tabular text-text-primary mt-1">{totalCourses}</div>
          <div className="text-xs text-text-secondary mt-1">
            {totalVideos} lectures indexed
          </div>
        </div>

        <div className="sm:pl-6">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Pending ID reviews</span>
            <ShieldCheck size={15} />
          </div>
          <div className="text-3xl font-semibold font-mono-tabular text-text-primary mt-1">{pendingStudentVerifications.length}</div>
          <div className="mt-1">
            {pendingStudentVerifications.length > 0 ? (
              <span className="inline-flex px-2 py-0.5 rounded-full bg-caution text-ink text-xs font-semibold">
                Accounts awaiting review
              </span>
            ) : (
              <span className="text-xs text-text-secondary">No ID reviews pending</span>
            )}
          </div>
        </div>
      </div>
      </details>

      {/* Mobile Select + Desktop Single-Level Tabs */}
      <div className="md:hidden pb-3 border-b border-border-subtle">
        <label htmlFor="admin-mobile-tab" className="sr-only">Admin section</label>
        <select
          id="admin-mobile-tab"
          value={activeTab}
          onChange={(e) => setActiveTab(e.target.value)}
          className="w-full h-11 px-3.5 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-primary"
        >
          <option value="verification">Creator queue ({pendingCreators.length})</option>
          <option value="student-verify">ID reviews ({pendingStudentVerifications.length})</option>
          <option value="directory">Users</option>
          <option value="routines">Routines ({sharedRoutinesList.length})</option>
          <option value="ads">Ad controls</option>
          <option value="announcements">Announcements ({announcements?.length || 0})</option>
        </select>
      </div>

      <div role="tablist" aria-label="Admin sections" className="hidden md:flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-border-subtle">
        {[
          { id: 'verification', label: `Creator queue (${pendingCreators.length})`, icon: <Award size={14} /> },
          { id: 'student-verify', label: `ID reviews (${pendingStudentVerifications.length})`, icon: <ShieldCheck size={14} /> },
          { id: 'directory', label: 'Users', icon: <Users size={14} /> },
          { id: 'routines', label: `Routines (${sharedRoutinesList.length})`, icon: <CalendarDays size={14} /> },
          { id: 'ads', label: 'Ad controls', icon: <Heart size={14} /> },
          { id: 'announcements', label: `Announcements (${announcements?.length || 0})`, icon: <Megaphone size={14} /> },
        ].map((tab) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 min-h-[44px] rounded-full text-sm font-medium whitespace-nowrap flex items-center gap-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === tab.id
                ? 'bg-accent-ink text-text-on-dark font-semibold'
                : 'border border-border-subtle bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Open Main Workspace */}
      <div className="w-full space-y-6">
          
          {/* TAB 1: Creator Verification Queue */}
          {activeTab === 'verification' && (
            <div style={styles.pane}>
              <h3 style={styles.paneTitle}>Creator Verification Queue</h3>
              <p style={styles.paneSub}>Authorize learner accounts requesting verified Educator status to unlock the Studio tab.</p>
              
              <div style={styles.tableWrapper}>
                {pendingCreators.length === 0 ? (
                  <div style={styles.emptyVerification}>
                    <ShieldCheck size={36} color="var(--success)" style={{ marginBottom: '8px' }} />
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Queue Clear</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>All creator registrations are active and cleared.</p>
                  </div>
                ) : (
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableRowHead}>
                        <th style={styles.th}>Name</th>
                        <th style={styles.th}>Email</th>
                        <th style={styles.th}>Status</th>
                        <th style={styles.th}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingCreators.map(creator => (
                        <tr key={creator.id} style={styles.tableRow}>
                          <td style={styles.td}>
                            <div
                              onClick={() => openUserProfile && openUserProfile(creator)}
                              className="flex items-center gap-2.5 cursor-pointer group hover:opacity-80 transition-opacity"
                              title="Click to view full applicant profile"
                            >
                              <div className="w-7 h-7 rounded-full overflow-hidden border border-border-subtle bg-subtle shrink-0 flex items-center justify-center font-bold text-xs">
                                {creator.picture ? (
                                  <img
                                    src={creator.picture}
                                    alt={creator.name}
                                    className="w-full h-full object-cover object-center"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  (creator.name || 'C').slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <strong className="group-hover:text-accent-forest group-hover:underline transition-colors">{creator.name}</strong>
                            </div>
                          </td>
                          <td style={styles.td}>{creator.email}</td>
                          <td style={styles.td}>
                            <span className="badge badge-creator" style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                              {creator.creatorStatus || creator.status}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                onClick={() => openUserProfile && openUserProfile(creator)}
                                className="btn btn-secondary"
                                style={{ padding: '6px 10px', fontSize: '0.75rem', gap: '4px' }}
                                title="Inspect creator profile"
                              >
                                <Eye size={12} /> Profile
                              </button>
                              <button 
                                onClick={() => approveCreator(creator.id)}
                                className="btn btn-primary"
                                style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '4px', background: 'var(--success)' }}
                              >
                                <Check size={12} /> Approve
                              </button>
                              <button 
                                onClick={() => rejectCreator(creator.id)}
                                className="btn btn-danger"
                                style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '4px' }}
                              >
                                <X size={12} /> Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Identity Document Verification Queue */}
          {activeTab === 'student-verify' && (
            <div style={styles.pane}>
              <h3 style={styles.paneTitle}>Identity Document Verification Queue</h3>
              <p style={styles.paneSub}>Review submitted identity cards & document Drive links. Inspect user profile data against their uploaded ID card to ensure authenticity before approving or rejecting.</p>

              <div style={styles.tableWrapper}>
                {pendingStudentVerifications.length === 0 ? (
                  <div style={styles.emptyVerification}>
                    <CheckCircle2 size={36} color="var(--success)" style={{ marginBottom: '8px' }} />
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Queue Clear</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>No identity verification requests currently awaiting review.</p>
                  </div>
                ) : (
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableRowHead}>
                        <th style={styles.th}>Applicant</th>
                        <th style={styles.th}>Type & Institution</th>
                        <th style={styles.th}>Contact</th>
                        <th style={styles.th}>Submitted ID Document</th>
                        <th style={styles.th}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingStudentVerifications.map(student => (
                        <tr key={student.id} style={styles.tableRow}>
                          <td style={styles.td}>
                            <div
                              onClick={() => openUserProfile && openUserProfile(student)}
                              className="flex items-center gap-2.5 cursor-pointer group hover:opacity-80 transition-opacity"
                              title="Click to view applicant profile"
                            >
                              <div className="w-8 h-8 rounded-full overflow-hidden border border-border-subtle bg-subtle shrink-0 flex items-center justify-center font-bold text-xs">
                                {student.picture ? (
                                  <img
                                    src={student.picture}
                                    alt={student.name}
                                    className="w-full h-full object-cover object-center"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  (student.name || 'S').slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div>
                                <strong className="group-hover:text-accent-forest group-hover:underline transition-colors block leading-tight">{student.name}</strong>
                                <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{student.email}</span>
                              </div>
                            </div>
                          </td>
                          <td style={styles.td}>
                            <span className="badge badge-learner" style={{ fontSize: '0.65rem', marginBottom: '4px', display: 'inline-block' }}>
                              {student.verificationType === 'professor' ? 'Professor' : student.verificationType === 'creator' ? 'Creator' : 'Student'}
                            </span>
                            <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-primary)' }}>{student.college || 'Institution not set'}</span>
                            <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>{student.department || ''}</span>
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>{student.phone || 'No phone'}</span>
                          </td>
                          <td style={styles.td}>
                            {student.idCardLink ? (
                              <a
                                href={student.idCardLink}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--primary)' }}
                              >
                                <ExternalLink size={13} /> View ID Link ↗
                              </a>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No link provided</span>
                            )}
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                onClick={() => openUserProfile ? openUserProfile(student) : setSelectedInspectStudent(student)}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '6px 10px', fontSize: '0.75rem', gap: '4px', color: '#38bdf8' }}
                                title="Inspect all profile details alongside ID card proof"
                              >
                                <Eye size={13} /> Inspect & Verify
                              </button>
                              <button
                                onClick={() => adminVerifyUser(student.id, 'verified')}
                                className="btn btn-primary btn-sm"
                                style={{ padding: '6px 10px', fontSize: '0.75rem', gap: '4px', background: 'var(--success)' }}
                              >
                                <Check size={12} /> Approve
                              </button>
                              <button
                                onClick={() => adminVerifyUser(student.id, 'rejected')}
                                className="btn btn-danger btn-sm"
                                style={{ padding: '6px 10px', fontSize: '0.75rem', gap: '4px' }}
                              >
                                <X size={12} /> Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* INSPECT PROFILE & ID PROOF MODAL */}
              {selectedInspectStudent && (
                <div
                  role="dialog"
                  aria-modal="true"
                  className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center p-4 sm:p-8 overflow-y-auto animate-fade-in"
                  onClick={() => setSelectedInspectStudent(null)}
                >
                  <div
                    className="modal-card w-full max-w-2xl p-6 sm:p-7 text-left max-h-[90vh] overflow-y-auto my-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-border-subtle">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-surface-sunken flex items-center justify-center text-accent-forest shrink-0">
                          <ShieldCheck size={20} />
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-text-primary m-0">Identity verification review</h3>
                          <span className="text-xs text-text-secondary">Compare submitted details against institutional document link</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedInspectStudent(null)}
                        aria-label="Close verification review"
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover cursor-pointer"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {/* Inspection Content Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                      
                      {/* Left Column: Academic & Personal Data */}
                      <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
                        <h4 style={{ fontSize: '0.85rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <BookOpen size={14} /> Profile Credentials
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Full Legal Name</span>
                            <strong style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.name || 'Not provided'}</strong>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Account Email</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.email}</span>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Contact Number</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.phone || 'No phone number'}</span>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Date of Birth</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.dob || 'Not specified'}</span>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Education Level</span>
                            <span style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{selectedInspectStudent.educationLevel || 'College / University'}</span>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Course / Stream</span>
                            <strong style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.courseName || 'Not specified'}</strong>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>College / University Name</span>
                            <strong style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.college || 'Institution not specified'}</strong>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Department / Branch</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.department || 'Not specified'}</span>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Joining Year</span>
                              <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.joiningYear || 'N/A'}</span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Passing Year</span>
                              <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.passingYear || 'N/A'}</span>
                            </div>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Total Curriculum Semesters</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.totalSemesters || 8} Semesters</span>
                          </div>

                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Target Exam / Interests</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedInspectStudent.interests || 'None specified'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: ID Card Proof & Verification Guideline */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        
                        <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
                          <h4 style={{ fontSize: '0.85rem', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Shield size={14} /> Verification Request Details
                          </h4>

                          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Requested Verification Role</span>
                              <span className="badge badge-learner" style={{ fontSize: '0.75rem', marginTop: 4, display: 'inline-block' }}>
                                {selectedInspectStudent.verificationType === 'professor' ? 'Professor / Faculty' : selectedInspectStudent.verificationType === 'creator' ? 'Creator' : 'Verified student'}
                              </span>
                            </div>

                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', marginBottom: 4 }}>Submitted ID Card / Document Link</span>
                              {selectedInspectStudent.idCardLink ? (
                                <a
                                  href={selectedInspectStudent.idCardLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn btn-primary"
                                  style={{ padding: '8px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6, width: '100%', justifyContent: 'center' }}
                                >
                                  <ExternalLink size={14} /> Open ID Card Link in New Tab ↗
                                </a>
                              ) : (
                                <div style={{ padding: '10px', background: 'var(--color-caution)', border: '1px solid var(--color-ink)', borderRadius: '8px', color: 'var(--color-ink)', fontSize: '0.78rem', fontWeight: 600 }}>
                                  No document link provided by the user.
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ padding: '14px', background: 'rgba(20, 20, 19, 0.06)', borderRadius: '14px', border: '1px solid rgba(20, 20, 19, 0.06)', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 4 }}>Verification guide</strong>
                          Check that the student's Full Name, College Name, and Course Match what is displayed on their institutional identity card or grade card document.
                        </div>

                      </div>
                    </div>

                    {/* Modal Decision Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedInspectStudent(null)}
                        className="btn btn-secondary"
                        style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                      >
                        Cancel
                      </button>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminVerifyUser(selectedInspectStudent.id, 'rejected');
                            setSelectedInspectStudent(null);
                          }}
                          className="btn btn-danger"
                          style={{ padding: '8px 16px', fontSize: '0.85rem', gap: 6 }}
                        >
                          <X size={15} /> Reject Verification
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            await adminVerifyUser(selectedInspectStudent.id, 'verified');
                            setSelectedInspectStudent(null);
                          }}
                          className="btn btn-primary"
                          style={{ padding: '8px 18px', fontSize: '0.85rem', gap: 6, background: 'var(--success)' }}
                        >
                          <Check size={15} /> Approve & Verify Student
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 3: User Directories */}
          {activeTab === 'directory' && (
            <div style={styles.pane}>
              <h3 style={styles.paneTitle}>User Directories</h3>
              <p style={styles.paneSub}>Promote accounts, toggle verification, suspend/activate users, and monitor directory.</p>
              
              {/* Search Box */}
              <div style={{ marginBottom: '16px', maxWidth: '340px' }}>
                <input 
                  type="text" 
                  placeholder="Search users by name or email..." 
                  value={userSearchQuery} 
                  onChange={(e) => setUserSearchQuery(e.target.value)} 
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                />
              </div>

              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableRowHead}>
                      <th style={styles.th}>Full Name</th>
                      <th style={styles.th}>Email Address</th>
                      <th style={styles.th}>Role</th>
                      <th style={styles.th}>Verified Status</th>
                      <th style={styles.th}>Operations</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map(user => (
                      <tr key={user.id} style={styles.tableRow}>
                        <td style={styles.td}>
                          <div
                            onClick={() => openUserProfile && openUserProfile(user)}
                            className="flex items-center gap-2.5 cursor-pointer group hover:opacity-80 transition-opacity"
                            title="Click to view full user profile details"
                          >
                            <div className="w-8 h-8 rounded-full overflow-hidden border border-border-subtle bg-subtle shrink-0 flex items-center justify-center font-bold text-xs">
                              {user.picture ? (
                                <img
                                  src={user.picture}
                                  alt={user.name}
                                  className="w-full h-full object-cover object-center"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                (user.name || 'U').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <strong className="group-hover:text-accent-forest group-hover:underline transition-colors block leading-tight">
                                {user.name}
                              </strong>
                              <span className="text-[11px] font-mono-tabular text-text-muted">
                                {user.username || `@${(user.name || 'user').toLowerCase().replace(/\s+/g, '')}`}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td style={styles.td}>{user.email}</td>
                        <td style={styles.td}>
                          <span className={`badge badge-${user.role}`} style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                            {user.role}
                          </span>
                        </td>
                        <td style={styles.td}>
                          {user.isVerified ? (
                            <span className="text-accent-forest font-semibold text-xs inline-flex items-center gap-1"><Check size={13} /> Verified</span>
                          ) : (
                            <button
                              onClick={() => adminVerifyUser(user.id, 'verified')}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                            >
                              Verify Account
                            </button>
                          )}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => openUserProfile && openUserProfile(user)}
                              className="btn btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Inspect complete profile details"
                            >
                              <Eye size={12} /> Profile
                            </button>
                            {user.role !== 'admin' && user.role !== 'owner' && (
                              <button 
                                onClick={() => makeAdmin(user.id)}
                                className="btn btn-secondary"
                                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              >
                                Promote Admin
                              </button>
                            )}

                            {user.role === 'admin' && currentUser?.role === 'owner' && (
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <button 
                                  onClick={() => changeUserRole(user.id, 'learner')}
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 10px', fontSize: '0.75rem', color: 'var(--color-ink)', background: 'var(--color-caution)', borderColor: 'var(--color-ink)' }}
                                  title="Demote Admin to Learner role"
                                >
                                  Demote to Learner
                                </button>
                                <button 
                                  onClick={() => changeUserRole(user.id, 'creator')}
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 10px', fontSize: '0.75rem', color: 'var(--color-ink)', borderColor: 'var(--border-subtle)' }}
                                  title="Demote Admin to Creator role"
                                >
                                  Demote to Creator
                                </button>
                              </div>
                            )}

                            {user.role !== 'owner' && (
                              <button 
                                onClick={() => toggleUserStatus(user.id)}
                                className={`btn ${user.status === 'suspended' ? 'btn-primary' : 'btn-danger'}`}
                                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              >
                                {user.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Curriculum Routine Generator & Shared Codes */}
          {activeTab === 'routines' && (
            <div style={styles.pane} className="animate-fade-in">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div>
                  <h3 style={styles.paneTitle}>Curriculum Routine Generator & Shared Codes</h3>
                  <p style={styles.paneSub}>
                    Generate official class routines and timetable templates for batches and students. Generates a unique 6-character Routine ID and JSON that students can import with 1 click — completely isolated from your personal attendance logger.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadAllRoutines}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '6px 12px', fontSize: '0.78rem', gap: 6 }}
                >
                  <RefreshCw size={13} className={sharedRoutinesLoading ? 'animate-spin' : ''} /> Refresh Routines
                </button>
              </div>

              {routineSuccessToast && (
                <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--accent-forest)', marginBottom: '16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={18} /> {routineSuccessToast}
                </div>
              )}

              {routineGenError && (
                <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--color-caution)', border: '1px solid var(--color-ink)', color: 'var(--color-ink)', fontWeight: 600, marginBottom: '16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={18} /> {routineGenError}
                </div>
              )}

              {/* TWO COLUMN WORKSPACE */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                
                {/* COLUMN 1: Routine Generator Form */}
                <div style={{ padding: '20px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                  <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CalendarDays size={18} color="var(--primary)" /> Generate New Routine ID
                  </h4>

                  <form onSubmit={handleGenerateRoutine} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Routine Title / Batch Identifier</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. MAKAUT CSE 4th Sem (Sec A)"
                        value={routineTitle}
                        onChange={e => setRoutineTitle(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Semester Official Start Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={routineSemesterStart}
                        onChange={e => setRoutineSemesterStart(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <label className="form-label" style={{ fontSize: '0.78rem', margin: 0 }}>Timetable Schedule JSON</label>
                        <button
                          type="button"
                          onClick={() => {
                            setRoutineJsonInput(JSON.stringify({
                              Monday: [
                                { subject: "Data Structures & Algorithms", startTime24: "09:30", durationHours: 1, durationMins: 30, room: "Lab 3" },
                                { subject: "Database Management Systems", startTime24: "11:15", durationHours: 1, durationMins: 0, room: "Room 402" }
                              ],
                              Tuesday: [
                                { subject: "Computer Organization & Architecture", startTime24: "10:00", durationHours: 1, durationMins: 0, room: "Room 201" },
                                { subject: "Formal Language & Automata Theory", startTime24: "11:15", durationHours: 1, durationMins: 0, room: "Room 201" }
                              ],
                              Wednesday: [
                                { subject: "Discrete Mathematics", startTime24: "09:00", durationHours: 1, durationMins: 30, room: "Room 105" },
                                { subject: "Object Oriented Programming (Java)", startTime24: "11:00", durationHours: 1, durationMins: 30, room: "Software Lab 2" }
                              ],
                              Thursday: [
                                { subject: "Operating Systems", startTime24: "10:30", durationHours: 1, durationMins: 30, room: "Room 304" },
                                { subject: "Design & Analysis of Algorithms", startTime24: "13:00", durationHours: 2, durationMins: 0, room: "Room 304" }
                              ],
                              Friday: [
                                { subject: "Software Engineering", startTime24: "10:00", durationHours: 1, durationMins: 0, room: "Room 302" },
                                { subject: "Web Development Lab", startTime24: "14:00", durationHours: 2, durationMins: 0, room: "Web Lab 1" }
                              ],
                              Saturday: [],
                              Sunday: []
                            }, null, 2));
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.7rem', padding: '2px 8px', color: 'var(--primary)' }}
                        >
                          Fill Sample Timetable
                        </button>
                      </div>
                      <textarea
                        className="form-input"
                        rows={10}
                        placeholder="Paste weekly routine JSON..."
                        value={routineJsonInput}
                        onChange={e => setRoutineJsonInput(e.target.value)}
                        style={{ fontFamily: 'monospace', fontSize: '0.75rem', resize: 'vertical' }}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ padding: '10px 18px', fontSize: '0.88rem', gap: 6 }}
                    >
                      <Sparkles size={16} /> Validate & Generate Routine ID
                    </button>
                  </form>

                  {/* GENERATED ID DISPLAY BOX */}
                  {routineGenCode && (
                    <div style={{ marginTop: '16px', padding: '18px', background: 'var(--bg-canvas)', border: '1px solid var(--border-strong)', borderRadius: '10px', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent-forest)', fontWeight: 700 }}>
                        Shareable Routine ID
                      </span>
                      <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.12em', margin: '6px 0', fontVariantNumeric: 'tabular-nums' }}>
                        {routineGenCode}
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 12 }}>
                        Students can enter this ID under Attendance Tracker ➔ Weekly Routine ➔ Import Classmate's Routine.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(routineGenCode);
                          setCopiedRoutineId(routineGenCode);
                          setTimeout(() => setCopiedRoutineId(''), 3000);
                        }}
                        className="btn btn-primary btn-sm"
                        style={{ padding: '6px 14px', fontSize: '0.8rem', gap: 6, margin: '0 auto' }}
                      >
                        {copiedRoutineId === routineGenCode ? <Check size={14} /> : <Copy size={14} />}
                        {copiedRoutineId === routineGenCode ? 'Copied ID!' : 'Copy Routine ID'}
                      </button>
                    </div>
                  )}
                </div>

                {/* COLUMN 2: Active Shared Routines Database */}
                <div style={{ padding: '20px', background: 'var(--bg-surface)', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <BookCheck size={18} color="#38bdf8" /> Published Routines ({sharedRoutinesList.length})
                    </h4>
                  </div>

                  {sharedRoutinesList.length === 0 ? (
                    <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <Calendar size={32} style={{ marginBottom: 8, opacity: 0.5 }} />
                      <p style={{ fontSize: '0.82rem', margin: 0 }}>No shared routines published yet.</p>
                      <p style={{ fontSize: '0.75rem', marginTop: 4 }}>Generate one using the form on the left!</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '480px', overflowY: 'auto' }}>
                      {sharedRoutinesList.map(item => (
                        <div
                          key={item.share_code || item.id}
                          style={{
                            padding: '14px',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px'
                          }}
                        >
                          <div>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem', display: 'block' }}>
                              {item.title || 'Curated Routine'}
                            </strong>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                              <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 800, background: 'rgba(20, 20, 19, 0.06)', padding: '2px 8px', borderRadius: '6px' }}>
                                {item.share_code}
                              </span>
                              {item.semester_start_date && (
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                  Starts: {item.semester_start_date}
                                </span>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.share_code);
                                setCopiedRoutineId(item.share_code);
                                setTimeout(() => setCopiedRoutineId(''), 3000);
                              }}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '6px 10px', fontSize: '0.75rem', gap: 4 }}
                              title="Copy Routine Code"
                            >
                              {copiedRoutineId === item.share_code ? <Check size={13} /> : <Copy size={13} />}
                              {copiedRoutineId === item.share_code ? 'Copied' : 'Copy'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteSharedRoutine(item.share_code)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '6px 10px', fontSize: '0.75rem', color: 'var(--color-ink)', borderColor: 'var(--color-ink)', background: 'var(--color-caution)' }}
                              title="Delete Routine"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* TAB 5: Community Ads & Pop-up Configuration */}
          {activeTab === 'ads' && (
            <div style={styles.pane} className="animate-fade-in">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div>
                  <h3 style={styles.paneTitle}>Community Support Ads & Pop-up Controls</h3>
                  <p style={styles.paneSub}>
                    Configure the support banner countdown bar, interval frequency, 10-second skip delay, video ads (YouTube URL), and global on/off state.
                  </p>
                </div>
              </div>

              {adSavedToast && (
                <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--accent-forest)', marginBottom: '16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8 }} className="animate-fade-in">
                  <CheckCircle2 size={18} /> {adSavedToast}
                </div>
              )}

              {/* MASTER CONTROL CARD */}
              <div style={{
                padding: '20px',
                background: adEnabled ? 'var(--bg-surface)' : 'var(--color-caution)',
                borderRadius: '12px',
                border: adEnabled ? '1px solid var(--border-strong)' : '1px solid var(--color-ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                marginBottom: '20px'
              }}>
                <div style={{ maxWidth: '560px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <div style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: adEnabled ? 'var(--accent-forest)' : 'var(--color-ink)'
                    }} />
                    <strong style={{ fontSize: '1rem', color: adEnabled ? 'var(--text-primary)' : 'var(--color-ink)' }}>
                      {adEnabled ? 'Support bar is active' : 'Support bar & modals are disabled'}
                    </strong>
                  </div>
                  <span style={{ fontSize: '0.84rem', color: adEnabled ? 'var(--text-secondary)' : 'var(--color-ink)', display: 'block', lineHeight: 1.4 }}>
                    {adEnabled
                      ? 'When active, signed-in students see optional support prompts. Disable below to silence all support banners.'
                      : 'All support countdown bars and sponsor modals are disabled across the workspace.'}
                  </span>
                </div>

                <div>
                  {adEnabled ? (
                    <button
                      type="button"
                      onClick={() => handleToggleAdSystemForever(false)}
                      className="btn"
                      style={{
                        background: 'var(--color-caution)',
                        border: '1px solid var(--color-ink)',
                        color: 'var(--color-ink)',
                        padding: '10px 20px',
                        fontWeight: 600,
                        fontSize: '0.86rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                        borderRadius: '8px'
                      }}
                      title="Disable community support prompts"
                    >
                      <PowerOff size={16} /> Disable Support Prompts
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleAdSystemForever(true)}
                      className="btn btn-primary"
                      style={{
                        padding: '10px 20px',
                        fontWeight: 600,
                        fontSize: '0.86rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer'
                      }}
                      title="Enable community support prompts"
                    >
                      <Power size={16} /> Enable Support Prompts
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveAds} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* Interval & Skip Controls */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                  <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} color="var(--primary)" /> Ad Frequency Interval (Minutes)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="180"
                      className="form-input"
                      value={adInterval}
                      onChange={e => setAdInterval(e.target.value)}
                      style={{ marginTop: '8px' }}
                      required
                    />
                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                      {[5, 15, 30, 60].map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setAdInterval(m)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sliders size={14} color="var(--primary)" /> Skip Button Delay (Seconds)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      className="form-input"
                      value={adSkipDelay}
                      onChange={e => setAdSkipDelay(e.target.value)}
                      style={{ marginTop: '8px' }}
                      required
                    />
                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                      {[5, 10, 15, 20].map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setAdSkipDelay(s)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                        >
                          {s}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Video Ad YouTube Link */}
                <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Video size={14} color="var(--primary)" /> YouTube Video Ad / Sponsor Link (Optional)
                  </label>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 8px 0' }}>
                    If provided, this video will autoplay in the ad modal when it triggers (background learning videos pause automatically).
                  </p>
                  <input
                    type="url"
                    className="form-input"
                    placeholder="e.g. https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                    value={adYoutubeUrl}
                    onChange={e => setAdYoutubeUrl(e.target.value)}
                  />
                </div>

                {/* Pop-up Text & Target URL */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem' }}>Ad Pop-up Headline / Title</label>
                    <input
                      type="text"
                      className="form-input"
                      value={adTitle}
                      onChange={e => setAdTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem' }}>Ad Message Body</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={adMsg}
                      onChange={e => setAdMsg(e.target.value)}
                      style={{ resize: 'vertical' }}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem' }}>Support / Donation / External URL</label>
                    <input
                      type="url"
                      className="form-input"
                      value={adUrl}
                      onChange={e => setAdUrl(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{
                      padding: '10px 20px',
                      fontSize: '0.88rem'
                    }}
                  >
                    <Save size={16} /> Save &amp; Broadcast Ad Settings
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 6: Announcements & Resource Broadcaster */}
          {activeTab === 'announcements' && (
            <div style={styles.pane}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
                <div>
                  <h3 style={styles.paneTitle}>Announcements & Resource Broadcaster</h3>
                  <p style={styles.paneSub}>
                    Broadcast platform notifications to the Header Bell Icon. Linking a resource link automatically appends it into the Resources section.
                  </p>
                </div>
              </div>

              {annToast && (
                <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--accent-forest)', marginBottom: '16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8 }} className="animate-fade-in">
                  <CheckCircle2 size={18} /> {annToast}
                </div>
              )}

              {/* BROADCAST FORM */}
              <form onSubmit={handleBroadcastSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '20px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)', marginBottom: '24px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Megaphone size={16} color="var(--primary)" /> Send Broadcast Announcement
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Announcement Headline / Title *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Mid-term Exam Schedule & Revision Notes Released"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Author / Sender Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Admin Team, Academic Dean, or Your Name"
                      value={annAuthor}
                      onChange={(e) => setAnnAuthor(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Announcement Message *</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    placeholder="Provide details about the update, event, or release..."
                    value={annMessage}
                    onChange={(e) => setAnnMessage(e.target.value)}
                    style={{ resize: 'vertical' }}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Attach Resource Title (Optional)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Physics Formula Sheet PDF"
                      value={annResourceTitle}
                      onChange={(e) => setAnnResourceTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Attach Resource Link / URL (Optional)</label>
                    <input
                      type="url"
                      className="form-input"
                      placeholder="e.g. https://example.com/physics-notes.pdf"
                      value={annResourceUrl}
                      onChange={(e) => setAnnResourceUrl(e.target.value)}
                    />
                  </div>
                </div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
                  Attaching a link will automatically publish a new entry into the <strong>Resources</strong> section for all learners.
                </p>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: '0.85rem', gap: '6px' }}>
                    <Megaphone size={14} /> Send Broadcast
                  </button>
                </div>
              </form>

              {/* RECENT BROADCAST HISTORY */}
              <div>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 700 }}>
                  Recent Broadcast Notifications ({announcements?.length || 0})
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(!announcements || announcements.length === 0) ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No announcements sent yet.</p>
                  ) : (
                    announcements.map((ann) => (
                      <div key={ann.id} style={{ padding: '14px 16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>{ann.title}</strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {new Date(ann.createdAt).toLocaleDateString()}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete broadcast announcement "${ann.title}"?`)) {
                                  deleteAnnouncement(ann.id);
                                }
                              }}
                              className="p-1 rounded text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                              title="Delete Announcement"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                          Posted by: <strong>{ann.author || ann.createdBy || 'Campus Admin'}</strong>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                          {ann.message}
                        </p>
                        {(ann.resourceUrl || ann.link) && (
                          <div style={{ marginTop: '6px' }}>
                            <a
                              href={ann.resourceUrl || ann.link}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '0.75rem',
                                color: 'var(--accent-forest)',
                                background: 'var(--bg-canvas)',
                                border: '1px solid var(--border-subtle)',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                textDecoration: 'none',
                                fontWeight: 600
                              }}
                            >
                              <Link2 size={14} className="inline mr-1" /> Open Attached Resource ({ann.resourceTitle || 'External Link'}) &rarr;
                            </a>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    width: '100%'
  },
  statCard: {
    padding: '20px',
    textAlign: 'left'
  },
  statHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: 600
  },
  statVal: {
    fontSize: '2rem',
    fontWeight: 700,
    color: 'var(--text-primary)',
    margin: '8px 0'
  },
  statFooter: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)'
  },
  sidebarPanel: {
    padding: '16px',
    textAlign: 'left'
  },
  sidebarTitle: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    margin: '0 0 12px 0'
  },
  sideTabs: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  sideTab: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '8px',
    border: 'none',
    borderLeft: '3px solid transparent',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: 500,
    fontFamily: 'var(--font-heading)',
    textAlign: 'left',
    transition: 'all 0.15s ease'
  },
  contentWorkspace: {
    padding: '24px',
    textAlign: 'left'
  },
  pane: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  paneTitle: {
    fontSize: '1.15rem',
    fontWeight: 600,
    margin: 0,
    color: 'var(--text-primary)'
  },
  paneSub: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    margin: '0 0 16px 0'
  },
  tableWrapper: {
    overflowX: 'auto',
    width: '100%'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  tableRowHead: {
    borderBottom: '1px solid var(--border-subtle)'
  },
  th: {
    padding: '10px 12px',
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    fontWeight: 600
  },
  tableRow: {
    borderBottom: '1px solid var(--border-subtle)'
  },
  td: {
    padding: '12px',
    fontSize: '0.88rem',
    color: 'var(--text-primary)'
  },
  emptyVerification: {
    padding: '40px 20px',
    textAlign: 'center'
  }
};
