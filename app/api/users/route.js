import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabaseServer';

// POST: Create a user manually (Admin only)
export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('token');

    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
    const decoded = await verifyJWT(tokenCookie.value, secret);

    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json(
        { error: 'Access denied. Administrator privileges required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, email, password, role } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Name, email, password and role are required.' },
        { status: 400 }
      );
    }

    if (!['admin', 'sub-admin', 'client'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role selection.' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Create auth user via Supabase Admin API (email confirmation skipped)
    const { data: authData, error: authError } = await supabaseServer.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
    });

    if (authError) {
      console.error('Auth user creation error:', authError);
      if (authError.message?.includes('already registered') || authError.code === 'email_exists') {
        return NextResponse.json(
          { error: 'A user with this email already exists.' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: authError.message || 'Failed to create user.' },
        { status: 400 }
      );
    }

    const authUser = authData.user;

    // Insert profile into public.users table
    const { data: profile, error: profileError } = await supabaseServer
      .from('users')
      .insert([
        {
          id: authUser.id,
          name,
          email: cleanEmail,
          role,
        },
      ])
      .select()
      .single();

    if (profileError) {
      console.error('Profile insert error:', profileError);
      // Rollback: delete the auth user
      await supabaseServer.auth.admin.deleteUser(authUser.id);
      return NextResponse.json(
        { error: 'Failed to create user profile. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: `User '${profile.name}' created successfully as ${role}.`,
        user: {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          role: profile.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API create user error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}

// GET: Retrieve all users (Admin or Sub-Admin only)
export async function GET() {
  try {
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('token');

    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
    const decoded = await verifyJWT(tokenCookie.value, secret);

    if (!decoded || !['admin', 'sub-admin'].includes(decoded.role)) {
      return NextResponse.json(
        { error: 'Access denied. Unauthorized role.' },
        { status: 403 }
      );
    }

    const { data: users, error: usersError } = await supabaseServer
      .from('users')
      .select('id, name, email, role, created_at')
      .order('created_at', { ascending: false });

    if (usersError) {
      console.error('Users fetch error:', usersError);
      return NextResponse.json({ error: 'Failed to retrieve users.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, users });
  } catch (error) {
    console.error('API list users error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
