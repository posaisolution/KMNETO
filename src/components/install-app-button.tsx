'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

import { messages } from '@/lib/i18n/messages';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type Mode = 'none' | 'prompt' | 'ios';

const copy = messages.install;

type Env = 'server' | 'standalone' | 'ios' | 'other';

function readEnv(): Env {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true;
  if (standalone) return 'standalone';
  return /iPhone|iPad|iPod/i.test(nav.userAgent) ? 'ios' : 'other';
}

const subscribeNoop = () => () => {};

export function InstallAppButton() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const env = useSyncExternalStore<Env>(subscribeNoop, readEnv, () => 'server');

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const hidden = installed || env === 'server' || env === 'standalone';
  const mode: Mode = hidden ? 'none' : installEvent ? 'prompt' : env === 'ios' ? 'ios' : 'none';
  if (mode === 'none') return null;

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <p className="text-lg font-bold text-fg">{copy.title}</p>
      {mode === 'prompt' ? (
        <>
          <p className="text-base text-muted">{copy.hint}</p>
          <button
            type="button"
            onClick={install}
            className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-gain px-5 py-3 text-base font-bold text-white shadow-sm"
          >
            {copy.button}
          </button>
        </>
      ) : (
        <p className="text-base text-muted">{copy.iosInstructions}</p>
      )}
    </section>
  );
}
