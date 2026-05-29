import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yxbtqoqnjcynkyfvsyvo.supabase.co';
// Legacy anon key provided by the user's Supabase instance
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl4YnRxb3FuamN5bmt5ZnZzeXZvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0MTU2MzAsImV4cCI6MjA5Mjk5MTYzMH0.-h5kYYCO887gT1AH17vlNlkkz5GI5l5zJi_IY_ps6kQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
