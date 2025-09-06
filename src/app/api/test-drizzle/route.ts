import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Drizzle ORM test endpoint disabled',
    note: 'This endpoint has been temporarily disabled due to PostgreSQL configuration conflicts. The main application continues to work normally using the alternative database layer.',
    timestamp: new Date().toISOString(),
  });
}