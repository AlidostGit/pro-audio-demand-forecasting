import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { saveReviewSchema, type SaveReviewInput } from '@/ai/schemas/review-schemas';
import { API_BASE } from '@/lib/apiBase';

export async function POST(request: NextRequest) {
  try {
    const body: SaveReviewInput = await request.json();
    
    // SECURITY FIX (Jan 12, 2026): Validate input with Zod before forwarding
    const validationResult = saveReviewSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json({ 
        message: 'Invalid input data', 
        errors: validationResult.error.errors 
      }, { status: 400 });
    }

    // Forward the validated review data to the Flask backend
    const flaskResponse = await fetch(`${API_BASE}/save_review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!flaskResponse.ok) {
      const errorData = await flaskResponse.json();
      return NextResponse.json({ 
        message: 'Error saving review to backend', 
        error: errorData.error || 'Unknown error' 
      }, { status: flaskResponse.status });
    }

    const responseData = await flaskResponse.json();
    
    // Return success response with data from Flask backend
    return NextResponse.json({ 
      message: responseData.message,
      data: responseData.data
    }, { status: 200 });

  } catch (error) {
    console.error('Error processing review:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ message: 'Error processing review', error: errorMessage }, { status: 500 });
  }
}
