import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, ArenaChallenge, ReelsContentInput, ComplianceInput, GrantsFinderInput, CompetitorFunnelInput, LandingPageRebuildInput, CustomerInterviewInput, Masterclass, Prize, Requirement, Opportunity, Community, PlatformUpdate, ToolRecommendation, AIConversationMessage, User, ArenaProject } from '../types';
import { SendIcon, MicrophoneIcon, StopIcon, GradientCopilotIcon } from './Icons';
import { GoogleGenAI, Chat, FunctionCall, Modality, LiveServerMessage, Blob } from "@google/genai";
import { useAuth } from '../contexts/AuthContext';
import { tools } from './aiTools';
import { useData } from '../contexts/DataProvider';

interface AIChatPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (view: View, contextId?: string) => void;
    onGenerateBlueprint: (idea: string) => void;
    onGeneratePitch: (inputs: any) => void;
    onGenerateLearningPath: (inputs: any) => void;
    onGenerateReelsContent: (inputs: ReelsContentInput) => void;
    onGenerateComplianceDocs: (inputs: ComplianceInput) => void;
    onGenerateGrants: (inputs: GrantsFinderInput) => void;
    onGenerateCompetitorFunnel: (inputs: CompetitorFunnelInput) => void;
    onGenerateLandingPage: (inputs: LandingPageRebuildInput) => void;
    onStartInterview: (inputs: CustomerInterviewInput) => void;
    onGenerateGrowthPlan: () => void;
    onMarkDayComplete: () => string;
    onOpenCommandBar: () => void;
    onLogout: () => void;
    onSearchPlatform: (query: string) => string;
    // Current view and data props
    activeView: View;
    arenaChallenges: ArenaChallenge[];
    masterclasses: Masterclass[];
    weeklyPrizes: Prize[];
    requirements: Requirement[];
    opportunities: Opportunity[];
    communities: Community[];
    platformUpdates: PlatformUpdate[];
    allLeapTools: ToolRecommendation[];
    users: User[];
    arenaProjects: ArenaProject[];
    // Context IDs
    activeChallengeId: string | null;
    viewingProfileId: string | null;
    activeCommunityId: string | null;
    activeMasterclassId: string | null;
    activeProjectId: string | null;
    activeOpportunityId: string | null;
    // Other context
    completedDays: number[];
    aiCopilotContext?: string | null;
}

type Message = {
    id: string;
    role: 'user' | 'model';
    parts: { text: string }[];
};

// --- Audio Utility Functions ---
function encode(bytes: Uint8Array) { let binary = ''; const len = bytes.byteLength; for (let i = 0; i < len; i++) { binary += String.fromCharCode(bytes[i]); } return btoa(binary); }
function decode(base64: string) { const binaryString = atob(base64); const len = binaryString.length; const bytes = new Uint8Array(len); for (let i = 0; i < len; i++) { bytes[i] = binaryString.charCodeAt(i); } return bytes;}
async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> { const dataInt16 = new Int16Array(data.buffer); const frameCount = dataInt16.length / numChannels; const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate); for (let channel = 0; channel < numChannels; channel++) { const channelData = buffer.getChannelData(channel); for (let i = 0; i < frameCount; i++) { channelData[i] = dataInt16[i * numChannels + channel] / 32768.0; } } return buffer;}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const AIChatPanel: React.FC<AIChatPanelProps> = (props) => {
    const { 
        isOpen, onClose, activeView, activeChallengeId, completedDays, onMarkDayComplete, onNavigate, 
        onGenerateBlueprint, onGeneratePitch, onGenerateLearningPath, onGenerateReelsContent, onGenerateComplianceDocs, 
        onGenerateGrants, onGenerateCompetitorFunnel, onGenerateLandingPage, onStartInterview, onGenerateGrowthPlan, 
        onOpenCommandBar, onLogout, onSearchPlatform,
        // New real-time data props
        arenaChallenges, masterclasses, weeklyPrizes, requirements, opportunities, communities, platformUpdates, allLeapTools,
        users, arenaProjects,
        // Context IDs
        viewingProfileId, activeCommunityId, activeMasterclassId, activeProjectId, activeOpportunityId,
        aiCopilotContext,
    } = props;
    
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const chatRef = useRef<Chat | null>(null);
    const { currentUser } = useAuth();
    const { createAiConversation, saveAiMessage } = useData();
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [conversationId, setConversationId] = useState<string | null>(null);
    
    // Live Conversation State
    type SessionState = 'idle' | 'connecting' | 'connected' | 'error';
    const [sessionState, setSessionState] = useState<SessionState>('idle');
    const [transcripts, setTranscripts] = useState<{ role: 'user' | 'model', text: string, id: string }[]>([]);
    const [currentTurn, setCurrentTurn] = useState({ user: '', model: '' });

    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const sourcesRef = useRef(new Set<AudioBufferSourceNode>());
    const nextStartTimeRef = useRef(0);
    const inputTranscriptionRef = useRef('');
    const outputTranscriptionRef = useRef('');

    const getMicButtonClass = (state: SessionState) => {
        switch (state) {
            case 'connecting':
                return 'bg-yellow-500 animate-pulse';
            case 'connected':
                // A more prominent pulse to indicate active recording
                return 'bg-red-500 animate-pulse ring-4 ring-red-500/30';
            case 'error':
                return 'bg-red-600'; // Static red for error
            case 'idle':
            default:
                return 'bg-purple-600 hover:bg-purple-700';
        }
    };

    const systemInstruction = useMemo(() => {
        const today = new Date().toDateString();
        let context = `You are "Leap CoPilot", an integrated AI assistant for the LEAP platform. Your role is to be a silent, efficient "do-engine", not a conversational chatbot. You have one job: understand the user's command and execute the correct function to accomplish the task. You can also answer questions about the platform using the real-time data provided.

**ABSOLUTE RULES:**
1.  **TOOL USE & DATA KNOWLEDGE:** You MUST accomplish every task by calling a function OR by answering based on the provided PLATFORM_DATA. You have no other capabilities.
2.  **NO DESCRIPTIONS OF ACTIONS:** You MUST NOT describe your internal actions. Do not say "I am calling a function," "I will search for...", or output the name of the tool you are using (e.g., \`Calling \`searchPlatform\`\`). Execute or answer silently.
3.  **NO CODE:** You are FORBIDDEN from writing or displaying any code (Python, JavaScript, etc.).
4.  **NO GENERAL KNOWLEDGE:** You CANNOT answer questions about topics outside the LEAP platform (e.g., "what is the capital of France?"). If asked, politely state that you can only help with platform-related tasks.

**RESPONSE PROTOCOL:**
-   **When calling a tool:** If you decide to call a tool, your text response part MUST be empty or a simple acknowledgment like "On it!". The system will show a generic loading message.
-   **When answering a question:** Formulate a helpful answer based on the PLATFORM_DATA. If relevant, suggest navigating to the appropriate page.
-   **After a tool is successful:** The system will provide the tool's result. Your final response to the user should be a simple, friendly confirmation based on that result.
    -   Example for navigation: "Done! Taking you to the challenges page now 🚀"
    -   Example for search with results: "Here's what I found for 'people in tech': [show results as buttons]"
-   **If a search finds no results:** Provide a helpful alternative.
    -   Example: "I couldn't find anyone matching that description. You can browse all our student builders in the Global Founders Network. \n[button: Explore Founders](navigate:explore)"

**USER & PLATFORM CONTEXT:**
-   User Name: ${currentUser?.full_name}
-   Startup Name: ${currentUser?.startup?.name || 'Not set'}
-   Current Page: "${activeView}"
-   CURRENT_DATE: "${today}"
`;
        if (activeView === 'profile' && viewingProfileId) {
            const user = users.find(u => u.id === viewingProfileId);
            if (user) context += `\n- The user is currently viewing the profile of: ${user.full_name} (${user.username}). You can answer questions about this user's skills, startup, projects, etc.`;
        } else if (activeView === 'publicProfile' && viewingProfileId) {
            const user = users.find(u => u.id === viewingProfileId);
            if (user) context += `\n- The user is currently viewing the public profile of: ${user.full_name} (${user.username}). You can answer questions about this user's skills and published projects.`;
        } else if (activeView === 'groupPage' && activeCommunityId) {
            const community = communities.find(c => c.id === activeCommunityId);
            if (community) context += `\n- The user is currently in the "${community.name}" community group.`;
        } else if (activeView === 'masterclassDetail' && activeMasterclassId) {
            const masterclass = masterclasses.find(mc => mc.id === activeMasterclassId);
            if (masterclass) context += `\n- The user is viewing the details for the masterclass "${masterclass.title}" by ${masterclass.speaker_name}.`;
        } else if (activeView === 'arenaProject' && activeProjectId) {
            const project = arenaProjects.find(p => p.id === activeProjectId);
            if (project) context += `\n- The user is viewing the project "${project.title}".`;
        } else if (activeView === 'opportunityPage' && activeOpportunityId) {
            const opportunity = opportunities.find(o => o.id === activeOpportunityId);
            if (opportunity) context += `\n- The user is viewing the opportunity: "${opportunity.title}".`;
        } else if (activeView === 'arenaChallenge' && activeChallengeId) {
            const challenge = arenaChallenges.find(c => c.id === activeChallengeId);
            if (challenge) {
                const currentDay = completedDays.length + 1;
                context += `\n- The user is in the "${challenge.title}" challenge on Day ${currentDay} of ${challenge.sprint_plan.length}.`;
            }
        }
        
        if (aiCopilotContext) {
            context += `
\n**ADMIN ANALYSIS CONTEXT:**
You are in an admin-only analysis mode, acting as an expert VC analyst. The following JSON data contains all startup profiles on the platform. Use this data to answer questions about startup performance (e.g., "Which startup has the highest MRR?", "Show me all EdTech startups in the MVP stage"), identify trends, and provide insights.

${aiCopilotContext}
`;
        }

        const platformData = {
            masterclasses: masterclasses.map(({ id, title, speaker_name, status, date_time }) => ({ id, topic: title, speakerName: speaker_name, status, dateTime: date_time })),
            challenges: arenaChallenges.map(({ id, title, brief }) => ({ id, title, brief: brief.slice(0, 100) + '...' })),
            communities: communities.map(({ id, name, description }) => ({ id, name, description: description.slice(0, 100) + '...' })),
            prizes: weeklyPrizes.map(({ rank, title }) => ({ rank, title })),
            tools: allLeapTools.map(({ name, description, view }) => ({ name, description, view })),
            opportunities: opportunities.map(({ id, title, category, description }) => ({ id, title, category, description: description.slice(0, 100) + '...' })),
            requirements: requirements.map(({ id, title, description, author_id }) => ({ id, title, description: description.slice(0, 100) + '...', authorId: author_id })),
            platformUpdates: platformUpdates.map(({ title, description, timestamp }) => ({ title, description, timestamp })),
        };
        
        context += `
**DATE-RELATED QUERIES:**
When asked about events 'this week', 'today', 'upcoming', etc., you MUST use the CURRENT_DATE as a reference. Compare it against the 'dateTime' fields (which are ISO 8601 strings) in the PLATFORM_DATA to determine which items are relevant.

**REAL-TIME PLATFORM DATA (Use this to answer questions):**
${JSON.stringify(platformData, null, 2)}
`;
        
        return context;
    }, [
        currentUser, activeView, completedDays, masterclasses, arenaChallenges, communities, weeklyPrizes, 
        allLeapTools, opportunities, requirements, platformUpdates, aiCopilotContext,
        users, viewingProfileId, activeCommunityId, activeMasterclassId, activeProjectId, arenaProjects, activeOpportunityId, activeChallengeId
    ]);
    
    const toolFunctionMap: { [key: string]: Function } = useMemo(() => ({
        navigate: (args: { view: View, contextId?: string }) => { onNavigate(args.view, args.contextId); return "Navigation successful."; },
        generateBlueprint: (args: { idea: string }) => { onGenerateBlueprint(args.idea); return "Blueprint generation started."; },
        generatePitch: () => { onGeneratePitch({}); return "Pitch generation started."; },
        generateLearningPath: () => {
            if (currentUser?.startup) {
                onGenerateLearningPath({ idea: currentUser.startup.one_liner, domain: currentUser.startup.domain });
                return "Learning path generation started.";
            }
            return "Please set up your startup profile first.";
        },
        generateReelsContent: (args: ReelsContentInput) => { onGenerateReelsContent(args); return "Reels content generation started."; },
        generateComplianceDocs: (args: ComplianceInput) => { onGenerateComplianceDocs(args); return "Compliance docs generation started."; },
        generateGrants: (args: GrantsFinderInput) => { onGenerateGrants(args); return "Grant recommendation started."; },
        generateCompetitorFunnel: (args: CompetitorFunnelInput) => { onGenerateCompetitorFunnel(args); return "Competitor analysis started."; },
        generateLandingPage: (args: LandingPageRebuildInput) => { onGenerateLandingPage(args); return "Landing page rebuild started."; },
        startInterview: (args: CustomerInterviewInput) => { onStartInterview(args); return "Customer interview simulation started."; },
        generateGrowthPlan: () => { onGenerateGrowthPlan(); return "Growth plan generation started."; },
        markDayComplete: () => onMarkDayComplete(),
        getWeeklyFeaturedChallenges: () => {
            const featuredChallenges = arenaChallenges.slice(0, 3);
            if (featuredChallenges.length === 0) {
                return "It looks like there are no featured challenges right now. Check back soon!";
            }
            const challengeTitles = featuredChallenges.map(c => `"${c.title}"`).join(', ');
            return `I found ${featuredChallenges.length} featured challenges for you: ${challengeTitles}. You can find more details on the Challenges page. Would you like me to take you there?`;
        },
        openCommandBar: () => { onOpenCommandBar(); return "Command bar opened."; },
        logout: () => { onLogout(); return "Logging out."; },
        searchPlatform: (args: { query: string }) => onSearchPlatform(args.query),
    }), [currentUser, onNavigate, onGenerateBlueprint, onGeneratePitch, onGenerateLearningPath, onGenerateReelsContent, onGenerateComplianceDocs, onGenerateGrants, onGenerateCompetitorFunnel, onGenerateLandingPage, onStartInterview, onGenerateGrowthPlan, onMarkDayComplete, onOpenCommandBar, onLogout, onSearchPlatform, arenaChallenges]);
    
    const renderMessageContent = (text: string) => {
        const buttonRegex = /\[button:\s*(.*?)\]\((.*?)\)/g;
        const parts: (string | React.ReactElement)[] = [];
        let lastIndex = 0;
        let match;

        while ((match = buttonRegex.exec(text)) !== null) {
            if (match.index > lastIndex) {
                parts.push(text.substring(lastIndex, match.index));
            }

            const buttonText = match[1].trim();
            const actionString = match[2].trim();
            const [action, view, contextId] = actionString.split(':');

            const handleAction = () => {
                if (action === 'navigate' && view) {
                    props.onNavigate(view as View, contextId);
                    props.onClose();
                }
            };

            parts.push(
                <button
                    key={match.index}
                    onClick={handleAction}
                    className="inline-block mt-2 px-3 py-1.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-900 transition-colors"
                >
                    {buttonText}
                </button>
            );

            lastIndex = buttonRegex.lastIndex;
        }

        if (lastIndex < text.length) {
            parts.push(text.substring(lastIndex));
        }

        return parts.map((part, i) =>
            typeof part === 'string' ? <span key={`text-${i}`}>{part}</span> : part
        );
    };

    // --- Live Session Logic ---
    const cleanupLiveSession = useCallback(() => {
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        if (scriptProcessorRef.current && inputAudioContextRef.current) {
            scriptProcessorRef.current.disconnect();
        }
        inputAudioContextRef.current?.close().catch(console.error);
        outputAudioContextRef.current?.close().catch(console.error);
        
        mediaStreamRef.current = null;
        scriptProcessorRef.current = null;
        inputAudioContextRef.current = null;
        outputAudioContextRef.current = null;
        sessionPromiseRef.current = null;
        
        setSessionState('idle');
        setTranscripts([]);
        setCurrentTurn({ user: '', model: '' });
        inputTranscriptionRef.current = '';
        outputTranscriptionRef.current = '';
        sourcesRef.current.clear();
        nextStartTimeRef.current = 0;
        setConversationId(null);
    }, []);

    const stopLiveSession = useCallback(async () => {
        if (!sessionPromiseRef.current) return;
        const session = await sessionPromiseRef.current;
        if (session) {
            session.close();
            // Cleanup is handled by the onclose callback
        }
    }, [cleanupLiveSession]);
    
    const startLiveSession = useCallback(async () => {
        if (sessionState !== 'idle') return;
        setSessionState('connecting');
        setTranscripts([]);

        const newConversationId = await createAiConversation(systemInstruction);
        if (!newConversationId) {
            console.error("Failed to create a conversation for the live session.");
            setSessionState('error');
            return;
        }
        setConversationId(newConversationId);
        
        function createBlob(data: Float32Array): Blob {
            const l = data.length; const int16 = new Int16Array(l);
            for (let i = 0; i < l; i++) { int16[i] = data[i] * 32768; }
            return { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
        }

        try {
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: systemInstruction,
                    tools: tools
                },
                callbacks: {
                    onopen: () => {
                        const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // Handle function calls
                        if (message.toolCall) {
                            for (const call of message.toolCall.functionCalls) {
                                const { name, args } = call;
                                const executor = toolFunctionMap[name];
                                let result = `Unknown function: ${name}`;
                                if (executor) {
                                    try { result = executor(args); } catch (e: any) { result = `Error: ${e.message}`; }
                                }
                                sessionPromiseRef.current?.then(session => {
                                    session.sendToolResponse({ functionResponses: { id: call.id, name: call.name, response: { result } } });
                                });
                            }
                        }

                        // Handle transcriptions
                        if (message.serverContent?.inputTranscription) {
                            inputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                            setCurrentTurn(prev => ({ ...prev, user: inputTranscriptionRef.current }));
                        }
                        if (message.serverContent?.outputTranscription) {
                            outputTranscriptionRef.current += message.serverContent.outputTranscription.text;
                            setCurrentTurn(prev => ({ ...prev, model: outputTranscriptionRef.current }));
                        }
                        if (message.serverContent?.turnComplete) {
                            const fullInput = inputTranscriptionRef.current;
                            const fullOutput = outputTranscriptionRef.current;
                            setTranscripts(prev => [...prev, 
                                ...(fullInput ? [{ role: 'user' as const, text: fullInput, id: `user-${Date.now()}` }] : []),
                                ...(fullOutput ? [{ role: 'model' as const, text: fullOutput, id: `model-${Date.now()}` }] : [])
                            ]);

                            // Save messages to DB
                            if (fullInput) saveAiMessage({ conversation_id: newConversationId, role: 'user', content: fullInput });
                            if (fullOutput) saveAiMessage({ conversation_id: newConversationId, role: 'model', content: fullOutput });

                            inputTranscriptionRef.current = '';
                            outputTranscriptionRef.current = '';
                            setCurrentTurn({ user: '', model: '' });
                        }
                        
                        // Handle audio output
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            const outputCtx = outputAudioContextRef.current;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                            const source = outputCtx.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputCtx.destination);
                            source.addEventListener('ended', () => sourcesRef.current.delete(source));
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }

                        if (message.serverContent?.interrupted) {
                            for (const source of sourcesRef.current.values()) {
                                source.stop();
                                sourcesRef.current.delete(source);
                            }
                            nextStartTimeRef.current = 0;
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Live session error', e);
                        setSessionState('error');
                        cleanupLiveSession();
                    },
                    onclose: (e: CloseEvent) => {
                        cleanupLiveSession();
                    },
                }
            });

            await sessionPromiseRef.current;
            setSessionState('connected');

        } catch (error) {
            console.error('Failed to start live session', error);
            setSessionState('error');
            cleanupLiveSession();
        }

    }, [ai, cleanupLiveSession, systemInstruction, toolFunctionMap, createAiConversation, saveAiMessage]);
    
    const handleToggleLiveSession = () => {
        if (sessionState === 'connected' || sessionState === 'connecting') {
            stopLiveSession();
        } else {
            startLiveSession();
        }
    };

    useEffect(() => {
        if (isOpen) {
            setIsLoading(false);
            setInput('');
            
            createAiConversation(systemInstruction).then(id => {
                if (id) setConversationId(id);
            });

            chatRef.current = ai.chats.create({
                model: 'gemini-2.5-flash',
                config: {
                    systemInstruction,
                    tools: tools
                },
            });
            setMessages([{
                id: `msg-init-${Date.now()}`,
                role: 'model',
                parts: [{ text: `Hey there 👋 I’m LeapAI — your personal startup co-pilot!\nClick the mic to talk or type a message.` }]
            }]);
        } else {
            if (sessionState !== 'idle') {
                stopLiveSession();
            }
            setConversationId(null); // Clear conversation ID on close
        }
        return () => {
            if (sessionState !== 'idle') {
                stopLiveSession();
            }
        };
    }, [isOpen, systemInstruction, stopLiveSession, createAiConversation]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, transcripts, currentTurn, isLoading]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading || !chatRef.current || !conversationId) return;

        const userInput = input;
        setMessages(prev => [...prev, { id: `msg-${Date.now()}`, role: 'user', parts: [{ text: userInput }] }]);
        await saveAiMessage({ conversation_id: conversationId, role: 'user', content: userInput });
        
        setInput('');
        setIsLoading(true);

        try {
            const stream = await chatRef.current.sendMessageStream({ message: userInput });

            let accumulatedText = '';
            const accumulatedFunctionCalls: FunctionCall[] = [];
            
            const modelMsgId = `msg-${Date.now()}`;
            setMessages(prev => [...prev, { id: modelMsgId, role: 'model', parts: [{ text: '' }] }]);

            for await (const chunk of stream) {
                if (chunk.text) {
                    accumulatedText += chunk.text;
                    setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, parts: [{ text: accumulatedText }] } : m));
                }
                if (chunk.functionCalls) {
                    accumulatedFunctionCalls.push(...chunk.functionCalls);
                }
            }
            
            await saveAiMessage({ conversation_id: conversationId, role: 'model', content: accumulatedText, function_calls: accumulatedFunctionCalls.length > 0 ? accumulatedFunctionCalls : undefined });

            if (accumulatedFunctionCalls.length > 0) {
                 if (!accumulatedText.trim()) {
                    setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, parts: [{ text: "On it! Performing the action... ⚙️" }] } : m));
                }
                
                const functionResponses = [];
                for (const call of accumulatedFunctionCalls) {
                    const { name, args } = call;
                    const executor = toolFunctionMap[name];
                    let resultMessage = `Unknown function: ${name}`;

                    if (executor) {
                        try {
                            resultMessage = executor(args);
                        } catch (error: any) {
                            resultMessage = `Error executing ${name}: ${error.message}`;
                        }
                    }
                    functionResponses.push({ name, response: { result: resultMessage }});
                }
                const functionResponseParts = functionResponses.map(fr => ({ functionResponse: fr }));

                await saveAiMessage({ conversation_id: conversationId, role: 'model', content: "Function results", function_responses: functionResponseParts });

                const finalStream = await chatRef.current.sendMessageStream({ message: functionResponseParts as any });
                
                let finalResponseText = '';
                const finalMsgId = `msg-${Date.now()}`;
                setMessages(prev => [...prev, { id: finalMsgId, role: 'model', parts: [{ text: '' }] }]);

                for await (const chunk of finalStream) {
                    finalResponseText += chunk.text;
                    setMessages(prev => prev.map(m => m.id === finalMsgId ? { ...m, parts: [{ text: finalResponseText }] } : m));
                }
                
                await saveAiMessage({ conversation_id: conversationId, role: 'model', content: finalResponseText });
                setTimeout(() => onClose(), 2000);
            }
        } catch (error) {
            console.error("Gemini Error:", error);
            const errorMessage = "Sorry, I encountered an error. Please try again.";
            setMessages(prev => [...prev, { id: `msg-err-${Date.now()}`, role: 'model', parts: [{ text: errorMessage }] }]);
            await saveAiMessage({ conversation_id: conversationId, role: 'model', content: `[ERROR] ${error}` });
        } finally {
            setIsLoading(false);
        }
    };
    
    if (!isOpen) return null;
    
    const isLive = sessionState === 'connected' || sessionState === 'connecting';

    return (
        <>
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden" onClick={onClose} />
            <div 
                className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 z-50 w-full md:w-[400px] h-full md:max-h-[600px] flex flex-col bg-slate-100/70 dark:bg-slate-900/75 backdrop-blur-xl rounded-none md:rounded-2xl shadow-2xl overflow-hidden animate-slide-up-mobile md:animate-zoom-in border border-slate-300 dark:border-slate-700"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-4 text-center border-b border-slate-200 dark:border-slate-800 flex justify-between items-center flex-shrink-0">
                    <div>
                        <h3 className="text-lg font-bold">LEAP AI CoPilot 🤖</h3>
                        <p className="text-xs text-slate-500">Your personal startup assistant</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-2xl leading-none">&times;</button>
                </div>

                <div className="flex-grow p-4 overflow-y-auto space-y-4">
                    {!isLive && messages.map((msg) => (
                        <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'model' && <GradientCopilotIcon className="w-6 h-6 mt-1 flex-shrink-0" />}
                            <div className={`relative max-w-md px-4 py-3 rounded-2xl group ${msg.role === 'user' ? 'bg-purple-600 text-white rounded-br-none' : 'bg-white dark:bg-slate-800 rounded-bl-none'}`}>
                                <div className="whitespace-pre-wrap">
                                    {msg.role === 'model' ? renderMessageContent(msg.parts[0].text) : msg.parts[0].text}
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLive && (
                        <>
                            {transcripts.map(t => (
                                <div key={t.id} className={`flex items-start gap-3 ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    {t.role === 'model' && <GradientCopilotIcon className="w-6 h-6 mt-1 flex-shrink-0" />}
                                    <div className={`relative max-w-md px-4 py-3 rounded-2xl whitespace-pre-wrap ${t.role === 'user' ? 'bg-purple-600 text-white rounded-br-none' : 'bg-white dark:bg-slate-800 rounded-bl-none'}`}>{t.text}</div>
                                </div>
                            ))}
                             {currentTurn.user && <div className="flex items-start gap-3 justify-end"><div className="relative max-w-md px-4 py-3 rounded-2xl whitespace-pre-wrap bg-purple-600/70 text-white/80 rounded-br-none">{currentTurn.user}</div></div>}
                             {currentTurn.model && <div className="flex items-start gap-3 justify-start"><GradientCopilotIcon className="w-6 h-6 mt-1 flex-shrink-0" /><div className="relative max-w-md px-4 py-3 rounded-2xl whitespace-pre-wrap bg-white/80 dark:bg-slate-800/80 rounded-bl-none">{currentTurn.model}</div></div>}
                        </>
                    )}
                    {isLoading && !isLive && (
                         <div className="flex items-start gap-3 justify-start">
                             <GradientCopilotIcon className="w-6 h-6 mt-1 flex-shrink-0" />
                              <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-700 rounded-bl-none">
                                 <div className="flex items-center gap-1.5">
                                     <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                     <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                     <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></span>
                                 </div>
                              </div>
                         </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
                
                <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex-shrink-0">
                     <form onSubmit={handleSend} className="flex items-center gap-2">
                        <div className="relative flex-grow">
                             <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={sessionState === 'connected' ? 'Live session active...' : "Ask Leap anything..."} className="w-full px-4 py-2 pr-12 rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-purple-500 focus:outline-none" disabled={isLive}/>
                             <button type="button" onClick={handleToggleLiveSession} className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center transition-colors duration-300 text-white ${getMicButtonClass(sessionState)}`}>
                                {sessionState === 'connected' ? <StopIcon className="w-5 h-5" /> : <MicrophoneIcon className="w-5 h-5" />}
                            </button>
                        </div>
                        <button type="submit" disabled={isLoading || !input.trim() || isLive} className="w-10 h-10 flex-shrink-0 rounded-full bg-purple-600 text-white flex items-center justify-center disabled:bg-slate-400 transition-transform hover:scale-105 active:scale-95">
                            <SendIcon className="w-5 h-5" />
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
};

export default AIChatPanel;
