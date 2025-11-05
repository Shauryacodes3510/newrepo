import React from 'react';
import { ProjectPlan, CollaboratorProfile } from '../types';

interface CollabMatchProps {
    plan: ProjectPlan;
    onStartChat: (collaborator: CollaboratorProfile) => void;
}

const CollabMatch: React.FC<CollabMatchProps> = ({ plan, onStartChat }) => {

    if (!plan.collaboratorMatches || plan.collaboratorMatches.length === 0) {
        return null; // Don't render if no matches are found
    }

    return (
        <div className="premium-card mt-10 rounded-2xl p-6 text-white">
            <h3 className="text-2xl font-bold">🤝 AI-Powered Collaborator Matches</h3>
            <p className="text-slate-400 mt-1">Founders from the LEAP network with the skills you need:</p>
            <div className="mt-4 space-y-3">
                {plan.collaboratorMatches.map((match) => (
                    <div key={match.id} className="premium-card-inner rounded-xl p-4">
                        <div className="flex items-center gap-4">
                            <img src={match.avatarUrl} alt={match.name} className="w-16 h-16 rounded-full" />
                            <div className="flex-grow">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="font-bold text-lg">{match.name}</h4>
                                    {match.availability && (
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-200 text-green-800 dark:bg-green-900/50 dark:text-green-300">
                                            {match.availability}
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-slate-300 font-medium">{match.topSkills.join(' • ')}</p>
                            </div>
                            <button
                                onClick={() => onStartChat(match)}
                                className="futuristic-button px-4 py-2 rounded-lg text-white cursor-pointer font-semibold flex-shrink-0"
                            >
                                Connect
                            </button>
                        </div>
                        <p className="text-xs text-slate-400 mt-2 pt-2 border-t border-white/10 italic">
                           <span className="font-semibold not-italic text-purple-300">Match Reason:</span> {match.matchReason}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CollabMatch;