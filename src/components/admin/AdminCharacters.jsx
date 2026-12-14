import { useEffect, useState } from 'react';
import { CONFIRM_MESSAGE } from './constants.js';
import { SAVING, StatusText, thumbUrl, useUnsavedWarning } from './AdminSaveBar.jsx';

export default function AdminCharacters() {
    const [characters, setCharacters] = useState([]);
    const [loadError, setLoadError] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [editingSlug, setEditingSlug] = useState(null);
    const [name, setName] = useState('');
    const [species, setSpecies] = useState('');
    const [bio, setBio] = useState('');
    const [existingImages, setExistingImages] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [newFileNsfw, setNewFileNsfw] = useState([]);
    const [newThumbnailKey, setNewThumbnailKey] = useState(null); // { kind: 'existing'|'new', index or url }
    const [status, setStatus] = useState({ message: '', isError: false });

    useEffect(() => {
        fetch('/data/characters.json')
            .then((r) => r.json())
            .then((d) => setCharacters(d.characters || []))
            .catch((error) => {
                console.error('Failed to load current characters:', error);
                setLoadError(true);
                setStatus({ message: 'Could not load current character data — reload before editing.', isError: true });
            });
    }, []);

    useUnsavedWarning(formOpen);

    function resetForm() {
        setFormOpen(false);
        setEditingSlug(null);
        setName('');
        setSpecies('');
        setBio('');
        setExistingImages([]);
        setNewFiles([]);
        setNewFileNsfw([]);
        setNewThumbnailKey(null);
    }

    function startAdding() {
        resetForm();
        setFormOpen(true);
    }

    function startEditing(character) {
        setFormOpen(true);
        setEditingSlug(character.slug);
        setName(character.name || '');
        setSpecies(character.species || '');
        setBio(character.bio || '');
        setExistingImages((character.images || []).map((img) => ({ url: img.url, nsfw: Boolean(img.nsfw), keep: true })));
        setNewFiles([]);
        setNewFileNsfw([]);
        const thumb = (character.images || []).find((img) => img.thumbnail);
        setNewThumbnailKey(thumb ? { kind: 'existing', url: thumb.url } : null);
    }

    async function deleteCharacter(character) {
        const typed = window.prompt(`Type "${character.name}" to permanently delete this character:`);
        if (typed !== character.name) return;

        try {
            const formData = new FormData();
            formData.append('meta', JSON.stringify({ action: 'delete', slug: character.slug }));
            const response = await fetch('/api/publish-character', { method: 'POST', body: formData });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Unknown error');
            setCharacters((prev) => prev.filter((c) => c.slug !== character.slug));
            if (editingSlug === character.slug) resetForm();
            setStatus({ message: 'Deleted — live shortly', isError: false });
        } catch (error) {
            setStatus({ message: `Delete failed: ${error.message}`, isError: true });
        }
    }

    function handleFilesChange(e) {
        const files = Array.from(e.target.files);
        setNewFiles(files);
        setNewFileNsfw(files.map(() => false));
        setNewThumbnailKey((prev) => (prev?.kind === 'new' ? null : prev));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!window.confirm(CONFIRM_MESSAGE)) return;
        const wasEditing = Boolean(editingSlug);

        const keptExisting = existingImages
            .filter((img) => img.keep)
            .map((img) => ({
                url: img.url,
                nsfw: img.nsfw,
                thumbnail: newThumbnailKey?.kind === 'existing' && newThumbnailKey.url === img.url,
            }));

        const totalImageCount = keptExisting.length + newFiles.length;
        const allImagesNsfw =
            totalImageCount > 0 &&
            keptExisting.every((img) => img.nsfw) &&
            newFileNsfw.every(Boolean);

        const meta = {
            name,
            species,
            bio,
            nsfwFlags: newFileNsfw,
            existingImages: keptExisting,
            thumbnailNewIndex: newThumbnailKey?.kind === 'new' ? newThumbnailKey.index : null,
        };
        if (editingSlug) meta.slug = editingSlug;

        const formData = new FormData();
        formData.append('meta', JSON.stringify(meta));
        newFiles.forEach((file) => formData.append('images', file));

        setStatus({ message: SAVING, isError: false });
        try {
            const response = await fetch('/api/publish-character', { method: 'POST', body: formData });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Unknown error');
            const nsfwNote = allImagesNsfw
                ? " (note: all images are NSFW, so this character won't appear on the homepage gallery)"
                : '';
            setStatus({
                message: `${wasEditing ? 'Saved' : 'Published'} — live shortly at /gallery/${result.slug}/${nsfwNote}`,
                isError: false,
            });
            setCharacters((prev) => {
                const index = prev.findIndex((c) => c.slug === result.slug);
                if (index === -1) return [...prev, result.character];
                const copy = [...prev];
                copy[index] = result.character;
                return copy;
            });
            resetForm();
        } catch (error) {
            setStatus({ message: error.message, isError: true });
        }
    }

    const form = (
        <form className="admin-add" onSubmit={handleSubmit}>
            <h3>{editingSlug ? `Editing ${name}` : 'New character'}</h3>
            <div className="admin-row">
                <div className="admin-field">
                    <label htmlFor="char-name">Name</label>
                    <input type="text" id="char-name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="admin-field">
                    <label htmlFor="char-species">Species / Type</label>
                    <input type="text" id="char-species" value={species} onChange={(e) => setSpecies(e.target.value)} />
                </div>
            </div>

            <label htmlFor="char-bio">Bio</label>
            <textarea id="char-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} />

            <div id="char-existing-images" className="image-grid">
                {existingImages.map((img, i) => (
                    <div className={`image-card${img.keep ? '' : ' is-removed'}`} key={img.url}>
                        <img src={thumbUrl(img.url)} alt="" />
                        <label className="admin-check">
                            <input
                                type="checkbox"
                                className="existing-image-keep"
                                checked={img.keep}
                                onChange={(e) => setExistingImages((prev) => prev.map((x, j) => (j === i ? { ...x, keep: e.target.checked } : x)))}
                            /> Keep
                        </label>
                        <label className="admin-check">
                            <input
                                type="checkbox"
                                className="existing-image-nsfw"
                                checked={img.nsfw}
                                onChange={(e) => setExistingImages((prev) => prev.map((x, j) => (j === i ? { ...x, nsfw: e.target.checked } : x)))}
                            /> NSFW
                        </label>
                        <label className="admin-check">
                            <input
                                type="radio"
                                name="char-thumbnail"
                                className="existing-image-thumbnail"
                                checked={newThumbnailKey?.kind === 'existing' && newThumbnailKey.url === img.url}
                                onChange={() => setNewThumbnailKey({ kind: 'existing', url: img.url })}
                            /> Thumbnail
                        </label>
                    </div>
                ))}
            </div>

            <label htmlFor="char-images">Add images (select multiple)</label>
            <input type="file" id="char-images" accept="image/png,image/jpeg,image/webp" multiple onChange={handleFilesChange} />
            <div id="char-nsfw-rows">
                {newFiles.map((file, i) => (
                    <div className="admin-row" key={i}>
                        <span className="admin-spacer">{file.name}</span>
                        <label className="admin-check">
                            <input
                                type="checkbox"
                                checked={newFileNsfw[i]}
                                onChange={(e) => setNewFileNsfw((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))}
                            /> NSFW
                        </label>
                        <label className="admin-check">
                            <input
                                type="radio"
                                name="char-thumbnail"
                                checked={newThumbnailKey?.kind === 'new' && newThumbnailKey.index === i}
                                onChange={() => setNewThumbnailKey({ kind: 'new', index: i })}
                            /> Thumbnail
                        </label>
                    </div>
                ))}
            </div>

            <div className="admin-savebar">
                <StatusText status={status} />
                <button type="button" className="secondary-button" onClick={resetForm}>Cancel</button>
                <button type="submit" disabled={loadError}>{editingSlug ? 'Save Changes' : 'Publish Character'}</button>
            </div>
        </form>
    );

    return (
        <section className="admin-panel">
            <div className="admin-row">
                <h2 className="admin-spacer">Characters</h2>
                {!formOpen && <button type="button" disabled={loadError} onClick={startAdding}>Add character</button>}
            </div>
            {formOpen && !editingSlug && form}
            {!formOpen && <StatusText status={status} />}
            <div id="character-list">
                {characters.map((character) => {
                    const images = character.images || [];
                    const thumb = images.find((img) => img.thumbnail) || images[0];
                    if (formOpen && editingSlug === character.slug) return <div key={character.slug}>{form}</div>;
                    return (
                        <div className="list-row" key={character.slug}>
                            {thumb ? <img className="list-thumb" alt="" src={thumbUrl(thumb.url)} /> : <span className="list-thumb" />}
                            <span className="admin-spacer">{character.name}</span>
                            <button type="button" className="small-button" disabled={formOpen} onClick={() => startEditing(character)}>Edit</button>
                            <button type="button" className="small-button danger-button" onClick={() => deleteCharacter(character)}>Delete</button>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
