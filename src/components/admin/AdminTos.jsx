import { useEffect, useState } from 'react';
import { CONFIRM_MESSAGE, moveItem } from './constants.js';
import AdminSaveBar, { SAVING, useUnsavedWarning } from './AdminSaveBar.jsx';

function emptyBullet() {
    return { type: 'plain', text: '', value: false };
}
function emptyPoint() {
    return { title: '', body: '', bullets: [] };
}

export default function AdminTos() {
    const [points, setPoints] = useState([]);
    const [loadError, setLoadError] = useState(false);
    const [status, setStatus] = useState({ message: '', isError: false });
    const [saved, setSaved] = useState(null);

    useEffect(() => {
        fetch('/data/tos.json')
            .then((r) => r.json())
            .then((d) => {
                const loaded = (d.points || []).map((p) => ({ ...p, bullets: p.bullets || [] }));
                setPoints(loaded);
                setSaved(JSON.stringify(loaded));
            })
            .catch((error) => {
                console.error('Failed to load current TOS data:', error);
                setLoadError(true);
                setStatus({ message: 'Could not load current TOS data — reload before editing.', isError: true });
            });
    }, []);

    const dirty = saved !== null && JSON.stringify(points) !== saved;
    useUnsavedWarning(dirty);

    function updatePoint(pi, patch) {
        setPoints((prev) => prev.map((p, i) => (i === pi ? { ...p, ...patch } : p)));
    }
    function movePoint(pi, direction) {
        setPoints((prev) => moveItem(prev, pi, direction));
    }
    function updateBullet(pi, bi, patch) {
        setPoints((prev) => prev.map((p, i) => (i !== pi ? p : { ...p, bullets: p.bullets.map((b, j) => (j === bi ? { ...b, ...patch } : b)) })));
    }
    function moveBullet(pi, bi, direction) {
        updatePoint(pi, { bullets: moveItem(points[pi].bullets, bi, direction) });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!window.confirm(CONFIRM_MESSAGE)) return;

        const cleaned = points
            .map((p) => ({
                title: (p.title || '').trim(),
                body: (p.body || '').trim(),
                bullets: p.bullets
                    .map((b) => (b.type === 'yesno' ? { type: 'yesno', text: (b.text || '').trim(), value: Boolean(b.value) } : { type: 'plain', text: (b.text || '').trim() }))
                    .filter((b) => b.text),
            }))
            .filter((p) => p.title);

        setStatus({ message: SAVING, isError: false });
        try {
            const response = await fetch('/api/publish-tos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ points: cleaned }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Unknown error');
            setSaved(JSON.stringify(points));
            setStatus({ message: 'Saved — live shortly', isError: false });
        } catch (error) {
            setStatus({ message: error.message, isError: true });
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <section className="admin-panel">
                <div className="admin-row">
                    <h2 className="admin-spacer">Terms of Service</h2>
                    <button type="button" className="secondary-button" onClick={() => setPoints((prev) => [...prev, emptyPoint()])}>Add point</button>
                </div>
                <div id="tos-points-rows">
                    {points.map((point, pi) => (
                        <details className="tos-point-row" key={pi}>
                            <summary>
                                <span className="admin-spacer">{pi + 1}. {point.title || 'Untitled point'}</span>
                                {/* preventDefault stops these buttons also toggling the <details> open/closed */}
                                <span className="admin-row" onClick={(e) => e.preventDefault()}>
                                    <button type="button" className="small-button" aria-label="Move point up" disabled={pi === 0} onClick={() => movePoint(pi, -1)}>↑</button>
                                    <button type="button" className="small-button" aria-label="Move point down" disabled={pi === points.length - 1} onClick={() => movePoint(pi, 1)}>↓</button>
                                    <button type="button" className="small-button danger-button" onClick={() => setPoints((prev) => prev.filter((_, i) => i !== pi))}>Remove</button>
                                </span>
                            </summary>
                            <label>Title</label>
                            <input type="text" className="tos-point-title" value={point.title} onChange={(e) => updatePoint(pi, { title: e.target.value })} />
                            <label>Body</label>
                            <textarea className="tos-point-body" rows={3} value={point.body} onChange={(e) => updatePoint(pi, { body: e.target.value })} />
                            <label>Bullets</label>
                            <div className="tos-bullet-rows">
                                {point.bullets.map((bullet, bi) => (
                                    <div className="admin-row" key={bi}>
                                        <select className="tos-bullet-type" aria-label="Bullet type" value={bullet.type} onChange={(e) => updateBullet(pi, bi, { type: e.target.value })}>
                                            <option value="plain">Plain</option>
                                            <option value="yesno">Yes / No</option>
                                        </select>
                                        <input type="text" className="tos-bullet-text" aria-label="Bullet text" placeholder="Bullet text" value={bullet.text} onChange={(e) => updateBullet(pi, bi, { text: e.target.value })} />
                                        {bullet.type === 'yesno' && (
                                            <label className="admin-check">
                                                <input type="checkbox" className="tos-bullet-value" checked={Boolean(bullet.value)} onChange={(e) => updateBullet(pi, bi, { value: e.target.checked })} /> Yes
                                            </label>
                                        )}
                                        <button type="button" className="small-button" aria-label="Move bullet up" disabled={bi === 0} onClick={() => moveBullet(pi, bi, -1)}>↑</button>
                                        <button type="button" className="small-button" aria-label="Move bullet down" disabled={bi === point.bullets.length - 1} onClick={() => moveBullet(pi, bi, 1)}>↓</button>
                                        <button type="button" className="small-button danger-button" onClick={() => updatePoint(pi, { bullets: point.bullets.filter((_, i) => i !== bi) })}>Remove</button>
                                    </div>
                                ))}
                            </div>
                            <button type="button" className="secondary-button" onClick={() => updatePoint(pi, { bullets: [...point.bullets, emptyBullet()] })}>Add bullet</button>
                        </details>
                    ))}
                </div>
            </section>
            <AdminSaveBar dirty={dirty} disabled={loadError} status={status} label="Save TOS" />
        </form>
    );
}
