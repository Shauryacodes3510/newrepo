import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://mpcidnwuqwfanamzgudh.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wY2lkbnd1cXdmYW5hbXpndWRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzMjE3NDcsImV4cCI6MjA3Njg5Nzc0N30.vPG5G7rBQyCN1VOSZxFKCSLvdwJHqYFTfeadms0HKr8";

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase URL and Anon Key must be provided.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
