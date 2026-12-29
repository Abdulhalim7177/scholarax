import { requestHeaders } from './document-saver';

const SIZE = 600;

/** Crop a picture to a square and shrink it, so that uploads stay small. */
async function squareJpeg(file: File): Promise<Blob> {
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d');

    if (!context) {
        throw new Error('This browser cannot prepare pictures.');
    }

    // Transparent areas would otherwise turn black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, SIZE, SIZE);
    context.drawImage(
        image,
        (image.width - side) / 2,
        // Faces are usually above the middle of a tall picture.
        (image.height - side) / 3,
        side,
        side,
        0,
        0,
        SIZE,
        SIZE,
    );
    image.close();

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) =>
                blob ? resolve(blob) : reject(new Error('Empty picture.')),
            'image/jpeg',
            0.88,
        ),
    );
}

async function send(documentId: number, options: RequestInit) {
    const response = await fetch(
        `/cv-sop-builder/documents/${documentId}/photo`,
        { ...options, headers: requestHeaders() },
    );

    if (!response.ok) {
        throw new Error(`The server answered ${response.status}.`);
    }

    return ((await response.json()) as { photoUrl: string | null }).photoUrl;
}

export async function uploadPhoto(documentId: number, file: File) {
    const body = new FormData();
    body.append('photo', await squareJpeg(file), 'photo.jpg');

    return send(documentId, { method: 'POST', body });
}

export function removePhoto(documentId: number) {
    return send(documentId, { method: 'DELETE' });
}
