import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Masterclass, MasterclassApplicant, Community, CommunityMember, Post, ArenaProject, Prize, ArenaChallenge, LearningResource, Requirement, Opportunity, PlatformUpdate, Testimonial, User, FloatingPromoConfig, MarqueeConfig, Notification, TeamTask, TeamChatMessage, WorkspaceActivity, WorkspaceMember, TaskComment, DirectMessage, AdvertisementConfig, AIConversation, AIConversationMessage } from '../types';
import { useAuth } from './AuthContext';
import { supabase } from '../supabaseClient';

// NOTE: Placeholder loading spinner component has been moved to the bottom
// to ensure it is defined before use.

const defaultConfig = {
    featureFlags: {
        // Main Nav
        showNavChallenges: true,
        showNavLearn: true,
        showNavOpportunities: true,
        showNavCommunity: true,

        // Dashboard Sections
        showDashboardMasterclasses: true,
        showDashboardSprint: true,
        showDashboardRequirements: true,
        showDashboardLeaderboard: true,
        showDashboardPrizes: true,
        showDashboardCommunityFeed: false,
        showDashboardUpdates: true,
        showDashboardAiCopilot: true,
        showDashboardAdvertisement: true,

        // AI Tools & Pages
        showToolPitch: true,
        showToolGrants: true,
        showToolGrowth: true,
        showToolInterview: true,
        showToolLearningPath: true,
        showToolReels: true,
        showToolFunnel: true,
        showToolRebuild: true,
        showToolCompliance: true,
        showPageExaminer: true,
        
        // Other Pages
        showPageExplore: true,
        showPageLeaderboard: true,
    },
    theme: 'dark',
    welcomeBannerText: 'Welcome to LEAP, the platform for student innovators!'
};


interface AllData {
  masterclasses: Masterclass[];
  communities: Community[];
  posts: Post[];
  arenaProjects: ArenaProject[];
  prizes: Prize[];
  arenaChallenges: ArenaChallenge[];
  learningResources: LearningResource[];
  requirements: Requirement[];
  opportunities: Opportunity[];
  platformUpdates: PlatformUpdate[];
  testimonials: Testimonial[];
  users: User[]; // All user profiles
  notifications: Notification[];
  promoConfig: FloatingPromoConfig | null;
  uiConfig: typeof defaultConfig;
  marqueeConfig: MarqueeConfig | null;
  teamTasks: TeamTask[];
  teamChatMessages: TeamChatMessage[];
  workspaceActivities: WorkspaceActivity[];
  workspaceMembers: WorkspaceMember[];
  directMessages: DirectMessage[];
  advertisementConfig: AdvertisementConfig | null;
  aiConversations: AIConversation[];
  aiConversationMessages: AIConversationMessage[];
}

interface DataContextType extends AllData {
  markNotificationsAsRead: () => Promise<void>;
  saveMasterclass: (masterclass: Masterclass) => Promise<void>;
  deleteMasterclass: (id: string) => Promise<void>;
  applyToMasterclass: (application: { masterclass_id: string; user_id: string; motivation: string; }) => Promise<void>;
  updateMasterclassApplicants: (id: string, applicants: Omit<MasterclassApplicant, 'profile'>[]) => Promise<void>;
  saveCommunity: (community: Community) => Promise<void>;
  deleteCommunity: (id: string) => Promise<void>;
  joinCommunity: (communityId: string, userId: string) => Promise<void>;
  leaveCommunity: (communityId: string, userId: string) => Promise<void>;
  updateCommunityMembers: (id: string, members: CommunityMember[]) => Promise<void>;
  addPost: (content: string, communityId?: string | null) => Promise<void>;
  updatePost: (updatedPost: Post) => Promise<void>;
  upvoteProject: (projectId: string, newUpvotes: number) => Promise<void>;
  publishArenaProject: (project: Omit<ArenaProject, 'id' | 'created_at'>) => Promise<void>;
  saveOpportunity: (opportunity: Opportunity) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;
  addRequirement: (requirementData: Omit<Requirement, 'id' | 'created_at' | 'interested_user_ids' | 'author_id'>) => Promise<void>;
  updateRequirements: (updatedRequirements: Requirement[]) => Promise<void>;
  savePlatformUpdate: (update: PlatformUpdate) => Promise<void>;
  deletePlatformUpdate: (id: string) => Promise<void>;
  saveTestimonial: (testimonial: Testimonial) => Promise<void>;
  deleteTestimonial: (id: string) => Promise<void>;
  saveArenaChallenge: (challenge: ArenaChallenge) => Promise<void>;
  deleteArenaChallenge: (id: string) => Promise<void>;
  savePrize: (prize: Partial<Prize>) => Promise<void>;
  deletePrize: (id: string) => Promise<void>;
  // The frontend type includes 'enabled' but the backend function handles it
  savePromoConfig: (config: FloatingPromoConfig & { enabled: boolean }) => Promise<void>;
  saveUiConfig: (config: typeof defaultConfig) => Promise<void>;
  saveMarqueeConfig: (config: MarqueeConfig) => Promise<void>;
  saveLearningResource: (resource: Partial<LearningResource>) => Promise<void>;
  deleteLearningResource: (id: string) => Promise<void>;
  saveBulkLearningResources: (resources: Partial<LearningResource>[]) => Promise<void>;
  updateArenaProjectStatus: (projectId: string, status: string) => Promise<void>;
  deleteArenaProject: (projectId: string) => Promise<void>;
  saveTeamTask: (task: Partial<TeamTask>) => Promise<void>;
  deleteTeamTask: (id: string) => Promise<void>;
  sendTeamChatMessage: (text: string) => Promise<void>;
  logWorkspaceActivity: (activity: Omit<WorkspaceActivity, 'id' | 'created_at' | 'workspace_id'>) => Promise<void>;
  addWorkspaceMember: (userId: string, role?: 'Admin' | 'Member') => Promise<void>;
  removeWorkspaceMember: (userId: string) => Promise<void>;
  sendDirectMessage: (receiverId: string, content: string) => Promise<void>;
  markConversationAsRead: (otherUserId: string) => Promise<void>;
  saveAdvertisementConfig: (config: AdvertisementConfig) => Promise<void>;
  createAiConversation: (systemInstruction: string) => Promise<string | null>;
  saveAiMessage: (message: Omit<AIConversationMessage, 'id' | 'created_at'>) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  
  const [masterclasses, setMasterclasses] = useState<Masterclass[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [arenaProjects, setArenaProjects] = useState<ArenaProject[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [arenaChallenges, setArenaChallenges] = useState<ArenaChallenge[]>([]);
  const [learningResources, setLearningResources] = useState<LearningResource[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [platformUpdates, setPlatformUpdates] = useState<PlatformUpdate[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [promoConfig, setPromoConfig] = useState<FloatingPromoConfig | null>(null);
  const [uiConfig, setUiConfig] = useState<typeof defaultConfig>(defaultConfig);
  const [marqueeConfig, setMarqueeConfig] = useState<MarqueeConfig | null>(null);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [advertisementConfig, setAdvertisementConfig] = useState<AdvertisementConfig | null>(null);
  // Workspace State
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);
  const [teamTasks, setTeamTasks] = useState<TeamTask[]>([]);
  const [teamChatMessages, setTeamChatMessages] = useState<TeamChatMessage[]>([]);
  const [workspaceActivities, setWorkspaceActivities] = useState<WorkspaceActivity[]>([]);
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMember[]>([]);
  // AI Conversation State
  const [aiConversations, setAiConversations] = useState<AIConversation[]>([]);
  const [aiConversationMessages, setAiConversationMessages] = useState<AIConversationMessage[]>([]);
  
  // This effect synchronizes the `currentUser` from AuthContext into the global `users` list.
  useEffect(() => {
    if (currentUser) {
      setUsers(prevUsers => {
        const userExists = prevUsers.some(u => u.id === currentUser.id);
        if (userExists) {
          // If the user is already in the list, update it.
          return prevUsers.map(u => u.id === currentUser.id ? currentUser : u);
        }
        // If the user is not in the list, it will be added by the main fetchAllData.
        return prevUsers;
      });
    }
  }, [currentUser]);

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        const dataFetches = [
            supabase.from('masterclasses').select('*, applicants:masterclass_applicants(*, profile:profiles(*))'),
            supabase.from('communities').select('*, members:community_members(*)'),
            supabase.from('posts').select('*, comments(*), reactions(*)'),
            supabase.from('arena_projects').select('*'),
            supabase.from('prizes').select('*'),
            supabase.from('challenges').select('*').order('created_at', { ascending: false }),
            supabase.from('learning_resources').select('*'),
            supabase.from('requirements').select('*, requirement_interests(user_id)'),
            supabase.from('opportunities').select('*'),
            supabase.from('platform_updates').select('*'),
            supabase.from('testimonials').select('*'),
            supabase.from('profiles').select('*, startup:startups(*), following:followers!follower_id(following_id), followers:followers!following_id(follower_id)'),
            supabase.from('floating_promo_config').select('*').maybeSingle(),
            supabase.from('ui_config').select('config_data').eq('id', 1).maybeSingle(),
            supabase.from('marquee_config').select('*').maybeSingle(),
            supabase.from('advertisement_config').select('*').eq('id', 1).maybeSingle(),
            currentUser ? supabase.from('notifications').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
        ];

        // Fetch AI conversations only for admins
        if (currentUser?.is_admin) {
            dataFetches.push(supabase.from('ai_conversations').select('*').order('created_at', { ascending: false }));
            dataFetches.push(supabase.from('ai_conversation_messages').select('*'));
        }

        const [
          { data: masterclassesData, error: mcError },
          { data: communitiesData, error: commsError },
          { data: postsData, error: postsError },
          { data: arenaProjectsData, error: projectsError },
          { data: prizesData, error: prizesError },
          { data: arenaChallengesData, error: challengesError },
          { data: learningResourcesData, error: resourcesError },
          { data: requirementsData, error: reqsError },
          { data: opportunitiesData, error: oppsError },
          { data: platformUpdatesData, error: updatesError },
          { data: testimonialsData, error: tmlError },
          { data: usersData, error: usersError },
          { data: promoConfigData, error: promoConfigError },
          { data: uiConfigData, error: uiConfigError },
          { data: marqueeConfigData, error: marqueeError },
          { data: advertisementConfigData, error: adConfigError },
          { data: notificationsData, error: notificationsError },
          aiConvosResult,
          aiMessagesResult,
        ] = await Promise.all(dataFetches);
        
        const errors = { mcError, commsError, postsError, projectsError, prizesError, challengesError, resourcesError, reqsError, oppsError, updatesError, tmlError, usersError, promoConfigError, uiConfigError, marqueeError, notificationsError, adConfigError, aiConvoError: aiConvosResult?.error, aiMsgError: aiMessagesResult?.error };
        Object.entries(errors).forEach(([key, error]) => {
          if (error && ['promoConfigError', 'uiConfigError', 'marqueeError', 'adConfigError'].includes(key) && error.code === 'PGRST116') {
             // Ignore "row not found" (PGRST116) for single-row configs, as it means it's disabled/not set.
          } else if (error) {
            console.error(`Error fetching ${key}:`, error);
          }
        });

        if (uiConfigData) {
            const dbConfig = uiConfigData.config_data;
            const mergedFeatureFlags = {
                ...defaultConfig.featureFlags,
                ...(dbConfig.featureFlags || {}),
            };
            setUiConfig({ ...defaultConfig, ...dbConfig, featureFlags: mergedFeatureFlags });
        } else {
            setUiConfig(defaultConfig);
        }

        if (requirementsData) {
            const processedRequirements = requirementsData.map(req => {
                const { requirement_interests, ...rest } = req as any;
                return {
                    ...rest,
                    interested_user_ids: (requirement_interests || []).map((i: any) => i.user_id)
                };
            });
            setRequirements(processedRequirements);
        } else {
            setRequirements([]);
        }

        setMasterclasses(masterclassesData || []);
        setCommunities(communitiesData || []);
        setPosts(postsData || []);
        setArenaProjects(arenaProjectsData || []);
        setPrizes(prizesData || []);
        setArenaChallenges(arenaChallengesData || []);
        setLearningResources(learningResourcesData || []);
        setOpportunities(opportunitiesData || []);
        setPlatformUpdates(platformUpdatesData || []);
        setTestimonials(testimonialsData || []);
        setNotifications(notificationsData || []);
        setPromoConfig(promoConfigData || null);
        setMarqueeConfig(marqueeConfigData || null);
        
        if (advertisementConfigData) {
            const newConfigState: AdvertisementConfig = {
                enabled: advertisementConfigData.enabled,
                interval: advertisementConfigData.interval,
                ads: advertisementConfigData.ads || [],
            };
            setAdvertisementConfig(newConfigState);
        } else {
            setAdvertisementConfig(null);
        }
        
        const processedUsers = (usersData || []).map(user => ({
          ...user,
          startup: Array.isArray(user.startup) ? user.startup[0] : user.startup,
          following: (user as any).following?.map((f: any) => f.following_id) || [],
          followers: (user as any).followers?.map((f: any) => f.follower_id),
        }));
        setUsers(processedUsers as User[]);

        if (currentUser?.is_admin) {
            setAiConversations(aiConvosResult?.data || []);
            setAiConversationMessages(aiMessagesResult?.data || []);
        }
        
      } catch (e) {
        console.error("Critical error fetching all initial data:", e);
      }
    };

    fetchAllData();

    // Real-time Subscriptions
    const masterclassesSubscription = supabase.channel('public:masterclasses').on('postgres_changes', { event: '*', schema: 'public', table: 'masterclasses' }, () => fetchAllData()).subscribe();
    const applicantsSubscription = supabase.channel('public:masterclass_applicants').on('postgres_changes', { event: '*', schema: 'public', table: 'masterclass_applicants' }, () => fetchAllData()).subscribe();
    const communitiesSubscription = supabase.channel('public:communities').on('postgres_changes', { event: '*', schema: 'public', table: 'communities' }, () => fetchAllData()).subscribe();
    const followsSubscription = supabase.channel('public:followers').on('postgres_changes', { event: '*', schema: 'public', table: 'followers' }, () => fetchAllData()).subscribe();
    const promoSubscription = supabase.channel('public:floating_promo_config').on('postgres_changes', { event: '*', schema: 'public', table: 'floating_promo_config' }, () => fetchAllData()).subscribe();
    const challengesSubscription = supabase.channel('public:challenges').on('postgres_changes', { event: '*', schema: 'public', table: 'challenges' }, () => fetchAllData()).subscribe();
    const uiConfigSubscription = supabase.channel('public:ui_config').on('postgres_changes', { event: '*', schema: 'public', table: 'ui_config', filter: 'id=eq.1' }, (payload) => {
      const newConfigData = (payload.new as any)?.config_data;
      if (newConfigData) {
          const mergedFeatureFlags = {
              ...defaultConfig.featureFlags,
              ...(newConfigData.featureFlags || {}),
          };
          setUiConfig({ ...defaultConfig, ...newConfigData, featureFlags: mergedFeatureFlags });
      } else {
          setUiConfig(defaultConfig);
      }
    }).subscribe();
    const marqueeSubscription = supabase.channel('public:marquee_config').on('postgres_changes', { event: '*', schema: 'public', table: 'marquee_config' }, () => fetchAllData()).subscribe();
    const adConfigSubscription = supabase.channel('public:advertisement_config').on('postgres_changes', { event: '*', schema: 'public', table: 'advertisement_config' }, fetchAllData).subscribe();
    const requirementsSubscription = supabase.channel('public:requirements').on('postgres_changes', { event: '*', schema: 'public', table: 'requirements' }, fetchAllData).subscribe();
    const prizesSubscription = supabase.channel('public:prizes').on('postgres_changes', { event: '*', schema: 'public', table: 'prizes' }, fetchAllData).subscribe();
    const learningResourcesSubscription = supabase.channel('public:learning_resources').on('postgres_changes', { event: '*', schema: 'public', table: 'learning_resources' }, () => fetchAllData()).subscribe();
    const arenaProjectsSubscription = supabase.channel('public:arena_projects').on('postgres_changes', { event: '*', schema: 'public', table: 'arena_projects' }, fetchAllData).subscribe();

    const notificationsChannel = supabase.channel('public:notifications')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, 
            (payload) => {
                const newNotification = payload.new as Notification;
                if (currentUser && newNotification.user_id === currentUser.id) {
                    setNotifications(prev => [newNotification, ...prev]);
                }
            }
        ).subscribe();
    
    // AI Conversation Real-time Subscriptions for Admins
    let aiConversationsChannel: any, aiMessagesChannel: any;
    if (currentUser?.is_admin) {
        aiConversationsChannel = supabase.channel('public:ai_conversations')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'ai_conversations' }, () => fetchAllData())
            .subscribe();

        aiMessagesChannel = supabase.channel('public:ai_conversation_messages')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'ai_conversation_messages' }, () => fetchAllData())
            .subscribe();
    }


    return () => {
        supabase.removeChannel(masterclassesSubscription);
        supabase.removeChannel(applicantsSubscription);
        supabase.removeChannel(communitiesSubscription);
        supabase.removeChannel(followsSubscription);
        supabase.removeChannel(promoSubscription);
        supabase.removeChannel(challengesSubscription);
        supabase.removeChannel(uiConfigSubscription);
        supabase.removeChannel(marqueeSubscription);
        supabase.removeChannel(adConfigSubscription);
        supabase.removeChannel(requirementsSubscription);
        supabase.removeChannel(prizesSubscription);
        supabase.removeChannel(notificationsChannel);
        supabase.removeChannel(learningResourcesSubscription);
        supabase.removeChannel(arenaProjectsSubscription);
        if (aiConversationsChannel) supabase.removeChannel(aiConversationsChannel);
        if (aiMessagesChannel) supabase.removeChannel(aiMessagesChannel);
    }
  }, [currentUser]); // Re-run subscriptions if user logs in/out

  // Direct Messages Fetching & Subscriptions
  useEffect(() => {
    if (!currentUser) {
        setDirectMessages([]);
        return;
    }

    const fetchDirectMessages = async () => {
        const { data, error } = await supabase
            .from('direct_messages')
            .select('*')
            .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`);
        
        if (error) {
            console.error("Error fetching direct messages:", error);
        } else {
            setDirectMessages(data || []);
        }
    };
    fetchDirectMessages();

    const channel = supabase.channel(`direct_messages:${currentUser.id}`)
        .on('postgres_changes', 
            { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `receiver_id=eq.${currentUser.id}` }, 
            payload => {
                setDirectMessages(prev => [...prev, payload.new as DirectMessage]);
            }
        )
        .on('postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'direct_messages', filter: `receiver_id=eq.${currentUser.id}`},
            payload => {
                setDirectMessages(prev => prev.map(m => m.id === payload.new.id ? payload.new as DirectMessage : m));
            }
        )
        .subscribe();
    
    return () => {
        supabase.removeChannel(channel);
    };
  }, [currentUser]);

  // Workspace Data Fetching & Subscriptions
  useEffect(() => {
    if (!currentUser?.is_admin) return;

    let workspaceChannel: any = null;

    const fetchWorkspaceData = async () => {
        const { data: memberData, error: memberError } = await supabase
            .from('workspace_members')
            .select('workspace_id')
            .eq('user_id', currentUser.id)
            .limit(1)
            .single();
        
        if (memberError && memberError.code !== 'PGRST116') console.error("Error fetching workspace:", memberError);
        
        const wsId = memberData?.workspace_id;
        setCurrentWorkspaceId(wsId || null);

        if (!wsId) {
            setTeamTasks([]);
            setTeamChatMessages([]);
            setWorkspaceActivities([]);
            setWorkspaceMembers([]);
            return;
        };

        const [
            { data: tasksData, error: tasksError },
            { data: commentsData, error: commentsError },
            { data: messagesData, error: messagesError },
            { data: activitiesData, error: activitiesError },
            { data: membersData, error: membersError },
        ] = await Promise.all([
            supabase.from('workspace_tasks').select('*').eq('workspace_id', wsId),
            supabase.from('task_comments').select('*'), // Fetch all comments for the workspace
            supabase.from('workspace_chat_messages').select('*').eq('workspace_id', wsId).order('created_at'),
            supabase.from('workspace_activity_log').select('*').eq('workspace_id', wsId).order('created_at', { ascending: false }).limit(20),
            supabase.from('workspace_members').select('*').eq('workspace_id', wsId),
        ]);

        if (tasksData) {
            const tasksWithComments = tasksData.map(task => ({
                ...task,
                comments: (commentsData || []).filter(c => c.task_id === task.id)
            }))
            setTeamTasks(tasksWithComments as TeamTask[]);
        }

        if (activitiesData && tasksData) {
            const taskTitleMap = new Map(tasksData.map(t => [t.id, t.title]));
            const activitiesWithTitles = activitiesData.map(act => ({
                ...act,
                task_title: act.task_id ? taskTitleMap.get(act.task_id) : undefined
            }));
            setWorkspaceActivities(activitiesWithTitles as WorkspaceActivity[]);
        }
        
        setTeamChatMessages(messagesData || []);
        setWorkspaceMembers(membersData || []);

        // Setup real-time subscriptions
        workspaceChannel = supabase.channel(`workspace-${wsId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'workspace_tasks', filter: `workspace_id=eq.${wsId}` }, (payload) => {
                 if (payload.eventType === 'INSERT') setTeamTasks(prev => [...prev, { ...payload.new, comments: [] } as TeamTask]);
                 if (payload.eventType === 'UPDATE') setTeamTasks(prev => prev.map(t => t.id === payload.new.id ? { ...t, ...payload.new } : t));
                 if (payload.eventType === 'DELETE') setTeamTasks(prev => prev.filter(t => t.id !== payload.old.id));
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'task_comments' }, (payload) => {
                const newComment = payload.new as TaskComment;
                setTeamTasks(prev => prev.map(t => t.id === newComment.task_id ? {...t, comments: [...t.comments, newComment]} : t));
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'workspace_chat_messages', filter: `workspace_id=eq.${wsId}` }, (payload) => {
                setTeamChatMessages(prev => [...prev, payload.new as TeamChatMessage]);
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'workspace_activity_log', filter: `workspace_id=eq.${wsId}` }, (payload) => {
                const newAct = payload.new as WorkspaceActivity;
                const task = teamTasks.find(t => t.id === newAct.task_id);
                setWorkspaceActivities(prev => [{...newAct, task_title: task?.title}, ...prev]);
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'workspace_members', filter: `workspace_id=eq.${wsId}` }, (payload) => {
                 if (payload.eventType === 'INSERT') setWorkspaceMembers(prev => [...prev, payload.new as WorkspaceMember]);
                 if (payload.eventType === 'DELETE') setWorkspaceMembers(prev => prev.filter(m => m.user_id !== payload.old.user_id));
            })
            .subscribe();
    };

    fetchWorkspaceData();

    return () => {
        if (workspaceChannel) {
            supabase.removeChannel(workspaceChannel);
        }
    }

  }, [currentUser]);

  const markNotificationsAsRead = async () => {
      if (!currentUser) return;
      const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
      if (unreadIds.length === 0) return;

      const { error } = await supabase
          .from('notifications')
          .update({ is_read: true })
          .in('id', unreadIds);

      if (error) {
          console.error('Error marking notifications as read:', error);
      } else {
          setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      }
  };


  // --- MUTATION FUNCTIONS ---

   // AI Conversation Mutations
  const createAiConversation = async (systemInstruction: string): Promise<string | null> => {
    if (!currentUser) return null;
    const { data, error } = await supabase
        .from('ai_conversations')
        .insert({ user_id: currentUser.id, system_instruction: systemInstruction })
        .select('id')
        .single();
    if (error) {
        console.error("Error creating AI conversation:", error);
        return null;
    }
    return data.id;
  };

  const saveAiMessage = async (message: Omit<AIConversationMessage, 'id' | 'created_at'>) => {
    if (!currentUser) return;
    const { error } = await supabase.from('ai_conversation_messages').insert(message);
    if (error) console.error("Error saving AI message:", error);
  };
  
  const logWorkspaceActivity = async (activity: Omit<WorkspaceActivity, 'id' | 'created_at' | 'workspace_id' | 'actor_id'>) => {
    if (!currentWorkspaceId || !currentUser) return;
    const payload = {
        ...activity,
        workspace_id: currentWorkspaceId,
        actor_id: currentUser.id,
    };
    await supabase.from('workspace_activity_log').insert(payload);
  };

  const saveTeamTask = async (task: Partial<TeamTask>) => {
    if (!currentWorkspaceId || !currentUser) throw new Error("No active workspace.");
    
    const { comments, ...taskData } = task;
    const isNew = !taskData.id;

    const payload = {
        ...taskData,
        workspace_id: currentWorkspaceId,
        reporter_id: isNew ? currentUser.id : taskData.reporter_id,
        updated_at: new Date().toISOString(),
    };
    
    // Upsert task data
    const { data: savedTask, error } = await supabase.from('workspace_tasks').upsert(payload).select().single();
    if (error) throw error;
    
    // Log activity
    if (isNew) {
        logWorkspaceActivity({ action: 'created task', task_id: savedTask.id, details: { title: savedTask.title } });
    } else {
        const oldTask = teamTasks.find(t => t.id === savedTask.id);
        if (oldTask && oldTask.status !== savedTask.status) {
            logWorkspaceActivity({ action: 'moved task', task_id: savedTask.id, details: { title: savedTask.title, from: oldTask.status, to: savedTask.status } });
        }
    }

    // Handle new comments
    if (comments) {
        const existingComments = teamTasks.find(t => t.id === savedTask.id)?.comments || [];
        const newComments = comments.filter(c => !existingComments.some(ec => ec.id === c.id));
        if (newComments.length > 0) {
            const commentPayloads = newComments.map(({ id, ...rest }) => ({
                ...rest,
                task_id: savedTask.id,
                author_id: currentUser.id
            }));
            await supabase.from('task_comments').insert(commentPayloads);
        }
    }
  };

  const deleteTeamTask = async (id: string) => {
    const taskToDelete = teamTasks.find(t => t.id === id);
    if(taskToDelete) logWorkspaceActivity({ action: 'deleted task', task_id: id, details: { title: taskToDelete.title } });
    const { error } = await supabase.from('workspace_tasks').delete().eq('id', id);
    if (error) throw error;
  };
  
  const sendTeamChatMessage = async (text: string) => {
    if (!currentWorkspaceId || !currentUser) return;
    const { error } = await supabase.from('workspace_chat_messages').insert({
        workspace_id: currentWorkspaceId,
        author_id: currentUser.id,
        text: text,
    });
    if(error) throw error;
  };

  const addWorkspaceMember = async (userId: string, role: 'Admin' | 'Member' = 'Member') => {
    if(!currentWorkspaceId) return;
    const { error } = await supabase.from('workspace_members').insert({ workspace_id: currentWorkspaceId, user_id: userId, role });
    if (error) throw error;
  };

  const removeWorkspaceMember = async (userId: string) => {
    if(!currentWorkspaceId) return;
    const { error } = await supabase.from('workspace_members').delete().match({ workspace_id: currentWorkspaceId, user_id: userId });
    if(error) throw error;
  };


  /**
   * Handles saving (UPSERT) or disabling (DELETE) the Floating Promo configuration.
   * Based on the "existence means enabled" pattern.
   */
  const savePromoConfig = async (configWithStatus: FloatingPromoConfig & { enabled: boolean }) => {
    const { enabled, ...config } = configWithStatus; // Destructure 'enabled' from the config
    
    // 1. IF ENABLED: Perform an UPSERT
    if (enabled) {
        try {
            // Create a payload that matches the clean SQL schema
            const payload = {
                id: 1, // Enforce the single row ID
                image_url: config.image_url,
                button_text: config.button_text,
                button_url: config.button_url,
                updated_at: new Date().toISOString(),
            };

            const { data, error } = await supabase
                .from('floating_promo_config')
                .upsert(payload)
                .select()
                .single();
            
            if (error) throw error;
            setPromoConfig(data); // Update local state with the saved data
        } catch (e) {
            console.error("Save Promo Config (Upsert) failed:", e);
            throw e;
        }
    // 2. IF DISABLED: Perform a DELETE
    } else {
        try {
            const { error } = await supabase
                .from('floating_promo_config')
                .delete()
                .eq('id', 1); // Delete the single row
            
            if (error) throw error;
            setPromoConfig(null); // Clear local state, indicating it's disabled
        } catch (e) {
            console.error("Save Promo Config (Delete) failed:", e);
            throw e;
        }
    }
};

 const saveUiConfig = async (config: typeof defaultConfig) => {
    const configToSave = {
        featureFlags: config.featureFlags,
        theme: config.theme,
        welcomeBannerText: config.welcomeBannerText,
    };
    try {
        const { error } = await supabase
            .from('ui_config')
            .upsert({ id: 1, config_data: configToSave, updated_by: currentUser?.id });
        if (error) throw error;
        
        // After successful save, update local state for immediate feedback.
        const mergedFeatureFlags = {
            ...defaultConfig.featureFlags,
            ...(config.featureFlags || {}),
        };
        setUiConfig({ ...defaultConfig, ...config, featureFlags: mergedFeatureFlags });

    } catch (e) {
        console.error("Save UI Config failed:", e);
        throw e;
    }
  };

  const saveMarqueeConfig = async (config: MarqueeConfig) => {
    try {
        const payload = { ...config, id: 1 };
        const { error } = await supabase.from('marquee_config').upsert(payload);
        if (error) throw error;
        setMarqueeConfig(config);
    } catch (e) {
        console.error("Save Marquee Config failed:", e);
        throw e;
    }
  };

  const saveAdvertisementConfig = async (config: AdvertisementConfig) => {
    const CONFIG_ID = 1;
    try {
        const payload = {
            id: CONFIG_ID,
            enabled: config.enabled,
            interval: config.interval,
            ads: config.ads,
            updated_at: new Date().toISOString(),
        };

        const { error } = await supabase.from('advertisement_config').upsert(payload);
        if (error) throw error;
        
        const { data, error: fetchError } = await supabase.from('advertisement_config').select('*').eq('id', 1).single();
        if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;
        
        if (data) {
            const newConfigState: AdvertisementConfig = {
                enabled: data.enabled,
                interval: data.interval,
                ads: data.ads || [],
            };
            setAdvertisementConfig(newConfigState);
        } else {
            setAdvertisementConfig(null);
        }

    } catch (e) {
        console.error("Save Advertisement Config failed:", e);
        throw e;
    }
  };


  const saveMasterclass = async (mc: Masterclass) => { 
    try {
      const { error } = await supabase.from('masterclasses').upsert(mc); 
      if (error) throw error; 
    } catch (e) { console.error("Save Masterclass failed:", e); throw e; }
  };
  
  const deleteMasterclass = async (id: string) => { 
    try {
      const { error } = await supabase.from('masterclasses').delete().eq('id', id); 
      if (error) throw error; 
    } catch (e) { console.error("Delete Masterclass failed:", e); throw e; }
  };
  
  const applyToMasterclass = async (application: { masterclass_id: string; user_id: string; motivation: string; }) => {
    const originalMasterclasses = [...masterclasses];
    
    // Optimistic UI update
    setMasterclasses(prev => {
        return prev.map(mc => {
            if (mc.id === application.masterclass_id) {
                const newApplicant: MasterclassApplicant = {
                    ...application,
                    status: 'Pending',
                    applied_at: new Date().toISOString(),
                    profile: users.find(u => u.id === application.user_id)!,
                };
                return { ...mc, applicants: [...(mc.applicants || []), newApplicant] };
            }
            return mc;
        });
    });

    try {
      const { error } = await supabase.from('masterclass_applicants').insert(application);
      if (error) {
          if (error.code === '23505') { throw new Error("You have already applied to this masterclass."); }
          throw error;
      }
    } catch (e) { 
        console.error("Apply Masterclass failed, reverting UI:", e); 
        setMasterclasses(originalMasterclasses); // Revert on failure
        throw e; 
    }
  };
  
  const updateMasterclassApplicants = async (id: string, applicants: Omit<MasterclassApplicant, 'profile'>[]) => {
    try {
      const { error: deleteError } = await supabase
          .from('masterclass_applicants')
          .delete()
          .eq('masterclass_id', id);
      
      if (deleteError) throw deleteError;
      
      if (applicants.length > 0) {
          const applicantsToInsert = applicants.map(app => ({
              masterclass_id: id,
              user_id: app.user_id,
              status: app.status,
              motivation: app.motivation,
              applied_at: app.applied_at
          }));

          const { error: insertError } = await supabase
              .from('masterclass_applicants')
              .insert(applicantsToInsert);
          
          if (insertError) throw insertError;
      }
    } catch (e) { console.error("Update Applicants failed:", e); throw e; }
  };
  
  const saveCommunity = async (comm: Community) => {
    const { members, ...communityData } = comm;
    const isNew = !communityData.id;

    try {
      const { data: savedCommunity, error } = await supabase
        .from('communities')
        .upsert(communityData)
        .select()
        .single();

      if (error) {
          let userMessage = isNew ? "Failed to create group. " : "Failed to update group. ";
          throw new Error(userMessage + error.message);
      }
      
      if (!savedCommunity) throw new Error("Failed to save community and get response from DB.");
      
      if (isNew && members && members.length > 0) {
        const membersToInsert = members.map(member => ({ community_id: savedCommunity.id, user_id: member.user_id, role: member.role, }));
        const { error: memberError } = await supabase.from('community_members').insert(membersToInsert);
        if (memberError) throw new Error(`Community created, but failed to add owner: ${memberError.message}`);
      }
    } catch (e) { console.error("Save Community function failed:", e); throw e; }
  };
  
  const deleteCommunity = async (id: string) => { 
    try {
      const { error } = await supabase.from('communities').delete().eq('id', id); 
      if (error) throw error; 
    } catch (e) { console.error("Delete Community failed:", e); throw e; }
  };
  
  const joinCommunity = async (communityId: string, userId: string) => {
    try {
      const { error } = await supabase.from('community_members').insert({ community_id: communityId, user_id: userId, role: 'Member' });
      if (error) throw error;
    } catch (e) { console.error("Join Community failed:", e); throw e; }
  };

  const leaveCommunity = async (communityId: string, userId: string) => {
    try {
      const { error } = await supabase.from('community_members').delete().eq('community_id', communityId).eq('user_id', userId);
      if (error) throw error;
    } catch (e) { console.error("Leave Community failed:", e); throw e; }
  };
  
  const updateCommunityMembers = async (id: string, members: CommunityMember[]) => { 
      try {
        const { error: deleteError } = await supabase.from('community_members').delete().eq('community_id', id);
        if (deleteError) throw deleteError;
        
        if (members.length > 0) {
            const membersToInsert = members.map(member => ({ community_id: id, user_id: member.user_id, role: member.role, }));
            const { error: insertError } = await supabase.from('community_members').insert(membersToInsert);
            if (insertError) throw insertError;
        }
      } catch (e) { console.error("Update Community Members failed:", e); throw e; }
  };

  const addPost = async (content: string, community_id?: string | null) => {
    if (!currentUser) throw new Error("User not authenticated");
    
    const originalPosts = [...posts];
    const tempPost: Post = {
        id: `temp-${Date.now()}`,
        author_id: currentUser.id,
        content,
        community_id: community_id || undefined,
        status: 'published', // Optimistically show as published
        timestamp: 'Just now',
        created_at: new Date().toISOString(),
        reactions: [],
        comments: [],
    };
    
    setPosts(prev => [tempPost, ...prev].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));

    try {
      const { error } = await supabase.from('posts').insert({ content, community_id, author_id: currentUser.id, status: currentUser.is_admin ? 'published' : 'pending' });
      if (error) throw error;
      // Real-time subscription will replace the temp post
    } catch (e) {
      console.error("Add Post failed, reverting UI:", e);
      setPosts(originalPosts); // Revert on failure
      throw e;
    }
  };
  
  const updatePost = async (updatedPost: Post) => { 
    try {
      const { error } = await supabase.from('posts').update(updatedPost).eq('id', updatedPost.id); 
      if (error) throw error; 
    } catch (e) { console.error("Update Post failed:", e); throw e; }
  };
  
  const upvoteProject = async (projectId: string, newUpvotes: number) => {
    const originalProjects = [...arenaProjects];
    // Optimistically update the UI for immediate feedback
    setArenaProjects(prevProjects =>
        prevProjects.map(p => (p.id === projectId ? { ...p, upvotes: newUpvotes } : p))
    );

    try {
        // Perform the database update without .single() to avoid crashing on 0 rows
        const { error } = await supabase
            .from('arena_projects')
            .update({ upvotes: newUpvotes })
            .eq('id', projectId);

        if (error) {
            // Revert UI on failure
            setArenaProjects(originalProjects);
            console.error("Upvote Project failed, reverting UI.", error);
            throw error;
        }
        // On success, the optimistic update is kept. Real-time subscriptions will ensure consistency.
    } catch (e) {
        // Revert on any exception
        setArenaProjects(originalProjects);
        console.error("Upvote Project failed with an exception, reverting UI.", e);
        throw e;
    }
  };
  
  const publishArenaProject = async (project: Omit<ArenaProject, 'id' | 'created_at'>) => { 
    try {
      const { error } = await supabase.from('arena_projects').insert(project); 
      if (error) throw error; 
    } catch (e) { console.error("Publish Project failed:", e); throw e; }
  };
  
  const updateArenaProjectStatus = async (projectId: string, status: string) => {
    try {
      const { error } = await supabase.from('arena_projects').update({ status }).eq('id', projectId);
      if (error) throw error;
    } catch (e) {
      console.error("Update Arena Project Status failed:", e);
      throw e;
    }
  };

  const deleteArenaProject = async (projectId: string) => {
    try {
      const { error } = await supabase.from('arena_projects').delete().eq('id', projectId);
      if (error) throw error;
    } catch (e) {
      console.error("Delete Arena Project failed:", e);
      throw e;
    }
  };

  const saveOpportunity = async (opp: Opportunity) => { 
    try {
      const { error } = await supabase.from('opportunities').upsert(opp); 
      if (error) throw error; 
    } catch (e) { console.error("Save Opportunity failed:", e); throw e; }
  };
  
  const deleteOpportunity = async (id: string) => { 
    try {
      const { error } = await supabase.from('opportunities').delete().eq('id', id); 
      if (error) throw error; 
    } catch (e) { console.error("Delete Opportunity failed:", e); throw e; }
  };

  const addRequirement = async (requirementData: Omit<Requirement, 'id' | 'created_at' | 'interested_user_ids'>) => {
    try {
      if (!currentUser) throw new Error("User not authenticated.");
      const payload = { ...requirementData, author_id: currentUser.id };
      const { error } = await supabase.from('requirements').insert(payload);
      if (error) throw error;
      // Real-time subscription will handle refetching the data.
    } catch (e) {
      console.error("Add Requirement failed:", e);
      throw e;
    }
  };

  const updateRequirements = async (updatedReqs: Requirement[]) => { /* This would be multiple upserts, not implemented */ };
  
  const savePlatformUpdate = async (update: PlatformUpdate) => { 
    try {
      const { error } = await supabase.from('platform_updates').upsert(update); 
      if (error) throw error; 
    } catch (e) { console.error("Save Platform Update failed:", e); throw e; }
  };
  
  const deletePlatformUpdate = async (id: string) => { 
    try {
      const { error } = await supabase.from('platform_updates').delete().eq('id', id); 
      if (error) throw error; 
    } catch (e) { console.error("Delete Platform Update failed:", e); throw e; }
  };
  
  const saveTestimonial = async (testimonial: Testimonial) => { 
    try {
      const { error } = await supabase.from('testimonials').upsert(testimonial); 
      if (error) throw error; 
    } catch (e) { console.error("Save Testimonial failed:", e); throw e; }
  };
  
  const deleteTestimonial = async (id: string) => { 
    try {
      const { error } = await supabase.from('testimonials').delete().eq('id', id); 
      if (error) throw error; 
    } catch (e) { console.error("Delete Testimonial failed:", e); throw e; }
  };

  const saveArenaChallenge = async (challenge: ArenaChallenge) => {
    // The incoming challenge object matches the type, which can include user-generated data.
    // We must strip those fields before sending to Supabase to match the table schema.
    const { submissions, feedback, ...challengeData } = challenge;

    // Create a mutable payload to potentially remove the ID
    const finalPayload: Partial<Omit<ArenaChallenge, 'submissions' | 'feedback'>> = { ...challengeData };

    // If the ID is an empty string (indicating a new challenge), remove it from the payload
    // so that Supabase's `gen_random_uuid()` default function is triggered on INSERT.
    if (finalPayload.id === '') {
        delete finalPayload.id;
    }

    try {
        // Use the cleaned `finalPayload` for the upsert operation.
        // `upsert` will INSERT if no `id` is present, and UPDATE if `id` is present.
        const { error } = await supabase.from('challenges').upsert(finalPayload);
        if (error) throw error;
    } catch (e) {
        console.error("Save Arena Challenge failed:", e);
        throw e;
    }
  };

  const deleteArenaChallenge = async (id: string) => {
      try {
          const { error } = await supabase.from('challenges').delete().eq('id', id);
          if (error) throw error;
      } catch (e) {
          console.error("Delete Arena Challenge failed:", e);
          throw e;
      }
  };

  const savePrize = async (prize: Partial<Prize>) => {
    try {
        const { error } = await supabase.from('prizes').upsert(prize);
        if (error) throw error;
    } catch (e) {
        console.error("Save Prize failed:", e);
        throw e;
    }
  };

  const deletePrize = async (id: string) => {
      try {
          const { error } = await supabase.from('prizes').delete().eq('id', id);
          if (error) throw error;
      } catch (e) {
          console.error("Delete Prize failed:", e);
          throw e;
      }
  };
  
  const saveLearningResource = async (resource: Partial<LearningResource>) => {
    try {
      const sanitizedPayload = {
        ...resource,
        release_date: resource.release_date === "" ? null : resource.release_date,
      };
      const { error } = await supabase.from('learning_resources').upsert(sanitizedPayload);
      if (error) throw error;
    } catch (e) {
      console.error("Save Learning Resource failed:", e);
      throw e;
    }
  };

  const deleteLearningResource = async (id: string) => {
    try {
      const { error } = await supabase.from('learning_resources').delete().eq('id', id);
      if (error) throw error;
    } catch (e) {
      console.error("Delete Learning Resource failed:", e);
      throw e;
    }
  };
  
  const saveBulkLearningResources = async (resources: Partial<LearningResource>[]) => {
      try {
          const sanitizedPayloads = resources.map(resource => ({
              ...resource,
              release_date: resource.release_date === "" || !resource.release_date ? null : resource.release_date,
          }));
          const { error } = await supabase.from('learning_resources').upsert(sanitizedPayloads);
          if (error) throw error;
      } catch (e) {
          console.error("Bulk Save Learning Resources failed:", e);
          throw e;
      }
  };

  const sendDirectMessage = async (receiverId: string, content: string) => {
    if (!currentUser) throw new Error("User not authenticated");
    const { data, error } = await supabase.from('direct_messages').insert({
        sender_id: currentUser.id,
        receiver_id: receiverId,
        content: content,
    }).select().single();

    if (error) throw error;
    
    if (data) {
        setDirectMessages(prev => [...prev, data as DirectMessage]);
    }
  };

  const markConversationAsRead = async (otherUserId: string) => {
      if (!currentUser) return;
      const { error } = await supabase
          .from('direct_messages')
          .update({ is_read: true })
          .eq('receiver_id', currentUser.id)
          .eq('sender_id', otherUserId)
          .eq('is_read', false);
      
      if (error) {
          console.error("Error marking messages as read:", error);
      } else {
          // Update local state for immediate UI feedback
          setDirectMessages(prev => prev.map(msg => 
              (msg.receiver_id === currentUser.id && msg.sender_id === otherUserId) 
              ? { ...msg, is_read: true } 
              : msg
          ));
      }
  };


  const value = {
    masterclasses, communities, posts, arenaProjects, prizes, arenaChallenges, learningResources,
    requirements, opportunities, platformUpdates, testimonials, users, notifications, promoConfig, uiConfig, marqueeConfig,
    teamTasks, teamChatMessages, workspaceActivities, workspaceMembers, directMessages,
    advertisementConfig, aiConversations, aiConversationMessages,
    saveAdvertisementConfig,
    markNotificationsAsRead,
    saveMasterclass, deleteMasterclass, applyToMasterclass, updateMasterclassApplicants,
    saveCommunity, deleteCommunity, joinCommunity, leaveCommunity, updateCommunityMembers,
    addPost, updatePost,
    upvoteProject, publishArenaProject,
    saveOpportunity, deleteOpportunity,
    addRequirement, updateRequirements,
    savePlatformUpdate, deletePlatformUpdate,
    saveTestimonial, deleteTestimonial,
    saveArenaChallenge, deleteArenaChallenge,
    savePrize, deletePrize,
    savePromoConfig, saveUiConfig, saveMarqueeConfig,
    saveLearningResource, deleteLearningResource,
    saveBulkLearningResources,
    updateArenaProjectStatus,
    deleteArenaProject,
    saveTeamTask,
    deleteTeamTask,
    sendTeamChatMessage,
    logWorkspaceActivity,
    addWorkspaceMember,
    removeWorkspaceMember,
    sendDirectMessage,
    markConversationAsRead,
    createAiConversation,
    saveAiMessage
  };

  return <DataContext.Provider value={value as any}>{children}</DataContext.Provider>;
};

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};