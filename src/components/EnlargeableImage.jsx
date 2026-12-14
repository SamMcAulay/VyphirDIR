import { extractImageId } from '../../shared/image-id.js';
import { responsiveImageProps, WIDTHS } from '../../shared/image-url.js';

/*
 * The link still points at the /i/ permalink, which is where the piece can be
 * seen at full size; the image in the page itself only ever needs the width
 * the layout gives it (shared/image-url.js).
 */
export default function EnlargeableImage({ src, alt = '', className = '', wrap = true, width = WIDTHS.tile, sizes }) {
    const id = extractImageId(src);
    const img = <img {...responsiveImageProps(src, { width, sizes })} alt={alt} loading="lazy" />;
    const link = id ? (
        <a className="enlarge-link" href={`/i/${id}`} target="_blank" rel="noopener" aria-label={alt ? `Enlarge ${alt}` : 'Enlarge image'}>
            {img}
        </a>
    ) : (
        img
    );

    if (!wrap) return link;
    return <div className={`char-image-wrap ${className}`.trim()}>{link}</div>;
}
