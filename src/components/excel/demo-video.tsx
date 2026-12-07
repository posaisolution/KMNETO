'use client';

import { trackVideo } from '@/lib/excel/pixel';
import { excelMessages as t } from '@/lib/i18n/excel';

/** Demo video: loads nothing until played, never autoplays; the play is reported through the consent-gated pixel. */
export function DemoVideo() {
  const { video } = t;

  return (
    <figure className="mt-8">
      <video
        controls
        playsInline
        preload="none"
        poster="/excel/calculadora-portada.jpg"
        width={1280}
        height={678}
        aria-label={video.ariaLabel}
        onPlay={trackVideo}
        className="h-auto w-full rounded-xl border border-slate-200 bg-black shadow-lg"
      >
        <source src="/excel/calculadora.mp4" type="video/mp4" />
        {video.fallback}
      </video>
      <figcaption className="mt-3 text-center text-sm text-[#64748B]">{video.caption}</figcaption>
    </figure>
  );
}
