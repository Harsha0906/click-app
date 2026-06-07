'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { subscribeToEvent, subscribeToPhotos, addPhoto } from '@/lib/firestore';
import { formatTimeRemaining, getExpiryLevel, isEventExpired, copyToClipboard, getEventUrl } from '@/lib/utils';
import type { Event, Photo, UploadProgress } from '@/types';
import { QRCodeCanvas } from 'qrcode.react';
import { motion } from 'framer-motion';
import {
  Camera, Upload, Download, Share2, Clock, Users, Copy, Check,
  Loader2, AlertCircle, ImageIcon, X, ZoomIn, ChevronLeft, ChevronRight
} from 'lucide-react';

export default function EventRoomPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params.eventId as string).toUpperCase();

  const [event, setEvent] = useState<Event | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uid, setUid] = useState('');
  const [myName, setMyName] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isDragging, setIsDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [copied, setCopied] = useState(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [lightbox, setLightbox] = useState<{ photos: Photo[]; index: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Upload hover states
  const [uploadHover, setUploadHover] = useState(false);

  // Auth + session restoration
  useEffect(() => {
    const storedUid = sessionStorage.getItem(`click_uid_${eventId}`);
    const storedName = sessionStorage.getItem(`click_name_${eventId}`);
    if (storedName) setMyName(storedName);

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUid(user.uid);
        if (!storedUid) sessionStorage.setItem(`click_uid_${eventId}`, user.uid);
      } else if (storedUid) {
        try {
          const { user: anonUser } = await signInAnonymously(auth);
          setUid(anonUser.uid);
        } catch { /* silent */ }
      }
    });
    return () => unsub();
  }, [eventId]);

  // Subscribe to event
  useEffect(() => {
    const unsub = subscribeToEvent(eventId, (ev) => {
      if (!ev) { setNotFound(true); setLoading(false); return; }
      setEvent(ev);
      setLoading(false);
    });
    return () => unsub();
  }, [eventId]);

  // Subscribe to photos
  useEffect(() => {
    const unsub = subscribeToPhotos(eventId, setPhotos);
    return () => unsub();
  }, [eventId]);

  const isContributor = event?.contributors.some((c) => c.uid === uid);
  const myContributor = event?.contributors.find((c) => c.uid === uid);

  // Redirect to join if not a contributor
  useEffect(() => {
    if (!loading && event && uid && !isContributor) {
      router.replace(`/event/${eventId}/join`);
    }
  }, [loading, event, uid, isContributor, eventId, router]);

  const uploadToCloudinary = useCallback(async (file: File, uploaderName: string): Promise<{ url: string; publicId: string } | null> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);
    formData.append('folder', `click/${eventId}`);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: formData }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return { url: data.secure_url, publicId: data.public_id };
  }, [eventId]);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter((f) => f.type.startsWith('image/'));
    if (!validFiles.length) return;

    const name = myName || myContributor?.name || 'Anonymous';
    const newUploads: UploadProgress[] = validFiles.map((f) => ({ fileName: f.name, progress: 0, status: 'uploading' }));
    setUploads((prev) => [...newUploads, ...prev]);

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      try {
        setUploads((prev) => prev.map((u, idx) => idx === i ? { ...u, progress: 30 } : u));
        const result = await uploadToCloudinary(file, name);
        if (!result) throw new Error('Upload failed');
        setUploads((prev) => prev.map((u, idx) => idx === i ? { ...u, progress: 80 } : u));
        await addPhoto(eventId, uid, name, result.url, result.publicId, file.name);
        setUploads((prev) => prev.map((u, idx) => idx === i ? { ...u, progress: 100, status: 'done' } : u));
      } catch {
        setUploads((prev) => prev.map((u, idx) => idx === i ? { ...u, status: 'error' } : u));
      }
    }

    setTimeout(() => setUploads((prev) => prev.filter((u) => u.status !== 'done')), 3000);
  }, [myName, myContributor, uid, eventId, uploadToCloudinary]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleCopyCode = async () => {
    await copyToClipboard(eventId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = async () => {
    await copyToClipboard(getEventUrl(eventId));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPhoto = async (photo: Photo) => {
    const res = await fetch(photo.cloudinaryUrl);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = photo.fileName || `click-photo-${photo.photoId}.jpg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = async () => {
    setIsDownloadingAll(true);
    try {
      const res = await fetch(`/api/download-all?eventId=${eventId}`);
      if (!res.ok) throw new Error('Failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event?.eventName || eventId}-photos.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Download failed. Please try again.');
    }
    setIsDownloadingAll(false);
  };

  const displayedPhotos = activeTab === 'all'
    ? photos
    : photos.filter((p) => p.uploaderUid === activeTab);

  const expiryLevel = event ? getExpiryLevel(event.expiresAt) : 'safe';
  const eventUrl = getEventUrl(eventId);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Loader2 size={24} className="animate-spin" color="var(--ink)" />
    </div>
  );

  if (notFound) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ padding: '48px', textAlign: 'center', maxWidth: '440px', backgroundColor: 'var(--white)', borderRadius: '0px', border: 'var(--rule-strong)' }}>
        <AlertCircle size={40} color="var(--danger)" style={{ margin: '0 auto 16px' }} />
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 400, color: 'var(--ink)', textTransform: 'none' }}>Space Not Found</h1>
        <p style={{ fontFamily: 'var(--font-sans)', fontWeight: 300, color: 'var(--slate)', fontSize: '13px', marginBottom: '24px', lineHeight: 1.6 }}>This event space does not exist or has been archived.</p>
        <button className="btn-primary" onClick={() => router.push('/')} style={{ width: '100%', borderRadius: '0px' }}>Go Home</button>
      </div>
    </div>
  );

  if (event && isEventExpired(event.expiresAt)) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ padding: '48px', textAlign: 'center', maxWidth: '440px', backgroundColor: 'var(--white)', borderRadius: '0px', border: 'var(--rule-strong)' }}>
        <Clock size={40} color="var(--warning)" style={{ margin: '0 auto 16px' }} />
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 400, color: 'var(--ink)', textTransform: 'none' }}>Space Expired</h1>
        <p style={{ fontFamily: 'var(--font-sans)', fontWeight: 300, color: 'var(--slate)', fontSize: '13px', marginBottom: '24px', lineHeight: 1.6 }}>
          <strong>{event.eventName}</strong> has expired after its 7-day archival window.
        </p>
        <button className="btn-primary" onClick={() => router.push('/')} style={{ width: '100%', borderRadius: '0px' }}>Create Space</button>
      </div>
    </div>
  );

  if (!event) return null;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--cream)' }}>
      
      {/* Expiry Warning Header */}
      {expiryLevel !== 'safe' && (
        <div style={{ 
          padding: '10px 40px', 
          textAlign: 'center', 
          fontSize: '11px', 
          fontWeight: 400,
          fontFamily: 'var(--font-sans)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: expiryLevel === 'danger' ? 'var(--cream)' : 'var(--ink)', 
          backgroundColor: expiryLevel === 'danger' ? 'var(--danger)' : 'var(--brass-light)',
          borderBottom: 'var(--rule)'
        }}>
          <Clock size={12} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
          {formatTimeRemaining(event.expiresAt)} remaining — Download photos before the space automatically clears!
        </div>
      )}

      {/* Main Top Header */}
      <header style={{ 
        position: 'sticky', 
        top: 0, 
        zIndex: 100, 
        backgroundColor: 'var(--cream)', 
        backdropFilter: 'blur(12px)', 
        borderBottom: 'var(--rule)', 
        padding: '12px clamp(24px, 5vw, 120px)' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '16px' }} className="flex-col md:flex-row">
          
          {/* Left Title Area */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{ 
              width: 38, 
              height: 38, 
              border: '1px solid var(--ink)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              flexShrink: 0,
              color: 'var(--ink)'
            }}>
              <Camera size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ 
                fontFamily: 'var(--font-serif)', 
                fontSize: '22px', 
                fontWeight: 600, 
                color: 'var(--ink)', 
                whiteSpace: 'nowrap', 
                overflow: 'hidden', 
                textOverflow: 'ellipsis',
                lineHeight: '1.1',
                textTransform: 'none'
              }}>
                {event.eventName}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px', flexWrap: 'wrap' }}>
                <span style={{ 
                  fontFamily: 'var(--font-mono)', 
                  fontSize: '11px', 
                  fontWeight: 600,
                  color: 'var(--brass)', 
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase'
                }}>
                  {eventId}
                </span>
                <span style={{ color: 'var(--slate)', fontSize: '11px' }}>|</span>
                <span style={{ 
                  fontFamily: 'var(--font-sans)', 
                  fontSize: '11px', 
                  fontWeight: 300,
                  color: 'var(--slate)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  {event.contributorCount}/6 Contributors
                </span>
                <span style={{ color: 'var(--slate)', fontSize: '11px' }}>|</span>
                <span style={{ 
                  fontFamily: 'var(--font-sans)', 
                  fontSize: '11px', 
                  fontWeight: 400,
                  backgroundColor: 'var(--cream-dark)',
                  border: 'var(--rule)',
                  padding: '2px 8px',
                  color: 'var(--slate)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  {formatTimeRemaining(event.expiresAt)} REMAINING
                </span>
              </div>
            </div>
          </div>

          {/* Right Action buttons */}
          <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
            <button 
              id="copy-code-btn" 
              onClick={handleCopyCode} 
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '12px',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                backgroundColor: 'transparent',
                color: 'var(--ink)',
                border: 'var(--rule-strong)',
                borderRadius: '0px',
                padding: '8px 20px',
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
              {copied ? 'Copied!' : 'Code'}
            </button>
            <button 
              id="share-btn" 
              onClick={handleCopyLink} 
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '12px',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                backgroundColor: 'transparent',
                color: 'var(--ink)',
                border: 'var(--rule-strong)',
                borderRadius: '0px',
                padding: '8px 20px',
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
              Share
            </button>
            {photos.length > 0 && (
              <button 
                id="download-all-btn" 
                onClick={handleDownloadAll} 
                disabled={isDownloadingAll} 
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '12px',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  backgroundColor: 'var(--ink)',
                  color: 'var(--cream)',
                  border: 'none',
                  borderRadius: '0px',
                  padding: '8px 20px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'background var(--duration-fast) var(--ease-out)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--ink-soft)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--ink)';
                }}
              >
                {isDownloadingAll ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                {isDownloadingAll ? 'Zipping...' : 'Download All'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div style={{ maxWidth: '1440px', width: '100%', margin: '0 auto', display: 'flex' }} className="flex-col lg:flex-row flex-1">
        
        {/* Left Sidebar Info Panels */}
        <aside 
          style={{ 
            width: '100%', 
            borderRight: 'none',
            borderBottom: 'var(--rule)',
            padding: '40px clamp(24px, 5vw, 40px)',
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '32px'
          }} 
          className="lg:w-[320px] lg:border-r lg:border-b-0"
        >
          {/* QR Code Section */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'start' }}>
            <div style={{ 
              fontFamily: 'var(--font-sans)', 
              fontWeight: 300, 
              fontSize: 'var(--text-xs)', 
              textTransform: 'uppercase', 
              letterSpacing: '0.12em', 
              color: 'var(--slate)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span style={{ width: '4px', height: '1px', backgroundColor: 'var(--brass)', display: 'inline-block' }} />
              Scan to Contribute
            </div>
            
            <div style={{ 
              backgroundColor: 'var(--white)', 
              border: 'var(--rule)',
              borderRadius: '0px',
              padding: '8px', 
              width: '100%',
              aspectRatio: '1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px' 
            }}>
              <QRCodeCanvas value={eventUrl} size={220} level="H" style={{ width: '100%', height: '100%' }} />
            </div>

            <div style={{ marginBottom: '20px', width: '100%' }}>
              <p style={{ 
                fontFamily: 'var(--font-sans)', 
                fontWeight: 300,
                fontSize: '11px', 
                color: 'var(--slate)', 
                textTransform: 'uppercase', 
                letterSpacing: '0.1em',
                marginBottom: '4px' 
              }}>
                Space Code
              </p>
              <div style={{ 
                fontFamily: 'var(--font-mono)', 
                fontSize: '40px', 
                fontWeight: 700, 
                color: 'var(--ink)', 
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                lineHeight: '1'
              }}>
                {eventId}
              </div>
            </div>

            <button 
              className="font-sans" 
              onClick={handleCopyLink} 
              style={{ 
                width: '100%', 
                height: '44px',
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
              Copy Invite Link
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: 'var(--rule)', margin: 0 }} />

          {/* Contributors Section */}
          <div>
            <div style={{ 
              fontFamily: 'var(--font-sans)', 
              fontWeight: 500, 
              fontSize: '11px', 
              textTransform: 'uppercase', 
              letterSpacing: '0.08em', 
              color: 'var(--slate)',
              marginBottom: '20px'
            }}>
              Contributors ({event.contributorCount}/6)
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {event.contributors.map((c) => (
                <div key={c.uid} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: 32, 
                      height: 32, 
                      borderRadius: '0px',
                      backgroundColor: 'var(--cream-dark)',
                      color: 'var(--ink)',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      fontFamily: 'var(--font-sans)',
                      fontSize: '13px', 
                      fontWeight: 500,
                    }}>
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ 
                      fontFamily: 'var(--font-sans)',
                      fontSize: '14px', 
                      fontWeight: 400, 
                      color: 'var(--ink)' 
                    }}>
                      {c.name} {c.uid === uid && <span style={{ color: 'var(--slate)', fontWeight: 300 }}>(you)</span>}
                    </span>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--slate)' }}>
                    {c.photoCount} photos
                  </span>
                </div>
              ))}
              {event.contributorCount < 6 && (
                <div style={{ 
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 300,
                  fontSize: '12px', 
                  color: 'var(--dust)', 
                  textAlign: 'left',
                  letterSpacing: '0.02em',
                  marginTop: '8px'
                }}>
                  {6 - event.contributorCount} contributor slot{6 - event.contributorCount !== 1 ? 's' : ''} available
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Content Column: Upload Zone + Gallery */}
        <div style={{ flex: 1, padding: '40px clamp(24px, 5vw, 64px)', display: 'flex', flexDirection: 'column', gap: '40px' }}>
          
          {/* Upload Zone */}
          <div
            className="upload-zone"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            style={{ 
              backgroundColor: isDragging ? 'rgba(197, 168, 128, 0.04)' : 'transparent',
              border: (isDragging || uploadHover) ? '1.5px solid var(--ink)' : '1.5px dashed var(--dust)',
              borderRadius: '0px',
              padding: '40px', 
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 200ms var(--ease-out)'
            }}
            onMouseEnter={() => setUploadHover(true)}
            onMouseLeave={() => setUploadHover(false)}
          >
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              multiple 
              style={{ display: 'none' }}
              onChange={(e) => e.target.files && handleFiles(e.target.files)} 
            />
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--dust)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto 12px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" x2="12" y1="3" y2="15"/>
            </svg>
            <h3 style={{ 
              fontFamily: 'var(--font-serif)', 
              fontSize: '22px', 
              fontWeight: 600, 
              color: 'var(--ink)', 
              marginBottom: '6px',
              textTransform: 'none'
            }}>
              Archive Your Photographs
            </h3>
            <p style={{ 
              fontFamily: 'var(--font-sans)',
              fontWeight: 300,
              fontSize: '13px', 
              color: 'var(--slate)', 
              lineHeight: 1.8 
            }}>
              Drag & drop or click to choose files · Raw, uncompressed quality · Multiple uploads supported
            </p>
          </div>

          {/* Uploading progress bars */}
          {uploads.length > 0 && (
            <div style={{ 
              backgroundColor: 'var(--white)',
              border: 'var(--rule)',
              borderRadius: '0px',
              padding: '24px'
            }}>
              <h4 style={{ 
                fontFamily: 'var(--font-serif)', 
                fontSize: '14px', 
                fontWeight: 600, 
                marginBottom: '16px', 
                color: 'var(--ink)',
                textTransform: 'none'
              }}>
                Uploading to Cloudinary...
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {uploads.map((u, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ 
                        fontFamily: 'var(--font-sans)',
                        fontSize: '12px', 
                        color: 'var(--ink-soft)', 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap', 
                        maxWidth: '75%' 
                      }}>
                        {u.fileName}
                      </span>
                      <span style={{ 
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px', 
                        fontWeight: 600, 
                        color: u.status === 'done' ? 'var(--success)' : u.status === 'error' ? 'var(--danger)' : 'var(--ink-soft)' 
                      }}>
                        {u.status === 'done' ? '✓ Done' : u.status === 'error' ? '✗ Failed' : `${u.progress}%`}
                      </span>
                    </div>
                    <div className="progress-bar" style={{ height: '1.5px', backgroundColor: 'var(--border)' }}>
                      <div 
                        className="progress-fill" 
                        style={{ 
                          width: `${u.progress}%`, 
                          backgroundColor: u.status === 'error' ? 'var(--danger)' : 'var(--ink)',
                          height: '100%'
                        }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Gallery Category Tabs */}
          <div style={{ display: 'flex', borderBottom: 'var(--rule)', overflowX: 'auto', gap: '24px' }}>
            <button 
              id="tab-all" 
              onClick={() => setActiveTab('all')}
              style={{
                height: '44px',
                padding: '0 16px',
                fontFamily: 'var(--font-sans)',
                fontSize: '12px',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                border: 'none',
                color: activeTab === 'all' ? 'var(--ink)' : 'var(--slate)',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                transition: 'all 200ms var(--ease-out)',
                whiteSpace: 'nowrap',
                position: 'relative'
              }}
            >
              All Snaps ({photos.length})
              {activeTab === 'all' && (
                <motion.div
                  layoutId="activeTabUnderline"
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: '2px',
                    backgroundColor: 'var(--ink)'
                  }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
            </button>
            {event.contributors.map((c) => (
              <button 
                id={`tab-${c.uid}`} 
                key={c.uid}
                onClick={() => setActiveTab(c.uid)}
                style={{
                  height: '44px',
                  padding: '0 16px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '12px',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  border: 'none',
                  color: activeTab === c.uid ? 'var(--ink)' : 'var(--slate)',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  transition: 'all 200ms var(--ease-out)',
                  whiteSpace: 'nowrap',
                  position: 'relative'
                }}
              >
                {c.name} ({c.photoCount})
                {activeTab === c.uid && (
                  <motion.div
                    layoutId="activeTabUnderline"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: '2px',
                      backgroundColor: 'var(--ink)'
                    }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Polaroid Photo Grid */}
          {displayedPhotos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 24px' }}>
              <ImageIcon size={32} color="var(--dust)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ 
                fontFamily: 'var(--font-serif)', 
                fontStyle: 'italic', 
                fontWeight: 400, 
                fontSize: '22px', 
                color: 'var(--dust)', 
                marginBottom: '8px',
                textTransform: 'none'
              }}>
                No photographs in archive
              </h3>
              <p style={{ 
                fontFamily: 'var(--font-sans)', 
                fontWeight: 300, 
                fontSize: '13px', 
                color: 'var(--dust)' 
              }}>
                Drag and drop your pictures above to start the collection.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '2px' }} className="grid-cols-2 md:grid-cols-3 w-full">
              {displayedPhotos.map((photo, idx) => (
                <div 
                  key={photo.photoId} 
                  onClick={() => setLightbox({ photos: displayedPhotos, index: idx })}
                  style={{
                    backgroundColor: 'var(--white)',
                    padding: '6px 6px 32px 6px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                    position: 'relative',
                    cursor: 'pointer',
                    transition: 'all 300ms var(--ease-out)',
                    transformOrigin: 'center'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.02) rotate(1deg)';
                    e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,0,0,0.15)';
                    e.currentTarget.style.zIndex = '10';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)';
                    e.currentTarget.style.zIndex = 'auto';
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={photo.cloudinaryUrl} 
                    alt={photo.fileName} 
                    loading="lazy" 
                    style={{
                      width: '100%',
                      aspectRatio: '4/3',
                      objectFit: 'cover',
                      display: 'block'
                    }}
                  />
                  
                  {/* Polaroid footer frame caption */}
                  <div style={{ 
                    position: 'absolute', 
                    bottom: '8px', 
                    left: '6px', 
                    right: '6px', 
                    height: '20px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    padding: '0 4px'
                  }}>
                    <span style={{ 
                      fontFamily: 'var(--font-sans)', 
                      fontSize: '11px', 
                      fontWeight: 400, 
                      color: 'var(--slate)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '70%'
                    }}>
                      {photo.uploaderName}
                    </span>
                    <button
                      id={`download-${photo.photoId}`}
                      onClick={(e) => { e.stopPropagation(); handleDownloadPhoto(photo); }}
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        cursor: 'pointer', 
                        color: 'var(--slate)', 
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'color var(--duration-fast) ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'var(--brass)'}
                      onMouseLeave={(e) => e.currentTarget.style.color = 'var(--slate)'}
                    >
                      <Download size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox / Fullscreen Viewer */}
      {lightbox && (
        <div
          style={{ 
            position: 'fixed', 
            inset: 0, 
            background: 'rgba(24, 24, 23, 0.98)', 
            zIndex: 9999, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}
          onClick={() => setLightbox(null)}
        >
          <button 
            onClick={() => setLightbox(null)}
            style={{ 
              position: 'absolute', 
              top: '24px', 
              right: '24px', 
              background: 'rgba(255,255,255,0.08)', 
              border: 'none', 
              borderRadius: '0px', 
              width: 44, 
              height: 44, 
              cursor: 'pointer', 
              color: '#F7F5F0', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              transition: 'background var(--duration-fast) ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)'}
          >
            <X size={18} />
          </button>

          {lightbox.index > 0 && (
            <button 
              onClick={(e) => { e.stopPropagation(); setLightbox({ ...lightbox, index: lightbox.index - 1 }); }}
              style={{ 
                position: 'absolute', 
                left: '24px', 
                background: 'rgba(255,255,255,0.08)', 
                border: 'none', 
                borderRadius: '0px', 
                width: 44, 
                height: 44, 
                cursor: 'pointer', 
                color: '#F7F5F0', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}
            >
              <ChevronLeft size={20} />
            </button>
          )}

          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.photos[lightbox.index].cloudinaryUrl}
              alt=""
              style={{ 
                maxWidth: '90vw', 
                maxHeight: '80vh', 
                objectFit: 'contain', 
                border: '6px solid white', 
                borderRadius: '0px',
                boxShadow: '0 24px 60px rgba(0,0,0,0.5)' 
              }}
            />
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              width: '100%', 
              marginTop: '16px',
              color: '#F7F5F0'
            }}>
              <span className="font-serif" style={{ fontSize: '13px', color: 'rgba(247, 245, 240, 0.7)', letterSpacing: '0.02em', textTransform: 'none' }}>
                Uploaded by {lightbox.photos[lightbox.index].uploaderName} • {lightbox.index + 1} of {lightbox.photos.length}
              </span>
              <button
                id="lightbox-download-btn"
                onClick={() => handleDownloadPhoto(lightbox.photos[lightbox.index])}
                style={{ 
                  height: '38px',
                  backgroundColor: 'var(--brass)',
                  color: 'var(--ink)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '12px',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  border: 'none',
                  borderRadius: '0px',
                  padding: '0 16px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'opacity var(--duration-fast) ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
              >
                <Download size={12} /> Download Raw
              </button>
            </div>
          </div>

          {lightbox.index < lightbox.photos.length - 1 && (
            <button 
              onClick={(e) => { e.stopPropagation(); setLightbox({ ...lightbox, index: lightbox.index + 1 }); }}
              style={{ 
                position: 'absolute', 
                right: '24px', 
                background: 'rgba(255,255,255,0.08)', 
                border: 'none', 
                borderRadius: '0px', 
                width: 44, 
                height: 44, 
                cursor: 'pointer', 
                color: '#F7F5F0', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
