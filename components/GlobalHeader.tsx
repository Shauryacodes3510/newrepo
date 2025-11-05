import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { View, MarqueeConfig, Notification } from '../types';
import XpDisplay from './XpDisplay';
import NotificationsPanel from './NotificationsPanel';
import { MessageIcon, HomeIcon, ChallengesIcon, LearnIcon, BriefcaseIcon, CommunityIcon } from './Icons';
import MarqueeRibbon from './MarqueeRibbon';

interface GlobalHeaderProps {
    onNavigate: (view: View, profileId?: string) => void;
    activeView: View;
    onOpenChatList: () => void;
    unreadCount: number;
    featureFlags: { [key: string]: boolean };
    marqueeConfig: MarqueeConfig | null;
    notifications: Notification[];
    markNotificationsAsRead: () => Promise<void>;
}

interface NavItem {
    id?: string;
    label: string;
    icon: React.ReactNode;
    view: View;
    tooltip: string;
    profileId?: string;
    flag?: string;
}

const GlobalHeader: React.FC<GlobalHeaderProps> = ({ onNavigate, activeView, onOpenChatList, unreadCount, featureFlags, marqueeConfig, notifications, markNotificationsAsRead }) => {
    const { currentUser, logout } = useAuth();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const profileButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(event.target as Node) &&
                profileButtonRef.current &&
                !profileButtonRef.current.contains(event.target as Node)
            ) {
                setIsProfileOpen(false);
            }
        };
        if (isProfileOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isProfileOpen]);


    if (!currentUser) return null;

    const getFirstName = (fullName: string | undefined) => fullName?.split(' ')[0] || 'User';

    const allStudentNavItems: NavItem[] = [
        { id: 'nav-home', label: 'Dashboard', icon: <HomeIcon className="w-6 h-6" />, view: 'home' as View, tooltip: 'Home Dashboard' },
        { id: 'nav-arena', label: 'Challenges', icon: <ChallengesIcon className="w-6 h-6" />, view: 'arena' as View, tooltip: 'Explore Challenges', flag: 'showNavChallenges' },
        { id: 'nav-learn', label: 'Learn', icon: <LearnIcon className="w-6 h-6" />, view: 'learn' as View, tooltip: 'Learn & Grow', flag: 'showNavLearn' },
        { id: 'nav-opportunities', label: 'Opportunities', icon: <BriefcaseIcon className="w-6 h-6" />, view: 'opportunities' as View, tooltip: 'Internships, Events & more', flag: 'showNavOpportunities' },
        { id: 'nav-hub', label: 'Community', icon: <CommunityIcon className="w-6 h-6" />, view: 'hub' as View, tooltip: 'Ask & Connect', flag: 'showNavCommunity' },
    ];
    
    const studentNavItems = allStudentNavItems.filter(item => !item.flag || featureFlags[item.flag]);
    
    const navItems = studentNavItems;

    return (
        <>
            {marqueeConfig?.enabled && <MarqueeRibbon config={marqueeConfig} />}
            <header className="sticky top-0 z-40 w-full bg-gradient-to-b from-slate-900/80 to-slate-950/70 backdrop-blur-xl border-b border-purple-500/30">
                <div className="w-full max-w-6xl mx-auto flex justify-between items-center p-3 sm:p-4">
                    {/* Left: Title & Nav */}
                    <div className="flex items-center gap-4">
                        <img
                            src="https://i.postimg.cc/J42n7KKF/leaplogo.png"
                            alt="LEAP Logo"
                            className="h-24 sm:h-32 -my-8 sm:-my-10 cursor-pointer"
                            onClick={() => onNavigate('home')}
                        />
                        <nav className="hidden md:flex items-center gap-1">
                            {navItems.map(item => (
                                <button
                                    id={item.id}
                                    key={item.view}
                                    onClick={() => onNavigate(item.view, item.profileId)}
                                    title={item.tooltip}
                                    className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 ${activeView === item.view ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                                >
                                    {item.icon}
                                    <span className="inline-block">{item.label}</span>
                                </button>
                            ))}
                        </nav>
                    </div>

                    {/* Right: User Panel */}
                    <div className="flex items-center gap-2 sm:gap-4">
                        <button onClick={onOpenChatList} title="Messages" className="relative p-2 rounded-full text-slate-400 hover:bg-white/10 hover:text-white transition-colors">
                            <MessageIcon className="w-6 h-6" />
                            {unreadCount > 0 && <span className="absolute top-0 right-0 h-4 w-4 text-xs font-bold text-white bg-red-500 rounded-full flex items-center justify-center">{unreadCount}</span>}
                        </button>
                        {/* FIX: Passed required notifications and markNotificationsAsRead props to NotificationsPanel. */}
                        <NotificationsPanel notifications={notifications} markNotificationsAsRead={markNotificationsAsRead} />
                        <div className="relative">
                            <button ref={profileButtonRef} onClick={() => setIsProfileOpen(p => !p)} id="user-profile-button" className="flex items-center gap-2">
                                <img src={currentUser.profile_picture_url} alt="profile" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full ring-2 ring-offset-2 ring-offset-slate-950 ring-brand-purple" />
                                <span className="hidden sm:inline font-semibold text-white">{getFirstName(currentUser.full_name)}</span>
                            </button>
                            {isProfileOpen && (
                                <div
                                    ref={profileMenuRef}
                                    className="absolute right-0 mt-3 w-56 premium-card rounded-xl animate-fadeIn z-50"
                                >
                                    
                                        <>
                                            <div className="p-3 border-b border-white/10">
                                                <XpDisplay />
                                            </div>
                                            <button onClick={() => { onNavigate('arena'); setIsProfileOpen(false); }} className="w-full text-left p-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">Arena</button>
                                            <button onClick={() => { onNavigate('profile', currentUser.id); setIsProfileOpen(false); }} className="w-full text-left p-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">My Portfolio</button>
                                            <button onClick={() => { onNavigate('arenaCreate'); setIsProfileOpen(false); }} className="w-full text-left p-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">Launch Project</button>
                                            <div className="h-px bg-white/10 mx-2"></div>
                                        </>
                                    
                                    <button onClick={() => { onNavigate('profile', currentUser.id); setIsProfileOpen(false); }} className="w-full text-left p-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">Settings</button>
                                    <a href="https://ai.google.dev/docs/gemini_api_overview" target="_blank" rel="noopener noreferrer" className="w-full text-left p-3 text-sm text-slate-300 hover:bg-white/5 transition-colors block">Help Center</a>
                                    <button onClick={logout} className="w-full text-left p-3 text-sm text-red-400 hover:bg-red-500/10 rounded-b-xl transition-colors">Logout</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>
            {/* Mobile Bottom Dock */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 grid grid-cols-5 items-center justify-around p-1 border-t border-glass-border bg-slate-950/70 backdrop-blur-lg z-40">
                {navItems.map(item => (
                    <button
                        id={item.id ? `${item.id}-mobile` : undefined}
                        key={item.view}
                        onClick={() => onNavigate(item.view, item.profileId)}
                        title={item.tooltip}
                        className={`group flex flex-col items-center gap-1 text-xs font-semibold flex-1 py-1 rounded-md transition-colors ${activeView === item.view ? 'text-brand-purple' : 'text-slate-400'}`}
                    >
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                    </button>
                ))}
            </nav>
        </>
    );
};

export default GlobalHeader;