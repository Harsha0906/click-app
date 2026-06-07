import { NextRequest, NextResponse } from 'next/server';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
const archiver = require('archiver') as any;


// Initialize Firebase Admin (for server-side)
function getAdminDb() {
  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  }
  return getFirestore();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get('eventId')?.toUpperCase();

  if (!eventId) {
    return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });
  }

  try {
    const db = getAdminDb();
    const photosSnap = await db
      .collection('events')
      .doc(eventId)
      .collection('photos')
      .orderBy('uploadedAt', 'asc')
      .get();

    if (photosSnap.empty) {
      return NextResponse.json({ error: 'No photos found' }, { status: 404 });
    }

    const photos = photosSnap.docs.map((d) => d.data());

    // Stream ZIP response
    const { PassThrough } = await import('stream');
    const passThrough = new PassThrough();
    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.pipe(passThrough);

    for (const photo of photos) {
      const res = await fetch(photo.cloudinaryUrl);
      if (!res.ok) continue;
      const buffer = await res.arrayBuffer();
      const ext = photo.fileName?.split('.').pop() || 'jpg';
      const safeName = photo.fileName?.replace(/[^a-zA-Z0-9._-]/g, '_') || `photo-${photo.photoId}.${ext}`;
      archive.append(Buffer.from(buffer), { name: `${photo.uploaderName}/${safeName}` });
    }

    archive.finalize();

    const chunks: Buffer[] = [];
    for await (const chunk of passThrough) {
      chunks.push(chunk as Buffer);
    }

    const zipBuffer = Buffer.concat(chunks);

    return new NextResponse(zipBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${eventId}-photos.zip"`,
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json({ error: 'Download failed' }, { status: 500 });
  }
}
