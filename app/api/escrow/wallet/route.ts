import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get all contracts where client_id = userId
    const { data: contracts, error: contractsError } = await supabaseAdmin
      .from('contracts')
      .select('id')
      .eq('client_id', user.id);

    if (contractsError) throw contractsError;

    if (!contracts || contracts.length === 0) {
      return NextResponse.json({ totalHeld: 0 });
    }

    const contractIds = contracts.map(c => c.id);

    // Get all escrow_transactions for those contracts
    const { data: escrowTxs, error: escrowError } = await supabaseAdmin
      .from('escrow_transactions')
      .select('amount, status')
      .in('contract_id', contractIds);

    if (escrowError) throw escrowError;
    
    const totalHeld = escrowTxs
      ?.filter(tx => tx.status === 'held')
      .reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;

    return NextResponse.json({ totalHeld });
  } catch (error: any) {
    console.error('Escrow wallet API error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
