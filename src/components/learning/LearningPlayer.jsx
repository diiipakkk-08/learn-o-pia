/**
 * LearningPlayer.jsx
 * Distraction-free, top-aligned video lecture player with unified controls, syllabus drawer, and study dock.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  useDatabase,
  fetchYoutubePlaylistVideos,
  fetchYoutubePlaylistTitle,
  cleanCourseTitle,
  extractYoutubePlaylistId
} from '../../context/DatabaseContext';
import {
  Play,
  Check,
  ArrowLeft,
  FileText,
  Download,
  Share2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Search
} from 'lucide-react';

export default function LearningPlayer({
  playlistId,
  activeVideoIndex = 0,
  setActiveVideoIndex,
  setCurrentView,
  cinemaMode = false
}) {
  const {
    subjects,
    courses,
    updateLastPlayed
  } = useDatabase();

  const [activeRightTab, setActiveRightTab] = useState('syllabus'); // 'syllabus' | 'resources'
  const [internalVideoIndex, setInternalVideoIndex] = useState(activeVideoIndex || 0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [youtubeDescription, setYoutubeDescription] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState('');

  const currentIndex = setActiveVideoIndex !== undefined ? activeVideoIndex : internalVideoIndex;
  const updateIndex = (idx) => {
    if (setActiveVideoIndex) setActiveVideoIndex(idx);
    else setInternalVideoIndex(idx);
  };

  // Find playlist and subject metadata
  const { foundPlaylist, foundSubject } = useMemo(() => {
    let p = null;
    let s = null;

    if (playlistId) {
      // 1. Direct match in subject playlists (by playlist ID or youtubePlaylistId)
      (subjects || []).forEach((sub) => {
        (sub.playlists || []).forEach((pl) => {
          if (pl.id === playlistId || (pl.youtubePlaylistId && pl.youtubePlaylistId === playlistId)) {
            p = pl;
            s = sub;
          }
        });
      });

      // 2. Check if playlistId matches a subject directly (sub.id or sub.title)
      if (!p) {
        const sub = (subjects || []).find(
          (sub) => sub.id === playlistId || sub.title?.toLowerCase() === playlistId?.toLowerCase()
        );
        if (sub) {
          s = sub;
          if (sub.playlists && sub.playlists.length > 0) {
            p = sub.playlists[0];
          } else {
            const ytId = extractYoutubePlaylistId(
              sub.youtubePlaylistId || sub.youtube_playlist_id || sub.playlistUrl || ''
            );
            p = {
              id: `pl-${sub.id}`,
              title: sub.title,
              description: sub.description || `Comprehensive university lecture series for ${sub.title}.`,
              author: sub.author || 'Faculty Instructor',
              youtubePlaylistId: ytId,
              videos: []
            };
          }
        }
      }

      // 3. Check if playlistId matches a course in courses
      if (!p) {
        const targetCleanYt = extractYoutubePlaylistId(playlistId);
        const directCourse = (courses || []).find((cr) => {
          if (!cr) return false;
          if (cr.id === playlistId) return true;
          if (cr.youtubePlaylistId && cr.youtubePlaylistId === playlistId) return true;
          if (cr.youtube_playlist_id && cr.youtube_playlist_id === playlistId) return true;
          if (targetCleanYt) {
            const crCleanYt = extractYoutubePlaylistId(cr.youtubePlaylistId || cr.youtube_playlist_id || cr.youtubePlaylistUrl || '');
            if (crCleanYt && crCleanYt === targetCleanYt) return true;
          }
          if (cr.title && cr.title.toLowerCase() === playlistId.toLowerCase()) return true;
          return false;
        });
        if (directCourse) {
          const courseSub = (subjects || []).find((sub) => sub.courseId === directCourse.id);
          if (courseSub && courseSub.playlists && courseSub.playlists.length > 0) {
            p = courseSub.playlists[0];
            s = courseSub;
          } else {
            const ytId = extractYoutubePlaylistId(
              directCourse.youtubePlaylistId ||
              directCourse.youtube_playlist_id ||
              directCourse.playlist_url ||
              directCourse.playlistUrl ||
              directCourse.youtubePlaylistUrl ||
              playlistId ||
              ''
            );
            p = {
              id: directCourse.id,
              title: directCourse.title,
              description: directCourse.description || `Lecture series for ${directCourse.title}.`,
              author: directCourse.author || directCourse.creatorName || 'Faculty Instructor',
              youtubePlaylistId: ytId,
              videos: directCourse.videos || []
            };
            if (courseSub) s = courseSub;
          }
        }
      }

      // 4. Check if playlistId is a raw YouTube Playlist link or ID
      if (!p) {
        const rawYtId = extractYoutubePlaylistId(playlistId);
        if (rawYtId) {
          p = {
            id: `pl-${rawYtId}`,
            title: 'YouTube Lecture Series',
            description: 'Streaming syllabus lectures from linked YouTube playlist.',
            author: 'Faculty & Educators',
            youtubePlaylistId: rawYtId,
            videos: []
          };
        }
      }
    }

    // 5. Only if absolutely no match was found AND no playlistId was provided, pick first available
    if (!p && !playlistId) {
      const firstSub = (subjects || [])[0];
      if (firstSub && firstSub.playlists && firstSub.playlists.length > 0) {
        p = firstSub.playlists[0];
        s = firstSub;
      }
    }

    return { foundPlaylist: p, foundSubject: s };
  }, [playlistId, subjects, courses]);

  const playlist = foundPlaylist || {
    id: playlistId || 'pl-default',
    title: 'University Lecture Series',
    author: 'Course Instructor',
    videos: []
  };

  const [dynamicVideos, setDynamicVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [resolvedPlaylistTitle, setResolvedPlaylistTitle] = useState(null);

  const cleanYtPlaylistId = useMemo(() => {
    let yt = extractYoutubePlaylistId(playlist?.youtubePlaylistId || playlist?.youtube_playlist_id || '');
    if (yt) return yt;
    if (foundSubject?.youtubePlaylistId || foundSubject?.youtube_playlist_id) {
      yt = extractYoutubePlaylistId(foundSubject.youtubePlaylistId || foundSubject.youtube_playlist_id);
      if (yt) return yt;
    }
    if (playlist?.id) {
      yt = extractYoutubePlaylistId(playlist.id);
      if (yt) return yt;
    }
    if (playlistId) {
      yt = extractYoutubePlaylistId(playlistId);
      if (yt) return yt;
    }
    return '';
  }, [playlist, foundSubject, playlistId]);

  // If playlist title looks suspect (generic or matches a video title), fetch real playlist title
  useEffect(() => {
    let isMounted = true;
    if (cleanYtPlaylistId) {
      const raw = foundSubject?.title || playlist?.title || '';
      const isSuspect =
        !raw ||
        raw === 'University Lecture Series' ||
        raw === 'YouTube Lecture Series' ||
        /^(lecture|lec|video|day|part|ep|episode|class)\s*#?1[:\s-]/i.test(raw);

      if (isSuspect) {
        fetchYoutubePlaylistTitle(cleanYtPlaylistId).then((realTitle) => {
          if (isMounted && realTitle) {
            setResolvedPlaylistTitle(realTitle);
          }
        });
      }
    }
    return () => {
      isMounted = false;
    };
  }, [cleanYtPlaylistId, foundSubject?.title, playlist?.title]);

  const displayCourseTitle = useMemo(() => {
    // If the playlist has a known, non-generic curated title, prioritize it over video title
    const curated = playlist?.title || foundSubject?.title;
    if (curated && curated !== 'University Lecture Series' && curated !== 'YouTube Lecture Series' && !/^(lecture|lec|video|day|part|ep|episode|class)\s*#?1[:\s-]/i.test(curated)) {
      return cleanCourseTitle(curated);
    }
    if (resolvedPlaylistTitle) return cleanCourseTitle(resolvedPlaylistTitle);
    const base = curated || 'Course Lecture Series';
    return cleanCourseTitle(base);
  }, [resolvedPlaylistTitle, foundSubject, playlist]);

  // Dynamically load YouTube playlist lectures only if database videos are absent
  useEffect(() => {
    let isMounted = true;
    if (cleanYtPlaylistId && (!playlist.videos || playlist.videos.length === 0)) {
      setLoadingVideos(true);
      fetchYoutubePlaylistVideos(cleanYtPlaylistId)
        .then((fetched) => {
          if (isMounted && fetched && fetched.length > 0) {
            setDynamicVideos(fetched);
          }
        })
        .catch((err) => {
          console.warn('Error fetching playlist videos:', err);
        })
        .finally(() => {
          if (isMounted) setLoadingVideos(false);
        });
    } else {
      setDynamicVideos([]);
    }
    return () => {
      isMounted = false;
    };
  }, [cleanYtPlaylistId, playlist.videos]);

  const videos = useMemo(() => {
    // 1. If playlist already has real videos from the database, use them!
    if (playlist.videos && playlist.videos.length > 0) return playlist.videos;
    // 2. If dynamic extraction found lectures, use them!
    if (dynamicVideos && dynamicVideos.length > 0) return dynamicVideos;
    // 3. If a YouTube playlist ID is present, offer playlist stream placeholder
    if (cleanYtPlaylistId) {
      return [{ id: 'pl-stream', title: `${playlist.title}: Full Playlist Stream`, youtubeId: '' }];
    }
    // 4. Fallback based on playlist title
    return [{ id: 'v1', title: `${playlist.title}: Lecture Overview`, youtubeId: '' }];
  }, [playlist.videos, dynamicVideos, cleanYtPlaylistId, playlist.title]);

  const currentVideo = videos[currentIndex] || videos[0] || {};

  useEffect(() => {
    let cancelled = false;
    const savedDescription = String(currentVideo?.description || '').trim();
    if (savedDescription) {
      setYoutubeDescription(savedDescription);
      return () => { cancelled = true; };
    }
    setYoutubeDescription('');
    if (!currentVideo?.youtubeId) return () => { cancelled = true; };

    const videoId = currentVideo.youtubeId;
    const endpoints = [
      `https://pipedapi.kavin.rocks/streams/${videoId}`,
      `https://inv.nadeko.net/api/v1/videos/${videoId}`,
      `https://invidious.nerdvpn.de/api/v1/videos/${videoId}`
    ];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    Promise.any(endpoints.map(async (url) => {
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Video details unavailable');
      const data = await response.json();
      const description = String(data.description || data.descriptionHtml || '')
        .replace(/<br\s*\/?\s*>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim();
      if (!description) throw new Error('Video description unavailable');
      return description;
    }))
      .then((description) => { if (!cancelled) setYoutubeDescription(description); })
      .catch(() => {})
      .finally(() => clearTimeout(timer));

    return () => { cancelled = true; controller.abort(); clearTimeout(timer); };
  }, [currentVideo?.youtubeId, currentVideo?.description]);

  // Sync lastPlayed to DB/context
  useEffect(() => {
    if (playlist && currentVideo && updateLastPlayed) {
      const vidId = currentVideo.youtubeId || '';
      updateLastPlayed({
        playlistId: playlist.id,
        playlistTitle: displayCourseTitle,
        videoIndex: currentIndex,
        videoTitle: currentVideo.title || displayCourseTitle,
        youtubeId: vidId,
        thumbnail: vidId ? `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg` : '',
      });
    }
  }, [playlist.id, currentVideo?.youtubeId, currentIndex, videos.length, displayCourseTitle]);

  const youtubeVideoUrl = currentVideo?.youtubeId
    ? `https://www.youtube.com/watch?v=${currentVideo.youtubeId}${cleanYtPlaylistId ? `&list=${cleanYtPlaylistId}` : ''}`
    : cleanYtPlaylistId
    ? `https://www.youtube.com/playlist?list=${cleanYtPlaylistId}`
    : null;

  const handleShare = () => {
    const linkToCopy = youtubeVideoUrl || window.location.href;
    navigator.clipboard.writeText(linkToCopy);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div
      className="min-h-screen transition-colors duration-200 bg-canvas text-text-primary"
      data-theme={cinemaMode ? 'cinema' : 'default'}
    >
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-6 animate-fade-in">
        {/* Responsive Player Grid: Left Video Canvas / Right Open Study Dock */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* =================================================================
              LEFT COLUMN: 16:9 Video Frame & Open Metadata
          ================================================================= */}
          <div className="lg:col-span-8 space-y-5 flex flex-col">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-text-primary leading-snug">
              {currentVideo.title || displayCourseTitle}
            </h1>
            {/* 16:9 Video Frame (Strictly user-initiated: autoplay=0, rel=0) */}
            <div className="relative z-0 isolate aspect-video rounded-xl overflow-hidden bg-ink border border-border-subtle">
              {cleanYtPlaylistId ? (
                <iframe
                  src={
                    currentIndex > 0 && currentVideo?.youtubeId
                      ? `https://www.youtube-nocookie.com/embed/${currentVideo.youtubeId}?list=${cleanYtPlaylistId}&index=${currentIndex}&autoplay=0&rel=0&modestbranding=1`
                      : `https://www.youtube-nocookie.com/embed/videoseries?list=${cleanYtPlaylistId}&autoplay=0&rel=0&modestbranding=1`
                  }
                  title={currentVideo?.title || playlist.title}
                  className="w-full h-full border-none"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : currentVideo?.youtubeId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${currentVideo.youtubeId}?autoplay=0&rel=0&modestbranding=1`}
                  title={currentVideo.title}
                  className="w-full h-full border-none"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-surface-sunken select-none">
                  <Play size={36} className="text-text-muted mb-3 opacity-40" />
                  <p className="text-base font-semibold text-text-primary">No video lectures linked yet</p>
                  <p className="text-sm text-text-secondary mt-1 max-w-sm">
                    Attach a YouTube playlist URL in Studio to study lectures here.
                  </p>
                </div>
              )}
            </div>

            {/* OPEN LECTURE HEADER & CONTROLS (NO WRAPPER BOX) */}
            <div className="space-y-4">
              {/* Line 1: Position & Prev/Next */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-text-secondary min-w-0 flex-1">
                  <BookOpen size={15} className="text-text-muted shrink-0" />
                  <span className="font-medium truncate">{displayCourseTitle}</span>
                  <span className="text-text-muted shrink-0">•</span>
                  <span className="font-mono-tabular text-text-muted shrink-0">
                    {loadingVideos ? 'Loading...' : `Lecture ${currentIndex + 1} of ${videos.length}`}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => updateIndex(currentIndex - 1)}
                    aria-label="Previous Lecture"
                    className="px-3.5 min-h-[44px] rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={15} />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex >= videos.length - 1}
                    onClick={() => updateIndex(currentIndex + 1)}
                    aria-label="Next Lecture"
                    className="px-4 min-h-[44px] rounded-full bg-accent-ink text-text-on-dark hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold flex items-center gap-1 cursor-pointer transition-opacity"
                  >
                    <span>Next</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCurrentView('learning')}
                    className="px-3.5 h-10 rounded-xl bg-surface-sunken hover:bg-surface-hover text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer text-text-primary"
                  >
                    <ArrowLeft size={15} />
                    <span>All courses</span>
                  </button>

                  {youtubeVideoUrl && (
                    <a
                      href={youtubeVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 h-10 rounded-xl bg-surface-sunken hover:bg-surface-hover text-sm font-medium flex items-center gap-1.5 text-text-primary transition-colors"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                      </svg>
                      <span>Open on YouTube</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={handleShare}
                    className="px-3.5 h-10 rounded-xl bg-surface-sunken hover:bg-surface-hover text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer text-text-primary"
                  >
                    {copiedLink ? <Check size={15} className="text-accent-forest" /> : <Share2 size={15} />}
                    <span>{copiedLink ? 'Link copied' : 'Share'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDetails(!showDetails)}
                  aria-expanded={showDetails}
                  className="px-3 h-10 rounded-xl text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileText size={15} />
                  <span>{showDetails ? 'Hide description' : 'YouTube description'}</span>
                  {showDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              </div>

              {showDetails && (
                <div className="pt-3 border-t border-border-subtle space-y-2 text-sm text-text-secondary animate-fade-in">
                  <p className="leading-relaxed whitespace-pre-line">
                    {youtubeDescription || 'No description is available for this YouTube video.'}
                  </p>
                  <p className="text-xs text-text-muted">Playback starts manually in the YouTube player.</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-mono-tabular pt-1 text-text-muted">
                    <span><strong className="text-text-primary font-sans">Course:</strong> {displayCourseTitle}</span>
                    <span><strong className="text-text-primary font-sans">Instructor:</strong> {playlist.author || 'Faculty'}</span>
                    <span><strong className="text-text-primary font-sans">Playback:</strong> Manual start (youtube-nocookie)</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* =================================================================
              RIGHT COLUMN: Clean Split Dock (Syllabus + Search, Materials)
          ================================================================= */}
          <aside className="lg:col-span-4 xl:col-span-4 2xl:col-span-3 lg:border-l lg:border-border-subtle lg:pl-6 flex flex-col max-h-[520px] lg:h-[calc(100vh-140px)] lg:max-h-[820px]">
            {/* Clean Underline Tabs */}
            <div className="flex border-b border-border-subtle shrink-0">
              <button
                type="button"
                onClick={() => setActiveRightTab('syllabus')}
                className={`flex-1 h-11 text-sm font-medium text-center transition-colors border-b-2 cursor-pointer ${
                  activeRightTab === 'syllabus'
                    ? 'border-accent-ink text-text-primary'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                Syllabus ({loadingVideos ? '…' : videos.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveRightTab('resources')}
                className={`flex-1 h-11 text-sm font-medium text-center transition-colors border-b-2 cursor-pointer ${
                  activeRightTab === 'resources'
                    ? 'border-accent-ink text-text-primary'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                Materials
              </button>
            </div>

            {/* TAB 1: SYLLABUS LECTURE LIST + SEARCH */}
            {activeRightTab === 'syllabus' && (
              <>
                {videos.length > 6 && (
                  <div className="py-3 border-b border-border-subtle shrink-0">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                      <input
                        type="search"
                        aria-label="Filter syllabus lectures"
                        placeholder="Jump to lecture..."
                        value={syllabusFilter}
                        onChange={(e) => setSyllabusFilter(e.target.value)}
                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-surface-sunken text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto divide-y divide-border-subtle min-h-0">
                  {loadingVideos && videos.length <= 1 ? (
                    <div className="py-4 space-y-3 animate-pulse">
                      {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="flex items-center gap-3">
                          <div className="w-16 h-10 rounded bg-surface-sunken shrink-0" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-3.5 bg-surface-sunken rounded w-4/5" />
                            <div className="h-3 bg-surface-sunken rounded w-1/3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {videos
                    .map((vid, idx) => ({ vid, idx }))
                    .filter(({ vid, idx }) => {
                      if (!syllabusFilter.trim()) return true;
                      const q = syllabusFilter.toLowerCase();
                      return (vid.title || '').toLowerCase().includes(q) || `lecture ${idx + 1}`.includes(q);
                    })
                    .map(({ vid, idx }) => {
                      const isCurrent = idx === currentIndex;
                      const thumbUrl =
                        vid.thumbnail ||
                        (vid.youtubeId
                          ? `https://i.ytimg.com/vi/${vid.youtubeId}/mqdefault.jpg`
                          : null);

                      return (
                        <button
                          type="button"
                          key={vid.id || idx}
                          onClick={() => updateIndex(idx)}
                          className={`w-full py-3 px-2 -mx-2 rounded-xl flex items-center gap-3 cursor-pointer transition-colors text-left ${
                            isCurrent
                              ? 'bg-surface-sunken text-text-primary'
                              : 'hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          <span
                            className={`w-6 text-center shrink-0 text-xs font-mono-tabular ${
                              isCurrent ? 'font-bold text-text-primary' : 'text-text-muted'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          <div className="relative w-16 h-10 rounded-lg overflow-hidden bg-surface-sunken shrink-0">
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt=""
                                loading="lazy"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-text-muted">
                                <Play size={12} />
                              </div>
                            )}
                            {isCurrent && (
                              <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                <Play size={13} fill="#ffffff" className="text-white" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-sm leading-snug line-clamp-2 ${
                                isCurrent ? 'font-semibold text-text-primary' : 'font-normal text-text-secondary'
                              }`}
                              title={vid.title}
                            >
                              {vid.title}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                              <span className={isCurrent ? 'font-semibold text-text-primary' : ''}>
                                {isCurrent ? 'Selected' : `Lecture ${idx + 1}`}
                              </span>
                              {vid.duration && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono-tabular">{vid.duration}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </>
            )}

            {/* TAB 2: SUBJECT ATTACHED MATERIALS */}
            {activeRightTab === 'resources' && (
              <div className="flex-1 overflow-y-auto py-4 divide-y divide-border-subtle min-h-0">
                {foundSubject && foundSubject.materials && foundSubject.materials.length > 0 ? (
                  foundSubject.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-text-primary truncate">
                          {mat.title}
                        </div>
                        <div className="text-xs text-text-muted">
                          {mat.type?.toUpperCase() || 'PDF'} • {mat.section || 'General'}
                        </div>
                      </div>
                      {mat.url && (
                        <a
                          href={mat.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 h-9 rounded-lg bg-surface-sunken hover:bg-surface-hover text-xs font-medium text-text-primary shrink-0 flex items-center gap-1.5 transition-colors"
                        >
                          <Download size={13} />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="py-6 space-y-3 text-left">
                    <div className="flex items-center gap-2 text-text-primary font-medium text-sm">
                      <FileText size={16} className="text-text-secondary shrink-0" />
                      <span>No documents attached</span>
                    </div>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      This course does not have attached PDFs or lecture notes yet. Browse the shared vault for notes from students.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCurrentView('resources')}
                      className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-surface-sunken hover:bg-surface-hover font-medium text-sm text-text-primary cursor-pointer transition-colors"
                    >
                      <span>Browse Resources &rarr;</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
