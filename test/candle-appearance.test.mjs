import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';
import { renderToStaticMarkup } from 'react-dom/server';
import { candleAppearance } from '../web/src/candle-appearance.ts';

// Render the actual illustration without loading the app's Firebase/router dependencies.
const source = readFileSync(new URL('../web/src/App.tsx', import.meta.url), 'utf8');
const component = source.slice(source.indexOf('function Flame('), source.indexOf('\nfunction ErrorNote'));
const compiled = ts.transpileModule(`export ${component}`, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS } }).outputText;
const exports = {};
new Function('exports', 'require', compiled)(exports, createRequire(import.meta.url));

test('An extinguished candle renders smoke at the wick and no flame or glow', () => {
  const html = renderToStaticMarkup(exports.Flame({ lit: false, heightRatio: .1 }));
  assert.doesNotMatch(html, /class="flame-outer"/);
  assert.doesNotMatch(html, /class="flame-glow"/);
  assert.match(html, /class="candle-smoke"/);
  assert.ok(Math.abs(Number(html.match(/--wax-height:([\d.]+)px/)[1]) - 12.6) < 1e-9);
});


test('Wax decreases across the cycle and stays at ten percent after expiration', () => {
  const candle = { status: 'active', startsAt: 1000, endsAt: 11000 };
  for (const [now, expected] of [[0, 1], [1000, 1], [6000, .55], [10999, .10009], [11000, .1], [15000, .1]]) {
    const appearance = candleAppearance(candle, now);
    assert.ok(Math.abs(appearance.heightRatio - expected) < 1e-9);
    assert.equal(appearance.lit, now < 11000);
    assert.equal(appearance.ended, now >= 11000);
    const html = renderToStaticMarkup(exports.Flame({ ...appearance, smoke: appearance.ended }));
    assert.equal(html.includes('class="flame-outer"'), now < 11000);
    assert.equal(html.includes('class="candle-smoke"'), now >= 11000);
  }
});

test('Ended candles stay extinguished; pending candles and missing dates remain stable', () => {
  assert.deepEqual(candleAppearance({ status: 'ended', startsAt: 1000, endsAt: 11000 }, 2000), { ended: true, lit: false, heightRatio: .1 });
  for (const status of ['pending_payment', 'pending_review', 'hidden', 'deleted']) {
    assert.deepEqual(candleAppearance({ status, startsAt: null, endsAt: null }, 2000), { ended: false, lit: false, heightRatio: 1 });
  }
  for (const [startsAt, endsAt] of [[null, null], [null, 11000], [1000, null], [11000, 1000]]) {
    assert.ok(Number.isFinite(candleAppearance({ status: 'active', startsAt, endsAt }, 0).heightRatio));
  }
  assert.equal(candleAppearance({ status: 'active', startsAt: 11000, endsAt: 21000 }, 11000).heightRatio, 1, 'A new cycle starts with fresh wax');
});
