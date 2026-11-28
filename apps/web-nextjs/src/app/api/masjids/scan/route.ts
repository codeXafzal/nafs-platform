import { NextResponse } from 'next/server';
import { parseIndianMasjidText } from '@/lib/free-board-ocr';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const imageBase64: string = body.image_base64 || '';
    const mimeType: string = body.mime_type || 'image/jpeg';

    if (!imageBase64) {
      return NextResponse.json({ error: 'No image data provided' }, { status: 400 });
    }

    const formData = new URLSearchParams();
    formData.append('base64Image', `data:${mimeType};base64,${imageBase64}`);
    formData.append('language', 'eng');
    formData.append('isOverlayRequired', 'false');
    formData.append('scale', 'true');
    formData.append('isTable', 'true');
    formData.append('OCREngine', '2');

    const ocrRes = await fetch('https://api.ocr.space/parse/image', {
      method: 'POST',
      headers: {
        apikey: 'helloworld',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    if (!ocrRes.ok) {
      return NextResponse.json({ error: 'Free OCR service busy' }, { status: 502 });
    }

    const ocrJson = await ocrRes.json();
    const parsedText: string =
      ocrJson?.ParsedResults?.map((r: { ParsedText?: string }) => r.ParsedText || '').join('\n') || '';

    const extracted = parseIndianMasjidText(parsedText);
    return NextResponse.json({
      ...extracted,
      raw_text: parsedText,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'OCR extraction error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}