import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  arrayUnion,
  increment,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Event, Photo, Contributor } from '@/types';

// Create a new event
export async function createEvent(
  eventId: string,
  eventName: string,
  hostId: string,
  hostName: string
): Promise<void> {
  const now = Date.now();
  const expiresAt = now + 7 * 24 * 60 * 60 * 1000; // 7 days

  const host: Contributor = {
    uid: hostId,
    name: hostName,
    joinedAt: now,
    photoCount: 0,
  };

  await setDoc(doc(db, 'events', eventId), {
    eventId,
    eventName,
    hostId,
    createdAt: now,
    expiresAt,
    contributorCount: 1,
    contributors: [host],
  });
}

// Get event by ID
export async function getEvent(eventId: string): Promise<Event | null> {
  const snap = await getDoc(doc(db, 'events', eventId));
  if (!snap.exists()) return null;
  return snap.data() as Event;
}

// Join an event as contributor
export async function joinEvent(
  eventId: string,
  uid: string,
  name: string
): Promise<{ success: boolean; error?: string }> {
  const event = await getEvent(eventId);
  if (!event) return { success: false, error: 'Event not found' };
  if (Date.now() > event.expiresAt) return { success: false, error: 'This event has expired' };
  if (event.contributorCount >= 6) return { success: false, error: 'This event is full (max 6 contributors)' };

  // Check if already a contributor
  const existing = event.contributors.find((c) => c.uid === uid);
  if (existing) return { success: true }; // Already joined

  const contributor: Contributor = {
    uid,
    name,
    joinedAt: Date.now(),
    photoCount: 0,
  };

  await updateDoc(doc(db, 'events', eventId), {
    contributors: arrayUnion(contributor),
    contributorCount: increment(1),
  });

  return { success: true };
}

// Add a photo record
export async function addPhoto(
  eventId: string,
  uploaderUid: string,
  uploaderName: string,
  cloudinaryUrl: string,
  cloudinaryPublicId: string,
  fileName: string
): Promise<void> {
  const photosRef = collection(db, 'events', eventId, 'photos');
  await addDoc(photosRef, {
    uploaderUid,
    uploaderName,
    cloudinaryUrl,
    cloudinaryPublicId,
    fileName,
    uploadedAt: Date.now(),
  });

  // Increment contributor photo count
  const eventRef = doc(db, 'events', eventId);
  const eventSnap = await getDoc(eventRef);
  if (eventSnap.exists()) {
    const data = eventSnap.data() as Event;
    const updatedContributors = data.contributors.map((c) =>
      c.uid === uploaderUid ? { ...c, photoCount: c.photoCount + 1 } : c
    );
    await updateDoc(eventRef, { contributors: updatedContributors });
  }
}

// Subscribe to photos (real-time)
export function subscribeToPhotos(
  eventId: string,
  callback: (photos: Photo[]) => void
): Unsubscribe {
  const photosRef = collection(db, 'events', eventId, 'photos');
  const q = query(photosRef, orderBy('uploadedAt', 'desc'));

  return onSnapshot(q, (snapshot) => {
    const photos: Photo[] = snapshot.docs.map((d) => ({
      photoId: d.id,
      ...(d.data() as Omit<Photo, 'photoId'>),
    }));
    callback(photos);
  });
}

// Subscribe to event (real-time)
export function subscribeToEvent(
  eventId: string,
  callback: (event: Event | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, 'events', eventId), (snap) => {
    if (!snap.exists()) { callback(null); return; }
    callback(snap.data() as Event);
  });
}
