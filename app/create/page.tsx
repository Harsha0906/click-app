'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createEvent } from '@/lib/firestore';
import { Loader2 } from 'lucide-react';

function CreateEventForm() {
  const router = useRouter();
  const params = useSearchParams();
  const uid = params.get('uid') || '';
  const eventId = params.get('eventId') || '';

  const [eventName, setEventName] = useState('');
  const [hostName, setHostName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Chip hover state tracker
  const [hoveredChip, setHoveredChip] = useState<number | null>(null);

  useEffect(() => {
    if (!uid || !eventId) router.replace('/');
  }, [uid, eventId, router]);

  const handleCreate = async () => {
    if (!eventName.trim()) { setError('Please enter an event name'); return; }
    if (!hostName.trim()) { setError('Please enter your name'); return; }
    setIsLoading(true);
    setError('');
    try {
      await createEvent(eventId, eventName.trim(), uid, hostName.trim());
      router.push(`/event/${eventId}`);
    } catch (e) {
      console.error(e);
      setError('Failed to create event. Please try again.');
      setIsLoading(false);
    }
  };

  const suggestions = [
    'Goa Trip 2026', 
    'Birthday Bash 🎂', 
    'Family Reunion', 
    'Farewell 2026', 
    'Offsite Meet', 
    'Diwali Dinner'
  ];

  return (
    <main style={{ 
      minHeight: '100vh', 
      backgroundColor: 'var(--cream)', 
      display: 'flex', 
      flexDirection: 'column',
      justifyContent: 'center', 
      alignItems: 'center',
      padding: '80px 24px' 
    }}>
      <div style={{ width: '100%', maxWidth: '540px' }}>
        
        {/* Back navigation */}
        <button 
          onClick={() => router.push('/')} 
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'var(--slate)', 
            cursor: 'pointer', 
            fontFamily: 'var(--font-sans)',
            fontSize: '13px', 
            fontWeight: 400,
            marginBottom: '32px', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px',
            textTransform: 'none',
            padding: 0
          }}
        >
          ← Back
        </button>

        {/* Center Card */}
        <div style={{ 
          backgroundColor: 'var(--white)',
          border: 'var(--rule-strong)',
          borderRadius: '0px',
          padding: '48px',
          boxShadow: 'none',
          position: 'relative'
        }}>
          {/* Header Area */}
          <div style={{ marginBottom: '32px' }}>
            <div style={{ marginBottom: '16px', color: 'var(--ink)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
                <circle cx="12" cy="13" r="3"/>
              </svg>
            </div>
            
            <h1 style={{ 
              fontFamily: 'var(--font-serif)', 
              fontSize: '32px', 
              fontWeight: 600, 
              color: 'var(--ink)',
              lineHeight: '1.2',
              marginBottom: '12px',
              textTransform: 'none'
            }}>
              Create Space
            </h1>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ 
                fontFamily: 'var(--font-sans)',
                fontWeight: 300,
                fontSize: '13px', 
                color: 'var(--slate)'
              }}>
                Your event code will be:
              </span>
              <span style={{ 
                fontFamily: 'var(--font-mono)', 
                fontSize: '28px', 
                fontWeight: 600, 
                color: 'var(--ink)', 
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                marginTop: '4px'
              }}>
                {eventId || '85TFFZ'}
              </span>
            </div>
          </div>

          {/* Full-width Divider bleeding into margins */}
          <hr style={{ 
            border: 'none', 
            borderTop: 'var(--rule)', 
            margin: '32px -48px' 
          }} />

          {/* Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Field 1: Event Name */}
            <div>
              <label style={{ 
                fontFamily: 'var(--font-sans)',
                fontWeight: 500,
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--slate)',
                display: 'block',
                marginBottom: '4px'
              }}>
                Event Name
              </label>
              
              <div className="editorial-input-wrapper">
                <input
                  id="event-name-input"
                  placeholder="e.g. Goa Trip 2026"
                  value={eventName}
                  onChange={(e) => { setEventName(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  maxLength={60}
                  autoFocus
                />
                <span className="underline-slide" />
              </div>

              {/* Suggestions Quick Chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
                {suggestions.map((s, idx) => (
                  <button 
                    key={s} 
                    onClick={() => setEventName(s)}
                    style={{ 
                      fontFamily: 'var(--font-sans)',
                      fontSize: '12px', 
                      fontWeight: 400,
                      border: 'var(--rule-strong)', 
                      borderRadius: '0px',
                      padding: '5px 12px',
                      backgroundColor: hoveredChip === idx ? 'var(--ink)' : 'transparent',
                      color: hoveredChip === idx ? 'var(--cream)' : 'var(--slate)',
                      cursor: 'pointer',
                      transition: 'all var(--duration-fast) var(--ease-out)',
                    }}
                    onMouseEnter={() => setHoveredChip(idx)}
                    onMouseLeave={() => setHoveredChip(null)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Field 2: Host Name */}
            <div>
              <label style={{ 
                fontFamily: 'var(--font-sans)',
                fontWeight: 500,
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--slate)',
                display: 'block',
                marginBottom: '4px'
              }}>
                Your Name
              </label>
              
              <div className="editorial-input-wrapper">
                <input
                  id="host-name-input"
                  placeholder="e.g. Harsh"
                  value={hostName}
                  onChange={(e) => { setHostName(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  maxLength={30}
                />
                <span className="underline-slide" />
              </div>
            </div>

            {error && (
              <p style={{ 
                color: 'var(--danger)', 
                fontFamily: 'var(--font-sans)',
                fontSize: '12px', 
                letterSpacing: '0.01em',
                marginTop: '-8px'
              }}>
                ⚠ {error}
              </p>
            )}

            {/* Submit Button */}
            <button 
              id="create-event-btn" 
              onClick={handleCreate} 
              disabled={isLoading}
              style={{ 
                height: '52px',
                width: '100%',
                backgroundColor: 'var(--ink)',
                color: 'var(--cream)',
                fontFamily: 'var(--font-sans)',
                fontSize: '12px',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                border: 'none',
                borderRadius: '0px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'opacity var(--duration-fast) var(--ease-out)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              {isLoading ? (
                <><Loader2 size={14} className="animate-spin" /> Creating Space...</>
              ) : (
                <>Create Space</>
              )}
            </button>
          </div>

          {/* Info note */}
          <div style={{ 
            marginTop: '32px', 
            padding: '16px', 
            backgroundColor: 'var(--cream)', 
            border: 'var(--rule)',
            borderRadius: '0px'
          }}>
            <p style={{ 
              fontFamily: 'var(--font-sans)',
              fontWeight: 300,
              fontSize: '13px', 
              color: 'var(--ink-soft)',
              lineHeight: '1.6',
              margin: 0
            }}>
              <span style={{ color: 'var(--brass)', marginRight: '6px' }}>✦</span>
              The created space will auto-expire in 7 days. Max 6 contributors can join. Photos are archived at full raw resolution on Cloudinary.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={
      <div style={{ 
        minHeight: '100vh', 
        backgroundColor: 'var(--cream)',
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        color: 'var(--slate)',
        fontFamily: 'var(--font-sans)'
      }}>
        <Loader2 size={24} className="animate-spin" />
      </div>
    }>
      <CreateEventForm />
    </Suspense>
  );
}
