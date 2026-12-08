import type { Metadata } from 'next';
import Image from 'next/image';
import type { ReactNode } from 'react';

import { BuyButton } from '@/components/excel/buy-button';
import { DemoVideo } from '@/components/excel/demo-video';
import { ContactLink } from '@/components/excel/contact-link';
import { ConsentBanner, ConsentSettings } from '@/components/excel/consent';
import { MetaPixel } from '@/components/excel/meta-pixel';
import { SectionViews } from '@/components/excel/section-views';
import { StickyBuyBar } from '@/components/excel/sticky-buy-bar';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { excelMessages as t } from '@/lib/i18n/excel';

const HERO_ID = 'excel-hero';
const COVER = '/excel/portada.png';

/** Element id -> section name sent to the pixel when it first comes on screen. */
const MEASURED_SECTIONS = {
  'precio-arriba': 'price-top',
  video: 'video',
  'compra-segura': 'guarantee',
  'quien-hizo': 'about',
  faq: 'faq',
  cierre: 'bottom',
} as const;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: t.seo.title,
  description: t.seo.description,
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    url: '/excel',
    siteName: 'KmNeto',
    title: t.seo.title,
    description: t.seo.description,
    images: [{ url: COVER, width: 1080, height: 1080, alt: t.seo.imageAlt }],
  },
  twitter: {
    card: 'summary_large_image',
    title: t.seo.title,
    description: t.seo.description,
    images: [COVER],
  },
};

type Tone = 'yes' | 'no';

function ListIcon({ tone }: { tone: Tone }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`mt-0.5 h-5 w-5 shrink-0 ${tone === 'yes' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}
    >
      <path d={tone === 'yes' ? 'M4 12.5l5 5L20 6.5' : 'M6 6l12 12M18 6L6 18'} />
    </svg>
  );
}

function IconList({
  items,
  tone = 'yes',
  label,
}: {
  items: readonly string[];
  tone?: Tone;
  label?: string;
}) {
  return (
    <ul aria-label={label} className="space-y-4">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-lg leading-snug">
          <ListIcon tone={tone} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Contact({ className, lead = t.contact.lead }: { className: string; lead?: string }) {
  return (
    <p className={className}>
      {lead}{' '}
      <ContactLink
        email={t.contact.email}
        className="inline-block py-1 font-semibold break-all underline underline-offset-4"
      />
    </p>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-center text-3xl font-extrabold tracking-tight text-balance md:text-4xl">
      {children}
    </h2>
  );
}

export default function ExcelPage() {
  const {
    hero,
    priceTop,
    about,
    video,
    problem,
    learn,
    included,
    mobile,
    steps,
    audience,
    price,
    guarantee,
    faq,
    closing,
    footer,
  } = t;

  return (
    <div lang="es-MX" className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F1E36]">
      <MetaPixel />
      <SectionViews sections={MEASURED_SECTIONS} />
      <ConsentBanner />
      <main>
        <section
          id={HERO_ID}
          className="bg-[#0F1E36] px-5 pt-5 pb-12 text-center text-white md:py-20"
        >
          <div className="mx-auto flex max-w-3xl flex-col items-center">
            <p className="rounded-md bg-[#0EA5A4]/15 px-3 py-1.5 text-xs font-bold tracking-wide text-[#5EEAD4] md:text-sm">
              {hero.label}
            </p>
            <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-balance md:text-5xl">
              {hero.title}
            </h1>
            <p className="mt-2 max-w-xl text-xs text-slate-400">{hero.note}</p>
            <div className="mt-4 flex w-full flex-col items-center">
              <BuyButton placement="hero">{t.cta}</BuyButton>
              <p className="mt-2 text-sm text-slate-300">{hero.terms}</p>
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-snug text-slate-200">{hero.subtitle}</p>

            <div
              role="group"
              aria-label={hero.example.label}
              className="mt-6 grid w-full max-w-xl grid-cols-2 gap-3"
            >
              <p className="col-span-2 justify-self-center rounded-full border-2 border-[#FBBF24] px-4 py-1 text-sm font-extrabold tracking-wide text-[#FBBF24]">
                {hero.example.badge}
              </p>
              <div className="rounded-2xl border border-white/10 bg-[#1B2E4F] p-4">
                <p className="text-xs font-bold tracking-wide text-slate-300">
                  {hero.appPays.label}
                </p>
                <s className="mt-2 block text-3xl font-extrabold tabular-nums decoration-[#DC2626] decoration-4 md:text-5xl">
                  {hero.appPays.value}
                </s>
              </div>
              <div className="rounded-2xl bg-[#0EA5A4] p-4">
                <p className="text-xs font-bold tracking-wide">{hero.realEarnings.label}</p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums md:text-5xl">
                  {hero.realEarnings.value}
                </p>
              </div>
            </div>

            <div
              id="precio-arriba"
              role="group"
              aria-label={priceTop.label}
              className="mt-6 flex w-full max-w-xl flex-col items-center rounded-2xl bg-white p-4 text-[#0F1E36]"
            >
              <p className="text-lg font-extrabold text-balance md:text-xl">{priceTop.headline}</p>
              <p className="mt-1 text-sm leading-snug text-[#64748B]">{priceTop.detail}</p>
              <div className="mt-3 flex w-full justify-center">
                <BuyButton placement="price-top">{priceTop.cta}</BuyButton>
              </div>
            </div>
          </div>
        </section>

        <section id="video" className="px-5 py-14 md:py-20">
          <div className="mx-auto max-w-3xl">
            <SectionTitle>{video.title}</SectionTitle>
            <DemoVideo />
          </div>
        </section>

        <section className="px-5 py-14 md:py-20">
          <div className="mx-auto max-w-2xl">
            <SectionTitle>{problem.title}</SectionTitle>
            <p className="mt-5 text-lg leading-relaxed text-[#64748B]">{problem.body}</p>

            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm md:text-base">
                <caption className="bg-[#1B2E4F] px-4 py-3 text-left font-bold text-white">
                  {problem.caption}
                </caption>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">{problem.columns.concept}</th>
                    <th scope="col">{problem.columns.amount}</th>
                    <th scope="col">{problem.columns.share}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 tabular-nums">
                  <tr className="font-bold">
                    <th scope="row" className="px-4 py-3">
                      {problem.income.concept}
                    </th>
                    <td className="px-2 py-3 text-right">{problem.income.amount}</td>
                    <td className="px-4 py-3 text-right text-[#64748B]">{problem.income.share}</td>
                  </tr>
                  {problem.costs.map((row) => (
                    <tr key={row.concept}>
                      <th scope="row" className="px-4 py-3 font-medium">
                        {row.concept}
                      </th>
                      <td className="px-2 py-3 text-right whitespace-nowrap text-[#DC2626]">
                        {row.amount}
                      </td>
                      <td className="px-4 py-3 text-right text-[#64748B]">{row.share}</td>
                    </tr>
                  ))}
                  <tr className="bg-[#16A34A]/10 text-base font-extrabold text-[#15803D] md:text-lg">
                    <th scope="row" className="px-4 py-4">
                      {problem.profit.concept}
                    </th>
                    <td className="px-2 py-4 text-right">{problem.profit.amount}</td>
                    <td className="px-4 py-4 text-right">{problem.profit.share}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="bg-white px-5 py-14 md:py-20">
          <div className="mx-auto max-w-4xl">
            <SectionTitle>{learn.title}</SectionTitle>
            <div className="mx-auto mt-8 max-w-2xl">
              <IconList items={learn.items} />
            </div>
            <figure className="mt-10">
              <Image
                src="/excel/resumen.png"
                alt={learn.imageAlt}
                width={1035}
                height={530}
                sizes="(min-width: 936px) 896px, 100vw"
                className="h-auto w-full rounded-xl border border-slate-200 shadow-lg"
              />
              <figcaption className="mt-3 text-center text-sm text-[#64748B]">
                {learn.imageCaption}
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="px-5 py-14 md:py-20">
          <div className="mx-auto max-w-5xl">
            <SectionTitle>{included.title}</SectionTitle>
            <div className="mt-10 grid items-center gap-8 md:grid-cols-2">
              <Image
                src={COVER}
                alt={included.imageAlt}
                width={1080}
                height={1080}
                sizes="(min-width: 768px) 480px, 100vw"
                className="mx-auto h-auto w-full max-w-md rounded-2xl shadow-xl md:max-w-none"
              />
              <ul className="space-y-4">
                {included.items.map((item) => (
                  <li
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <h3 className="text-lg font-bold text-[#1B2E4F]">{item.title}</h3>
                    <p className="mt-2 leading-relaxed text-[#64748B]">{item.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-[#1B2E4F] px-5 py-14 text-white md:py-20">
          <div className="mx-auto grid max-w-4xl items-center gap-10 md:grid-cols-2">
            <div className="text-center">
              <SectionTitle>{mobile.title}</SectionTitle>
              <p className="mt-5 text-lg leading-relaxed text-slate-200">{mobile.body}</p>
            </div>
            <div className="mx-auto w-full max-w-72 rounded-[2.75rem] border border-white/20 bg-[#0F1E36] p-3 shadow-2xl">
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1.5 w-20 rounded-full bg-white/25"
              />
              <Image
                src="/excel/celular.png"
                alt={mobile.imageAlt}
                width={520}
                height={1340}
                sizes="264px"
                className="h-auto w-full rounded-[2rem] bg-white"
              />
            </div>
          </div>
        </section>

        <section className="px-5 py-14 md:py-20">
          <div className="mx-auto max-w-5xl">
            <SectionTitle>{steps.title}</SectionTitle>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.items.map((step, index) => (
                <li
                  key={step}
                  className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:flex-col"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0EA5A4] text-xl font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <p className="text-lg leading-snug">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-white px-5 py-14 md:py-20">
          <div className="mx-auto max-w-4xl">
            <SectionTitle>{audience.title}</SectionTitle>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[#16A34A]/30 bg-[#16A34A]/5 p-6">
                <h3 className="mb-5 text-xl font-bold text-[#15803D]">{audience.yes.title}</h3>
                <IconList items={audience.yes.items} />
              </div>
              <div className="rounded-2xl border border-[#DC2626]/30 bg-[#DC2626]/5 p-6">
                <h3 className="mb-5 text-xl font-bold text-[#DC2626]">{audience.no.title}</h3>
                <IconList items={audience.no.items} tone="no" />
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 py-14 md:py-20">
          <div className="mx-auto max-w-lg rounded-3xl border-2 border-[#0EA5A4] bg-white p-6 shadow-xl md:p-10">
            <SectionTitle>{price.title}</SectionTitle>
            <div className="mt-8">
              <IconList items={price.includes} />
            </div>
            <div className="mt-8 flex justify-center">
              <BuyButton placement="price-bottom">{t.cta}</BuyButton>
            </div>
            <div className="mt-6">
              <IconList items={price.facts} label={price.factsLabel} />
            </div>
            <div className="mt-8 rounded-2xl bg-[#F8FAFC] p-5">
              <h3 className="font-bold">{price.guaranteeTitle}</h3>
              <p className="mt-2 leading-relaxed text-[#64748B]">{price.guarantee}</p>
            </div>
          </div>
        </section>

        <section id="compra-segura" className="bg-white px-5 py-14 md:py-20">
          <div className="mx-auto max-w-4xl">
            <SectionTitle>{guarantee.title}</SectionTitle>
            <p className="mx-auto mt-5 max-w-2xl text-center text-lg leading-relaxed text-[#64748B]">
              {guarantee.intro}
            </p>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
                <h3 className="text-xl font-bold text-[#1B2E4F]">{guarantee.payment.title}</h3>
                <p className="mt-3 text-lg leading-snug">{guarantee.payment.body}</p>
                <p className="mt-3 text-sm text-[#64748B]">{guarantee.payment.note}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
                <h3 className="text-xl font-bold text-[#1B2E4F]">{guarantee.delivery.title}</h3>
                <ol className="mt-4 space-y-4">
                  {guarantee.delivery.steps.map((step, index) => (
                    <li key={step} className="flex gap-4">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0EA5A4] text-lg font-bold text-white"
                      >
                        {index + 1}
                      </span>
                      <p className="leading-snug">{step}</p>
                    </li>
                  ))}
                </ol>
                <p className="mt-5 rounded-xl bg-[#FBBF24]/20 p-3 text-sm font-semibold">
                  {guarantee.delivery.oxxoNote}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#0EA5A4] bg-white p-6 shadow-sm md:col-span-2">
                <h3 className="text-xl font-bold text-[#0F766E]">{guarantee.refund.title}</h3>
                <p className="mt-3 text-lg leading-relaxed">{guarantee.refund.body}</p>
                <p className="mt-3 leading-relaxed text-[#64748B]">{guarantee.refund.how}</p>
                <Contact className="mt-4 text-[#64748B]" lead={guarantee.refund.contactLead} />
              </div>
            </div>
          </div>
        </section>

        <section id="quien-hizo" className="px-5 py-14 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            {/* Decorative initial, not a photo. Swap for an <Image> of the maker when one exists. */}
            <div
              aria-hidden="true"
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#1B2E4F] text-3xl font-extrabold text-white"
            >
              {about.initial}
            </div>
            <div className="mt-4">
              <SectionTitle>{about.title}</SectionTitle>
            </div>
            <p className="mt-5 text-lg leading-relaxed text-[#64748B]">{about.body}</p>
            <Contact className="mt-6 text-[#64748B]" lead={about.contactLead} />
          </div>
        </section>

        <section id="faq" className="bg-white px-5 py-14 md:py-20">
          <div className="mx-auto max-w-2xl">
            <SectionTitle>{faq.title}</SectionTitle>
            <div className="mt-10 space-y-3">
              {faq.items.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border border-slate-200 bg-[#F8FAFC]"
                >
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span
                      aria-hidden="true"
                      className="text-2xl leading-none text-[#0EA5A4] transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 leading-relaxed text-[#64748B]">{item.answer}</p>
                </details>
              ))}
            </div>
            <Contact className="mt-8 text-center text-[#64748B]" />
          </div>
        </section>

        <section id="cierre" className="bg-[#0F1E36] px-5 py-16 text-white md:py-24">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-8">
            <SectionTitle>{closing.title}</SectionTitle>
            <BuyButton placement="bottom">{t.cta}</BuyButton>
          </div>
        </section>
      </main>

      {/* Extra bottom padding on mobile keeps the sticky buy bar from covering the footer. */}
      <footer className="border-t border-white/10 bg-[#0F1E36] px-5 pt-10 pb-36 text-center text-slate-300 md:pb-10">
        <div className="mx-auto max-w-2xl">
          <p className="text-sm font-semibold">{footer.copyright}</p>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">{footer.legal}</p>
          {/* Plain links: a full page load leaves the Meta pixel behind. */}
          <div className="mt-4 flex flex-wrap justify-center gap-x-6">
            <a
              href="/privacidad"
              className="inline-block py-2 text-sm font-semibold text-[#5EEAD4] underline underline-offset-4"
            >
              {footer.privacy}
            </a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- must be a full load */}
            <a
              href="/"
              className="inline-block py-2 text-sm font-semibold text-[#5EEAD4] underline underline-offset-4"
            >
              {footer.back}
            </a>
          </div>
          <ConsentSettings />
          <Contact className="mt-3 text-sm" />
        </div>
      </footer>

      <StickyBuyBar heroId={HERO_ID}>{t.cta}</StickyBuyBar>
      <WhatsAppButton contexto="excel" />
    </div>
  );
}
