import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://mxgeidwassoregcyiimb.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_duyxMQ7Hh3ylOyZzYWQVRA_88kS_Oo8";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
