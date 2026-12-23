/**
 * Profile.jsx
 * Comprehensive student identity card, verified credentials, academic settings,
 * workspace password management, and account preferences.
 */

import React, { useState, useEffect } from 'react';
import { useDatabase, getUserDesignation } from '../context/DatabaseContext';
import {
  User, Mail, Shield, CheckCircle2, Clock, LogOut, Play, BookOpen,
  Edit3, Link as LinkIcon, Phone, Building, Sparkles, Check, AlertCircle,
  KeyRound, Scale, Trash2, AlertTriangle, GraduationCap, Calendar,
  ExternalLink, MessageSquare, XCircle, Download, Smartphone, Monitor, Share2, X, MoreHorizontal, House
} from 'lucide-react';
import TermsModal from './TermsModal';

const COUNTRY_CODES = [
  { flag: '🇮🇳', name: 'India', code: '+91' },
  { flag: '🇺🇸', name: 'USA', code: '+1' },
  { flag: '🇬🇧', name: 'UK', code: '+44' },
  { flag: '🇨🇦', name: 'Canada', code: '+1' },
  { flag: '🇦🇺', name: 'Australia', code: '+61' },
  { flag: '🇦🇪', name: 'UAE', code: '+971' },
  { flag: '🇸🇬', name: 'Singapore', code: '+65' },
  { flag: '🇩🇪', name: 'Germany', code: '+49' },
  { flag: '🇫🇷', name: 'France', code: '+33' },
  { flag: '🇧🇩', name: 'Bangladesh', code: '+880' },
  { flag: '🇳🇵', name: 'Nepal', code: '+977' },
  { flag: '🇵🇰', name: 'Pakistan', code: '+92' },
  { flag: '🇱🇰', name: 'Sri Lanka', code: '+94' },
  { flag: '🇳🇬', name: 'Nigeria', code: '+234' },
  { flag: '🇰🇪', name: 'Kenya', code: '+254' },
  { flag: '🇿🇦', name: 'South Africa', code: '+27' },
  { flag: '🇸🇦', name: 'Saudi Arabia', code: '+966' },
  { flag: '🇧🇷', name: 'Brazil', code: '+55' },
  { flag: '🇯🇵', name: 'Japan', code: '+81' }
];

export default function Profile({ setCurrentView, setSelectedPlaylistId }) {
  const { currentUser, courses, subjects, setPasswordForUser, updateUserProfile, logout, deleteUserAccount, unverifyUser } = useDatabase();
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showUnverifyConfirmModal, setShowUnverifyConfirmModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);

  // PWA App Installation State
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [isAppInstalled, setIsAppInstalled] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowInstallModal(false);
        setShowUnverifyConfirmModal(false);
        setShowDeleteModal(false);
        setShowMoreMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
        setIsAppInstalled(true);
      }

      const handleBeforeInstall = (e) => {
        e.preventDefault();
        setDeferredPrompt(e);
      };

      const handleAppInstalled = () => {
        setIsAppInstalled(true);
        setDeferredPrompt(null);
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      window.addEventListener('appinstalled', handleAppInstalled);

      return () => {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
        window.removeEventListener('appinstalled', handleAppInstalled);
      };
    }
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setIsAppInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowInstallModal(true);
    }
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Edit Profile Form State
  const [name, setName] = useState(currentUser?.name || '');
  const [picture, setPicture] = useState(currentUser?.picture || '');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState(() => {
    if (currentUser?.phone) {
      return currentUser.phone.replace(/^\+\d+\s*/, '');
    }
    return '';
  });
  const [dob, setDob] = useState(currentUser?.dob || '');
  const [educationLevel, setEducationLevel] = useState(currentUser?.educationLevel || 'college');
  const [courseName, setCourseName] = useState(currentUser?.courseName || '');
  const [college, setCollege] = useState(currentUser?.college || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [joiningYear, setJoiningYear] = useState(currentUser?.joiningYear || '2023');
  const [passingYear, setPassingYear] = useState(currentUser?.passingYear || '2027');
  const [interests, setInterests] = useState(currentUser?.interests || '');
  const [verificationType, setVerificationType] = useState(currentUser?.verificationType || 'student');
  const [idCardLink, setIdCardLink] = useState(currentUser?.idCardLink || '');

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPicture(currentUser.picture || '');
      if (currentUser.phone) {
        setPhoneNumber(currentUser.phone.replace(/^\+\d+\s*/, ''));
      }
      setDob(currentUser.dob || '');
      setEducationLevel(currentUser.educationLevel || 'college');
      setCourseName(currentUser.courseName || '');
      setCollege(currentUser.college || '');
      setDepartment(currentUser.department || '');
      setJoiningYear(currentUser.joiningYear || '2023');
      setPassingYear(currentUser.passingYear || '2027');
      setInterests(currentUser.interests || '');
      setVerificationType(currentUser.verificationType || 'student');
      setIdCardLink(currentUser.idCardLink || '');
    }
  }, [currentUser]);

  // Password Management State
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');

  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Filter courses & subject playlists user has enrolled in
  const myEnrolledCourses = React.useMemo(() => {
    if (!currentUser) return [];
    const enrolledCourseIds = currentUser.enrolledCourses || [];
    const enrolledPlaylistIds = currentUser.enrolledPlaylists || [];
    const items = [];
    const seen = new Set();

    (courses || []).forEach((c) => {
      if (enrolledCourseIds.includes(c.id) && !seen.has(c.id)) {
        seen.add(c.id);
        items.push({ id: c.id, title: c.title, department: c.department || 'Course' });
      }
    });

    (subjects || []).forEach((sub) => {
      (sub.playlists || []).forEach((pl) => {
        if ((enrolledPlaylistIds.includes(pl.id) || enrolledCourseIds.includes(sub.courseId)) && !seen.has(pl.id)) {
          seen.add(pl.id);
          items.push({ id: pl.id, title: pl.title || sub.title, department: `Sem ${sub.semester || 1}` });
        }
      });
    });

    return items;
  }, [courses, subjects, currentUser]);

  if (!currentUser) return null;

  const formattedDesignation = getUserDesignation(currentUser);
  const calculatedSemesters = Math.max(1, (parseInt(passingYear, 10) - parseInt(joiningYear, 10)) * 2);

  const handleSaveProfile = async (e, isRequestingVerification = false) => {
    if (e && e.preventDefault) e.preventDefault();
    setSaveError('');
    setSaveSuccess('');

    if (isRequestingVerification && !idCardLink.trim()) {
      setSaveError('Please provide your ID card / Document Drive link to submit for verification.');
      return;
    }

    const fullPhone = phoneNumber.trim() ? `${countryCode} ${phoneNumber.trim()}` : (currentUser?.phone || '');
    const newVerifStatus = isRequestingVerification 
      ? 'pending' 
      : (currentUser.isVerified ? 'verified' : (currentUser?.verificationStatus === 'pending' ? 'pending' : 'none'));

    const res = await updateUserProfile(currentUser.id, {
      name,
      picture: picture.trim(),
      phone: fullPhone,
      dob,
      educationLevel,
      courseName,
      college,
      department,
      joiningYear,
      passingYear,
      totalSemesters: calculatedSemesters,
      interests,
      verificationType,
      idCardLink,
      verificationStatus: newVerifStatus
    });

    if (res.success) {
      setSaveSuccess(isRequestingVerification 
        ? 'Profile details and verification request submitted to admin successfully!' 
        : 'Profile details saved successfully!');
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(''), 3500);
    } else {
      setSaveError(res.error || 'Failed to save profile details.');
    }
  };

  const handleConfirmUnverify = async () => {
    if (unverifyUser) {
      await unverifyUser(currentUser.id);
    }
    setShowUnverifyConfirmModal(false);
    setIsEditing(true);
    setSaveSuccess('Account unverified. All credentials are now unlocked for editing.');
    setTimeout(() => setSaveSuccess(''), 4000);
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPassError('');
    setPassMsg('');

    if (!newPass || newPass.length < 6) {
      setPassError('Password must be at least 6 characters long.');
      return;
    }

    if (newPass !== confirmPass) {
      setPassError('Passwords do not match.');
      return;
    }

    await setPasswordForUser(currentUser.id, newPass);
    setPassMsg('Password saved! You can now log in using email/username and this password.');
    setNewPass('');
    setConfirmPass('');
    setTimeout(() => setPassMsg(''), 4000);
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      if (deleteUserAccount) {
        await deleteUserAccount(currentUser?.id);
      } else {
        await logout();
      }
      if (setCurrentView) setCurrentView('landing');
    } catch (err) {
      console.error('[Delete Account Error]', err);
    } finally {
      setDeletingAccount(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-10 animate-fade-in text-left">
      {/* Open Profile Header (No Box) */}
      <header className="profile-header pb-6 border-b border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-surface-sunken overflow-hidden shrink-0 flex items-center justify-center text-text-primary border border-border-subtle">
            {currentUser.picture ? (
              <img
                src={currentUser.picture}
                alt={currentUser.name}
                className="w-full h-full object-cover object-center"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <User size={28} />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight">
                {formattedDesignation}
              </h1>
              {currentUser.isVerified ? (
                <span className="inline-flex items-center gap-1 pill-safe px-2.5 py-0.5 rounded-full text-xs font-medium">
                  <CheckCircle2 size={13} /> {currentUser.verificationType === 'professor' ? 'Verified Professor' : currentUser.verificationType === 'creator' ? 'Verified Creator' : 'Verified Student'}
                </span>
              ) : currentUser.verificationStatus === 'rejected' ? (
                <span className="inline-flex items-center gap-1 pill-alert px-2.5 py-0.5 rounded-full text-xs font-medium">
                  <XCircle size={13} /> Verification rejected
                </span>
              ) : currentUser.verificationStatus === 'pending' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-caution text-ink border border-ink">
                  <Clock size={13} /> Verification pending
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-sunken text-text-muted">
                  Standard account
                </span>
              )}
            </div>
            <p className="text-sm text-text-secondary mt-0.5">{currentUser.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            className="min-h-[44px] px-5 rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
            onClick={() => setIsEditing(!isEditing)}
          >
            <Edit3 size={14} /> <span>{isEditing ? 'Cancel edit' : 'Edit profile'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-expanded={showMoreMenu}
              aria-haspopup="menu"
              onClick={() => setShowMoreMenu((prev) => !prev)}
              className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-primary inline-flex items-center gap-2 cursor-pointer"
            >
              <MoreHorizontal size={16} />
              <span>More options</span>
            </button>

            {showMoreMenu && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-border-subtle bg-surface p-1.5 z-30 space-y-0.5 text-left"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setCurrentView?.('landing');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-sm font-medium text-text-primary hover:bg-surface-hover flex items-center gap-2.5 cursor-pointer"
                >
                  <House size={14} />
                  <span>Landing page</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowPasswordBox(!showPasswordBox);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-sm font-medium text-text-primary hover:bg-surface-hover flex items-center gap-2.5 cursor-pointer"
                >
                  <KeyRound size={14} />
                  <span>{currentUser.password ? 'Change password' : 'Set password'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    handleInstallClick();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-sm font-medium text-text-primary hover:bg-surface-hover flex items-center gap-2.5 cursor-pointer"
                >
                  <Download size={14} />
                  <span>{isAppInstalled ? 'App installed' : 'Install app'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowTermsModal(true);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-sm font-medium text-text-primary hover:bg-surface-hover flex items-center gap-2.5 cursor-pointer"
                >
                  <Scale size={14} />
                  <span>Terms</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    logout();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-sm font-semibold text-accent-danger hover:bg-accent-danger-bg mt-1 flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <TermsModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />

      {/* PWA INSTALLATION GUIDE MODAL */}
      {showInstallModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-app-title"
          onClick={() => setShowInstallModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-surface p-6 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <div className="flex items-center gap-2.5">
                <Download size={18} className="text-text-primary" />
                <h3 id="install-app-title" className="text-base font-semibold text-text-primary">Install Learnopia App</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="divide-y divide-border-subtle text-sm text-text-secondary">
              <div className="py-3 space-y-1">
                <div className="flex items-center gap-2 font-medium text-text-primary">
                  <Smartphone size={15} />
                  <span>Android (Chrome / Edge / Brave)</span>
                </div>
                <p className="text-xs text-text-secondary">
                  Open the browser menu and select <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.
                </p>
              </div>

              <div className="py-3 space-y-1">
                <div className="flex items-center gap-2 font-medium text-text-primary">
                  <Share2 size={15} />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <p className="text-xs text-text-secondary">
                  Tap <strong>Share</strong> at the bottom of Safari and choose <strong>"Add to Home Screen"</strong>.
                </p>
              </div>

              <div className="py-3 space-y-1">
                <div className="flex items-center gap-2 font-medium text-text-primary">
                  <Monitor size={15} />
                  <span>Desktop (Windows / macOS)</span>
                </div>
                <p className="text-xs text-text-secondary">
                  Click the install icon in your address bar to launch Learnopia in its own window.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {currentUser.verificationStatus === 'rejected' && !currentUser.isVerified && (
        <div role="alert" className="p-4 rounded-lg border border-ink bg-caution text-ink text-sm font-medium flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div>
            <strong>Verification not approved:</strong> Edit your profile to upload a valid student or faculty ID card link and re-submit.
          </div>
        </div>
      )}

      {saveSuccess && (
        <div role="status" className="p-4 rounded-xl bg-surface-sunken text-text-primary text-sm flex items-center gap-2">
          <Check size={16} className="text-accent-forest" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* PASSWORD LINKING / CHANGE */}
      {showPasswordBox && (
        <form onSubmit={handleSavePassword} className="p-6 rounded-xl border border-border-subtle bg-surface space-y-4 animate-fade-in">
          <div>
            <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
              <KeyRound size={17} />
              <span>{currentUser.password ? 'Change password' : 'Set account password'}</span>
            </h2>
            <p className="text-sm text-text-secondary mt-1">
              {currentUser.password
                ? 'Update your password for email sign-in.'
                : 'Set a password so you can also sign in with email and password.'}
            </p>
          </div>

          {passError && (
            <div role="alert" className="p-3 rounded-lg border border-ink bg-caution text-ink text-sm font-semibold flex items-center gap-2">
              <AlertCircle size={15} /> {passError}
            </div>
          )}

          {passMsg && (
            <div role="status" className="p-3 rounded-lg border border-border-strong bg-canvas text-accent-forest text-sm font-medium flex items-center gap-2">
              <Check size={15} /> {passMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-new-pass" className="block text-sm font-medium text-text-secondary mb-1.5">New password</label>
              <input
                id="profile-new-pass"
                type="password"
                className="w-full h-11 px-3.5 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary"
                placeholder="At least 6 characters"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="profile-confirm-pass" className="block text-sm font-medium text-text-secondary mb-1.5">Confirm password</label>
              <input
                id="profile-confirm-pass"
                type="password"
                className="w-full h-11 px-3.5 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary"
                placeholder="Re-enter new password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button type="submit" className="min-h-[44px] px-5 rounded-full bg-accent-ink text-text-on-dark text-sm font-semibold hover:opacity-90 cursor-pointer">
              Save password
            </button>
            <button type="button" onClick={() => setShowPasswordBox(false)} className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-secondary hover:bg-surface-hover cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* PROFILE EDIT SECTION */}
      {isEditing ? (
        <form onSubmit={handleSaveProfile} className="p-6 rounded-xl border border-border-subtle bg-surface space-y-6 animate-fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
            <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
              <Edit3 size={17} />
              <span>Edit profile & academic details</span>
            </h2>
            <button type="button" onClick={() => setIsEditing(false)} className="min-h-[44px] px-4 rounded-lg border border-border-subtle text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer">
              Cancel
            </button>
          </div>

          {currentUser.isVerified && (
            <div className="p-3.5 rounded-lg border border-border-subtle bg-canvas text-sm text-text-secondary flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-accent-forest shrink-0 mt-0.5" />
              <span>
                Your verified identity fields are locked. Use the unlock option below verification status if you need to re-verify updated details.
              </span>
            </div>
          )}

          {saveError && (
            <div role="alert" className="p-3.5 rounded-lg border border-ink bg-caution text-ink text-sm font-semibold flex items-center gap-2">
              <AlertCircle size={15} /> {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Profile Picture URL */}
            <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4 pb-2">
              <div className="w-14 h-14 rounded-full overflow-hidden border border-border-subtle bg-surface flex items-center justify-center shrink-0">
                {picture.trim() ? (
                  <img
                    src={picture.trim()}
                    alt="Profile preview"
                    className="w-full h-full object-cover object-center"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <User size={22} className="text-text-muted" />
                )}
              </div>
              <div className="flex-1 space-y-1">
                <label htmlFor="profile-pic-url" className="block text-sm font-medium text-text-secondary">
                  Profile image URL <span className="text-text-muted font-normal">(optional)</span>
                </label>
                <input
                  id="profile-pic-url"
                  type="url"
                  className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary"
                  placeholder="https://example.com/avatar.jpg"
                  value={picture}
                  onChange={(e) => setPicture(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-full-name" className="block text-sm font-medium text-text-secondary mb-1.5">
                Full name {currentUser.isVerified && <span className="text-text-muted">(Locked)</span>}
              </label>
              <input
                id="profile-full-name"
                type="text"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={currentUser.isVerified}
                required
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-sm font-medium text-text-secondary mb-1.5">
                Phone number <span className="text-text-muted font-normal">(optional)</span>
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Country code"
                  className="w-32 shrink-0 h-11 px-2.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  disabled={currentUser.isVerified}
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.name + c.code} value={c.code}>
                      {c.flag} {c.code} ({c.name})
                    </option>
                  ))}
                </select>

                <input
                  id="profile-phone"
                  type="tel"
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                  placeholder="10-digit mobile number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ''))}
                  maxLength={12}
                  disabled={currentUser.isVerified}
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-dob" className="block text-sm font-medium text-text-secondary mb-1.5">
                Date of birth <span className="text-text-muted font-normal">(optional)</span>
              </label>
              <input
                id="profile-dob"
                type="date"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                disabled={currentUser.isVerified}
              />
            </div>

            <div>
              <label htmlFor="profile-edu-level" className="block text-sm font-medium text-text-secondary mb-1.5">
                Education level
              </label>
              <select
                id="profile-edu-level"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                disabled={currentUser.isVerified}
              >
                <option value="school">School Student (Class 6-10)</option>
                <option value="higher_sec">Higher Secondary (Class 11-12)</option>
                <option value="college">College / University Student</option>
                <option value="postgrad">Postgraduate / Researcher</option>
              </select>
            </div>

            <div>
              <label htmlFor="profile-course" className="block text-sm font-medium text-text-secondary mb-1.5">
                Course / stream
              </label>
              <input
                id="profile-course"
                type="text"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="e.g. B.Tech Computer Science"
                disabled={currentUser.isVerified}
              />
            </div>

            <div>
              <label htmlFor="profile-college" className="block text-sm font-medium text-text-secondary mb-1.5">
                Institution
              </label>
              <input
                id="profile-college"
                type="text"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="e.g. MAKAUT Campus"
                disabled={currentUser.isVerified}
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-text-secondary mb-1.5">
                Joining & graduation year
              </span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Joining year"
                  className="h-11 px-3 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                  value={joiningYear}
                  onChange={(e) => setJoiningYear(e.target.value)}
                  disabled={currentUser.isVerified}
                >
                  {[2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028].map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
                <select
                  aria-label="Passing year"
                  className="h-11 px-3 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                  value={passingYear}
                  onChange={(e) => setPassingYear(e.target.value)}
                  disabled={currentUser.isVerified}
                >
                  {[2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032].map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
              <span className="text-xs text-text-muted mt-1 block">
                {calculatedSemesters} semesters total
              </span>
            </div>

            <div>
              <label htmlFor="profile-interests" className="block text-sm font-medium text-text-secondary mb-1.5">
                Study interests <span className="text-text-muted font-normal">(optional)</span>
              </label>
              <input
                id="profile-interests"
                type="text"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g. Web Development, Physics, AI"
              />
            </div>
          </div>

          {/* Optional Verification Section */}
          <div className="pt-5 border-t border-border-subtle space-y-4">
            <div>
              <h3 className="text-base font-semibold text-text-primary flex items-center gap-2">
                <Shield size={16} />
                <span>Identity verification <span className="text-sm font-normal text-text-muted">(optional)</span></span>
              </h3>
              <p className="text-sm text-text-secondary mt-1">
                Verify your student, professor, or educator role for public attribution across published materials.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'student', label: 'Student (St.)' },
                { id: 'professor', label: 'Professor (Prof.)' },
                { id: 'creator', label: 'Educator (Creator.)' }
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2.5 px-3.5 h-11 rounded-xl border text-sm transition-colors ${
                    verificationType === opt.id
                      ? 'border-border-strong bg-surface font-semibold text-text-primary'
                      : 'border-border-subtle bg-transparent text-text-secondary'
                  } ${currentUser.isVerified ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <input
                    type="radio"
                    name="verifType"
                    value={opt.id}
                    checked={verificationType === opt.id}
                    onChange={() => !currentUser.isVerified && setVerificationType(opt.id)}
                    disabled={currentUser.isVerified}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label htmlFor="profile-id-link" className="block text-sm font-medium text-text-secondary mb-1.5">
                Verification document / ID link
              </label>
              <input
                id="profile-id-link"
                type="url"
                className="w-full h-11 px-3.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary disabled:opacity-60"
                placeholder="https://drive.google.com/file/d/..."
                value={idCardLink}
                onChange={(e) => setIdCardLink(e.target.value)}
                disabled={currentUser.isVerified}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle flex flex-wrap justify-end gap-2.5">
            <button type="button" className="h-10 px-4 rounded-xl text-sm font-medium text-text-secondary hover:bg-surface-hover cursor-pointer" onClick={() => setIsEditing(false)}>
              Cancel
            </button>

            {!currentUser.isVerified && (
              <button
                type="button"
                onClick={(e) => handleSaveProfile(e, false)}
                className="h-10 px-4 rounded-xl text-sm font-medium border border-border-subtle bg-surface hover:bg-surface-hover text-text-primary cursor-pointer"
              >
                Save details
              </button>
            )}

            <button
              type="button"
              onClick={(e) => handleSaveProfile(e, true)}
              className="h-10 px-5 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
            >
              <Shield size={15} />
              <span>{currentUser.isVerified ? 'Save & re-verify' : 'Save & submit verification'}</span>
            </button>
          </div>
        </form>
      ) : null}

      {/* OPEN TWO-COLUMN SPLIT (NO BOX-IN-BOX) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:divide-x divide-border-subtle">
        {/* LEFT COLUMN: Account & Academic Details */}
        <section className="lg:col-span-5 space-y-6">
          <h2 className="text-lg font-semibold text-text-primary">Academic profile</h2>

          <dl className="divide-y divide-border-subtle border-y border-border-subtle text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-text-muted flex items-center gap-2"><User size={15} /> Role</dt>
              <dd className="font-medium text-text-primary capitalize">{currentUser.role || 'Student'}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-text-muted flex items-center gap-2"><Mail size={15} /> Email</dt>
              <dd className="font-medium text-text-primary truncate">{currentUser.email}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-text-muted flex items-center gap-2"><Phone size={15} /> Phone</dt>
              <dd className="font-medium text-text-primary font-mono-tabular">{currentUser.phone || '—'}</dd>
            </div>
            {currentUser.dob && (
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-text-muted flex items-center gap-2"><Calendar size={15} /> DOB</dt>
                <dd className="font-medium text-text-primary font-mono-tabular">{currentUser.dob}</dd>
              </div>
            )}
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-text-muted flex items-center gap-2"><GraduationCap size={15} /> Program</dt>
              <dd className="font-medium text-text-primary text-right">
                {currentUser.courseName || currentUser.educationLevel?.replace('_', ' ') || 'Undergraduate'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-text-muted flex items-center gap-2"><Building size={15} /> Institution</dt>
              <dd className="font-medium text-text-primary text-right">{currentUser.college || '—'}</dd>
            </div>
            {(currentUser.joiningYear || currentUser.passingYear) && (
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-text-muted flex items-center gap-2"><Clock size={15} /> Tenure</dt>
                <dd className="font-medium text-text-primary font-mono-tabular">
                  {currentUser.joiningYear || '2023'}–{currentUser.passingYear || '2027'} ({currentUser.totalSemesters || 8} sems)
                </dd>
              </div>
            )}
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-text-muted flex items-center gap-2"><Sparkles size={15} /> Interests</dt>
              <dd className="font-medium text-text-primary text-right">{currentUser.interests || '—'}</dd>
            </div>
            {currentUser.idCardLink && (
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-text-muted flex items-center gap-2"><LinkIcon size={15} /> ID link</dt>
                <dd>
                  <a
                    href={currentUser.idCardLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-text-primary underline inline-flex items-center gap-1"
                  >
                    <span>View document</span>
                    <ExternalLink size={12} />
                  </a>
                </dd>
              </div>
            )}
          </dl>

          {/* Verification Status */}
          <div className="pt-2 space-y-2">
            <div className="text-xs font-medium text-text-muted">Verification</div>
            {currentUser.isVerified || currentUser.verificationStatus === 'verified' ? (
              <div className="space-y-2">
                <div className="text-accent-forest font-medium text-sm flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  <span>Verified {currentUser.verificationType === 'professor' ? 'Professor' : currentUser.verificationType === 'creator' ? 'Creator' : 'Student'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUnverifyConfirmModal(true)}
                  className="text-xs text-text-secondary underline hover:text-text-primary cursor-pointer"
                >
                  Unlock details for re-verification
                </button>
              </div>
            ) : currentUser.verificationStatus === 'pending' ? (
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-caution text-ink border border-ink font-semibold text-xs">
                  <Clock size={14} />
                  <span>Pending admin review</span>
                </div>
                <p className="text-xs text-text-secondary">Your submitted link is in the verification queue.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-text-secondary">
                  Optional: verify your student or faculty role to publish under your title.
                </p>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="h-9 px-3.5 rounded-xl text-sm font-medium bg-surface-sunken hover:bg-surface-hover text-text-primary cursor-pointer"
                >
                  Apply for verification
                </button>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Enrolled Courses */}
        <section className="lg:col-span-7 lg:pl-10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
              <BookOpen size={18} className="text-text-secondary" />
              <span>Enrolled courses ({myEnrolledCourses.length})</span>
            </h2>
          </div>

          {myEnrolledCourses.length === 0 ? (
            <div className="py-10 border-y border-border-subtle space-y-3">
              <p className="text-sm text-text-secondary">You have not started any courses yet.</p>
              <button
                type="button"
                onClick={() => setCurrentView('learning')}
                className="h-10 px-4 rounded-xl bg-accent-ink text-text-on-dark text-sm font-semibold cursor-pointer hover:opacity-90"
              >
                Browse courses
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border-subtle border-y border-border-subtle">
              {myEnrolledCourses.map((course) => (
                <div key={course.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-text-muted">{course.department}</div>
                    <div className="text-[15px] font-medium text-text-primary truncate">{course.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlaylistId(course.id);
                      setCurrentView('learning-player');
                    }}
                    className="h-9 px-3.5 rounded-xl bg-surface-sunken hover:bg-surface-hover text-sm font-medium text-text-primary inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Play size={12} fill="currentColor" />
                    <span>Open</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ISOLATED DANGER ZONE */}
      <section className="pt-8 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Delete account</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Permanently erase your profile, folders, and attendance records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="min-h-[44px] px-4 rounded-lg text-sm font-semibold bg-accent-danger text-white hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Trash2 size={14} />
          <span>Delete account</span>
        </button>
      </section>

      {/* UN-VERIFY CONFIRMATION MODAL */}
      {showUnverifyConfirmModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/55 flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unverify-modal-title"
          onClick={() => setShowUnverifyConfirmModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-surface p-6 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-border-subtle">
              <AlertTriangle size={20} className="text-ink shrink-0" />
              <h3 id="unverify-modal-title" className="text-base font-semibold text-text-primary">Unlock verified credentials?</h3>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed">
              Editing locked identity fields temporarily resets your verified badge to <strong>Unverified</strong> until an admin approves your updated submission.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" className="min-h-[44px] px-4 rounded-lg border border-border-subtle text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer" onClick={() => setShowUnverifyConfirmModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmUnverify}
                className="min-h-[44px] px-5 rounded-full bg-accent-ink text-text-on-dark text-sm font-semibold hover:opacity-90 cursor-pointer flex items-center gap-1.5"
              >
                <Check size={15} />
                <span>Unlock details</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT MODAL */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/55 flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-surface p-6 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-border-subtle">
              <span className="w-9 h-9 rounded-lg border border-ink bg-caution text-ink inline-flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </span>
              <h3 id="delete-account-modal-title" className="text-base font-semibold text-text-primary">Permanently delete account?</h3>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed">
              This permanently erases your profile, saved courses, workspace folders, and attendance records. This action cannot be undone.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" className="min-h-[44px] px-4 rounded-lg border border-border-subtle text-sm font-medium hover:bg-surface-hover text-text-secondary cursor-pointer" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAccount}
                disabled={deletingAccount}
                className="min-h-[44px] px-5 rounded-lg bg-accent-danger text-white text-sm font-semibold hover:opacity-90 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 size={14} />
                <span>{deletingAccount ? 'Deleting...' : 'Delete permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    width: '100%',
    boxSizing: 'border-box'
  },
  card: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left'
  },
  avatarCircle: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    background: 'var(--accent-ink)',
    color: 'var(--text-on-dark)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  infoList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginTop: '12px'
  },
  infoItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: 'var(--text-secondary)'
  },
  actionsColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  overviewBox: {
    padding: '24px'
  },
  boxTitle: {
    fontSize: '1.1rem',
    margin: '0 0 12px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  enrolledCoursesList: {
    marginTop: '12px'
  },
  emptyEnrolled: {
    padding: '20px',
    textAlign: 'center'
  },
  enrolledGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '12px'
  },
  enrolledCourseCard: {
    padding: '16px',
    borderRadius: '12px',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: '12px',
    alignItems: 'flex-start'
  },
  mobileNavSection: {
    padding: '16px',
    borderRadius: '16px',
    border: '1px solid rgba(20, 20, 19, 0.06)',
    background: 'rgba(20, 20, 19, 0.06)'
  },
  mobileNavToggle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    background: 'none',
    border: 'none',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    padding: '8px 0',
    fontFamily: 'var(--font-body)'
  },
  mobileNavMenu: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginTop: '12px',
    paddingTop: '12px',
    borderTop: '1px solid rgba(255,255,255,0.08)'
  },
  mobileNavItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '12px 16px',
    borderRadius: '12px',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    color: 'var(--text-primary)',
    fontSize: '0.88rem',
    fontWeight: 500,
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s ease',
    fontFamily: 'var(--font-body)'
  }
};
