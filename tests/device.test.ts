import { describe, expect, it } from 'vitest';
import { formatBrowser, formatOS } from '../src/device';

const d = (o: Partial<Parameters<typeof formatBrowser>[0]>) => ({
  os: 'iOS',
  osVersion: '18.3',
  browser: 'Safari',
  browserVersion: '18.3',
  standalone: false,
  ...o,
});

describe('device labels', () => {
  it('names the installed iPhone app honestly (always Safari engine)', () => {
    expect(formatBrowser(d({ standalone: true }))).toBe('Home screen app (Safari engine 18.3)');
  });

  it('shows the browser in a tab', () => {
    expect(formatBrowser(d({ browser: 'Chrome', browserVersion: '131.0' }))).toBe('Chrome 131.0');
  });

  it('marks installed apps on Android', () => {
    expect(formatBrowser(d({ os: 'Android', browser: 'Chrome', browserVersion: '131.0', standalone: true }))).toBe(
      'Chrome 131.0 (installed app)',
    );
  });

  it('formats the OS', () => {
    expect(formatOS(d({}))).toBe('iOS 18.3');
  });
});
