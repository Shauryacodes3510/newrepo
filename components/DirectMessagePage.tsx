import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, User, CollaboratorProfile, DirectMessage } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { BackIcon, SendIcon } from './Icons';

const PartnerProfileCard: React.FC<{ partner: User | CollaboratorProfile }> = ({ partner }) => {
    const name = 'full_name' in partner ? partner.full_name : partner.name;
    const avatar = 'profile_picture_url' in partner ? partner.profile_picture_url : ('avatarUrl' in partner ? partner.avatarUrl : '');
    const bio = 'bio' in partner ? partner.bio : 'No bio available.';
    const institution = 'institution' in partner ? `${partner.degree} @ ${partner.institution}` : '';
    const skills = 'skills' in partner ? partner.skills.split(',').map(s => s.trim()) : ('topSkills' in partner ? partner.topSkills : []);

    return (
        <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 h-full">
            <div className="text-center">
                <img src={avatar} alt={name} className="w-24 h-24 rounded-full mx-auto border-2 border-white/30" />
                <h3 className="font-bold text-lg mt-3">{name}</h3>
                <p className="text-xs text-slate-400">{institution}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-white/10">
                <h4 className="font-semibold text-sm mb-2">About</h4>
                <p className="text-xs text-slate-300">{bio}</p>
            </div>
            {skills.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/10">
                    <h4 className="font-semibold text-sm mb-2">Top Skills</h4>
                    <div className="flex flex-wrap gap-1.5">
                        {skills.slice(0, 5).map(skill => (
                            <span key={skill} className="px-2 py-0.5 text-xs font-semibold rounded-full bg-black/30 backdrop-blur-sm text-slate-200">{skill}</span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};


interface DirectMessagePageProps {
    partner: User | CollaboratorProfile;
    messages: DirectMessage[];
    onSendMessage: (receiverId: string, content: string) => void;
    onNavigate: (view: View) => void;
}

const DirectMessagePage: React.FC<DirectMessagePageProps> = ({ partner, messages, onSendMessage, onNavigate }) => {
    const { currentUser } = useAuth();
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim()) {
            onSendMessage(partner.id, input);
            setInput('');
        }
    };
    
    const partnerName = 'full_name' in partner ? partner.full_name : partner.name;
    const partnerAvatar = 'profile_picture_url' in partner ? partner.profile_picture_url : ('avatarUrl' in partner ? partner.avatarUrl : '');

    return (
        <div className="absolute inset-0 flex flex-col animate-fade-in bg-slate-900/50 text-white">
            <header className="flex items-center p-3 gap-3 bg-black/20 dark:bg-black/30 backdrop-blur-xl border-b border-white/20 flex-shrink-0 z-10">
                <button onClick={() => onNavigate('hub')} className="p-2 rounded-full hover:bg-black/20 dark:hover:bg-white/10">
                    <BackIcon className="w-6 h-6" />
                </button>
                <img src={partnerAvatar} alt={partnerName} className="w-10 h-10 rounded-full" />
                <div className="flex-grow">
                    <h1 className="font-bold text-lg">{partnerName}</h1>
                    <p className="text-xs text-green-400">Online</p>
                </div>
            </header>
            
            <div className="flex-grow grid md:grid-cols-3 overflow-hidden">
                <div className="md:col-span-2 flex flex-col h-full bg-black/10 dark:bg-slate-900/20 backdrop-blur-lg">
                     <div className="flex-grow p-4 space-y-4 overflow-y-auto">
                        {messages.map((msg) => {
                            const isUserMessage = msg.sender_id === currentUser?.id;
                            return (
                                <div key={msg.id} className={`flex items-start gap-2 ${isUserMessage ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-md px-4 py-2 rounded-2xl ${isUserMessage ? 'bg-purple-600 text-white rounded-br-none' : 'bg-slate-700 rounded-bl-none'}`}>
                                        <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                                        <p className={`text-xs mt-1 opacity-70 ${isUserMessage ? 'text-right' : 'text-left'}`}>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                    <div className="p-4 border-t border-white/10 flex-shrink-0 bg-black/20 backdrop-blur-lg">
                        <form onSubmit={handleSubmit} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Type a message..."
                                className="w-full px-4 py-2 rounded-full bg-black/30 border border-white/20 placeholder-slate-400 focus:ring-2 focus:ring-purple-500 transition-all text-sm"
                            />
                            <button type="submit" disabled={!input.trim()} className="w-9 h-9 flex-shrink-0 rounded-full bg-purple-600 text-white flex items-center justify-center disabled:bg-slate-500 transition-transform hover:scale-105 active:scale-95">
                                <SendIcon className="w-5 h-5" />
                            </button>
                        </form>
                    </div>
                </div>

                <div className="hidden md:block md:col-span-1 border-l border-white/10 p-4 overflow-y-auto bg-white/5 backdrop-blur-xl">
                    <PartnerProfileCard partner={partner} />
                </div>
            </div>
        </div>
    );
};

export default DirectMessagePage;