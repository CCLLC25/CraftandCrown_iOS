-- Create estimates table for storing project estimates
-- Run this in your Supabase SQL Editor

CREATE TABLE public.estimates (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    estimate_number text NOT NULL UNIQUE,
    project_name text NOT NULL,
    client_name text NOT NULL,
    client_id uuid REFERENCES public.profiles(id),
    amount decimal(10,2) NOT NULL,
    status text CHECK (status IN ('draft', 'sent', 'approved', 'rejected')) DEFAULT 'draft',
    description text,
    simplywise_url text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create RLS policies for estimates
ALTER TABLE public.estimates ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view all estimates
CREATE POLICY "Users can view estimates" ON public.estimates
    FOR SELECT USING (true);

-- Policy: Users can insert estimates
CREATE POLICY "Users can insert estimates" ON public.estimates
    FOR INSERT WITH CHECK (true);

-- Policy: Users can update estimates
CREATE POLICY "Users can update estimates" ON public.estimates
    FOR UPDATE USING (true);

-- Policy: Users can delete estimates
CREATE POLICY "Users can delete estimates" ON public.estimates
    FOR DELETE USING (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER estimates_updated_at
    BEFORE UPDATE ON public.estimates
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();
