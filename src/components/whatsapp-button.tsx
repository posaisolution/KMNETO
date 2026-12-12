import { messages } from '@/lib/i18n/messages';
import { enlaceWhatsapp, normalizarNumero, whatsappHabilitado } from '@/lib/whatsapp';

type Props = {
  /** Picks the prefilled message and the offset (the Excel page has a sticky buy bar). */
  contexto: 'excel' | 'app';
  /** Lift the button on mobile so it does not cover a sticky bottom bar. */
  sobreBarra?: boolean;
};

const BASE =
  'fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#0F1E36] text-white shadow-lg ring-2 ring-white transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E36]';

// On /excel the mobile sticky buy bar (~4.5rem + safe area) must stay uncovered.
const OFFSET = {
  app: 'bottom-[calc(1.5rem+env(safe-area-inset-bottom))]',
  excel:
    'bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]',
} as const;

/**
 * Floating WhatsApp contact link. Renders nothing unless NEXT_PUBLIC_WHATSAPP_NUMBER is
 * valid and NEXT_PUBLIC_WHATSAPP_ENABLED is not false/0. The vars are read through
 * literal `process.env.NEXT_PUBLIC_*` so Next inlines them. No tracking on click.
 */
export function WhatsAppButton({ contexto, sobreBarra = false }: Props) {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const habilitado = process.env.NEXT_PUBLIC_WHATSAPP_ENABLED;
  const numero = normalizarNumero(raw);

  if (!numero || !whatsappHabilitado({ numero: raw, habilitado })) return null;

  const t = messages.whatsapp;
  const mensaje = contexto === 'excel' ? t.mensajeExcel : t.mensajeApp;
  const offset = sobreBarra ? OFFSET.excel : OFFSET[contexto];

  return (
    <a
      href={enlaceWhatsapp(numero, mensaje)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.ariaLabel}
      className={`${BASE} ${offset}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5Z" />
      </svg>
    </a>
  );
}
