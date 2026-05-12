import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/predictions - List all prediction records (newest first)
export async function GET() {
  try {
    const records = await db.predictionRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    const parsed = records.map(r => ({
      ...r,
      factorValues: JSON.parse(r.factorValues),
      pkgValues: JSON.parse(r.pkgValues),
      optValues: JSON.parse(r.optValues),
      top3Selected: JSON.parse(r.top3Selected),
      featureVector: JSON.parse(r.featureVector),
    }))

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('[API /predictions] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch predictions' }, { status: 500 })
  }
}

// POST /api/predictions - Save a new prediction record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const record = await db.predictionRecord.create({
      data: {
        prediction: body.prediction ?? 0,
        predictionLabel: body.predictionLabel ?? '',
        probabilityYes: body.probabilityYes ?? 0,
        probabilityNo: body.probabilityNo ?? 0,
        confidence: body.confidence ?? 0,
        xgboostProbabilityYes: body.xgboostProbabilityYes ?? 0,
        lrProbabilityYes: body.lrProbabilityYes ?? 0,
        variantRecommendation: body.variantRecommendation ?? '',
        businessInsight: body.businessInsight ?? '',
        premiumScore: body.premiumScore ?? 0,
        clusterId: body.clusterId ?? -1,
        persona: body.persona ?? '',
        personaThai: body.personaThai ?? '',
        personaSummary: body.personaSummary ?? '',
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
        featureVector: JSON.stringify(body.featureVector ?? {}),
        pkgVisualScore: body.pkgVisualScore ?? 0,
        pkgTrustScore: body.pkgTrustScore ?? 0,
        factorHealthScore: body.factorHealthScore ?? 0,
        factorQualityScore: body.factorQualityScore ?? 0,
        overallPkgSensitivity: body.overallPkgSensitivity ?? 0,
      },
    })

    return NextResponse.json(record, { status: 201 })
  } catch (error) {
    console.error('[API /predictions] POST error:', error)
    return NextResponse.json({ error: 'Failed to save prediction' }, { status: 500 })
  }
}

// DELETE /api/predictions - Delete all prediction records
export async function DELETE() {
  try {
    await db.predictionRecord.deleteMany()
    return NextResponse.json({ message: 'All predictions deleted' })
  } catch (error) {
    console.error('[API /predictions] DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete predictions' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
