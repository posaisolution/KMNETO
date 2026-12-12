"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ConsentBanner, ConsentSettings } from "@/components/excel/consent";
import { ExcelCta } from "@/components/excel/excel-cta";
import { MetaPixel } from "@/components/excel/meta-pixel";
import { SectionViews } from "@/components/excel/section-views";
import { StickyCtaBar } from "@/components/sticky-cta-bar";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { trackCalculator } from "@/lib/excel/pixel";
import { messages } from "@/lib/i18n/messages";

/** Element id -> section name sent to the pixel when it first comes on screen. */
const MEASURED_SECTIONS = {
  "que-es": "que-es",
  "como-funciona": "como-funciona",
  preguntas: "preguntas",
  confianza: "confianza",
} as const;

export default function Home() {
  const { app, nav, landing } = messages;
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const reveals = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    reveals.forEach((el, i) => {
      (el as HTMLElement).style.transitionDelay = `${(i % 6) * 55}ms`;
      io.observe(el);
    });

    return () => io.disconnect();
  }, []);

  const navLinks = [
    { href: "#que-es", label: nav.queEs },
    { href: "#como-funciona", label: nav.comoFunciona },
    { href: "#preguntas", label: nav.preguntas },
  ];

  return (
    <div className="relative min-h-screen">
      <div className="aurora" aria-hidden="true" />
      <MetaPixel />
      <SectionViews sections={MEASURED_SECTIONS} />
      {/* In the page flow (not floating), so it never covers the sticky bar or the WhatsApp button. */}
      <div className="relative z-10">
        <ConsentBanner />
      </div>

      <header
        className={[
          "sticky top-0 z-50 border-b backdrop-blur transition-colors",
          scrolled
            ? "border-line bg-surface/90"
            : "border-transparent bg-bg/80",
        ].join(" ")}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-5 py-4">
          <Link href="/" className="flex items-center gap-3 font-bold text-lg tracking-tight text-fg">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fg text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12h8M12 8v8" />
              </svg>
            </span>
            {app.title}
          </Link>

          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-2 text-sm font-medium text-muted transition hover:bg-fg/5 hover:text-fg"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <Link
            href="/login"
            className="hidden rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 md:inline-flex"
          >
            {nav.entrar}
          </Link>

          <Link
            href="/calculadora"
            className="hidden items-center gap-2 rounded-full bg-fg px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md md:inline-flex"
          >
            {nav.calcular}
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobileMenu"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setMenuOpen((v) => !v)}
            className="ml-auto grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface md:hidden"
          >
            <span className="block h-0.5 w-5 rounded bg-fg transition-all" style={{ transform: menuOpen ? "translateY(3px) rotate(45deg)" : undefined }} />
            <span className="block h-0.5 w-5 rounded bg-fg transition-all" style={{ opacity: menuOpen ? 0 : 1 }} />
            <span className="block h-0.5 w-5 rounded bg-fg transition-all" style={{ transform: menuOpen ? "translateY(-9px) rotate(-45deg)" : undefined }} />
          </button>
        </div>

        {menuOpen && (
          <div id="mobileMenu" className="border-t border-line bg-surface px-5 py-4 md:hidden">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-line py-3 text-muted transition hover:text-fg"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="mt-4 block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold text-fg"
            >
              {nav.entrar}
            </Link>
            <Link
              href="/calculadora"
              onClick={() => setMenuOpen(false)}
              className="mt-3 block rounded-full bg-fg px-5 py-3 text-center text-sm font-semibold text-white"
            >
              {nav.calcular}
            </Link>
          </div>
        )}
      </header>

      <main className="relative z-10">
        <section id="hero" className="px-5 pb-10 pt-16 md:pt-24">
          <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
            <div className="reveal">
              <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-gain shadow-sm">
                <span className="h-2 w-2 rounded-full bg-gain pulse-dot" />
                {landing.pill}
              </span>

              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-fg md:text-6xl">
                {landing.headline.split(" ").slice(0, -1).join(" ")}{" "}
                <span className="text-gain">
                  {landing.headline.split(" ").slice(-1)[0].replace(".", "")}
                </span>
                .
              </h1>

              <div className="mt-6 flex flex-col gap-2 sm:items-start">
                <Link
                  href="/calculadora"
                  onClick={() => trackCalculator("hero")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-fg px-7 py-4 text-center font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-lg"
                >
                  {landing.ctaPrimary}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
                <p className="text-center text-sm font-medium text-muted sm:text-left">
                  {landing.ctaConditions}
                </p>
              </div>

              <p className="mt-6 max-w-lg text-lg text-muted">{landing.subheadline}</p>

              <Link
                href="#como-funciona"
                className="mt-4 inline-block text-sm font-semibold text-fg underline underline-offset-4 transition hover:text-muted"
              >
                {landing.ctaSecondary}
              </Link>

              <div className="mt-10 flex gap-8 border-t border-line pt-6">
                {landing.stats.map((stat) => (
                  <div key={stat.label}>
                    <div className="text-2xl font-bold tabular-nums text-fg">{stat.value}</div>
                    <div className="text-xs font-medium text-dim">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative reveal" style={{ transitionDelay: "150ms" }}>
              <div
                data-testid="sample-card"
                className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-slate-900/5 md:p-8"
              >
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-muted">
                  <span className="rounded-full border border-line-strong bg-surface-2 px-3 py-1 text-[11px] font-bold tracking-wide text-fg">
                    {landing.sampleCard.badge}
                  </span>
                  <span className="ml-auto font-mono text-xs text-dim">kmneto.app</span>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl bg-gain-soft p-4">
                    <span className="text-sm font-medium text-muted">{landing.sampleCard.neto}</span>
                    <span className="text-xl font-bold tabular-nums text-gain">{landing.sampleCard.netoValor}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-line bg-surface-2 p-3 text-center">
                      <p className="text-xs text-muted">{landing.sampleCard.porHora}</p>
                      <p className="font-bold tabular-nums text-fg">{landing.sampleCard.porHoraValor}</p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface-2 p-3 text-center">
                      <p className="text-xs text-muted">{landing.sampleCard.porKm}</p>
                      <p className="font-bold tabular-nums text-fg">{landing.sampleCard.porKmValor}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-dashed border-line-strong p-3 text-center text-sm text-dim">
                    {landing.sampleCard.resumen}
                  </div>
                </div>

                <div className="float absolute -right-3 top-8 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-gain shadow-lg shadow-slate-900/10">
                  <span className="mr-1">✓</span> {landing.sampleCard.margen}
                </div>
                <div className="float absolute -left-4 bottom-10 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-gas shadow-lg shadow-slate-900/10" style={{ animationDelay: "-2.4s" }}>
                  <span className="mr-1">$</span> {landing.sampleCard.minimoPorHora}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-line bg-surface py-5">
          <div className="marquee overflow-hidden">
            <div className="marquee-track">
              {[...landing.marquee, ...landing.marquee].map((item, i) => (
                <span key={i} className="flex items-center gap-11 text-sm font-semibold text-dim">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section id="que-es" className="px-5 py-20 md:py-28">
          <div className="mx-auto max-w-5xl">
            <div className="reveal mb-14 max-w-2xl">
              <span className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gain">
                <span className="h-0.5 w-5 rounded bg-gain" />
                {landing.valueProps.title}
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {landing.valueProps.items.map((item, index) => (
                <div
                  key={index}
                  className="reveal rounded-3xl border border-line bg-surface p-7 shadow-sm transition hover:-translate-y-1 hover:border-line-strong hover:shadow-lg hover:shadow-slate-900/5"
                  style={{ transitionDelay: `${(index + 1) * 100}ms` }}
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gain-soft text-gain">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {index === 0 && <><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></>}
                      {index === 1 && <><circle cx="12" cy="12" r="10" /><path d="M16 12l-4-4-4 4M12 16V8" /></>}
                      {index === 2 && <><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></>}
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-fg">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="bg-surface-2 px-5 py-20 md:py-28">
          <div className="mx-auto max-w-5xl">
            <div className="reveal mb-14 text-center">
              <span className="mb-3 inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-gain">
                {landing.steps.title}
              </span>
              <h2 className="text-3xl font-bold text-fg md:text-4xl">Tres pasos. Nada más.</h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {landing.steps.items.map((step, index) => (
                <div
                  key={index}
                  className="reveal relative overflow-hidden rounded-3xl border border-line bg-surface p-8 shadow-sm"
                >
                  <span aria-hidden="true" className="mb-5 block text-5xl font-extrabold leading-none tabular-nums text-fg/10">
                    0{index + 1}
                  </span>
                  <h3 className="text-lg font-bold text-fg">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="preguntas" className="px-5 py-16 md:py-24">
          <div className="mx-auto max-w-3xl">
            <div className="reveal mb-12 text-center">
              <span className="mb-3 inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-gain">
                {landing.faq.title}
              </span>
            </div>

            <div className="reveal space-y-3">
              {landing.faq.items.map((item, index) => (
                <details
                  key={index}
                  className="rounded-2xl border border-line bg-surface shadow-sm transition open:border-line-strong"
                  open={index === 0}
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 font-semibold text-fg">
                    {item.question}
                    <span className="summary-chevron text-muted transition-transform">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 pb-12">
          <div className="reveal mx-auto max-w-xl">
            <ExcelCta />
          </div>
        </section>

        <section id="confianza" aria-labelledby="confianza-titulo" className="px-5 pb-12">
          <div className="reveal mx-auto max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-sm">
            <h2 id="confianza-titulo" className="text-lg font-bold text-fg">
              {landing.trust.title}
            </h2>
            <ul className="mt-4 space-y-3">
              {landing.trust.items.map((item) => (
                <li key={item} className="flex gap-3 text-base leading-snug text-fg">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-5 w-5 shrink-0 text-gain">
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/privacidad"
              className="mt-3 inline-block py-2 text-sm font-semibold text-fg underline underline-offset-4"
            >
              {messages.privacidad.title}
            </Link>
          </div>
        </section>

        <section className="px-5 pb-20">
          <div className="mx-auto max-w-5xl">
            <div className="reveal relative overflow-hidden rounded-[2rem] bg-fg px-6 py-16 text-center md:px-16">
              <div className="relative z-10">
                <h2 className="text-3xl font-bold text-white md:text-4xl">{landing.finalCta.title}</h2>
                <p className="mx-auto mt-4 max-w-lg text-slate-300">{landing.finalCta.description}</p>
                <Link
                  href="/calculadora"
                  onClick={() => trackCalculator("bottom")}
                  className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 font-bold text-fg shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-100"
                >
                  {landing.finalCta.cta}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line bg-surface px-5 py-12">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div>
              <Link href="/" className="flex items-center gap-3 font-bold text-lg text-fg">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fg text-white">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 12h8M12 8v8" />
                  </svg>
                </span>
                {app.title}
              </Link>
              <p className="mt-3 max-w-xs text-sm text-dim">{landing.footer.description}</p>
            </div>

            <div className="flex gap-10">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-dim">App</h4>
                <Link href="/calculadora" className="mt-3 block text-sm text-muted transition hover:text-fg">Calculadora</Link>
                <Link href="/" className="mt-2 block text-sm text-muted transition hover:text-fg">Inicio</Link>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-dim">Legal</h4>
                <Link
                  href="/privacidad"
                  className="mt-3 block text-sm text-muted transition hover:text-fg"
                >
                  {messages.privacidad.title}
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-line pt-6 text-xs text-dim">
            {landing.footer.copyright}
            <ConsentSettings tone="onLight" />
          </div>
        </div>
      </footer>

      <StickyCtaBar
        heroId="hero"
        href="/calculadora"
        label={landing.ctaPrimary}
        onClick={() => trackCalculator("sticky")}
      />
      <WhatsAppButton contexto="app" sobreBarra />

      <style jsx>{`
        details[open] .summary-chevron {
          transform: rotate(180deg);
        }
      `}</style>
    </div>
  );
}
