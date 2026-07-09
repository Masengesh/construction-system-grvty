import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabaseServer';

export async function POST(req) {
  // ---- Auth ----
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const decoded = await verifyJWT(token, process.env.JWT_SECRET);
  if (!decoded || decoded.role !== 'admin')
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

  // ---- Body ----
  const {
    name,
    description,
    location,
    budget,
    start_date,
    end_date,
    client_id,
  } = await req.json();

  if (!name || !client_id)
    return NextResponse.json({ error: 'Name and client are required' }, { status: 400 });

  const { data, error } = await supabaseServer
    .from('projects')
    .insert([
      {
        name,
        description,
        location,
        budget,
        start_date,
        end_date,
        client_id,
        created_by: decoded.userId,
      },
    ])
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true, project: data }, { status: 201 });
}