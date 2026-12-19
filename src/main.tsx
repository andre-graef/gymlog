import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/press-start-2p';
import './style.css';
import { App } from './app';

registerSW({ immediate: true });
render(<App />, document.getElementById('app')!);
