import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create client even if env vars are missing for development
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder-key'
);

// Check if Supabase is properly configured
export const isSupabaseConfigured = () => {
  return !!(supabaseUrl && supabaseAnonKey && 
    supabaseUrl !== 'https://placeholder.supabase.co' && 
    supabaseAnonKey !== 'placeholder-key');
};

export type Employee = {
  id: string;
  name: string;
  email?: string;
  created_at: string;
  updated_at: string;
};

export type DebitHead = {
  head: string;
  amount: number;
};

export type Voucher = {
  id: string;
  voucher_no: string;
  date: string;
  credit_entity: string;
  debit_heads: DebitHead[];
  prepared_by?: string;
  approved_by?: string;
  total_amount: number;
  financial_year: string;
  serial_number: number;
  created_at: string;
  updated_at: string;
  employee?: Employee;
};