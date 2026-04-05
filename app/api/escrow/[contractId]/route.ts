import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ contractId: string }> }
) {
  const { contractId } = await params
  
  console.log('escrow API called with contractId:', contractId)
  
  if (!contractId) {
    return NextResponse.json(
      { error: 'contractId is required' }, 
      { status: 400 }
    )
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data, error } = await supabase
    .from('escrow_transactions')
    .select('*, milestones(title, amount)')
    .eq('contract_id', contractId)

  console.log('escrow query result:', data, error)

  if (error) {
    return NextResponse.json(
      { error: error.message }, 
      { status: 500 }
    )
  }

  return NextResponse.json(data)
}
