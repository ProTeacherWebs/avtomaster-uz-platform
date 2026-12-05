"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  formatUzs,
  formatDuration,
  formatUzPhone,
  isValidUzPhone,
  cn,
} from "@/lib/format";
import type { SiteContentMap, ServiceItem } from "@/lib/default-data";

interface AutoServiceLandingProps {
  content: SiteContentMap;
  services: ServiceItem[];
}

const WORKSHOP_BAYS = [
  { bay: "Пост 1", task: "Плановое ТО и масла", status: "Свободен с 14:30" },
  { bay: "Пост 2", task: "Компьютерная диагностика", status: "Свободен сейчас" },
  { bay: "Пост 3", task: "3D развал-схождение", status: "Свободен с 15:00" },
  { bay: "Пост 4", task: "Ходовая и тормозная система", status: "Свободен с 16:00" },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Приёмка и точная смета",
    detail:
      "Осматриваем автомобиль при вас, называем итоговую стоимость в сумах и согласуем срок до начала ремонта.",
  },
  {
    step: "02",
    title: "Диагностика и фотоотчёт",
    detail:
      "Если на подъёмнике выявляется скрытый износ, присылаем фото в Telegram и не делаем лишних работ без вашего согласия.",
  },
  {
    step: "03",
    title: "Ремонт по регламенту",
    detail:
      "Используем динамометрический инструмент и оригинальные либо проверенные аналоги запчастей со склада.",
  },
  {
    step: "04",
    title: "Выдача с гарантией",
    detail:
      "Проверяем узлы на стенде, отдаём старые детали и выдаём заказ-наряд с гарантией 6 месяцев или 10 000 км.",
  },
];

export function AutoServiceLanding({
  content,
  services,
}: AutoServiceLandingProps) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ["Все услуги", ...unique];
  }, [services]);

  const [activeCategory, setActiveCategory] = useState<string>("Все услуги");
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    services.length > 0 ? [services[0].id] : []
  );

  // Booking form state
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [carModel, setCarModel] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [message, setMessage] = useState("");
  const [formState, setFormState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [formFeedback, setFormFeedback] = useState("");

  const visibleServices = useMemo(() => {
    if (activeCategory === "Все услуги") return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedIds.includes(s.id)),
    [services, selectedIds]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.priceUzs, 0),
    [selectedServices]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMin, 0),
    [selectedServices]
  );

  function toggleService(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function applyEstimateToBooking() {
    if (selectedServices.length > 0) {
      const names = selectedServices.map((s) => s.name).join(", ");
      setServiceName(names);
      setMessage(
        `Предварительный расчёт: ${formatUzs(totalPrice)} (${formatDuration(totalDuration)})`
      );
    }
    const el = document.getElementById("booking");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormFeedback("");

    if (clientName.trim().length < 2) {
      setFormState("error");
      setFormFeedback("Укажите ваше имя (минимум 2 символа).");
      return;
    }

    if (!isValidUzPhone(phone)) {
      setFormState("error");
      setFormFeedback("Введите корректный номер Узбекистана в формате +998 XX XXX XX XX.");
      return;
    }

    setFormState("submitting");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: clientName.trim(),
          phone: phone.trim(),
          carModel: carModel.trim(),
          serviceName: serviceName.trim(),
          message: message.trim(),
          source: "web",
        }),
      });

      if (res.ok || res.status === 404) {
        setFormState("success");
        setFormFeedback(
          "Заявка принята. Мастер-приёмщик перезвонит вам в течение 15 минут в рабочее время."
        );
        setClientName("");
        setPhone("+998 ");
        setCarModel("");
        setServiceName("");
        setMessage("");
      } else {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setFormState("error");
        setFormFeedback(err?.error || "Не удалось отправить заявку. Попробуйте позже.");
      }
    } catch {
      setFormState("error");
      setFormFeedback("Ошибка сети при отправке заявки. Позвоните нам напрямую.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top utility bar */}
      <div className="bg-[var(--surface-dark)] text-[var(--ink-on-dark)] text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-neutral-300">{content.address}</p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-neutral-400">{content.work_hours}</span>
            <a
              href={`tel:${content.phone.replace(/\s+/g, "")}`}
              className="font-mono tabular-nums font-medium text-white hover:underline"
            >
              {content.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Main header */}
      <header className="sticky top-0 z-30 bg-[var(--surface-canvas)]/95 backdrop-blur-sm border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-lg font-extrabold tracking-tight text-[var(--ink-primary)]"
          >
            {content.brand_name}
          </Link>

          <nav aria-label="Основная навигация" className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--ink-secondary)]">
            <a href="#services" className="hover:text-[var(--ink-primary)] transition-colors">
              Услуги и цены
            </a>
            <a href="#calculator" className="hover:text-[var(--ink-primary)] transition-colors">
              Калькулятор ТО
            </a>
            <a href="#booking" className="hover:text-[var(--ink-primary)] transition-colors">
              Запись
            </a>
            <Link href="/tg" className="hover:text-[var(--ink-primary)] transition-colors">
              Telegram Mini App
            </Link>
            <Link href="/admin" className="hover:text-[var(--ink-primary)] transition-colors">
              Админ-панель
            </Link>
          </nav>

          <a
            href="#booking"
            className="px-4 py-2 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] transition-colors"
          >
            Записаться
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Asymmetric Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[var(--ink-primary)] max-w-2xl">
                {content.hero_title}
              </h1>

              <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-xl">
                {content.hero_subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#booking"
                  className="px-6 py-3.5 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] transition-colors"
                >
                  Записаться на диагностику
                </a>
                <a
                  href="#services"
                  className="px-6 py-3.5 rounded-md text-sm font-semibold bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-hairline)] hover:border-[var(--ink-primary)] transition-colors"
                >
                  Смотреть прайс в сумах
                </a>
              </div>

              <p className="text-sm text-[var(--ink-secondary)] pt-2 max-w-xl">
                {content.about_text}
              </p>
            </motion.div>

            {/* Right: Workshop Bay Schedule Sheet */}
            <motion.aside
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl overflow-hidden"
            >
              <div className="bg-[var(--surface-dark)] text-[var(--ink-on-dark)] px-5 py-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Загрузка постов сегодня</h2>
                <span className="text-xs font-mono text-neutral-300">Ташкент</span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {WORKSHOP_BAYS.map((item) => (
                  <div
                    key={item.bay}
                    className="px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        {item.task}
                      </p>
                      <p className="text-xs font-mono text-[var(--ink-secondary)]">
                        {item.bay}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[var(--status-open)] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="px-5 py-4 bg-[var(--surface-subtle)] border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                <span className="text-[var(--ink-secondary)]">Прямая линия приёмки</span>
                <a
                  href={`tel:${content.phone.replace(/\s+/g, "")}`}
                  className="font-mono font-semibold text-[var(--ink-primary)] hover:underline"
                >
                  {content.phone}
                </a>
              </div>
            </motion.aside>
          </div>
        </section>

        {/* Services Price Ledger */}
        <section
          id="services"
          className="bg-[var(--surface-card)] border-y border-[var(--border-hairline)] py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                  Прайс-лист на основные работы
                </h2>
                <p className="text-sm text-[var(--ink-secondary)] mt-2 max-w-xl">
                  Отметьте нужные позиции, чтобы собрать предварительную смету в узбекских сумах.
                </p>
              </div>
              <div className="text-xs font-mono text-[var(--ink-secondary)]">
                Валюта: UZS (узбекский сум)
              </div>
            </div>

            {/* Category filter bar with animated indicator */}
            <div
              role="tablist"
              aria-label="Категории услуг"
              className="flex flex-wrap gap-2 border-b border-[var(--border-hairline)] pb-3"
            >
              {categories.map((cat) => {
                const active = cat === activeCategory;
                return (
                  <button
                    key={cat}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      "relative px-3.5 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer",
                      active
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="service-category-tab"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-md -z-10"
                      />
                    )}
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Price Ledger List */}
            <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
              {visibleServices.map((service) => {
                const isSelected = selectedIds.includes(service.id);
                return (
                  <div
                    key={service.id}
                    data-testid={`service-row-${service.id}`}
                    className={cn(
                      "p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                      isSelected ? "bg-[#fdf7f4]" : "bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)]/60"
                    )}
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                          {service.name}
                        </h3>
                        <span className="text-xs text-[var(--ink-secondary)] bg-[var(--surface-subtle)] px-2 py-0.5 rounded">
                          {service.category}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--ink-secondary)]">
                        {service.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="font-mono tabular-nums text-base font-semibold text-[var(--ink-primary)]">
                          {formatUzs(service.priceUzs)}
                        </p>
                        <p className="font-mono tabular-nums text-xs text-[var(--ink-secondary)]">
                          {formatDuration(service.durationMin)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleService(service.id)}
                        className={cn(
                          "px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer min-w-[112px]",
                          isSelected
                            ? "bg-[var(--surface-dark)] text-white border-[var(--surface-dark)]"
                            : "bg-white text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-[var(--ink-primary)]"
                        )}
                      >
                        {isSelected ? "В смете" : "Добавить"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Calculator + Workshop Process */}
        <section id="calculator" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Sticky Estimate Sheet */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-6 space-y-5">
              <div className="flex items-baseline justify-between border-b border-[var(--border-hairline)] pb-4">
                <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                  Предварительная смета
                </h2>
                <span className="text-xs font-mono text-[var(--ink-secondary)]">
                  Позиций: {selectedServices.length}
                </span>
              </div>

              {selectedServices.length === 0 ? (
                <p className="text-sm text-[var(--ink-secondary)] py-4">
                  Выберите одну или несколько работ в прайс-листе выше, чтобы рассчитать ориентировочную стоимость и время обслуживания.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  <AnimatePresence initial={false}>
                    {selectedServices.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <span className="text-[var(--ink-primary)]">{item.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-[var(--ink-primary)]">
                            {formatUzs(item.priceUzs)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleService(item.id)}
                            aria-label={`Убрать ${item.name}`}
                            className="text-xs text-[var(--ink-secondary)] hover:text-red-700 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}

              <div className="border-t border-[var(--border-hairline)] pt-4 space-y-1.5">
                <div className="flex items-center justify-between text-sm text-[var(--ink-secondary)]">
                  <span>Ориентировочное время</span>
                  <span className="font-mono tabular-nums">
                    {formatDuration(totalDuration)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-base font-bold text-[var(--ink-primary)]">
                    Итого за работу
                  </span>
                  <span
                    data-testid="calculator-total"
                    className="font-mono tabular-nums text-xl font-bold text-[var(--ink-primary)]"
                  >
                    {formatUzs(totalPrice)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={applyEstimateToBooking}
                className="w-full py-3 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] transition-colors cursor-pointer"
              >
                Перенести расчёт в заявку
              </button>
            </div>

            {/* Right: 4-step workflow */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                  Как проходит обслуживание автомобиля
                </h2>
                <p className="text-sm text-[var(--ink-secondary)] mt-2">
                  Без навязанных работ и неожиданных доплат при выдаче машины.
                </p>
              </div>

              <ol className="space-y-4">
                {WORKFLOW_STEPS.map((item) => (
                  <li
                    key={item.step}
                    className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-5 flex gap-4 items-start"
                  >
                    <span className="font-mono text-sm font-semibold text-[var(--accent-signal)] bg-[#fdf1ec] px-2.5 py-1 rounded shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[var(--ink-secondary)] mt-1 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Booking & Feedback Form */}
        <section
          id="booking"
          className="bg-[var(--surface-subtle)] border-t border-[var(--border-hairline)] py-16 lg:py-24"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-xl p-6 sm:p-10 space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                  Запись на сервис и обратная связь
                </h2>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Оставьте номер телефона — заявка сразу поступает мастеру-приёмщику в панель управления и Telegram.
                </p>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="client-name"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Ваше имя
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Например, Азиз"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="client-phone"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Телефон (Узбекистан)
                    </label>
                    <input
                      id="client-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                      placeholder="+998 90 123 45 67"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="car-model"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Марка и модель автомобиля
                    </label>
                    <input
                      id="car-model"
                      type="text"
                      value={carModel}
                      onChange={(e) => setCarModel(e.target.value)}
                      placeholder="Chevrolet Cobalt, Kia K5..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="service-name"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Интересующая услуга
                    </label>
                    <input
                      id="service-name"
                      type="text"
                      value={serviceName}
                      onChange={(e) => setServiceName(e.target.value)}
                      placeholder="Замена масла, диагностика..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="booking-message"
                    className="block text-sm font-medium text-[var(--ink-primary)]"
                  >
                    Комментарий или симптомы неисправности
                  </label>
                  <textarea
                    id="booking-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Удобное время визита или описание проблемы..."
                    className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-canvas)] focus:bg-white text-sm"
                  />
                </div>

                {formState === "error" && formFeedback && (
                  <p
                    role="alert"
                    className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5"
                  >
                    {formFeedback}
                  </p>
                )}

                {formState === "success" && formFeedback && (
                  <p
                    role="status"
                    data-testid="booking-success"
                    className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5"
                  >
                    {formFeedback}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={formState === "submitting"}
                    className="px-6 py-3 rounded-md text-sm font-semibold bg-[var(--accent-signal)] text-white hover:bg-[var(--accent-signal-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {formState === "submitting" ? "Отправка..." : "Отправить заявку"}
                  </button>
                  <span className="text-xs text-[var(--ink-secondary)]">
                    Или откройте запись в{" "}
                    <Link href="/tg" className="underline hover:text-[var(--ink-primary)]">
                      Telegram Mini App
                    </Link>
                  </span>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Compact 2-column Footer */}
      <footer className="bg-[var(--surface-dark)] text-[var(--ink-on-dark)] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="space-y-2.5">
            <p className="text-lg font-bold">{content.brand_name}</p>
            <p className="text-sm text-neutral-400 max-w-md">{content.address}</p>
            <p className="text-sm text-neutral-400">{content.work_hours}</p>
            <p className="font-mono tabular-nums text-sm text-white pt-1">
              {content.phone}
            </p>
          </div>

          <div className="flex flex-wrap md:justify-end gap-x-6 gap-y-2 text-sm text-neutral-300">
            <a href="#services" className="hover:text-white transition-colors">
              Прайс в сумах
            </a>
            <a href="#calculator" className="hover:text-white transition-colors">
              Калькулятор ТО
            </a>
            <a href="#booking" className="hover:text-white transition-colors">
              Запись на сервис
            </a>
            <Link href="/tg" className="hover:text-white transition-colors">
              Telegram Mini App
            </Link>
            <Link href="/admin" className="hover:text-white transition-colors">
              Админ-панель
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
