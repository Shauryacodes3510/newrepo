




import React, { useState, useMemo } from 'react';
import { useAuth } from './contexts/AuthContext';
import { User, Requirement } from './types';
import UserCard from './UserCard';
import { View } from './types';
import RequirementListItem from './RequirementListItem';
import { useData } from './contexts/DataProvider';

interface ExploreUsersPageProps {
    onNavigate: (view: View, profileId?: string) => void;
    onStartChat: (user: User) => void;
    requirements: Requirement[];
    onPostRequirement: () => void;
    onExpressInterest: (requirementId: string) => void;
}

const SearchIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
);


const ExploreUsersPage: React.FC<ExploreUsersPageProps> = ({ onNavigate, onStartChat, requirements, onPostRequirement, onExpressInterest }) => {
    // FIX: Get users from useData, not useAuth
    const { currentUser } = useAuth();
    const { users } = useData();
    const [activeTab, setActiveTab] = useState<'builders' | 'requirements'>('builders');
    
    // State for builders tab
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({
        stage: 'All',
        techStack: 'All',
        location: 'All'
    });
    
    // State for requirements tab
    const [reqSearchTerm, setReqSearchTerm] = useState('');

    const otherUsers = useMemo(() => users.filter(user => user.id !== currentUser?.id), [users, currentUser]);

    const uniqueStages = useMemo(() => ['All', ...Array.from(new Set(otherUsers.map(u => u.startup?.stage).filter(Boolean)))], [otherUsers]);
    const uniqueTechStacks = useMemo(() => ['All', ...Array.from(new Set(otherUsers.flatMap(u => (u.skills || '').split(',').map(s => s.trim()))))], [otherUsers]);
    const uniqueLocations = useMemo(() => ['All', ...Array.from(new Set(otherUsers.map(u => (u.location || ',').split(',')[0])))], [otherUsers]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.id]: e.target.value }));
    };

    const filteredUsers = useMemo(() => {
        return otherUsers.filter(user => {
            const query = searchQuery.toLowerCase();
            const matchesQuery = query === '' ||
                (user.full_name ?? '').toLowerCase().includes(query) ||
                (user.username ?? '').toLowerCase().includes(query) ||
                (user.bio ?? '').toLowerCase().includes(query) ||
                (user.skills || '').toLowerCase().includes(query) ||
                (user.interests || '').toLowerCase().includes(query);

            const matchesStage = filters.stage === 'All' || user.startup?.stage === filters.stage;
            const matchesTech = filters.techStack === 'All' || (user.skills || '').toLowerCase().includes(filters.techStack.toLowerCase());
            const matchesLocation = filters.location === 'All' || (user.location || '').toLowerCase().includes(filters.location.toLowerCase());

            return matchesQuery && matchesStage && matchesTech && matchesLocation;
        });
    }, [searchQuery, filters, otherUsers]);
    
     const filteredRequirements = useMemo(() => {
        return requirements.filter(req => {
            const query = reqSearchTerm.toLowerCase();
            return query === '' ||
                req.title.toLowerCase().includes(query) ||
                req.description.toLowerCase().includes(query) ||
                req.tags.join(' ').toLowerCase().includes(query);
        });
    }, [reqSearchTerm, requirements]);
    
    // FIX: Changed fullName to full_name
    const getFirstName = (fullName: string | undefined) => fullName?.split(' ')[0] || 'Builder';

    return (
        <div>
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Global Founder Network</h2>
                <p className="mt-2 text-lg text-slate-500 dark:text-slate-400">{getFirstName(currentUser?.full_name)}, connect with peers and find opportunities.</p>
            </div>

            {/* Tab buttons */}
            <div className="flex justify-center border-b border-slate-300 dark:border-slate-700 mb-6">
                <button onClick={() => setActiveTab('builders')} className={`tab-button ${activeTab === 'builders' ? 'active' : ''}`}>Builders</button>
                <button onClick={() => setActiveTab('requirements')} className={`tab-button ${activeTab === 'requirements' ? 'active' : ''}`}>Opportunities</button>
            </div>
            <style>{`.tab-button { padding: 8px 16px; font-weight: 600; border-bottom: 2px solid transparent; } .tab-button.active { border-color: #a855f7; color: #a855f7; }`}</style>
            
            {activeTab === 'builders' && (
                <div className="animate-fade-in">
                    {/* Search and Filters */}
                    <div className="p-4 rounded-2xl shadow-lg backdrop-blur-lg bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70 mb-8 space-y-4">
                        <div className="relative">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search users by name, skill, or interest..."
                                className="w-full pl-10 pr-4 py-3 bg-white/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 dark:text-slate-500" />
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* FIX: Explicitly providing unique key to map function */}
                            <div><label htmlFor="stage" className="filter-label">Stage</label><select id="stage" value={filters.stage} onChange={handleFilterChange} className="filter-select">{uniqueStages.map((i, idx) => <option key={`stage-${idx}`}>{i}</option>)}</select></div>
                            <div><label htmlFor="techStack" className="filter-label">Tech Stack</label><select id="techStack" value={filters.techStack} onChange={handleFilterChange} className="filter-select">{uniqueTechStacks.map((s, idx) => <option key={`stack-${idx}`}>{s}</option>)}</select></div>
                            <div><label htmlFor="location" className="filter-label">Location</label><select id="location" value={filters.location} onChange={handleFilterChange} className="filter-select">{uniqueLocations.map((l, idx) => <option key={`loc-${idx}`}>{l}</option>)}</select></div>
                        </div>
                    </div>
                     <style>{`
                        .filter-label { display: block; font-size: 0.8rem; font-weight: 500; color: #475569; } .dark .filter-label { color: #9ca3af; }
                        .filter-select { width: 100%; padding: 8px; border-radius: 8px; border: 1px solid #d1d5db; background-color: white; } .dark .filter-select { border-color: #4b5563; background-color: #374151; }
                    `}</style>


                    {/* Users Grid */}
                    {filteredUsers.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredUsers.map(user => (
                                <UserCard key={user.id} user={user} onStartChat={onStartChat} onNavigate={onNavigate} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-16 text-slate-500 dark:text-slate-400">
                            <p className="text-xl font-semibold">No builders found matching your criteria.</p>
                            <p>Try adjusting your search or filters.</p>
                        </div>
                    )}
                </div>
            )}
            
            {activeTab === 'requirements' && (
                <div className="animate-fade-in">
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
                         <div className="relative flex-grow w-full md:w-auto">
                            <input
                                type="text"
                                value={reqSearchTerm}
                                onChange={(e) => setReqSearchTerm(e.target.value)}
                                placeholder="Search opportunities by title, skill..."
                                className="w-full pl-10 pr-4 py-3 bg-white/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-purple-500 transition-all"
                            />
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 dark:text-slate-500" />
                        </div>
                        <button onClick={onPostRequirement} className="w-full md:w-auto px-5 py-3 font-semibold rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors flex-shrink-0">
                            + Post a Requirement
                        </button>
                    </div>
                    
                    {filteredRequirements.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {filteredRequirements.map(req => (
                                <RequirementListItem key={req.id} requirement={req} showInterestButton={true} onExpressInterest={onExpressInterest} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-16 text-slate-500 dark:text-slate-400">
                             <p className="text-xl font-semibold">No opportunities found.</p>
                             <p>Be the first to post one!</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ExploreUsersPage;
