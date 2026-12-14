import { useEffect, useState } from 'react';
import AdminCharacters from '../components/admin/AdminCharacters.jsx';
import AdminCommissionsInfo from '../components/admin/AdminCommissionsInfo.jsx';
import AdminPastWork from '../components/admin/AdminPastWork.jsx';
import AdminQueue from '../components/admin/AdminQueue.jsx';
import AdminTos from '../components/admin/AdminTos.jsx';

const TABS = [
    { id: 'characters', label: 'Characters' },
    { id: 'commissions', label: 'Commissions' },
    { id: 'past-work', label: 'Past work' },
    { id: 'queue', label: 'Queue' },
    { id: 'terms', label: 'Terms' },
];

export default function Admin() {
    const [tab, setTab] = useState(TABS[0].id);
    const [pastWork, setPastWork] = useState([]);
    const [savedPastWorkOrder, setSavedPastWorkOrder] = useState([]);
    const [pastWorkLoadError, setPastWorkLoadError] = useState(false);

    useEffect(() => {
        const fromHash = window.location.hash.slice(1);
        if (TABS.some((t) => t.id === fromHash)) setTab(fromHash);

        fetch('/data/commissions.json')
            .then((r) => r.json())
            .then((d) => {
                const work = d.pastWork || [];
                setPastWork(work);
                setSavedPastWorkOrder(work.map((e) => e.url));
            })
            .catch((error) => {
                console.error('Failed to load current commissions data:', error);
                setPastWorkLoadError(true);
            });
    }, []);

    function openTab(id) {
        setTab(id);
        history.replaceState(null, '', `#${id}`);
    }

    // Every tab stays mounted (just hidden) so unsaved edits survive switching tabs.
    return (
        <>
            <header className="admin-header">
                <h1>Vyphir Admin</h1>
                <nav className="admin-tabs" aria-label="Admin sections">
                    {TABS.map((t) => (
                        <button type="button" key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => openTab(t.id)}>
                            {t.label}
                        </button>
                    ))}
                </nav>
            </header>
            <div hidden={tab !== 'characters'}><AdminCharacters /></div>
            <div hidden={tab !== 'commissions'}><AdminCommissionsInfo /></div>
            <div hidden={tab !== 'past-work'}>
                <AdminPastWork
                    pastWork={pastWork}
                    setPastWork={setPastWork}
                    savedOrder={savedPastWorkOrder}
                    setSavedOrder={setSavedPastWorkOrder}
                    loadError={pastWorkLoadError}
                />
            </div>
            <div hidden={tab !== 'queue'}><AdminQueue /></div>
            <div hidden={tab !== 'terms'}><AdminTos /></div>
        </>
    );
}
