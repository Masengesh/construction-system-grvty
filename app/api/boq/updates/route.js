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

// GET: Fetch the current active update (draft or pending) for a project
// If none exists and role is sub-admin, create a new draft from the latest approved BOQ items.
export async function GET(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    const url = new URL(req.url);
    const projectId = url.searchParams.get('project_id');

    if (!projectId) {
      return NextResponse.json({ error: 'project_id is required.' }, { status: 400 });
    }

    // 1. Fetch latest updates for project
    const { data: updates, error: fetchUpdatesError } = await supabaseServer
      .from('boq_updates')
      .select('*')
      .eq('project_id', projectId)
      .order('version', { ascending: false });

    if (fetchUpdatesError) {
      console.error('Error fetching boq_updates:', fetchUpdatesError);
      return NextResponse.json({ error: fetchUpdatesError.message }, { status: 500 });
    }

    let activeUpdate = updates.find(u => u.status === 'draft' || u.status === 'pending_approval');

    // 2. If no active draft/pending exists and user is a sub-admin, create a new draft!
    if (!activeUpdate && (decoded.role === 'sub-admin' || decoded.role === 'admin')) {
      const nextVersion = updates.length > 0 ? updates[0].version + 1 : 1;

      // Create new draft boq_updates
      const { data: newUpdate, error: createUpdateError } = await supabaseServer
        .from('boq_updates')
        .insert([{
          project_id: projectId,
          version: nextVersion,
          status: 'draft',
          submitted_by: decoded.userId
        }])
        .select()
        .single();

      if (createUpdateError) {
        console.error('Error creating new boq_update:', createUpdateError);
        return NextResponse.json({ error: createUpdateError.message }, { status: 500 });
      }

      activeUpdate = newUpdate;

      // Fetch baseline boq items for project
      const { data: boqItems, error: fetchBoqError } = await supabaseServer
        .from('boq')
        .select('*')
        .eq('project_id', projectId);

      if (fetchBoqError) {
        console.error('Error fetching boq baseline items:', fetchBoqError);
        return NextResponse.json({ error: fetchBoqError.message }, { status: 500 });
      }

      // Populate draft items in boq_update_items
      if (boqItems.length > 0) {
        const updateItems = boqItems.map(item => ({
          boq_update_id: activeUpdate.id,
          boq_item_id: item.id,
          completed_quantity: item.completed_quantity || 0,
          completed_cost: item.completed_cost || 0,
          remaining_quantity: item.remaining_quantity !== null ? item.remaining_quantity : item.quantity,
          remaining_cost: item.remaining_cost !== null ? item.remaining_cost : item.total_amount,
          worked_details: item.worked_details || '',
          notes: item.notes || '',
        }));

        const { error: insertItemsError } = await supabaseServer
          .from('boq_update_items')
          .insert(updateItems);

        if (insertItemsError) {
          console.error('Error inserting boq_update_items:', insertItemsError);
          // Rollback update creation
          await supabaseServer.from('boq_updates').delete().eq('id', activeUpdate.id);
          return NextResponse.json({ error: 'Failed to populate draft items: ' + insertItemsError.message }, { status: 500 });
        }
      }
    }

    if (!activeUpdate) {
      return NextResponse.json({ success: true, message: 'No active updates found.', activeUpdate: null, items: [] });
    }

    // 3. Fetch update items joined with baseline BOQ details
    const { data: updateItems, error: fetchUpdateItemsError } = await supabaseServer
      .from('boq_update_items')
      .select(`
        id,
        boq_update_id,
        boq_item_id,
        completed_quantity,
        completed_cost,
        remaining_quantity,
        remaining_cost,
        worked_details,
        notes,
        boq:boq_item_id (id, item_name, unit, quantity, unit_rate, total_amount)
      `)
      .eq('boq_update_id', activeUpdate.id);

    if (fetchUpdateItemsError) {
      console.error('Error fetching update items:', fetchUpdateItemsError);
      return NextResponse.json({ error: fetchUpdateItemsError.message }, { status: 500 });
    }

    // Format output to flatten properties for easier client rendering
    const formattedItems = updateItems.map(item => ({
      id: item.id,
      boq_update_id: item.boq_update_id,
      boq_item_id: item.boq_item_id,
      item_name: item.boq?.item_name,
      unit: item.boq?.unit,
      quantity: item.boq?.quantity,
      unit_rate: item.boq?.unit_rate,
      total_amount: item.boq?.total_amount,
      completed_quantity: item.completed_quantity,
      completed_cost: item.completed_cost,
      remaining_quantity: item.remaining_quantity,
      remaining_cost: item.remaining_cost,
      worked_details: item.worked_details,
      notes: item.notes,
    }));

    return NextResponse.json({
      success: true,
      activeUpdate,
      items: formattedItems
    });
  } catch (error) {
    console.error('API get boq updates error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}

// POST: Auto-save an update for a single item (Sub-Admin / PM only)
export async function POST(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    if (!['sub-admin', 'admin'].includes(decoded.role)) {
      return NextResponse.json({ error: 'Access denied. PM/Sub-Admin role required.' }, { status: 403 });
    }

    const body = await req.json();
    const { boq_update_id, boq_item_id, completed_quantity, worked_details, notes } = body;

    if (!boq_update_id || !boq_item_id) {
      return NextResponse.json({ error: 'boq_update_id and boq_item_id are required.' }, { status: 400 });
    }

    // 1. Fetch update info to verify status
    const { data: update, error: updateError } = await supabaseServer
      .from('boq_updates')
      .select('status')
      .eq('id', boq_update_id)
      .single();

    if (updateError || !update) {
      return NextResponse.json({ error: 'BOQ update submission not found.' }, { status: 404 });
    }
    if (update.status !== 'draft' && update.status !== 'rejected') {
      return NextResponse.json({ error: 'Cannot edit an update that has already been submitted for review.' }, { status: 400 });
    }

    // 2. Fetch baseline BOQ item details to perform calculations
    const { data: boqItem, error: boqItemError } = await supabaseServer
      .from('boq')
      .select('quantity, unit_rate, total_amount')
      .eq('id', boq_item_id)
      .single();

    if (boqItemError || !boqItem) {
      return NextResponse.json({ error: 'Original BOQ item not found.' }, { status: 404 });
    }

    // 3. Perform automatic calculations
    const qty = parseFloat(completed_quantity !== undefined ? completed_quantity : 0);
    const rate = boqItem.unit_rate;
    const total = boqItem.total_amount;
    const originalQty = boqItem.quantity;

    const completed_cost = qty * rate;
    const remaining_quantity = originalQty - qty;
    const remaining_cost = total - completed_cost;

    // 4. Update the item in the database
    const { data: updatedItem, error: updateItemError } = await supabaseServer
      .from('boq_update_items')
      .update({
        completed_quantity: qty,
        completed_cost,
        remaining_quantity,
        remaining_cost,
        worked_details: worked_details || '',
        notes: notes || '',
        created_at: new Date().toISOString()
      })
      .eq('boq_update_id', boq_update_id)
      .eq('boq_item_id', boq_item_id)
      .select()
      .single();

    if (updateItemError) {
      console.error('Error updating boq_update_item:', updateItemError);
      return NextResponse.json({ error: 'Auto-save failed: ' + updateItemError.message }, { status: 500 });
    }

    // 5. Also touch the boq_updates record's updated_at timestamp
    await supabaseServer
      .from('boq_updates')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', boq_update_id);

    return NextResponse.json({
      success: true,
      message: 'Item progress saved.',
      item: updatedItem
    });
  } catch (error) {
    console.error('API auto-save BOQ item error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}

// PATCH: Submit the active draft BOQ update for approval
export async function PATCH(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    if (!['sub-admin', 'admin'].includes(decoded.role)) {
      return NextResponse.json({ error: 'Access denied. PM/Sub-Admin role required.' }, { status: 403 });
    }

    const body = await req.json();
    const { boq_update_id } = body;

    if (!boq_update_id) {
      return NextResponse.json({ error: 'boq_update_id is required.' }, { status: 400 });
    }

    // Update status to pending_approval (Draft -> Submitted -> Pending Approval)
    const { data: updatedSubmission, error: submitError } = await supabaseServer
      .from('boq_updates')
      .update({
        status: 'pending_approval',
        submitted_by: decoded.userId,
        updated_at: new Date().toISOString()
      })
      .eq('id', boq_update_id)
      .select()
      .single();

    if (submitError) {
      console.error('Error submitting boq_update:', submitError);
      return NextResponse.json({ error: 'Submission failed: ' + submitError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'BOQ update successfully submitted for approval.',
      update: updatedSubmission
    });
  } catch (error) {
    console.error('API submit BOQ update error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
