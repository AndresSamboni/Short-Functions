import { Outlet } from 'react-router';
import { AppToaster } from '@/components/shared/AppToaster';
import { Footer } from '@/components/shell/Footer';
import { TitleBar } from '@/components/shell/TitleBar';
import { RouteFocus } from './RouteFocus';

/** Window chrome + scrollable page area + footer. */
export function AppLayout() {
  return (
    <div className="flex h-full flex-col">
      <TitleBar />
      <div id="scroll-container" className="flex-1 [scrollbar-gutter:stable] overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-6 pt-8 md:px-10">
          <main id="main-content" className="flex-1">
            <Outlet />
          </main>
          <Footer />
        </div>
      </div>
      <RouteFocus />
      <AppToaster />
    </div>
  );
}
