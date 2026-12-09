"use client";

import { useEffect, useState, useMemo } from "react";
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

const MODAL_SPRING = {
  type: "spring" as const,
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

interface PricingDialogProps {
  open: boolean;
  onClose: () => void;
  services: ServiceItem[];
  selectedIds: number[];
  onToggleService: (id: number) => void;
  onProceedToBooking: (serviceSummary: string, estimateNote: string) => void;
}

export function PricingDialog({
  open,
  onClose,
  services,
  selectedIds,
  onToggleService,
  onProceedToBooking,
}: PricingDialogProps) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ["Все услуги", ...unique];
  }, [services]);
  const [activeCategory, setActiveCategory] = useState("Все услуги");

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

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

  function handleTransfer() {
    const names = selectedServices.map((s) => s.name).join(", ");
    const note =
      selectedServices.length > 0
        ? `Предварительная смета: ${formatUzs(totalPrice)} (${formatDuration(totalDuration)})`
        : "";
    onProceedToBooking(names, note);
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pricing-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
        >
          {/* Smooth backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0b0d0f]/80 backdrop-blur-sm"
          />

          {/* Smooth spring modal sheet */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={MODAL_SPRING}
            className="relative z-10 w-[min(96vw,960px)] max-h-[88dvh] rounded-xl bg-[#16191c] text-[#f1f0ec] border border-[#2c3136] shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-[#2c3136] flex items-center justify-between gap-4">
              <div>
                <h2
                  id="pricing-dialog-title"
                  className="text-lg sm:text-xl font-bold tracking-tight text-[#f1f0ec]"
                >
                  Прайс-лист и калькулятор ТО
                </h2>
                <p className="text-xs text-[#9ea6ae] mt-0.5">
                  Все цены указаны в узбекских сумах (UZS) за работу мастера
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-md text-xs font-medium border border-[#3a4046] text-[#d4d8dc] hover:bg-[#23272c] transition-colors cursor-pointer"
              >
                Закрыть
              </button>
            </div>

            <div className="px-6 pt-4 pb-3 border-b border-[#252a2f] flex flex-wrap gap-2">
              <div
                role="tablist"
                aria-label="Категории услуг"
                className="flex flex-wrap gap-2"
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
                        "relative px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
                        active
                          ? "text-[#14171a]"
                          : "bg-[#202428] text-[#c2c7cc] hover:bg-[#2a2f35]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="modal-category-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 bg-[#f1f0ec] rounded-md"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#252a2f]">
              {visibleServices.map((service) => {
                const isSelected = selectedIds.includes(service.id);
                return (
                  <div
                    key={service.id}
                    data-testid={`service-row-${service.id}`}
                    className={cn(
                      "py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors",
                      isSelected ? "bg-[#231d1a]/60 -mx-3 px-3 rounded-lg" : ""
                    )}
                  >
                    <div className="space-y-0.5 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#f1f0ec]">
                          {service.name}
                        </h3>
                        <span className="text-[11px] text-[#9ea6ae] bg-[#22262b] px-2 py-0.5 rounded">
                          {service.category}
                        </span>
                      </div>
                      <p className="text-xs text-[#a9b0b7] leading-relaxed">
                        {service.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="font-mono tabular-nums text-sm font-semibold text-[#f1f0ec]">
                          {formatUzs(service.priceUzs)}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-[#9ea6ae]">
                          {formatDuration(service.durationMin)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleService(service.id)}
                        className={cn(
                          "px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer min-w-[96px]",
                          isSelected
                            ? "bg-[#d94e1f] text-[#f9f8f6] border-[#d94e1f]"
                            : "bg-transparent text-[#f1f0ec] border-[#3a4046] hover:border-[#f1f0ec]"
                        )}
                      >
                        {isSelected ? "В смете" : "Добавить"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-6 py-4 bg-[#111315] border-t border-[#2c3136] flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#9ea6ae]">
                  Выбрано работ: {selectedServices.length}, ориентировочно{" "}
                  {formatDuration(totalDuration)}
                </p>
                <p
                  data-testid="calculator-total"
                  className="font-mono tabular-nums text-lg font-bold text-[#f1f0ec]"
                >
                  {formatUzs(totalPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleTransfer}
                className="px-5 py-2.5 rounded-md text-sm font-semibold bg-[#d94e1f] text-[#f9f8f6] hover:bg-[#be4117] transition-colors cursor-pointer"
              >
                Перенести расчёт в заявку
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface BookingDialogProps {
  open: boolean;
  onClose: () => void;
  content: SiteContentMap;
  initialServiceName: string;
  initialMessage: string;
}

export function BookingDialog({
  open,
  onClose,
  content,
  initialServiceName,
  initialMessage,
}: BookingDialogProps) {
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [carModel, setCarModel] = useState("");
  const [serviceName, setServiceName] = useState(initialServiceName);
  const [message, setMessage] = useState(initialMessage);
  const [formState, setFormState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [formFeedback, setFormFeedback] = useState("");

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      if (initialServiceName) setServiceName(initialServiceName);
      if (initialMessage) setMessage(initialMessage);
    });
  }, [open, initialServiceName, initialMessage]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormFeedback("");

    if (clientName.trim().length < 2) {
      setFormState("error");
      setFormFeedback("Укажите ваше имя (минимум 2 символа).");
      return;
    }

    if (!isValidUzPhone(phone)) {
      setFormState("error");
      setFormFeedback("Введите номер Узбекистана в формате +998 XX XXX XX XX.");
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

      if (res.ok) {
        setFormState("success");
        setFormFeedback(
          "Заявка принята и передана мастеру-приёмщику. Перезвоним в течение 15 минут."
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
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0b0d0f]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={MODAL_SPRING}
            className="relative z-10 w-[min(94vw,560px)] max-h-[90dvh] rounded-xl bg-[#16191c] text-[#f1f0ec] border border-[#2c3136] shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-[#2c3136] flex items-center justify-between gap-4">
              <div>
                <h2
                  id="booking-dialog-title"
                  className="text-lg font-bold tracking-tight text-[#f1f0ec]"
                >
                  Запись в автосервис
                </h2>
                <p className="text-xs text-[#9ea6ae] mt-0.5 font-mono">
                  {content.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-md text-xs font-medium border border-[#3a4046] text-[#d4d8dc] hover:bg-[#23272c] transition-colors cursor-pointer"
              >
                Закрыть
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-4 overflow-y-auto"
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-client-name"
                    className="block text-xs font-medium text-[#d4d8dc]"
                  >
                    Ваше имя
                  </label>
                  <input
                    id="modal-client-name"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Например, Азиз"
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#32383e] bg-[#111315] text-sm text-[#f1f0ec] placeholder:text-[#6f7780]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-client-phone"
                    className="block text-xs font-medium text-[#d4d8dc]"
                  >
                    Телефон (Узбекистан)
                  </label>
                  <input
                    id="modal-client-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                    placeholder="+998 98 750 00 05"
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#32383e] bg-[#111315] text-sm font-mono tabular-nums text-[#f1f0ec] placeholder:text-[#6f7780]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-car-model"
                    className="block text-xs font-medium text-[#d4d8dc]"
                  >
                    Марка и модель автомобиля
                  </label>
                  <input
                    id="modal-car-model"
                    type="text"
                    value={carModel}
                    onChange={(e) => setCarModel(e.target.value)}
                    placeholder="Chevrolet Cobalt, Kia K5..."
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#32383e] bg-[#111315] text-sm text-[#f1f0ec] placeholder:text-[#6f7780]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-service-name"
                    className="block text-xs font-medium text-[#d4d8dc]"
                  >
                    Интересующая услуга
                  </label>
                  <input
                    id="modal-service-name"
                    type="text"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="Замена масла, диагностика..."
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#32383e] bg-[#111315] text-sm text-[#f1f0ec] placeholder:text-[#6f7780]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="modal-booking-message"
                  className="block text-xs font-medium text-[#d4d8dc]"
                >
                  Комментарий
                </label>
                <textarea
                  id="modal-booking-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Удобное время визита или описание проблемы..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#32383e] bg-[#111315] text-sm text-[#f1f0ec] placeholder:text-[#6f7780]"
                />
              </div>

              {formState === "error" && formFeedback && (
                <p
                  role="alert"
                  className="text-xs text-[#ffb4a8] bg-[#3b1814] border border-[#6e2a22] rounded-md px-3.5 py-2.5"
                >
                  {formFeedback}
                </p>
              )}

              {formState === "success" && formFeedback && (
                <p
                  role="status"
                  data-testid="booking-success"
                  className="text-xs text-[#b5f2cf] bg-[#133322] border border-[#235c3d] rounded-md px-3.5 py-2.5"
                >
                  {formFeedback}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={formState === "submitting"}
                  className="px-5 py-2.5 rounded-md text-sm font-semibold bg-[#d94e1f] text-[#f9f8f6] hover:bg-[#be4117] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {formState === "submitting" ? "Отправка..." : "Отправить заявку"}
                </button>
                <Link
                  href="/tg"
                  className="text-xs text-[#a9b0b7] hover:text-[#f1f0ec]"
                >
                  Открыть Telegram Mini App
                </Link>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
