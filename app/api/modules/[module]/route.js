import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabaseServer';
import { VALID_TABLES } from '@/lib/moduleConfig';

// Resolve the Supabase table name from the module slug
// Module slug = table name in this project (projects, tasks, boq, etc.)
function getTable(module) {
  if (!VALID_TABLES.has(module)) return null;
  return module;
}

async function getAuth(req) {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get('token');
  if (!tokenCookie?.value) return { error: 'Not authenticated', status: 401 };

  const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
  const decoded = await verifyJWT(tokenCookie.value, secret);
  if (!decoded) return { error: 'Invalid or expired token', status: 401 };

  return { decoded };
}

// GET — List records (role-filtered)
export async function GET(req, { params }) {
  const { module } = await params;
  const table = getTable(module);
  if (!table) return NextResponse.json({ error: 'Invalid module.' }, { status: 400 });

  const auth = await getAuth(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { decoded } = auth;

  let query = supabaseServer.from(table).select('*').order('created_at', { ascending: false });

  if (decoded.role === 'client') {
    // Clients only see approved records
    query = query.eq('status', 'approved');
  } else if (decoded.role === 'sub-admin') {
    // Sub-admins see only their own records
    query = query.eq('created_by', decoded.userId);
  }
  // Admins see all records

  const { data, error } = await query;
  if (error) {
    console.error(`GET /${table} error:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, records: data });
}

// POST — Create record (Sub-Admin only)
export async function POST(req, { params }) {
  const { module } = await params;
  const table = getTable(module);
  if (!table) return NextResponse.json({ error: 'Invalid module.' }, { status: 400 });

  const auth = await getAuth(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { decoded } = auth;

  if (!['sub-admin', 'admin'].includes(decoded.role)) {
    return NextResponse.json({ error: 'Only sub-admins or admins can create records.' }, { status: 403 });
  }

  const body = await req.json();

  // Remove any id / system fields from the body to avoid injection
  const { id, created_at, approved_by, admin_comment, ...safeBody } = body;

  const record = {
    ...safeBody,
    created_by: decoded.userId,
    status: 'pending',
  };

  const { data, error } = await supabaseServer
    .from(table)
    .insert([record])
    .select()
    .single();

  if (error) {
    console.error(`POST /${table} error:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, record: data }, { status: 201 });
}

// PATCH — Admin: approve/reject with comment | Sub-Admin: edit own pending/rejected record
export async function PATCH(req, { params }) {
  const { module } = await params;
  const table = getTable(module);
  if (!table) return NextResponse.json({ error: 'Invalid module.' }, { status: 400 });

  const auth = await getAuth(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { decoded } = auth;

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Record ID required.' }, { status: 400 });

  const body = await req.json();

  if (decoded.role === 'admin') {
    // Admin: can update status + comment
    const { status, admin_comment } = body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status value.' }, { status: 400 });
    }

    const { data, error } = await supabaseServer
      .from(table)
      .update({
        status,
        admin_comment: admin_comment || null,
        approved_by: decoded.userId,
      })
      .eq('id', id)
      .select();
    // Ensure we have a single record
    const record = Array.isArray(data) ? data[0] : data;
    if (!record) {
      return NextResponse.json({ error: 'Record not found after update.' }, { status: 404 });
    }

    if (error) {
      console.error(`PATCH admin /${table} error:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, record });
  }

  if (decoded.role === 'sub-admin') {
    // Sub-admin: can only edit own records that are pending or rejected
    const { data: existing } = await supabaseServer
      .from(table)
      .select('created_by, status')
      .eq('id', id)
      .single();

    if (!existing) return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    if (existing.created_by !== decoded.userId) {
      return NextResponse.json({ error: 'You can only edit your own records.' }, { status: 403 });
    }
    if (!['pending', 'rejected'].includes(existing.status)) {
      return NextResponse.json({ error: 'Only pending or rejected records can be edited.' }, { status: 400 });
    }

    const { id: _id, created_at, approved_by, admin_comment, status, created_by, ...safeBody } = body;

    const { data, error } = await supabaseServer
      .from(table)
      .update({ ...safeBody, status: 'pending' }) // Re-submit as pending after edit
      .eq('id', id)
      .select();
    const record = Array.isArray(data) ? data[0] : data;
    if (!record) {
      return NextResponse.json({ error: 'Record not found after edit.' }, { status: 404 });
    }

    if (error) {
      console.error(`PATCH subadmin /${table} error:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, record });
  }

  return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
}

// DELETE — Sub-Admin: own pending records | Admin: any record
export async function DELETE(req, { params }) {
  const { module } = await params;
  const table = getTable(module);
  if (!table) return NextResponse.json({ error: 'Invalid module.' }, { status: 400 });

  const auth = await getAuth(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { decoded } = auth;

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Record ID required.' }, { status: 400 });

  if (decoded.role === 'sub-admin') {
    const { data: existing } = await supabaseServer
      .from(table)
      .select('created_by, status')
      .eq('id', id)
      .single();

    if (!existing) return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    if (existing.created_by !== decoded.userId) {
      return NextResponse.json({ error: 'You can only delete your own records.' }, { status: 403 });
    }
    if (existing.status !== 'pending') {
      return NextResponse.json({ error: 'Only pending records can be deleted.' }, { status: 400 });
    }
  } else if (decoded.role !== 'admin') {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  }

  const { error } = await supabaseServer.from(table).delete().eq('id', id);
  if (error) {
    console.error(`DELETE /${table} error:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
