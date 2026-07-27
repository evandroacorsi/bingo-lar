import { createReadStream, statSync } from 'fs';
import { join } from 'path';
import { Readable } from 'stream';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VIDEO_PATH = join(process.cwd(), 'app', 'patrocinadores', 'patrocinadores.mp4');

const streamVideo = (start, end, fileSize) => {
  const stream = createReadStream(VIDEO_PATH, { start, end });

  return new Response(Readable.toWeb(stream), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Content-Type': 'video/mp4',
    },
  });
};

export async function GET(request) {
  let fileSize;

  try {
    fileSize = statSync(VIDEO_PATH).size;
  } catch (error) {
    return new Response('Video nao encontrado', { status: 404 });
  }

  const range = request.headers.get('range');

  if (!range) {
    const stream = createReadStream(VIDEO_PATH);

    return new Response(Readable.toWeb(stream), {
      status: 200,
      headers: {
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
        'Content-Length': String(fileSize),
        'Content-Type': 'video/mp4',
      },
    });
  }

  const match = range.match(/bytes=(\d*)-(\d*)/);
  if (!match) {
    return new Response('Range invalido', { status: 416 });
  }

  const start = match[1] ? parseInt(match[1], 10) : 0;
  const end = match[2] ? parseInt(match[2], 10) : fileSize - 1;

  if (start >= fileSize || end >= fileSize || start > end) {
    return new Response('Range fora do video', {
      status: 416,
      headers: {
        'Content-Range': `bytes */${fileSize}`,
      },
    });
  }

  return streamVideo(start, end, fileSize);
}
