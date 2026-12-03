import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InstallAppButton } from './install-app-button';

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';

function mockStandalone(standalone: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: standalone && query.includes('standalone'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn(),
  })) as never;
}

function setUserAgent(ua: string) {
  Object.defineProperty(window.navigator, 'userAgent', { value: ua, configurable: true });
}

function fireInstallPrompt() {
  const prompt = vi.fn(async () => undefined);
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

describe('InstallAppButton', () => {
  beforeEach(() => {
    mockStandalone(false);
    setUserAgent(ANDROID_UA);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing until the browser offers installation', () => {
    const { container } = render(<InstallAppButton />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the button after beforeinstallprompt and calls prompt() on click', async () => {
    render(<InstallAppButton />);
    const { event, prompt } = fireInstallPrompt();

    expect(event.defaultPrevented).toBe(true);
    const button = screen.getByRole('button', { name: 'Instalar app' });
    expect(button.className).toContain('min-h-12');

    await act(async () => {
      fireEvent.click(button);
    });
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('hides itself after appinstalled', () => {
    render(<InstallAppButton />);
    fireInstallPrompt();
    expect(screen.getByRole('button', { name: 'Instalar app' })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders nothing when already running standalone', () => {
    mockStandalone(true);
    const { container } = render(<InstallAppButton />);
    fireInstallPrompt();
    expect(container).toBeEmptyDOMElement();
  });

  it('shows iOS instructions instead of the button on iPhone Safari', () => {
    setUserAgent(IPHONE_UA);
    render(<InstallAppButton />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(
      screen.getByText('Toca Compartir y luego Añadir a pantalla de inicio'),
    ).toBeInTheDocument();
  });

  it('shows nothing on iOS when already standalone', () => {
    setUserAgent(IPHONE_UA);
    mockStandalone(true);
    const { container } = render(<InstallAppButton />);
    expect(container).toBeEmptyDOMElement();
  });
});
