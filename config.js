/*
  Admin login settings. Fill these in once (see SETUP.md, step 3).
  Both values come from your free Supabase project: Project Settings > API.
  The "anon public" key is safe to put here: only the admin login can save changes.
*/
window.RP_CONFIG = {
  supabaseUrl: 'https://syxaopoefagnaudtekms.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN5eGFvcG9lZmFnbmF1ZHRla21zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNDMzNjgsImV4cCI6MjExMTgxOTM2OH0.dCFJip45F0CIBhO9zv85TUiWDgbZRX5m69UK1gLrRAQ',
  bucket: 'site',    // storage bucket for photos and videos (leave as 'site')
  publicEditor: false // keep false: editing happens only on the admin subdomain
};
