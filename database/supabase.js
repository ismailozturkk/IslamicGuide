import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://rocqhchktqbuiizlutum.supabase.co"; // Buraya not ettiğin URL
const supabaseAnonKey = "sb_publishable_gjbNTFgfRzClmJ_D5bzX2w_mA69w2HD"; // Buraya anon key

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage, // Kullanıcı giriş yaptıysa telefonda hatırlasın
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
