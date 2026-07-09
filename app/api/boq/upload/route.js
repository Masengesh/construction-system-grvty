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

// POST: Upload BOQ items for a project (Admin only)
export async function POST(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Access denied. Admin privileges required.' }, { status: 403 });
    }

    const body = await req.json();
    const { project_id, items } = body;

    if (!project_id) {
      return NextResponse.json({ error: 'project_id is required.' }, { status: 400 });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'A non-empty list of items is required.' }, { status: 400 });
    }

    // 1. Validate fields for each item
    const formattedItems = [];
    for (const item of items) {
      const item_name = item.item_name || item['Item Name'] || item['item_name'];
      const quantity = parseFloat(item.quantity || item['Quantity'] || item['qty'] || 0);
      const unit = item.unit || item['Unit'] || '—';
      const unit_rate = parseFloat(item.unit_rate || item.unit_price || item['Unit Rate'] || item['Unit Price'] || item['rate'] || 0);
      
      if (!item_name) {
        return NextResponse.json({ error: 'Every item must have a name.' }, { status: 400 });
      }

      const total_amount = quantity * unit_rate;

      formattedItems.push({
        project_id,
        item_name,
        unit,
        quantity,
        unit_rate,
        total_amount,
        completed_quantity: 0,
        completed_cost: 0,
        remaining_quantity: quantity,
        remaining_cost: total_amount,
        status: 'approved', // Baseline items are active/approved by default
        created_by: decoded.userId,
      });
    }

    // 2. Delete existing items for the project (to overwrite)
    const { error: deleteError } = await supabaseServer
      .from('boq')
      .delete()
      .eq('project_id', project_id);

    if (deleteError) {
      console.error('Error deleting old BOQ items:', deleteError);
      return NextResponse.json({ error: 'Failed to reset existing BOQ: ' + deleteError.message }, { status: 500 });
    }

    // 3. Insert new BOQ items
    const { data, error: insertError } = await supabaseServer
      .from('boq')
      .insert(formattedItems)
      .select();

    if (insertError) {
      console.error('Error inserting BOQ items:', insertError);
      return NextResponse.json({ error: 'Failed to save BOQ items: ' + insertError.message }, { status: 500 });
    }

    // 4. Update project budget if it matches total cost (optional helper)
    const totalProjectCost = formattedItems.reduce((sum, item) => sum + item.total_amount, 0);
    await supabaseServer
      .from('projects')
      .update({ budget: totalProjectCost })
      .eq('id', project_id);

    return NextResponse.json({
      success: true,
      message: `Successfully uploaded ${data.length} BOQ items.`,
      total_cost: totalProjectCost,
      records: data
    });
  } catch (error) {
    console.error('API upload BOQ error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
