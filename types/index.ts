export interface Contributor {
  uid: string;
  name: string;
  joinedAt: number;
  photoCount: number;
}

export interface Event {
  eventId: string;
  eventName: string;
  hostId: string;
  createdAt: number;
  expiresAt: number;
  contributorCount: number;
  contributors: Contributor[];
}

export interface Photo {
  photoId: string;
  uploaderUid: string;
  uploaderName: string;
  cloudinaryUrl: string;
  cloudinaryPublicId: string;
  uploadedAt: number;
  fileName: string;
  width?: number;
  height?: number;
}

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
}
