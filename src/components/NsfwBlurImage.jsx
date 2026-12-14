import { useState } from 'react';
import EnlargeableImage from './EnlargeableImage.jsx';

export default function NsfwBlurImage({ src, alt = '', nsfw = false, width, sizes }) {
    const [revealed, setRevealed] = useState(false);

    if (!nsfw) return <EnlargeableImage src={src} alt={alt} width={width} sizes={sizes} />;

    return (
        <div className={`char-image-wrap nsfw-blur ${revealed ? 'revealed' : ''}`.trim()} data-nsfw="true">
            <EnlargeableImage src={src} alt={alt} wrap={false} width={width} sizes={sizes} />
            {!revealed && (
                <div className="nsfw-warning" onClick={() => setRevealed(true)}>
                    NSFW (click to reveal)
                </div>
            )}
        </div>
    );
}
