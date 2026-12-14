import { useState } from 'react';
import { CONFIRM_MESSAGE, moveItem } from './constants.js';
import { StatusText, thumbUrl, useUnsavedWarning } from './AdminSaveBar.jsx';

const LOAD_ERROR_MESSAGE = 'Could not load current commissions data — reload before editing.';

function isOrderDirty(pastWork, savedOrder) {
    if (pastWork.length !== savedOrder.length) return true;
    return pastWork.some((entry, i) => entry.url !== savedOrder[i]);
}

async function post(meta, file) {
    const formData = new FormData();
    formData.append('meta', JSON.stringify(meta));
    if (file) formData.append('image', file);
    const response = await fetch('/api/publish-commissions', { method: 'POST', body: formData });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unknown error');
    return result;
}

export default function AdminPastWork({ pastWork, setPastWork, savedOrder, setSavedOrder, loadError }) {
    const [status, setStatus] = useState({ message: '', isError: false });
    const [captionDrafts, setCaptionDrafts] = useState({});
    const [caption, setCaption] = useState('');
    const [nsfw, setNsfw] = useState(false);
    const [giftArt, setGiftArt] = useState(false);
    const [file, setFile] = useState(null);
    const [fileInputKey, setFileInputKey] = useState(0);

    const orderDirty = isOrderDirty(pastWork, savedOrder);
    useUnsavedWarning(orderDirty || Object.keys(captionDrafts).length > 0);

    async function run(message, action) {
        if (!window.confirm(CONFIRM_MESSAGE)) return;
        setStatus({ message: 'Publishing...', isError: false });
        try {
            await action();
            setStatus({ message, isError: false });
        } catch (error) {
            setStatus({ message: error.message, isError: true });
        }
    }

    const saveOrder = () =>
        run('Order saved — live shortly', async () => {
            await post({ type: 'past-work', action: 'reorder', order: pastWork.map((e) => e.url) });
            setSavedOrder(pastWork.map((e) => e.url));
        });

    const setField = (entry, field, value) =>
        run('Updated — live shortly', async () => {
            await post({ type: 'past-work', action: 'edit', url: entry.url, caption: entry.caption, [field]: value });
            setPastWork((prev) => prev.map((e) => (e.url === entry.url ? { ...e, [field]: value } : e)));
        });

    const saveCaption = (entry) =>
        run('Caption updated — live shortly', async () => {
            const newCaption = captionDrafts[entry.url];
            await post({ type: 'past-work', action: 'edit', url: entry.url, caption: newCaption });
            setPastWork((prev) => prev.map((e) => (e.url === entry.url ? { ...e, caption: newCaption } : e)));
            setCaptionDrafts(({ [entry.url]: _, ...rest }) => rest);
        });

    async function deleteEntry(entry) {
        if (!window.confirm('Delete this past-work entry? This will be published live and permanently recorded in git history.')) return;
        try {
            await post({ type: 'past-work', action: 'delete', url: entry.url });
            setPastWork((prev) => prev.filter((e) => e.url !== entry.url));
            setSavedOrder((prev) => prev.filter((u) => u !== entry.url));
            setStatus({ message: 'Deleted — live shortly', isError: false });
        } catch (error) {
            setStatus({ message: error.message, isError: true });
        }
    }

    function handleAddSubmit(e) {
        e.preventDefault();
        if (!file) return;
        run('Published — live shortly', async () => {
            const result = await post({ type: 'past-work', action: 'add', caption, nsfw, giftArt }, file);
            setPastWork((prev) => [...prev, result.entry]);
            setSavedOrder((prev) => [...prev, result.entry.url]);
            setCaption('');
            setNsfw(false);
            setGiftArt(false);
            setFile(null);
            setFileInputKey((k) => k + 1);
        });
    }

    const shownStatus = loadError ? { message: LOAD_ERROR_MESSAGE, isError: true } : status;

    return (
        <section className="admin-panel">
            <h2>Past work</h2>
            <p className="admin-hint">Each change here publishes on its own. Reordering needs Save Order.</p>

            <form className="admin-add" onSubmit={handleAddSubmit}>
                <h3>Add past work</h3>
                <label htmlFor="past-work-image">Image</label>
                <input key={fileInputKey} type="file" id="past-work-image" accept="image/png,image/jpeg,image/webp" required onChange={(e) => setFile(e.target.files[0] || null)} />
                <label htmlFor="past-work-caption">Caption</label>
                <input type="text" id="past-work-caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
                <div className="admin-row">
                    <label className="admin-check"><input type="checkbox" checked={nsfw} onChange={(e) => setNsfw(e.target.checked)} /> NSFW</label>
                    <label className="admin-check"><input type="checkbox" checked={giftArt} onChange={(e) => setGiftArt(e.target.checked)} /> Gift art (not commissioned)</label>
                    <span className="admin-spacer" />
                    <button type="submit" disabled={Boolean(loadError)}>Publish Past Work</button>
                </div>
            </form>

            <StatusText status={shownStatus} />

            <div id="past-work-list">
                {pastWork.map((entry, index) => {
                    const draft = captionDrafts[entry.url];
                    return (
                        <div className="list-row" key={entry.url}>
                            <img className="list-thumb" src={thumbUrl(entry.url)} alt="" />
                            <div className="list-row__main">
                                <div className="admin-row">
                                    <input
                                        type="text"
                                        aria-label="Caption"
                                        placeholder="No caption"
                                        value={draft ?? entry.caption ?? ''}
                                        onChange={(e) => setCaptionDrafts((prev) => ({ ...prev, [entry.url]: e.target.value }))}
                                    />
                                    {draft !== undefined && draft !== (entry.caption || '') && (
                                        <button type="button" className="small-button" onClick={() => saveCaption(entry)}>Save caption</button>
                                    )}
                                </div>
                                <div className="admin-row">
                                    <label className="admin-check"><input type="checkbox" checked={Boolean(entry.nsfw)} onChange={(e) => setField(entry, 'nsfw', e.target.checked)} /> NSFW</label>
                                    <label className="admin-check"><input type="checkbox" checked={Boolean(entry.giftArt)} onChange={(e) => setField(entry, 'giftArt', e.target.checked)} /> Gift art</label>
                                    <span className="admin-spacer" />
                                    <button type="button" className="small-button" aria-label="Move up" disabled={index === 0} onClick={() => setPastWork(moveItem(pastWork, index, -1))}>↑</button>
                                    <button type="button" className="small-button" aria-label="Move down" disabled={index === pastWork.length - 1} onClick={() => setPastWork(moveItem(pastWork, index, 1))}>↓</button>
                                    <button type="button" className="small-button danger-button" onClick={() => deleteEntry(entry)}>Delete</button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="admin-savebar">
                <StatusText status={orderDirty ? { message: 'Order changed, not saved yet', isError: false } : { message: '', isError: false }} />
                <button type="button" id="past-work-save-order" disabled={!orderDirty || Boolean(loadError)} onClick={saveOrder}>Save Order</button>
            </div>
        </section>
    );
}
