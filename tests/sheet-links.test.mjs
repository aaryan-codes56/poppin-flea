// Each URL in a multi-link sheet cell must become its own link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkRuns } from '../lib/server/sheetLinks.js';

test('several URLs in one cell each get their own link', () => {
  const a = 'https://res.cloudinary.com/x/a.jpg';
  const b = 'https://res.cloudinary.com/x/b.jpg';
  const runs = linkRuns(`${a} ${b}`);
  assert.deepEqual(runs, [
    { startIndex: 0, format: { link: { uri: a } } },
    { startIndex: a.length, format: {} },
    { startIndex: a.length + 1, format: { link: { uri: b } } },
  ]);
});

test('text before a link stays plain; no URLs means no runs', () => {
  assert.deepEqual(linkRuns('see https://x.y/z'), [
    { startIndex: 0, format: {} },
    { startIndex: 4, format: { link: { uri: 'https://x.y/z' } } },
  ]);
  assert.deepEqual(linkRuns(''), []);
  assert.deepEqual(linkRuns(undefined), []);
});
