import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()

const { data, error } = await supabase
  .from('players')
  .select(`
    id,
    name,
    nickname,
    number,
    avatar_path,
    description,
    sports,
    preferred_positions,
    show_nickname
  `)
  .order('number', { ascending: true })

  if (error) {
    console.error(error)

    return NextResponse.json(
      { message: 'Error al obtener los jugadores' },
      { status: 500 },
    )
  }

  return NextResponse.json(data)
}