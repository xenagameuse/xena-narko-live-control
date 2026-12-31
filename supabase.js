import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL =
    'https://scgmtqvueqfjqpiyymyb.supabase.co';

const SUPABASE_KEY =
    'sb_publishable_lQaE-FxDDf2ed6OwaQ5gfw_Lr3xn_Ni';

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            flowType: 'pkce',
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }
);