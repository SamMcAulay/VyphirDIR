/*
 * Cloudinary delivery sizing.
 *
 * Uploads land in Cloudinary as untouched originals — the art is often a
 * multi-megabyte PNG — and for a long time every one of them was painted
 * straight into a thumbnail. That is what exhausted the free tier's monthly
 * bandwidth: the landing hub alone redraws a random handful on every visit.
 *
 * Cloudinary resizes on delivery when the URL carries a transformation
 * segment after '/upload/', so the fix is a URL rewrite at render time and
 * nothing more. 'f_auto' picks AVIF/WebP per browser, 'q_auto' picks the
 * quality, and 'c_limit' caps the width without ever upscaling or cropping.
 * Derived images are built once and then cached by Cloudinary forever.
 *
 * Every helper here is a no-op for any host that is not a Cloudinary upload,
 * so the site photo (toyhou.se) passes through untouched and moving the
 * library to another host later needs no change at the call sites.
 */

const UPLOAD_PREFIX = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

// A leading 'w_800' / 'f_auto,q_auto' style segment means someone already
// sized this URL; a leading 'v1785421004' means it is still the raw original.
const TRANSFORMATION_SEGMENT = /(^|,)[a-z]{1,3}_/;

/*
 * The rendered widths the site actually asks for, in CSS pixels. Tiles and
 * strips sit in a 1280px grid, so 'tile' covers a 420px cell on a 2x screen;
 * 'full' is the cap for the /i/ permalink, where the point is to see the
 * piece properly but still not to ship 8MB.
 */
export const WIDTHS = {
    preview: 400,
    tile: 800,
    hero: 1200,
    full: 1600,
};

export function sizedImageUrl(url, width) {
    const href = String(url ?? '');
    const match = href.match(UPLOAD_PREFIX);
    if (!match) return href;

    const [, prefix, rest] = match;
    if (TRANSFORMATION_SEGMENT.test(rest.split('/')[0])) return href;

    return `${prefix}f_auto,q_auto,c_limit,w_${width}/${rest}`;
}

/*
 * Returns undefined rather than a single-candidate string when the host
 * cannot be resized, so callers can spread it onto an <img> and have React
 * drop the attribute instead of pinning the browser to one width.
 */
export function imageSrcSet(url, widths) {
    const href = String(url ?? '');
    if (sizedImageUrl(href, widths[0]) === href) return undefined;
    return widths.map((width) => `${sizedImageUrl(href, width)} ${width}w`).join(', ');
}

/*
 * The <img> attributes for one rendered image: spread onto the element and
 * follow with the alt and loading attributes. 'sizes' only means anything
 * next to a 'srcSet', so a host we cannot resize gets back the plain src it
 * always had and no stray attributes.
 */
export function responsiveImageProps(url, { width = WIDTHS.tile, sizes } = {}) {
    const srcSet = imageSrcSet(url, [...new Set([WIDTHS.preview, width])]);
    return {
        src: sizedImageUrl(url, width),
        ...(srcSet ? { srcSet, sizes } : {}),
    };
}
