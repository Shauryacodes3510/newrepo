import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Post, View, Masterclass, Opportunity, Community, CommunityMember, PlatformUpdate, Notification, MarqueeConfig, Testimonial, AdvertisementConfig, MasterclassApplicant, FloatingPromoConfig, ArenaChallenge, Prize, LearningResource, ArenaProject, TeamTask } from '../types';
import DashboardOverview from './DashboardOverview';
import UserManagement from './UserManagement';
import PromptLogsViewer from './PromptLogsViewer';
import UIConfigurator from './UIConfigurator';
import ArenaManagement from './ArenaManagement';
import MasterclassManager from './MasterclassManager';
import PrizeManager from './PrizeManager';
import CommunityManagement from './CommunityManagement';
import LearnResourceManagement from './LearnResourceManagement';
import OpportunityManagement from './OpportunityManagement';
import Workspace from './Workspace';
import { 
    ChartBarSquareIcon, UsersIcon, LightBulbIcon, CommunityIcon, BriefcaseIcon, MegaphoneIcon, BellIcon,
    GiftIcon, AdBannerIcon, NewspaperIcon, QuoteIcon, LogsIcon, ArenaIcon, ProjectsIcon, MasterclassIcon, 
    TrophyIcon, ConfigIcon, ChevronIcon, ResourcesIcon, LogoutIcon, SparklesIcon
} from './Icons';
import PlatformUpdateManager from './PlatformUpdateManager';
import FloatingPromoManager from './FloatingPromoManager';
import NotificationManager from './NotificationManager';
import AdvertisementManager from './AdvertisementManager';
import MarqueeManager from './MarqueeManager';
import TestimonialManager from './TestimonialManager';
import { useData } from '../contexts/DataProvider';
import ArenaProjectManagement from './ArenaProjectManagement';
import StartupProfileManagement from './StartupProfileManagement';
import AICopilotMonitor from './AICopilotMonitor';


type AdminView = 'overview' | 'users' | 'startupProfiles' | 'community' | 'prompts' | 'config' | 'arena' | 'projects' | 'masterclasses' | 'prizes' | 'resources' | 'opportunities' | 'updates' | 'promo' | 'notifications' | 'advertisement' | 'marquee' | 'testimonials' | 'workspace' | 'aiMonitor';

interface AdminPanelProps {
    onNavigate: (view: View) => void;
    onLogout: () => void;
    posts: Post[];
    handleUpdatePost: (updatedPost: Post) => void;
    masterclasses: Masterclass[];
    onSaveMasterclass: (masterclass: Masterclass) => Promise<void>;
    onDeleteMasterclass: (id: string) => void;
    onUpdateMasterclassApplicants: (masterclassId: string, updatedApplicants: MasterclassApplicant[]) => void;
    opportunities: Opportunity[];
    onSaveOpportunity: (opportunity: Opportunity) => void;
    onDeleteOpportunity: (id: string) => void;
    communities: Community[];
    onSaveCommunity: (community: Community) => void;
    onDeleteCommunity: (id: string) => void;
    onUpdateCommunityMembers: (communityId: string, updatedMembers: CommunityMember[]) => void;
    platformUpdates: PlatformUpdate[];
    onSavePlatformUpdate: (update: PlatformUpdate) => void;
    onDeletePlatformUpdate: (id: string) => void;
    onSendNotification: (targetUserId: string | 'all', text: string) => Promise<void>;
    marqueeConfig: MarqueeConfig | null;
    onSaveMarqueeConfig: (config: MarqueeConfig) => Promise<void>;
    testimonials: Testimonial[];
    onSaveTestimonial: (testimonial: Testimonial) => void;
    onDeleteTestimonial: (id: string) => void;
    advertisementConfig: AdvertisementConfig | null;
    onSaveAdvertisementConfig: (config: AdvertisementConfig) => void;
    learningResources: LearningResource[];
    onSaveLearningResource: (resource: Partial<LearningResource>) => Promise<void>;
    onDeleteLearningResource: (id: string) => Promise<void>;
    saveBulkLearningResources: (resources: Partial<LearningResource>[]) => Promise<void>;
    onUpdateArenaProjectStatus: (projectId: string, status: string) => Promise<void>;
    onDeleteArenaProject: (projectId: string) => Promise<void>;
    onOpenAICopilotWithContext: (context: string) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = (props) => {
    const { 
        onNavigate, onLogout, posts, handleUpdatePost, masterclasses, 
        onSaveMasterclass, onDeleteMasterclass, onUpdateMasterclassApplicants, opportunities, 
        onSaveOpportunity, onDeleteOpportunity, communities,
        onSaveCommunity, onDeleteCommunity, onUpdateCommunityMembers,
        platformUpdates, onSavePlatformUpdate, onDeletePlatformUpdate,
        onSendNotification, marqueeConfig, onSaveMarqueeConfig,
        testimonials, onSaveTestimonial, onDeleteTestimonial,
        advertisementConfig, onSaveAdvertisementConfig,
        learningResources, onSaveLearningResource, onDeleteLearningResource,
        saveBulkLearningResources,
        onUpdateArenaProjectStatus,
        onDeleteArenaProject,
        onOpenAICopilotWithContext,
    } = props;

    const { currentUser } = useAuth();
    const { users, promoConfig, savePromoConfig, arenaChallenges, saveArenaChallenge, deleteArenaChallenge, prizes, savePrize, deletePrize, arenaProjects, teamTasks, saveTeamTask, deleteTeamTask } = useData();
    const [activeView, setActiveView] = useState<AdminView>('overview');
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);


    if (!currentUser?.is_admin) {
        onNavigate('home');
        return null;
    }

    const navItems = [
        { id: 'overview', label: 'Overview', icon: <ChartBarSquareIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'workspace', label: 'Workspace', icon: <BriefcaseIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'aiMonitor', label: 'AI Monitor', icon: <SparklesIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'users', label: 'Users', icon: <UsersIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'startupProfiles', label: 'Startup Profiles', icon: <LightBulbIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'community', label: 'Community', icon: <CommunityIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'opportunities', label: 'Opportunities', icon: <BriefcaseIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'arena', label: 'Challenges', icon: <ArenaIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'projects', label: 'Arena Projects', icon: <ProjectsIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'masterclasses', label: 'Masterclasses', icon: <MasterclassIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'prizes', label: 'Prizes', icon: <TrophyIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'resources', label: 'Learn Resources', icon: <ResourcesIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'updates', label: 'Platform Updates', icon: <MegaphoneIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'notifications', label: 'Notifications', icon: <BellIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'promo', label: 'Floating Promo', icon: <GiftIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'advertisement', label: 'Ad Banner', icon: <AdBannerIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'marquee', label: 'Marquee Ribbon', icon: <NewspaperIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'testimonials', label: 'Testimonials', icon: <QuoteIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'prompts', label: 'Prompt Logs', icon: <LogsIcon className="w-5 h-5 flex-shrink-0" /> },
        { id: 'config', label: 'UI Config', icon: <ConfigIcon className="w-5 h-5 flex-shrink-0" /> }
    ];

    const activeNavItem = navItems.find(item => item.id === activeView);

    const renderContent = () => {
        switch (activeView) {
            case 'overview': return <DashboardOverview posts={posts} masterclasses={masterclasses} arenaProjects={arenaProjects} />;
            case 'users': return <UserManagement />;
            case 'startupProfiles': return <StartupProfileManagement onNavigate={onNavigate} onOpenAICopilotWithContext={onOpenAICopilotWithContext} />;
            case 'community': return <CommunityManagement posts={posts} handleUpdatePost={handleUpdatePost} communities={communities} onSaveCommunity={onSaveCommunity} onDeleteCommunity={onDeleteCommunity} onUpdateCommunityMembers={onUpdateCommunityMembers} />;
            case 'prompts': return <PromptLogsViewer />;
            case 'arena': return <ArenaManagement challenges={arenaChallenges} onSave={saveArenaChallenge} onDelete={deleteArenaChallenge} />;
            case 'projects': return <ArenaProjectManagement projects={arenaProjects || []} challenges={arenaChallenges || []} users={users || []} onNavigate={onNavigate} onUpdateStatus={onUpdateArenaProjectStatus} onDelete={onDeleteArenaProject} />;
            case 'masterclasses': return <MasterclassManager masterclasses={masterclasses} onSave={onSaveMasterclass} onDelete={onDeleteMasterclass} onUpdateApplicants={onUpdateMasterclassApplicants} />;
            case 'prizes': return <PrizeManager prizes={prizes} onSave={savePrize} onDelete={deletePrize} />;
            case 'resources': return <LearnResourceManagement learningResources={learningResources} onSave={onSaveLearningResource} onDelete={onDeleteLearningResource} onSaveBulk={saveBulkLearningResources} />;
            case 'opportunities': return <OpportunityManagement opportunities={opportunities} onSave={onSaveOpportunity} onDelete={onDeleteOpportunity} />;
            case 'updates': return <PlatformUpdateManager updates={platformUpdates} onSave={onSavePlatformUpdate} onDelete={onDeletePlatformUpdate} />;
            case 'promo': return <FloatingPromoManager config={promoConfig} onSave={savePromoConfig} />;
            case 'advertisement': return <AdvertisementManager config={advertisementConfig} onSave={onSaveAdvertisementConfig} />;
            case 'notifications': return <NotificationManager onSend={onSendNotification} users={users} />;
            case 'marquee': return <MarqueeManager config={marqueeConfig} onSave={onSaveMarqueeConfig} />;
            case 'testimonials': return <TestimonialManager testimonials={testimonials} onSave={onSaveTestimonial} onDelete={onDeleteTestimonial} />;
            case 'config': return <UIConfigurator />;
            case 'workspace': return <Workspace />;
            case 'aiMonitor': return <AICopilotMonitor />;
            default: return <DashboardOverview posts={posts} masterclasses={masterclasses} arenaProjects={arenaProjects} />;
        }
    };

    return (
        <div className="flex h-screen bg-slate-950 text-slate-300 font-sans">
            {/* Sidebar */}
            <aside className={`flex flex-col bg-slate-900 border-r border-slate-800 transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'w-20' : 'w-60'}`}>
                <div className={`flex items-center justify-between h-16 border-b border-slate-800 px-4`}>
                    {!isSidebarCollapsed && (
                        <h1 className={`text-2xl font-extrabold tracking-wider transition-opacity duration-200`}>
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-cyan-400">LEAP</span>
                        </h1>
                    )}
                     <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="p-2 rounded-lg hover:bg-slate-800 text-slate-400">
                        <ChevronIcon className={`w-5 h-5 transition-transform duration-300 ${isSidebarCollapsed ? 'rotate-180' : ''}`} />
                    </button>
                </div>
                <nav className="flex-grow px-3 py-4 space-y-1.5 overflow-y-auto">
                    {navItems.map(item => (
                        <button
                            key={item.id}
                            onClick={() => setActiveView(item.id as AdminView)}
                            title={isSidebarCollapsed ? item.label : undefined}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeView === item.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}`}
                        >
                            {item.icon}
                            <span className={`transition-opacity whitespace-nowrap ${isSidebarCollapsed ? 'opacity-0' : 'opacity-100'}`}>{item.label}</span>
                        </button>
                    ))}
                </nav>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="flex items-center justify-between h-16 px-6 bg-slate-950 border-b border-slate-800">
                    <h2 className="text-xl font-semibold text-slate-100">{activeNavItem?.label}</h2>
                    <div className="flex items-center gap-4">
                        <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold rounded-full bg-slate-800 hover:bg-slate-700 text-purple-300 transition-colors">
                            <SparklesIcon className="w-4 h-4" />
                            AI Actions
                        </button>
                        <div className="relative">
                            <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center gap-2">
                                <img src={currentUser.profile_picture_url} alt="profile" className="w-9 h-9 rounded-full" />
                            </button>
                            {isProfileOpen && (
                                <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-10 animate-fade-in">
                                    <div className="p-2 border-b border-slate-700">
                                        <p className="text-sm font-semibold text-slate-100">{currentUser.full_name}</p>
                                        <p className="text-xs text-slate-400 truncate">{currentUser.email}</p>
                                    </div>
                                    <button onClick={onLogout} className="w-full text-left flex items-center gap-2 p-2 text-sm text-red-400 hover:bg-red-500/10">
                                        <LogoutIcon className="w-4 h-4" />
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>
                <main className="flex-1 overflow-y-auto p-6">
                    {renderContent()}
                </main>
            </div>
        </div>
    );
};

export default AdminPanel;
