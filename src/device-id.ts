const KEY = 'gymlog.deviceId';

/** Random ID per installation. Stored with every saved record; used by sync as tie-breaker. */
export function getDeviceId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
