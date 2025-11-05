import React from 'react';
import { useData } from '../contexts/DataProvider';
import { promptLogsDB, activityFeedData } from '../mockDB';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { UsersIcon, PromptIcon, ActiveUserIcon, RecentUserIcon, TrendUpIcon, MapPinIcon } from './Icons';
import AdminDigest from './AdminDigest';
import { Post, Masterclass, ArenaProject, User } from '../types';

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; change?: string; }> = ({ title, value, icon, change }) => (
    <div className="glass-card p-5">
        <div className="flex items-center gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-white/10 text-slate-300">
                {icon}
            </div>
            <div>
                <p className="text-sm font-medium text-slate-400">{title}</p>
                <p className="text-2xl font-bold text-slate-100 mt-1">{value}</p>
            </div>
             {change && <span className={`ml-auto text-sm font-semibold ${change.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>{change}</span>}
        </div>
    </div>
);


const PlatformActivityFeed: React.FC = () => {
    const { users } = useData();
    const feed = activityFeedData.map(item => {
        const user = users.find(u => u.id === item.user_id);
        return { ...item, user };
    });

    return (
        <div className="glass-card p-5 h-full">
            <h3 className="font-semibold text-slate-100 mb-4">Platform Activity</h3>
            <div className="space-y-3">
                {feed.map(item => (
                    <div key={item.id} className="flex items-start gap-3 text-sm">
                        <img src={item.user?.profile_picture_url} className="w-8 h-8 rounded-full mt-0.5" />
                        <div>
                            <p className="text-slate-300">{item.text}</p>
                            <p className="text-xs text-slate-500">{item.timestamp}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};


interface DashboardOverviewProps {
    posts: Post[];
    masterclasses: Masterclass[];
    arenaProjects: ArenaProject[];
}

const DashboardOverview: React.FC<DashboardOverviewProps> = ({ posts, masterclasses, arenaProjects }) => {
    const { users } = useData();

    const totalUsers = users.length;
    const activeUsersThisWeek = Math.floor(totalUsers * 0.4);
    const totalPrompts = promptLogsDB.length;
    const newSignupsToday = Math.floor(Math.random() * 5);

    const userGrowthData = [
        { date: 'Jul 1', signups: 15 }, { date: 'Jul 5', signups: 22 }, { date: 'Jul 10', signups: 35 },
        { date: 'Jul 15', signups: 42 }, { date: 'Jul 20', signups: 55 }, { date: 'Jul 25', signups: 68 },
        { date: 'Jul 30', signups: 82 },
    ];
    
    const userLocationData = users.reduce((acc, user) => {
        const state = user.location?.split(',')[1]?.trim() || 'Unknown';
        acc[state] = (acc[state] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    const locationChartData = Object.entries(userLocationData).map(([name, value]) => ({ name, users: value })).sort((a,b) => b.users - a.users).slice(0, 5);


    const tickColor = '#94a3b8';

    return (
        <div className="animate-fade-in space-y-6">
            <AdminDigest posts={posts} masterclasses={masterclasses} arenaProjects={arenaProjects} />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Users" value={totalUsers} icon={<UsersIcon className="w-5 h-5"/>} change="+5%" />
                <StatCard title="Active Users (W)" value={activeUsersThisWeek} icon={<ActiveUserIcon className="w-5 h-5"/>} change="-2%" />
                <StatCard title="AI Prompts" value={totalPrompts} icon={<PromptIcon className="w-5 h-5"/>} change="+12%" />
                <StatCard title="New Signups (D)" value={newSignupsToday} icon={<RecentUserIcon className="w-5 h-5"/>} />
            </div>

            <div className="glass-card p-5">
                <h3 className="font-semibold text-slate-100 mb-4 flex items-center gap-2"><TrendUpIcon className="w-5 h-5 text-green-400" /> User Growth (Last 30 Days)</h3>
                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={userGrowthData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                            <XAxis dataKey="date" stroke={tickColor} fontSize={12} />
                            <YAxis stroke={tickColor} fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.5rem' }} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Line type="monotone" dataKey="signups" name="New Signups" stroke="#a78bfa" strokeWidth={2} dot={{ r: 4, fill: '#a78bfa' }} activeDot={{ r: 6 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                 <div className="lg:col-span-3 glass-card p-5">
                    <h3 className="font-semibold text-slate-100 mb-4 flex items-center gap-2"><MapPinIcon className="w-5 h-5 text-sky-400" /> Geographic Distribution (Top 5)</h3>
                    <div className="h-80">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={locationChartData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                                <XAxis type="number" stroke={tickColor} fontSize={12} />
                                <YAxis type="category" dataKey="name" stroke={tickColor} fontSize={12} width={80} />
                                <Tooltip cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }} contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.5rem' }} />
                                <Bar dataKey="users" fill="url(#colorUv)" radius={[0, 4, 4, 0]} />
                                <defs>
                                  <linearGradient id="colorUv" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                  </linearGradient>
                                </defs>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="lg:col-span-2 h-[400px]">
                    <PlatformActivityFeed />
                </div>
            </div>
        </div>
    );
};

export default DashboardOverview;