-- SQL updates for BOQ workflow system in hashihive CMS

-- 1. Create project assignments table
CREATE TABLE IF NOT EXISTS public.project_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    sub_admin_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE(project_id, sub_admin_id)
);

-- 2. Add progress and detail columns to the main BOQ table
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS completed_quantity NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS completed_cost NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS remaining_quantity NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS remaining_cost NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS worked_details TEXT;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS notes TEXT;

-- 3. Create BOQ progress updates tracking table
CREATE TABLE IF NOT EXISTS public.boq_updates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    version INTEGER DEFAULT 1,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'rejected')),
    submitted_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 4. Create BOQ item updates tracking table
CREATE TABLE IF NOT EXISTS public.boq_update_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    boq_update_id UUID REFERENCES public.boq_updates(id) ON DELETE CASCADE,
    boq_item_id UUID REFERENCES public.boq(id) ON DELETE CASCADE,
    completed_quantity NUMERIC DEFAULT 0,
    worked_details TEXT,
    notes TEXT,
    completed_cost NUMERIC DEFAULT 0,
    remaining_quantity NUMERIC DEFAULT 0,
    remaining_cost NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE(boq_update_id, boq_item_id)
);

-- Disable RLS for new tables
ALTER TABLE public.project_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boq_updates DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boq_update_items DISABLE ROW LEVEL SECURITY;
