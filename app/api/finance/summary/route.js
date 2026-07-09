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

// GET: Retrieve financial summary for a project
export async function GET(req) {
  try {
    const auth = await getAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const url = new URL(req.url);
    const projectId = url.searchParams.get('project_id');

    if (!projectId) {
      return NextResponse.json({ error: 'project_id is required.' }, { status: 400 });
    }

    // 1. Fetch project details
    const { data: project, error: projectError } = await supabaseServer
      .from('projects')
      .select('name, budget')
      .eq('id', projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    const budget = parseFloat(project.budget || 0);

    // 2. Fetch BOQ items for project to calculate total cost, completed cost, remaining cost
    const { data: boqItems, error: boqError } = await supabaseServer
      .from('boq')
      .select('total_amount, completed_cost, remaining_cost')
      .eq('project_id', projectId);

    if (boqError) {
      console.error('Error fetching BOQ for finance summary:', boqError);
      return NextResponse.json({ error: boqError.message }, { status: 500 });
    }

    let totalProjectCost = 0;
    let completedCost = 0;
    let remainingCost = 0;

    boqItems.forEach(item => {
      totalProjectCost += parseFloat(item.total_amount || 0);
      completedCost += parseFloat(item.completed_cost || 0);
      remainingCost += parseFloat(item.remaining_cost || 0);
    });

    // 3. Fetch finance table transactions (Expenses and Payments)
    const { data: transactions, error: financeError } = await supabaseServer
      .from('finance')
      .select('transaction_type, amount, status')
      .eq('project_id', projectId);

    if (financeError) {
      console.error('Error fetching finance transactions:', financeError);
      return NextResponse.json({ error: financeError.message }, { status: 500 });
    }

    let expensesTotal = 0;
    let paymentsTotal = 0;

    transactions.forEach(t => {
      // Only count approved transactions (or pending ones, but let's count approved/pending or just approved)
      // Since it's finance tracking, approved is standard, but let's count any except rejected
      if (t.status !== 'rejected') {
        const amount = parseFloat(t.amount || 0);
        if (t.transaction_type === 'Expense') {
          expensesTotal += amount;
        } else if (t.transaction_type === 'Payment') {
          paymentsTotal += amount;
        }
      }
    });

    // Calculate budget usage percentage
    // Budget usage (%) = (Completed Cost / Project Budget) * 100
    const budgetUsagePercent = budget > 0 ? (completedCost / budget) * 100 : 0;

    // Calculate overall completion percentage
    // Completion (%) = (Completed Cost / Total Project Cost) * 100
    const completionPercent = totalProjectCost > 0 ? (completedCost / totalProjectCost) * 100 : 0;

    // Determine payment status
    // Unpaid, Partially Paid, Fully Paid
    let paymentStatus = 'Unpaid';
    if (paymentsTotal > 0) {
      if (paymentsTotal >= totalProjectCost) {
        paymentStatus = 'Fully Paid';
      } else {
        paymentStatus = 'Partially Paid';
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        project_name: project.name,
        budget,
        total_project_cost: totalProjectCost,
        completed_cost: completedCost,
        remaining_cost: remainingCost,
        expenses_total: expensesTotal,
        payments_total: paymentsTotal,
        budget_usage_percent: Math.min(100, Math.max(0, budgetUsagePercent)),
        completion_percent: Math.min(100, Math.max(0, completionPercent)),
        payment_status: paymentStatus
      }
    });
  } catch (error) {
    console.error('API finance summary error:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
