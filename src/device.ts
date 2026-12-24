// Detects OS + browser with versions. User-agent strings are partly frozen by browsers
// (e.g. macOS always "10.15.7", Chrome on Android always "Android 10"), so on Chromium
// we ask the User-Agent Client Hints API for the real values.

export interface DeviceInfo {
  os: string;
  osVersion: string;
  browser: string;
  browserVersion: string;
  /** Running as installed home-screen app (not in a browser tab). */
  standalone: boolean;
}

interface UAData {
  getHighEntropyValues(hints: string[]): Promise<{
    platformVersion?: string;
    fullVersionList?: { brand: string; version: string }[];
  }>;
}

function detectOS(ua: string): string {
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPod/.test(ua)) return 'iOS';
  // iPadOS pretends to be macOS; touch support gives it away.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPadOS';
  if (/Macintosh|Mac OS X/.test(ua)) return 'macOS';
  if (/Windows/.test(ua)) return 'Windows';
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Unknown';
}

function detectOSVersion(os: string, ua: string): string {
  const m =
    os === 'iOS' || os === 'iPadOS'
      ? ua.match(/OS (\d+[_.]\d+(?:[_.]\d+)?) like Mac/) ?? ua.match(/Version\/(\d+(?:\.\d+)*)/)
      : os === 'Android'
        ? ua.match(/Android (\d+(?:\.\d+)*)/)
        : os === 'macOS'
          ? ua.match(/Mac OS X (\d+[_.]\d+(?:[_.]\d+)?)/)
          : os === 'Windows'
            ? ua.match(/Windows NT (\d+\.\d+)/)
            : null;
  return m ? m[1].replace(/_/g, '.') : '';
}

function detectBrowser(ua: string, os: string, osVersion: string): { browser: string; browserVersion: string } {
  const rules: [string, RegExp][] = [
    ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
    ['Opera', /(?:OPR|OPT)\/([\d.]+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
    ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
    ['Safari', /Version\/([\d.]+).*Safari/],
  ];
  for (const [browser, re] of rules) {
    const m = ua.match(re);
    if (m) return { browser, browserVersion: m[1] };
  }
  // Installed iOS web apps drop the "Safari" token; Safari's version follows iOS.
  if (os === 'iOS' || os === 'iPadOS') return { browser: 'Safari', browserVersion: osVersion };
  return { browser: 'Unknown', browserVersion: '' };
}

export async function getDeviceInfo(): Promise<DeviceInfo> {
  const ua = navigator.userAgent;
  const os = detectOS(ua);
  let osVersion = detectOSVersion(os, ua);
  let { browser, browserVersion } = detectBrowser(ua, os, osVersion);

  const uaData = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
  if (uaData?.getHighEntropyValues) {
    try {
      const h = await uaData.getHighEntropyValues(['platformVersion', 'fullVersionList']);
      if (h.platformVersion) {
        // Windows reports 13+ for Windows 11.
        osVersion = os === 'Windows' ? (parseInt(h.platformVersion) >= 13 ? '11' : '10') : h.platformVersion;
      }
      const list = h.fullVersionList ?? [];
      const b =
        list.find((x) => !/Not.?A.?Brand|Chromium/i.test(x.brand)) ?? list.find((x) => x.brand === 'Chromium');
      if (b) {
        browser = b.brand.replace(/^Google /, '').replace(/^Microsoft /, '');
        browserVersion = b.version;
      }
    } catch {
      // Keep the user-agent values.
    }
  }
  const standalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
  return { os, osVersion, browser, browserVersion, standalone };
}

export function formatOS(d: DeviceInfo): string {
  return [d.os, d.osVersion].filter(Boolean).join(' ');
}

export function formatBrowser(d: DeviceInfo): string {
  // On iPhone/iPad an installed web app always runs in iOS's own web-app window (Safari engine),
  // whichever browser it was added from.
  if (d.standalone && (d.os === 'iOS' || d.os === 'iPadOS')) {
    return `Home screen app (Safari engine${d.browserVersion ? ` ${d.browserVersion}` : ''})`;
  }
  const name = [d.browser, d.browserVersion].filter(Boolean).join(' ');
  return d.standalone ? `${name} (installed app)` : name;
}
