import React, { useState } from 'react';
import { Post, User, View, Comment } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataProvider';

const availableReactions = ['❤️', '🔥', '🚀', '💡', '👍'];

interface PostCardProps {
    post: Post;
    author: User;
    onNavigate: (view: View, contextId?: string) => void;
    handleUpdatePost: (updatedPost: Post) => void;
    displayMode?: 'full' | 'bubble';
    isOwnPost?: boolean;
}

const PostCard: React.FC<PostCardProps> = ({ post, author, onNavigate, handleUpdatePost, displayMode = 'full', isOwnPost = false }) => {
    // FIX: Use useData() to get the list of all users
    const { currentUser } = useAuth();
    const { users } = useData();
    const [newComment, setNewComment] = useState('');
    const [showComments, setShowComments] = useState(false);

    const handleReaction = (emoji: string) => {
        if (!currentUser) return;
        let newReactions = post.reactions ? [...post.reactions] : [];
        // FIX: Changed userId to user_id to match Reaction type
        const existingReactionIndex = newReactions.findIndex(r => r.user_id === currentUser.id);

        if (existingReactionIndex > -1) {
            if (newReactions[existingReactionIndex].emoji === emoji) {
                newReactions.splice(existingReactionIndex, 1);
            } else {
                newReactions[existingReactionIndex].emoji = emoji;
            }
        } else {
            // FIX: Changed userId to user_id to match Reaction type
            newReactions.push({ emoji, user_id: currentUser.id });
        }
        handleUpdatePost({ ...post, reactions: newReactions });
    };

    const handleAddComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim() || !currentUser) return;
        // FIX: Changed authorId to author_id and added created_at to match Comment type
        const newCommentObj: Comment = {
            id: `comment-${Date.now()}`,
            author_id: currentUser.id,
            content: newComment,
            created_at: new Date().toISOString(),
        };
        handleUpdatePost({ ...post, comments: [...(post.comments || []), newCommentObj] });
        setNewComment('');
        setShowComments(true);
    };
    
    const reactionSummary = (post.reactions || []).reduce((acc, reaction) => {
        acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    if (displayMode === 'bubble') {
        return (
            <div className={`flex items-start gap-3 ${isOwnPost ? 'justify-end' : 'justify-start'}`}>
                {/* FIX: Changed profilePictureUrl to profile_picture_url and fullName to full_name */}
                {!isOwnPost && <img src={author.profile_picture_url} alt={author.full_name} className="w-10 h-10 rounded-full cursor-pointer" onClick={() => onNavigate('profile', author.id)}/>}
                <div className={`max-w-md px-4 py-2 rounded-2xl ${isOwnPost ? 'bg-purple-600 text-white rounded-br-none' : 'bg-white dark:bg-slate-700 rounded-bl-none'}`}>
                    {/* FIX: Changed fullName to full_name */}
                    {!isOwnPost && <p className="font-bold text-purple-400 text-sm">{author.full_name}</p>}
                    <p className="whitespace-pre-wrap">{post.content}</p>
                    <p className={`text-xs mt-1 opacity-70 ${isOwnPost ? 'text-right' : 'text-left'}`}>{post.timestamp}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-5 rounded-2xl shadow-lg shadow-cyan-400/20 bg-white border border-slate-200 dark:bg-slate-900/50 dark:border-slate-700/70">
            <div className="flex items-center gap-3">
                {/* FIX: Changed profilePictureUrl to profile_picture_url and fullName to full_name */}
                <img src={author.profile_picture_url} alt={author.full_name} className="w-12 h-12 rounded-full cursor-pointer" onClick={() => onNavigate('profile', author.id)} />
                <div>
                    {/* FIX: Changed fullName to full_name */}
                    <p className="font-bold text-slate-800 dark:text-slate-100 cursor-pointer" onClick={() => onNavigate('profile', author.id)}>{author.full_name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{post.timestamp}</p>
                </div>
            </div>
            <p className="my-4 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{post.content}</p>
            
            {/* Reactions and Comments Summary */}
            <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1">
                     {Object.entries(reactionSummary).map(([emoji, count]) => (
                        <span key={emoji} className="px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700">{emoji} {count}</span>
                    ))}
                </div>
                <span>{post.comments.length} comments</span>
            </div>

            {/* Actions */}
            <div className="flex justify-around my-2 py-1 border-t border-b border-slate-200 dark:border-slate-700">
                <div className="relative group">
                     <button className="action-btn">👍 React</button>
                     <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 flex gap-1 p-1 rounded-full bg-white dark:bg-slate-700 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                        {availableReactions.map(emoji => (
                            <button key={emoji} onClick={() => handleReaction(emoji)} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 text-xl">
                                {emoji}
                            </button>
                        ))}
                    </div>
                </div>
                <button onClick={() => setShowComments(!showComments)} className="action-btn">💬 Comment</button>
                <button className="action-btn">🔗 Share</button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="mt-4 space-y-3">
                    {post.comments.map(comment => {
                        // FIX: Changed authorId to author_id
                        const commentAuthor = users.find(u => u.id === comment.author_id);
                        return (
                            <div key={comment.id} className="flex items-start gap-2 text-sm">
                                {/* FIX: Changed profilePictureUrl to profile_picture_url */}
                                <img src={commentAuthor?.profile_picture_url} className="w-8 h-8 rounded-full" />
                                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 flex-grow">
                                    {/* FIX: Changed fullName to full_name and timestamp to created_at */}
                                    <p><strong className="font-semibold">{commentAuthor?.full_name}</strong> <span className="text-xs text-slate-500">{new Date(comment.created_at).toLocaleTimeString()}</span></p>
                                    <p>{comment.content}</p>
                                </div>
                            </div>
                        )
                    })}
                     <form onSubmit={handleAddComment} className="flex items-start gap-2 pt-2">
                        {/* FIX: Changed profilePictureUrl to profile_picture_url */}
                        <img src={currentUser?.profile_picture_url} className="w-8 h-8 rounded-full" />
                        <input 
                            type="text"
                            value={newComment}
                            onChange={e => setNewComment(e.target.value)}
                            placeholder="Write a comment..."
                            className="w-full text-sm px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                    </form>
                </div>
            )}
             <style>{`.action-btn { flex: 1; padding: 4px 8px; font-size: 0.8rem; font-weight: 600; border-radius: 6px; color: #475569; } .dark .action-btn { color: #9ca3af; } .action-btn:hover { background-color: #f1f5f9; } .dark .action-btn:hover { background-color: #334155; }`}</style>
        </div>
    );
};

export default PostCard;