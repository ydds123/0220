"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Copy,
  Download,
  FileDown,
  FileText,
  Loader2,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type WriterDocument = {
  id: string;
  title: string;
  updatedAt: string;
  lastEditedLabel: string;
  content: string;
};

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function createDocumentTitle(index: number) {
  return `未命名文档 ${index}`;
}

function createEmptyDocument(index: number): WriterDocument {
  return {
    id: crypto.randomUUID(),
    title: createDocumentTitle(index),
    updatedAt: new Date().toISOString(),
    lastEditedLabel: "刚刚编辑",
    content:
      "在这里整理写作目标、核心论点和你想保留的语气。\n\n先写下关键信息，再让 AI 帮你把结构和表达继续铺开。",
  };
}

const INITIAL_DOCUMENTS: WriterDocument[] = [
  {
    id: "doc-launch-email",
    title: "春季新品发布邮件",
    updatedAt: minutesAgo(8),
    lastEditedLabel: "8 分钟前",
    content:
      "主题建议：三分钟了解这次更新，写作效率从今天开始提速。\n\n正文可以先从用户熟悉的写作卡顿切入，再点出 AI 写作助手如何在灵感、提纲和成稿之间建立连续流程。最后补一个清晰的 CTA，引导读者立即试用。",
  },
  {
    id: "doc-blog-outline",
    title: "品牌博客结构草稿",
    updatedAt: minutesAgo(35),
    lastEditedLabel: "35 分钟前",
    content:
      "文章主轴：为什么高频内容团队需要一个更快的协作方式。\n\n第一部分先讲内容堆积的现实压力，第二部分介绍 AI 辅助写作如何压缩准备时间，第三部分给出真实工作流示例，用场景替代抽象描述。",
  },
  {
    id: "doc-landing-copy",
    title: "落地页 Hero 文案",
    updatedAt: minutesAgo(92),
    lastEditedLabel: "今天 10:10",
    content:
      "标题要直接：把灵感、结构和成稿放进同一个工作台。\n\n副标题需要强调结果导向，比如更快起稿、更稳语气、更少切换窗口。按钮文案可以用“开始写第一篇”或者“生成你的第一段文案”。",
  },
];

function countCharacters(content: string) {
  return content.replace(/\s/g, "").length;
}

function slugifyTitle(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "ai-writer-document"
  );
}

function buildExportContent(
  document: WriterDocument,
  aiPreview: string,
  format: "markdown" | "text"
) {
  if (format === "markdown") {
    return `# ${document.title || "未命名文档"}\n\n${document.content.trim()}\n${
      aiPreview
        ? `\n\n## AI 续写建议\n\n${aiPreview.trim()}\n`
        : ""
    }`;
  }

  return `${document.title || "未命名文档"}\n\n${document.content.trim()}${
    aiPreview ? `\n\nAI 续写建议\n${aiPreview.trim()}` : ""
  }`;
}

type SidebarPanelProps = {
  compact: boolean;
  isMobile?: boolean;
  documents: WriterDocument[];
  selectedDocumentId: string;
  onCreateDocument: () => void;
  onDeleteDocument: (documentId: string) => void;
  onRenameDocument: (documentId: string) => void;
  onSelectDocument: (documentId: string) => void;
  onToggleCollapse?: () => void;
  onClose?: () => void;
};

function SidebarPanel({
  compact,
  documents,
  selectedDocumentId,
  isMobile = false,
  onClose,
  onCreateDocument,
  onDeleteDocument,
  onRenameDocument,
  onSelectDocument,
  onToggleCollapse,
}: SidebarPanelProps) {
  return (
    <div className="flex h-full flex-col bg-transparent">
      <div className="relative border-b border-slate-200/80 px-4 py-4">
        <div
          className={cn(
            "flex items-center gap-3",
            compact ? "justify-center" : "justify-between"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm font-semibold text-white shadow-lg shadow-slate-900/20">
              AI
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.32em] text-slate-500">
                  Workspace
                </p>
                <h1 className="truncate text-base font-semibold text-slate-900">
                  AI 写作助手
                </h1>
              </div>
            )}
          </div>

          {!compact && isMobile && onClose && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="关闭文档侧边栏"
            >
              <X />
            </Button>
          )}

          {!isMobile && onToggleCollapse && !compact && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onToggleCollapse}
              aria-label="折叠侧边栏"
            >
              <PanelLeftClose />
            </Button>
          )}
        </div>

        {!isMobile && onToggleCollapse && compact && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-4 right-3"
            onClick={onToggleCollapse}
            aria-label="展开侧边栏"
          >
            <PanelLeftOpen />
          </Button>
        )}
      </div>

      <div className="px-4 pt-4">
        <Button
          size="lg"
          className={cn(
            "bg-slate-900 text-white shadow-lg shadow-slate-900/15 hover:bg-slate-800",
            compact ? "w-full justify-center px-0" : "w-full justify-start"
          )}
          onClick={onCreateDocument}
        >
          <Plus />
          {!compact && "新建文档"}
        </Button>
      </div>

      {!compact && (
        <div className="px-4 pt-5 text-[11px] uppercase tracking-[0.28em] text-slate-500">
          最近文档
        </div>
      )}

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
        {documents.map((document) => {
          const isSelected = document.id === selectedDocumentId;

          return (
            <ContextMenu key={document.id}>
              <ContextMenuTrigger className="block">
                <button
                  type="button"
                  title={compact ? document.title : undefined}
                  onClick={() => onSelectDocument(document.id)}
                  className={cn(
                    "group w-full rounded-2xl border text-left transition-all duration-200",
                    compact
                      ? "flex items-center justify-center px-2 py-3"
                      : "flex items-start gap-3 px-3.5 py-3.5",
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white shadow-[0_22px_40px_-24px_rgba(15,23,42,0.95)]"
                      : "border-slate-200/70 bg-white text-slate-700 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.4)] hover:border-slate-300 hover:bg-white"
                  )}
                >
                  <div
                    className={cn(
                      "flex shrink-0 items-center justify-center rounded-2xl",
                      compact ? "size-11" : "size-10",
                      isSelected
                        ? "bg-white/12 text-white"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    <FileText className={compact ? "size-5" : "size-4"} />
                  </div>

                  {!compact && (
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {document.title || "未命名文档"}
                      </div>
                      <div
                        className={cn(
                          "mt-1 text-xs",
                          isSelected ? "text-white/70" : "text-slate-500"
                        )}
                      >
                        {document.lastEditedLabel}
                      </div>
                    </div>
                  )}
                </button>
              </ContextMenuTrigger>

              <ContextMenuContent>
                <ContextMenuItem onClick={() => onRenameDocument(document.id)}>
                  <PenLine />
                  重命名
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                  variant="destructive"
                  onClick={() => onDeleteDocument(document.id)}
                >
                  <Trash2 />
                  删除
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </div>

      {!compact && !isMobile && (
        <div className="border-t border-slate-200/80 px-4 py-4 text-xs leading-6 text-slate-500">
          右键文档可快速重命名或删除，当前选中的文档会同步显示在右侧编辑区。
        </div>
      )}
    </div>
  );
}

export function AiWriterShell() {
  const [documents, setDocuments] = useState(INITIAL_DOCUMENTS);
  const [selectedDocumentId, setSelectedDocumentId] = useState(
    INITIAL_DOCUMENTS[0].id
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [renameDocumentId, setRenameDocumentId] = useState<string | null>(null);
  const [renameDraftTitle, setRenameDraftTitle] = useState("");
  const [deleteDocumentId, setDeleteDocumentId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiPreview, setAiPreview] = useState("");
  const [aiPreviewDocumentId, setAiPreviewDocumentId] = useState<string | null>(
    null
  );
  const [actionNote, setActionNote] = useState("自动保存已开启");

  const noteTimeoutRef = useRef<number | null>(null);
  const generationAbortControllerRef = useRef<AbortController | null>(null);
  const typingIntervalRef = useRef<number | null>(null);
  const typingQueueRef = useRef("");
  const streamCompletedRef = useRef(false);
  const aiPreviewRef = useRef("");
  const generationEndMessageRef = useRef<string | null>(null);

  const currentDocument =
    documents.find((document) => document.id === selectedDocumentId) ||
    documents[0];
  const renameTarget = documents.find(
    (document) => document.id === renameDocumentId
  );
  const deleteTarget = documents.find(
    (document) => document.id === deleteDocumentId
  );

  const wordCount = currentDocument ? countCharacters(currentDocument.content) : 0;
  const showAiPreview = Boolean(
    currentDocument &&
      aiPreviewDocumentId === currentDocument.id &&
      (aiPreview || isGenerating)
  );

  function clearNoteTimer() {
    if (noteTimeoutRef.current) {
      window.clearTimeout(noteTimeoutRef.current);
      noteTimeoutRef.current = null;
    }
  }

  function flashNote(message: string) {
    clearNoteTimer();
    setActionNote(message);
    noteTimeoutRef.current = window.setTimeout(() => {
      setActionNote("自动保存已开启");
      noteTimeoutRef.current = null;
    }, 2400);
  }

  function clearGenerationTimers() {
    if (generationAbortControllerRef.current) {
      generationAbortControllerRef.current.abort();
      generationAbortControllerRef.current = null;
    }

    if (typingIntervalRef.current) {
      window.clearInterval(typingIntervalRef.current);
      typingIntervalRef.current = null;
    }

    typingQueueRef.current = "";
    streamCompletedRef.current = false;
    generationEndMessageRef.current = null;
  }

  function finishTyping(successMessage?: string) {
    if (typingIntervalRef.current) {
      window.clearInterval(typingIntervalRef.current);
      typingIntervalRef.current = null;
    }

    generationAbortControllerRef.current = null;
    streamCompletedRef.current = false;
    generationEndMessageRef.current = null;
    setIsGenerating(false);

    if (successMessage) {
      flashNote(successMessage);
    }
  }

  function ensureTypingLoop() {
    if (typingIntervalRef.current) {
      return;
    }

    typingIntervalRef.current = window.setInterval(() => {
      const nextCharacter = typingQueueRef.current[0];

      if (nextCharacter) {
        typingQueueRef.current = typingQueueRef.current.slice(1);
        setAiPreview((previous) => previous + nextCharacter);
        return;
      }

      if (streamCompletedRef.current) {
        finishTyping(
          generationEndMessageRef.current ??
            (aiPreviewRef.current ? "AI 续写已生成" : "AI 已返回结果，但内容为空")
        );
      }
    }, 18);
  }

  function queueAiPreview(nextText: string) {
    if (!nextText) {
      return;
    }

    typingQueueRef.current += nextText;
    ensureTypingLoop();
  }

  function resetAiPreview() {
    clearGenerationTimers();
    setIsGenerating(false);
    setAiPreview("");
    setAiPreviewDocumentId(null);
  }

  useEffect(() => {
    aiPreviewRef.current = aiPreview;
  }, [aiPreview]);

  useEffect(() => {
    return () => {
      clearGenerationTimers();
      clearNoteTimer();
    };
  }, []);

  function updateDocument(
    documentId: string,
    updater: (document: WriterDocument) => WriterDocument
  ) {
    setDocuments((previousDocuments) =>
      previousDocuments.map((document) =>
        document.id === documentId ? updater(document) : document
      )
    );
  }

  function handleCreateDocument() {
    const newDocument = createEmptyDocument(documents.length + 1);
    resetAiPreview();
    setDocuments((previousDocuments) => [newDocument, ...previousDocuments]);
    setSelectedDocumentId(newDocument.id);
    setIsMobileSidebarOpen(false);
    flashNote("已创建新文档");
  }

  function handleSelectDocument(documentId: string) {
    if (documentId !== selectedDocumentId) {
      resetAiPreview();
    }

    setSelectedDocumentId(documentId);
    setIsMobileSidebarOpen(false);
  }

  function handleTitleChange(nextTitle: string) {
    if (!currentDocument) {
      return;
    }

    updateDocument(currentDocument.id, (document) => ({
      ...document,
      title: nextTitle,
      updatedAt: new Date().toISOString(),
      lastEditedLabel: "刚刚编辑",
    }));
  }

  function normalizeCurrentTitle() {
    if (!currentDocument) {
      return;
    }

    const normalizedTitle = currentDocument.title.trim() || "未命名文档";
    updateDocument(currentDocument.id, (document) => ({
      ...document,
      title: normalizedTitle,
      updatedAt: new Date().toISOString(),
      lastEditedLabel: "刚刚编辑",
    }));
  }

  function handleContentChange(nextContent: string) {
    if (!currentDocument) {
      return;
    }

    updateDocument(currentDocument.id, (document) => ({
      ...document,
      content: nextContent,
      updatedAt: new Date().toISOString(),
      lastEditedLabel: "刚刚编辑",
    }));
  }

  function openRenameDialog(documentId: string) {
    const document = documents.find((item) => item.id === documentId);
    if (!document) {
      return;
    }

    setRenameDocumentId(documentId);
    setRenameDraftTitle(document.title);
  }

  function submitRename() {
    if (!renameTarget) {
      return;
    }

    const normalizedTitle = renameDraftTitle.trim() || "未命名文档";
    updateDocument(renameTarget.id, (document) => ({
      ...document,
      title: normalizedTitle,
      updatedAt: new Date().toISOString(),
      lastEditedLabel: "刚刚编辑",
    }));
    setRenameDocumentId(null);
    setRenameDraftTitle("");
    flashNote("文档标题已更新");
  }

  function confirmDeleteDocument() {
    if (!deleteTarget) {
      return;
    }

    resetAiPreview();

    setDocuments((previousDocuments) => {
      const remainingDocuments = previousDocuments.filter(
        (document) => document.id !== deleteTarget.id
      );

      if (remainingDocuments.length === 0) {
        const replacementDocument = createEmptyDocument(1);
        setSelectedDocumentId(replacementDocument.id);
        return [replacementDocument];
      }

      if (selectedDocumentId === deleteTarget.id) {
        setSelectedDocumentId(remainingDocuments[0].id);
      }

      return remainingDocuments;
    });

    setDeleteDocumentId(null);
    flashNote("文档已删除");
  }

  async function handleGenerateAiContinuation() {
    if (!currentDocument || isGenerating) {
      return;
    }

    resetAiPreview();
    setAiPreviewDocumentId(currentDocument.id);
    setIsGenerating(true);
    generationEndMessageRef.current = "AI 续写已生成";
    flashNote("AI 正在生成续写");

    const abortController = new AbortController();
    generationAbortControllerRef.current = abortController;

    try {
      const response = await fetch("/api/continue", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: currentDocument.title,
          content: currentDocument.content,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(payload?.error || `AI 续写失败（${response.status}）`);
      }

      if (!response.body) {
        throw new Error("AI 续写没有返回可读取的数据流。");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        queueAiPreview(decoder.decode(value, { stream: true }));
      }

      queueAiPreview(decoder.decode());
      generationEndMessageRef.current = aiPreviewRef.current || typingQueueRef.current
        ? "AI 续写已生成"
        : "AI 已返回结果，但内容为空";
      streamCompletedRef.current = true;

      if (!typingQueueRef.current && !typingIntervalRef.current) {
        finishTyping(generationEndMessageRef.current);
      }
    } catch (error) {
      const isAbortError =
        error instanceof DOMException && error.name === "AbortError";

      if (isAbortError) {
        return;
      }

      const hasPartialContent = Boolean(
        aiPreviewRef.current || typingQueueRef.current
      );
      const failureMessage =
        hasPartialContent
          ? "AI 续写中断，已保留已生成内容"
          : error instanceof Error
            ? error.message
            : "AI 续写失败，请检查 CC Switch 代理状态";

      streamCompletedRef.current = true;
      generationEndMessageRef.current = failureMessage;

      if (!typingQueueRef.current) {
        finishTyping(failureMessage);
      }

      if (!hasPartialContent) {
        setAiPreview("");
        setAiPreviewDocumentId(null);
      }
    }
  }

  async function handleExport(format: "markdown" | "text" | "copy") {
    if (!currentDocument) {
      return;
    }

    if (format === "copy") {
      try {
        await navigator.clipboard.writeText(
          buildExportContent(currentDocument, aiPreview, "text")
        );
        flashNote("正文已复制到剪贴板");
      } catch {
        flashNote("复制失败，请检查浏览器权限");
      }

      return;
    }

    const extension = format === "markdown" ? "md" : "txt";
    const mimeType = format === "markdown" ? "text/markdown" : "text/plain";
    const fileContent = buildExportContent(currentDocument, aiPreview, format);
    const link = document.createElement("a");
    const blob = new Blob([fileContent], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);

    link.href = url;
    link.download = `${slugifyTitle(currentDocument.title)}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);

    flashNote(format === "markdown" ? "已导出 Markdown" : "已导出 TXT");
  }

  if (!currentDocument) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.16),transparent_26%),radial-gradient(circle_at_top_right,_rgba(8,145,178,0.16),transparent_28%),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] p-3 md:p-6">
      <div className="mx-auto flex h-[calc(100dvh-1.5rem)] max-w-[1600px] gap-4 md:h-[calc(100dvh-3rem)]">
        <Card
          className={cn(
            "hidden h-full shrink-0 gap-0 overflow-hidden border-white/60 bg-white/80 py-0 shadow-[0_18px_70px_-32px_rgba(15,23,42,0.35)] backdrop-blur md:flex",
            isSidebarCollapsed ? "w-20" : "w-[280px]"
          )}
        >
          <SidebarPanel
            compact={isSidebarCollapsed}
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            onCreateDocument={handleCreateDocument}
            onDeleteDocument={setDeleteDocumentId}
            onRenameDocument={openRenameDialog}
            onSelectDocument={handleSelectDocument}
            onToggleCollapse={() =>
              setIsSidebarCollapsed((previous) => !previous)
            }
          />
        </Card>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Card className="shrink-0 gap-0 overflow-hidden border-white/60 bg-white/82 py-0 shadow-[0_16px_60px_-30px_rgba(15,23,42,0.28)] backdrop-blur">
            <div className="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  aria-label="打开文档侧边栏"
                >
                  <Menu />
                </Button>

                <div className="min-w-0 flex-1">
                  <p className="text-[11px] uppercase tracking-[0.32em] text-slate-500">
                    Current Document
                  </p>
                  <Input
                    value={currentDocument.title}
                    onChange={(event) => handleTitleChange(event.target.value)}
                    onBlur={normalizeCurrentTitle}
                    placeholder="输入文档标题"
                    className="mt-2 h-auto rounded-none border-none bg-transparent px-0 py-0 text-xl font-semibold tracking-tight text-slate-900 shadow-none focus-visible:ring-0 sm:text-2xl"
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>最后编辑 {currentDocument.lastEditedLabel}</span>
                    <span className="hidden sm:inline">·</span>
                    <span>{actionNote}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                  字数 {wordCount.toLocaleString("zh-CN")}
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-amber-100 text-amber-950 hover:bg-amber-200"
                  onClick={handleGenerateAiContinuation}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="animate-spin" />
                      AI 续写中
                    </>
                  ) : (
                    <>
                      <Sparkles />
                      AI 续写
                    </>
                  )}
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button variant="outline" size="sm" aria-label="导出文档" />
                    }
                  >
                    <Download />
                    导出
                    <ChevronDown />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem
                      onClick={() => {
                        void handleExport("markdown");
                      }}
                    >
                      <FileDown />
                      导出为 Markdown
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        void handleExport("text");
                      }}
                    >
                      <FileText />
                      导出为 TXT
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        void handleExport("copy");
                      }}
                    >
                      <Copy />
                      复制正文
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </Card>

          <Card className="min-h-0 flex-1 gap-0 overflow-hidden border-white/60 bg-white/84 py-0 shadow-[0_18px_70px_-32px_rgba(15,23,42,0.3)] backdrop-blur">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">
                  Editor
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  直接编辑正文，AI 续写会在底部以打字机效果出现。
                </p>
              </div>
              <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
                <Sparkles className="size-4 text-amber-500" />
                连续点击会覆盖上一条 AI 建议
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1">
              <Textarea
                value={currentDocument.content}
                onChange={(event) => handleContentChange(event.target.value)}
                placeholder="在这里开始写作，你的草稿会自动同步到左侧文档列表。"
                className={cn(
                  "h-full min-h-full flex-1 resize-none border-0 bg-transparent px-5 py-5 text-[15px] leading-8 text-slate-700 shadow-none focus-visible:ring-0",
                  showAiPreview && "pb-44 sm:pb-48"
                )}
              />
              {showAiPreview && (
                <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-3xl border border-amber-200/70 bg-[linear-gradient(135deg,rgba(255,251,235,0.96),rgba(236,254,255,0.96))] p-4 shadow-[0_24px_50px_-24px_rgba(15,23,42,0.35)] sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
                    <Sparkles className="size-4 text-amber-500" />
                    AI 续写建议
                    {isGenerating && (
                      <span className="font-normal tracking-normal text-slate-400">
                        正在生成中
                      </span>
                    )}
                  </div>
                  <p className="max-h-32 overflow-y-auto whitespace-pre-wrap pr-2 text-sm leading-7 text-slate-700 sm:max-h-36">
                    {aiPreview}
                    <span
                      className={cn(
                        "ml-1 inline-block h-4 w-px bg-slate-400 align-middle",
                        isGenerating ? "animate-pulse" : "opacity-0"
                      )}
                    />
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[min(88vw,320px)] gap-0 border-r border-slate-200 bg-[#f6f8fb] p-0 sm:max-w-[320px]"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>文档列表</SheetTitle>
            <SheetDescription>选择一个文档或新建文档。</SheetDescription>
          </SheetHeader>
          <SidebarPanel
            compact={false}
            isMobile
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            onClose={() => setIsMobileSidebarOpen(false)}
            onCreateDocument={handleCreateDocument}
            onDeleteDocument={setDeleteDocumentId}
            onRenameDocument={openRenameDialog}
            onSelectDocument={handleSelectDocument}
          />
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(renameDocumentId)}
        onOpenChange={(open) => {
          if (!open) {
            setRenameDocumentId(null);
            setRenameDraftTitle("");
          }
        }}
      >
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitRename();
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>重命名文档</DialogTitle>
              <DialogDescription>
                {renameTarget
                  ? `更新「${renameTarget.title || "未命名文档"}」的标题。`
                  : "输入新的文档名称。"}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <label
                htmlFor="rename-document-input"
                className="text-sm font-medium text-slate-700"
              >
                文档标题
              </label>
              <Input
                id="rename-document-input"
                value={renameDraftTitle}
                onChange={(event) => setRenameDraftTitle(event.target.value)}
                autoFocus
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRenameDocumentId(null);
                  setRenameDraftTitle("");
                }}
              >
                取消
              </Button>
              <Button type="submit">保存</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteDocumentId)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteDocumentId(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除文档</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `确定删除「${deleteTarget.title || "未命名文档"}」吗？此操作不可撤销。`
                : "此操作不可撤销。"}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDocumentId(null)}
            >
              取消
            </Button>
            <Button variant="destructive" onClick={confirmDeleteDocument}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
