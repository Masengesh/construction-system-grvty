-- SQL DDL for hashihive Construction Management System
-- Paste this script into your Supabase SQL Editor and run it.

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROJECTS MODULE
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    location TEXT,
    budget NUMERIC,
    start_date DATE,
    end_date DATE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 2. TASKS MODULE
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    assigned_to TEXT,
    due_date DATE,
    priority TEXT CHECK (priority IN ('low', 'medium', 'high')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 3. BOQ MANAGEMENT MODULE
CREATE TABLE IF NOT EXISTS public.boq (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    item_name TEXT NOT NULL,
    unit TEXT,
    quantity NUMERIC,
    unit_rate NUMERIC,
    total_amount NUMERIC,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 4. MEASUREMENTS MODULE
CREATE TABLE IF NOT EXISTS public.measurements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    location TEXT,
    length NUMERIC,
    width NUMERIC,
    height NUMERIC,
    unit TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 5. LABOR TRACKING MODULE
CREATE TABLE IF NOT EXISTS public.labor (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    worker_name TEXT NOT NULL,
    trade TEXT,
    days_worked NUMERIC,
    daily_rate NUMERIC,
    total_cost NUMERIC,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 6. RESOURCES MODULE
CREATE TABLE IF NOT EXISTS public.resources (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    resource_name TEXT NOT NULL,
    category TEXT,
    quantity NUMERIC,
    unit TEXT,
    cost NUMERIC,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 7. PROCUREMENT MODULE
CREATE TABLE IF NOT EXISTS public.procurement (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    item_name TEXT NOT NULL,
    supplier TEXT,
    quantity NUMERIC,
    unit_price NUMERIC,
    total_price NUMERIC,
    order_date DATE,
    delivery_date DATE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 8. QUALITY MODULE
CREATE TABLE IF NOT EXISTS public.quality (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    inspection_type TEXT NOT NULL,
    inspector_name TEXT,
    location TEXT,
    result TEXT,
    remarks TEXT,
    inspection_date DATE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 9. FINANCE MODULE
CREATE TABLE IF NOT EXISTS public.finance (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('Income', 'Expense', 'Payment', 'Refund')),
    category TEXT,
    amount NUMERIC,
    description TEXT,
    transaction_date DATE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 10. REPORTS MODULE
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    report_type TEXT,
    content TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    admin_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Disable Row Level Security (RLS) or enable it based on your setup.
-- For simple queries and database demo matching the custom proxy.js verification,
-- we'll alter tables to disable RLS, ensuring fast API operations.
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boq DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.measurements DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.labor DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurement DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quality DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;

-- 11. PROJECT ASSIGNMENTS MODULE
CREATE TABLE IF NOT EXISTS public.project_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    sub_admin_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE(project_id, sub_admin_id)
);

-- Add progress columns to main BOQ table
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS completed_quantity NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS completed_cost NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS remaining_quantity NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS remaining_cost NUMERIC DEFAULT 0;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS worked_details TEXT;
ALTER TABLE public.boq ADD COLUMN IF NOT EXISTS notes TEXT;

-- 12. BOQ PROGRESS UPDATES MODULE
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

ALTER TABLE public.project_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boq_updates DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boq_update_items DISABLE ROW LEVEL SECURITY;

