import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface SignupPageProps {
    onSwitchToLogin: () => void;
}

const SignupPage: React.FC<SignupPageProps> = ({ onSwitchToLogin }) => {
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        full_name: '',
        password: '',
        institution: '',
        degree: '',
        education_level: 'Undergraduate',
        graduation_year: '',
        skills: '',
        interests: '',
        location: '',
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { signup } = useAuth();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        
        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        setIsLoading(true);

        const { password, email, ...profileData } = formData;
        
        // Add default values for fields not in the form to prevent NOT NULL violations
        const completeProfileData = {
            ...profileData,
            role: 'Student Founder' as const,
            is_admin: false,
            bio: `Aspiring builder from ${formData.institution || 'India'}. Excited to join the LEAP community!`,
            profile_picture_url: `https://api.dicebear.com/8.x/adventurer/svg?seed=${encodeURIComponent(formData.username || formData.full_name)}`
        };

        const { error } = await signup({
            email: email,
            password: password,
            options: {
                data: completeProfileData
            }
        });
        
        if (error) {
            setError(error.message || "An unknown error occurred during signup.");
        }
        // On success, the onAuthStateChange listener will handle the user state.
        setIsLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-lg p-8 space-y-6 futuristic-card">
                <div className="text-center">
                    <h1 className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">Create an Account</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-2">Join the next generation of builders.</p>
                </div>
                {error && <p className="text-red-500 text-center bg-red-100 dark:bg-red-900/50 p-3 rounded-lg">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="full_name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Full Name</label>
                        <input id="full_name" type="text" value={formData.full_name} onChange={handleChange} required className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                    </div>
                     <div>
                        <label htmlFor="username" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Username</label>
                        <input id="username" type="text" value={formData.username} onChange={handleChange} required className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email Address</label>
                        <input id="email" type="email" value={formData.email} onChange={handleChange} required className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="password"className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                        <input id="password" type="password" value={formData.password} onChange={handleChange} required className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                        <h3 className="text-lg font-semibold text-center text-slate-800 dark:text-slate-200 mb-4">Academic & Professional Details (Optional)</h3>
                        
                        <div className="space-y-4">
                             <div>
                                <label htmlFor="institution" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Institution</label>
                                <input id="institution" type="text" value={formData.institution} onChange={handleChange} className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label htmlFor="degree" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Degree</label>
                                    <input id="degree" type="text" value={formData.degree} onChange={handleChange} className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                                </div>
                                <div>
                                    <label htmlFor="education_level" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Education Level</label>
                                    <select id="education_level" value={formData.education_level} onChange={handleChange} required className="w-full mt-1 px-3 py-2 futuristic-input rounded-md h-[42px]">
                                        <option>Undergraduate</option>
                                        <option>Postgraduate</option>
                                        <option>High School</option>
                                        <option>PhD</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="graduation_year" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Graduation Year</label>
                                    <input id="graduation_year" type="text" value={formData.graduation_year} onChange={handleChange} className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                                </div>
                            </div>
                            
                            <div>
                                <label htmlFor="skills" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Skills (comma-separated)</label>
                                <input id="skills" type="text" value={formData.skills} onChange={handleChange} placeholder="e.g., React, Python, UI/UX" className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                            </div>
                            <div>
                                <label htmlFor="interests" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Interests (comma-separated)</label>
                                <input id="interests" type="text" value={formData.interests} onChange={handleChange} placeholder="e.g., EdTech, AI, Startups" className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                            </div>
                            <div>
                                <label htmlFor="location" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Location</label>
                                <input id="location" type="text" value={formData.location} onChange={handleChange} placeholder="e.g., Mumbai, India" className="w-full mt-1 px-3 py-2 futuristic-input rounded-md" />
                            </div>
                        </div>
                    </div>

                    <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 rounded-md shadow-sm text-sm font-medium text-white futuristic-button disabled:bg-slate-600">
                       {isLoading ? 'Creating account...' : 'Sign Up'}
                    </button>
                </form>
                <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                    Already have an account?{' '}
                    <button onClick={onSwitchToLogin} className="font-medium text-teal-600 dark:text-teal-400 hover:text-teal-500 dark:hover:text-teal-300">
                        Log in
                    </button>
                </p>
            </div>
        </div>
    );
};

export default SignupPage;