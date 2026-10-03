'use client';

import React from 'react';
import Link from 'next/link';

export default function ResumePage() {
  return (
    <div style={{ minHeight: '100vh', background: '#090d16', color: '#f8fafc', padding: '40px 20px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <div style={{ maxWidth: '840px', margin: '0 auto', background: '#0f172a', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', padding: '40px 44px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>
        
        {/* Navigation & Print Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px' }}>
          <Link href="/" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
            ← Back to Lyceum OS
          </Link>
          <button 
            onClick={() => window.print()} 
            style={{ background: 'linear-gradient(135deg, #0284c7 0%, #4f46e5 100%)', color: '#ffffff', border: 'none', padding: '8px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
          >
            🖨️ Print / Save as PDF
          </button>
        </div>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap', borderBottom: '2px solid #0284c7', paddingBottom: '22px', marginBottom: '24px' }}>
          <div style={{ width: '82px', height: '82px', borderRadius: '50%', background: 'linear-gradient(135deg, #38bdf8 0%, #818cf8 100%)', padding: '3px', flexShrink: 0 }}>
            <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontWeight: 900, fontSize: '28px', letterSpacing: '1px' }}>
              MA
            </div>
          </div>
          <div>
            <h1 style={{ fontSize: '30px', fontWeight: 800, margin: 0, color: '#f8fafc', letterSpacing: '-0.5px' }}>MOHAMMED AHMED</h1>
            <div style={{ display: 'inline-block', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, marginTop: '6px' }}>
              AI Product Builder & Autonomous Prototyper
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '10px', fontSize: '13px', color: '#94a3b8' }}>
              <span>📍 Hyderabad, India</span>
              <span>📞 +91 7569641484</span>
              <span>📧 <a href="mailto:mohammedtouffeq@gmail.com" style={{ color: '#38bdf8', textDecoration: 'none' }}>mohammedtouffeq@gmail.com</a></span>
            </div>
          </div>
        </div>

        {/* Professional Summary */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '1px', marginBottom: '8px' }}>
            Professional Summary
          </h2>
          <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
            High-velocity <strong>AI Product Builder and Technical Prototyper</strong> specializing in turning complex ideas into production-ready web platforms at 10x speed using modern AI agent orchestration, Next.js, and API architectures. Creator of <strong>Lyceum OS Ultra</strong>—a comprehensive educational operating system featuring 64 verified production routes, 86 interactive 3Blue1Brown physics simulations, and an autonomous code synthesizer. Seeking part-time / contract roles (3-4 hours/day) with innovative startups to ship rapid MVPs, features, and autonomous AI workflows.
          </p>
        </div>

        {/* Core Skills */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '1px', marginBottom: '10px' }}>
            Core Skills & Superpowers
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>AI Orchestration & Prompting</div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>Multi-Model Routing (Gemini 3.5, Claude, GPT), AI Pair-Programming, Autonomous Agents</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>Rapid Product Prototyping</div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>0-to-1 Full-Stack MVPs, Product Direction, UI/UX Wireframing, Real-time Feature Iteration</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>Frontend & Interactive Media</div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>Next.js 15, React 19, TypeScript, HTML5 Canvas 2D/60FPS Physics, Web Audio API, WebRTC</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>Backend & Cloud Deployment</div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>FastAPI, RESTful Microservices, Edge Middleware, Vercel Production CI/CD, Git Architecture</div>
            </div>
          </div>
        </div>

        {/* Flagship Project */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '1px', marginBottom: '10px' }}>
            Flagship Production Project
          </h2>
          <div style={{ background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', padding: '18px 20px', borderRadius: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '17px', fontWeight: 700, color: '#f8fafc' }}>Lyceum OS Ultra — Global Autonomous Learning Platform</span>
              <a href="https://lyceumos-uitra-5vnp.vercel.app" target="_blank" style={{ fontSize: '13px', color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}>
                Live Platform ↗
              </a>
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', marginBottom: '12px' }}>
              Architect & Lead AI Product Builder · Production Live on Vercel · 64 Routes Verified
            </div>
            <ul style={{ paddingLeft: '20px', fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6 }}>
              <li style={{ marginBottom: '6px' }}><strong>Autonomous Codex Code Synthesizer:</strong> Generates complete multi-file apps in 19.14 seconds with Web Audio synthesis and zero placeholders.</li>
              <li style={{ marginBottom: '6px' }}><strong>3Blue1Brown Concept Engine:</strong> 86 STEM interactive mathematical models running at 60 FPS on HTML5 canvas with instant search.</li>
              <li style={{ marginBottom: '6px' }}><strong>Collaborative Study Groups & WebRTC:</strong> Peer study circles with simulated academic assistance and 1-tap peer video/audio calling.</li>
              <li style={{ marginBottom: '6px' }}><strong>64 Production Routes:</strong> 100% verified production build with zero lint errors and continuous Vercel edge deployment.</li>
            </ul>
          </div>
        </div>

        {/* Availability */}
        <div>
          <h2 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '1px', marginBottom: '8px' }}>
            Availability & Engagement Model
          </h2>
          <ul style={{ paddingLeft: '20px', fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6 }}>
            <li><strong>Commitment:</strong> 3 to 4 hours per day (Part-Time / Flexible Remote).</li>
            <li><strong>Role:</strong> Rapid MVP Prototyping, AI Feature Integration, Product Testing & QA.</li>
            <li><strong>Contract Model:</strong> Contractor / Freelance Retainer / Paid Apprenticeship.</li>
          </ul>
        </div>

      </div>
    </div>
  );
}
