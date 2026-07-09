import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabaseServer';

export async function GET() {
  try {
    // In Next.js 15+, cookies() is an async function
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('token');

    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
    const decoded = await verifyJWT(tokenCookie.value, secret);

    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Fetch fresh profile from Supabase users table
    const { data: profile, error: profileError } = await supabaseServer
      .from('users')
      .select('id, name, email, role, created_at')
      .eq('id', decoded.userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'User no longer exists' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        createdAt: profile.created_at,
      },
    });
  } catch (error) {
    console.error('Session verify API error:', error);
    return NextResponse.json(
      { error: 'Internal server error occurred.' },
      { status: 500 }
    );
  }
}
