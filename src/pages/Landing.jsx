import { useEffect, useState } from 'react';
import { cx } from '../components/cx.js';
import WaveText from '../components/WaveText.jsx';
import { pickPreviews, selectLandingPools } from '../../shared/landing-previews.js';
import { responsiveImageProps } from '../../shared/image-url.js';
import { PHOTO_URL } from '../site/photo.js';

const ITEMS = [
    { key: 'gallery', label: 'Gallery', href: '/gallery/' },
    { key: 'commissions', label: 'Commissions', href: '/commissions/' },
    { key: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/vyphir', handle: '@vyphir' },
    { key: 'twitter', label: 'Twitter', href: 'https://x.com/Vyphirr', handle: '@Vyphirr' },
    { key: 'bluesky', label: 'Bluesky', href: 'https://bsky.app/profile/samisaderp.bsky.social', handle: '@samisaderp' },
    { key: 'telegram', label: 'Telegram', href: 'https://t.me/Samisaderp#', handle: '@Samisaderp' },
    { key: 'toyhouse', label: 'Toyhouse', href: 'https://toyhou.se/samisaderp/characters', handle: 'samisaderp' },
    { key: 'steam', label: 'Steam', href: 'https://steamcommunity.com/profiles/76561199191219060/', handle: 'Add me' },
];

// Each row is two identical halves, so sliding it by half its width loops cleanly.
const ROW = 'Vyphir '.repeat(8);

// Touch screens have no hover, so these scenes take turns by themselves.
const TURNS = ['home', 'gallery', 'commissions'];
const TURN_MS = 3800;

/*
 * The pools of preview art are baked into the page at build time (landing-hub
 * spec section 4): the SSG writes them onto #root as data-previews and this
 * reads them back at hydration. `renderLanding` in scripts/render-pages.js bypasses the router
 * for '/' for the same reason -- it renders <Landing> directly with the
 * pool data instead of going through <App>.
 *
 * That covers a full page load only. Since the gravity-drop transitions
 * (page-transitions spec section 3) every internal link is a client-side
 * navigation, so arriving at '/' from any other page leaves the document that
 * was served for that page and #root carries no data-previews at all. The
 * effect below is the fallback for exactly that case: it derives the same
 * pools from the same two JSON files the build reads, using the same shared
 * selector, so both paths always agree.
 *
 * Which three images each scene shows is drawn at random from its pool on every
 * visit, after mount. Drawing during render would give the server and the
 * client different markup and break hydration; until the draw the scene has
 * no windows.
 */
function readEmbeddedPools() {
    if (typeof document === 'undefined') return null;
    const raw = document.getElementById('root')?.dataset.previews;
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function ArtScene({ name, on, images, title, detail }) {
    return (
        <div className={cx(`hub-scene hub-scene--art hub-scene--${name}`, on && 'is-on')} aria-hidden="true">
            {images.map((url) => (
                <div className="hub-window" key={url}>
                    <img {...responsiveImageProps(url, { sizes: '(max-aspect-ratio: 1/1) 60vw, 100vh' })} alt="" />
                </div>
            ))}
            {detail && <p className="hub-card"><b>{title}</b> {detail}</p>}
        </div>
    );
}

export default function Landing({ pools: givenPools }) {
    const [embedded, setEmbedded] = useState(readEmbeddedPools);
    const [picked, setPicked] = useState(null);
    const [scene, setScene] = useState('home');
    const pools = givenPools || embedded;

    useEffect(() => {
        if (pools) setPicked(pickPreviews(pools));
    }, [pools]);

    useEffect(() => {
        if (pools) return undefined;
        let cancelled = false;
        Promise.all([
            fetch('/data/characters.json').then((r) => r.json()),
            fetch('/data/commissions.json').then((r) => r.json()),
        ])
            .then(([characters, commissions]) => {
                if (!cancelled) setEmbedded(selectLandingPools(characters, commissions));
            })
            .catch((error) => {
                console.error(error);
            });
        return () => {
            cancelled = true;
        };
    }, [pools]);

    useEffect(() => {
        if (typeof matchMedia !== 'function') return undefined;
        if (!matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches) return undefined;
        const timer = setInterval(() => {
            setScene((current) => TURNS[(TURNS.indexOf(current) + 1) % TURNS.length]);
        }, TURN_MS);
        return () => clearInterval(timer);
    }, []);

    const names = pools?.names || [];

    return (
        <div className="hub" data-scene={scene}>
            <h1 className="sr-only">Sam's Directory</h1>

            <div className="hub-rays" aria-hidden="true" />
            <div className={cx('hub-scene hub-scene--home', scene === 'home' && 'is-on')} aria-hidden="true">
                <div className="hub-rows">
                    {Array.from({ length: 8 }, (_, i) => <p className="hub-row" key={i}>{ROW}</p>)}
                </div>
                <p className="hub-name">
                    {Array.from('Vyphir', (letter, i) => <span key={i}>{letter}</span>)}
                </p>
            </div>
            <ArtScene
                name="gallery"
                on={scene === 'gallery'}
                images={picked?.gallery || []}
                title={`${names.length} characters`}
                detail={new Intl.ListFormat('en-GB').format(names)}
            />
            <ArtScene
                name="commissions"
                on={scene === 'commissions'}
                images={picked?.commissions || []}
                title={pools?.open ? 'Open now' : 'Closed for now'}
                detail={(pools?.prices || []).join(', ')}
            />
            {ITEMS.filter((item) => item.handle).map((item) => (
                <p className={cx('hub-handle', scene === item.key && 'is-on')} key={item.key} aria-hidden="true">{item.handle}</p>
            ))}

            <div className="hub-anchor">
                <a className="hub-photo" href="/" aria-label="Home">
                    <img src={PHOTO_URL} alt="" />
                </a>

                <nav className="hub-nav" onMouseLeave={() => setScene('home')}>
                    {ITEMS.map((item) => {
                        const external = item.handle
                            ? { target: '_blank', rel: 'noopener noreferrer' }
                            : {};
                        return (
                            <a
                                className={`hub-item hub-item--${item.key}`}
                                key={item.key}
                                href={item.href}
                                onMouseEnter={() => setScene(item.key)}
                                onFocus={() => setScene(item.key)}
                                onBlur={() => setScene('home')}
                                {...external}
                            >
                                <span className="hub-halo" aria-hidden="true">{item.label}</span>
                                <WaveText className="hub-word" text={item.label} />
                            </a>
                        );
                    })}
                </nav>
            </div>
        </div>
    );
}
