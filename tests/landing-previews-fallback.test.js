import test from 'node:test';
import assert from 'node:assert/strict';
import { act, create } from 'react-test-renderer';
import Landing from '../src/pages/Landing.jsx';

const CHARACTERS = { characters: [{ slug: 'a', name: 'A', images: [{ url: 'https://img/a.png', nsfw: false }] }] };
const COMMISSIONS = { pastWork: [{ url: 'https://img/c.png', nsfw: false }] };

function withFetch(run) {
    const originalFetch = globalThis.fetch;
    const originalDocument = globalThis.document;
    const calls = [];

    globalThis.document = { getElementById: () => null };
    globalThis.fetch = async (url) => {
        calls.push(url);
        const body = url.includes('characters') ? CHARACTERS : COMMISSIONS;
        return new Response(JSON.stringify(body), { status: 200 });
    };

    return Promise.resolve(run(calls)).finally(() => {
        globalThis.fetch = originalFetch;
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
    });
}

test('fetches preview art when there is no prop and no embedded data', async () => {
    await withFetch(async (calls) => {
        let tree;
        act(() => {
            tree = create(<Landing />);
        });
        await act(async () => {});
        assert.deepEqual(calls.sort(), ['/data/characters.json', '/data/commissions.json']);
        assert.match(JSON.stringify(tree.toJSON()), /https:\/\/img\/a\.png/);
    });
});

test('does not fetch when pools were passed as a prop', async () => {
    await withFetch(async (calls) => {
        act(() => {
            create(<Landing pools={{ gallery: ['https://img/p.png'], commissions: [] }} />);
        });
        await act(async () => {});
        assert.deepEqual(calls, []);
    });
});

test('draws the preview art from the pools once mounted, not during render', async () => {
    await withFetch(async () => {
        const pools = { gallery: ['https://img/g1.png', 'https://img/g2.png'], commissions: ['https://img/c1.png'] };
        let tree;
        act(() => {
            tree = create(<Landing pools={pools} />);
        });
        await act(async () => {});
        const json = JSON.stringify(tree.toJSON());
        for (const url of [...pools.gallery, ...pools.commissions]) assert.match(json, new RegExp(url.replaceAll('.', '\\.')));
    });
});

/*
 * The nav word decides what fills the screen, by pointer and by keyboard.
 */
test('hovering or focusing a nav word sets the scene and leaving restores it', async () => {
    await withFetch(async () => {
        let tree;
        await act(async () => {
            tree = create(<Landing pools={{ gallery: [], commissions: [] }} />);
        });
        const scene = () => tree.root.findByProps({ className: 'hub' }).props['data-scene'];
        const steam = tree.root.find((node) => node.type === 'a' && node.props.className.includes('hub-item--steam'));
        const nav = tree.root.findByType('nav');

        assert.equal(scene(), 'home');
        act(() => steam.props.onMouseEnter());
        assert.equal(scene(), 'steam');
        act(() => nav.props.onMouseLeave());
        assert.equal(scene(), 'home');
        act(() => steam.props.onFocus());
        assert.equal(scene(), 'steam');
        act(() => steam.props.onBlur());
        assert.equal(scene(), 'home');
    });
});

test('touch screens take turns through the scenes, and stop on unmount', async (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const original = globalThis.matchMedia;
    globalThis.matchMedia = () => ({ matches: true });
    try {
        await withFetch(async () => {
            let tree;
            await act(async () => {
                tree = create(<Landing pools={{ gallery: [], commissions: [] }} />);
            });
            const scene = () => tree.root.findByProps({ className: 'hub' }).props['data-scene'];
            const seen = [scene()];
            for (let i = 0; i < 3; i++) {
                act(() => t.mock.timers.tick(3800));
                seen.push(scene());
            }
            assert.deepEqual(seen, ['home', 'gallery', 'commissions', 'home']);
            act(() => tree.unmount());
        });
    } finally {
        globalThis.matchMedia = original;
    }
});
