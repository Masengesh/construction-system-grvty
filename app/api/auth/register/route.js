import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabaseServer';

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email and password are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // Register via Supabase Auth
    const { data: authData, error: signUpError } = await supabaseServer.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
    });

    if (signUpError) {
      console.error('Supabase sign up error:', signUpError);
      // Friendly duplicate email message
      if (signUpError.message?.includes('already registered') || signUpError.code === 'email_exists') {
        return NextResponse.json(
          { error: 'An account with this email already exists.' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: signUpError.message || 'Registration failed.' },
        { status: 400 }
      );
    }

    const authUser = authData.user;

    // Insert profile row into public.users table
    const { data: profileData, error: profileError } = await supabaseServer
      .from('users')
      .insert([
        {
          id: authUser.id,
          name,
          email: cleanEmail,
          role: 'client',
        },
      ])
      .select()
      .single();

    if (profileError) {
      console.error('Supabase profile insert error:', profileError);
      // Attempt cleanup: delete the auth user if profile creation fails
      await supabaseServer.auth.admin.deleteUser(authUser.id);
      return NextResponse.json(
        { error: 'Failed to create user profile. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: 'Client registered successfully.',
        user: {
          id: profileData.id,
          name: profileData.name,
          email: profileData.email,
          role: profileData.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Internal server error occurred.' },
      { status: 500 }
    );
  }
}
