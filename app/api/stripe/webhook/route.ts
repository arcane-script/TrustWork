import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { headers } from 'next/headers';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = await headers();
  const signature = headersList.get('Stripe-Signature') as string;

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET || 'whsec_test_dummy'
    );
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as any;
        console.log(`Payment intent ${paymentIntent.id} succeeded`);
        
        const contractId = paymentIntent.metadata?.contractId;
        const milestoneId = paymentIntent.metadata?.milestoneId;
        const amount = paymentIntent.amount / 100;
        
        if (contractId) {
          const { data, error } = await supabase
            .from('escrow_transactions')
            .insert({
              contract_id: contractId,
              milestone_id: milestoneId,
              amount: amount,
              status: 'held',
              stripe_payment_intent_id: paymentIntent.id
            });
          
          console.log('escrow insert result:', data, error);
          
          if (error) {
            console.error('Failed to insert escrow transaction:', error);
          }
        } else {
          console.warn('No contractId in payment_intent metadata');
        }
        break;
      
      case 'payment_intent.payment_failed':
        const failedIntent = event.data.object as any;
        console.error(`Payment intent ${failedIntent.id} failed`);
        // Notify user logic via notification backend
        break;
        
      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
