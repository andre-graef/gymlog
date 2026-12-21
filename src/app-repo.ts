import { db } from './db';
import { getDeviceId } from './device-id';
import { Repo } from './repo';

/** The app-wide repository instance. */
export const repo = new Repo(db, getDeviceId());
