import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/presets - List all presets
export async function GET() {
  try {
    const presets = await db.preset.findMany({
      orderBy: [{ isBuiltin: 'desc' }, { createdAt: 'desc' }],
    })

    const parsed = presets.map(p => ({
      ...p,
      factorValues: JSON.parse(p.factorValues),
      pkgValues: JSON.parse(p.pkgValues),
      optValues: JSON.parse(p.optValues),
      top3Selected: JSON.parse(p.top3Selected),
    }))

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('[API /presets] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch presets' }, { status: 500 })
  }
}

// POST /api/presets - Save a new preset
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const preset = await db.preset.create({
      data: {
        name: body.name ?? 'Untitled Preset',
        description: body.description ?? '',
        factorValues: JSON.stringify(body.factorValues ?? {}),
        pkgValues: JSON.stringify(body.pkgValues ?? {}),
        optValues: JSON.stringify(body.optValues ?? {}),
        top3Selected: JSON.stringify(body.top3Selected ?? []),
        age: body.age ?? '1',
        gender: body.gender ?? '',
        marital: body.marital ?? '',
        meaning: body.meaning ?? '',
        breed: body.breed ?? '',
        brand: body.brand ?? '',
        imgPref: body.imgPref ?? '',
        isBuiltin: body.isBuiltin ?? false,
      },
    })

    return NextResponse.json(preset, { status: 201 })
  } catch (error) {
    console.error('[API /presets] POST error:', error)
    return NextResponse.json({ error: 'Failed to save preset' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
