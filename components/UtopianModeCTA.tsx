import React from 'react';
import { View } from '../types';

interface UtopianModeCTAProps {
    onNavigate: (view: View) => void;
}

const UtopianModeCTA: React.FC<UtopianModeCTAProps> = ({ onNavigate }) => {
    const continueOnAIStudio = () => {
        window.open("https://aistudio.google.com/", "_blank");
    };

    const redirectToCommunity = () => {
        onNavigate('hub');
    };

    const goHome = () => {
        onNavigate('home');
    };

    return (
        <div className="premium-card mt-10 text-center rounded-2xl p-6 text-white">
            <h3 className="text-2xl font-bold">🚀 What’s Next?</h3>
            <div className="flex flex-col sm:flex-row justify-center gap-4 mt-4">
                <button
                    onClick={continueOnAIStudio}
                    className="futuristic-button text-[15px] py-[10px] px-[18px] rounded-[10px] cursor-pointer text-white font-semibold"
                >
                    Continue Development on AI Studio
                </button>
                <button
                    onClick={redirectToCommunity}
                    className="text-[15px] py-[10px] px-[18px] rounded-[10px] cursor-pointer bg-[rgba(255,255,255,0.1)] border border-[rgba(255,255,255,0.2)] text-white hover:bg-white/20 transition font-semibold"
                >
                    Go to Community
                </button>
                <button
                    onClick={goHome}
                    className="text-[15px] py-[10px] px-[18px] rounded-[10px] cursor-pointer bg-transparent border border-[rgba(255,255,255,0.2)] text-[#bbb] hover:bg-white/10 transition font-semibold"
                >
                    Go to Home
                </button>
            </div>
        </div>
    );
};

export default UtopianModeCTA;