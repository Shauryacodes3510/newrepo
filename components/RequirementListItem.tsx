
import React from 'react';
import { Requirement, User } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataProvider';

interface RequirementListItemProps {
  requirement: Requirement;
  onExpressInterest?: (requirementId: string) => void;
  showInterestButton?: boolean;
  onStartChat?: (user: User) => void;
}

const RequirementListItem: React.FC<RequirementListItemProps> = ({ requirement, onExpressInterest, showInterestButton, onStartChat }) => {
    const { users } = useData();
    const { currentUser } = useAuth();
    const author = users.find(u => u.id === requirement.author_id);

    const handleMessageClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onStartChat && author) {
            onStartChat(author);
        }
    };

    return (
        <div className="p-5 rounded-2xl shadow-lg backdrop-blur-lg bg-white/40 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-700/70 transition-transform duration-300 hover:-translate-y-1">
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{requirement.title}</h3>
                    {author && (
                         <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                            <img src={author.profile_picture_url} alt={author.full_name} className="w-5 h-5 rounded-full" />
                            <span>{author.full_name}</span>
                        </div>
                    )}
                </div>
                 <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">{requirement.interested_user_ids.length} interested</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 my-3">{requirement.description}</p>
            <div className="flex flex-wrap gap-2">
                {requirement.tags.map(tag => (
                    <span key={tag} className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                        {tag}
                    </span>
                ))}
            </div>
            {showInterestButton && author && onStartChat && (
                <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-slate-700/50">
                    <button
                        onClick={handleMessageClick}
                        className="w-full text-center bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 px-3 py-2 rounded-lg hover:bg-sky-200 dark:hover:bg-sky-500/30 text-sm font-semibold transition-colors"
                    >
                        💬 Message
                    </button>
                </div>
            )}
        </div>
    );
};

export default RequirementListItem;