import { createClient } from '@supabase/supabase-js'

// 末尾にスペースなどが入らないよう注意してください
const supabaseUrl = 'https://nibnrmwgyswhcyvbmyrn.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5pYm5ybXdneXN3aGN5dmJteXJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwNTcxMjksImV4cCI6MjA4OTYzMzEyOX0.JnNSlhXY2D61ygxs5w1VYmSDV6x4CWsM7D90RT_Q5nk'

export const supabase = createClient(supabaseUrl, supabaseKey)