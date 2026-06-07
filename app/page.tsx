'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInAnonymously } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getEvent } from '@/lib/firestore';
import { generateEventCode } from '@/lib/utils';
import { Camera, QrCode, Users, Download, Zap, Shield, ArrowRight, Loader2, Play } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const handleCreateEvent = async () => {
    setIsCreating(true);
    try {
      const { user } = await signInAnonymously(auth);
      const eventId = generateEventCode();
      router.push(`/create?uid=${user.uid}&eventId=${eventId}`);
    } catch (err) {
      console.error(err);
      setIsCreating(false);
    }
  };

  const handleJoinEvent = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) { setJoinError('Please enter an event code'); return; }
    setIsJoining(true);
    setJoinError('');
    try {
      const event = await getEvent(code);
      if (!event) { setJoinError('Event not found. Check the code and try again.'); setIsJoining(false); return; }
      if (Date.now() > event.expiresAt) { setJoinError('This event has expired.'); setIsJoining(false); return; }
      router.push(`/event/${code}/join`);
    } catch {
      setJoinError('Something went wrong. Try again.');
      setIsJoining(false);
    }
  };

  // Letter by letter animation splits
  const titleWords = ["Shared", "Memories,", "Instantly"];

  const features = [
    { icon: <Camera size={20} />, title: 'Original Quality', desc: 'Photos stored at full resolution. No compression, ever.' },
    { icon: <QrCode size={20} />, title: 'QR Code Access', desc: 'Scan to join instantly. No app download needed.' },
    { icon: <Users size={20} />, title: 'Up to 6 Contributors', desc: 'Collaborative spaces with separate albums.' },
    { icon: <Download size={20} />, title: 'Download Everything', desc: 'Get individual photos or download all as a ZIP.' },
    { icon: <Zap size={20} />, title: 'Real-Time Gallery', desc: 'Photos appear instantly as they are captured.' },
    { icon: <Shield size={20} />, title: 'Auto-Expiry (7 Days)', desc: 'Spaces automatically expire, preserving privacy.' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <nav style={{
        height: '64px',
        padding: '0 clamp(24px, 5vw, 120px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: 'var(--rule)',
        backgroundColor: 'var(--cream)',
        backdropFilter: 'blur(12px)',
        zIndex: 100,
        position: 'sticky',
        top: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
            <circle cx="6" cy="6" r="5" stroke="var(--ink)" strokeWidth="1.5" />
          </svg>
          <span style={{ 
            fontFamily: 'var(--font-sans)', 
            fontSize: '15px', 
            fontWeight: 400, 
            color: 'var(--ink)',
            letterSpacing: '0.02em',
            textTransform: 'none'
          }}>
            Click
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            className="font-sans"
            onClick={() => router.push('/join')}
            style={{ 
              fontFamily: 'var(--font-sans)',
              fontSize: '13px', 
              fontWeight: 400,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              border: 'var(--rule-strong)',
              borderRadius: '0px',
              padding: '8px 20px',
              backgroundColor: 'transparent',
              color: 'var(--ink)',
              cursor: 'pointer',
              transition: 'all var(--duration-fast) var(--ease-out)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--ink)';
              e.currentTarget.style.color = 'var(--cream)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = 'var(--ink)';
            }}
          >
            Join Space
          </button>
          <button 
            id="create-event-nav-btn" 
            className="font-sans"
            onClick={handleCreateEvent} 
            disabled={isCreating}
            style={{ 
              fontFamily: 'var(--font-sans)',
              fontSize: '13px', 
              fontWeight: 400,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              border: 'var(--rule-strong)',
              borderRadius: '0px',
              padding: '8px 20px',
              backgroundColor: 'var(--ink)',
              color: 'var(--cream)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all var(--duration-fast) var(--ease-out)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--ink-soft)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--ink)';
            }}
          >
            {isCreating ? <Loader2 size={12} className="animate-spin" /> : 'Create Space'}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{ 
        minHeight: 'calc(100svh - 64px)', 
        backgroundColor: 'var(--cream)', 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full max-w-[1440px] mx-auto px-[clamp(24px,5vw,120px)] flex-1" style={{ padding: 'clamp(48px, 8vh, 96px) clamp(24px, 5vw, 120px) 48px clamp(24px, 5vw, 120px)' }}>
          
          {/* Left Column: Copy & Actions */}
          <div className="lg:col-span-7 flex flex-col items-start text-left hero-content">
            <div className="hero-eyebrow" style={{ 
              fontFamily: 'var(--font-sans)', 
              fontWeight: 300, 
              fontSize: 'var(--text-xs)', 
              textTransform: 'uppercase', 
              letterSpacing: '0.12em', 
              color: 'var(--slate)',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span style={{ width: '4px', height: '1px', backgroundColor: 'var(--brass)', display: 'inline-block' }} />
              Film-Style Event Photo Sharing
            </div>
            
            <h1 className="hero-title" style={{ 
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(52px, 7vw, 110px)', 
              fontWeight: 400, 
              lineHeight: '0.95', 
              color: 'var(--ink)',
              letterSpacing: '-0.03em',
              marginBottom: '32px',
              display: 'flex',
              flexDirection: 'column',
              textTransform: 'none'
            }}>
              <span>Shared</span>
              <span>Memories,</span>
              <span style={{ display: 'inline-flex', alignItems: 'baseline' }}>
                Instantly.
                <span style={{ 
                  color: 'var(--brass)', 
                  fontSize: '0.25em',
                  marginLeft: '6px',
                  fontFamily: 'sans-serif',
                  lineHeight: 1
                }}>
                  ◆
                </span>
              </span>
            </h1>
            
            <p className="hero-lead" style={{ 
              fontFamily: 'var(--font-sans)',
              fontWeight: 300,
              fontSize: '17px', 
              color: 'var(--ink-soft)', 
              maxWidth: '42ch', 
              marginBottom: '40px', 
              lineHeight: 1.7 
            }}>
              Create a shared memory space for your event. Original resolution. No compression, no compromise.
            </p>

            <div className="hero-buttons" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button 
                id="create-event-hero-btn" 
                onClick={handleCreateEvent} 
                disabled={isCreating}
                style={{ 
                  height: '52px',
                  padding: '0 32px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '12px',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  backgroundColor: 'var(--ink)',
                  color: 'var(--cream)',
                  border: 'none',
                  borderRadius: '0px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all var(--duration-fast) var(--ease-out)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--ink-soft)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--ink)';
                }}
              >
                {isCreating ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <>
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
                      <circle cx="4" cy="4" r="3.5" stroke="currentColor" strokeWidth="1" />
                    </svg>
                    Create Event Space <span style={{ marginLeft: '4px' }}>→</span>
                  </>
                )}
              </button>
              <button 
                onClick={() => router.push('/join')}
                style={{ 
                  height: '52px',
                  padding: '0 32px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '12px',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  backgroundColor: 'transparent',
                  color: 'var(--ink)',
                  border: '1px solid var(--ink)',
                  borderRadius: '0px',
                  cursor: 'pointer',
                  transition: 'all var(--duration-fast) var(--ease-out)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--ink)';
                  e.currentTarget.style.color = 'var(--cream)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--ink)';
                }}
              >
                Enter Code
              </button>
            </div>
          </div>

          {/* Right Column: Staggered Collage */}
          <div className="lg:col-span-5 relative flex justify-center items-center w-full min-h-[440px]" style={{ height: '100%' }}>
            {/* Polaroid 1: Bonfire */}
            <div 
              className="hero-polaroid-1"
              style={{ 
                backgroundColor: 'var(--white)',
                padding: '4px 4px 32px 4px',
                borderRadius: '0px',
                border: 'var(--rule)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
              }}
            >
              <span style={{ 
                position: 'absolute', 
                top: '12px', 
                right: '12px', 
                fontFamily: 'var(--font-mono)', 
                color: 'var(--brass)', 
                fontSize: '11px',
                fontWeight: 600
              }}>01</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/friends_beach_bonfire.png" alt="Friends laughing at bonfire" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover' }} />
              <div style={{ 
                position: 'absolute', 
                bottom: '10px', 
                left: '10px', 
                right: '10px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textTransform: 'uppercase',
                color: 'var(--slate)',
                letterSpacing: '0.1em',
                textAlign: 'center'
              }}>
                Bonfire Night
              </div>
            </div>

            {/* Polaroid 2: House Party */}
            <div 
              className="hero-polaroid-2"
              style={{ 
                backgroundColor: 'var(--white)',
                padding: '4px 4px 32px 4px',
                borderRadius: '0px',
                border: 'var(--rule)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
              }}
            >
              <span style={{ 
                position: 'absolute', 
                top: '12px', 
                right: '12px', 
                fontFamily: 'var(--font-mono)', 
                color: 'var(--brass)', 
                fontSize: '11px',
                fontWeight: 600
              }}>03</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/party_dance_candid.png" alt="Candid dance floor party" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover' }} />
              <div style={{ 
                position: 'absolute', 
                bottom: '10px', 
                left: '10px', 
                right: '10px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textTransform: 'uppercase',
                color: 'var(--slate)',
                letterSpacing: '0.1em',
                textAlign: 'center'
              }}>
                Midnight Beats
              </div>
            </div>

            {/* Polaroid 3: Camera (Top) */}
            <div 
              className="hero-polaroid-3"
              style={{ 
                backgroundColor: 'var(--white)',
                padding: '4px 4px 32px 4px',
                borderRadius: '0px',
                border: 'var(--rule)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                cursor: 'pointer'
              }}
            >
              <span style={{ 
                position: 'absolute', 
                top: '12px', 
                right: '12px', 
                fontFamily: 'var(--font-mono)', 
                color: 'var(--brass)', 
                fontSize: '11px',
                fontWeight: 600
              }}>02</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/vintage_camera_cafe.png" alt="Vintage camera on coffee table" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover' }} />
              <div style={{ 
                position: 'absolute', 
                bottom: '10px', 
                left: '10px', 
                right: '10px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textTransform: 'uppercase',
                color: 'var(--slate)',
                letterSpacing: '0.1em',
                textAlign: 'center'
              }}>
                Candid Setup
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Stats Bar */}
        <div style={{ 
          borderTop: 'var(--rule)', 
          width: '100%',
          backgroundColor: 'var(--cream)',
          zIndex: 10
        }}>
          <div style={{
            maxWidth: '1440px',
            margin: '0 auto',
            padding: '24px clamp(24px, 5vw, 120px)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
          }}>
            {[
              { value: '100%', label: 'Raw Quality' },
              { value: '6 Max', label: 'Contributors' },
              { value: '7 Days', label: 'Archival Storage' }
            ].map((stat, idx) => (
              <div key={idx} style={{ 
                paddingLeft: idx === 0 ? '0' : 'clamp(20px, 4vw, 60px)', 
                paddingRight: '12px',
                borderLeft: idx === 0 ? 'none' : 'var(--rule)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'start'
              }}>
                <div style={{ 
                  fontFamily: 'var(--font-mono)', 
                  fontSize: 'clamp(28px, 4vw, 48px)', 
                  fontWeight: 400, 
                  color: 'var(--ink)', 
                  lineHeight: '1',
                  letterSpacing: '-0.02em'
                }}>{stat.value}</div>
                <div style={{ 
                  fontFamily: 'var(--font-sans)', 
                  fontSize: '11px', 
                  fontWeight: 300, 
                  color: 'var(--slate)', 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.12em',
                  marginTop: '6px'
                }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section style={{ 
        backgroundColor: 'var(--cream-dark)', 
        padding: '96px clamp(24px, 5vw, 120px)' 
      }}>
        <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
          <div style={{ 
            fontFamily: 'var(--font-sans)', 
            fontWeight: 300, 
            fontSize: 'var(--text-xs)', 
            textTransform: 'uppercase', 
            letterSpacing: '0.12em', 
            color: 'var(--slate)',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span style={{ width: '4px', height: '1px', backgroundColor: 'var(--brass)', display: 'inline-block' }} />
            The Archive
          </div>
          <h2 style={{ 
            fontFamily: 'var(--font-serif)', 
            fontWeight: 600, 
            fontSize: 'clamp(32px, 4vw, 48px)', 
            color: 'var(--ink)', 
            letterSpacing: '0.01em',
            marginBottom: '64px',
            textTransform: 'none'
          }}>
            Simplicity Redefined
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
            {[
              { 
                num: '01', 
                title: 'Original Quality', 
                desc: 'Photos stored at full resolution. No compression, ever.',
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
                    <circle cx="12" cy="13" r="3"/>
                  </svg>
                )
              },
              { 
                num: '02', 
                title: 'QR Code Access', 
                desc: 'Scan to join instantly. No app download needed.',
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <rect width="5" height="5" x="3" y="3" rx="1"/>
                    <rect width="5" height="5" x="16" y="3" rx="1"/>
                    <rect width="5" height="5" x="3" y="16" rx="1"/>
                    <path d="M21 16h-3a2 2 0 0 0-2 2v3"/>
                    <path d="M21 21v.01"/>
                    <path d="M12 7v3"/>
                    <path d="M7 12h3"/>
                  </svg>
                )
              },
              { 
                num: '03', 
                title: 'Up to 6 Contributors', 
                desc: 'Collaborative spaces with separate albums.',
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                )
              },
              { 
                num: '04', 
                title: 'Download Everything', 
                desc: 'Get individual photos or download all as a ZIP.',
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" x2="12" y1="15" y2="3"/>
                  </svg>
                )
              },
              { 
                num: '05', 
                title: 'Real-Time Gallery', 
                desc: 'Photos appear instantly as they are captured.',
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                )
              },
              { 
                num: '06', 
                title: 'Auto-Expiry (7 Days)', 
                desc: 'Spaces automatically expire, preserving privacy.',
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                )
              }
            ].map((f, idx) => (
              <div 
                key={idx} 
                style={{ 
                  backgroundColor: 'transparent',
                  padding: '40px 32px'
                }}
                className="border-t-2 border-[var(--ink)] border-[var(--rule)] md:border-r md:[&:nth-child(3n)]:border-r-0 md:border-b md:[&:nth-child(n+4)]:border-b-0"
              >
                <div style={{ marginBottom: '24px', color: 'var(--ink)' }}>
                  {f.icon}
                </div>
                <div style={{ 
                  fontFamily: 'var(--font-mono)', 
                  fontSize: 'var(--text-xs)', 
                  color: 'var(--brass)', 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.08em',
                  marginBottom: '8px'
                }}>
                  {f.num}
                </div>
                <h3 style={{ 
                  fontFamily: 'var(--font-serif)', 
                  fontSize: '22px', 
                  fontWeight: 600, 
                  color: 'var(--ink)', 
                  marginBottom: '12px',
                  textTransform: 'none'
                }}>
                  {f.title}
                </h3>
                <p style={{ 
                  fontFamily: 'var(--font-sans)', 
                  fontWeight: 300, 
                  fontSize: '15px', 
                  color: 'var(--ink-soft)', 
                  lineHeight: 1.7,
                  maxWidth: '28ch'
                }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ 
        backgroundColor: 'var(--cream)', 
        padding: '120px clamp(24px, 5vw, 120px)',
        borderTop: 'var(--rule)'
      }}>
        <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
          <div style={{ 
            fontFamily: 'var(--font-sans)', 
            fontWeight: 300, 
            fontSize: 'var(--text-xs)', 
            textTransform: 'uppercase', 
            letterSpacing: '0.12em', 
            color: 'var(--slate)',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span style={{ width: '4px', height: '1px', backgroundColor: 'var(--brass)', display: 'inline-block' }} />
            Process
          </div>
          <h2 style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: 'clamp(44px, 5vw, 64px)', 
            fontWeight: 400, 
            color: 'var(--ink)', 
            marginBottom: '60px',
            textTransform: 'none',
            letterSpacing: '-0.02em'
          }}>
            Archival Process
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Create Space', desc: 'Initialize your shared event space and lock in a unique QR invite.' },
              { step: '02', title: 'Invite Friends', desc: 'Share the direct link or let guests scan the polaroid QR code.' },
              { step: '03', title: 'Upload Raw', desc: 'Contributors drop high-resolution snaps directly from their phones.' },
              { step: '04', title: 'Collect & Save', desc: 'Browse curated guest albums and export the complete archives.' }
            ].map((item, idx) => (
              <div 
                key={idx} 
                style={{ 
                  position: 'relative', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'start', 
                  paddingBottom: '32px',
                  paddingLeft: '24px',
                  borderLeft: 'var(--rule)'
                }}
              >
                <div style={{ 
                  fontFamily: 'var(--font-mono)', 
                  fontSize: '96px', 
                  color: 'var(--brass-light)', 
                  lineHeight: '1', 
                  letterSpacing: '-0.02em',
                  position: 'absolute',
                  top: '-20px',
                  left: '-10px',
                  zIndex: 1,
                  pointerEvents: 'none',
                  opacity: 0.55
                }}>
                  {item.step}
                </div>
                <h3 style={{ 
                  fontFamily: 'var(--font-serif)', 
                  fontSize: '24px', 
                  fontWeight: 600, 
                  color: 'var(--ink)', 
                  marginBottom: '12px',
                  position: 'relative',
                  zIndex: 2,
                  marginTop: '44px',
                  textTransform: 'none'
                }}>
                  {item.title}
                </h3>
                <p style={{ 
                  fontFamily: 'var(--font-sans)', 
                  fontWeight: 300, 
                  fontSize: '14px', 
                  color: 'var(--ink-soft)', 
                  lineHeight: 1.6, 
                  maxWidth: '24ch',
                  position: 'relative',
                  zIndex: 2
                }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ 
        backgroundColor: 'var(--ink)', 
        color: 'var(--cream)',
        padding: '64px clamp(24px, 5vw, 120px)',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        marginTop: 'auto'
      }}>
        <div style={{ 
          maxWidth: '1440px', 
          margin: '0 auto', 
          display: 'flex', 
          flexDirection: 'column',
          gap: '32px'
        }} className="md:flex-row md:justify-between md:items-end">
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
                <circle cx="5" cy="5" r="4.5" stroke="var(--cream)" strokeWidth="1" />
              </svg>
              <span style={{ 
                fontFamily: 'var(--font-sans)', 
                fontSize: '15px', 
                fontWeight: 400,
                letterSpacing: '0.02em'
              }}>Click</span>
            </div>
            <p style={{ 
              fontFamily: 'var(--font-sans)', 
              fontWeight: 300, 
              fontSize: '13px', 
              color: 'var(--dust)'
            }}>
              Shared Memories, Instantly
            </p>
          </div>

          <div style={{ 
            fontFamily: 'var(--font-sans)', 
            fontWeight: 300, 
            fontSize: '12px', 
            color: 'var(--dust)', 
            textTransform: 'uppercase', 
            letterSpacing: '0.08em',
            textAlign: 'left'
          }} className="md:text-right">
            Spaces expire in 7 days · Curated Photo Archiving
          </div>

        </div>
      </footer>
    </div>
  );
}
