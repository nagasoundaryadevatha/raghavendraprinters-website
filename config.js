/*
  Admin login settings. Fill these in once (see SETUP.md, step 3).
  Both values come from your free Supabase project: Project Settings > API.
  The "anon public" key is safe to put here: only the admin login can save changes.
*/
window.RP_CONFIG = {
  supabaseUrl: '',   // for example 'https://abcdefghijk.supabase.co'
  anonKey: '',       // the long "anon public" key
  bucket: 'site',    // storage bucket for photos and videos (leave as 'site')
  publicEditor: false // keep false: editing happens only on the admin subdomain
};
