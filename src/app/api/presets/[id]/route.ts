import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// DELETE /api/presets/[id] - Delete a preset
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.preset.delete({ where: { id } })
    return NextResponse.json({ message: 'Preset deleted' })
  } catch (error) {
    console.error('[API /presets/[id]] DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete preset' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
