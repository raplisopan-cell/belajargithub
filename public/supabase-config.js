window.RAPLIART_SUPABASE_URL = 
"https://xlwimhrbspbsbogcbnaf.supabase.co";

window.RAPLIART_SUPABASE_ANON_KEY = 
"sb_publishable_6W8pObWAkOffs6PnW9wZdg_Cu2uxLOz";

const supabaseClient = window.supabase.createClient(
    window.RAPLIART_SUPABASE_URL,
    window.RAPLIART_SUPABASE_ANON_KEY
);

window.supabaseClient = supabaseClient;