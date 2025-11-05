import React from 'react';
import { View, ArenaProject } from '../types';
import { useData } from '../contexts/DataProvider';

interface LeaderboardProps {
    onNavigate: (view: View, profileId?: string) => void;
    arenaProjects: ArenaProject[];
}

const Leaderboard: React.FC<LeaderboardProps> = ({ onNavigate, arenaProjects }) => {
    const { users } = useData();
    const topStudents = users
        .map(user => {
            const totalUpvotes = arenaProjects
                // FIX: Changed authorId to author_id
                .filter(p => p.author_id === user.id)
                .reduce((sum, p) => sum + p.upvotes, 0);
            return { ...user, totalUpvotes };
        })
        .filter(u => u.role === 'Student Founder' && u.xp)
        .sort((a, b) => (b.totalUpvotes || 0) - (a.totalUpvotes || 0))
        .slice(0, 3); // Show top 3 for homepage

    const getRankInfo = (rank: number) => {
        if (rank === 0) return { icon: '🥇', color: 'text-yellow-400' };
        if (rank === 1) return { icon: '🥈', color: 'text-slate-400' };
        if (rank === 2) return { icon: '🥉', color: 'text-amber-500' };
        return { icon: `#${rank + 1}`, color: 'text-slate-500' };
    };

    return (
        <div className="animate-fade-in">
            <div className="text-center mb-8">
                 <h2 className="text-3xl font-bold">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 dark:from-purple-400 dark:via-pink-400 dark:to-orange-400">
                        🔥 Student Builder Leaderboard
                    </span>
                </h2>
                <p className="mt-2 text-lg text-slate-500 dark:text-slate-400">See who's leading the pack this week.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {topStudents.map((user, index) => {
                    const rankInfo = getRankInfo(index);
                    // FIX: Correctly find the top project from the passed arenaProjects prop
                    const topProject = arenaProjects.filter(p => p.author_id === user.id).sort((a,b) => b.upvotes - a.upvotes)[0] || user.startup;

                    return (
                        <div key={user.id} className="premium-card rounded-2xl p-5 flex flex-col items-center text-center">
                            <span className={`text-3xl font-bold ${rankInfo.color}`}>{rankInfo.icon}</span>
                            {/* FIX: Changed profilePictureUrl to profile_picture_url and fullName to full_name */}
                            <img src={user.profile_picture_url} alt={user.full_name} className="w-20 h-20 rounded-full my-3 border-4 border-white/20 shadow-md" />
                            <h4 className="font-bold text-slate-100">{user.full_name}</h4>
                            <p className="text-sm text-slate-400">@{user.username}</p>
                            <p className="text-xs my-2 font-semibold text-purple-400 bg-purple-900/50 px-2 py-1 rounded-full">{user.totalUpvotes} Upvotes</p>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-700 text-slate-300">{topProject && 'domain' in topProject ? topProject.domain : (user.interests || 'General').split(',')[0]}</span>
                            <button
                                onClick={() => onNavigate('profile', user.id)}
                                className="w-full mt-4 py-2 text-sm font-semibold rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors"
                            >
                                View Portfolio
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="text-center mt-8">
                <button
                    onClick={() => onNavigate('leaderboard')}
                    className="futuristic-button px-6 py-3 font-semibold rounded-lg text-white"
                >
                    View Full Leaderboard
                </button>
            </div>
        </div>
    );
};

export default Leaderboard;
