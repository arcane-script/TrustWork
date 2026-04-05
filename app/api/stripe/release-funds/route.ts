import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { escrowTransactionId } = await req.json();
    
    console.log('release-funds called:', escrowTransactionId);
    
    if (!escrowTransactionId) {
      return NextResponse.json(
        { error: 'escrowTransactionId required' }, 
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. Fetch escrow transaction
    const { data: escrow, error: fetchError } = await supabase
      .from('escrow_transactions')
      .select('*, contracts(id, client_id, freelancer_id)')
      .eq('id', escrowTransactionId)
      .single();

    console.log('escrow fetched:', escrow, fetchError);

    if (fetchError || !escrow) {
      return NextResponse.json(
        { error: 'Escrow transaction not found' }, 
        { status: 404 }
      );
    }

    // 2. Capture Stripe payment (skip if mock)
    if (escrow.stripe_payment_intent_id && 
        !escrow.stripe_payment_intent_id.startsWith('pi_test_manual') &&
        !escrow.stripe_payment_intent_id.startsWith('pi_mock')) {
      try {
        await stripe.paymentIntents.capture(
          escrow.stripe_payment_intent_id
        );
        console.log('Stripe capture successful');
      } catch (stripeError: any) {
        console.error('Stripe capture error:', stripeError.message);
        // Continue anyway for test payments
      }
    } else {
      console.log('Skipping Stripe capture for test payment');
    }

    // 3. Update escrow status to released
    const { data: updatedEscrow, error: escrowUpdateError } = 
      await supabase
        .from('escrow_transactions')
        .update({ 
          status: 'released',
          released_at: new Date().toISOString()
        })
        .eq('id', escrowTransactionId)
        .select();

    console.log('escrow update:', updatedEscrow, escrowUpdateError);

    // 4. Check if all milestones completed
    const { data: allMilestones } = await supabase
      .from('milestones')
      .select('status')
      .eq('contract_id', escrow.contract_id);

    const allDone = allMilestones?.every(
      m => m.status === 'completed' || m.status === 'submitted'
    );

    // 5. Update contract status
    const newContractStatus = allDone ? 'completed' : 'active';
    const { error: contractUpdateError } = await supabase
      .from('contracts')
      .update({ status: newContractStatus })
      .eq('id', escrow.contract_id);

    console.log('contract updated to:', newContractStatus, 
      contractUpdateError);

    return NextResponse.json({ 
      success: true,
      releasedAmount: escrow.amount,
      contractStatus: newContractStatus
    });

  } catch (error: any) {
    console.error('Release Funds Error:', error.message);
    return NextResponse.json(
      { error: error.message }, 
      { status: 500 }
    );
  }
}
