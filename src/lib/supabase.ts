 import { createClient } from '@supabase/supabase-js'
 import { Database } from '@/types/supabase'
 
 const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
 const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
 
 if (!supabaseUrl || !supabaseAnonKey) {
-  throw new Error('Supabase URL and Anon Key must be provided in .env file');
+  const message =
+    'Supabase URL and Anon Key must be provided as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
+  console.error(message)
+
+  const el = document.createElement('div')
+  el.style.padding = '1rem'
+  el.style.textAlign = 'center'
+  el.textContent = message
+  document.body.appendChild(el)
 }
 
-export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
+export const supabase = createClient<Database>(
+  supabaseUrl || 'https://example.com',
+  supabaseAnonKey || 'public-anon-key'
+)
