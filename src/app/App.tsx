import { Suspense, lazy } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const MathLabStudio = lazy(() => import('@/studio/MathLabStudio'));

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-sm text-cyan-300">
            Loading MathLab 3D Studio…
          </div>
        }
      >
        <MathLabStudio />
      </Suspense>
    </ErrorBoundary>
  );
}
