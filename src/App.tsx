import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero, HeroWelcomeMarquee } from './components/Hero';
import { Archive } from './components/Archive';
import { About } from './components/About';
import { Footer } from './components/Footer';

export function App() {
  const [welcomePassed, setWelcomePassed] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#f5f5f5] max-[480px]:bg-black">
      {/* Mobile-first canvas (full 100vw on phones, crisp centered mobile preview on desktop) */}
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-black shadow-[0_0_60px_rgba(0,0,0,0.06)] max-[480px]:max-w-none max-[480px]:shadow-none [overflow-x:clip]">
        <Navbar />
        <main>
          <Hero onWelcomePassedChange={setWelcomePassed} />
          <div className="w-full bg-white">
            <div className="relative w-full bg-white pb-[68px]">
              <HeroWelcomeMarquee visible={welcomePassed} />
              <Archive />
            </div>
            <About />
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default App;
