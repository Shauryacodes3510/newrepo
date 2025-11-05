import React, { useState, useEffect } from 'react';
import { Advertisement } from '../types';

interface AdvertisementModalProps {
    ad: Advertisement | null;
    onClose: () => void;
    onSave: (ad: Advertisement) => void;
}

const CloseIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;

const AdvertisementModal: React.FC<AdvertisementModalProps> = ({ ad, onClose, onSave }) => {
    const [formData, setFormData] = useState<Partial<Advertisement>>({
        image_url: null,
        link: '',
    });

    useEffect(() => {
        if (ad) {
            setFormData(ad);
        }
    }, [ad]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [e.target.id]: e.target.value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.image_url) {
            alert('Please provide an image URL.');
            return;
        }
        onSave({
            ...formData,
            id: ad?.id || `ad-${Date.now()}`,
        } as Advertisement);
    };

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex justify-center items-start pt-10 px-4">
            <div className="w-full max-w-lg bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-2xl shadow-2xl animate-zoom-in">
                <div className="p-4 flex justify-between items-center rounded-t-2xl">
                    <h3 className="text-xl font-bold">{ad ? 'Edit Ad Banner' : 'Add New Ad Banner'}</h3>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6" /></button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="image_url" className="label">Banner Image URL</label>
                        <input id="image_url" type="url" value={formData.image_url || ''} onChange={handleChange} className="input-field" placeholder="https://example.com/banner.jpg" required />
                        {formData.image_url && <img src={formData.image_url} alt="Preview" className="mt-2 rounded-lg max-h-60 w-full object-contain bg-slate-200 dark:bg-slate-700" />}
                    </div>
                    <div>
                        <label htmlFor="link" className="label">Link URL</label>
                        <input id="link" type="url" value={formData.link} onChange={handleChange} className="input-field" required />
                    </div>
                    <div className="flex justify-end pt-4">
                        <button type="submit" className="px-6 py-2 font-semibold rounded-lg bg-purple-600 text-white">Save Banner</button>
                    </div>
                </form>
            </div>
             <style>{`.label { display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.25rem; } .file-input, .input-field { width: 100%; padding: 0.5rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 0.375rem; } .dark .file-input, .dark .input-field { border-color: #475569; background-color: #1e293b; }`}</style>
        </div>
    );
};

export default AdvertisementModal;