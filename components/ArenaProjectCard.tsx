import React from 'react';
import { ArenaProject, User, View } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface ArenaProjectCardProps {
    project: ArenaProject;
    author: User;
    onNavigate: (view: View, contextId?: string) => void;
    onUpvote: (projectId: string, upvoted: boolean) => void;
}

const ArenaProjectCard: React.FC<ArenaProjectCardProps> = ({ project, author, onNavigate, onUpvote }) => {
    const { currentUser, updateCurrentUser } = useAuth();
    const isVoted = currentUser?.upvoted_projects?.includes(project.id) || false;

    const handleUpvote = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!currentUser) return;
        
        const newUpvotedState = !isVoted;
        onUpvote(project.id, newUpvotedState);
        
        const newUpvotedProjects = newUpvotedState
            ? [...(currentUser.upvoted_projects || []), project.id]
            : (currentUser.upvoted_projects || []).filter(id => id !== project.id);
        
        updateCurrentUser({ upvoted_projects: newUpvotedProjects });
    };

    return (
        <div 
            onClick={() => onNavigate('arenaProject', project.id)}
            className="group flex flex-col h-full rounded-2xl shadow-lg backdrop-blur-lg bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70 transition-all duration-300 hover:shadow-xl dark:hover:shadow-glow-white cursor-pointer overflow-hidden"
        >
            <div className="h-40 overflow-hidden relative">
                <img src={project.cover_image_url} alt={project.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
            </div>
            <div className="p-4 flex flex-col flex-grow">
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{project.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex-grow">{project.one_liner}</p>
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50">
                    <div className="flex items-center gap-2">
                        <img src={author.profile_picture_url} alt={author.full_name} className="w-6 h-6 rounded-full" />
                        <span className="text-xs font-semibold">{author.full_name}</span>
                    </div>
                    <button 
                        onClick={handleUpvote}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full transition-colors ${isVoted ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'}`}
                    >
                        👍 <span className="pt-px">{project.upvotes}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ArenaProjectCard;
