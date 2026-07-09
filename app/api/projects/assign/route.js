import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabaseServer';

async function getAuth(req) {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get('token');
  if (!tokenCookie?.value) return { error: 'Not authenticated', status: 401 };

  const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
  const decoded = await verifyJWT(tokenCookie.value, secret);
  if (!decoded) return { error: 'Invalid or expired token', status: 401 };

  return { decoded };
}

// GET: Retrieve assignments
// Can filter by project_id (to list sub-admins) or sub_admin_id (to list projects)
export async function GET(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    const url = new URL(req.url);
    const projectId = url.searchParams.get('project_id');
    const subAdminId = url.searchParams.get('sub_admin_id');

    let query = supabaseServer.from('project_assignments').select(`
      id,
      project_id,
      sub_admin_id,
      created_at,
      projects:project_id (id, name, location, budget),
      users:sub_admin_id (id, name, email)
    `);

    if (projectId) {
      query = query.eq('project_id', projectId);
    }
    if (subAdminId) {
      query = query.eq('sub_admin_id', subAdminId);
    }

    // Sub-admins can only see their own assignments
    if (decoded.role === 'sub-admin' && decoded.userId !== subAdminId) {
      query = query.eq('sub_admin_id', decoded.userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('GET /api/projects/assign error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, assignments: data });
  } catch (error) {
    console.error('API list assignments error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}

// POST: Create a project assignment (Admin only)
export async function POST(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Access denied. Admin privileges required.' }, { status: 403 });
    }

    const body = await req.json();
    const { project_id, sub_admin_id } = body;

    if (!project_id || !sub_admin_id) {
      return NextResponse.json({ error: 'project_id and sub_admin_id are required.' }, { status: 400 });
    }

    const { data, error } = await supabaseServer
      .from('project_assignments')
      .insert([{ project_id, sub_admin_id }])
      .select()
      .single();

    if (error) {
      console.error('POST /api/projects/assign error:', error);
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Sub-admin is already assigned to this project.' }, { status: 400 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, assignment: data }, { status: 201 });
  } catch (error) {
    console.error('API create assignment error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}

// DELETE: Remove a project assignment (Admin only)
export async function DELETE(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Access denied. Admin privileges required.' }, { status: 403 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    const projectId = url.searchParams.get('project_id');
    const subAdminId = url.searchParams.get('sub_admin_id');

    let query = supabaseServer.from('project_assignments').delete();

    if (id) {
      query = query.eq('id', id);
    } else if (projectId && subAdminId) {
      query = query.eq('project_id', projectId).eq('sub_admin_id', subAdminId);
    } else {
      return NextResponse.json({ error: 'Assignment ID or both project_id and sub_admin_id required.' }, { status: 400 });
    }

    const { error } = await query;
    if (error) {
      console.error('DELETE /api/projects/assign error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API delete assignment error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
