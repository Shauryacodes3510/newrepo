import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, StartupProfile } from '../types'; // Assuming types are correctly defined here
import { supabase } from '../supabaseClient'; // Ensure this points to your hardcoded client
import { Session, AuthError } from '@supabase/supabase-js';

// --- TYPES ---

type SignupData = {
    email: string;
    password?: string;
    options: {
        data: { [key: string]: any }; // This contains the profile metadata (full_name, role, etc.)
    }
}

interface AuthContextType {
  currentUser: User | null;
  session: Session | null;
  login: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signup: (userData: SignupData) => Promise<{ error: AuthError | null }>;
  logout: () => Promise<void>;
  updateCurrentUser: (updatedData: Partial<User>) => Promise<void>;
  saveStartupProfile: (startupData: Partial<StartupProfile>) => Promise<void>;
  sendNotification: (targetUserId: string | 'all', text: string) => Promise<void>;
  followUser: (userIdToFollow: string) => Promise<void>;
  unfollowUser: (userIdToUnfollow: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- PROVIDER ---

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Define the comprehensive select query for user profiles
  const selectQuery = '*, startup:startups(*), joined_communities:community_members(community_id), following:followers!follower_id(following_id), followers:followers!following_id(follower_id)';

  // Helper function to fetch and set the current user profile
  const fetchUserProfile = async (userId: string) => {
    // FIX: Introduce a retry loop to handle the race condition between auth trigger and profile DB commit.
    for (let i = 0; i < 3; i++) {
        // ⚠️ FIX 1: Use .maybeSingle() to prevent PGRST116 error (0 rows) if profile hasn't been created yet.
        const { data: profile, error } = await supabase
            .from('profiles')
            .select(selectQuery)
            .eq('id', userId)
            .maybeSingle(); 

        if (error && error.code !== 'PGRST116') { 
            console.error(`Genuine DB Error fetching user profile (attempt ${i + 1}):`, error);
            if (i === 2) return null; // Exit after max retries
        }
        
        if (profile) {
            // Flatten the complex objects for easier access
            const startupData = Array.isArray(profile.startup) ? profile.startup[0] : profile.startup;
            const joinedCommunitiesIds = (profile as any).joined_communities?.map((c: any) => c.community_id) || [];
            const followingIds = (profile as any).following?.map((f: any) => f.following_id) || [];
            const followerIds = (profile as any).followers?.map((f: any) => f.follower_id) || [];
            
            return { 
                ...profile, 
                startup: startupData, 
                joined_communities: joinedCommunitiesIds, 
                following: followingIds, 
                followers: followerIds 
            } as User;
        }

        // If profile is null (but no critical error), wait before retrying (race condition fix)
        if (i < 2) {
            await new Promise(resolve => setTimeout(resolve, 500 * (i + 1))); // Wait 0.5s, then 1s
        }
    }
    
    return null; 
  };

  useEffect(() => {
    const getInitialSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);

        if (session?.user) {
            const userProfile = await fetchUserProfile(session.user.id);
            if (userProfile) {
                setCurrentUser(userProfile);
            }
        }
        setLoading(false);
    };

    getInitialSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session?.user) {
         // This call now includes the retry logic
         const userProfile = await fetchUserProfile(session.user.id);
         if (userProfile) {
             setCurrentUser(userProfile);
         }
      } else {
        setCurrentUser(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signup = async (userData: SignupData) => {
    const { email, password, options } = userData;
    const data = options.data;
    
    if (!password) {
        return { error: { message: "Password is required for signup." } as AuthError };
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { 
            full_name: data.full_name,
            username: data.username,
        },
      }
    });

    if (authError) {
        console.error("Auth signup error:", authError);
        return { error: authError };
    }

    if (authData.user && authData.session) {
        // Create a temporary user object immediately to render the app without waiting for the DB.
        // FIX: Explicitly map properties from `data` to satisfy the User type.
        // The `data` object from the signup options has a loose type, so this avoids a TypeScript error.
        const tempUser: User = {
            id: authData.user.id,
            email: authData.user.email!,
            username: data.username,
            full_name: data.full_name,
            role: data.role,
            institution: data.institution,
            degree: data.degree,
            education_level: data.education_level,
            graduation_year: data.graduation_year,
            skills: data.skills,
            interests: data.interests,
            is_admin: data.is_admin,
            bio: data.bio,
            profile_picture_url: data.profile_picture_url,
            location: data.location,
            // Provide default values for non-nullable array fields not in the form
            xp: 0,
            badges: [],
            upvoted_projects: [],
            mvp_projects: [],
            joined_communities: [],
            followers: [],
            following: [],
            status: 'active',
        };
        
        // Set the user and session immediately to bypass the main loading screen in App.tsx
        setCurrentUser(tempUser);
        setSession(authData.session);

        // Perform the database upsert in the background.
        // This won't block the UI. The onAuthStateChange listener will eventually
        // pick up the fully-formed profile and update the state seamlessly.
        const { full_name, username, email: _, password: __, ...profileData } = data;
        const profilePayload = {
            ...profileData, 
            id: authData.user.id,
            email: email,
            updated_at: new Date().toISOString(),
            full_name: full_name, 
            username: username,
        };

        supabase
            .from('profiles')
            .upsert(profilePayload, { onConflict: 'id' })
            .then(({ error: profileError }) => {
                if (profileError) {
                    console.error("Background profile creation failed:", profileError);
                }
            });

        return { error: null };
    }
    
    // Fallback error
    return { error: authError || { message: "Signup failed to return a user session." } as AuthError };
  };


  const logout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setSession(null);
  };
  
  const updateCurrentUser = async (updatedData: Partial<User>) => {
    if (!currentUser) throw new Error("No user is logged in.");
    
    const originalUser = currentUser;
    // 1. Optimistic UI update
    setCurrentUser(prev => prev ? { ...prev, ...updatedData } : null);

    try {
      // 2. Separate profile data from relational/derived data
      const { startup, joined_communities, followers, following, ...profileData } = updatedData;

      // 3. Update the database if there's profile data to update
      if (Object.keys(profileData).length > 0) {
          const { error } = await supabase.from('profiles').update(profileData).eq('id', originalUser.id);
          if (error) throw error; // This will be caught by the catch block
      }
    } catch (error) {
        // 4. Revert UI on failure
        setCurrentUser(originalUser);
        console.error("Failed to update user profile in DB, reverting UI.", error);
        throw error; // Re-throw for the caller to handle
    }
  };

  const saveStartupProfile = async (startupData: Partial<StartupProfile>) => {
    if (!currentUser) throw new Error("No user is logged in.");

    const payload: Partial<StartupProfile> & { user_id: string, team_members?: string[] | string, customer_acquisition_channels?: string[] | string } = {
      ...startupData,
      user_id: currentUser.id,
    };
    
    // Convert comma-separated strings to arrays for TEXT[] columns
    if (typeof payload.team_members === 'string') {
      payload.team_members = payload.team_members.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (typeof payload.customer_acquisition_channels === 'string') {
      payload.customer_acquisition_channels = payload.customer_acquisition_channels.split(',').map(s => s.trim()).filter(Boolean);
    }

    // Using upsert with onConflict on 'user_id' handles both creation and updates.
    const { data, error } = await supabase
      .from('startups')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) {
      throw error;
    }
    
    // Update the local currentUser state to reflect the change immediately.
    if (data) {
      await updateCurrentUser({ startup: data as StartupProfile });
    }
  };
  
  const followUser = async (userIdToFollow: string) => {
    if (!currentUser) throw new Error("User not logged in");
    
    const { error } = await supabase.from('followers').insert({
      follower_id: currentUser.id,
      following_id: userIdToFollow,
    });

    if (error) {
        console.error('Error following user:', error);
        throw error;
    }
    
    const newFollowing = [...(currentUser.following || []), userIdToFollow];
    setCurrentUser(prev => prev ? { ...prev, following: newFollowing } : null);
  };
  
  const unfollowUser = async (userIdToUnfollow: string) => {
     if (!currentUser) throw new Error("User not logged in");

    const { error } = await supabase.from('followers')
      .delete()
      .match({
        follower_id: currentUser.id,
        following_id: userIdToUnfollow,
      });

    if (error) {
        console.error('Error unfollowing user:', error);
        throw error;
    }

    const newFollowing = (currentUser.following || []).filter(id => id !== userIdToUnfollow);
    setCurrentUser(prev => prev ? { ...prev, following: newFollowing } : null);
  };

  const sendNotification = async (targetUserId: string | 'all', text: string) => {
    if (targetUserId === 'all') {
        const { error } = await supabase.rpc('broadcast_notification', {
            notification_message: text,
        });
        if (error) {
            console.error('Error broadcasting notification via RPC:', error);
            throw error; 
        }
    } else {
        const { error } = await supabase.rpc('send_notification_to_user', {
            target_user_id: targetUserId,
            notification_message: text,
        });
        if (error) {
            console.error('Error sending single notification:', error);
            throw error;
        }
    }
  };

  const value = {
    currentUser,
    session,
    login,
    signup,
    logout,
    updateCurrentUser,
    saveStartupProfile,
    followUser,
    unfollowUser,
    sendNotification,
  };

  return <AuthContext.Provider value={value as any}>{!loading && children}</AuthContext.Provider>;
};

// --- HOOK ---

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};