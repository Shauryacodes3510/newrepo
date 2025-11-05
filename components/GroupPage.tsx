import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Post, User, Community } from '../types';
import { useAuth } from '../contexts/AuthContext';
import PostCard from './PostCard';
import MiniProfileModal from './MiniProfileModal';
import { BackIcon, PinnedIcon, SendIcon, CloseIcon, UserPlusIcon, ChatBubbleLeftIcon, CheckIcon, ArenaIcon } from './Icons';
import { useData } from '../contexts/DataProvider';
import { supabase } from '../supabaseClient';
import LoadingSpinner from './LoadingSpinner';

const GroupChatInput: React.FC<{ onSendMessage: (content: string) => void; }> = ({ onSendMessage }) => {
    const [content, setContent] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            const scrollHeight = textareaRef.current.scrollHeight;
            textareaRef.current.style.height = `${scrollHeight}px`;
        }
    }, [content]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (content.trim()) {
            onSendMessage(content);
            setContent('');
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="w-full max-h-32 p-2 bg-white/20 dark:bg-black/30 border border-white/20 placeholder-slate-300 dark:placeholder-slate-400 rounded-xl focus:ring-2 focus:ring-purple-500 transition-all resize-none text-sm"
                rows={1}
            />
            <button type="submit" disabled={!content.trim()} className="w-9 h-9 flex-shrink-0 rounded-full bg-purple-600 text-white flex items-center justify-center disabled:bg-slate-400 transition-transform hover:scale-105 active:scale-95">
                <SendIcon className="w-5 h-5" />
            </button>
        </form>
    );
};

const JoinPrompt: React.FC<{ onJoin: (communityId: string) => void; communityId: string; }> = ({ onJoin, communityId }) => (
    <div className="text-center p-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">You must be a member to send messages in this group.</p>
        <button onClick={() => onJoin(communityId)} className="px-5 py-2 text-sm font-semibold rounded-lg bg-purple-600 text-white hover:bg-purple-700">
            + Join Group
        </button>
    </div>
);

// Details Overlay Component for Mobile
const GroupDetailsOverlay: React.FC<{
    community: Community;
    members: User[];
    onClose: () => void;
    onLeave: (communityId: string) => void;
}> = ({ community, members, onClose, onLeave }) => {
    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex flex-col justify-end md:hidden" onClick={onClose}>
            <div
                className="bg-slate-800/90 backdrop-blur-lg border-t border-slate-700 rounded-t-2xl max-h-[80vh] flex flex-col animate-slide-up-mobile"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-4 border-b border-slate-700 flex-shrink-0 text-center relative">
                    <h2 className="font-bold text-lg">{community.name}</h2>
                    <button onClick={onClose} className="absolute top-2 right-2 p-2 rounded-full hover:bg-slate-700">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                <div className="p-4 space-y-4 overflow-y-auto">
                    {/* About Section */}
                    <details open className="p-3 rounded-xl bg-slate-700/50">
                        <summary className="font-bold cursor-pointer">About</summary>
                        <div className="mt-2 pt-2 border-t border-slate-600">
                            <p className="text-sm text-slate-300">{community.description}</p>
                            {community.rules && (
                                <>
                                    <h4 className="font-bold mt-3 mb-1 text-sm">Rules</h4>
                                    <ul className="list-decimal list-inside text-xs text-slate-400 space-y-1">
                                        {community.rules.map((rule, i) => <li key={i}>{rule}</li>)}
                                    </ul>
                                </>
                            )}
                        </div>
                    </details>
                    {/* Members Section */}
                    <details open className="p-3 rounded-xl bg-slate-700/50">
                        <summary className="font-bold cursor-pointer">Members ({members.length})</summary>
                        <div className="mt-2 pt-2 border-t border-slate-600 space-y-2 max-h-60 overflow-y-auto">
                            {members.map(member => (
                                <div key={member.id} className="flex items-center gap-3">
                                    <img src={member.profile_picture_url} alt={member.full_name} className="w-9 h-9 rounded-full" />
                                    <span className="font-semibold text-sm">{member.full_name}</span>
                                </div>
                            ))}
                        </div>
                    </details>
                </div>
                <div className="p-4 border-t border-slate-700 flex-shrink-0">
                    <button onClick={() => { onLeave(community.id); onClose(); }} className="w-full py-2 text-sm font-semibold rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">
                        Leave Group
                    </button>
                </div>
            </div>
        </div>
    );
};


interface GroupPageProps {
    communityId: string;
    onNavigate: (view: View, contextId?: string) => void;
    onStartChat: (user: User) => void;
    communities: Community[];
    onJoinCommunity: (communityId: string) => void;
    handleLeaveCommunity: (communityId: string) => void;
}

const GroupPage: React.FC<GroupPageProps> = ({ communityId, onNavigate, onStartChat, communities, onJoinCommunity, handleLeaveCommunity }) => {
    const { currentUser } = useAuth();
    const { users } = useData();
    const [messages, setMessages] = useState<Post[]>([]);
    const [loadingMessages, setLoadingMessages] = useState(true);
    const [selectedMember, setSelectedMember] = useState<User | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [typingUser, setTypingUser] = useState<User | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    const community = useMemo(() => communities.find(c => c.id === communityId), [communityId, communities]);
    
    const membersWithDetails = useMemo(() => {
        if (!community) return [];
        return community.members.map(member => users.find(u => u.id === member.user_id)).filter((u): u is User => !!u);
    }, [users, community]);
    
    const pinnedAnnouncementAuthor = useMemo(() => users.find(u => u.id === community?.pinned_announcement?.author_id), [users, community]);
    const isJoined = useMemo(() => currentUser?.joined_communities?.includes(communityId) || false, [currentUser?.joined_communities, communityId]);

    // Effect for initial message fetch
    useEffect(() => {
        if (!communityId) return;

        const fetchMessages = async () => {
            setLoadingMessages(true);
            const { data, error } = await supabase
                .from('community_messages')
                .select('*')
                .eq('community_id', communityId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('Error fetching messages:', error);
            } else {
                const mappedData = data.map(m => ({
                    ...m,
                    author_id: m.user_id,
                    timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    // Add dummy fields to satisfy Post type
                    reactions: [], 
                    comments: []
                }))
                setMessages(mappedData as Post[]);
            }
            setLoadingMessages(false);
        };

        fetchMessages();
    }, [communityId]);

    // Effect for real-time subscription
    useEffect(() => {
        if (!communityId) return;

        const channel = supabase.channel(`community-room-${communityId}`)
            .on(
                'postgres_changes',
                { 
                    event: 'INSERT', 
                    schema: 'public', 
                    table: 'community_messages',
                    filter: `community_id=eq.${communityId}`
                },
                (payload) => {
                    const newMessage = {
                        ...payload.new,
                        author_id: payload.new.user_id,
                        timestamp: new Date(payload.new.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        reactions: [],
                        comments: []
                    };
                    
                    // Add the new message only if it's not already in the state.
                    // This prevents duplicates for the sender who optimistically added their message.
                    setMessages((prevMessages) => {
                        if (prevMessages.some(m => m.id === newMessage.id)) {
                            return prevMessages;
                        }
                        return [...prevMessages, newMessage as Post];
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [communityId]);


    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, typingUser]);

    if (!community) {
        return <div className="p-8 text-center">Community not found.</div>;
    }

    const handleSendMessage = async (content: string) => {
        if (!currentUser || !communityId) return;

        // Use .select().single() to get the inserted row back from the database.
        // This allows us to optimistically update the UI for the sender immediately,
        // making the chat feel real-time.
        const { data, error } = await supabase
            .from('community_messages')
            .insert({
                content: content,
                community_id: communityId,
                user_id: currentUser.id,
            })
            .select()
            .single();

        if (error) {
            console.error('Error sending message:', error);
            alert(`Failed to send message: ${error.message}`);
        } else if (data) {
            // The real-time subscription is the primary source of truth for all clients.
            // However, to ensure the sender sees their message instantly, we add it optimistically.
            // The subscription callback handles de-duplication.
            const newMessage: Post = {
                ...data,
                author_id: data.user_id,
                timestamp: new Date(data.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                reactions: [],
                comments: []
            };
            setMessages((prevMessages) => [...prevMessages, newMessage]);
        }
    };
    
    const handleSendMessageAndSimulateTyping = (content: string) => {
        handleSendMessage(content);

        const otherMembers = membersWithDetails.filter(m => m.id !== currentUser?.id);
        if (otherMembers.length > 0) {
            setTimeout(() => {
                const randomMember = otherMembers[Math.floor(Math.random() * otherMembers.length)];
                setTypingUser(randomMember);
                const typingDuration = Math.random() * 2000 + 2000;
                setTimeout(() => setTypingUser(null), typingDuration);
            }, 1500);
        }
    };

    return (
        <div className="absolute inset-0 flex flex-col animate-fade-in">
            {selectedMember && <MiniProfileModal user={selectedMember} onStartChat={onStartChat} onNavigate={onNavigate} onClose={() => setSelectedMember(null)} />}
            {isDetailsOpen && <GroupDetailsOverlay community={community} members={membersWithDetails} onClose={() => setIsDetailsOpen(false)} onLeave={handleLeaveCommunity} />}
            
            <header className="flex items-center p-3 gap-3 bg-black/20 dark:bg-black/30 backdrop-blur-xl border-b border-white/20 flex-shrink-0 z-10">
                <button onClick={() => onNavigate('hub')} className="p-2 rounded-full hover:bg-black/20 dark:hover:bg-white/10">
                    <BackIcon className="w-6 h-6" />
                </button>
                <img src={community.cover_image_url || `https://api.dicebear.com/8.x/initials/svg?seed=${community.name}`} alt={community.name} className="w-10 h-10 rounded-full" />
                <div className="flex-grow">
                     {/* Clickable area for mobile */}
                    <button className="text-left md:hidden" onClick={() => setIsDetailsOpen(true)}>
                        <h1 className="font-bold text-lg">{community.name}</h1>
                        <p className="text-xs text-slate-300 flex items-center">
                            {membersWithDetails.length} members
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3 ml-1">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                            </svg>
                        </p>
                    </button>
                    {/* Static text for desktop */}
                    <div className="hidden md:block">
                        <h1 className="font-bold text-lg">{community.name}</h1>
                        <p className="text-xs text-slate-300">{membersWithDetails.length} members</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {isJoined ? (
                        <button onClick={() => handleLeaveCommunity(community.id)} className="px-3 py-1.5 text-xs font-semibold rounded-full bg-black/20 dark:bg-white/10 hover:bg-black/30 dark:hover:bg-white/20">
                            Leave
                        </button>
                    ) : (
                        <button onClick={() => onJoinCommunity(community.id)} className="px-3 py-1.5 text-xs font-semibold rounded-full bg-purple-600 text-white hover:bg-purple-700">
                            Join
                        </button>
                    )}
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-full hover:bg-black/20 dark:hover:bg-white/10 hidden md:block">
                        <ArenaIcon className="w-6 h-6" />
                    </button>
                </div>
            </header>

            <div className="flex-grow grid md:grid-cols-12 overflow-hidden">
                <div className={`${isSidebarOpen ? 'md:col-span-8' : 'md:col-span-12'} flex flex-col h-full bg-black/10 dark:bg-slate-900/20 backdrop-blur-lg transition-all duration-300`}>
                    <div className="flex-grow p-4 space-y-4 overflow-y-auto">
                        {loadingMessages ? <LoadingSpinner message="Loading messages..." /> : (
                            <>
                                {community.pinned_announcement && pinnedAnnouncementAuthor && (
                                    <div className="p-3 rounded-xl bg-gradient-to-r from-purple-500/10 to-blue-500/10 dark:from-purple-900/30 dark:to-blue-900/30 border border-purple-200 dark:border-purple-800/50 text-sm">
                                        <p className="font-bold text-purple-600 dark:text-purple-300 flex items-center gap-1.5"><PinnedIcon className="w-4 h-4" /> Pinned by {pinnedAnnouncementAuthor.full_name}</p>
                                        <p className="text-slate-700 dark:text-slate-300 mt-1">{community.pinned_announcement.text}</p>
                                    </div>
                                )}
                                {messages.map(post => {
                                    const author = users.find(u => u.id === post.author_id);
                                    if (!author) return null;
                                    return (
                                        <PostCard 
                                            key={post.id} 
                                            post={post} 
                                            author={author} 
                                            onNavigate={onNavigate} 
                                            handleUpdatePost={() => {}} // No-op, real-time chat doesn't use reactions
                                            displayMode="bubble" 
                                            isOwnPost={currentUser?.id === post.author_id}
                                        />
                                    );
                                })}
                            </>
                        )}
                        {typingUser && (
                            <div className="flex items-end gap-2 justify-start animate-fade-in">
                                <img src={typingUser.profile_picture_url} className="w-6 h-6 rounded-full" alt={typingUser.full_name} />
                                <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-700 rounded-bl-none">
                                    <div className="flex items-center gap-1.5">
                                        <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                        <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                        <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                    <div className="p-4 border-t border-white/10 flex-shrink-0 bg-black/20 backdrop-blur-lg">
                         {isJoined ? (
                            <GroupChatInput onSendMessage={handleSendMessageAndSimulateTyping} />
                        ) : (
                            <JoinPrompt onJoin={onJoinCommunity} communityId={communityId} />
                        )}
                    </div>
                </div>

                {isSidebarOpen && (
                    <div className="hidden md:block md:col-span-4 border-l border-white/10 p-4 space-y-4 overflow-y-auto bg-black/10 backdrop-blur-xl">
                        <details open className="p-4 rounded-xl bg-slate-800/40 backdrop-blur-md border border-slate-700 group transition-all duration-300">
                            <summary className="font-bold cursor-pointer list-none flex justify-between items-center">
                                About this community
                                <svg className="w-5 h-5 transition-transform duration-300 group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 6l6 6-6 6" /></svg>
                            </summary>
                            <div className="mt-2 pt-2 border-t border-white/10">
                                <p className="text-sm text-slate-300">{community.description}</p>
                                {community.rules && (
                                    <>
                                        <h4 className="font-bold mt-3 mb-1">Rules</h4>
                                        <ul className="list-decimal list-inside text-xs text-slate-400 space-y-1">
                                            {community.rules.map((rule, i) => <li key={i}>{rule}</li>)}
                                        </ul>
                                    </>
                                )}
                            </div>
                        </details>
                        <details open className="p-4 rounded-xl bg-slate-800/40 backdrop-blur-md border border-slate-700 group transition-all duration-300">
                            <summary className="font-bold cursor-pointer list-none flex justify-between items-center">
                                 Members ({membersWithDetails.length})
                                <svg className="w-5 h-5 transition-transform duration-300 group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 6l6 6-6 6" /></svg>
                            </summary>
                            <div className="mt-3 pt-3 border-t border-white/10 space-y-3 max-h-96 overflow-y-auto">
                                {membersWithDetails.map(member => (
                                    <div key={member.id} onClick={() => setSelectedMember(member)} className="flex items-center gap-3 cursor-pointer group/member p-1 rounded-md hover:bg-white/10">
                                        <img src={member.profile_picture_url} alt={member.full_name} className="w-9 h-9 rounded-full" />
                                        <span className="font-semibold text-sm group-hover/member:text-purple-300">{member.full_name}</span>
                                    </div>
                                ))}
                            </div>
                        </details>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GroupPage;