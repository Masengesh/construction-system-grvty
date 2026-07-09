import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabaseServer';
import { signJWT } from '@/lib/auth';

export async function POST(req) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    // Authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabaseServer.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    });

    if (authError || !authData?.user) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const authUser = authData.user;

    // Fetch role and profile from public.users table
    const { data: profile, error: profileError } = await supabaseServer
      .from('users')
      .select('id, name, email, role, created_at')
      .eq('id', authUser.id)
      .single();

    if (profileError || !profile) {
      console.error('Profile fetch error:', profileError);
      return NextResponse.json(
        { error: 'User profile not found. Please contact an administrator.' },
        { status: 404 }
      );
    }

    // Sign our custom JWT with role info — used by proxy.js for fast edge-level route protection
    const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
    const payload = {
      userId: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
    };

    // JWT expires in 1 day (86400 seconds)
    const token = await signJWT(payload, secret, 86400);

    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully.',
      user: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
      },
    });

    // Set JWT in HTTP-only cookie for proxy.js route protection
    response.cookies.set({
      name: 'token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 86400, // 1 day
    });

    return response;
  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json(
      { error: 'Internal server error occurred.' },
      { status: 500 }
    );
  }
}
