/**
 * ResourcesView.jsx
 * University document repository and study notes library with search and folder storage.
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { getWorkspaceFolders, saveWorkspaceFolders, getPinnedSemester } from '../../utils/workspaceFolders';
import {
  Search,
  FileText,
  Download,
  Copy,
  Check,
  FolderPlus,
  GraduationCap,
  Link2,
  Lock,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

const ITEMS_PER_PAGE = 10;

export default function ResourcesView({ setCurrentView }) {
  const {
    currentUser,
    standaloneResources,
    subjects,
    globalSearchQuery,
    setGlobalSearchQuery,
    savedResourceIds,
    toggleSaveResource,
    saveUserFoldersToDb
  } = useDatabase();

  const userId = currentUser?.id || 'guest';

  const [copiedId, setCopiedId] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'saved'
  const [localSearch, setLocalSearch] = useState(globalSearchQuery || '');
  const [page, setPage] = useState(1);
  const [toastNotice, setToastNotice] = useState(null);

  // Folder assignment modal state
  const [resourceToAddToFolder, setResourceToAddToFolder] = useState(null);
  const [targetFolderId, setTargetFolderId] = useState('academic');
  const [targetSubfolderId, setTargetSubfolderId] = useState('');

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
    if (resourceToAddToFolder) {
      setUserFolders(getWorkspaceFolders(userId));
      setTargetFolderId('academic');
      setTargetSubfolderId(getPinnedSemester(userId));
    }
  }, [resourceToAddToFolder, userId]);

  const handleSelectFolder = (folderId) => {
    setTargetFolderId(folderId);
    if (folderId === 'academic') {
      setTargetSubfolderId(getPinnedSemester(userId));
    } else {
      setTargetSubfolderId('');
    }
  };

  useEffect(() => {
    if (globalSearchQuery !== undefined) {
      setLocalSearch(globalSearchQuery);
    }
  }, [globalSearchQuery]);

  useEffect(() => {
    setPage(1);
  }, [localSearch, activeTab]);

  const handleCopyLink = (res, e) => {
    if (e) e.preventDefault();
    if (!res) return;
    const linkToCopy = res.url || `${window.location.origin}/#vault-${res.id}`;
    navigator.clipboard.writeText(linkToCopy);
    setCopiedId(res.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Compile all standalone resources and subject document materials
  const allDocResources = useMemo(() => {
    const list = [];
    const seen = new Set();

    (standaloneResources || []).forEach((res) => {
      if (!res.id || seen.has(res.id)) return;
      seen.add(res.id);
      list.push({
        id: res.id,
        title: res.title,
        url: res.url,
        thumbnailUrl: res.thumbnailUrl || res.thumbnail_url || res.image_url || '',
        type: res.type || 'pdf',
        category: res.category || 'Study Guide',
        description: res.description || '',
        author: res.author || 'Educator',
        subjectTitle: (res.subjects && res.subjects[0]) || 'General Vault',
        keywords: res.keywords || ['makaut', 'notes', 'study material', 'pyq']
      });
    });

    (subjects || []).forEach((sub) => {
      (sub.materials || []).forEach((mat) => {
        const matId = mat.originalResourceId || mat.id;
        if (!matId || seen.has(matId)) return;
        seen.add(matId);
        list.push({
          id: matId,
          title: mat.title,
          url: mat.url,
          thumbnailUrl: mat.thumbnailUrl || mat.thumbnail_url || mat.image_url || '',
          type: mat.type || 'pdf',
          category: mat.sectionName || 'Subject Material',
          description: `Academic resource from ${sub.title}`,
          author: sub.title,
          subjectTitle: sub.title,
          keywords: mat.keywords || ['makaut', sub.title.toLowerCase(), mat.sectionName?.toLowerCase() || 'notes']
        });
      });
    });

    return list;
  }, [standaloneResources, subjects]);

  // Check which resources are in folders
  const isResourceInFolders = useMemo(() => {
    const map = {};
    const scan = (node) => {
      (node.items || []).forEach((item) => {
        if (item.id) map[item.id] = true;
        if (item.url) map[item.url] = true;
      });
      (node.subfolders || []).forEach(scan);
    };
    (userFolders || []).forEach(scan);
    return map;
  }, [userFolders]);

  const query = (localSearch || '').trim().toLowerCase();

  const filteredResources = useMemo(() => {
    return allDocResources.filter((res) => {
      if (activeTab === 'saved') {
        const isInFolder = !!isResourceInFolders[res.id] || !!isResourceInFolders[res.url];
        const isDBSaved = savedResourceIds?.includes(res.id);
        if (!isInFolder && !isDBSaved) return false;
      }

      if (!query) return true;
      const kw = res.keywords;
      const kwMatch = Array.isArray(kw)
        ? kw.some((k) => String(k).toLowerCase().includes(query))
        : String(kw || '').toLowerCase().includes(query);

      return (
        res.title.toLowerCase().includes(query) ||
        (res.category && res.category.toLowerCase().includes(query)) ||
        (res.author && res.author.toLowerCase().includes(query)) ||
        (res.subjectTitle && res.subjectTitle.toLowerCase().includes(query)) ||
        (res.description && res.description.toLowerCase().includes(query)) ||
        kwMatch
      );
    });
  }, [allDocResources, activeTab, savedResourceIds, isResourceInFolders, query]);

  const totalPages = Math.max(1, Math.ceil(filteredResources.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginatedResources = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredResources.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredResources, currentPage]);

  const handleOpenAddToFolder = (res) => {
    setUserFolders(getWorkspaceFolders(userId));
    setResourceToAddToFolder(res);
    setTargetFolderId('academic');
    setTargetSubfolderId(getPinnedSemester(userId));
  };

  const handleSaveToFolder = (e) => {
    e.preventDefault();
    if (!resourceToAddToFolder) return;

    const currentFolders = getWorkspaceFolders(userId);

    const newItem = {
      id: `item-${Date.now()}`,
      title: resourceToAddToFolder.title,
      url: resourceToAddToFolder.url || '#',
      type: 'document',
      author: resourceToAddToFolder.author || 'University Vault',
      count: resourceToAddToFolder.type ? resourceToAddToFolder.type.toUpperCase() : 'PDF Document',
      date: 'Added from Resources'
    };

    // For Academic, items must always reside in a semester
    const effectiveSubfolderId = (targetFolderId === 'academic' && !targetSubfolderId)
      ? getPinnedSemester(userId)
      : targetSubfolderId;

    const updated = currentFolders.map((root) => {
      if (root.id !== targetFolderId) return root;

      if (effectiveSubfolderId && root.subfolders?.length > 0) {
        return {
          ...root,
          subfolders: root.subfolders.map((sf) => {
            if (sf.id === effectiveSubfolderId) {
              return {
                ...sf,
                items: [newItem, ...(sf.items || [])]
              };
            }
            return sf;
          })
        };
      }

      return {
        ...root,
        items: [newItem, ...(root.items || [])]
      };
    });

    try {
      saveWorkspaceFolders(userId, updated);
      if (saveUserFoldersToDb && userId && userId !== 'guest') {
        saveUserFoldersToDb(userId, updated);
      }
      setUserFolders(updated);
    } catch {}

    // Also mark saved in DB if not already
    if (toggleSaveResource && !savedResourceIds?.includes(resourceToAddToFolder.id)) {
      toggleSaveResource(resourceToAddToFolder.id);
    }

    const activeRootObj = updated.find(f => f.id === targetFolderId);
    const activeSubfolderObj = effectiveSubfolderId ? activeRootObj?.subfolders?.find(sf => sf.id === effectiveSubfolderId) : null;
    const folderName = activeSubfolderObj
      ? `${activeRootObj?.title || 'Academic'} / ${activeSubfolderObj.title}`
      : (activeRootObj?.title || 'Academic');

    setToastNotice(`Saved "${resourceToAddToFolder.title}" to ${folderName}!`);
    setTimeout(() => setToastNotice(null), 3000);
    setResourceToAddToFolder(null);
  };

  const TABS = [
    { id: 'all', label: `All Vault (${allDocResources.length})` },
    { id: 'saved', label: `Saved in Folders (${savedResourceIds?.length || 0})` }
  ];

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setResourceToAddToFolder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 space-y-6 animate-fade-in">
      {toastNotice && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl border border-border-strong text-sm font-medium bg-accent-ink text-text-on-dark"
        >
          {toastNotice}
        </div>
      )}

      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-text-primary">
            Resources
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Curated PDFs, syllabus guides, and question papers shared across Learnopia.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 h-10 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-accent-ink text-text-on-dark'
                    : 'bg-surface-sunken text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Search Input */}
      <div className="relative max-w-md md:hidden">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          type="search"
          aria-label="Search documents, notes, or PDFs"
          placeholder="Search documents, notes, PDFs..."
          value={localSearch}
          onChange={(e) => {
            setLocalSearch(e.target.value);
            if (setGlobalSearchQuery) setGlobalSearchQuery(e.target.value);
          }}
          className="w-full h-11 pl-10 pr-10 rounded-full border border-border-subtle text-sm bg-surface-sunken text-text-primary focus:border-border-strong focus:outline-none"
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

      {/* Results Header */}
      <div className="flex items-center justify-between text-sm text-text-muted">
        <span className="font-mono-tabular">
          {filteredResources.length} {filteredResources.length === 1 ? 'document' : 'documents'}
        </span>
        {query && (
          <span className="inline-flex items-center gap-2 text-text-secondary">
            <span>Matching "{query}"</span>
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
          </span>
        )}
      </div>

      {/* Open Hairline-Divided Document List (Zero Outer Box) */}
      {paginatedResources.length > 0 ? (
        <div className="divide-y divide-border-subtle border-y border-border-subtle">
          {paginatedResources.map((res) => {
            const isInFolder = !!isResourceInFolders[res.id] || !!isResourceInFolders[res.url] || savedResourceIds?.includes(res.id);

            return (
              <div
                key={res.id}
                className="py-4 px-2 -mx-2 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-hover/50 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {res.thumbnailUrl ? <img src={res.thumbnailUrl} alt="" loading="lazy" className="w-16 h-12 rounded-lg object-cover shrink-0" /> : <div className="w-10 h-10 rounded-xl bg-caution flex items-center justify-center shrink-0 font-mono-tabular font-semibold text-xs text-ink">{res.type ? res.type.toUpperCase() : 'PDF'}</div>}
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-text-primary truncate">
                      {res.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted mt-0.5">
                      <span>{res.subjectTitle}</span>
                      <span>•</span>
                      <span>{res.category}</span>
                      <span>•</span>
                      <span>{res.author}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenAddToFolder(res)}
                    aria-label={isInFolder ? `${res.title} saved in folder` : `Save ${res.title} to workspace folder`}
                    className={`w-10 h-10 rounded-xl cursor-pointer transition-colors flex items-center justify-center ${
                      isInFolder
                        ? 'bg-accent-forest-bg text-accent-forest'
                        : 'hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                    }`}
                    title={isInFolder ? 'Saved in Folder' : 'Save to Workspace Folder'}
                  >
                    {isInFolder ? <Check size={16} /> : <FolderPlus size={16} />}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleCopyLink(res, e)}
                    aria-label={`Copy link for ${res.title}`}
                    className="h-10 px-3 rounded-xl hover:bg-surface-hover text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer transition-colors flex items-center gap-1.5"
                    title="Copy document URL"
                  >
                    {copiedId === res.id ? (
                      <>
                        <Check size={14} className="text-accent-forest" />
                        <span className="text-accent-forest font-semibold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span className="hidden sm:inline">Copy link</span>
                      </>
                    )}
                  </button>

                  {res.url && (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 h-10 rounded-xl text-sm font-medium bg-accent-ink text-text-on-dark flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                    >
                      <Download size={14} />
                      <span>Open</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="resource-empty">
          <span className="resource-empty__icon"><FileText size={27} /></span>
          <h2 className="text-lg font-semibold text-text-primary">
            {allDocResources.length === 0
              ? 'No documents published yet'
              : activeTab === 'saved' && !query
              ? 'No documents saved yet'
              : 'No documents match your search'}
          </h2>
          <p className="text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
            {allDocResources.length === 0
              ? 'Course PDFs, syllabus sheets, and shared notes uploaded through Studio appear here automatically.'
              : activeTab === 'saved' && !query
              ? 'Bookmark documents from the vault into your semester or docs workspace folders to keep them handy.'
              : 'Clear your search query or switch back to all documents.'}
          </p>
          {(query || activeTab !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                if (setGlobalSearchQuery) setGlobalSearchQuery('');
                setActiveTab('all');
              }}
              className="px-5 h-10 rounded-xl text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
            >
              Show all documents
            </button>
          )}
          {!query && activeTab === 'all' && allDocResources.length === 0 && (
            <button type="button" onClick={() => setCurrentView?.('learning')} className="btn btn-primary">
              Browse courses <ChevronRight size={15} />
            </button>
          )}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 text-sm">
          <span className="font-mono-tabular text-text-muted">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              aria-label="Previous page"
              className="px-3.5 h-10 rounded-xl border border-border-subtle bg-surface disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-hover font-medium flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft size={15} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              aria-label="Next page"
              className="px-3.5 h-10 rounded-xl border border-border-subtle bg-surface disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-hover font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Add Document to Study Folder Modal */}
      {resourceToAddToFolder && (
        <div
          className="fixed inset-0 z-50 bg-ink/55 flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-doc-modal-title"
          onClick={() => setResourceToAddToFolder(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-surface p-6 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <div className="flex items-center gap-2">
                <FolderPlus size={18} className="text-text-primary" />
                <h3 id="save-doc-modal-title" className="text-base font-semibold text-text-primary">Save document to folder</h3>
              </div>
              <button
                type="button"
                onClick={() => setResourceToAddToFolder(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-sunken space-y-1">
              <span className="text-xs font-medium text-text-muted">
                {resourceToAddToFolder.category}
              </span>
              <h4 className="text-sm font-semibold text-text-primary line-clamp-1">
                {resourceToAddToFolder.title}
              </h4>
              <p className="text-xs text-text-secondary truncate">
                {resourceToAddToFolder.author} • {resourceToAddToFolder.type?.toUpperCase() || 'PDF'}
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
                <label htmlFor="doc-subfolder-select" className="block text-sm font-medium text-text-secondary mb-1.5">
                  {targetFolderId === 'academic' ? 'Semester' : 'Subfolder'}
                </label>
                {(() => {
                  const activeRoot = userFolders.find(f => f.id === targetFolderId);
                  const availableSubfolders = activeRoot?.subfolders || [];
                  const pinnedSem = getPinnedSemester(userId);

                  if (targetFolderId === 'academic') {
                    return (
                      <select
                        id="doc-subfolder-select"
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
                        id="doc-subfolder-select"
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
                  onClick={() => setResourceToAddToFolder(null)}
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
    </div>
  );
}
