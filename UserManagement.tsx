import React, { useState, useMemo } from 'react';
import { useAuth } from './contexts/AuthContext';
import { User } from './types';
import { useData } from './contexts/DataProvider';

const UserManagement: React.FC = () => {
    // FIX: Removed users, updateUser, deleteUser from useAuth and will use them from useData or props.
    // This component will need to be refactored to get these from props or a different context.
    // For now, let's assume they are mocked or will be passed down.
    const { users } = useData(); // This is a temporary fix. It's better to get this from props.
    const { currentUser } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');

    const handleRoleChange = (userId: string, newRole: User['role']) => {
        if (window.confirm(`Change role to ${newRole}?`)) {
            // In a real app, this would be a call to a secure backend function.
            alert(`Mock Action: Role for user ${userId} changed to ${newRole}.`);
        }
    };

    const handleStatusChange = (userId: string, newStatus: User['status']) => {
        if (window.confirm(`Change status to ${newStatus}?`)) {
            // In a real app, this would be a call to a secure backend function.
            alert(`Mock Action: Status for user ${userId} changed to ${newStatus}.`);
        }
    };

    const handleDelete = (userId: string) => {
        if (window.confirm('PERMANENTLY DELETE user? This cannot be undone.')) {
            // In a real app, this would be a call to a secure backend function.
            alert(`Mock Action: Deleted user ${userId}.`);
        }
    };

    const filteredUsers = useMemo(() => {
        return users.filter(user => 
            user.id !== currentUser?.id && (
            (user.full_name ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (user.email ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (user.username ?? '').toLowerCase().includes(searchTerm.toLowerCase())
        ));
    }, [users, searchTerm, currentUser]);

    const roles: User['role'][] = ['Student Founder', 'founder', 'Investor', 'Admin', 'Designer', 'AI Researcher', 'Mentor', 'Moderator', 'Investor Admin'];
    const statuses: User['status'][] = ['active', 'suspended', 'banned'];

    return (
        <div className="animate-fade-in">
            {/* Search and Filter */}
            <div className="mb-6">
                <input 
                    type="text"
                    placeholder="Search by name, email, or username..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-purple-500 transition-all"
                />
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-md">
                <
