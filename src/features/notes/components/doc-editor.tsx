"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Eye,
  Pencil,
  Save,
  Check,
  Trash2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Quote,
  Minus,
  Link2,
  Undo2,
  Redo2,
  RemoveFormatting,
  Download,
  Printer,
  Highlighter,
  Type,
  PanelLeft,
} from "lucide-react";
import { saveNoteContent } from "@/features/notes/actions";
import type { NoteItem } from "@/features/notes/types";

const HTML_TAG_REGEX =
  /<\/?(p|div|br|h[1-6]|ul|ol|li|blockquote|strong|b|em|i|u|s|strike|a|hr|span|font)\b/i;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Strip potentially unsafe tags/attributes while preserving formatting produced
 * by the built-in Word-style editor.
 */
export function sanitizeDocHtml(raw: string): string {
  if (!raw) return "";
  let clean = raw
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "");

  // Remove inline event handlers (onclick=, onerror=, etc.)
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // Neutralize javascript: URLs
  clean = clean.replace(
    /(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi,
    '$1="#"'
  );
  return clean;
}

/**
 * Converts existing plain-text notes into clean HTML paragraphs/lists so legacy
 * notes render cleanly in the Word-style viewer and editor.
 */
export function toDisplayHtml(content: string): string {
  const trimmed = (content || "").trim();
  if (!trimmed) return "";

  if (HTML_TAG_REGEX.test(trimmed)) {
    return sanitizeDocHtml(trimmed);
  }

  const lines = trimmed.split(/\r?\n/);
  const parts: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      parts.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }

    if (/^[-•]\s+/.test(line)) {
      if (!inList) {
        parts.push("<ul>");
        inList = true;
      }
      parts.push(`<li>${escapeHtml(line.replace(/^[-•]\s+/, ""))}</li>`);
      continue;
    }

    closeList();

    // Treat lines like "*Working Professionals (B2C):" as subheadings
    if (/^\*[^*].*:?$/.test(line)) {
      const headingText = line.replace(/^\*\s*/, "").trim();
      parts.push(`<h3>${escapeHtml(headingText)}</h3>`);
      continue;
    }

    parts.push(`<p>${escapeHtml(line)}</p>`);
  }

  closeList();
  return parts.join("");
}

function getPlainText(htmlOrText: string): string {
  return htmlOrText
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"');
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function downloadAsWordDoc(title: string, htmlBody: string) {
  const safeTitle = (title || "document").trim();
  const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(safeTitle)}</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #1f2937; margin: 1in; }
    h1 { font-size: 20pt; color: #111827; margin-bottom: 10pt; }
    h2 { font-size: 15pt; color: #1f2937; margin-top: 14pt; margin-bottom: 6pt; }
    h3 { font-size: 12pt; color: #374151; margin-top: 12pt; margin-bottom: 4pt; }
    p { margin: 0 0 8pt 0; }
    ul, ol { margin: 6pt 0 10pt 20pt; }
    blockquote { border-left: 3pt solid #7c3aed; padding-left: 10pt; color: #4b5563; margin: 8pt 0; }
    a { color: #4500a0; }
  </style>
</head>
<body>
  <h1>${escapeHtml(safeTitle)}</h1>
  ${sanitizeDocHtml(htmlBody)}
</body>
</html>`;

  const blob = new Blob(["\ufeff", docHtml], {
    type: "application/msword;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeTitle.replace(/[\\/:*?"<>|]+/g, "_")}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const DOC_PROSE_CLASSES =
  "text-[15px] leading-[1.75] text-gray-800 " +
  "[&_h1]:mt-6 [&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:text-gray-900 " +
  "[&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-900 " +
  "[&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-gray-900 " +
  "[&_p]:mb-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 " +
  "[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1 " +
  "[&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-[#4500A0]/40 [&_blockquote]:bg-[#FAF8FF] [&_blockquote]:py-2 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-gray-700 " +
  "[&_hr]:my-6 [&_hr]:border-gray-200 " +
  "[&_a]:text-[#4500A0] [&_a]:underline [&_a]:underline-offset-2";

function ToolbarButton({
  title,
  active = false,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onMouseDown={(e) => {
        // Keep selection inside contentEditable
        e.preventDefault();
        onClick();
      }}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition cursor-pointer ${
        active
          ? "bg-[#F3ECFF] text-[#4500A0] ring-1 ring-[#4500A0]/25"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      }`}
    >
      {children}
    </button>
  );
}

interface ActiveFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  highlight: boolean;
  foreColor: boolean;
  alignLeft: boolean;
  alignCenter: boolean;
  alignRight: boolean;
  bulletList: boolean;
  orderedList: boolean;
  blockquote: boolean;
  blockTag: "P" | "H1" | "H2" | "H3";
}

const DEFAULT_FORMATS: ActiveFormats = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  highlight: false,
  foreColor: false,
  alignLeft: false,
  alignCenter: false,
  alignRight: false,
  bulletList: false,
  orderedList: false,
  blockquote: false,
  blockTag: "P",
};

function isColorPurple(value: string): boolean {
  const v = value.toLowerCase().replace(/\s+/g, "");
  return v.includes("#4500a0") || v.includes("rgb(69,0,160)");
}

function isHighlightActive(value: string): boolean {
  const v = value.toLowerCase().replace(/\s+/g, "");
  if (!v || v === "transparent" || v === "rgba(0,0,0,0)") return false;
  if (v === "rgb(255,255,255)" || v === "#ffffff" || v === "#fff") return false;
  return true;
}

function readSelectionFormats(editor: HTMLDivElement | null): ActiveFormats {
  if (!editor || typeof document === "undefined") return DEFAULT_FORMATS;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return DEFAULT_FORMATS;
  const anchor = sel.anchorNode;
  if (!anchor || !editor.contains(anchor)) return DEFAULT_FORMATS;

  const safeState = (cmd: string) => {
    try {
      return document.queryCommandState(cmd);
    } catch {
      return false;
    }
  };
  const safeVal = (cmd: string) => {
    try {
      return String(document.queryCommandValue(cmd) || "");
    } catch {
      return "";
    }
  };

  // Check computed styles on the nearest element too (reliable for collapsed cursors)
  let el: HTMLElement | null =
    anchor.nodeType === Node.ELEMENT_NODE
      ? (anchor as HTMLElement)
      : anchor.parentElement;
  let computedBg = "";
  let computedColor = "";
  while (el && el !== editor) {
    const cs = window.getComputedStyle(el);
    if (!computedBg && isHighlightActive(cs.backgroundColor)) {
      computedBg = cs.backgroundColor;
    }
    if (!computedColor && isColorPurple(cs.color)) {
      computedColor = cs.color;
    }
    el = el.parentElement;
  }

  const rawBlock = safeVal("formatBlock").toUpperCase().replace(/[<>]/g, "");
  const blockTag: "P" | "H1" | "H2" | "H3" =
    rawBlock === "H1" || rawBlock === "H2" || rawBlock === "H3"
      ? rawBlock
      : "P";

  return {
    bold: safeState("bold"),
    italic: safeState("italic"),
    underline: safeState("underline"),
    strikeThrough: safeState("strikeThrough"),
    highlight:
      isHighlightActive(safeVal("hiliteColor")) ||
      isHighlightActive(safeVal("backColor")) ||
      Boolean(computedBg),
    foreColor: isColorPurple(safeVal("foreColor")) || Boolean(computedColor),
    alignLeft: safeState("justifyLeft"),
    alignCenter: safeState("justifyCenter"),
    alignRight: safeState("justifyRight"),
    bulletList: safeState("insertUnorderedList"),
    orderedList: safeState("insertOrderedList"),
    blockquote: rawBlock === "BLOCKQUOTE",
    blockTag,
  };
}

export function DocEditor({
  workspaceId,
  note,
  folderName,
  initialMode = "read",
  showSidebarToggle = false,
  onToggleSidebar,
  onSaved,
  onDelete,
  onDirtyChange,
}: {
  workspaceId: number;
  note: NoteItem;
  folderName: string;
  initialMode?: "read" | "edit";
  showSidebarToggle?: boolean;
  onToggleSidebar?: () => void;
  onSaved: (updated: NoteItem) => void;
  onDelete: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [mode, setMode] = useState<"read" | "edit">(initialMode);
  const [title, setTitle] = useState(note.title);
  const [htmlContent, setHtmlContent] = useState(() =>
    toDisplayHtml(note.content)
  );
  const [isDirty, setIsDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formats, setFormats] = useState<ActiveFormats>(DEFAULT_FORMATS);
  const [isPending, startTransition] = useTransition();
  const editorRef = useRef<HTMLDivElement | null>(null);

  const refreshFormats = () => {
    setFormats(readSelectionFormats(editorRef.current));
  };

  // Track active formatting whenever selection moves in Edit mode
  useEffect(() => {
    if (mode !== "edit") return;
    const onSelectionChange = () => {
      setFormats(readSelectionFormats(editorRef.current));
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () =>
      document.removeEventListener("selectionchange", onSelectionChange);
  }, [mode]);

  // Sync contentEditable DOM when entering Edit mode
  useEffect(() => {
    if (mode === "edit" && editorRef.current) {
      editorRef.current.innerHTML = htmlContent;
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const markDirty = (nextDirty: boolean) => {
    setIsDirty(nextDirty);
    setJustSaved(false);
    onDirtyChange?.(nextDirty);
  };

  const handleSave = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Document title is required.");
      return;
    }
    setError(null);
    const currentHtml =
      mode === "edit" && editorRef.current
        ? sanitizeDocHtml(editorRef.current.innerHTML)
        : sanitizeDocHtml(htmlContent);
    setHtmlContent(currentHtml);

    startTransition(async () => {
      try {
        const updated = await saveNoteContent(
          workspaceId,
          note.id,
          cleanTitle,
          currentHtml
        );
        if (updated) {
          onSaved(updated);
          markDirty(false);
          setJustSaved(true);
          setTimeout(() => setJustSaved(false), 2000);
        }
      } catch {
        setError("Failed to save document. Please try again.");
      }
    });
  };

  // Ctrl+S / Cmd+S shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (mode === "edit" || isDirty) {
          handleSave();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const exec = (command: string, value?: string) => {
    if (mode !== "edit" || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    const next = editorRef.current.innerHTML;
    setHtmlContent(next);
    markDirty(true);
    refreshFormats();
  };

  const handleToggleHighlight = () => {
    if (mode !== "edit" || !editorRef.current) return;
    editorRef.current.focus();
    if (formats.highlight) {
      // Disable highlight cleanly for both selected text and next typed chars
      const ok = document.execCommand("hiliteColor", false, "transparent");
      if (!ok) {
        document.execCommand("backColor", false, "transparent");
      }
      // Also handle browsers that leave an empty background span around collapsed cursor
      const sel = window.getSelection();
      if (sel && sel.isCollapsed) {
        document.execCommand("hiliteColor", false, "inherit");
      }
    } else {
      const ok = document.execCommand("hiliteColor", false, "#FEF08A");
      if (!ok) {
        document.execCommand("backColor", false, "#FEF08A");
      }
    }
    setHtmlContent(editorRef.current.innerHTML);
    markDirty(true);
    refreshFormats();
  };

  const handleToggleTextColor = () => {
    if (mode !== "edit" || !editorRef.current) return;
    editorRef.current.focus();
    if (formats.foreColor) {
      document.execCommand("foreColor", false, "#1f2937");
    } else {
      document.execCommand("foreColor", false, "#4500A0");
    }
    setHtmlContent(editorRef.current.innerHTML);
    markDirty(true);
    refreshFormats();
  };

  const handleToggleBlockquote = () => {
    exec("formatBlock", formats.blockquote ? "P" : "BLOCKQUOTE");
  };

  const handleInsertLink = () => {
    const url = window.prompt("Enter link URL (e.g. https://mygyan.ai):");
    if (!url) return;
    const normalized = /^https?:\/\//i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`;
    exec("createLink", normalized);
  };

  const handleSwitchMode = (nextMode: "read" | "edit") => {
    if (nextMode === "read" && mode === "edit" && editorRef.current) {
      setHtmlContent(sanitizeDocHtml(editorRef.current.innerHTML));
    }
    setMode(nextMode);
  };

  const stats = useMemo(() => {
    const plain = getPlainText(htmlContent).trim();
    const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
    const chars = plain.length;
    return { words, chars };
  }, [htmlContent]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {/* ── Top Document Action Bar ────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {showSidebarToggle && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title="Toggle documents panel"
              className="rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50 hover:text-gray-800 cursor-pointer"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          )}
          <span className="hidden sm:inline-flex items-center rounded-md bg-[#F3ECFF] px-2 py-0.5 text-[11px] font-medium text-[#4500A0]">
            {folderName}
          </span>
          <span className="text-xs text-gray-400">
            {isPending ? (
              "Saving..."
            ) : isDirty ? (
              <span className="font-medium text-amber-600">
                Unsaved changes
              </span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                <Check className="h-3.5 w-3.5" />
                Saved
              </span>
            ) : (
              "Saved"
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Read / Edit Switcher */}
          <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-100/80 p-0.5">
            <button
              type="button"
              onClick={() => handleSwitchMode("read")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                mode === "read"
                  ? "bg-white text-[#4500A0] shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Read
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("edit")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                mode === "edit"
                  ? "bg-white text-[#4500A0] shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadAsWordDoc(
                title,
                mode === "edit" && editorRef.current
                  ? editorRef.current.innerHTML
                  : htmlContent
              )
            }
            title="Download as Word document (.doc)"
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">.doc</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            title="Print / Save as PDF"
            className="hidden sm:inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          {(mode === "edit" || isDirty) && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#36007D] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {isPending ? "Saving..." : "Save"}
            </button>
          )}

          <button
            type="button"
            onClick={onDelete}
            title="Delete document"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ── Word Formatting Toolbar (Edit Mode) ────────────────────────────── */}
      {mode === "edit" && (
        <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-gray-50/90 px-3 py-1.5">
          <ToolbarButton title="Undo (Ctrl+Z)" onClick={() => exec("undo")}>
            <Undo2 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Redo (Ctrl+Y)" onClick={() => exec("redo")}>
            <Redo2 className="h-3.5 w-3.5" />
          </ToolbarButton>

          <span className="mx-1.5 h-5 w-px bg-gray-200" />

          <select
            aria-label="Text style"
            value={formats.blockTag}
            onChange={(e) => {
              exec("formatBlock", e.target.value);
            }}
            className="h-8 rounded-md border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 focus:border-[#4500A0] focus:outline-none cursor-pointer"
          >
            <option value="P">Normal text</option>
            <option value="H1">Heading 1</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
          </select>

          <span className="mx-1.5 h-5 w-px bg-gray-200" />

          <ToolbarButton
            title="Bold (Ctrl+B)"
            active={formats.bold}
            onClick={() => exec("bold")}
          >
            <Bold className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Italic (Ctrl+I)"
            active={formats.italic}
            onClick={() => exec("italic")}
          >
            <Italic className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Underline (Ctrl+U)"
            active={formats.underline}
            onClick={() => exec("underline")}
          >
            <Underline className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Strikethrough"
            active={formats.strikeThrough}
            onClick={() => exec("strikeThrough")}
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </ToolbarButton>

          <span className="mx-1.5 h-5 w-px bg-gray-200" />

          <ToolbarButton
            title={
              formats.foreColor
                ? "Reset text color"
                : "Text color (Purple)"
            }
            active={formats.foreColor}
            onClick={handleToggleTextColor}
          >
            <Type className="h-3.5 w-3.5 text-[#4500A0]" />
          </ToolbarButton>
          <ToolbarButton
            title={
              formats.highlight
                ? "Remove highlight"
                : "Highlight (Yellow)"
            }
            active={formats.highlight}
            onClick={handleToggleHighlight}
          >
            <Highlighter className="h-3.5 w-3.5 text-amber-600" />
          </ToolbarButton>

          <span className="mx-1.5 h-5 w-px bg-gray-200" />

          <ToolbarButton
            title="Align left"
            active={formats.alignLeft}
            onClick={() => exec("justifyLeft")}
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Align center"
            active={formats.alignCenter}
            onClick={() => exec("justifyCenter")}
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Align right"
            active={formats.alignRight}
            onClick={() => exec("justifyRight")}
          >
            <AlignRight className="h-3.5 w-3.5" />
          </ToolbarButton>

          <span className="mx-1.5 h-5 w-px bg-gray-200" />

          <ToolbarButton
            title="Bullet list"
            active={formats.bulletList}
            onClick={() => exec("insertUnorderedList")}
          >
            <List className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Numbered list"
            active={formats.orderedList}
            onClick={() => exec("insertOrderedList")}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title={formats.blockquote ? "Remove quote" : "Quote block"}
            active={formats.blockquote}
            onClick={handleToggleBlockquote}
          >
            <Quote className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Horizontal divider"
            onClick={() => exec("insertHorizontalRule")}
          >
            <Minus className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Insert link" onClick={handleInsertLink}>
            <Link2 className="h-3.5 w-3.5" />
          </ToolbarButton>

          <span className="mx-1.5 h-5 w-px bg-gray-200" />

          <ToolbarButton
            title="Clear formatting"
            onClick={() => exec("removeFormat")}
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </ToolbarButton>
        </div>
      )}

      {error && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* ── Desk Canvas & Paper Sheet (Word / Google Docs feel) ────────────── */}
      <div className="flex-1 overflow-y-auto bg-[#F1F3F5] px-4 py-8 sm:px-8 print:bg-white print:p-0">
        <div className="mx-auto min-h-[620px] max-w-[816px] rounded-lg border border-gray-200/90 bg-white px-7 py-10 shadow-sm sm:px-14 sm:py-12 print:max-w-none print:border-0 print:shadow-none print:p-0">
          {/* Document Title */}
          {mode === "edit" ? (
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                markDirty(true);
              }}
              placeholder="Untitled document"
              className="w-full border-0 bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 placeholder:text-gray-300 focus:outline-none"
            />
          ) : (
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              {title || "Untitled document"}
            </h1>
          )}

          <div className="mt-2 mb-6 flex items-center gap-2 border-b border-gray-100 pb-4 text-xs text-gray-400">
            <span>Last updated {formatDateTime(note.updatedAt)}</span>
            {mode === "read" && (
              <>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setMode("edit")}
                  className="font-medium text-[#4500A0] hover:underline cursor-pointer print:hidden"
                >
                  Click to edit
                </button>
              </>
            )}
          </div>

          {/* Document Body */}
          {mode === "edit" ? (
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => {
                setHtmlContent(e.currentTarget.innerHTML);
                markDirty(true);
                refreshFormats();
              }}
              onKeyUp={refreshFormats}
              onMouseUp={refreshFormats}
              data-placeholder="Start writing your document..."
              className={`${DOC_PROSE_CLASSES} min-h-[420px] focus:outline-none empty:before:text-gray-300 empty:before:content-[attr(data-placeholder)]`}
            />
          ) : htmlContent ? (
            <div
              className={DOC_PROSE_CLASSES}
              dangerouslySetInnerHTML={{
                __html: sanitizeDocHtml(htmlContent),
              }}
            />
          ) : (
            <p className="text-sm italic text-gray-400">
              This document is empty. Switch to{" "}
              <button
                type="button"
                onClick={() => setMode("edit")}
                className="font-medium text-[#4500A0] hover:underline cursor-pointer"
              >
                Edit
              </button>{" "}
              to start writing.
            </p>
          )}
        </div>
      </div>

      {/* ── Bottom Status Bar (Word style) ─────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-white px-4 py-1.5 text-[11px] text-gray-500 print:hidden">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            {stats.words} {stats.words === 1 ? "word" : "words"}
          </span>
          <span>{stats.chars} characters</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="uppercase tracking-wide font-medium text-gray-400">
            {mode === "edit" ? "Editing mode" : "Reading mode"}
          </span>
          {mode === "edit" && (
            <span className="hidden sm:inline text-gray-400">· Ctrl+S to save</span>
          )}
        </div>
      </div>
    </div>
  );
}
