"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  DEFAULT_FAQ_ENTRIES,
  type ChatMessageItem,
} from "@/lib/default-data";
import { cn } from "@/lib/format";

const STORAGE_SESSION_KEY = "avtomaster_chat_session_id";

const QUICK_PROMPTS = [
  "Сколько стоит замена масла в двигателе?",
  "Какой у вас график работы и адрес?",
  "Делаете ли вы 3D развал-схождение?",
];

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = window.localStorage.getItem(STORAGE_SESSION_KEY);
  if (!id) {
    id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem(STORAGE_SESSION_KEY, id);
  }
  return id;
}

function matchLocalFaq(question: string): { answer: string; source: "db" | "ai" } {
  const normalized = question.toLowerCase();
  for (const item of DEFAULT_FAQ_ENTRIES) {
    const tokens = item.keywords
      .toLowerCase()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (
      normalized.includes(item.question.toLowerCase().slice(0, 16)) ||
      tokens.some((kw) => kw.length >= 3 && normalized.includes(kw))
    ) {
      return { answer: item.answer, source: "db" };
    }
  }
  return {
    answer:
      "Спасибо за вопрос. Для точного расчёта по вашей модели автомобиля оставьте заявку в форме на сайте или позвоните по номеру +998 71 200 45 67.",
    source: "ai",
  };
}

interface AiAssistantWidgetProps {
  embedded?: boolean;
}

export function AiAssistantWidget({ embedded = false }: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(embedded);
  const sessionIdRef = useRef<string>("");
  const tempIdRef = useRef<number>(-1);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const sid = getOrCreateSessionId();
    sessionIdRef.current = sid;

    fetch(`/api/chat?sessionId=${encodeURIComponent(sid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: ChatMessageItem[] } | null) => {
        if (active && data && Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      })
      .catch(() => {
        // Backend may not be attached in Stage 2 preview
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  async function handleSend(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || isSending) return;

    const activeSession = sessionIdRef.current || getOrCreateSessionId();
    sessionIdRef.current = activeSession;

    setInput("");
    setErrorText(null);
    setIsSending(true);

    const tempUserId = tempIdRef.current--;
    const optimisticUser: ChatMessageItem = {
      id: tempUserId,
      sessionId: activeSession,
      role: "user",
      content: text,
      source: "user",
      isEdited: false,
      createdAt: "",
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: activeSession, message: text }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          userMessage: ChatMessageItem;
          assistantMessage: ChatMessageItem;
        };
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempUserId),
          data.userMessage,
          data.assistantMessage,
        ]);
      } else if (res.status === 404) {
        const local = matchLocalFaq(text);
        const fallbackAssistant: ChatMessageItem = {
          id: tempIdRef.current--,
          sessionId: activeSession,
          role: "assistant",
          content: local.answer,
          source: local.source,
          isEdited: false,
          createdAt: "",
        };
        setMessages((prev) => [...prev, fallbackAssistant]);
      } else {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorText(err?.error || "Не удалось получить ответ. Попробуйте повторить запрос.");
      }
    } catch {
      const local = matchLocalFaq(text);
      const fallbackAssistant: ChatMessageItem = {
        id: tempIdRef.current--,
        sessionId: activeSession,
        role: "assistant",
        content: local.answer,
        source: local.source,
        isEdited: false,
        createdAt: "",
      };
      setMessages((prev) => [...prev, fallbackAssistant]);
    } finally {
      setIsSending(false);
    }
  }

  function startEdit(msg: ChatMessageItem) {
    setEditingId(msg.id);
    setEditingText(msg.content);
  }

  async function saveEdit(id: number) {
    const trimmed = editingText.trim();
    if (!trimmed) return;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, content: trimmed, isEdited: true } : m
      )
    );
    setEditingId(null);
    setEditingText("");

    try {
      await fetch(`/api/chat/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });
    } catch {
      // Offline/local fallback already applied
    }
  }

  async function deleteMessage(id: number) {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditingText("");
    }
    try {
      await fetch(`/api/chat/${id}`, { method: "DELETE" });
    } catch {
      // Offline/local fallback already applied
    }
  }

  const chatPanel = (
    <div
      data-testid="ai-assistant-panel"
      className={cn(
        "flex flex-col bg-[var(--surface-card)] border border-[var(--border-hairline)] overflow-hidden",
        embedded
          ? "w-full h-[540px] rounded-xl"
          : "w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[80vh] rounded-xl shadow-2xl"
      )}
    >
      <div className="bg-[var(--surface-dark)] text-[var(--ink-on-dark)] px-4 py-3.5 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold leading-tight">Консультант AvtoMaster</p>
          <p className="text-xs text-neutral-400 mt-0.5">
            Цены в сумах, сроки ремонта, запись
          </p>
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Закрыть чат ассистента"
            className="text-xs px-2.5 py-1 rounded-md border border-neutral-700 text-neutral-300 hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Свернуть
          </button>
        )}
      </div>

      <div
        data-testid="ai-chat-messages"
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[var(--surface-canvas)]"
      >
        {messages.length === 0 ? (
          <div className="space-y-3">
            <div className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-lg p-3.5 text-sm text-[var(--ink-primary)]">
              Напишите вопрос по ремонту, замене масла или диагностике. Сначала проверяю базу ответов сервиса, а если вопроса там нет — отвечаю сам и сохраняю ответ для будущих обращений.
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                Частые вопросы:
              </p>
              <div className="flex flex-col gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSend(q)}
                    className="text-left text-xs px-3 py-2 rounded-md bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:border-[var(--ink-primary)] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const isEditing = editingId === msg.id;

              return (
                <motion.div
                  key={msg.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  data-testid={`chat-message-${msg.role}`}
                  className={cn(
                    "flex flex-col max-w-[90%]",
                    isUser ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                  <div
                    className={cn(
                      "rounded-lg px-3.5 py-2.5 text-sm leading-relaxed border",
                      isUser
                        ? "bg-[var(--surface-dark)] text-[var(--ink-on-dark)] border-transparent"
                        : "bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-hairline)]"
                    )}
                  >
                    {isEditing ? (
                      <div className="space-y-2 min-w-[220px]">
                        <textarea
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          rows={3}
                          aria-label="Редактировать текст сообщения"
                          className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] p-2 text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="text-xs px-2 py-1 rounded border border-neutral-500 text-neutral-300 hover:bg-neutral-700 cursor-pointer"
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            onClick={() => void saveEdit(msg.id)}
                            className="text-xs px-2.5 py-1 rounded bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] cursor-pointer"
                          >
                            Сохранить
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--ink-secondary)] px-1">
                    {!isUser && (
                      <span>
                        {msg.source === "db" ? "База сервиса" : "AI-консультант"}
                      </span>
                    )}
                    {msg.isEdited && <span>(изменено)</span>}
                    {!isEditing && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(msg)}
                          className="hover:text-[var(--ink-primary)] underline-offset-2 hover:underline cursor-pointer"
                        >
                          Изменить
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteMessage(msg.id)}
                          className="hover:text-red-700 underline-offset-2 hover:underline cursor-pointer"
                        >
                          Удалить
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {isSending && (
          <div className="text-xs text-[var(--ink-secondary)] px-1">
            Подбираю ответ...
          </div>
        )}
        {errorText && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {errorText}
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-3 bg-[var(--surface-card)] border-t border-[var(--border-hairline)] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Спросите о цене или ремонте..."
          aria-label="Ваш вопрос автосервису"
          className="flex-1 text-sm px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white transition-colors"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="px-3.5 py-2 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] disabled:opacity-50 transition-colors cursor-pointer"
        >
          Отправить
        </button>
      </form>
    </div>
  );

  if (embedded) {
    return chatPanel;
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          >
            {chatPanel}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsOpen((prev) => !prev)}
        data-testid="ai-assistant-toggle"
        aria-expanded={isOpen}
        className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[var(--surface-dark)] text-[var(--ink-on-dark)] shadow-xl border border-neutral-700 hover:bg-[#23272b] transition-colors cursor-pointer"
      >
        <span
          className="w-2.5 h-2.5 rounded-full bg-[var(--accent-signal)]"
          aria-hidden="true"
        />
        <span className="text-sm font-semibold">
          {isOpen ? "Закрыть консультанта" : "AI-консультант сервиса"}
        </span>
      </motion.button>
    </div>
  );
}
