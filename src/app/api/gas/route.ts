import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, ...payload } = body;

    const gasUrl = process.env.GAS_URL;
    const gasToken = process.env.GAS_API_TOKEN;

    if (!gasUrl) {
      return NextResponse.json(
        { status: 'error', message: 'GAS_URL no está configurada en las variables de entorno' },
        { status: 500 }
      );
    }

    const payloadWithToken = {
      action,
      token: gasToken,
      ...payload,
    };

    const response = await fetch(gasUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payloadWithToken),
      redirect: 'follow',
    });

    if (!response.ok) {
      throw new Error(`Google Apps Script respondió con status ${response.status}`);
    }

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { status: 'success', raw: text };
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error en /api/gas:', error);
    return NextResponse.json(
      { status: 'error', message: error.message || 'Error interno al comunicar con GAS' },
      { status: 500 }
    );
  }
}
