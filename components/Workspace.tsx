import React, { useState, useMemo, useRef, useEffect } from 'react';
import { TeamTask, WorkspaceActivity, TeamChatMessage, User } from '../types';
import TaskCard from './TaskCard';
import TaskDetailModal from './TaskDetailModal';
import { useData } from '../contexts/DataProvider';
import { useAuth } from '../contexts/AuthContext';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { SparklesIcon, BriefcaseIcon, ChatBubbleLeftRightIcon, ChartPieIcon, SendIcon, UsersIcon } from './Icons';


type TaskStatus = 'To Do' | 'In Progress' | 'Done';
type WorkspaceTab = 'Board' | 'Chat' | 'Analytics';

const MemberManagement: React.FC = () => {
    const { users, workspaceMembers, addWorkspaceMember, removeWorkspaceMember } = useData();
    const [search, setSearch] = useState('');

    const members = useMemo(() => workspaceMembers.map(m => users.find(u => u.id === m.user_id)).filter(Boolean) as User[], [workspaceMembers, users]);
    const memberIds = useMemo(() => members.map(m => m.id), [members]);

    const searchResults = useMemo(() => {
        if (!search) return [];
        return users.filter(u => 
            !memberIds.includes(u.id) && 
            u.full_name.toLowerCase().includes(search.toLowerCase())
        ).slice(0, 5);
    }, [search, users, memberIds]);

    const handleAdd = (userId: string) => {
        addWorkspaceMember(userId, 'Member');
        setSearch('');
    };

    return (
        <div>
             <div className="relative mb-3">
                <input 
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Add members by name..."
                    className="input-field text-xs"
                />
                {searchResults.length > 0 && (
                    <div className="absolute top-full left-0 w-full bg-slate-900 border border-slate-700 rounded-md mt-1 z-10">
                        {searchResults.map(user => (
                            <button key={user.id} onClick={() => handleAdd(user.id)} className="w-full text-left p-2 text-xs hover:bg-slate-700 flex items-center gap-2">
                                <img src={user.profile_picture_url} className="w-5 h-5 rounded-full" />
                                {user.full_name}
                            </button>
                        ))}
                    </div>
                )}
             </div>
             <div className="space-y-2">
                {members.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-1.5 bg-slate-700/50 rounded-md">
                        <div className="flex items-center gap-2">
                            <img src={member.profile_picture_url} className="w-6 h-6 rounded-full" />
                            <span className="text-sm font-semibold">{member.full_name}</span>
                        </div>
                        <button onClick={() => removeWorkspaceMember(member.id)} className="text-xs text-red-400 hover:underline px-2">Remove</button>
                    </div>
                ))}
            </div>
        </div>
    );
};


const Workspace: React.FC = () => {
    const { 
        teamTasks, saveTeamTask, deleteTeamTask, teamChatMessages, workspaceActivities, 
        sendTeamChatMessage, users 
    } = useData();
    const { currentUser } = useAuth();

    const [activeTab, setActiveTab] = useState<WorkspaceTab>('Board');
    const [selectedTask, setSelectedTask] = useState<Partial<TeamTask> | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
    const [quickAdd, setQuickAdd] = useState<{ [key in TaskStatus]?: string }>({});
    const [chatInput, setChatInput] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [teamChatMessages]);

    const columns = useMemo(() => {
        const grouped: Record<TaskStatus, TeamTask[]> = { 'To Do': [], 'In Progress': [], 'Done': [] };
        teamTasks.forEach(task => { if (grouped[task.status]) grouped[task.status].push(task); });
        return [
            { title: 'To Do', tasks: grouped['To Do'] },
            { title: 'In Progress', tasks: grouped['In Progress'] },
            { title: 'Done', tasks: grouped['Done'] },
        ];
    }, [teamTasks]);

    const handleOpenModal = (task: Partial<TeamTask> | null) => {
        setSelectedTask(task);
        setIsModalOpen(true);
    };

    const handleSave = (task: Partial<TeamTask>) => {
        saveTeamTask(task);
        setIsModalOpen(false);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
        e.preventDefault();
        setDragOverColumn(status);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
        e.preventDefault();
        const taskId = e.dataTransfer.getData("taskId");
        const task = teamTasks.find(t => t.id === taskId);
        if (task && task.status !== newStatus) {
            saveTeamTask({ ...task, status: newStatus });
        }
        setDragOverColumn(null);
    };

    const handleQuickAdd = (status: TaskStatus) => {
        const title = quickAdd[status];
        if (title && title.trim()) {
            saveTeamTask({ title: title.trim(), status, priority: 'Medium', description: '', assignee_id: currentUser?.id || '' });
            setQuickAdd(prev => ({...prev, [status]: ''}));
        }
    };

    const handleSendChatMessage = () => {
        if(chatInput.trim()){
            sendTeamChatMessage(chatInput.trim());
            setChatInput('');
        }
    }
    
    // Analytics Data
    const taskCompletionData = useMemo(() => {
        const last7Days = Array.from({ length: 7 }).map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - i);
            return d.toISOString().split('T')[0];
        }).reverse();

        const data = last7Days.map(date => ({
            date: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
            completed: teamTasks.filter(t => t.status === 'Done' && new Date(t.created_at).toISOString().split('T')[0] === date).length
        }));
        return data;
    }, [teamTasks]);
    
    const taskDistributionData = useMemo(() => columns.map(c => ({ name: c.title, value: c.tasks.length })), [columns]);
    const COLORS = ['#60a5fa', '#facc15', '#4ade80'];

    return (
        <div className="flex flex-col lg:flex-row gap-6">
            {isModalOpen && <TaskDetailModal task={selectedTask} onClose={() => setIsModalOpen(false)} onSave={handleSave} />}
            
            {/* Main Content */}
            <div className="flex-grow flex flex-col min-w-0">
                <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between mb-4 gap-4">
                    <div className="flex items-center border border-slate-700 rounded-lg p-1 bg-slate-900/50">
                        {(['Board', 'Chat', 'Analytics'] as WorkspaceTab[]).map(tab => (
                            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${activeTab === tab ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}>
                                {tab}
                            </button>
                        ))}
                    </div>
                    <button onClick={() => handleOpenModal(null)} className="px-4 py-2 text-sm font-semibold rounded-lg bg-purple-600 text-white hover:bg-purple-700 shadow-md w-full sm:w-auto">
                        + New Task
                    </button>
                </div>
                
                <div className="flex-grow min-h-0">
                    {activeTab === 'Board' && (
                         <div className="flex lg:grid lg:grid-cols-3 gap-6 h-full overflow-x-auto lg:overflow-x-visible pb-4">
                            {columns.map(column => (
                                <div 
                                    key={column.title} 
                                    onDragOver={(e) => handleDragOver(e, column.title as TaskStatus)}
                                    onDrop={(e) => handleDrop(e, column.title as TaskStatus)}
                                    onDragLeave={() => setDragOverColumn(null)}
                                    className={`w-80 lg:w-auto flex-shrink-0 glass-card p-4 rounded-xl flex flex-col transition-colors ${dragOverColumn === column.title ? 'bg-purple-500/10 border-purple-400' : ''}`}
                                >
                                    <h3 className="font-bold text-lg mb-4 text-slate-200">{column.title} ({column.tasks.length})</h3>
                                    <div className="flex-grow space-y-3 overflow-y-auto pr-2">
                                       {column.tasks.map(task => <TaskCard key={task.id} task={task} onClick={() => handleOpenModal(task)} />)}
                                    </div>
                                    <div className="mt-2 pt-2 border-t border-slate-700/50">
                                        <input 
                                            value={quickAdd[column.title as TaskStatus] || ''}
                                            onChange={e => setQuickAdd(prev => ({...prev, [column.title as TaskStatus]: e.target.value}))}
                                            onKeyDown={e => e.key === 'Enter' && handleQuickAdd(column.title as TaskStatus)}
                                            placeholder="+ Add new task..."
                                            className="w-full bg-transparent text-sm placeholder-slate-500 focus:outline-none"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'Chat' && (
                        <div className="glass-card h-full flex flex-col p-4">
                           <div className="flex-grow space-y-4 overflow-y-auto pr-2">
                               {teamChatMessages.map(msg => {
                                   const author = users.find(u => u.id === msg.author_id);
                                   const isCurrentUser = currentUser?.id === msg.author_id;
                                   return (
                                        <div key={msg.id} className={`flex items-start gap-3 ${isCurrentUser ? 'justify-end' : ''}`}>
                                            {!isCurrentUser && <img src={author?.profile_picture_url} className="w-8 h-8 rounded-full" />}
                                            <div className={`p-3 rounded-lg max-w-sm ${isCurrentUser ? 'bg-purple-600' : 'bg-slate-700'}`}>
                                                {!isCurrentUser && <p className="font-bold text-xs text-purple-300">{author?.full_name}</p>}
                                                <p className="text-sm">{msg.text}</p>
                                                <p className="text-xs text-slate-400 mt-1 text-right">{new Date(msg.created_at).toLocaleTimeString()}</p>
                                            </div>
                                        </div>
                                   );
                               })}
                               <div ref={chatEndRef} />
                           </div>
                           <div className="mt-4 flex items-center gap-2">
                               <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendChatMessage()} placeholder="Type a message..." className="input-field flex-grow" />
                               <button onClick={handleSendChatMessage} className="p-2 rounded-full bg-purple-600 text-white"><SendIcon className="w-5 h-5"/></button>
                           </div>
                        </div>
                    )}
                    
                    {activeTab === 'Analytics' && (
                        <div className="h-full overflow-y-auto">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="glass-card p-4">
                                    <h4 className="font-bold mb-4">Task Completion (Last 7 Days)</h4>
                                    <ResponsiveContainer width="100%" height={250}>
                                        <BarChart data={taskCompletionData}><XAxis dataKey="date" fontSize={12} stroke="#9ca3af"/><YAxis fontSize={12} stroke="#9ca3af"/><Tooltip contentStyle={{ backgroundColor: '#1e293b' }} /><Bar dataKey="completed" fill="#8b5cf6" /></BarChart>
                                    </ResponsiveContainer>
                                </div>
                                 <div className="glass-card p-4">
                                    <h4 className="font-bold mb-4">Task Distribution</h4>
                                    <ResponsiveContainer width="100%" height={250}>
                                        <PieChart>
                                            <Pie data={taskDistributionData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                                {taskDistributionData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                            </Pie>
                                            <Tooltip contentStyle={{ backgroundColor: '#1e293b' }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            
            {/* Activity Sidebar */}
            <aside className="w-full lg:w-80 flex-shrink-0 glass-card p-4 flex flex-col h-auto lg:h-[calc(100vh-8rem)]">
                <div className="space-y-4 overflow-y-auto flex-grow">
                    <div>
                        <h3 className="text-lg font-bold mb-4 flex-shrink-0">Recent Activity</h3>
                        <div className="space-y-4">
                            {workspaceActivities.slice(0, 5).map(act => {
                                const actor = users.find(u => u.id === act.actor_id);
                                return (
                                    <div key={act.id} className="flex items-start gap-3 text-xs">
                                        <img src={actor?.profile_picture_url} alt={actor?.full_name} className="w-6 h-6 rounded-full mt-0.5" />
                                        <div>
                                            <p className="text-slate-300">
                                                <span className="font-bold">{actor?.full_name}</span> {act.action} "{act.task_title}"
                                                {/* FIX: Check for object type and properties before rendering details */}
                                                {act.details && typeof act.details === 'object' && 'from' in act.details && 'to' in act.details && (
                                                    <span className="text-slate-400"> from '{String((act.details as any).from)}' to '{String((act.details as any).to)}'</span>
                                                )}
                                            </p>
                                            <p className="text-slate-500">{new Date(act.created_at).toLocaleString()}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <div className="pt-4 border-t border-slate-700/50">
                        <h3 className="text-lg font-bold mb-4 flex-shrink-0">Team Members</h3>
                        <MemberManagement />
                    </div>
                </div>
            </aside>
            <style>{`.input-field { width: 100%; padding: 0.5rem 0.75rem; border: 1px solid #475569; border-radius: 0.5rem; background-color: #1e293b; color: #f1f5f9; }`}</style>
        </div>
    );
};

export default Workspace;