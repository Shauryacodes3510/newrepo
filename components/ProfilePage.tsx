import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { View, Post, ArenaProject, StudentGrowthDashboardResponse } from '../types';
import PostCard from './PostCard';
import ArenaProjectCard from './ArenaProjectCard';
import { useData } from '../contexts/DataProvider';
import StartupProfileDisplay from './StartupProfileDisplay';

interface ProfilePageProps {
    userId: string;
    onNavigate: (view: View, profileId?: string) => void;
    onStartChat: (user: any) => void;
    arenaProjects: ArenaProject[];
    onUpvoteProject: (projectId: string, upvoted: boolean) => void;
    posts: Post[];
    handleUpdatePost: (updatedPost: Post) => void;
    onEditStartupProfile: () => void;
    growthData: StudentGrowthDashboardResponse | null;
    isGrowthLoading: boolean;
    onGenerateGrowth: () => void;
}


const ProfilePage: React.FC<ProfilePageProps> = ({ userId, onNavigate, onStartChat, arenaProjects, onUpvoteProject, posts, handleUpdatePost, onEditStartupProfile, growthData, isGrowthLoading, onGenerateGrowth }) => {
    const { currentUser, followUser, unfollowUser } = useAuth();
    const { users } = useData();
    const [isEditing, setIsEditing] = useState(false);
    const [isFollowLoading, setIsFollowLoading] = useState(false);
    
    const user = users.find(u => u.id === userId);

    if (!user) return <div>User not found</div>;

    const isOwnProfile = currentUser?.id === user.id;
    const isFollowing = currentUser?.following?.includes(user.id);

    const handleFollowToggle = async () => {
        if (!currentUser || isFollowLoading) return;
        setIsFollowLoading(true);
        try {
            if (isFollowing) {
                await unfollowUser(user.id);
            } else {
                await followUser(user.id);
            }
        } catch (error) {
            console.error("Failed to follow/unfollow user:", error);
            alert("An error occurred. Please try again.");
        } finally {
            setIsFollowLoading(false);
        }
    };

    const userPosts = posts.filter(p => p.author_id === user.id);
    const userArenaProjects = arenaProjects.filter(p => p.author_id === user.id);

    return (
        <div className="space-y-8">
            <header className="p-6 rounded-2xl shadow-xl bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <img src={user.profile_picture_url} alt={user.full_name} className="w-28 h-28 rounded-full border-4 border-white/50 dark:border-slate-700" />
                <div className="flex-1 text-center sm:text-left">
                    <h1 className="text-3xl font-bold">{user.full_name}</h1>
                    <p className="text-slate-500">@{user.username}</p>
                    <p className="mt-2 text-sm max-w-lg">{user.bio}</p>
                    <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-4 text-sm">
                        <p><strong>{user.followers?.length || 0}</strong> Followers</p>
                        <p><strong>{user.following?.length || 0}</strong> Following</p>
                    </div>
                    {isOwnProfile ? (
                        <button onClick={() => setIsEditing(true)} className="mt-4 px-4 py-2 text-sm font-semibold rounded-lg bg-slate-200 dark:bg-slate-700">Edit Profile</button>
                    ) : (
                        <div className="flex items-center justify-center sm:justify-start gap-4 mt-4">
                            <button 
                                onClick={handleFollowToggle}
                                disabled={isFollowLoading}
                                className={`px-6 py-2 text-sm font-semibold rounded-lg transition-all ${isFollowing ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600' : 'text-white bg-purple-600 hover:bg-purple-700'}`}
                            >
                                {isFollowLoading ? '...' : (isFollowing ? 'Following' : 'Follow')}
                            </button>
                            <button 
                                onClick={() => onStartChat(user)} 
                                className="px-6 py-2 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-all"
                            >
                                Message
                            </button>
                        </div>
                    )}
                </div>
            </header>
            
            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-1 space-y-6">
                    <div className="p-4 rounded-xl shadow-lg bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70">
                        <h3 className="font-bold mb-2">🎓 Education</h3>
                        <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-100">{user.institution}</p>
                            <p className="text-sm text-slate-600 dark:text-slate-300">{user.degree} {user.education_level ? `(${user.education_level})` : ''}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Graduating {user.graduation_year}</p>
                        </div>
                    </div>

                    <div className="p-4 rounded-xl shadow-lg bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70">
                        <h3 className="font-bold mb-2">🛠️ Skills</h3>
                        <div className="flex flex-wrap gap-2">
                            {(user.skills || '').split(',').map(skill => (
                                skill.trim() && <span key={skill} className="tag">{skill.trim()}</span>
                            ))}
                        </div>
                    </div>
                    
                    <div className="p-4 rounded-xl shadow-lg bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70">
                        <h3 className="font-bold mb-2">💡 Interests</h3>
                        <div className="flex flex-wrap gap-2">
                            {(user.interests || '').split(',').map(interest => (
                                interest.trim() && <span key={interest} className="tag">{interest.trim()}</span>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="md:col-span-2 space-y-8">
                     {user.startup && Object.keys(user.startup).length > 1 && (
                        <StartupProfileDisplay
                            startup={user.startup}
                            isOwnProfile={isOwnProfile}
                            onEditStartupProfile={onEditStartupProfile}
                            onNavigate={onNavigate}
                            growthData={growthData}
                            isGrowthLoading={isGrowthLoading}
                            onGenerateGrowth={onGenerateGrowth}
                        />
                    )}

                     <h2 className="text-2xl font-bold">Activity Feed</h2>
                     {userPosts.length > 0 ? userPosts.map(post => (
                        <PostCard key={post.id} post={post} author={user} onNavigate={onNavigate} handleUpdatePost={handleUpdatePost} />
                     )) : <p>No posts yet.</p>}

                     <h2 className="text-2xl font-bold">Projects</h2>
                     {userArenaProjects.length > 0 ? userArenaProjects.map(project => (
                        <ArenaProjectCard key={project.id} project={project} author={user} onNavigate={onNavigate} onUpvote={onUpvoteProject} />
                     )) : <p>No projects published yet.</p>}

                </div>
            </div>
             <style>{`
                .tag { padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 500; }
                .metric-card { display: flex; flex-direction: column; align-items: center; padding: 8px; background-color: rgba(241, 245, 249, 0.5); border-radius: 8px; }
                .dark .metric-card { background-color: rgba(30, 41, 59, 0.5); }
                .metric-value { font-weight: 700; font-size: 1.125rem; color: #f1f5f9; }
                .metric-label { font-size: 0.75rem; color: #94a3b8; }
            `}</style>
        </div>
    );
};

export default ProfilePage;