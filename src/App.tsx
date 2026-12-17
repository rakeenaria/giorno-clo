import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ArchiveAndLookbook } from './components/ArchiveAndLookbook';
import { GiantWordmarkFooter } from './components/GiantWordmarkFooter';

export function App() {
  const [welcomePassed, setWelcomePassed] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#f5f5f5] max-[480px]:bg-black">
      {/* Mobile-first canvas (full 100vw on phones, crisp centered mobile preview on desktop) */}
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-black shadow-[0_0_60px_rgba(0,0,0,0.06)] max-[480px]:max-w-none max-[480px]:shadow-none [overflow-x:clip]">
        <Navbar />
        <main>
          <Hero onWelcomePassedChange={setWelcomePassed} />
          <ArchiveAndLookbook welcomePassed={welcomePassed} />
        </main>
        <GiantWordmarkFooter />
      </div>
    </div>
  );
}

export default App;
