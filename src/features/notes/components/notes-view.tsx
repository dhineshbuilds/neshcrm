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
  updateNote,
  deleteNote,
} from "@/features/notes/actions";
import type { NoteFolderItem, NoteItem } from "@/features/notes/types";

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function NotesView({
  workspaceId,
  folders,
  notes,
}: {
  workspaceId: number;
  folders: NoteFolderItem[];
  notes: NoteItem[];
}) {
  const [activeFolderId, setActiveFolderId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<NoteFolderItem | null>(
    null
  );
  const [deletingFolder, setDeletingFolder] = useState<NoteFolderItem | null>(
    null
  );
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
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
    return notes.filter((n) => {
      if (n.folderId !== activeFolder.id) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      );
    });
  }, [notes, activeFolder, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* ── VIEW 1: FOLDERS GRID (OUTSIDE) ─────────────────────────────────── */}
      {!activeFolder && (
        <>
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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFolders.map((folder) => (
              <div
                key={folder.id}
                onClick={() => {
                  setSearch("");
                  setActiveFolderId(folder.id);
                }}
                className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-[#4500A0]/40 hover:bg-[#FAF8FF]/50 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3ECFF] text-[#4500A0]">
                      <Folder className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-gray-900 group-hover:text-[#4500A0]">
                        {folder.name}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {folder.noteCount}{" "}
                        {folder.noteCount === 1 ? "note" : "notes"}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFolder(folder);
                        setShowFolderModal(true);
                      }}
                      title="Rename folder"
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingFolder(folder)}
                      title="Delete folder"
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 border-t border-gray-100 pt-3 text-[11px] text-gray-400">
                  Updated {formatShortDate(folder.updatedAt)}
                </p>
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                setEditingFolder(null);
                setShowFolderModal(true);
              }}
              className="flex min-h-[120px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white/60 p-5 text-center transition hover:border-[#4500A0]/50 hover:bg-[#FAF8FF] cursor-pointer"
            >
              <FolderPlus className="mb-1.5 h-5 w-5 text-[#4500A0]" />
              <span className="text-xs font-semibold text-gray-800">
                New folder
              </span>
              <span className="mt-0.5 text-[11px] text-gray-500">
                Organize related notes
              </span>
            </button>
          </div>

          {folders.length > 0 && filteredFolders.length === 0 && (
            <div className="py-10 text-center text-sm text-gray-500">
              No folders match &ldquo;{search}&rdquo;.
            </div>
          )}
        </>
      )}

      {/* ── VIEW 2: NOTES INSIDE FOLDER ────────────────────────────────────── */}
      {activeFolder && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFolderId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-[#4500A0] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All folders
              </button>
              <div className="flex items-center gap-2.5">
                <Folder className="h-5 w-5 text-[#4500A0]" />
                <h2 className="text-xl font-bold tracking-tight text-gray-900">
                  {activeFolder.name}
                </h2>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 tabular-nums">
                  {folderNotes.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes..."
                  className="w-52 rounded-lg border border-gray-200 bg-white py-2 pr-3 pl-9 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingNote(null);
                  setShowNoteModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                New note
              </button>
            </div>
          </div>

          {folderNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
              <FileText className="mb-2 h-6 w-6 text-[#4500A0]" />
              <p className="text-sm font-semibold text-gray-900">
                No notes in {activeFolder.name} yet
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Click <strong>+ New note</strong> to write your first note here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {folderNotes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => {
                    setEditingNote(note);
                    setShowNoteModal(true);
                  }}
                  className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-[#4500A0]/40 hover:shadow-xs cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-gray-900 group-hover:text-[#4500A0]">
                        {note.title}
                      </h3>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNote(note);
                            setShowNoteModal(true);
                          }}
                          title="Edit note"
                          className="rounded-lg p-1 text-gray-400 hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingNote(note)}
                          title="Delete note"
                          className="rounded-lg p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-gray-600">
                      {note.content || "Empty note"}
                    </p>
                  </div>

                  <p className="mt-4 border-t border-gray-100 pt-2.5 text-[11px] text-gray-400">
                    Updated {formatShortDate(note.updatedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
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

      {/* ── CREATE / EDIT NOTE MODAL ───────────────────────────────────────── */}
      {showNoteModal && activeFolder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => {
              setShowNoteModal(false);
              setEditingNote(null);
            }}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  {editingNote ? "Edit note" : "New note"}
                </h3>
                <p className="text-[11px] text-gray-500">
                  Folder: {activeFolder.name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setShowNoteModal(false);
                  setEditingNote(null);
                }}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                if (editingNote) {
                  await updateNote(fd);
                } else {
                  await createNote(fd);
                }
                setShowNoteModal(false);
                setEditingNote(null);
              }}
              className="space-y-3"
            >
              <input type="hidden" name="workspaceId" value={workspaceId} />
              <input type="hidden" name="folderId" value={activeFolder.id} />
              {editingNote && (
                <input type="hidden" name="id" value={editingNote.id} />
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  name="title"
                  required
                  autoFocus
                  defaultValue={editingNote?.title ?? ""}
                  placeholder="Note title..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-medium focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Content
                </label>
                <textarea
                  name="content"
                  rows={10}
                  defaultValue={editingNote?.content ?? ""}
                  placeholder="Write your note here..."
                  className="w-full min-h-[220px] resize-y rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowNoteModal(false);
                    setEditingNote(null);
                  }}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <SubmitButton pendingText="Saving...">
                  {editingNote ? "Save changes" : "Save note"}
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
              and all {deletingFolder.noteCount} notes inside it.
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

      {/* ── DELETE NOTE CONFIRM ────────────────────────────────────────────── */}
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
              Delete note?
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
                    await deleteNote(workspaceId, deletingNote.id);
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
