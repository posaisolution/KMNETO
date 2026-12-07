import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';

import { excelMessages as t } from '@/lib/i18n/excel';
import { trackVideo } from '@/lib/excel/pixel';

import { DemoVideo } from './demo-video';

vi.mock('@/lib/excel/pixel', () => ({ trackVideo: vi.fn() }));

afterEach(() => {
  vi.mocked(trackVideo).mockClear();
  cleanup();
});

describe('DemoVideo', () => {
  it('renders a labelled player with controls, no preload and a poster', () => {
    const { container } = render(<DemoVideo />);
    const video = container.querySelector('video')!;

    expect(video).toHaveAttribute('controls');
    expect(video).toHaveAttribute('preload', 'none');
    expect(video).toHaveAttribute('poster', '/excel/calculadora-portada.jpg');
    expect(video).toHaveAttribute('aria-label', t.video.ariaLabel);
    expect(video).toHaveAttribute('width', '1280');
    expect(video).toHaveAttribute('height', '678');
    expect(video.querySelector('source')).toHaveAttribute('src', '/excel/calculadora.mp4');
    expect(video).toHaveTextContent(t.video.fallback);
  });

  it('never autoplays, loops or starts muted', () => {
    const { container } = render(<DemoVideo />);
    const video = container.querySelector('video')!;

    for (const name of ['autoplay', 'loop', 'muted']) {
      expect(video).not.toHaveAttribute(name);
    }
  });

  it('says the numbers are example data', () => {
    const { getByText } = render(<DemoVideo />);

    expect(getByText(t.video.caption)).toBeInTheDocument();
  });

  it('reports a play through the consent-gated pixel', () => {
    const { container } = render(<DemoVideo />);

    fireEvent.play(container.querySelector('video')!);

    expect(trackVideo).toHaveBeenCalledTimes(1);
  });
});
