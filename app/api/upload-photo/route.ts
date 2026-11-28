import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { APIException, withErrorHandling } from '@/lib/api-error';

export const POST = withErrorHandling(async (req: Request) => {
  const formData = await req.formData();
  const file = formData.get('file') as File | null;

  if (!file) {
    throw APIException.badRequest('No file provided');
  }

  // Validate MIME type - only allow image files
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ];

  if (!allowedMimeTypes.includes(file.type)) {
    throw APIException.badRequest(
      'Invalid file type. Only image files are allowed.',
      { receivedType: file.type, allowedTypes: allowedMimeTypes }
    );
  }

  // Validate file size - limit to 10MB
  const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSizeInBytes) {
    throw APIException.badRequest(
      'File too large. Maximum size allowed is 10MB.',
      { fileSize: file.size, maxSize: maxSizeInBytes }
    );
  }

  try {
    // Generate a unique filename with original extension
    const fileExt = file.name.split('.').pop() || 'png';
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const filename = `spots/${timestamp}-${randomSuffix}.${fileExt}`;

    // Upload to Vercel Blob
    const blob = await put(filename, file, {
      access: 'public',
    });

    return NextResponse.json({ 
      url: blob.url,
      filename: filename 
    });
  } catch (error) {
    console.error('Vercel Blob upload error:', error);
    throw APIException.internal(
      'Failed to upload image to storage',
      { error: error instanceof Error ? error.message : 'Unknown error' }
    );
  }
});