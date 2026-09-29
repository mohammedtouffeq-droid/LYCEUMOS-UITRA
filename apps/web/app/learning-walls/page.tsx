'use client';

import React, { useState, useEffect } from 'react';

interface WallPost {
  id: string;
  author: string;
  grade: string;
  avatar: string;
  title: string;
  content: string;
  tags: string[];
  likes: number;
  claps: number;
  sparkles: number;
  timestamp: string;
}

export default function LearningWallsPage() {
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newAuthor, setNewAuthor] = useState('Aarav Sharma');
  const [newTag, setNewTag] = useState('STEM');
  const [showModal, setShowModal] = useState(false);

  async function loadPosts() {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/learning-walls/posts');
      const data = await res.json();
      setPosts(data);
    } catch (e) {}
  }

  useEffect(() => {
    loadPosts();
  }, []);

  async function handleReact(postId: string, reaction: 'likes' | 'claps' | 'sparkles') {
    try {
      await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/learning-walls/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: postId, reaction })
      });
      loadPosts();
    } catch (e) {}
  }

  async function handleCreatePost() {
    if (!newTitle.trim() || !newContent.trim()) return;
    try {
      await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/learning-walls/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: newAuthor,
          title: newTitle,
          content: newContent,
          tags: [newTag]
        })
      });
      setNewTitle('');
      setNewContent('');
      setShowModal(false);
      loadPosts();
    } catch (e) {}
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(234, 179, 8, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(234, 179, 8, 0.2)', border: '1px solid rgba(234, 179, 8, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#facc15', marginBottom: '12px' }}>
            <span>📌</span> LEARNING WALLS • DIGITAL CLASSROOM SHOWCASE
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
            Classroom Learning Walls
          </h1>
          <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '650px' }}>
            The creative heartbeat of our class. Students and teachers pin breakthrough discoveries, diagrams, coding projects, and peer shoutouts.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
            color: '#000000',
            border: 'none',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 4px 15px rgba(234, 179, 8, 0.35)'
          }}
        >
          ✨ Pin to Learning Wall
        </button>
      </div>

      {/* Posts Masonry Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
        {posts.map(p => (
          <div
            key={p.id}
            style={{
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.75) 0%, rgba(15, 23, 42, 0.9) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '18px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
              position: 'relative'
            }}
          >
            <div>
              {/* Author Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <span style={{ fontSize: '32px' }}>{p.avatar}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '15px', color: '#ffffff' }}>{p.author}</div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>{p.grade} • {p.timestamp}</div>
                </div>
              </div>

              {/* Title & Content */}
              <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 10px 0', color: '#fef08a' }}>
                {p.title}
              </h3>
              <p style={{ fontSize: '14px', color: '#cbd5e1', margin: '0 0 16px 0', lineHeight: 1.6 }}>
                {p.content}
              </p>

              {/* Tags */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '20px' }}>
                {p.tags.map((t, idx) => (
                  <span key={idx} style={{ padding: '3px 10px', background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.3)', borderRadius: '6px', fontSize: '11px', color: '#fde047', fontWeight: 600 }}>
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            {/* Reactions Toolbar */}
            <div style={{ display: 'flex', gap: '8px', paddingTop: '14px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <button
                onClick={() => handleReact(p.id, 'likes')}
                style={{ flex: 1, padding: '6px 10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', color: '#ffffff', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                ❤️ {p.likes}
              </button>
              <button
                onClick={() => handleReact(p.id, 'claps')}
                style={{ flex: 1, padding: '6px 10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', color: '#ffffff', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                👏 {p.claps}
              </button>
              <button
                onClick={() => handleReact(p.id, 'sparkles')}
                style={{ flex: 1, padding: '6px 10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', color: '#ffffff', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                ✨ {p.sparkles}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal to Pin New Work */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100, padding: '16px' }}>
          <div style={{ background: '#0f172a', border: '1px solid rgba(234, 179, 8, 0.4)', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '520px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 16px 0', color: '#ffffff' }}>
              📌 Pin Project to Classroom Wall
            </h2>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>Your Name</label>
              <input
                type="text"
                value={newAuthor}
                onChange={e => setNewAuthor(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>Discovery Title</label>
              <input
                type="text"
                placeholder="e.g. Built an Arduino Seismic Detector"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>Explanation / Summary</label>
              <textarea
                rows={4}
                placeholder="Share your breakthrough, what you learned, and what surprised you..."
                value={newContent}
                onChange={e => setNewContent(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>Category Tag</label>
              <select
                value={newTag}
                onChange={e => setNewTag(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: '#1e293b', color: '#fff', fontSize: '14px' }}
              >
                <option>STEM</option>
                <option>Biology</option>
                <option>Physics</option>
                <option>Coding</option>
                <option>Robotics</option>
                <option>Math</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowModal(false)}
                style={{ padding: '10px 18px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePost}
                style={{ padding: '10px 24px', background: '#eab308', border: 'none', borderRadius: '10px', color: '#000000', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}
              >
                Pin to Wall
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
