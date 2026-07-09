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

// PATCH: Approve or Reject a pending BOQ update (Admin only)
export async function PATCH(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { decoded } = auth;

    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Access denied. Admin privileges required.' }, { status: 403 });
    }

    const body = await req.json();
    const { boq_update_id, status, admin_comment } = body;

    if (!boq_update_id || !status) {
      return NextResponse.json({ error: 'boq_update_id and status are required.' }, { status: 400 });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Status must be either approved or rejected.' }, { status: 400 });
    }

    // 1. Fetch the update submission
    const { data: updateSubmission, error: fetchError } = await supabaseServer
      .from('boq_updates')
      .select('*')
      .eq('id', boq_update_id)
      .single();

    if (fetchError || !updateSubmission) {
      return NextResponse.json({ error: 'BOQ update submission not found.' }, { status: 404 });
    }

    if (updateSubmission.status !== 'pending_approval') {
      return NextResponse.json({ error: 'This submission is not pending review.' }, { status: 400 });
    }

    // 2. Handle Approval - commit update items to baseline
    if (status === 'approved') {
      // Fetch all items from the submission
      const { data: updateItems, error: itemsError } = await supabaseServer
        .from('boq_update_items')
        .select('*')
        .eq('boq_update_id', boq_update_id);

      if (itemsError) {
        console.error('Error fetching update items for review approval:', itemsError);
        return NextResponse.json({ error: 'Failed to fetch update items: ' + itemsError.message }, { status: 500 });
      }

      // Loop and update baseline items
      for (const item of updateItems) {
        const { error: boqUpdateError } = await supabaseServer
          .from('boq')
          .update({
            completed_quantity: item.completed_quantity,
            completed_cost: item.completed_cost,
            remaining_quantity: item.remaining_quantity,
            remaining_cost: item.remaining_cost,
            worked_details: item.worked_details,
            notes: item.notes,
          })
          .eq('id', item.boq_item_id);

        if (boqUpdateError) {
          console.error(`Error committing item ${item.boq_item_id} to boq baseline:`, boqUpdateError);
          return NextResponse.json({ error: 'Failed to commit updates to main BOQ baseline: ' + boqUpdateError.message }, { status: 500 });
        }
      }
    }

    // 3. Update the submission status in boq_updates
    const { data: reviewedSubmission, error: reviewError } = await supabaseServer
      .from('boq_updates')
      .update({
        status,
        admin_comment: admin_comment || null,
        approved_by: decoded.userId,
        updated_at: new Date().toISOString()
      })
      .eq('id', boq_update_id)
      .select()
      .single();

    if (reviewError) {
      console.error('Error updating review status in boq_updates:', reviewError);
      return NextResponse.json({ error: 'Failed to complete review: ' + reviewError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `BOQ submission was successfully ${status}.`,
      submission: reviewedSubmission
    });
  } catch (error) {
    console.error('API review BOQ updates error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
