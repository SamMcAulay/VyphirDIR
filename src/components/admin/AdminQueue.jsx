import { useEffect, useState } from 'react';
import { CONFIRM_MESSAGE } from './constants.js';
import AdminSaveBar, { SAVING, useUnsavedWarning } from './AdminSaveBar.jsx';

export default function AdminQueue() {
    const [columns, setColumns] = useState([]);
    const [cards, setCards] = useState([]);
    const [loadError, setLoadError] = useState(false);
    const [status, setStatus] = useState({ message: '', isError: false });
    const [saved, setSaved] = useState(null);

    useEffect(() => {
        fetch('/data/queue.json')
            .then((r) => r.json())
            .then((d) => {
                setColumns(d.columns || []);
                setCards(d.cards || []);
                setSaved(JSON.stringify({ columns: d.columns || [], cards: d.cards || [] }));
            })
            .catch((error) => {
                console.error('Failed to load current queue data:', error);
                setLoadError(true);
                setStatus({ message: 'Could not load current queue data — reload before editing.', isError: true });
            });
    }, []);

    const dirty = saved !== null && JSON.stringify({ columns, cards }) !== saved;
    useUnsavedWarning(dirty);

    function updateColumn(id, patch) {
        setColumns((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    }

    function moveCardWithinColumn(card, direction) {
        const sameColumn = cards.filter((c) => c.columnId === card.columnId);
        const posInColumn = sameColumn.indexOf(card);
        const targetPos = posInColumn + direction;
        if (targetPos < 0 || targetPos >= sameColumn.length) return;
        const neighbor = sameColumn[targetPos];
        const cardIndex = cards.indexOf(card);
        const neighborIndex = cards.indexOf(neighbor);
        setCards((prev) => {
            const copy = [...prev];
            [copy[cardIndex], copy[neighborIndex]] = [copy[neighborIndex], copy[cardIndex]];
            return copy;
        });
    }

    function updateCard(id, patch) {
        setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    }

    function addCard() {
        setCards((prev) => [
            { id: crypto.randomUUID(), columnId: (columns[0] || {}).id, title: '', for: '', targetDate: '', createdAt: new Date().toISOString() },
            ...prev,
        ]);
    }

    async function saveQueue() {
        if (cards.some((c) => !c.title.trim())) {
            setStatus({ message: 'Every card needs a title.', isError: true });
            return;
        }
        if (!window.confirm(CONFIRM_MESSAGE)) return;
        setStatus({ message: SAVING, isError: false });
        try {
            const response = await fetch('/api/publish-queue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ columns, cards }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Unknown error');
            setSaved(JSON.stringify({ columns, cards }));
            setStatus({ message: 'Saved — live shortly', isError: false });
        } catch (error) {
            setStatus({ message: error.message, isError: true });
        }
    }

    return (
        <section className="admin-panel">
            <h2>Queue</h2>
            <h3>Columns</h3>
            <div id="queue-columns-rows" className="admin-row admin-row--wrap">
                {columns.map((column) => (
                    <div className="column-chip" key={column.id}>
                        <input type="text" aria-label="Column name" value={column.name} onChange={(e) => updateColumn(column.id, { name: e.target.value })} />
                        <label className="admin-check"><input type="checkbox" checked={column.enabled} onChange={(e) => updateColumn(column.id, { enabled: e.target.checked })} /> Visible</label>
                    </div>
                ))}
            </div>

            <div className="admin-row">
                <h3 className="admin-spacer">Cards</h3>
                <button type="button" className="secondary-button" disabled={loadError} onClick={addCard}>Add Card</button>
            </div>
            <div id="queue-cards-list">
                {cards.map((card) => (
                    <div className="list-row queue-card-row" key={card.id}>
                        <input type="text" aria-label="Title" placeholder="Title" value={card.title} onChange={(e) => updateCard(card.id, { title: e.target.value })} />
                        <input type="text" aria-label="For" placeholder="For (@handle)" value={card.for || ''} onChange={(e) => updateCard(card.id, { for: e.target.value })} />
                        <input type="date" aria-label="Target date" value={card.targetDate || ''} onChange={(e) => updateCard(card.id, { targetDate: e.target.value })} />
                        <select aria-label="Column" value={card.columnId} onChange={(e) => updateCard(card.id, { columnId: e.target.value })}>
                            {columns.map((column) => (
                                <option value={column.id} key={column.id}>{column.enabled ? column.name : `${column.name} (hidden)`}</option>
                            ))}
                        </select>
                        <div className="admin-row">
                            <button type="button" className="small-button" aria-label="Move up within column" onClick={() => moveCardWithinColumn(card, -1)}>↑</button>
                            <button type="button" className="small-button" aria-label="Move down within column" onClick={() => moveCardWithinColumn(card, 1)}>↓</button>
                            <button type="button" className="small-button danger-button" onClick={() => setCards((prev) => prev.filter((c) => c.id !== card.id))}>Delete</button>
                        </div>
                    </div>
                ))}
            </div>
            <AdminSaveBar id="queue-save" dirty={dirty} disabled={loadError} status={status} label="Save Queue" onSave={saveQueue} />
        </section>
    );
}
