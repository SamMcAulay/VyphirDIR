import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import AdminCharacters from '../src/components/admin/AdminCharacters.jsx';

const html = renderToStaticMarkup(<AdminCharacters />);

test('renders the character-list container server-side (populated client-side via fetch)', () => {
    assert.match(html, /id="character-list"/);
});

test('keeps the character form closed until Add or Edit is clicked', () => {
    assert.match(html, /Add character<\/button>/);
    assert.doesNotMatch(html, /id="char-name"|Publish Character/);
});

test('does not render any Font Awesome icon classes (admin CSP excludes cdnjs)', () => {
    assert.doesNotMatch(html, /fa-[a-z-]+/);
});
