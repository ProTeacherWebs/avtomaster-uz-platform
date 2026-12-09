"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { formatUzs } from "@/lib/format";
import type { SiteContentMap, ServiceItem } from "@/lib/default-data";
import { PricingDialog, BookingDialog } from "./ServiceDialogs";

interface ParallaxShowcaseProps {
  content: SiteContentMap;
  services: ServiceItem[];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function invLerp(a: number, b: number, v: number): number {
  if (b === a) return v >= b ? 1 : 0;
  return clamp01((v - a) / (b - a));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function ParallaxShowcase({ content, services }: ParallaxShowcaseProps) {
  const [p, setP] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stageReady, setStageReady] = useState(false);
  const [screenshotMode, setScreenshotMode] = useState(false);

  const [pricingOpen, setPricingOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    services.length > 0 ? [services[0].id] : []
  );
  const [bookingDraft, setBookingDraft] = useState({
    serviceName: "",
    message: "",
  });

  const targetPRef = useRef(0);
  const currentPRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const coverImgRef = useRef<HTMLImageElement | null>(null);

  const diagService =
    services.find((s) => s.category === "Диагностика") ?? services[0];
  const oilService =
    services.find((s) => s.category === "ТО и масла") ?? services[0];
  const alignService =
    services.find((s) => s.category === "Ходовая") ?? services[0];

  const scrollToProgress = useCallback((target: number) => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    window.scrollTo({
      top: Math.round(clamp01(target) * maxScroll),
      behavior: "smooth",
    });
  }, []);

  // QA URL hooks (?p=, ?screenshot=1, ?reducedMotion=1) + smooth scroll driver
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramP = params.get("p");
    const isShot = params.get("screenshot") === "1";
    const prefersReduced =
      params.get("reducedMotion") === "1" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    queueMicrotask(() => {
      setReducedMotion(prefersReduced);
      setScreenshotMode(isShot);
    });

    if (paramP !== null) {
      const parsed = clamp01(Number(paramP) || 0);
      targetPRef.current = parsed;
      currentPRef.current = parsed;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      window.scrollTo({ top: Math.round(parsed * maxScroll), behavior: "instant" });
      queueMicrotask(() => setP(parsed));
    }

    function onScroll() {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetPRef.current = clamp01(window.scrollY / maxScroll);
      if (isShot || prefersReduced) {
        currentPRef.current = targetPRef.current;
        setP(currentPRef.current);
      }
    }

    function tick() {
      const diff = targetPRef.current - currentPRef.current;
      if (Math.abs(diff) > 0.00025) {
        currentPRef.current += diff * 0.14;
        setP(currentPRef.current);
      }
      rafRef.current = window.requestAnimationFrame(tick);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    if (!isShot && !prefersReduced) {
      rafRef.current = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Fine-pointer opposing parallax (disabled on touch / reduced-motion)
  useEffect(() => {
    if (reducedMotion || screenshotMode) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    function onMove(e: PointerEvent) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setPointer({ x: nx, y: ny });
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion, screenshotMode]);

  // Boot readiness gate on Beat-0 cover image + fonts
  useEffect(() => {
    let done = false;
    const markReady = async () => {
      if (done) return;
      done = true;
      try {
        await document.fonts.ready;
      } catch {
        // ignore font API failure
      }
      setStageReady(true);
      if (screenshotMode) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            document.body.id = "screenshot-ready";
          });
        });
      }
    };

    const img = coverImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      void markReady();
    } else if (img) {
      img.addEventListener("load", markReady, { once: true });
      img.addEventListener("error", markReady, { once: true });
    }

    const fallbackTimer = window.setTimeout(() => void markReady(), 1800);
    return () => {
      window.clearTimeout(fallbackTimer);
    };
  }, [screenshotMode]);

  // Transition progress windows (strict one-way, zero pre-activation flashes)
  const t12 = easeInOutCubic(invLerp(0.16, 0.22, p)); // S1 -> S2 lateral steel pillar wipe
  const t23 = easeInOutCubic(invLerp(0.37, 0.43, p)); // S2 -> S3 vertical beam lift wipe
  const t34 = easeInOutCubic(invLerp(0.58, 0.64, p)); // S3 -> S4 lateral steel pillar wipe
  const t45 = easeInOutCubic(invLerp(0.78, 0.85, p)); // S4 -> S5 symmetrical bay doors part

  // Local chapter progress [0..1]
  const s1Local = invLerp(0.0, 0.20, p);
  const s2Local = invLerp(0.20, 0.41, p);
  const s3Local = invLerp(0.41, 0.62, p);
  const s4Local = invLerp(0.62, 0.82, p);
  const s5Local = invLerp(0.82, 1.0, p);

  // Strict culling: keep <= 2 active scenes at any scroll p
  const showS1 = p < 0.225;
  const showS2 = p >= 0.16 && p < 0.435;
  const showS3 = p >= 0.37 && p < 0.645;
  const showS4 = p >= 0.58 && p < 0.855;
  const showS5 = p >= 0.78;

  // Header hidden at p = 0, revealed cleanly after scroll starts
  const headerVisible = p > 0.03;

  // Opposing pointer shifts (disabled on reduced motion)
  const px = reducedMotion ? 0 : pointer.x;
  const py = reducedMotion ? 0 : pointer.y;

  // Cover title drift and fade
  const coverTitleOpacity = 1 - invLerp(0.02, 0.14, p);
  const coverTitleY = reducedMotion ? 0 : -s1Local * 64 + py * -6;

  // Copy beat opacities (clean rest windows)
  const s2CopyOpacity =
    invLerp(0.205, 0.245, p) * (1 - invLerp(0.35, 0.385, p));
  const s3CopyOpacity =
    invLerp(0.415, 0.455, p) * (1 - invLerp(0.56, 0.595, p));
  const s4CopyOpacity =
    invLerp(0.625, 0.665, p) * (1 - invLerp(0.76, 0.795, p));
  const s5CopyOpacity = invLerp(0.835, 0.885, p);

  function toggleService(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <div className="relative bg-[#111315] text-[#f1f0ec]">
      {/* Scroll-height spacer driving reversible progress p in [0..1] */}
      <div className="h-[560vh]" aria-hidden="true" />

      {/* Minimal boot loader (hidden immediately in ?screenshot=1 mode) */}
      {!stageReady && !screenshotMode && (
        <div
          id="stage-loader"
          className="fixed inset-0 z-50 bg-[#111315] flex items-center justify-center transition-opacity duration-300"
        >
          <p className="font-mono text-xs tracking-widest text-[#9ea6ae] uppercase">
            {content.brand_name}
          </p>
        </div>
      )}

      {/* Minimal bar-free corner header: hidden at p = 0, revealed once scrolling starts */}
      <header
        aria-hidden={!headerVisible}
        inert={!headerVisible ? true : undefined}
        style={{
          opacity: headerVisible ? 1 : 0,
          visibility: headerVisible ? "visible" : "hidden",
          pointerEvents: headerVisible ? "auto" : "none",
        }}
        className="fixed top-0 inset-x-0 z-40 px-5 sm:px-10 pt-5 sm:pt-7 flex items-center justify-between transition-opacity duration-300"
      >
        <button
          type="button"
          onClick={() => scrollToProgress(0)}
          className="text-sm sm:text-base font-extrabold tracking-tight text-[#f1f0ec] hover:text-[#d94e1f] transition-colors cursor-pointer"
        >
          {content.brand_name}
        </button>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setPricingOpen(true)}
            data-testid="open-pricing-modal"
            className="px-3.5 sm:px-4 py-2 rounded-md text-xs sm:text-sm font-semibold bg-[#16191c]/85 text-[#f1f0ec] border border-[#3c434a] hover:border-[#f1f0ec] transition-colors cursor-pointer"
          >
            Прайс UZS
          </button>
          <button
            type="button"
            onClick={() => setBookingOpen(true)}
            data-testid="open-booking-modal"
            className="px-3.5 sm:px-4 py-2 rounded-md text-xs sm:text-sm font-semibold bg-[#d94e1f] text-[#f9f8f6] hover:bg-[#be4117] transition-colors cursor-pointer"
          >
            Записаться
          </button>
        </div>
      </header>

      {/* Fixed 2.5D Multi-Plane Viewport Stage */}
      <main className="fixed inset-0 z-10 overflow-hidden bg-[#111315]">
        {/* ================= SCENE 1: FULL-BLEED OPENING COVER ================= */}
        {showS1 && (
          <section
            aria-label="Обложка автосервиса"
            className="absolute inset-0 overflow-hidden"
          >
            {/* z-scene: 16:9 overscan workshop plate */}
            <div
              className="absolute -inset-[6%]"
              style={{
                transform: `translate3d(${(px * -10).toFixed(1)}px, ${(
                  -s1Local * 28 +
                  py * -7
                ).toFixed(1)}px, 0) scale(${(1.06 + s1Local * 0.06).toFixed(4)})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={coverImgRef}
                src="/layers/s1-scene.jpg"
                alt="Главный сервисный бокс AvtoMaster UZ в Ташкенте"
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Monumental Z-Sandwiched Cover Title (between z-scene and z-near foreground) */}
            <div
              className="absolute inset-x-0 top-[10dvh] sm:top-[11dvh] flex flex-col items-center text-center px-4 pointer-events-none select-none"
              style={{
                opacity: coverTitleOpacity,
                transform: `translate3d(${(px * 6).toFixed(1)}px, ${coverTitleY.toFixed(
                  1
                )}px, 0)`,
              }}
            >
              <h1
                style={{
                  fontSize: "clamp(2.9rem, min(11vw, 17dvh), 10.5rem)",
                }}
                className="font-extrabold tracking-[-0.04em] leading-[0.9] text-[#f1f0ec]"
              >
                AVTOMASTER
              </h1>
              <p className="mt-4 max-w-xl text-sm sm:text-base text-[#d5d8dc] font-medium leading-relaxed">
                {content.hero_subtitle}
              </p>
            </div>

            {/* z-mid: subtle grounded lower-left workshop steel platform */}
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-0 w-[34vw] max-w-[420px] h-[22dvh] pointer-events-none"
              style={{
                transform: `translate3d(${(-s1Local * 36 + px * 16).toFixed(
                  1
                )}px, ${(s1Local * 38 + py * 12).toFixed(1)}px, 0)`,
                background:
                  "linear-gradient(155deg, rgba(20,23,26,0.94) 0%, rgba(15,17,19,0.98) 100%)",
                clipPath: "polygon(0 28%, 82% 0%, 100% 100%, 0 100%)",
              }}
            />

            {/* z-near: foreground concrete/steel bay aperture columns overlapping outer edges of the monumental title */}
            <div
              aria-hidden="true"
              className="absolute inset-y-[-6%] left-[-3%] w-[9vw] min-w-[44px] max-w-[130px] pointer-events-none bg-[#121518] border-r border-[#262b30]"
              style={{
                transform: `translate3d(${(-s1Local * 130 + px * 26).toFixed(
                  1
                )}px, 0, 0)`,
                boxShadow: "24px 0 48px rgba(8,10,12,0.7)",
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-[-6%] right-[-3%] w-[8vw] min-w-[40px] max-w-[116px] pointer-events-none bg-[#121518] border-l border-[#262b30]"
              style={{
                transform: `translate3d(${(s1Local * 130 + px * 26).toFixed(
                  1
                )}px, 0, 0)`,
                boxShadow: "-24px 0 48px rgba(8,10,12,0.7)",
              }}
            />

            {/* Cover bottom-left concise contact anchor (stays above lower-left foreground) */}
            <div
              className="absolute bottom-6 left-6 sm:left-10 z-20 flex flex-wrap items-center gap-4 text-xs sm:text-sm"
              style={{ opacity: coverTitleOpacity }}
            >
              <a
                href={`tel:${content.phone.replace(/\s+/g, "")}`}
                className="font-mono tabular-nums font-semibold text-[#f1f0ec] hover:text-[#d94e1f] transition-colors"
              >
                {content.phone}
              </a>
              <span className="text-[#9ea6ae] hidden sm:inline">
                Ташкент · {content.work_hours}
              </span>
            </div>
          </section>
        )}

        {/* ================= SCENE 2: КОМПЬЮТЕРНАЯ ДИАГНОСТИКА ================= */}
        {showS2 && (
          <section
            aria-label="Компьютерная диагностика ЭБУ"
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath:
                t12 < 1
                  ? `inset(0 0 0 ${((1 - t12) * 100).toFixed(2)}%)`
                  : "none",
            }}
          >
            {/* z-scene */}
            <div
              className="absolute -inset-[6%]"
              style={{
                transform: `translate3d(${(px * -10 - s2Local * 18).toFixed(
                  1
                )}px, ${(py * -6).toFixed(1)}px, 0) scale(${(
                  1.07 +
                  s2Local * 0.05
                ).toFixed(4)})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/layers/s2-scene.jpg"
                alt="Пост компьютерной диагностики двигателя и электроники"
                className="w-full h-full object-cover"
              />
            </div>

            {/* z-near right edge framing silhouette */}
            <div
              aria-hidden="true"
              className="absolute inset-y-[-6%] right-[-4%] w-[6vw] max-w-[90px] bg-[#101214] pointer-events-none"
              style={{
                transform: `translate3d(${(s2Local * 60 + px * 22).toFixed(
                  1
                )}px, 0, 0)`,
              }}
            />

            {/* Calm left 48% copy pocket */}
            <div
              className="absolute inset-y-0 left-0 w-full md:w-[46%] flex flex-col justify-center px-7 sm:px-14 lg:px-20"
              style={{
                opacity: s2CopyOpacity,
                transform: `translate3d(0, ${((1 - s2CopyOpacity) * 18).toFixed(
                  1
                )}px, 0)`,
                pointerEvents: s2CopyOpacity > 0.3 ? "auto" : "none",
              }}
            >
              <h2
                style={{ fontSize: "clamp(1.75rem, min(3.4vw, 5.4dvh), 3.1rem)" }}
                className="font-bold tracking-tight leading-[1.1] text-[#f1f0ec]"
              >
                Точная диагностика до разборки узлов
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#cfd4d9] leading-relaxed max-w-md">
                Читаем заводские протоколы двигателя, АКПП и ABS на дилерских сканерах. Вы получаете распечатку кодов и смету в сумах до начала ремонта.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="font-mono tabular-nums text-lg font-semibold text-[#f1f0ec]">
                  {formatUzs(diagService?.priceUzs ?? 150000)}
                </span>
                <button
                  type="button"
                  onClick={() => setPricingOpen(true)}
                  className="px-4 py-2 rounded-md text-xs sm:text-sm font-semibold bg-[#202429] text-[#f1f0ec] border border-[#3e454d] hover:border-[#f1f0ec] transition-colors cursor-pointer"
                >
                  Собрать смету в сумах
                </button>
              </div>
            </div>
          </section>
        )}

        {/* One-way lateral solid steel pillar wipe between S1 and S2 */}
        {t12 > 0 && t12 < 1 && (
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-[14vw] min-w-[96px] bg-[#14171a] border-x border-[#2b3036] pointer-events-none z-20"
            style={{
              left: `${((1 - t12) * 100 - 7).toFixed(2)}%`,
              boxShadow: "0 0 60px rgba(8,10,12,0.85)",
            }}
          />
        )}

        {/* ================= SCENE 3: ПЛАНОВОЕ ТО И МАСЛА ================= */}
        {showS3 && (
          <section
            aria-label="Плановое ТО и замена масел"
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath:
                t23 < 1
                  ? `inset(${((1 - t23) * 100).toFixed(2)}% 0 0 0)`
                  : "none",
            }}
          >
            {/* z-scene */}
            <div
              className="absolute -inset-[6%]"
              style={{
                transform: `translate3d(${(px * -10 + s3Local * 16).toFixed(
                  1
                )}px, ${(-s3Local * 22 + py * -6).toFixed(1)}px, 0) scale(${(
                  1.07 +
                  s3Local * 0.05
                ).toFixed(4)})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/layers/s3-scene.jpg"
                alt="Пост планового ТО с двухстоечным подъёмником"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Calm right 48% copy pocket */}
            <div
              className="absolute inset-y-0 right-0 w-full md:w-[46%] flex flex-col justify-center px-7 sm:px-14 lg:px-20"
              style={{
                opacity: s3CopyOpacity,
                transform: `translate3d(0, ${((1 - s3CopyOpacity) * 18).toFixed(
                  1
                )}px, 0)`,
                pointerEvents: s3CopyOpacity > 0.3 ? "auto" : "none",
              }}
            >
              <h2
                style={{ fontSize: "clamp(1.75rem, min(3.4vw, 5.4dvh), 3.1rem)" }}
                className="font-bold tracking-tight leading-[1.1] text-[#f1f0ec]"
              >
                Плановое ТО без ожидания запчастей
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#cfd4d9] leading-relaxed max-w-md">
                Меняем моторные и трансмиссионные масла, фильтры и ремни ГРМ за один визит. Оригинальные расходники для Chevrolet, Kia, Hyundai и BYD держим на складе.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="font-mono tabular-nums text-lg font-semibold text-[#f1f0ec]">
                  от {formatUzs(oilService?.priceUzs ?? 180000)}
                </span>
                <button
                  type="button"
                  onClick={() => setPricingOpen(true)}
                  className="px-4 py-2 rounded-md text-xs sm:text-sm font-semibold bg-[#d94e1f] text-[#f9f8f6] hover:bg-[#be4117] transition-colors cursor-pointer"
                >
                  Открыть прайс UZS
                </button>
              </div>
            </div>
          </section>
        )}

        {/* One-way vertical solid overhead crossbeam wipe between S2 and S3 */}
        {t23 > 0 && t23 < 1 && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 h-[14dvh] min-h-[72px] bg-[#14171a] border-y border-[#2b3036] pointer-events-none z-20"
            style={{
              top: `${((1 - t23) * 100 - 7).toFixed(2)}%`,
              boxShadow: "0 0 56px rgba(8,10,12,0.85)",
            }}
          />
        )}

        {/* ================= SCENE 4: 3D РАЗВАЛ-СХОЖДЕНИЕ ================= */}
        {showS4 && (
          <section
            aria-label="3D развал-схождение и ходовая"
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath:
                t34 < 1
                  ? `inset(0 ${((1 - t34) * 100).toFixed(2)}% 0 0)`
                  : "none",
            }}
          >
            {/* z-scene */}
            <div
              className="absolute -inset-[6%]"
              style={{
                transform: `translate3d(${(px * -12 - s4Local * 20).toFixed(
                  1
                )}px, ${(py * -6).toFixed(1)}px, 0) scale(${(
                  1.07 +
                  s4Local * 0.05
                ).toFixed(4)})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/layers/s4-scene.jpg"
                alt="Стенд 3D развал-схождения с лазерным контролем"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Calm left 48% copy pocket */}
            <div
              className="absolute inset-y-0 left-0 w-full md:w-[46%] flex flex-col justify-center px-7 sm:px-14 lg:px-20"
              style={{
                opacity: s4CopyOpacity,
                transform: `translate3d(0, ${((1 - s4CopyOpacity) * 18).toFixed(
                  1
                )}px, 0)`,
                pointerEvents: s4CopyOpacity > 0.3 ? "auto" : "none",
              }}
            >
              <h2
                style={{ fontSize: "clamp(1.75rem, min(3.4vw, 5.4dvh), 3.1rem)" }}
                className="font-bold tracking-tight leading-[1.1] text-[#f1f0ec]"
              >
                Геометрия подвески с точностью до минуты
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#cfd4d9] leading-relaxed max-w-md">
                Настраиваем обе оси на калиброванном 3D стенде и перед регулировкой бесплатно проверяем люфты шаровых, рулевых наконечников и сайлентблоков.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="font-mono tabular-nums text-lg font-semibold text-[#f1f0ec]">
                  {formatUzs(alignService?.priceUzs ?? 220000)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBookingDraft({
                      serviceName: alignService?.name ?? "3D развал-схождение",
                      message: "",
                    });
                    setBookingOpen(true);
                  }}
                  className="px-4 py-2 rounded-md text-xs sm:text-sm font-semibold bg-[#202429] text-[#f1f0ec] border border-[#3e454d] hover:border-[#f1f0ec] transition-colors cursor-pointer"
                >
                  Записаться на стенд
                </button>
              </div>
            </div>
          </section>
        )}

        {/* One-way lateral solid steel pillar wipe between S3 and S4 */}
        {t34 > 0 && t34 < 1 && (
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-[14vw] min-w-[96px] bg-[#14171a] border-x border-[#2b3036] pointer-events-none z-20"
            style={{
              left: `${(t34 * 100 - 7).toFixed(2)}%`,
              boxShadow: "0 0 60px rgba(8,10,12,0.85)",
            }}
          />
        )}

        {/* ================= SCENE 5: FINALE & TASHKENT CONTACTS ================= */}
        {showS5 && (
          <section
            aria-label="Контакты и запись в Ташкенте"
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath:
                t45 < 1
                  ? `inset(0 ${((1 - t45) * 50).toFixed(2)}% 0 ${(
                      (1 - t45) *
                      50
                    ).toFixed(2)}%)`
                  : "none",
            }}
          >
            {/* z-scene twilight architectural finale */}
            <div
              className="absolute -inset-[6%]"
              style={{
                transform: `translate3d(${(px * -8).toFixed(1)}px, ${(
                  -s5Local * 14 +
                  py * -5
                ).toFixed(1)}px, 0) scale(${(1.06 + s5Local * 0.04).toFixed(
                  4
                )})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/layers/s5-scene.jpg"
                alt="Вечерний фасад автосервиса AvtoMaster UZ в Ташкенте"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Upper calm twilight sky + dark facade copy pocket (top 12%..56%) */}
            <div
              className="absolute inset-x-0 top-[11dvh] sm:top-[13dvh] px-6 flex flex-col items-center text-center"
              style={{
                opacity: s5CopyOpacity,
                transform: `translate3d(0, ${((1 - s5CopyOpacity) * 14).toFixed(
                  1
                )}px, 0)`,
                pointerEvents: s5CopyOpacity > 0.3 ? "auto" : "none",
              }}
            >
              <h2
                style={{ fontSize: "clamp(1.85rem, min(3.8vw, 5.8dvh), 3.4rem)" }}
                className="font-extrabold tracking-tight leading-[1.08] text-[#f1f0ec] max-w-3xl"
              >
                Заезжайте на диагностику сегодня
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#d5d8dc] max-w-xl">
                {content.address}
              </p>
              <p className="mt-1.5 text-xs sm:text-sm font-mono tabular-nums text-[#f1f0ec]">
                {content.phone} · {content.work_hours}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setBookingOpen(true)}
                  className="px-6 py-3 rounded-md text-sm font-semibold bg-[#d94e1f] text-[#f9f8f6] hover:bg-[#be4117] transition-colors cursor-pointer"
                >
                  Записаться на сервис
                </button>
                <button
                  type="button"
                  onClick={() => setPricingOpen(true)}
                  className="px-6 py-3 rounded-md text-sm font-semibold bg-[#16191c]/90 text-[#f1f0ec] border border-[#444c54] hover:border-[#f1f0ec] transition-colors cursor-pointer"
                >
                  Прайс и смета в сумах
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs text-[#c7cdd3]">
                <Link href="/tg" className="hover:text-[#f1f0ec] transition-colors">
                  Telegram Mini App
                </Link>
                <Link href="/admin" className="hover:text-[#f1f0ec] transition-colors">
                  Админ-панель
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Symmetrical parting bay doors between S4 and S5 */}
        {t45 > 0 && t45 < 1 && (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/2 bg-[#14171a] border-r border-[#2b3036] pointer-events-none z-20"
              style={{
                transform: `translate3d(${(-t45 * 100).toFixed(2)}%, 0, 0)`,
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 w-1/2 bg-[#14171a] border-l border-[#2b3036] pointer-events-none z-20"
              style={{
                transform: `translate3d(${(t45 * 100).toFixed(2)}%, 0, 0)`,
              }}
            />
          </>
        )}
      </main>

      {/* Native <dialog> Modals for Pricing Calculator & Booking */}
      <PricingDialog
        open={pricingOpen}
        onClose={() => setPricingOpen(false)}
        services={services}
        selectedIds={selectedIds}
        onToggleService={toggleService}
        onProceedToBooking={(serviceSummary, estimateNote) => {
          setPricingOpen(false);
          setBookingDraft({
            serviceName: serviceSummary,
            message: estimateNote,
          });
          setBookingOpen(true);
        }}
      />

      <BookingDialog
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        content={content}
        initialServiceName={bookingDraft.serviceName}
        initialMessage={bookingDraft.message}
      />
    </div>
  );
}
