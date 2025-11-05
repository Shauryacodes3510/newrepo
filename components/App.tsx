import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import confetti from "https://esm.sh/canvas-confetti@1.9.3";
import { ProjectPlan, PitchGeneratorResponse, LearningPath, CollaboratorProfile, ReelsContentInput, ReelsContentResponse, User, ComplianceInput, ComplianceResponse, View, GrantsFinderInput, GrantsFinderResponse, CompetitorFunnelInput, CompetitorFunnelResponse, LandingPageRebuildInput, LandingPageRebuildResponse, CustomerInterviewInput, InterviewState, InterviewStartApiResponse, InterviewEvaluationApiResponse, ApiResponse, Clarification, ArenaProject, Post, StudentGrowthDashboardResponse, StartupDataInput, Masterclass, InterviewStartResponse, InterviewEvaluation, Prize, ArenaChallenge, Reaction, LearningResource, Requirement, ChatMessage, Opportunity, Community, CommunityMember, PlatformUpdate, FloatingPromoConfig, AdvertisementConfig, MarqueeConfig, Testimonial, MasterclassApplicant, Notification } from './types';
import { generatePitchContent, generateLearningPath, generateProjectPlan, generateReelsContent, generateComplianceDocs, generateGrantsRecommendations, generateCompetitorAnalysis, generateLandingPageRebuild, refineLandingPageRebuild, startCustomerInterview, evaluateCustomerAnswer, generateGrowthInsights } from './services/geminiService';
import StudentBlueprint from './components/StudentBlueprint';
import CollabMatch from './components/CollabMatch';
import ChatWindow from './components/ChatWindow';
import AIStudioModal from './components/AIStudioModal';
import UtopianModeCTA from './components/UtopianModeCTA';
import PitchInputForm from './components/PitchInputForm';
import PitchDisplay from './components/PitchDisplay';
import LearningPathInputForm from './components/LearningPathInputForm';
import LearningPathDisplay from './components/LearningPathDisplay';
import LoadingSpinner from './components/LoadingSpinner';
import { useAuth } from './contexts/AuthContext';
import LoginPage from './components/LoginPage';
import SignupPage from './components/SignupPage';
import FeatureLauncher from './components/FeatureLauncher';
import ReelsInputForm from './components/ReelsInputForm';
import ReelsDisplay from './components/ReelsDisplay';
import Hub from './components/Hub';
import ProfilePage from './components/ProfilePage';
import ComplianceInputForm from './components/ComplianceInputForm';
import ComplianceDisplay from './components/ComplianceDisplay';
import ExploreUsersPage from './components/ExploreUsersPage';
import InterestSetupModal from './components/InterestSetupModal';
import StudentGrowthDashboard from './components/GrowthDashboard';
import AIExaminerPage from './components/AIExaminerPage';
import StartupSetupModal from './components/StartupSetupModal';
import AdminPanel from './components/AdminPanel';
import GrantsFinderInputForm from './components/GrantsFinderInputForm';
import GrantsFinderDisplay from './components/GrantsFinderDisplay';
import CompetitorInputForm from './components/CompetitorInputForm';
import CompetitorDisplay from './components/CompetitorDisplay';
import LandingPageRebuildInputForm from './components/LandingPageRebuildInputForm';
import LandingPageRebuildDisplay from './components/LandingPageRebuildDisplay';
import CustomerInterviewInputForm from './components/CustomerInterviewInputForm';
import CustomerInterviewSimulator from './components/CustomerInterviewSimulator';
import CommandBar from './components/CommandBar';
import StartupSprintPage from './components/StartupSprintPage';
import LeaderboardPage from './components/LeaderboardPage';
import LearnPage from './components/LearnPage';
import GlobalHeader from './components/GlobalHeader';
import ArenaPage from './components/ArenaPage';
import ArenaChallengePage from './components/ArenaChallengePage';
import ArenaCreatePage from './components/ArenaCreatePage';
import PortfoliosPage from './components/PortfoliosPage';
import PublicProfilePage from './components/PublicProfilePage';
import CompletionModal from './components/CompletionModal';
import MasterclassApplyModal from './components/MasterclassApplyModal';
import GroupPage from './components/GroupPage';
import ConversationAIModal from './components/AIChatPanel';
import PostRequirementModal from './components/PostRequirementModal';
import ChatListPanel from './components/ChatListPanel';
import OpportunitiesPage from './components/OpportunitiesPage';
import ArenaProjectPage from './components/ArenaProjectPage';
import CollaboratorProfileModal from './components/CollaboratorProfileModal';
import MiniProfileModal from './components/MiniProfileModal';
import { GoogleGenAI, Chat } from "@google/genai";
import FloatingCopilotButton from './components/FloatingCopilotButton';
import FloatingPromo from './components/FloatingPromo';
import MasterclassDetailPage from './components/MasterclassDetailPage';
import { useData } from './contexts/DataProvider';
import OpportunityDetailModal from './components/OpportunityDetailModal';
import { allLeapTools } from './mockDB'; // Kept for AI context, not for data

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });


// Type guards
function isProjectPlan(response: ApiResponse): response is ProjectPlan {
  const p = response as ProjectPlan;
  return (
    typeof p === 'object' && p !== null &&
    typeof p.problemUnderstanding === 'object' && p.problemUnderstanding !== null &&
    typeof p.solution === 'object' && p.solution !== null && Array.isArray(p.solution.features) &&
    typeof p.mvpFlowchart === 'string' &&
    typeof p.studentBlueprint === 'object' && p.studentBlueprint !== null &&
    typeof p.techStack === 'object' && p.techStack !== null && Array.isArray(p.techStack.recommendations) &&
    Array.isArray(p.collaboratorMatches)
  );
}
function isClarification(response: ApiResponse): response is Clarification {
  return (response as Clarification).clarificationNeeded !== undefined;
}
function isInterviewStartResponse(response: InterviewStartApiResponse): response is InterviewStartResponse {
    return (response as InterviewStartResponse).persona !== undefined;
}
function isInterviewEvaluationResponse(response: InterviewEvaluationApiResponse): response is InterviewEvaluation {
    return (response as InterviewEvaluation).feedback !== undefined;
}

type AuthView = 'login' | 'signup';

const FeatureDisabled = () => (
    <div className="text-center py-16">
        <h2 className="text-2xl font-bold">Feature Disabled</h2>
        <p className="mt-2 text-slate-500">This feature is currently disabled by an administrator.</p>
    </div>
);

const AccessDenied: React.FC<{ message: string }> = ({ message }) => (
    <div className="text-center py-16">
        <h2 className="text-2xl font-bold text-red-500">Access Denied</h2>
        <p className="mt-2 text-slate-500">{message}</p>
    </div>
);

const defaultAdvertisementConfig: AdvertisementConfig = {
    enabled: true,
    interval: 8, // seconds
    ads: [
        {
            id: 'ad-1-default',
            image: 'https://images.placeholders.dev/?width=1200&height=300&text=Build+Your+First+MVP+in+7+Days&bgColor=%238B5CF6&textColor=%23FFFFFF',
            link: '#'
        },
        {
            id: 'ad-2-default',
            image: 'https://images.placeholders.dev/?width=1200&height=300&text=Join+a+Live+Masterclass+with+Industry+Experts&bgColor=%2310B981&textColor=%23FFFFFF',
            link: '#'
        }
    ],
    campaignName: 'Default Campaign 2024',
    budget: 10000,
    startDate: new Date().toISOString().split('T')[0],
    isActive: true,
};


const App: React.FC = () => {
  const { currentUser, session, updateCurrentUser, logout, sendNotification } = useAuth();
  const { 
      masterclasses, communities, posts, arenaProjects, prizes, arenaChallenges,
      learningResources, requirements, opportunities, platformUpdates, testimonials, users, notifications,
      saveMasterclass, deleteMasterclass, applyToMasterclass, updateMasterclassApplicants,
      saveCommunity, deleteCommunity, joinCommunity, leaveCommunity, updateCommunityMembers, addPost, updatePost,
      upvoteProject, publishArenaProject, saveOpportunity, deleteOpportunity,
      updateRequirements, savePlatformUpdate, deletePlatformUpdate, saveTestimonial, deleteTestimonial,
      promoConfig, uiConfig, marqueeConfig, saveMarqueeConfig, addRequirement, markNotificationsAsRead,
      saveLearningResource, deleteLearningResource, saveBulkLearningResources, updateArenaProjectStatus, deleteArenaProject
  } = useData();

  const [authView, setAuthView] = useState<AuthView>('login');
  
  // State for all tools
  const [activeView, setActiveView] = useState<View>('home');
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [activeCommunityId, setActiveCommunityId] = useState<string | null>(null);
  const [activeMasterclassId, setActiveMasterclassId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInterestModalOpen, setIsInterestModalOpen] = useState(false);
  const [isStartupSetupModalOpen, setIsStartupSetupModalOpen] = useState(false);
  const [isCommandBarOpen, setIsCommandBarOpen] = useState(false);
  const [selectedMasterclass, setSelectedMasterclass] = useState<Masterclass | null>(null);
  const [isConversationAIOpen, setIsConversationAIOpen] = useState(false);
  const [aiCopilotContext, setAiCopilotContext] = useState<string | null>(null);
  const [isPostRequirementModalOpen, setIsPostRequirementModalOpen] = useState(false);
  const [viewingCollaborator, setViewingCollaborator] = useState<CollaboratorProfile | null>(null);
  const [acceptedRequirementAuthor, setAcceptedRequirementAuthor] = useState<User | null>(null);

  
  // === Floating Promo State ===
  const [isPromoVisible, setIsPromoVisible] = useState(false);

  // === Advertisement Banner State ===
  const [advertisementConfig, setAdvertisementConfig] = useState<AdvertisementConfig | null>(null);

  // === Project Builder State ===
  const [idea, setIdea] = useState<string>('');
  const [projectPlan, setProjectPlan] = useState<ProjectPlan | null>(null);
  const [isProjectLoading, setIsProjectLoading] = useState<boolean>(false);
  const [projectGenerated, setProjectGenerated] = useState<boolean>(false);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState<boolean>(false);

  // === Chat State ===
  const [chatHistories, setChatHistories] = useState<{ [otherUserId: string]: { messages: ChatMessage[], unreadCount: number, partner: User | CollaboratorProfile, isTyping?: boolean } }>({});
  const [activeChatInfo, setActiveChatInfo] = useState<User | CollaboratorProfile | null>(null);
  const [isChatListOpen, setIsChatListOpen] = useState(false);
  const totalUnreadCount = useMemo(() => Object.values(chatHistories).reduce((sum: number, chat: { unreadCount: number }) => sum + chat.unreadCount, 0), [chatHistories]);
  
  // === Pitch Generator State ===
  const [pitchContent, setPitchContent] = useState<PitchGeneratorResponse | null>(null);
  const [isPitchLoading, setIsPitchLoading] = useState<boolean>(false);

  // === Learning Path State ===
  const [learningPathContent, setLearningPathContent] = useState<LearningPath | null>(null);
  const [isLearningPathLoading, setIsLearningPathLoading] = useState<boolean>(false);

  // === Reels-to-Riches AI State ===
  const [reelsContent, setReelsContent] = useState<ReelsContentResponse | null>(null);
  const [isReelsLoading, setIsReelsLoading] = useState<boolean>(false);

  // === Startup Compliance AI State ===
  const [complianceContent, setComplianceContent] = useState<ComplianceResponse | null>(null);
  const [isComplianceLoading, setIsComplianceLoading] = useState<boolean>(false);
  
  // === Growth Dashboard State ===
  const [growthData, setGrowthData] = useState<StudentGrowthDashboardResponse | null>(null);
  const [isGrowthLoading, setIsGrowthLoading] = useState<boolean>(false);

  // === Grants & Funding Finder State ===
  const [grantsContent, setGrantsContent] = useState<GrantsFinderResponse | null>(null);
  const [isGrantsLoading, setIsGrantsLoading] = useState<boolean>(false);

  // === Competitor Funnel AI State ===
  const [competitorData, setCompetitorData] = useState<CompetitorFunnelResponse | null>(null);
  const [isCompetitorLoading, setIsCompetitorLoading] = useState<boolean>(false);

  // === Landing Page Rebuild AI State ===
  const [rebuildContent, setRebuildContent] = useState<LandingPageRebuildResponse | null>(null);
  const [isRebuildingLoading, setIsRebuildingLoading] = useState<boolean>(false);
  const [isRefiningLoading, setIsRefiningLoading] = useState<boolean>(false);
  const [latestRebuildInput, setLatestRebuildInput] = useState<LandingPageRebuildInput | null>(null);

  // === Customer Interview Simulator State ===
  const [interviewState, setInterviewState] = useState<InterviewState | null>(null);
  
  // === Challenge State ===
  const [completedDays, setCompletedDays] = useState<number[]>([]);
  
  const hasSetInitialView = useRef(false);

    // Load Ad config from localStorage on mount (Promo & Marquee are handled by DataProvider)
    useEffect(() => {
        const loadAdConfig = () => {
            try {
                const storedAdConfig = localStorage.getItem('leapAdvertisementConfig');
                if (storedAdConfig) {
                    setAdvertisementConfig(JSON.parse(storedAdConfig));
                } else {
                    setAdvertisementConfig(defaultAdvertisementConfig);
                }
            } catch (e) {
                console.error("Failed to load ad config", e);
            }
        };
        loadAdConfig();
    }, []);

    // Logic to show promo modal from DataProvider config
    useEffect(() => {
        if (currentUser && !currentUser.is_admin && activeView === 'home' && promoConfig && !sessionStorage.getItem('promoDismissed')) {
            const timer = setTimeout(() => {
                setIsPromoVisible(true);
            }, 1500); // Delay to let the page load
            return () => clearTimeout(timer);
        }
    }, [activeView, promoConfig, currentUser]);
  
  // Listener for real-time updates from Admin Panel (for data not managed in App state)
  useEffect(() => {
      const handleStorageUpdate = (e: Event) => {
          const key = (e as CustomEvent).detail?.key;
          updateStateFromStorage(key);
      };
      
      const handleNativeStorage = (e: StorageEvent) => {
          updateStateFromStorage(e.key);
      };

      const updateStateFromStorage = (key: string | null) => {
          if (!key) return;
          try {
                if (key === 'leapAdvertisementConfig') {
                    const stored = localStorage.getItem('leapAdvertisementConfig');
                    if (stored) setAdvertisementConfig(JSON.parse(stored));
                }
          } catch (err) {
              console.error("Failed to update state from localStorage", err);
          }
      };

      window.addEventListener('storage-update', handleStorageUpdate);
      window.addEventListener('storage', handleNativeStorage);
      return () => {
        window.removeEventListener('storage-update', handleStorageUpdate);
        window.removeEventListener('storage', handleNativeStorage);
      };
  }, []);

  // Set initial view on load, and handle user logging out.
  useEffect(() => {
    if (!currentUser) {
      setActiveView('home');
      hasSetInitialView.current = false;
      return;
    }

    if (!hasSetInitialView.current) {
      setActiveView(currentUser.is_admin ? 'admin' : 'home');
      hasSetInitialView.current = true;

      if (!currentUser.interests || currentUser.interests.trim() === '') {
        setIsInterestModalOpen(true);
      }
      if (!currentUser.is_admin && (!currentUser.startup || Object.keys(currentUser.startup).length === 0)) {
        setIsStartupSetupModalOpen(true);
      }
    }
  }, [currentUser]);


  // Command Bar listener
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
                event.preventDefault();
                setIsCommandBarOpen(prev => !prev);
            }
             if (event.key === 'Escape') {
                setIsCommandBarOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleNavigate = (view: View, contextId?: string) => {
    if (view !== activeView) {
      setProjectPlan(null); setPitchContent(null); setLearningPathContent(null);
      setReelsContent(null); setComplianceContent(null);
      setGrantsContent(null); setCompetitorData(null); setRebuildContent(null);
      setInterviewState(null); setGrowthData(null);
      setCompletedDays([]);
    }
    
    if (view === 'arenaChallenge') { setActiveChallengeId(contextId || null); } 
    else if (view === 'publicProfile' || view === 'profile') { setViewingProfileId(contextId || null); } 
    else if (view === 'groupPage') { setActiveCommunityId(contextId || null); }
    else if (view === 'arenaProject') { setActiveProjectId(contextId || null); }
    else if (view === 'masterclassDetail') { setActiveMasterclassId(contextId || null); }
    else { setActiveChallengeId(null); setViewingProfileId(null); setActiveCommunityId(null); setActiveProjectId(null); setActiveMasterclassId(null); }
    
    setActiveView(view);
    setProjectGenerated(false);
    setError(null);
  };
  
  // === AI CoPilot Search Function ===
    const handleSearchPlatform = (query: string): string => {
        const q = query.toLowerCase();
        
        const toolResults = allLeapTools
            .filter(t => t.name.toLowerCase().includes(q))
            .map(t => ({ type: 'Tool', name: t.name, view: t.view }));
        
        const userResults = users
            .filter(u => (u.full_name ?? '').toLowerCase().includes(q) || (u.username ?? '').toLowerCase().includes(q))
            .map(u => ({ type: 'User', name: u.full_name, view: 'profile' as View, id: u.id }));

        const startupResults = users
            .filter(u => u.startup && (u.startup.name ?? '').toLowerCase().includes(q))
            .map(u => ({ type: 'Startup', name: u.startup!.name, view: 'profile' as View, id: u.id }));
        
        const results = [...toolResults, ...userResults, ...startupResults];

        if (results.length === 0) {
            return "No results found matching your query.";
        }

        return JSON.stringify(results);
    };

  const handleDayCompletion = () => {
    if (!activeChallengeId) return "No active challenge.";
    const challenge = arenaChallenges.find(c => c.id === activeChallengeId);
    if (!challenge) return "Challenge not found.";
    const dayToComplete = completedDays.length + 1;
    if (dayToComplete > challenge.sprint_plan.length) return "Challenge already completed!";
    
    setCompletedDays(prev => [...prev, dayToComplete]);
    if (dayToComplete === challenge.sprint_plan.length) {
        setIsPublishModalOpen(true);
    }
    return `Marked Day ${dayToComplete} as complete! Great job!`;
  };

  const handlePublishProject = (details: { title: string, oneLiner: string, challengeId?: string, dailySubmissions?: any }) => {
    if (!currentUser) return;
    const newProject: Omit<ArenaProject, 'id' | 'created_at'> = {
        challenge_id: details.challengeId,
        title: details.title,
        one_liner: details.oneLiner,
        problem: 'User-defined problem',
        persona_description: 'User-defined persona',
        features: [],
        stack: [],
        learnings: 'Completed a LEAP challenge!',
        status: 'published',
        upvotes: 0,
        author_id: currentUser.id,
        cover_image_url: `https://images.placeholders.dev/?width=400&height=200&text=${encodeURIComponent(details.title)}&bgColor=%238B5CF6&textColor=%23FFFFFF`,
        daily_submissions: details.dailySubmissions,
    };
    publishArenaProject(newProject);
  };
    
  const handleStartChat = (partner: User | CollaboratorProfile) => {
    if (chatHistories[partner.id]) {
      setActiveChatInfo(partner);
    } else {
      const newHistory = {
        messages: 'icebreaker' in partner && partner.icebreaker ? [{ id: `msg-${Date.now()}`, sender: 'collaborator' as const, text: partner.icebreaker, sender_id: partner.id, timestamp: 'Just now' }] : [],
        unreadCount: 0,
        partner: partner,
      };
      setChatHistories(prev => ({ ...prev, [partner.id]: newHistory }));
      setActiveChatInfo(partner);
    }
    setIsChatListOpen(false);
  };

    const handleSendMessage = (receiverId: string, text: string) => {
        if (!currentUser) return;

        const newMessage: ChatMessage = {
            id: `msg-${Date.now()}`,
            sender_id: currentUser.id,
            text,
            sender: 'user',
            timestamp: 'Just now',
        };

        const updatedHistory = {
            ...chatHistories[receiverId],
            messages: [...chatHistories[receiverId].messages, newMessage],
        };

        setChatHistories(prev => ({ ...prev, [receiverId]: updatedHistory }));

        // Simulate a reply
        setTimeout(() => {
            const partner = chatHistories[receiverId].partner;
             setChatHistories(prev => ({
                ...prev,
                [receiverId]: {
                    ...prev[receiverId],
                    isTyping: true,
                }
            }));
            setTimeout(() => {
                const replyMessage: ChatMessage = {
                    id: `msg-reply-${Date.now()}`,
                    sender_id: partner.id,
                    text: `This is an automated reply to "${text}". Actual chat functionality is not implemented.`,
                    sender: 'collaborator',
                    timestamp: 'Just now',
                };
                 setChatHistories(prev => ({
                    ...prev,
                    [receiverId]: {
                        ...prev[receiverId],
                        messages: [...prev[receiverId].messages, replyMessage],
                        isTyping: false,
                    }
                }));
            }, 1500 + Math.random() * 1000);
        }, 500);
    };

    const handleGenerateBlueprint = async (idea: string) => {
        setIsProjectLoading(true);
        setError(null);
        try {
            const response = await generateProjectPlan(idea);
            if (isProjectPlan(response)) {
                setProjectPlan(response);
                setProjectGenerated(true);
            } else if (isClarification(response)) {
                setError(response.clarificationNeeded);
            }
        } catch (e: any) {
            setError(e.message);
        }
        setIsProjectLoading(false);
    };
    
    const handleGeneratePitch = async () => {
        if (!currentUser?.startup) {
            setError("Please set up your startup profile first.");
            return;
        }
        setIsPitchLoading(true); setError(null);
        try {
            const response = await generatePitchContent(currentUser.startup);
            if ('nameSuggestions' in response) setPitchContent(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch(e: any) { setError(e.message) }
        setIsPitchLoading(false);
    }

    const handleGenerateLearningPath = async (inputs: { idea: string, domain: string }) => {
        setIsLearningPathLoading(true); setError(null);
        try {
            const response = await generateLearningPath(inputs.idea, inputs.domain);
            if ('youtubePlaylist' in response) setLearningPathContent(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch(e: any) { setError(e.message) }
        setIsLearningPathLoading(false);
    }

    const handleGenerateReels = async (inputs: ReelsContentInput) => {
        setIsReelsLoading(true); setError(null);
        try {
            const response = await generateReelsContent(inputs);
            if (Array.isArray(response)) setReelsContent(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch(e: any) { setError(e.message) }
        setIsReelsLoading(false);
    };
    
     const handleGenerateCompliance = async (inputs: ComplianceInput) => {
        setIsComplianceLoading(true); setError(null);
        try {
            const response = await generateComplianceDocs(inputs);
            if ('registrationGuide' in response) setComplianceContent(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch(e: any) { setError(e.message) }
        setIsComplianceLoading(false);
    };
    
    const handleGenerateGrowth = async () => {
        if (!currentUser?.startup?.metrics) {
            setError("Please fill in your startup's metrics in your profile to generate a growth plan.");
            return;
        }
        setIsGrowthLoading(true); setError(null);
        try {
            const response = await generateGrowthInsights(currentUser.startup as StartupDataInput);
            if ('weeklyTarget' in response) setGrowthData(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch(e: any) { setError(e.message) }
        setIsGrowthLoading(false);
    };
    
    const handleGenerateGrants = async (inputs: GrantsFinderInput) => {
        setIsGrantsLoading(true); setError(null);
        try {
            const response = await generateGrantsRecommendations(inputs);
            if ('recommendedFundingOptions' in response) setGrantsContent(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch (e: any) { setError(e.message) }
        setIsGrantsLoading(false);
    };

    const handleGenerateCompetitorFunnel = async (inputs: CompetitorFunnelInput) => {
        setIsCompetitorLoading(true); setError(null);
        try {
            const response = await generateCompetitorAnalysis(inputs);
            if ('competitorName' in response) setCompetitorData(response);
            else setError((response as Clarification).clarificationNeeded);
        } catch (e: any) { setError(e.message) }
        setIsCompetitorLoading(false);
    };

     const handleGenerateLandingPage = async (inputs: LandingPageRebuildInput) => {
        setIsRebuildingLoading(true); setError(null);
        try {
            const response = await generateLandingPageRebuild(inputs);
            if ('fullHtml' in response) {
                setRebuildContent(response);
                setLatestRebuildInput(inputs);
            } else { setError((response as Clarification).clarificationNeeded); }
        } catch (e: any) { setError(e.message); }
        setIsRebuildingLoading(false);
    };
    
    const handleRefineLandingPage = async (refinementRequest: string) => {
        if (!rebuildContent || !latestRebuildInput) return;
        setIsRefiningLoading(true); setError(null);
        try {
            const response = await refineLandingPageRebuild({
                originalHtml: rebuildContent.fullHtml,
                refinementRequest,
                startupName: latestRebuildInput.startupName,
                primaryGoal: latestRebuildInput.primaryGoal,
            });
            if ('fullHtml' in response) {
                setRebuildContent(response);
            } else { setError((response as Clarification).clarificationNeeded); }
        } catch (e: any) { setError(e.message); }
        setIsRefiningLoading(false);
    };
    
    const handleStartInterview = async (inputs: CustomerInterviewInput) => {
        setInterviewState({ status: 'generating_persona', persona: null, questions: [], currentQuestionIndex: 0, history: [], finalScore: 0, error: null, mode: inputs.mode });
        try {
            const response = await startCustomerInterview(inputs);
            if (isInterviewStartResponse(response)) {
                setInterviewState(prev => ({ ...prev!, status: 'asking_question', persona: response.persona, questions: response.questions }));
            } else {
                setInterviewState(prev => ({ ...prev!, status: 'error', error: (response as Clarification).clarificationNeeded }));
            }
        } catch (e: any) {
            setInterviewState(prev => ({ ...prev!, status: 'error', error: e.message }));
        }
    };
    
     const handleInterviewAnswer = async (answer: string) => {
        if (!interviewState || interviewState.status !== 'asking_question') return;
        setInterviewState(prev => ({ ...prev!, status: 'evaluating_answer' }));
        try {
            const response = await evaluateCustomerAnswer(
                interviewState.questions[interviewState.currentQuestionIndex],
                answer,
                interviewState.persona!.name,
                interviewState.persona!.attitude
            );
            if (isInterviewEvaluationResponse(response)) {
                const newHistory = [...interviewState.history, { question: interviewState.questions[interviewState.currentQuestionIndex], answer, evaluation: response }];
                const nextIndex = interviewState.currentQuestionIndex + 1;
                if (nextIndex >= interviewState.questions.length) {
                    const finalScore = newHistory.reduce((sum, item) => sum + item.evaluation.score, 0) / newHistory.length;
                    setInterviewState(prev => ({ ...prev!, status: 'finished', history: newHistory, finalScore: parseFloat(finalScore.toFixed(1)) }));
                } else {
                    setInterviewState(prev => ({ ...prev!, status: 'asking_question', history: newHistory, currentQuestionIndex: nextIndex }));
                }
            } else {
                setInterviewState(prev => ({ ...prev!, status: 'error', error: (response as Clarification).clarificationNeeded }));
            }
        } catch (e: any) {
             setInterviewState(prev => ({ ...prev!, status: 'error', error: e.message }));
        }
    };
    
    const handleUpvoteProject = (projectId: string, upvoted: boolean) => {
        const project = arenaProjects.find(p => p.id === projectId);
        if (!project) return;
        const newUpvotes = upvoted ? project.upvotes + 1 : project.upvotes - 1;
        upvoteProject(projectId, newUpvotes);
    };

    const handleApplyMasterclass = (masterclass: Masterclass) => {
        setSelectedMasterclass(masterclass);
    };
    
    const handleConfirmApplication = async (masterclassId: string, motivation: string) => {
        if (!currentUser) {
            throw new Error("You must be logged in to apply.");
        }
        setError(null); // Clear previous global errors
        try {
            await applyToMasterclass({
                masterclass_id: masterclassId,
                user_id: currentUser.id,
                motivation: motivation,
            });
        } catch (err: any) {
            console.error("Failed to apply:", err);
            throw err; // Rethrow to be caught by the modal
        }
    };

    const handleJoinCommunity = async (communityId: string) => {
        if (!currentUser) return;
    
        try {
            // Perform the database insert
            await joinCommunity(communityId, currentUser.id);
            
            // SUCCESS: Update local state for immediate feedback
            const newJoined = Array.from(new Set([...(currentUser.joined_communities || []), communityId]));
            await updateCurrentUser({ joined_communities: newJoined });
            setError(null);

        } catch (err: any) {
            // FAILURE
            console.error("Community Join Failed. Actual Error Details:", err); 
            const message = err.message || "Failed to join community. Please check the console for details.";
            setError(message);
            alert(`Error: ${message}`);
        }
    };
    
    const handleLeaveCommunity = async (communityId: string) => {
        if (!currentUser) return;
    
        try {
            // Perform the database delete
            await leaveCommunity(communityId, currentUser.id);

            // SUCCESS: Update local state
            const newJoined = (currentUser.joined_communities || []).filter(id => id !== communityId);
            await updateCurrentUser({ joined_communities: newJoined });
            setError(null);

        } catch (err: any) {
            // FAILURE
            console.error("Failed to leave community. Actual Error Details:", err);
            const message = err.message || "Failed to leave community. Please check the console for details.";
            setError(message);
            alert(`Error: ${message}`);
        }
    };

    const handlePostRequirement = () => {
      setIsPostRequirementModalOpen(true);
    };

    const handleExpressInterest = (requirementId: string) => {
        if (!currentUser) return;
        const requirement = requirements.find(r => r.id === requirementId);
        if (requirement) {
            const isInterested = requirement.interested_user_ids.includes(currentUser.id);
            const newInterested = isInterested
                ? requirement.interested_user_ids.filter(id => id !== currentUser.id)
                : [...requirement.interested_user_ids, currentUser.id];
            
            const updatedReqs = requirements.map(r => r.id === requirementId ? { ...r, interested_user_ids: newInterested } : r);
            updateRequirements(updatedReqs);
        }
    };

    const handleAcceptRequirement = (authorId: string) => {
        const author = users.find(u => u.id === authorId);
        if (author) {
            setAcceptedRequirementAuthor(author);
        }
    };
    
    const handleOpenAICopilotWithContext = (context: string) => {
        setAiCopilotContext(context);
        setIsConversationAIOpen(true);
    };

    const renderContent = () => {
      const renderTool = (InputFormComponent: any, DisplayComponent: any, content: any, isLoading: boolean, handleSubmit: any, formProps = {}) => (
        <>
            {!content && <InputFormComponent onSubmit={handleSubmit} isLoading={isLoading} {...formProps} />}
            {isLoading && <LoadingSpinner />}
            {content && <DisplayComponent content={content} />}
        </>
      );
      
      const renderToolWithRefine = (InputFormComponent: any, DisplayComponent: any, content: any, isLoading: boolean, isRefining: boolean, handleSubmit: any, handleRefine: any, formProps = {}) => (
          <>
            {!content && <InputFormComponent onSubmit={handleSubmit} isLoading={isLoading} {...formProps} />}
            {isLoading && <LoadingSpinner />}
            {content && <DisplayComponent content={content} onRefine={handleRefine} isRefining={isRefining} />}
          </>
      );

        switch (activeView) {
            case 'home':
                return (
                    projectGenerated ? 
                    (projectPlan ? (
                        <>
                            <StudentBlueprint plan={projectPlan} />
                            <CollabMatch plan={projectPlan} onStartChat={handleStartChat} />
                            <UtopianModeCTA onNavigate={handleNavigate} />
                        </>
                    ) : (isProjectLoading ? <LoadingSpinner /> : <p className="text-center text-red-500">{error}</p>))
                    : <FeatureLauncher 
                        onNavigate={handleNavigate} 
                        idea={idea} 
                        setIdea={setIdea} 
                        onGenerateBlueprint={handleGenerateBlueprint} 
                        isGenerating={isProjectLoading}
                        arenaProjects={arenaProjects}
                        onApplyMasterclass={handleApplyMasterclass}
                        onUpvoteProject={handleUpvoteProject}
                        masterclasses={masterclasses}
                        weeklyPrizes={prizes}
                        requirements={requirements}
                        opportunities={opportunities}
                        onExpressInterest={handleExpressInterest}
                        onPostRequirement={handlePostRequirement}
                        // FIX: Removed onAcceptRequirement prop as it's not defined
                        onAcceptRequirement={handleAcceptRequirement}
                        arenaChallenges={arenaChallenges}
                        platformUpdates={platformUpdates}
                        featureFlags={uiConfig.featureFlags}
                        advertisementConfig={advertisementConfig}
                     />
                );
            case 'pitch': return uiConfig.featureFlags.showToolPitch ? renderTool(PitchInputForm, PitchDisplay, pitchContent, isPitchLoading, handleGeneratePitch) : <FeatureDisabled />;
            case 'learning': return uiConfig.featureFlags.showToolLearningPath ? renderTool(LearningPathInputForm, LearningPathDisplay, learningPathContent, isLearningPathLoading, handleGenerateLearningPath) : <FeatureDisabled />;
            case 'reels': return uiConfig.featureFlags.showToolReels ? renderTool(ReelsInputForm, ReelsDisplay, reelsContent, isReelsLoading, handleGenerateReels) : <FeatureDisabled />;
            case 'compliance': return uiConfig.featureFlags.showToolCompliance ? renderTool(ComplianceInputForm, ComplianceDisplay, complianceContent, isComplianceLoading, handleGenerateCompliance) : <FeatureDisabled />;
            case 'hub': return <Hub onNavigate={handleNavigate} communities={communities} onJoinCommunity={handleJoinCommunity} users={users} onStartChat={handleStartChat} requirements={requirements} onPostRequirement={handlePostRequirement} onExpressInterest={handleExpressInterest} />;
            case 'profile': return <ProfilePage userId={viewingProfileId || currentUser!.id} onNavigate={handleNavigate} onStartChat={handleStartChat} arenaProjects={arenaProjects} onUpvoteProject={handleUpvoteProject} posts={posts} handleUpdatePost={updatePost} />;
            case 'explore': return uiConfig.featureFlags.showPageExplore ? <ExploreUsersPage onNavigate={handleNavigate} onStartChat={handleStartChat} requirements={requirements} onPostRequirement={handlePostRequirement} onExpressInterest={handleExpressInterest} /> : <FeatureDisabled />;
            case 'growth': return uiConfig.featureFlags.showToolGrowth ? <StudentGrowthDashboard onNavigate={handleNavigate} growthData={growthData} error={error} onGenerate={handleGenerateGrowth} isLoading={isGrowthLoading} /> : <FeatureDisabled />;
            case 'examiner': return uiConfig.featureFlags.showPageExaminer ? <AIExaminerPage onNavigate={handleNavigate} /> : <FeatureDisabled />;
            case 'admin': return <AccessDenied message="You do not have administrative privileges." />;
            case 'grants': return uiConfig.featureFlags.showToolGrants ? renderTool(GrantsFinderInputForm, GrantsFinderDisplay, grantsContent, isGrantsLoading, handleGenerateGrants) : <FeatureDisabled />;
            case 'funnel': return uiConfig.featureFlags.showToolFunnel ? renderTool(CompetitorInputForm, CompetitorDisplay, competitorData, isCompetitorLoading, handleGenerateCompetitorFunnel) : <FeatureDisabled />;
            case 'rebuild': return uiConfig.featureFlags.showToolRebuild ? renderToolWithRefine(LandingPageRebuildInputForm, LandingPageRebuildDisplay, rebuildContent, isRebuildingLoading, isRefiningLoading, handleGenerateLandingPage, handleRefineLandingPage) : <FeatureDisabled />;
            case 'interview': return uiConfig.featureFlags.showToolInterview ? (interviewState ? <CustomerInterviewSimulator interviewState={interviewState} onAnswerSubmit={handleInterviewAnswer} onRestart={handleStartInterview} /> : <CustomerInterviewInputForm onSubmit={handleStartInterview} />) : <FeatureDisabled />;
            case 'sprint': return <StartupSprintPage onNavigate={handleNavigate} projectPlanIdea={projectPlan?.studentBlueprint.title} />;
            case 'leaderboard': return uiConfig.featureFlags.showPageLeaderboard ? <LeaderboardPage onNavigate={handleNavigate} arenaProjects={arenaProjects} weeklyPrizes={prizes} /> : <FeatureDisabled />;
            case 'learn': return <LearnPage onNavigate={handleNavigate} learningResources={learningResources} />;
            case 'arena': return <ArenaPage onNavigate={handleNavigate} arenaChallenges={arenaChallenges} />;
            case 'arenaChallenge': return activeChallengeId ? <ArenaChallengePage challengeId={activeChallengeId} onNavigate={handleNavigate} onPublishProject={handlePublishProject} arenaChallenges={arenaChallenges} completedDays={completedDays} setCompletedDays={setCompletedDays} onStartChat={handleStartChat} /> : <div>No challenge selected.</div>;
            case 'arenaCreate': return <ArenaCreatePage onNavigate={handleNavigate} />;
            case 'portfolios': return <PortfoliosPage onNavigate={handleNavigate} arenaProjects={arenaProjects} onUpvoteProject={handleUpvoteProject} />;
            case 'publicProfile': return viewingProfileId ? <PublicProfilePage userId={viewingProfileId} onNavigate={handleNavigate} onUpvoteProject={handleUpvoteProject} arenaProjects={arenaProjects} /> : <div>No profile selected.</div>;
            case 'opportunities': return <OpportunitiesPage opportunities={opportunities} />;
            case 'arenaProject': return activeProjectId ? <ArenaProjectPage projectId={activeProjectId} onNavigate={handleNavigate} arenaProjects={arenaProjects} arenaChallenges={arenaChallenges} users={users} onUpvoteProject={handleUpvoteProject} /> : <div>No project selected.</div>;
            case 'masterclassDetail': return activeMasterclassId ? <MasterclassDetailPage masterclassId={activeMasterclassId} onNavigate={handleNavigate} masterclasses={masterclasses} users={users} /> : <div>No masterclass selected.</div>;
            default: return <h2>Page not found</h2>;
        }
    };
    
    if (!session) {
        return authView === 'login' 
            ? <LoginPage onSwitchToSignup={() => setAuthView('signup')} />
            : <SignupPage onSwitchToLogin={() => setAuthView('login')} />;
    }
    
    if (!currentUser || !uiConfig) {
        return <LoadingSpinner message="Loading your profile..." />;
    }

    if (currentUser.is_admin && activeView === 'admin') {
        return (
            <AdminPanel 
                onNavigate={handleNavigate} 
                onLogout={logout} 
                posts={posts} 
                handleUpdatePost={updatePost} 
                masterclasses={masterclasses} 
                onSaveMasterclass={saveMasterclass} 
                onDeleteMasterclass={deleteMasterclass} 
                onUpdateMasterclassApplicants={updateMasterclassApplicants} 
                opportunities={opportunities} 
                onSaveOpportunity={saveOpportunity} 
                onDeleteOpportunity={deleteOpportunity} 
                communities={communities} 
                onSaveCommunity={saveCommunity} 
                onDeleteCommunity={deleteCommunity} 
                onUpdateCommunityMembers={updateCommunityMembers} 
                platformUpdates={platformUpdates} 
                onSavePlatformUpdate={savePlatformUpdate} 
                onDeletePlatformUpdate={deletePlatformUpdate} 
                onSendNotification={sendNotification} 
                marqueeConfig={marqueeConfig} 
                onSaveMarqueeConfig={saveMarqueeConfig} 
                testimonials={testimonials} 
                onSaveTestimonial={saveTestimonial} 
                onDeleteTestimonial={deleteTestimonial} 
                advertisementConfig={advertisementConfig} 
                onSaveAdvertisementConfig={setAdvertisementConfig}
                learningResources={learningResources}
                onSaveLearningResource={saveLearningResource}
                onDeleteLearningResource={deleteLearningResource}
                saveBulkLearningResources={saveBulkLearningResources}
                onUpdateArenaProjectStatus={updateArenaProjectStatus}
                onDeleteArenaProject={deleteArenaProject}
                onOpenAICopilotWithContext={handleOpenAICopilotWithContext}
            />
        );
    }

    const isGroupPageView = activeView === 'groupPage' && activeCommunityId;

    return (
        <>
            {isInterestModalOpen && <InterestSetupModal onClose={() => setIsInterestModalOpen(false)} />}
            {isStartupSetupModalOpen && <StartupSetupModal onClose={() => setIsStartupSetupModalOpen(false)} />}
            {isCommandBarOpen && <CommandBar onClose={() => setIsCommandBarOpen(false)} onNavigate={(view, id) => { handleNavigate(view, id); setIsCommandBarOpen(false); }} />}
            {selectedMasterclass && <MasterclassApplyModal masterclass={selectedMasterclass} onClose={() => setSelectedMasterclass(null)} onConfirmApplication={handleConfirmApplication} />}
            {isPublishModalOpen && <CompletionModal challengeId={activeChallengeId || undefined} onClose={() => setIsPublishModalOpen(false)} onNavigate={handleNavigate} onPublish={handlePublishProject} submissions={completedDays.reduce((acc, day) => ({ ...acc, [day]: {} }), {})} />}
            {isConversationAIOpen && <ConversationAIModal isOpen={isConversationAIOpen} onClose={() => { setIsConversationAIOpen(false); setAiCopilotContext(null); }} onNavigate={handleNavigate} onGenerateBlueprint={handleGenerateBlueprint} onGeneratePitch={handleGeneratePitch} onGenerateLearningPath={handleGenerateLearningPath} onGenerateReelsContent={handleGenerateReels} onGenerateComplianceDocs={handleGenerateCompliance} onGenerateGrants={handleGenerateGrants} onGenerateCompetitorFunnel={handleGenerateCompetitorFunnel} onGenerateLandingPage={handleGenerateLandingPage} onStartInterview={handleStartInterview} onGenerateGrowthPlan={handleGenerateGrowth} onMarkDayComplete={handleDayCompletion} onOpenCommandBar={() => setIsCommandBarOpen(true)} onLogout={logout} onSearchPlatform={handleSearchPlatform} activeView={activeView} activeChallengeId={activeChallengeId} completedDays={completedDays} arenaChallenges={arenaChallenges} masterclasses={masterclasses} weeklyPrizes={prizes} requirements={requirements} opportunities={opportunities} communities={communities} platformUpdates={platformUpdates} allLeapTools={allLeapTools} aiCopilotContext={aiCopilotContext} />}
            {isPostRequirementModalOpen && <PostRequirementModal 
                onClose={() => setIsPostRequirementModalOpen(false)} 
                onPostRequirement={async (newReq) => {
                    if (!currentUser) {
                        setError("You must be logged in to post a requirement.");
                        return;
                    }
                    try {
                        await addRequirement({ 
                            title: newReq.title,
                            description: newReq.description,
                            tags: newReq.tags,
                            author_id: currentUser.id 
                        });
                        setIsPostRequirementModalOpen(false);
                    } catch (err: any) {
                        console.error("Failed to post requirement:", err);
                        setError(`Error: ${err.message || "Could not post your requirement."}`);
                    }
                }} 
            />}
            {isChatListOpen && <ChatListPanel isOpen={isChatListOpen} onClose={() => setIsChatListOpen(false)} chatHistories={chatHistories} onSelectChat={handleStartChat} />}
            {activeChatInfo && <ChatWindow collaborator={activeChatInfo} onClose={() => setActiveChatInfo(null)} messages={chatHistories[activeChatInfo.id]?.messages || []} onSendMessage={handleSendMessage} isTyping={chatHistories[activeChatInfo.id]?.isTyping || false} />}
            {acceptedRequirementAuthor && <MiniProfileModal user={acceptedRequirementAuthor} onClose={() => setAcceptedRequirementAuthor(null)} onStartChat={(user) => { handleStartChat(user); setAcceptedRequirementAuthor(null); }} onNavigate={(view, id) => { handleNavigate(view, id); setAcceptedRequirementAuthor(null); }} />}
            {viewingCollaborator && <CollaboratorProfileModal collaborator={viewingCollaborator} onClose={() => setViewingCollaborator(null)} />}
            {isPromoVisible && promoConfig && <FloatingPromo onClose={() => { setIsPromoVisible(false); sessionStorage.setItem('promoDismissed', 'true'); }} config={promoConfig} />}
             
            {!isGroupPageView && (
                <GlobalHeader 
                    onNavigate={handleNavigate} 
                    activeView={activeView} 
                    onOpenChatList={() => setIsChatListOpen(true)}
                    unreadCount={totalUnreadCount}
                    featureFlags={uiConfig.featureFlags}
                    marqueeConfig={marqueeConfig}
                    notifications={notifications}
                    markNotificationsAsRead={markNotificationsAsRead}
                />
            )}

            {isGroupPageView ? (
                <GroupPage
                    communityId={activeCommunityId!}
                    onNavigate={handleNavigate}
                    onStartChat={handleStartChat}
                    communities={communities}
                    onJoinCommunity={handleJoinCommunity}
                    handleLeaveCommunity={handleLeaveCommunity}
                />
            ) : (
                <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {error && <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg dark:bg-red-200 dark:text-red-800" role="alert">{error}</div>}
                    {renderContent()}
                </main>
            )}

            {!isGroupPageView && !currentUser.is_admin && <FloatingCopilotButton onClick={() => setIsConversationAIOpen(true)} />}
        </>
    );
};

export default App;