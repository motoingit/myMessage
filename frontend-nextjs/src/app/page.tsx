'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, isLoaded } = useAuth();

  useEffect(() => {
    if (!isLoaded) return;
    if (isAuthenticated) {
      router.push('/chat');
    } else {
      router.push('/auth');
    }
  }, [isAuthenticated, isLoaded, router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-display text-4xl font-bold tracking-tight text-white animate-pulse">
          MyMessage 💬
        </h1>
        <div className="flex items-center gap-2 text-zinc-400 mt-2">
          <LoadingSpinner />
          <span>Verifying session...</span>
        </div>
      </div>
    </div>
  );
}
