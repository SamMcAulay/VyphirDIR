import { useEffect, useState } from 'react';
import { CONFIRM_MESSAGE, moveItem } from './constants.js';
import AdminSaveBar, { SAVING, thumbUrl, useUnsavedWarning } from './AdminSaveBar.jsx';

function emptyTier() {
    return { name: '', price: '', description: '', example: '', newFile: null };
}
function emptyCategory() {
    return { name: '', tiers: [emptyTier()] };
}
function withoutFiles(categories) {
    return (categories || []).map((c) => ({ name: c.name || '', tiers: (c.tiers || []).map((t) => ({ ...t, newFile: null })) }));
}
// A chosen file stringifies to {} rather than null, so picking an image also counts as unsaved.
function snapshot(status, intro, specialOffer, categories) {
    return JSON.stringify({ status, intro, specialOffer, categories });
}

export default function AdminCommissionsInfo() {
    const [status, setStatus] = useState(true);
    const [intro, setIntro] = useState('');
    const [specialOffer, setSpecialOffer] = useState('');
    const [categories, setCategories] = useState([]);
    const [saved, setSaved] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [saveStatus, setSaveStatus] = useState({ message: '', isError: false });

    useEffect(() => {
        fetch('/data/commissions.json')
            .then((r) => r.json())
            .then((d) => {
                const loaded = withoutFiles(d.categories);
                setStatus(Boolean(d.status));
                setIntro(d.intro || '');
                setSpecialOffer(d.specialOffer || '');
                setCategories(loaded);
                setSaved(snapshot(Boolean(d.status), d.intro || '', d.specialOffer || '', loaded));
            })
            .catch((error) => {
                console.error('Failed to load current commissions data:', error);
                setLoadError(true);
                setSaveStatus({ message: 'Could not load current commission data — reload before saving.', isError: true });
            });
    }, []);

    const dirty = saved !== null && snapshot(status, intro, specialOffer, categories) !== saved;
    useUnsavedWarning(dirty);

    function updateCategory(ci, patch) {
        setCategories((prev) => prev.map((c, i) => (i === ci ? { ...c, ...patch } : c)));
    }
    function updateTiers(ci, change) {
        setCategories((prev) => prev.map((c, i) => (i === ci ? { ...c, tiers: change(c.tiers) } : c)));
    }
    function updateTier(ci, ti, patch) {
        updateTiers(ci, (tiers) => tiers.map((t, i) => (i === ti ? { ...t, ...patch } : t)));
    }

    // Moves a tier to the end of another category.
    function moveTierTo(ci, ti, target) {
        setCategories((prev) => {
            const tier = prev[ci].tiers[ti];
            return prev.map((c, i) => {
                if (i === ci) return { ...c, tiers: c.tiers.filter((_, j) => j !== ti) };
                if (i === target) return { ...c, tiers: [...c.tiers, tier] };
                return c;
            });
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!window.confirm(CONFIRM_MESSAGE)) return;

        const cleaned = [];
        const tierFiles = [];
        categories.forEach((category) => {
            const tiers = [];
            category.tiers.forEach((tier) => {
                const name = (tier.name || '').trim();
                const price = (tier.price || '').trim();
                const description = (tier.description || '').trim();
                const example = tier.example || '';
                if (!name && !price && !description && !example && !tier.newFile) return;
                tiers.push({ name, price, description, example });
                tierFiles.push(tier.newFile || new File([], 'unchanged'));
            });
            const name = (category.name || '').trim();
            if (!name && tiers.length === 0) return;
            cleaned.push({ name, tiers });
        });

        const formData = new FormData();
        formData.append('meta', JSON.stringify({ type: 'info', status, intro, specialOffer, categories: cleaned }));
        tierFiles.forEach((file) => formData.append('tierImages', file));

        setSaveStatus({ message: SAVING, isError: false });
        try {
            const response = await fetch('/api/publish-commissions', { method: 'POST', body: formData });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Unknown error');
            const fresh = withoutFiles(result.categories);
            setCategories(fresh);
            setSaved(snapshot(status, intro, specialOffer, fresh));
            setSaveStatus({ message: 'Saved — live shortly', isError: false });
        } catch (error) {
            setSaveStatus({ message: error.message, isError: true });
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <section className="admin-panel">
                <h2>Commission page</h2>
                <label className="admin-check"><input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)} /> Commissions open</label>

                <label htmlFor="comm-intro">Intro text</label>
                <textarea id="comm-intro" rows={3} value={intro} onChange={(e) => setIntro(e.target.value)} />

                <label htmlFor="comm-special-offer">Special offer (e.g. PWYW), leave blank if none</label>
                <input type="text" id="comm-special-offer" value={specialOffer} onChange={(e) => setSpecialOffer(e.target.value)} />
            </section>

            <div id="comm-tiers-rows">
                {categories.map((category, ci) => (
                    <section className="admin-panel" key={ci}>
                        <div className="admin-row">
                            <input
                                type="text"
                                className="admin-title-input"
                                aria-label="Category name"
                                placeholder="Category name (e.g. Headshots)"
                                value={category.name}
                                onChange={(e) => updateCategory(ci, { name: e.target.value })}
                            />
                            <button type="button" className="small-button" aria-label="Move category up" disabled={ci === 0} onClick={() => setCategories((prev) => moveItem(prev, ci, -1))}>↑</button>
                            <button type="button" className="small-button" aria-label="Move category down" disabled={ci === categories.length - 1} onClick={() => setCategories((prev) => moveItem(prev, ci, 1))}>↓</button>
                            <button type="button" className="small-button danger-button" onClick={() => setCategories((prev) => prev.filter((_, i) => i !== ci))}>Remove category</button>
                        </div>

                        {category.tiers.map((tier, ti) => (
                            <div className="tier-row" key={ti}>
                                <div className="tier-row__image">
                                    {tier.example ? <img src={thumbUrl(tier.example)} alt="" /> : <span>No image</span>}
                                </div>
                                <div className="tier-row__fields">
                                    <div className="admin-row">
                                        <input type="text" aria-label="Tier name" placeholder="Tier name" value={tier.name} onChange={(e) => updateTier(ci, ti, { name: e.target.value })} />
                                        <input type="text" className="admin-price-input" aria-label="Price" placeholder="Price (e.g. €20+)" value={tier.price} onChange={(e) => updateTier(ci, ti, { price: e.target.value })} />
                                    </div>
                                    <textarea rows={3} aria-label="Description" placeholder="Description" value={tier.description} onChange={(e) => updateTier(ci, ti, { description: e.target.value })} />
                                    <div className="admin-row">
                                        <label className="admin-file">
                                            {tier.example ? 'Replace image' : 'Add image'}
                                            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => updateTier(ci, ti, { newFile: e.target.files[0] || null })} />
                                        </label>
                                        <span className="admin-spacer">{tier.newFile ? tier.newFile.name : ''}</span>
                                        {categories.length > 1 && (
                                            <select className="admin-move-select" aria-label="Category" value={ci} onChange={(e) => moveTierTo(ci, ti, Number(e.target.value))}>
                                                {categories.map((c, i) => (
                                                    <option value={i} key={i}>{i === ci ? 'Move to…' : c.name || `Category ${i + 1}`}</option>
                                                ))}
                                            </select>
                                        )}
                                        <button type="button" className="small-button" aria-label="Move tier up" disabled={ti === 0} onClick={() => updateTiers(ci, (tiers) => moveItem(tiers, ti, -1))}>↑</button>
                                        <button type="button" className="small-button" aria-label="Move tier down" disabled={ti === category.tiers.length - 1} onClick={() => updateTiers(ci, (tiers) => moveItem(tiers, ti, 1))}>↓</button>
                                        <button type="button" className="small-button danger-button" onClick={() => updateTiers(ci, (tiers) => tiers.filter((_, i) => i !== ti))}>Remove tier</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <button type="button" className="secondary-button" onClick={() => updateTiers(ci, (tiers) => [...tiers, emptyTier()])}>Add tier</button>
                    </section>
                ))}
            </div>
            <button type="button" className="secondary-button" onClick={() => setCategories((prev) => [...prev, emptyCategory()])}>Add category</button>

            <AdminSaveBar dirty={dirty} disabled={loadError} status={saveStatus} label="Save Commission Info" />
        </form>
    );
}
