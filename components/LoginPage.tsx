import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import TestimonialsSlider from './TestimonialsSlider';

interface LoginPageProps {
    onSwitchToSignup: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onSwitchToSignup }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        const { error } = await login(email, password);
        if (error) {
            setError(error.message || "Failed to log in. Please check your credentials.");
        }
        // On success, AuthProvider's onAuthStateChange handles it.
        setIsLoading(false);
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-md p-8 space-y-6 futuristic-card">
                <div className="text-center">
                    <h1 className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">Welcome Back</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-2">Log in to continue your journey on LEAP.</p>
                </div>

                {error && <p className="text-red-500 text-center bg-red-100 dark:bg-red-900/50 p-3 rounded-lg">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email Address</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full mt-1 px-3 py-2 futuristic-input rounded-md"
                        />
                    </div>
                    <div>
                        <label htmlFor="password"className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full mt-1 px-3 py-2 futuristic-input rounded-md"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center py-3 px-4 rounded-md shadow-sm text-sm font-medium text-white futuristic-button disabled:bg-slate-600"
                    >
                       {isLoading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
                <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                    Don't have an account?{' '}
                    <button onClick={onSwitchToSignup} className="font-medium text-teal-600 dark:text-teal-400 hover:text-teal-500 dark:hover:text-teal-300">
                        Sign up
                    </button>
                </p>
            </div>
            <div className="w-full max-w-5xl mt-8">
                <TestimonialsSlider />
            </div>
        </div>
    );
};

export default LoginPage;