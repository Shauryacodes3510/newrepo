import React, { useState, useEffect } from 'react';
import { Masterclass } from '../types';

interface MasterclassModalProps {
    masterclass: Masterclass | null;
    onClose: () => void;
    onSave: (masterclass: Masterclass) => Promise<void>;
}

const CloseIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;

// FIX: Changed to a named export.
export const MasterclassModal: React.FC<MasterclassModalProps> = ({ masterclass, onClose, onSave }) => {
    // FIX: Changed state properties to use snake_case
    const [formData, setFormData] = useState<Partial<Masterclass>>({
        speaker_name: '',
        title: '',
        date_time: new Date().toISOString().substring(0, 16),
        session_type: 'LIVE',
        status: 'Open',
        seat_limit: 100,
        speaker_photo_url: '',
        brief_url: '',
        join_url: '',
        agenda: [],
        duration_minutes: 60,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (masterclass) {
            setFormData({
                ...masterclass,
                // FIX: Changed dateTime to date_time
                date_time: new Date(masterclass.date_time).toISOString().substring(0, 16),
                agenda: masterclass.agenda || [],
            });
        }
    }, [masterclass]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { id, value, type } = e.target;
        if (id === 'agenda') {
            setFormData(prev => ({ ...prev, agenda: value.split('\n') }));
        } else {
            setFormData(prev => ({...prev, [id]: type === 'number' ? Number(value) : value}));
        }
    };
    
    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                // FIX: Changed speakerPhotoUrl to speaker_photo_url
                setFormData(prev => ({ ...prev, speaker_photo_url: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        // Destructure formData to exclude fields not in the 'masterclasses' table.
        // This prevents the "column does not exist" error from Supabase.
        const { applicants, created_at, ...dataToSave } = formData;
        
        try {
            // 'dataToSave' is now a clean object. If it's an existing masterclass,
            // it will have an 'id', and upsert will work as an update. If it's new,
            // it won't, and upsert will work as an insert.
            await onSave(dataToSave as Masterclass);
        } catch (err: any) {
            console.error('SUPABASE DB REJECTION ERROR:', err);
            setError(err.message || 'An unexpected error occurred. Please check the console for details.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex justify-center items-center p-4">
            <div className="w-full max-w-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl shadow-2xl animate-zoom-in">
                 <div className="p-4 rounded-t-2xl bg-gradient-blue-purple flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white">{masterclass ? 'Edit Masterclass' : 'Add New Masterclass'}</h3>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6 text-white/80 hover:text-white" /></button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pt-8 pb-6 space-y-4 max-h-[70vh] overflow-y-auto">
                    {error && (
                        <div className="p-3 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 rounded-lg text-sm">
                            <strong>Save Failed:</strong> {error}
                        </div>
                    )}
                    <div className="grid md:grid-cols-2 gap-4">
                        {/* FIX: Changed speakerName to speaker_name */}
                        <div><label htmlFor="speaker_name" className="label">Speaker Name</label><input id="speaker_name" type="text" value={formData.speaker_name} onChange={handleChange} required className="input-field" /></div>
                        <div><label htmlFor="title" className="label">Title</label><input id="title" type="text" value={formData.title} onChange={handleChange} required className="input-field" /></div>
                    </div>
                    {/* FIX: Changed dateTime to date_time */}
                    <div><label htmlFor="date_time" className="label">Date & Time</label><input id="date_time" type="datetime-local" value={formData.date_time} onChange={handleChange} required className="input-field" /></div>
                    <div className="grid md:grid-cols-2 gap-4">
                       {/* FIX: Changed durationMinutes to duration_minutes */}
                       <div><label htmlFor="duration_minutes" className="label">Duration (minutes)</label><input id="duration_minutes" type="number" value={formData.duration_minutes} onChange={handleChange} required className="input-field" /></div>
                       {/* FIX: Changed joinUrl to join_url */}
                       <div><label htmlFor="join_url" className="label">Join URL (Google Meet, etc.)</label><input id="join_url" type="url" value={formData.join_url} onChange={handleChange} className="input-field" /></div>
                   </div>
                   <div><label htmlFor="agenda" className="label">Agenda (one item per line)</label><textarea id="agenda" value={formData.agenda?.join('\n')} onChange={handleChange} rows={4} className="input-field" /></div>
                    <div className="grid md:grid-cols-3 gap-4">
                        {/* FIX: Changed sessionType to session_type */}
                        <div><label htmlFor="session_type" className="label">Session Type</label><select id="session_type" value={formData.session_type} onChange={handleChange} className="input-field"><option>LIVE</option><option>RECORDING</option></select></div>
                        <div><label htmlFor="status" className="label">Status</label><select id="status" value={formData.status} onChange={handleChange} className="input-field"><option>Open</option><option>Closed</option><option>Limited Seats</option></select></div>
                        {/* FIX: Changed seatLimit to seat_limit */}
                        <div><label htmlFor="seat_limit" className="label">Seat Limit</label><input id="seat_limit" type="number" value={formData.seat_limit} onChange={handleChange} required className="input-field" /></div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                         <div><label htmlFor="photo" className="label">Speaker Photo</label><input id="photo" type="file" onChange={handlePhotoUpload} accept="image/*" className="file-input" /></div>
                         <div><label htmlFor="brief" className="label">PDF Brief (Optional)</label><input id="brief" type="file" accept=".pdf" className="file-input" /></div>
                    </div>
                     {/* FIX: Changed speakerPhotoUrl to speaker_photo_url */}
                     {formData.speaker_photo_url && <div className="text-center"><img src={formData.speaker_photo_url} alt="Speaker Preview" className="w-20 h-20 rounded-full inline-block object-cover" /></div>}
                    <div className="flex justify-end pt-4">
                        <button type="submit" disabled={isLoading} className="px-6 py-2 font-semibold rounded-lg bg-gradient-blue-green text-white disabled:opacity-70 disabled:cursor-not-allowed">
                            {isLoading ? 'Saving...' : 'Save Masterclass'}
                        </button>
                    </div>
                </form>
            </div>
             <style>{`
                .label { display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.25rem; color: #475569; }
                .dark .label { color: #d1d5db; }
                .input-field, .file-input { width: 100%; padding: 0.5rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 0.375rem; background-color: #f8fafc; }
                .dark .input-field, .dark .file-input { border-color: #475569; background-color: #1e293b; color: #f1f5f9; }
                .file-input::file-selector-button { margin-right: 0.5rem; }
            `}</style>
        </div>
    );
};