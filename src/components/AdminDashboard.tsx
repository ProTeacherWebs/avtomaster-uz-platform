"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { formatUzs, formatDuration, cn } from "@/lib/format";

type AdminTab = "feedback" | "faq" | "messages" | "services" | "content";

interface ContentItem {
  key: string;
  value: string;
  label: string;
}

interface AdminService {
  id: number;
  category: string;
  name: string;
  description: string;
  priceUzs: number;
  durationMin: number;
  isActive: boolean;
  sortOrder: number;
}

interface AdminFaq {
  id: number;
  question: string;
  answer: string;
  keywords: string;
  source: string;
  isActive: boolean;
}

interface AdminMessage {
  id: number;
  sessionId: string;
  role: string;
  content: string;
  source: string;
  isEdited: boolean;
  createdAt: string;
}

interface AdminFeedback {
  id: number;
  name: string;
  phone: string;
  carModel: string;
  serviceName: string;
  message: string;
  source: string;
  status: "new" | "in_progress" | "done" | "cancelled";
  telegramSent: boolean;
  createdAt: string;
}

const STATUS_LABELS: Record<AdminFeedback["status"], string> = {
  new: "Новая",
  in_progress: "В работе",
  done: "Завершена",
  cancelled: "Отменена",
};

interface AdminDashboardProps {
  initialAuthenticated: boolean;
}

export function AdminDashboard({ initialAuthenticated }: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("feedback");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [servicesList, setServicesList] = useState<AdminService[]>([]);
  const [faqList, setFaqList] = useState<AdminFaq[]>([]);
  const [messagesList, setMessagesList] = useState<AdminMessage[]>([]);
  const [feedbackList, setFeedbackList] = useState<AdminFeedback[]>([]);

  // New Service form
  const [newSvc, setNewSvc] = useState({
    category: "ТО и масла",
    name: "",
    description: "",
    priceUzs: "200000",
    durationMin: "45",
  });

  // New FAQ form
  const [newFaq, setNewFaq] = useState({
    question: "",
    answer: "",
    keywords: "",
  });

  // Inline edit states
  const [editingFaqId, setEditingFaqId] = useState<number | null>(null);
  const [editingFaqDraft, setEditingFaqDraft] = useState({
    question: "",
    answer: "",
    keywords: "",
  });

  const [editingMsgId, setEditingMsgId] = useState<number | null>(null);
  const [editingMsgText, setEditingMsgText] = useState("");

  const [editingSvcId, setEditingSvcId] = useState<number | null>(null);
  const [editingSvcPrice, setEditingSvcPrice] = useState("");
  const [editingSvcName, setEditingSvcName] = useState("");

  const flashNotice = useCallback((text: string) => {
    setNotice(text);
    setTimeout(() => {
      setNotice((prev) => (prev === text ? null : prev));
    }, 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes, fRes, mRes, fbRes] = await Promise.all([
        fetch("/api/admin/content"),
        fetch("/api/admin/services"),
        fetch("/api/admin/faq"),
        fetch("/api/admin/messages"),
        fetch("/api/admin/feedback"),
      ]);

      if (cRes.status === 401) {
        setAuthenticated(false);
        return;
      }

      if (cRes.ok) {
        const data = (await cRes.json()) as { items: ContentItem[] };
        setContentItems(data.items);
      }
      if (sRes.ok) {
        const data = (await sRes.json()) as { services: AdminService[] };
        setServicesList(data.services);
      }
      if (fRes.ok) {
        const data = (await fRes.json()) as { entries: AdminFaq[] };
        setFaqList(data.entries);
      }
      if (mRes.ok) {
        const data = (await mRes.json()) as { messages: AdminMessage[] };
        setMessagesList(data.messages);
      }
      if (fbRes.ok) {
        const data = (await fbRes.json()) as { requests: AdminFeedback[] };
        setFeedbackList(data.requests);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    (async () => {
      if (!cancelled) {
        await loadAll();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated, loadAll]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setAuthenticated(true);
        setPassword("");
      } else {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setLoginError(err?.error || "Неверный пароль.");
      }
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
  }

  async function saveContent(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: contentItems.map((i) => ({ key: i.key, value: i.value })),
      }),
    });
    if (res.ok) {
      flashNotice("Контент сайта обновлён и сразу доступен на главной странице.");
    }
  }

  async function addService(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: newSvc.category,
        name: newSvc.name,
        description: newSvc.description,
        priceUzs: Number(newSvc.priceUzs) || 0,
        durationMin: Number(newSvc.durationMin) || 30,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { service: AdminService };
      setServicesList((prev) => [...prev, data.service]);
      setNewSvc({
        category: newSvc.category,
        name: "",
        description: "",
        priceUzs: "200000",
        durationMin: "45",
      });
      flashNotice("Услуга добавлена в прайс-лист.");
    }
  }

  async function saveServiceEdit(id: number) {
    const res = await fetch(`/api/admin/services/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingSvcName.trim(),
        priceUzs: Number(editingSvcPrice) || 0,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { service: AdminService };
      setServicesList((prev) =>
        prev.map((s) => (s.id === id ? data.service : s))
      );
      setEditingSvcId(null);
      flashNotice("Цена и название услуги обновлены.");
    }
  }

  async function deleteService(id: number) {
    const res = await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
    if (res.ok) {
      setServicesList((prev) => prev.filter((s) => s.id !== id));
      flashNotice("Услуга удалена.");
    }
  }

  async function addFaq(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/faq", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newFaq),
    });
    if (res.ok) {
      const data = (await res.json()) as { entry: AdminFaq };
      setFaqList((prev) => [data.entry, ...prev]);
      setNewFaq({ question: "", answer: "", keywords: "" });
      flashNotice("Вопрос-ответ добавлен в базу знаний AI-ассистента.");
    }
  }

  async function saveFaqEdit(id: number) {
    const res = await fetch(`/api/admin/faq/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingFaqDraft),
    });
    if (res.ok) {
      const data = (await res.json()) as { entry: AdminFaq };
      setFaqList((prev) => prev.map((f) => (f.id === id ? data.entry : f)));
      setEditingFaqId(null);
      flashNotice("Запись базы знаний обновлена.");
    }
  }

  async function toggleFaqActive(item: AdminFaq) {
    const res = await fetch(`/api/admin/faq/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      const data = (await res.json()) as { entry: AdminFaq };
      setFaqList((prev) => prev.map((f) => (f.id === item.id ? data.entry : f)));
    }
  }

  async function deleteFaq(id: number) {
    const res = await fetch(`/api/admin/faq/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFaqList((prev) => prev.filter((f) => f.id !== id));
      flashNotice("Запись удалена из базы знаний.");
    }
  }

  async function saveMessageEdit(id: number) {
    const res = await fetch(`/api/chat/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editingMsgText }),
    });
    if (res.ok) {
      const data = (await res.json()) as { message: AdminMessage };
      setMessagesList((prev) =>
        prev.map((m) => (m.id === id ? data.message : m))
      );
      setEditingMsgId(null);
      flashNotice("Сообщение отредактировано.");
    }
  }

  async function deleteMessage(id: number) {
    const res = await fetch(`/api/chat/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessagesList((prev) => prev.filter((m) => m.id !== id));
      flashNotice("Сообщение удалено.");
    }
  }

  async function updateFeedbackStatus(
    id: number,
    status: AdminFeedback["status"]
  ) {
    const res = await fetch(`/api/admin/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { request: AdminFeedback };
      setFeedbackList((prev) =>
        prev.map((r) => (r.id === id ? data.request : r))
      );
      flashNotice("Статус заявки обновлён.");
    }
  }

  async function deleteFeedback(id: number) {
    const res = await fetch(`/api/admin/feedback/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedbackList((prev) => prev.filter((r) => r.id !== id));
      flashNotice("Заявка удалена.");
    }
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--surface-canvas)]">
        <div className="w-full max-w-md bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-mono text-[var(--ink-secondary)]">
              AvtoMaster UZ / Управление
            </p>
            <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
              Вход в админ-панель
            </h1>
            <p className="text-sm text-[var(--ink-secondary)]">
              Управляйте ценами в сумах, текстами сайта, базой ответов AI и заявками.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Пароль администратора
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Введите пароль"
                className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm"
              />
            </div>

            {loginError && (
              <p
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
              >
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isLoggingIn ? "Проверка..." : "Войти в панель"}
            </button>
          </form>

          <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--ink-secondary)]">
            <Link href="/" className="hover:text-[var(--ink-primary)] underline">
              Вернуться на сайт
            </Link>
            <span className="font-mono">ADMIN_PASSWORD</span>
          </div>
        </div>
      </div>
    );
  }

  const navGroups: Array<{
    group: string;
    items: Array<{ id: AdminTab; label: string; count?: number }>;
  }> = [
    {
      group: "Клиенты",
      items: [
        { id: "feedback", label: "Заявки с сайта и TG", count: feedbackList.length },
      ],
    },
    {
      group: "AI-ассистент",
      items: [
        { id: "faq", label: "База знаний (FAQ)", count: faqList.length },
        { id: "messages", label: "Сообщения чата", count: messagesList.length },
      ],
    },
    {
      group: "Сайт и прайс",
      items: [
        { id: "services", label: "Услуги и цены (UZS)", count: servicesList.length },
        { id: "content", label: "Тексты и контакты" },
      ],
    },
  ];

  const navContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <div className="px-2">
          <Link href="/" className="text-base font-extrabold text-[var(--ink-primary)]">
            AvtoMaster UZ
          </Link>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">Панель управления</p>
        </div>

        <nav aria-label="Разделы админ-панели" className="space-y-5">
          {navGroups.map((g) => (
            <div key={g.group} className="space-y-1">
              <p className="px-2.5 text-xs font-medium text-[var(--ink-secondary)]">
                {g.group}
              </p>
              {g.items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm transition-colors cursor-pointer text-left",
                      active
                        ? "bg-[var(--surface-dark)] text-white font-semibold"
                        : "text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                    )}
                  >
                    <span>{item.label}</span>
                    {typeof item.count === "number" && (
                      <span
                        className={cn(
                          "font-mono text-xs px-1.5 py-0.5 rounded",
                          active
                            ? "bg-neutral-700 text-neutral-100"
                            : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2">
        <Link
          href="/"
          className="block w-full text-center px-3 py-2 rounded-md text-xs font-medium border border-[var(--border-hairline)] hover:border-[var(--ink-primary)]"
        >
          Открыть сайт
        </Link>
        <Link
          href="/tg"
          className="block w-full text-center px-3 py-2 rounded-md text-xs font-medium border border-[var(--border-hairline)] hover:border-[var(--ink-primary)]"
        >
          Открыть Telegram Mini App
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-3 py-2 rounded-md text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
        >
          Выйти
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[var(--surface-card)] border-r border-[var(--border-hairline)] p-4">
        <div className="sticky top-4 h-[calc(100vh-2rem)]">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[var(--surface-card)] p-4 h-full z-10 shadow-xl">
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[var(--surface-card)] border-b border-[var(--border-hairline)] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label="Открыть меню разделов"
              onClick={() => setMobileMenuOpen((p) => !p)}
              className="lg:hidden px-3 py-1.5 rounded-md border border-[var(--border-hairline)] text-sm font-medium"
            >
              Меню
            </button>
            <h1 className="text-lg font-bold text-[var(--ink-primary)]">
              {activeTab === "feedback" && "Заявки обратной связи"}
              {activeTab === "faq" && "База знаний AI-ассистента (FAQ)"}
              {activeTab === "messages" && "История сообщений чата"}
              {activeTab === "services" && "Услуги и цены в узбекских сумах"}
              {activeTab === "content" && "Контент и контакты сайта"}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="text-xs font-medium px-3 py-1.5 rounded-md border border-[var(--border-hairline)] hover:border-[var(--ink-primary)] cursor-pointer"
          >
            {loading ? "Обновление..." : "Обновить данные"}
          </button>
        </header>

        <main className="p-4 sm:p-8 max-w-5xl w-full space-y-6">
          {notice && (
            <div
              role="status"
              data-testid="admin-notice"
              className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3"
            >
              {notice}
            </div>
          )}

          {/* TAB: FEEDBACK */}
          {activeTab === "feedback" && (
            <section className="space-y-4">
              {feedbackList.length === 0 ? (
                <div className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-8 text-sm text-[var(--ink-secondary)]">
                  Заявок пока нет. Новые обращения с формы на сайте и из Telegram Mini App появятся здесь автоматически.
                </div>
              ) : (
                <div className="space-y-3">
                  {feedbackList.map((req) => (
                    <div
                      key={req.id}
                      data-testid={`feedback-item-${req.id}`}
                      className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {req.name}
                          </span>
                          <a
                            href={`tel:${req.phone.replace(/\s+/g, "")}`}
                            className="font-mono text-sm text-[var(--ink-primary)] underline"
                          >
                            {req.phone}
                          </a>
                          <span className="text-xs px-2 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                            {req.source === "telegram_mini_app"
                              ? "Telegram Mini App"
                              : "Сайт"}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
                            {req.telegramSent ? "Отправлено в TG" : "TG не настроен"}
                          </span>
                        </div>
                        {req.carModel && (
                          <p className="text-sm text-[var(--ink-primary)]">
                            Авто: {req.carModel}
                          </p>
                        )}
                        {req.serviceName && (
                          <p className="text-sm text-[var(--ink-secondary)]">
                            Услуга: {req.serviceName}
                          </p>
                        )}
                        {req.message && (
                          <p className="text-sm text-[var(--ink-secondary)]">
                            {req.message}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Статус заявки ${req.id}`}
                          value={req.status}
                          onChange={(e) =>
                            void updateFeedbackStatus(
                              req.id,
                              e.target.value as AdminFeedback["status"]
                            )
                          }
                          className="text-xs px-2.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)]"
                        >
                          {(
                            Object.keys(STATUS_LABELS) as Array<
                              AdminFeedback["status"]
                            >
                          ).map((st) => (
                            <option key={st} value={st}>
                              {STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void deleteFeedback(req.id)}
                          className="text-xs px-2.5 py-2 rounded-md border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: FAQ */}
          {activeTab === "faq" && (
            <section className="space-y-6">
              <form
                onSubmit={addFaq}
                className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4"
              >
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Добавить вопрос и ответ в базу знаний
                </h2>
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={newFaq.question}
                    onChange={(e) =>
                      setNewFaq((p) => ({ ...p, question: e.target.value }))
                    }
                    placeholder="Вопрос клиента (например: Делаете ли замену свечей?)"
                    className="w-full px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={newFaq.answer}
                    onChange={(e) =>
                      setNewFaq((p) => ({ ...p, answer: e.target.value }))
                    }
                    placeholder="Ответ автосервиса (с ценой в узбекских сумах)"
                    className="w-full px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
                  />
                  <input
                    type="text"
                    value={newFaq.keywords}
                    onChange={(e) =>
                      setNewFaq((p) => ({ ...p, keywords: e.target.value }))
                    }
                    placeholder="Ключевые слова через запятую (свечи, зажигание)"
                    className="w-full px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] cursor-pointer"
                >
                  Сохранить в базу знаний
                </button>
              </form>

              <div className="space-y-3">
                {faqList.map((item) => {
                  const isEditing = editingFaqId === item.id;
                  return (
                    <div
                      key={item.id}
                      data-testid={`faq-item-${item.id}`}
                      className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={editingFaqDraft.question}
                            onChange={(e) =>
                              setEditingFaqDraft((p) => ({
                                ...p,
                                question: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded border border-[var(--border-hairline)] text-sm"
                          />
                          <textarea
                            rows={3}
                            value={editingFaqDraft.answer}
                            onChange={(e) =>
                              setEditingFaqDraft((p) => ({
                                ...p,
                                answer: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded border border-[var(--border-hairline)] text-sm"
                          />
                          <input
                            type="text"
                            value={editingFaqDraft.keywords}
                            onChange={(e) =>
                              setEditingFaqDraft((p) => ({
                                ...p,
                                keywords: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded border border-[var(--border-hairline)] text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void saveFaqEdit(item.id)}
                              className="px-3 py-1.5 rounded bg-[var(--accent-signal)] text-white text-xs font-semibold cursor-pointer"
                            >
                              Сохранить
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingFaqId(null)}
                              className="px-3 py-1.5 rounded border border-[var(--border-hairline)] text-xs cursor-pointer"
                            >
                              Отмена
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-[var(--ink-primary)] text-sm">
                                  {item.question}
                                </h3>
                                <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                                  {item.source === "ai"
                                    ? "Сохранено AI"
                                    : "Из админки"}
                                </span>
                                {!item.isActive && (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                    Отключено
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-[var(--ink-secondary)]">
                                {item.answer}
                              </p>
                              {item.keywords && (
                                <p className="text-xs font-mono text-[var(--ink-secondary)]">
                                  Ключевые слова: {item.keywords}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void toggleFaqActive(item)}
                                className="text-xs px-2.5 py-1.5 rounded border border-[var(--border-hairline)] hover:border-[var(--ink-primary)] cursor-pointer"
                              >
                                {item.isActive ? "Отключить" : "Включить"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingFaqId(item.id);
                                  setEditingFaqDraft({
                                    question: item.question,
                                    answer: item.answer,
                                    keywords: item.keywords,
                                  });
                                }}
                                className="text-xs px-2.5 py-1.5 rounded border border-[var(--border-hairline)] hover:border-[var(--ink-primary)] cursor-pointer"
                              >
                                Изменить
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteFaq(item.id)}
                                className="text-xs px-2.5 py-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                Удалить
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB: CHAT MESSAGES */}
          {activeTab === "messages" && (
            <section className="space-y-3">
              {messagesList.length === 0 ? (
                <div className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-8 text-sm text-[var(--ink-secondary)]">
                  История сообщений пуста. Когда клиенты зададут вопросы AI-ассистенту, переписка появится здесь для модерации.
                </div>
              ) : (
                messagesList.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {msg.role === "user" ? "Клиент" : "Ассистент"}
                        </span>
                        <span className="font-mono">
                          сессия: {msg.sessionId.slice(0, 14)}
                        </span>
                        {msg.source !== "user" && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)]">
                            {msg.source === "db" ? "Из БД" : "AI"}
                          </span>
                        )}
                        {msg.isEdited && <span>(изменено)</span>}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditingMsgText(msg.content);
                          }}
                          className="underline hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          Изменить
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteMessage(msg.id)}
                          className="underline text-red-700 cursor-pointer"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>

                    {editingMsgId === msg.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={editingMsgText}
                          onChange={(e) => setEditingMsgText(e.target.value)}
                          className="w-full px-3 py-2 rounded border border-[var(--border-hairline)] text-sm"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void saveMessageEdit(msg.id)}
                            className="px-3 py-1.5 rounded bg-[var(--accent-signal)] text-white text-xs font-semibold cursor-pointer"
                          >
                            Сохранить
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="px-3 py-1.5 rounded border border-[var(--border-hairline)] text-xs cursor-pointer"
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--ink-primary)] whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    )}
                  </div>
                ))
              )}
            </section>
          )}

          {/* TAB: SERVICES */}
          {activeTab === "services" && (
            <section className="space-y-6">
              <form
                onSubmit={addService}
                className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4"
              >
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Добавить услугу (цена в сумах)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newSvc.category}
                    onChange={(e) =>
                      setNewSvc((p) => ({ ...p, category: e.target.value }))
                    }
                    placeholder="Категория (Ходовая, ТО и масла...)"
                    className="px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newSvc.name}
                    onChange={(e) =>
                      setNewSvc((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Название услуги"
                    className="px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    step={10000}
                    value={newSvc.priceUzs}
                    onChange={(e) =>
                      setNewSvc((p) => ({ ...p, priceUzs: e.target.value }))
                    }
                    placeholder="Цена в сумах (например, 250000)"
                    className="px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm font-mono"
                  />
                  <input
                    type="number"
                    required
                    min={5}
                    value={newSvc.durationMin}
                    onChange={(e) =>
                      setNewSvc((p) => ({ ...p, durationMin: e.target.value }))
                    }
                    placeholder="Длительность (мин)"
                    className="px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm font-mono"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={newSvc.description}
                  onChange={(e) =>
                    setNewSvc((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Краткое описание состава работ"
                  className="w-full px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] cursor-pointer"
                >
                  Добавить услугу
                </button>
              </form>

              <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl bg-[var(--surface-card)] overflow-hidden">
                {servicesList.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {editingSvcId === svc.id ? (
                      <div className="flex-1 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editingSvcName}
                          onChange={(e) => setEditingSvcName(e.target.value)}
                          className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-[var(--border-hairline)] text-sm"
                        />
                        <input
                          type="number"
                          value={editingSvcPrice}
                          onChange={(e) => setEditingSvcPrice(e.target.value)}
                          className="w-36 px-3 py-1.5 rounded border border-[var(--border-hairline)] text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => void saveServiceEdit(svc.id)}
                          className="px-3 py-1.5 rounded bg-[var(--accent-signal)] text-white text-xs font-semibold cursor-pointer"
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSvcId(null)}
                          className="px-3 py-1.5 rounded border border-[var(--border-hairline)] text-xs cursor-pointer"
                        >
                          Отмена
                        </button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="text-sm font-semibold text-[var(--ink-primary)]">
                            {svc.name}
                          </p>
                          <p className="text-xs text-[var(--ink-secondary)]">
                            {svc.category} · {formatDuration(svc.durationMin)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-semibold">
                            {formatUzs(svc.priceUzs)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSvcId(svc.id);
                              setEditingSvcName(svc.name);
                              setEditingSvcPrice(String(svc.priceUzs));
                            }}
                            className="text-xs px-2.5 py-1.5 rounded border border-[var(--border-hairline)] cursor-pointer"
                          >
                            Изменить
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteService(svc.id)}
                            className="text-xs px-2.5 py-1.5 rounded border border-red-200 text-red-700 cursor-pointer"
                          >
                            Удалить
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB: SITE CONTENT */}
          {activeTab === "content" && (
            <form
              onSubmit={saveContent}
              className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-6 space-y-5"
            >
              {contentItems.map((item) => (
                <div key={item.key} className="space-y-1.5">
                  <label
                    htmlFor={`content-${item.key}`}
                    className="block text-sm font-medium text-[var(--ink-primary)]"
                  >
                    {item.label}
                  </label>
                  <textarea
                    id={`content-${item.key}`}
                    rows={item.value.length > 80 ? 3 : 1}
                    value={item.value}
                    onChange={(e) =>
                      setContentItems((prev) =>
                        prev.map((c) =>
                          c.key === item.key ? { ...c, value: e.target.value } : c
                        )
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm"
                  />
                </div>
              ))}

              <button
                type="submit"
                className="px-5 py-2.5 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] cursor-pointer"
              >
                Сохранить изменения на сайте
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
