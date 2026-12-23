"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Folder,
  FolderPlus,
  FileText,
  Plus,
  ArrowLeft,
  Pencil,
  Trash2,
  Search,
  X,
} from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  createNoteFolder,
  renameNoteFolder,
  deleteNoteFolder,
  createNote,
  deleteNote,
} from "@/features/notes/actions";
import { DocEditor } from "@/features/notes/components/doc-editor";
import type { NoteFolderItem, NoteItem } from "@/features/notes/types";

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function stripTagsPreview(content: string): string {
  return (content || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function NotesView({
  workspaceId,
  folders,
  notes: initialNotes,
}: {
  workspaceId: number;
  folders: NoteFolderItem[];
  notes: NoteItem[];
}) {
  const [noteList, setNoteList] = useState<NoteItem[]>(initialNotes);
  const [activeFolderId, setActiveFolderId] = useState<number | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<number | null>(null);
  const [editorInitialMode, setEditorInitialMode] = useState<"read" | "edit">(
    "read"
  );
  const [editorDirty, setEditorDirty] = useState(false);
  const [showDocsPanel, setShowDocsPanel] = useState(true);
  const [search, setSearch] = useState("");
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<NoteFolderItem | null>(
    null
  );
  const [deletingFolder, setDeletingFolder] = useState<NoteFolderItem | null>(
    null
  );
  const [deletingNote, setDeletingNote] = useState<NoteItem | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) ?? null,
    [folders, activeFolderId]
  );

  const filteredFolders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => f.name.toLowerCase().includes(q));
  }, [folders, search]);

  const folderNotes = useMemo(() => {
    if (!activeFolder) return [];
    const q = search.trim().toLowerCase();
    return noteList.filter((n) => {
      if (n.folderId !== activeFolder.id) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        stripTagsPreview(n.content).toLowerCase().includes(q)
      );
    });
  }, [noteList, activeFolder, search]);

  const activeNote = useMemo(() => {
    if (!activeFolder) return null;
    if (activeNoteId !== null) {
      const found = noteList.find(
        (n) => n.id === activeNoteId && n.folderId === activeFolder.id
      );
      if (found) return found;
    }
    return noteList.find((n) => n.folderId === activeFolder.id) ?? null;
  }, [noteList, activeFolder, activeNoteId]);

  const confirmDiscardIfDirty = (): boolean => {
    if (!editorDirty) return true;
    return window.confirm(
      "You have unsaved changes in this document. Switch without saving?"
    );
  };

  const handleOpenFolder = (folderId: number) => {
    setSearch("");
    setActiveFolderId(folderId);
    const first = noteList.find((n) => n.folderId === folderId) ?? null;
    setActiveNoteId(first ? first.id : null);
    setEditorInitialMode("read");
    setEditorDirty(false);
    setShowDocsPanel(true);
  };

  const handleBackToFolders = () => {
    if (!confirmDiscardIfDirty()) return;
    setSearch("");
    setActiveFolderId(null);
    setActiveNoteId(null);
    setEditorDirty(false);
  };

  const handleSelectNote = (noteId: number) => {
    if (activeNote?.id === noteId) return;
    if (!confirmDiscardIfDirty()) return;
    setActiveNoteId(noteId);
    setEditorInitialMode("read");
    setEditorDirty(false);
  };

  const handleCreateDoc = () => {
    if (!activeFolder) return;
    if (!confirmDiscardIfDirty()) return;

    startTransition(async () => {
      const fd = new FormData();
      fd.set("workspaceId", String(workspaceId));
      fd.set("folderId", String(activeFolder.id));
      fd.set("title", "Untitled document");
      fd.set("content", "");
      const created = await createNote(fd);
      if (created) {
        setNoteList((prev) => [created, ...prev]);
        setActiveNoteId(created.id);
        setEditorInitialMode("edit");
        setEditorDirty(false);
      }
    });
  };

  const handleSavedNote = (updated: NoteItem) => {
    setNoteList((prev) =>
      prev.map((n) => (n.id === updated.id ? updated : n))
    );
  };

  // Compute live counts per folder so creating/deleting docs updates outside view
  const folderCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const n of noteList) {
      map.set(n.folderId, (map.get(n.folderId) ?? 0) + 1);
    }
    return map;
  }, [noteList]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* ── VIEW 1: FOLDERS GRID (OUTSIDE) ─────────────────────────────────── */}
      {!activeFolder && (
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search folders..."
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingFolder(null);
                setShowFolderModal(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              New folder
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <tr className="divide-x divide-gray-200">
                    <th className="px-4 py-2.5">Name</th>
                    <th className="w-44 px-4 py-2.5">Date modified</th>
                    <th className="w-36 px-4 py-2.5">Documents</th>
                    <th className="w-24 px-3 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredFolders.map((folder) => {
                    const count = folderCounts.get(folder.id) ?? 0;
                    return (
                      <tr
                        key={folder.id}
                        onClick={() => handleOpenFolder(folder.id)}
                        className="group divide-x divide-gray-100 transition hover:bg-[#FAF8FF] cursor-pointer"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Folder className="h-4 w-4 shrink-0 fill-amber-200 text-amber-500" />
                            <span className="truncate font-medium text-gray-900 group-hover:text-[#4500A0]">
                              {folder.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap tabular-nums">
                          {formatShortDate(folder.updatedAt)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap tabular-nums">
                          {count} {count === 1 ? "document" : "documents"}
                        </td>
                        <td
                          className="px-3 py-2 text-center whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFolder(folder);
                                setShowFolderModal(true);
                              }}
                              title="Rename folder"
                              className="rounded-md p-1.5 text-gray-400 transition hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingFolder(folder)}
                              title="Delete folder"
                              className="rounded-md p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredFolders.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-14 text-center text-sm text-gray-500"
                      >
                        {folders.length === 0 ? (
                          <>
                            No folders yet. Click <strong>+ New folder</strong>{" "}
                            to create one.
                          </>
                        ) : (
                          <>No folders match &ldquo;{search}&rdquo;.</>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── VIEW 2: WORD DOCS WORKSPACE INSIDE FOLDER ──────────────────────── */}
      {activeFolder && (
        <div className="flex min-h-[calc(100vh-140px)] flex-col gap-4 lg:flex-row">
          {/* Left Documents Switcher Sidebar */}
          {showDocsPanel && (
            <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white lg:w-72 print:hidden">
              <div className="border-b border-gray-100 p-4 space-y-3">
                <button
                  type="button"
                  onClick={handleBackToFolders}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-[#4500A0] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All folders
                </button>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Folder className="h-4 w-4 shrink-0 text-[#4500A0]" />
                    <h2 className="truncate text-sm font-bold text-gray-900">
                      {activeFolder.name}
                    </h2>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 tabular-nums">
                      {folderNotes.length}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search docs..."
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 py-1.5 pr-2.5 pl-8 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleCreateDoc}
                    title="New document"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#4500A0] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#36007D] disabled:opacity-60 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto p-2 lg:max-h-none lg:flex-1 space-y-1">
                {folderNotes.length === 0 ? (
                  <div className="px-3 py-8 text-center">
                    <p className="text-xs font-medium text-gray-500">
                      No documents yet
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      Click <strong>+ New</strong> to create one.
                    </p>
                  </div>
                ) : (
                  folderNotes.map((note) => {
                    const isActive = activeNote?.id === note.id;
                    const preview = stripTagsPreview(note.content);

                    return (
                      <div
                        key={note.id}
                        onClick={() => handleSelectNote(note.id)}
                        className={`group flex items-start justify-between gap-2 rounded-xl px-3 py-2.5 transition cursor-pointer ${
                          isActive
                            ? "bg-[#F3ECFF] text-[#4500A0]"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <FileText
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isActive ? "text-[#4500A0]" : "text-gray-400"
                            }`}
                          />
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-semibold ${
                                isActive ? "text-[#4500A0]" : "text-gray-900"
                              }`}
                            >
                              {note.title}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">
                              {preview || "Empty document"}
                            </p>
                            <p className="mt-1 text-[10px] text-gray-400">
                              {formatShortDate(note.updatedAt)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingNote(note);
                          }}
                          title="Delete document"
                          className="shrink-0 rounded-md p-1 text-gray-400 opacity-0 transition group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          {/* Right Word Docs Viewer & Editor */}
          {activeNote ? (
            <DocEditor
              key={`${activeNote.id}-${editorInitialMode}`}
              workspaceId={workspaceId}
              note={activeNote}
              folderName={activeFolder.name}
              initialMode={editorInitialMode}
              showSidebarToggle
              onToggleSidebar={() => setShowDocsPanel((v) => !v)}
              onSaved={handleSavedNote}
              onDelete={() => setDeletingNote(activeNote)}
              onDirtyChange={setEditorDirty}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-20 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3ECFF] text-[#4500A0]">
                <FileText className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-gray-900">
                No documents in {activeFolder.name} yet
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Create a Word-style document to read, format, and edit here.
              </p>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCreateDoc}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] disabled:opacity-60 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                New document
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── CREATE / RENAME FOLDER MODAL ───────────────────────────────────── */}
      {showFolderModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => {
              setShowFolderModal(false);
              setEditingFolder(null);
            }}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                {editingFolder ? "Rename folder" : "New folder"}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setShowFolderModal(false);
                  setEditingFolder(null);
                }}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                if (editingFolder) {
                  await renameNoteFolder(fd);
                } else {
                  await createNoteFolder(fd);
                }
                setShowFolderModal(false);
                setEditingFolder(null);
              }}
              className="space-y-4"
            >
              <input type="hidden" name="workspaceId" value={workspaceId} />
              {editingFolder && (
                <input type="hidden" name="id" value={editingFolder.id} />
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Folder name <span className="text-rose-500">*</span>
                </label>
                <input
                  name="name"
                  required
                  autoFocus
                  defaultValue={editingFolder?.name ?? ""}
                  placeholder="e.g. Sales Scripts, College Ideas, Strategy"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowFolderModal(false);
                    setEditingFolder(null);
                  }}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <SubmitButton
                  pendingText={editingFolder ? "Saving..." : "Creating..."}
                >
                  {editingFolder ? "Save name" : "Create folder"}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE FOLDER CONFIRM ──────────────────────────────────────────── */}
      {deletingFolder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setDeletingFolder(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-gray-900">
              Delete folder?
            </h3>
            <p className="mt-1.5 text-xs text-gray-500">
              This will permanently delete{" "}
              <strong className="text-gray-800">{deletingFolder.name}</strong>{" "}
              and all {folderCounts.get(deletingFolder.id) ?? 0} documents
              inside it.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingFolder(null)}
                className="rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteNoteFolder(workspaceId, deletingFolder.id);
                    setNoteList((prev) =>
                      prev.filter((n) => n.folderId !== deletingFolder.id)
                    );
                    setDeletingFolder(null);
                  })
                }
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE DOCUMENT CONFIRM ────────────────────────────────────────── */}
      {deletingNote && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setDeletingNote(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-gray-900">
              Delete document?
            </h3>
            <p className="mt-1.5 text-xs text-gray-500">
              Permanently delete{" "}
              <strong className="text-gray-800">{deletingNote.title}</strong>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingNote(null)}
                className="rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const targetId = deletingNote.id;
                    await deleteNote(workspaceId, targetId);
                    setNoteList((prev) => prev.filter((n) => n.id !== targetId));
                    if (activeNoteId === targetId) {
                      setActiveNoteId(null);
                      setEditorDirty(false);
                    }
                    setDeletingNote(null);
                  })
                }
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
