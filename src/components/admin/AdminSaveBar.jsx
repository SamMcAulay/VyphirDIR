import { useEffect } from 'react';
import { sizedImageUrl, WIDTHS } from '../../../shared/image-url.js';

export const SAVING = 'Saving...';

// Admin thumbnails reuse the site's 400px derivative so they cost no extra Cloudinary transforms.
export function thumbUrl(url) {
    return sizedImageUrl(url, WIDTHS.preview);
}

export function useUnsavedWarning(dirty) {
    useEffect(() => {
        if (!dirty) return undefined;
        const warn = (e) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);
}

export function StatusText({ status }) {
    return <p className={`admin-status ${status.isError ? 'error' : 'success'}`} role="status">{status.message}</p>;
}

export default function AdminSaveBar({ dirty, disabled, status, label, id, onSave }) {
    return (
        <div className="admin-savebar">
            <StatusText status={dirty && !status.isError && status.message !== SAVING ? { message: 'Unsaved changes', isError: false } : status} />
            <button type={onSave ? 'button' : 'submit'} id={id} disabled={disabled || !dirty} onClick={onSave}>{label}</button>
        </div>
    );
}
