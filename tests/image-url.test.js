import test from 'node:test';
import assert from 'node:assert/strict';
import { sizedImageUrl, imageSrcSet, responsiveImageProps, WIDTHS } from '../shared/image-url.js';

const ORIGINAL = 'https://res.cloudinary.com/l89vlr4i/image/upload/v1785421004/vyphir/characters/392a6c2d.png';

test('inserts delivery transformations ahead of the version segment', () => {
    assert.equal(
        sizedImageUrl(ORIGINAL, 800),
        'https://res.cloudinary.com/l89vlr4i/image/upload/f_auto,q_auto,c_limit,w_800/v1785421004/vyphir/characters/392a6c2d.png'
    );
});

test('handles an upload url that carries no version segment', () => {
    assert.equal(
        sizedImageUrl('https://res.cloudinary.com/l89vlr4i/image/upload/vyphir/characters/a.png', 400),
        'https://res.cloudinary.com/l89vlr4i/image/upload/f_auto,q_auto,c_limit,w_400/vyphir/characters/a.png'
    );
});

test('leaves a url that already carries transformations alone', () => {
    const transformed = sizedImageUrl(ORIGINAL, 800);
    assert.equal(sizedImageUrl(transformed, 400), transformed);
});

test('passes non-Cloudinary hosts straight through', () => {
    const toyhouse = 'https://f2.toyhou.se/file/f2-toyhou-se/images/113402324_irRXncxlu389pbc.png?1768418401';
    assert.equal(sizedImageUrl(toyhouse, 800), toyhouse);
    assert.equal(sizedImageUrl('/public/local.png', 800), '/public/local.png');
    assert.equal(sizedImageUrl('https://files.vyphir.com/characters/a.png', 800), 'https://files.vyphir.com/characters/a.png');
});

test('returns an empty string for an empty or nullish url', () => {
    assert.equal(sizedImageUrl('', 800), '');
    assert.equal(sizedImageUrl(undefined, 800), '');
    assert.equal(sizedImageUrl(null, 800), '');
});

test('builds a width-descriptor srcset', () => {
    assert.equal(
        imageSrcSet(ORIGINAL, [400, 800]),
        `${sizedImageUrl(ORIGINAL, 400)} 400w, ${sizedImageUrl(ORIGINAL, 800)} 800w`
    );
});

test('omits the srcset entirely for a host it cannot resize', () => {
    assert.equal(imageSrcSet('https://f2.toyhou.se/file/a.png', [400, 800]), undefined);
    assert.equal(imageSrcSet('', [400, 800]), undefined);
});

test('builds img props with a srcset and sizes for a resizable host', () => {
    const props = responsiveImageProps(ORIGINAL, { sizes: '50vw' });
    assert.equal(props.src, sizedImageUrl(ORIGINAL, WIDTHS.tile));
    assert.equal(props.srcSet, imageSrcSet(ORIGINAL, [WIDTHS.preview, WIDTHS.tile]));
    assert.equal(props.sizes, '50vw');
});

test('drops srcset and sizes for a host that cannot be resized', () => {
    const toyhouse = 'https://f2.toyhou.se/file/a.png';
    assert.deepEqual(responsiveImageProps(toyhouse, { sizes: '50vw' }), { src: toyhouse });
});

test('does not repeat a width when the request is already the preview width', () => {
    const props = responsiveImageProps(ORIGINAL, { width: WIDTHS.preview });
    assert.equal(props.srcSet, `${sizedImageUrl(ORIGINAL, WIDTHS.preview)} 400w`);
});
