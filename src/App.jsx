import React, { useState, useEffect } from 'react';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { GlobalAsciiBackground } from './components/GlobalAsciiBackground';
import { Navbar } from './components/Navbar';
import { KineticHero } from './components/KineticHero';
import { KineticMarquee } from './components/KineticMarquee';
import { WorkGrid } from './components/WorkGrid';
import { CaseStudyModal } from './components/CaseStudyModal';
import { AboutSection } from './components/AboutSection';
import { ContactModal } from './components/ContactModal';
import { Footer } from './components/Footer';
import { LeviAscendOverlay } from './components/LeviAscendOverlay';
import { LeviTitanOverlay } from './components/LeviTitanOverlay';
import { NoBrokerCasePage } from './components/NoBrokerCasePage';
import { NoBrokerRestructuredPage } from './components/NoBrokerRestructuredPage';
import { NoBrokerCaseNewPage } from './components/NoBrokerCaseNewPage';
import { PosterChallengePage } from './components/PosterChallengePage';
import { NameGeniusCasePage } from './components/NameGeniusCasePage';
import { ComposiStoryPage } from './components/ComposiStoryPage';
import { PlaygroundPage } from './components/playground/PlaygroundPage';
import { projects } from './data/portfolioData';
import { preloadWindSounds } from './utils/sound';
import { attachScrollSpeed } from './components/namegenius/scrollSpeed';
import { Agentation } from 'agentation';
import Lenis from 'lenis';
import { setHomeLenis } from './utils/homeLenis';

// The footer ascent is the Levi vs Titan fight. ?classic brings back the original plain climb.
const AscendOverlay = new URLSearchParams(window.location.search).has('classic') ? LeviAscendOverlay : LeviTitanOverlay;

export function App() {
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeDedicatedCase, setActiveDedicatedCase] = useState(null);
  const [activePlaygroundView, setActivePlaygroundView] = useState(null); // 'landing' | null
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isAscending, setIsAscending] = useState(false);

  // Preload audio assets into Web Audio buffers on initial app load
  useEffect(() => {
    preloadWindSounds();
  }, []);

  // A reload must start at the top: the browser's restored scroll would have the reveal play off screen
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  // Synchronize hash routing for deep linking into case pages and AI Playground
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/playground')) {
        setActivePlaygroundView('landing');
        setActiveDedicatedCase(null);
      } else if (hash === '#/project/nobroker-old') {
        setActivePlaygroundView(null);
        const nobrokerProj = projects.find(p => p.id === 'nobroker-commute');
        if (nobrokerProj) setActiveDedicatedCase({ ...nobrokerProj, variant: 'timeline' });
      } else if (hash === '#/project/nobroker' || hash === '#/project/nobroker-new') {
        setActivePlaygroundView(null);
        const nobrokerProj = projects.find(p => p.id === 'nobroker-commute');
        if (nobrokerProj) setActiveDedicatedCase({ ...nobrokerProj, variant: 'new' });
      } else if (hash === '#/project/nobroker-restructured' || hash === '#/project/nobroker-v2') {
        setActivePlaygroundView(null);
        const nobrokerProj = projects.find(p => p.id === 'nobroker-commute');
        if (nobrokerProj) setActiveDedicatedCase({ ...nobrokerProj, variant: 'restructured' });
      } else if (hash === '#/project/poster-challenge') {
        setActivePlaygroundView(null);
        const posterProj = projects.find(p => p.id === 'poster-challenge');
        if (posterProj) setActiveDedicatedCase(posterProj);
      } else if (hash === '#/project/namegenius') {
        setActivePlaygroundView(null);
        const ngProj = projects.find(p => p.id === 'namegenius');
        if (ngProj) setActiveDedicatedCase(ngProj);
      } else if (hash === '#/project/composi') {
        setActivePlaygroundView(null);
        setActiveDedicatedCase({ id: 'composi' });
      } else {
        setActivePlaygroundView(null);
        setActiveDedicatedCase(null);
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Default to Dark Mode with localStorage persistence
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('sumanth_portfolio_theme');
    if (saved !== null) {
      return saved === 'dark';
    }
    return true;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('sumanth_portfolio_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('sumanth_portfolio_theme', 'light');
    }
  }, [isDarkMode]);

  // Fast scrolling on the home page speeds the entrances up (see namegenius/scrollSpeed.js).
  useEffect(() => attachScrollSpeed(window), []);

  // Lenis smooth scroll for the home page. Overlays (case studies, modals, playground) own their scroll, so pause it there.
  const homeScrollActive = !loading && !activeDedicatedCase && !activePlaygroundView && !selectedProject && !isContactOpen && !isAscending;
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!homeScrollActive || reduce) return undefined;
    const lenis = new Lenis({ duration: 1.1, easing: (x) => 1 - Math.pow(1 - x, 4), autoRaf: true, anchors: true });
    setHomeLenis(lenis);
    return () => { setHomeLenis(null); lenis.destroy(); };
  }, [homeScrollActive]);

  return (
    <div className="min-h-screen flex flex-col font-sans text-black dark:text-white bg-white dark:bg-[#151517] antialiased selection:bg-orange-500 selection:text-white relative transition-colors duration-300 overflow-x-clip">
      
      {/* 1. Kinetic Preloader (Full-Screen z-[9999]) */}
      {loading && (
        <Preloader
          onComplete={() => setLoading(false)}
          soundEnabled={soundEnabled}
        />
      )}

      {/* 2. Custom Magnetic Cursor */}
      <CustomCursor />

      {/* 3. Global Ambient '+' Grid Hover Spotlight */}
      <GlobalAsciiBackground isDarkMode={isDarkMode} paused={!!activeDedicatedCase || loading} />

      {/* 4. Floating Navigation (Reveals only AFTER loader finishes) */}
      <Navbar
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
        onOpenContact={() => setIsContactOpen(true)}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        isLoaded={!loading}
      />

      {/* 5. Main Sections (z-20 so all content is strictly ABOVE the footer background) */}
      <main className="flex-1 relative z-20">
        
        {/* Kinetic Hero with 3D ASCII Dove + Gun Crosshair & Laser Projectiles */}
        <KineticHero
          soundEnabled={soundEnabled}
          isDarkMode={isDarkMode}
          onOpenContact={() => setIsContactOpen(true)}
          isLoaded={!loading}
          paused={!!activeDedicatedCase || loading}
        />

        {/* Continuous Skills Marquee Banner */}
        <KineticMarquee />

        {/* Clean Work Grid */}
        <WorkGrid
          soundEnabled={soundEnabled}
          armed={!loading}
          onSelectProject={(proj) => {
            if (proj.id === 'nobroker-commute') {
              setActiveDedicatedCase({ ...proj, variant: 'new' });
              window.history.pushState(null, '', '#/project/nobroker');
            } else if (proj.id === 'poster-challenge') {
              setActiveDedicatedCase(proj);
              window.history.pushState(null, '', '#/project/poster-challenge');
            } else if (proj.hasDedicatedPage) {
              setActiveDedicatedCase(proj);
              window.history.pushState(null, '', `#/project/${proj.id}`);
            } else {
              setSelectedProject(proj);
            }
          }}
        />

        {/* Work History & Clean Software Arsenal (Floats securely above footer) */}
        <AboutSection armed={!loading} soundEnabled={soundEnabled} onOpenContact={() => setIsContactOpen(true)} />

      </main>

      {/* 6. Footer with Upward Pulsating Gradient ASCII Shader & Mouse Hover Flare (z-10) */}
      <Footer
        soundEnabled={soundEnabled}
        onOpenContact={() => setIsContactOpen(true)}
        paused={!!activeDedicatedCase || loading}
        onAscend={() => setIsAscending(true)}
      />

      {/* Levi Kinetic ODM Ascend Overlay (High-detail Master Vector Spritesheet, Real UI Anchors, <= 5s) */}
      <AscendOverlay
        isActive={isAscending}
        onComplete={() => {
          setIsAscending(false);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        soundEnabled={soundEnabled}
      />

      {/* 7. Dedicated Full Case Study Page View */}
      {activeDedicatedCase && activeDedicatedCase.id === 'nobroker-commute' && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF7F2] dark:bg-[#151517] animate-fade-in">
          {activeDedicatedCase.variant === 'new' ? (
            <NoBrokerCaseNewPage
              soundEnabled={soundEnabled}
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              onOpenContact={() => setIsContactOpen(true)}
              onBack={() => {
                setActiveDedicatedCase(null);
                window.history.pushState(null, '', window.location.pathname);
              }}
            />
          ) : activeDedicatedCase.variant === 'restructured' ? (
            <NoBrokerRestructuredPage
              soundEnabled={soundEnabled}
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              onOpenContact={() => setIsContactOpen(true)}
              onBack={() => {
                setActiveDedicatedCase(null);
                window.history.pushState(null, '', window.location.pathname);
              }}
              onSwitchToTimeline={() => {
                window.location.hash = '#/project/nobroker';
              }}
            />
          ) : (
            <NoBrokerCasePage
              soundEnabled={soundEnabled}
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              onOpenContact={() => setIsContactOpen(true)}
              onBack={() => {
                setActiveDedicatedCase(null);
                window.history.pushState(null, '', window.location.pathname);
              }}
            />
          )}
        </div>
      )}

      {activeDedicatedCase && activeDedicatedCase.id === 'poster-challenge' && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-[#050507] animate-fade-in">
          <PosterChallengePage
            soundEnabled={soundEnabled}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            onOpenContact={() => setIsContactOpen(true)}
            onBack={() => {
              setActiveDedicatedCase(null);
              if (window.location.hash) {
                window.location.hash = '';
              }
            }}
          />
        </div>
      )}

      {activeDedicatedCase && activeDedicatedCase.id === 'namegenius' && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF7F2] dark:bg-[#151517] animate-fade-in">
          <NameGeniusCasePage
            soundEnabled={soundEnabled}
            onOpenContact={() => setIsContactOpen(true)}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            onBack={() => {
              setActiveDedicatedCase(null);
              window.location.hash = '';
            }}
          />
        </div>
      )}

      {activeDedicatedCase && activeDedicatedCase.id === 'composi' && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF7F2] dark:bg-[#151517] animate-fade-in">
          <ComposiStoryPage
            soundEnabled={soundEnabled}
            onOpenContact={() => setIsContactOpen(true)}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            onBack={() => {
              setActiveDedicatedCase(null);
              window.location.hash = '';
            }}
          />
        </div>
      )}

      {/* 8. AI Playground Pages */}
      {activePlaygroundView === 'landing' && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF7F2] dark:bg-[#151517] animate-fade-in">
          <PlaygroundPage
            onBack={() => {
              setActivePlaygroundView(null);
              window.location.hash = '';
            }}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            onOpenContact={() => setIsContactOpen(true)}
          />
        </div>
      )}

      {/* 9. Standard Case Study Modal */}
      {selectedProject && (
        <CaseStudyModal
          project={selectedProject}
          soundEnabled={soundEnabled}
          onClose={() => setSelectedProject(null)}
        />
      )}

      {/* 9. Contact Modal */}
      <ContactModal
        isOpen={isContactOpen}
        soundEnabled={soundEnabled}
        onClose={() => setIsContactOpen(false)}
      />

      {/* 10. Agentation Visual Feedback Toolbar (Local Dev Server Only) */}
      {import.meta.env.DEV && <Agentation />}

    </div>
  );
}

export default App;
