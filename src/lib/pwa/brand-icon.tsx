import { ImageResponse } from 'next/og';

import { BRAND_COLOR } from './brand';

interface BrandIconOptions {
  size: number;
  /** Full-bleed square with extra padding so OS masks never crop the letters. */
  maskable?: boolean;
}

export function brandIcon({ size, maskable = false }: BrandIconOptions): ImageResponse {
  const radius = maskable ? 0 : Math.round(size * 0.22);
  const fontSize = Math.round(size * (maskable ? 0.36 : 0.48));

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: BRAND_COLOR,
          borderRadius: radius,
          color: '#ffffff',
          fontSize,
          fontWeight: 800,
          letterSpacing: -2,
        }}
      >
        Km
      </div>
    ),
    { width: size, height: size },
  );
}
