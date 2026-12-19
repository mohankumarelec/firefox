import { Gecko } from './gecko.js';

const status = document.querySelector('#status');
const canvas = document.querySelector('#screen');
const relay = new URL('wisp/', location.href);
relay.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';

const startup = performance.now();
const gecko = new Gecko({
  canvas,
  wasm: { url: new URL('gecko.wasm.zst', import.meta.url).href, compressed: true },
  width: innerWidth,
  height: innerHeight,
  wispUrl: relay.href,
  env: {
    GECKO_GPU: '1',
    GECKO_GL_PASSTHROUGH: '1',
    GECKO_WR_DIRECT: '1',
    GECKO_APZ: '1',
    GECKO_NOWASMJIT: '1',
    GECKO_SKIP_OPFS: '1',
  },
});

try {
  await gecko.init();
  status.textContent = 'Initializing viewport…';
  const startupUrl = new URLSearchParams(location.search).get('url');
  if (startupUrl) {
    await navigate(startupUrl);
  } else {
    await gecko.load('data:text/html,<!doctype html><title>Agent browser</title>');
  }
  performance.measure('agent-browser-startup', { start: startup });
  status.hidden = true;
} catch (error) {
  status.textContent = `Browser failed to start. ${error.message}`;
  throw error;
}

let resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => gecko.resize(innerWidth, innerHeight), 150);
});

function navigate(url) {
  const target = new URL(url);
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    throw new TypeError('Page URLs must use HTTP or HTTPS');
  }
  return gecko.load(target.href);
}

async function inspect() {
  const result = await gecko.evalChrome(`
    JSON.stringify({
      url: location.href,
      title: document.title,
      text: document.body?.innerText.slice(0, 20000) ?? '',
      resources: performance.getEntriesByType('resource').slice(-100).map(entry => ({
        url: entry.name,
        type: entry.initiatorType,
        duration: entry.duration,
        status: entry.responseStatus,
      })),
    })
  `);
  return JSON.parse(result);
}

Object.defineProperty(window, 'agentBrowser', {
  value: Object.freeze({ navigate, inspect }),
});
