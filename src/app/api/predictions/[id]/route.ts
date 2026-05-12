import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/predictions/[id] - Get a single prediction record
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const record = await db.predictionRecord.findUnique({ where: { id } })
    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }
    const parsed = {
      ...record,
      factorValues: JSON.parse(record.factorValues),
      pkgValues: JSON.parse(record.pkgValues),
      optValues: JSON.parse(record.optValues),
      top3Selected: JSON.parse(record.top3Selected),
      featureVector: JSON.parse(record.featureVector),
    }
    return NextResponse.json(parsed)
  } catch (error) {
    console.error('[API /predictions/[id]] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch prediction' }, { status: 500 })
  }
}

// DELETE /api/predictions/[id] - Delete a single prediction record
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.predictionRecord.delete({ where: { id } })
    return NextResponse.json({ message: 'Record deleted' })
  } catch (error) {
    console.error('[API /predictions/[id]] DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete prediction' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
