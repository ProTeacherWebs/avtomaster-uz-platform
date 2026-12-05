"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  formatUzs,
  formatDuration,
  formatUzPhone,
  isValidUzPhone,
  cn,
} from "@/lib/format";
import type { SiteContentMap, ServiceItem } from "@/lib/default-data";
import { AiAssistantWidget } from "./AiAssistantWidget";

interface TelegramWebAppInstance {
  ready: () => void;
  expand: () => void;
  initDataUnsafe?: {
    user?: {
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

type MiniAppTab = "prices" | "booking" | "assistant";

interface TelegramMiniAppProps {
  content: SiteContentMap;
  services: ServiceItem[];
}

export function TelegramMiniApp({ content, services }: TelegramMiniAppProps) {
  const [tab, setTab] = useState<MiniAppTab>("prices");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [tgUserName, setTgUserName] = useState<string>("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [carModel, setCarModel] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [statusText, setStatusText] = useState("");

  useEffect(() => {
    const wa = window.Telegram?.WebApp;
    if (!wa) return;
    wa.ready();
    wa.expand();
    const first = wa.initDataUnsafe?.user?.first_name;
    if (first) {
      queueMicrotask(() => {
        setTgUserName(first);
        setName((prev) => prev || first);
      });
    }
  }, []);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedIds.includes(s.id)),
    [services, selectedIds]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.priceUzs, 0),
    [selectedServices]
  );

  function toggleService(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function proceedToBooking() {
    if (selectedServices.length > 0) {
      setServiceName(selectedServices.map((s) => s.name).join(", "));
      setMessage(`Расчёт из Telegram Mini App: ${formatUzs(totalPrice)}`);
    }
    setTab("booking");
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    setStatusText("");

    if (name.trim().length < 2) {
      setStatus("error");
      setStatusText("Укажите имя (минимум 2 символа).");
      return;
    }

    if (!isValidUzPhone(phone)) {
      setStatus("error");
      setStatusText("Введите номер в формате +998 XX XXX XX XX.");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          carModel: carModel.trim(),
          serviceName: serviceName.trim(),
          message: message.trim(),
          source: "telegram_mini_app",
        }),
      });

      if (res.ok) {
        setStatus("done");
        setStatusText(
          "Заявка отправлена в автосервис и продублирована мастеру в Telegram."
        );
        setPhone("+998 ");
        setCarModel("");
        setServiceName("");
        setMessage("");
        setSelectedIds([]);
      } else {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setStatus("error");
        setStatusText(err?.error || "Не удалось отправить заявку.");
      }
    } catch {
      setStatus("error");
      setStatusText("Ошибка соединения. Повторите попытку.");
    }
  }

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col max-w-lg mx-auto border-x border-[var(--border-hairline)]">
      {/* Compact Header */}
      <header className="bg-[var(--surface-dark)] text-[var(--ink-on-dark)] px-4 py-3.5 flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold leading-tight">{content.brand_name}</h1>
          <p className="text-xs text-neutral-400">
            {tgUserName ? `Здравствуйте, ${tgUserName}` : "Telegram Mini App · Ташкент"}
          </p>
        </div>
        <a
          href={`tel:${content.phone.replace(/\s+/g, "")}`}
          className="font-mono text-xs px-2.5 py-1.5 rounded bg-neutral-800 text-white"
        >
          {content.phone}
        </a>
      </header>

      {/* Segmented Navigation */}
      <nav
        aria-label="Навигация мини-приложения"
        className="grid grid-cols-3 bg-[var(--surface-card)] border-b border-[var(--border-hairline)] p-1.5 gap-1"
      >
        {(
          [
            { id: "prices", label: "Прайс UZS" },
            { id: "booking", label: "Запись" },
            { id: "assistant", label: "AI-чат" },
          ] as Array<{ id: MiniAppTab; label: string }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "relative py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "text-white"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="tg-active-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                  className="absolute inset-0 bg-[var(--surface-dark)] rounded-md"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <main className="flex-1 p-4 space-y-4 pb-24">
        {tab === "prices" && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--ink-secondary)]">
              Отметьте нужные работы для быстрого расчёта в узбекских сумах.
            </p>
            <div className="space-y-2">
              {services.map((svc) => {
                const selected = selectedIds.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleService(svc.id)}
                    className={cn(
                      "w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-3",
                      selected
                        ? "bg-[#fdf7f4] border-[var(--accent-signal)]"
                        : "bg-[var(--surface-card)] border-[var(--border-hairline)]"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        {svc.name}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                        {svc.category} · {formatDuration(svc.durationMin)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                        {formatUzs(svc.priceUzs)}
                      </p>
                      <p className="text-[11px] text-[var(--ink-secondary)]">
                        {selected ? "Выбрано" : "Выбрать"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "booking" && (
          <form
            onSubmit={submitBooking}
            className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-4 space-y-4"
            noValidate
          >
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              Быстрая запись в автосервис
            </h2>

            <div className="space-y-1">
              <label htmlFor="tg-name" className="text-xs font-medium">
                Имя
              </label>
              <input
                id="tg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ваше имя"
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tg-phone" className="text-xs font-medium">
                Телефон (+998)
              </label>
              <input
                id="tg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                placeholder="+998 98 750 00 05"
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tg-car" className="text-xs font-medium">
                Автомобиль
              </label>
              <input
                id="tg-car"
                type="text"
                value={carModel}
                onChange={(e) => setCarModel(e.target.value)}
                placeholder="Chevrolet Gentra, BYD Song..."
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tg-service" className="text-xs font-medium">
                Услуга
              </label>
              <input
                id="tg-service"
                type="text"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="Замена масла, диагностика..."
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tg-comment" className="text-xs font-medium">
                Комментарий
              </label>
              <textarea
                id="tg-comment"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Удобное время визита..."
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-sm"
              />
            </div>

            {status === "error" && statusText && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                {statusText}
              </p>
            )}
            {status === "done" && statusText && (
              <p
                data-testid="tg-booking-success"
                className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-2.5"
              >
                {statusText}
              </p>
            )}

            <button
              type="submit"
              disabled={status === "sending"}
              className="w-full py-3 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] disabled:opacity-60 cursor-pointer"
            >
              {status === "sending" ? "Отправка..." : "Отправить заявку"}
            </button>
          </form>
        )}

        {tab === "assistant" && <AiAssistantWidget embedded />}
      </main>

      {/* Sticky Bottom Summary Bar on Prices Tab */}
      {tab === "prices" && selectedServices.length > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[var(--surface-dark)] text-white px-4 py-3 flex items-center justify-between gap-3 border-t border-neutral-800">
          <div>
            <p className="text-[11px] text-neutral-400">
              Выбрано работ: {selectedServices.length}
            </p>
            <p className="font-mono text-sm font-bold">{formatUzs(totalPrice)}</p>
          </div>
          <button
            type="button"
            onClick={proceedToBooking}
            className="px-4 py-2 rounded-md text-xs font-semibold bg-[var(--accent-signal)] text-white cursor-pointer"
          >
            Перейти к записи
          </button>
        </div>
      )}

      <footer className="px-4 py-3 border-t border-[var(--border-hairline)] text-center text-xs text-[var(--ink-secondary)]">
        <Link href="/" className="underline hover:text-[var(--ink-primary)]">
          Полная версия сайта
        </Link>
      </footer>
    </div>
  );
}
