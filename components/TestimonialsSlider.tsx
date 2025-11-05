import React, { useState, useEffect } from 'react';
import { Testimonial } from '../types';
import { supabase } from '../supabaseClient';

const TestimonialsSlider: React.FC = () => {
    const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        const fetchTestimonials = async () => {
            const { data, error } = await supabase
                .from('testimonials')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching testimonials:', error);
            } else {
                setTestimonials(data || []);
            }
        };

        fetchTestimonials();

        const channel = supabase
            .channel('public:testimonials')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'testimonials' }, fetchTestimonials)
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    useEffect(() => {
        if (testimonials.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
        }, 5000); // Change testimonial every 5 seconds
        return () => clearInterval(interval);
    }, [testimonials]);

    if (testimonials.length === 0) {
        return null; // Don't render if there are no testimonials
    }

    const currentTestimonial = testimonials[currentIndex];

    return (
        <div className="relative w-full p-8 futuristic-card overflow-hidden">
            <div className="transition-opacity duration-500 ease-in-out">
                <blockquote className="text-center">
                    <p className="text-lg font-medium text-slate-800 dark:text-slate-100">
                        "{currentTestimonial.quote}"
                    </p>
                    <footer className="mt-4">
                        <div className="flex items-center justify-center gap-3">
                            <img className="h-10 w-10 rounded-full" src={currentTestimonial.avatar_url} alt={currentTestimonial.name} />
                            <div>
                                <div className="font-semibold text-slate-900 dark:text-slate-200">{currentTestimonial.name}</div>
                                <div className="text-slate-500 dark:text-slate-400 text-sm">{currentTestimonial.role}</div>
                            </div>
                        </div>
                    </footer>
                </blockquote>
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {testimonials.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrentIndex(index)}
                        className={`w-2 h-2 rounded-full transition-colors ${currentIndex === index ? 'bg-purple-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                    />
                ))}
            </div>
        </div>
    );
};

export default TestimonialsSlider;