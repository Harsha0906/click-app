'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getEvent } from '@/lib/firestore';
import { ArrowRight, Loader2 } from 'lucide-react';

export default function JoinPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleJoinEvent = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) { setJoinError('Please enter an event code'); return; }
    setIsJoining(true);
    setJoinError('');
    try {
      const event = await getEvent(code);
      if (!event) { 
        setJoinError('Event not found. Check the code and try again.'); 
        setIsJoining(false); 
        return; 
      }
      if (Date.now() > event.expiresAt) { 
        setJoinError('This event has expired.'); 
        setIsJoining(false); 
        return; 
      }
      router.push(`/event/${code}/join`);
    } catch {
      setJoinError('Something went wrong. Try again.');
      setIsJoining(false);
    }
  };

  const condensedFeatures = [
    { num: '01', title: 'Original Quality', desc: 'Photos stored at full resolution. No compression.' },
    { num: '02', title: 'QR Code Access', desc: 'Scan to join instantly. No app download needed.' },
    { num: '03', title: 'Up to 6 Contributors', desc: 'Collaborative spaces with separate albums.' }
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
      
      {/* Centered Join Form Container */}
      <div style={{ width: '100%', maxWidth: '600px', textAlign: 'center', margin: 'auto 0' }}>
        <h1 style={{ 
          fontFamily: 'var(--font-display)', 
          fontSize: 'clamp(44px, 6vw, 64px)', 
          fontWeight: 400, 
          color: 'var(--ink)', 
          marginBottom: '16px',
          textTransform: 'none',
          letterSpacing: '-0.02em'
        }}>
          Join Active Space
        </h1>
        
        <p style={{ 
          fontFamily: 'var(--font-sans)', 
          fontWeight: 300, 
          fontSize: '16px', 
          color: 'var(--slate)', 
          marginBottom: '40px',
          lineHeight: 1.5
        }}>
          Enter the unique 6-character access code provided by your event host
        </p>

        {/* Square Code Input + Button */}
        <div style={{ display: 'flex', alignItems: 'center', width: '100%', maxWidth: '480px', margin: '0 auto', gap: '12px' }}>
          <div className="editorial-input-wrapper" style={{ flex: 1 }}>
            <input
              id="join-event-input"
              placeholder="E.G. GOA27X"
              value={joinCode}
              onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setJoinError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleJoinEvent()}
              maxLength={6}
              style={{
                backgroundColor: 'var(--white)',
                height: '64px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                fontSize: '32px',
                letterSpacing: '0.2em',
                textAlign: 'center',
                textTransform: 'uppercase',
                padding: '20px 24px',
                borderBottom: '1.5px solid var(--border-dark)'
              }}
            />
            <span className="underline-slide" />
          </div>
          <button 
            id="join-event-btn" 
            onClick={handleJoinEvent} 
            disabled={isJoining}
            style={{ 
              width: '64px', 
              height: '64px', 
              backgroundColor: 'var(--ink)', 
              color: 'var(--cream)',
              border: 'none',
              borderRadius: '0px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'opacity var(--duration-fast) var(--ease-out)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            {isJoining ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={20} />}
          </button>
        </div>

        {joinError && (
          <p style={{ 
            color: 'var(--danger)', 
            fontFamily: 'var(--font-sans)',
            fontSize: '13px', 
            marginTop: '16px', 
            letterSpacing: '0.01em' 
          }}>
            ⚠ {joinError}
          </p>
        )}

        {/* Thin Rule */}
        <hr style={{ 
          border: 'none', 
          borderTop: 'var(--rule)', 
          width: '100%', 
          maxWidth: '480px', 
          margin: '48px auto' 
        }} />

        {/* Condensed Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-0" style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'left' }}>
          {condensedFeatures.map((f, idx) => (
            <div 
              key={idx} 
              style={{ 
                padding: '24px 16px',
                borderTop: '1.5px solid var(--ink)',
                borderRight: idx === 2 ? 'none' : 'var(--rule)',
                backgroundColor: 'transparent'
              }}
              className="md:border-r"
            >
              <div style={{ 
                fontFamily: 'var(--font-mono)', 
                fontSize: 'var(--text-xs)', 
                color: 'var(--brass)', 
                textTransform: 'uppercase', 
                letterSpacing: '0.08em',
                marginBottom: '6px'
              }}>
                {f.num}
              </div>
              <h3 style={{ 
                fontFamily: 'var(--font-serif)', 
                fontSize: '16px', 
                fontWeight: 600, 
                color: 'var(--ink)', 
                marginBottom: '8px',
                textTransform: 'none'
              }}>
                {f.title}
              </h3>
              <p style={{ 
                fontFamily: 'var(--font-sans)', 
                fontWeight: 300, 
                fontSize: '12px', 
                color: 'var(--ink-soft)', 
                lineHeight: 1.5
              }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
      
    </main>
  );
}
