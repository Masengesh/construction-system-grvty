import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabaseServer';

export async function GET() {
  try {
    // Check if an admin already exists in the users table
    const { data: existingAdmin, error: checkError } = await supabaseServer
      .from('users')
      .select('id, email')
      .eq('role', 'admin')
      .limit(1)
      .single();

    if (existingAdmin) {
      return NextResponse.json({
        message: 'Database already has an admin user. Seeding skipped.',
        adminEmail: existingAdmin.email,
      });
    }

    // Only proceed if no admin found (PGRST116 = no rows found, not a real error)
    if (checkError && checkError.code !== 'PGRST116') {
      console.error('Seed check error:', checkError);
      return NextResponse.json(
        { error: 'Failed to check existing admin.' },
        { status: 500 }
      );
    }

    // --- Create default Admin ---
    const adminEmail = 'bientomart@gmail.com';
    const adminPassword = 'AdminPass123';

    const { data: adminAuthData, error: adminAuthError } = await supabaseServer.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
    });

    if (adminAuthError) {
      console.error('Admin auth creation error:', adminAuthError);
      return NextResponse.json(
        { error: `Failed to create admin auth user: ${adminAuthError.message}` },
        { status: 500 }
      );
    }

    const { error: adminProfileError } = await supabaseServer
      .from('users')
      .insert([
        {
          id: adminAuthData.user.id,
          name: 'Site Administrator',
          email: adminEmail,
          role: 'admin',
        },
      ]);

    if (adminProfileError) {
      console.error('Admin profile insert error:', adminProfileError);
      await supabaseServer.auth.admin.deleteUser(adminAuthData.user.id);
      return NextResponse.json(
        { error: 'Failed to insert admin profile.' },
        { status: 500 }
      );
    }

    // --- Create default Sub-Admin ---
    const subAdminEmail = 'manager@gmail.com';
    const subAdminPassword = 'SubAdminPass123';

    const { data: subAdminAuthData, error: subAdminAuthError } = await supabaseServer.auth.admin.createUser({
      email: subAdminEmail,
      password: subAdminPassword,
      email_confirm: true,
    });

    if (subAdminAuthError) {
      console.error('Sub-admin auth creation error:', subAdminAuthError);
      return NextResponse.json(
        { error: `Failed to create sub-admin auth user: ${subAdminAuthError.message}` },
        { status: 500 }
      );
    }

    const { error: subAdminProfileError } = await supabaseServer
      .from('users')
      .insert([
        {
          id: subAdminAuthData.user.id,
          name: 'Project Manager (Sub-Admin)',
          email: subAdminEmail,
          role: 'sub-admin',
        },
      ]);

    if (subAdminProfileError) {
      console.error('Sub-admin profile insert error:', subAdminProfileError);
      await supabaseServer.auth.admin.deleteUser(subAdminAuthData.user.id);
      return NextResponse.json(
        { error: 'Failed to insert sub-admin profile.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Database seeded successfully with default users.',
      admin: {
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
      },
      subAdmin: {
        email: subAdminEmail,
        password: subAdminPassword,
        role: 'sub-admin',
      },
    });
  } catch (error) {
    console.error('Seeding error:', error);
    return NextResponse.json(
      { error: 'Internal server error during seeding.' },
      { status: 500 }
    );
  }
}
