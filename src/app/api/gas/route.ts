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
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      if (text.trim() === 'true') {
        data = { status: 'success', data: { valid: true } };
      } else if (text.trim() === 'false') {
        data = { status: 'success', data: { valid: false } };
      } else {
        data = { status: 'success', raw: text };
      }
    }

    if (action === 'verify_pin') {
      if (data && typeof data === 'object') {
        const obj = data as Record<string, unknown>;
        if (!obj.status && !obj.data) {
          if ('valid' in obj || 'success' in obj) {
            data = { status: 'success', data: obj };
          } else if (typeof obj.valid === 'boolean') {
            data = { status: 'success', data: { valid: obj.valid } };
          }
        } else if (obj.status === 'success' && !obj.data && ('valid' in obj || 'success' in obj)) {
          data = { status: 'success', data: obj };
        }
      } else if (typeof data === 'boolean') {
        data = { status: 'success', data: { valid: data } };
      }
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : 'Error interno al comunicar con GAS';
    console.error('Error en /api/gas:', error);
    return NextResponse.json(
      { status: 'error', message: errMessage },
      { status: 500 }
    );
  }
}
