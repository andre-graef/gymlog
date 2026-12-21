import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/press-start-2p';
import './style.css';
import { App } from './app';
import { setupDbGuards } from './db';

registerSW({ immediate: true });
setupDbGuards();
render(<App />, document.getElementById('app')!);
