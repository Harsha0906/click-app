'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { signInAnonymously } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getEvent, joinEvent } from '@/lib/firestore';
import { isEventExpired } from '@/lib/utils';
import { Users, Camera, Loader2, Clock, AlertCircle } from 'lucide-react';
import type { Event } from '@/types';

export default function JoinEventPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = (params.eventId as string).toUpperCase();

  const [event, setEvent] = useState<Event | null>(null);
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const ev = await getEvent(eventId);
        if (!ev) { setNotFound(true); setIsLoading(false); return; }
        setEvent(ev);
      } catch {
        setNotFound(true);
      }
      setIsLoading(false);
    };
    load();
  }, [eventId]);

  const handleJoin = async () => {
    if (!name.trim()) { setError('Please enter your name'); return; }
    setIsJoining(true);
    setError('');
    try {
      const { user } = await signInAnonymously(auth);
      const result = await joinEvent(eventId, user.uid, name.trim());
      if (!result.success) { setError(result.error || 'Failed to join'); setIsJoining(false); return; }
      // Store name + uid in sessionStorage for use in event room
      sessionStorage.setItem(`click_uid_${eventId}`, user.uid);
      sessionStorage.setItem(`click_name_${eventId}`, name.trim());
      router.push(`/event/${eventId}`);
    } catch {
      setError('Something went wrong. Please try again.');
      setIsJoining(false);
    }
  };

  if (isLoading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Loader2 size={24} className="animate-spin" color="var(--black)" />
    </div>
  );

  if (notFound) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ padding: '48px', textAlign: 'center', maxWidth: '440px', backgroundColor: 'var(--white)' }}>
        <AlertCircle size={40} color="var(--danger)" style={{ margin: '0 auto 16px' }} />
        <h1 className="font-serif" style={{ fontSize: '24px', fontWeight: 400, marginBottom: '8px', color: 'var(--black)' }}>Space Not Found</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px', lineHeight: 1.6 }}>
          The event code <strong style={{ color: 'var(--black)', letterSpacing: '1px' }}>{eventId}</strong> does not exist or has been deleted. Please verify and try again.
        </p>
        <button className="btn-primary" onClick={() => router.push('/')} style={{ width: '100%' }}>
          Go Home
        </button>
      </div>
    </div>
  );

  if (event && isEventExpired(event.expiresAt)) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ padding: '48px', textAlign: 'center', maxWidth: '440px', backgroundColor: 'var(--white)' }}>
        <Clock size={40} color="var(--warning)" style={{ margin: '0 auto 16px' }} />
        <h1 className="font-serif" style={{ fontSize: '24px', fontWeight: 400, marginBottom: '8px', color: 'var(--black)' }}>Space Expired</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px', lineHeight: 1.6 }}>
          The space for <strong style={{ color: 'var(--black)' }}>{event.eventName}</strong> has expired. Event spaces automatically close after 7 days.
        </p>
        <button className="btn-primary" onClick={() => router.push('/')} style={{ width: '100%' }}>
          Create New Space
        </button>
      </div>
    </div>
  );

  if (!event) return null;

  const spotsLeft = 6 - event.contributorCount;

  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
      <div style={{ width: '100%', maxWidth: '460px' }}>
        <div className="card" style={{ padding: '40px', backgroundColor: 'var(--white)' }}>
          
          {/* Header & Badges */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ 
              width: 52, 
              height: 52, 
              border: '1px solid var(--black)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              margin: '0 auto 16px',
              color: 'var(--black)'
            }}>
              <Camera size={24} />
            </div>
            <h1 className="font-serif" style={{ fontSize: '26px', fontWeight: 400, marginBottom: '12px', color: 'var(--black)' }}>
              {event.eventName}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>
              You have been invited to join this shared photo space
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-accent">
                <Users size={11} /> {event.contributorCount}/6 Joined
              </span>
              {spotsLeft > 0 ? (
                <span className="badge badge-success">{spotsLeft} spot{spotsLeft !== 1 ? 's' : ''} left</span>
              ) : (
                <span className="badge badge-danger">Space Full</span>
              )}
            </div>
          </div>

          {spotsLeft === 0 ? (
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '13px', lineHeight: 1.6 }}>
                This event space has reached its maximum contributor capacity of 6 people.
              </p>
              <button className="btn-secondary" onClick={() => router.push('/')} style={{ width: '100%' }}>
                Go Home
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label className="label">
                  Your Name
                </label>
                <div className="editorial-input-wrapper">
                  <input
                    id="join-name-input"
                    placeholder="e.g. Harsh"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setError(''); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                    maxLength={30}
                    autoFocus
                  />
                  <span className="underline-slide" />
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  This name will label your uploaded photos.
                </p>
              </div>

              {error && (
                <p style={{ color: 'var(--danger)', fontSize: '12px', letterSpacing: '0.01em' }}>
                  ⚠ {error}
                </p>
              )}

              <button 
                id="join-event-submit-btn" 
                className="btn-primary" 
                onClick={handleJoin} 
                disabled={isJoining}
                style={{ padding: '14px', width: '100%' }}
              >
                {isJoining ? (
                  <><Loader2 size={16} className="animate-spin" /> Joining...</>
                ) : (
                  <><Users size={16} /> Join Shared Space</>
                )}
              </button>

              {/* Already Joined List */}
              {event.contributors.length > 0 && (
                <div style={{ marginTop: '12px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
                    Active Contributors
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {event.contributors.map((c) => (
                      <span 
                        key={c.uid} 
                        style={{ 
                          padding: '4px 10px', 
                          border: '1px solid var(--border-dark)', 
                          fontSize: '11px', 
                          color: 'var(--text-secondary)',
                          backgroundColor: 'var(--bg-alt)'
                        }}
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
