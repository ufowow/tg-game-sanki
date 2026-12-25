import { CFG } from './config';
let tg: any;
const KEY = 'sled_best';

// скрипт Telegram грузим с тайм-аутом, чтобы игра открывалась и без доступа к telegram.org
export async function initPlatform(onPause: () => void) {
  await new Promise<void>(done => {
    const s = document.createElement('script');
    s.src = 'https://telegram.org/js/telegram-web-app.js';
    s.onload = s.onerror = () => done();
    document.head.append(s);
    setTimeout(done, 4000);
  });
  tg = (window as any).Telegram?.WebApp;
  document.addEventListener('visibilitychange', () => document.hidden && onPause());
  if (!tg) return;
  tg.ready(); tg.expand();
  if (tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes();
  tg.onEvent('deactivated', onPause);
}
const cloud = () => (tg?.initData && tg.isVersionAtLeast('6.9') ? tg.CloudStorage : null);
const local = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };

export function loadBest(): Promise<number> {
  const c = cloud();
  if (!c) return Promise.resolve(local());
  return new Promise(res => {
    c.getItem(KEY, (e: unknown, v: string) => res(Math.max(local(), e ? 0 : Number(v) || 0)));
    setTimeout(() => res(local()), 3000);
  });
}
export function saveBest(v: number) {
  try { localStorage.setItem(KEY, String(v)); } catch { /* недоступно */ }
  cloud()?.setItem(KEY, String(v));
}
export function share(text: string) {
  const url = `https://t.me/share/url?url=${encodeURIComponent(CFG.gameUrl || location.href.split('#')[0])}&text=${encodeURIComponent(text)}`;
  if (tg?.initData) tg.openTelegramLink(url); else window.open(url, '_blank');
}
