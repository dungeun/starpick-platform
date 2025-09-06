import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // This endpoint seems to be called but not implemented
  // Return an empty array to prevent JSON parsing errors
  return NextResponse.json([]);
}