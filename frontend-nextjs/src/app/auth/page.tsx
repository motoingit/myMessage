'use client';

import { SignIn, SignUp } from '@clerk/nextjs';
import { Tabs } from '@heroui/react';

export default function AuthPage() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-black relative">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,122,255,0.12),transparent_50%)] animate-pulse-slow pointer-events-none" />
      
      {/* Glassmorphic Container Card */}
      <div className="w-full max-w-[460px] p-6 glass-panel rounded-2xl relative z-10 flex flex-col items-center">
        <h1 className="text-display text-3xl font-extrabold text-white tracking-tight mb-2">
          MyMessage 💬
        </h1>
        <p className="text-zinc-400 text-sm text-center mb-6">
          A premium real-time messaging experience
        </p>

        <Tabs className="w-full">
          <Tabs.ListContainer className="w-full border-b border-white/10 mb-4">
            <Tabs.List aria-label="Authentication Options" className="flex gap-6 w-full">
              <Tabs.Tab 
                id="signin" 
                className="pb-2 text-zinc-400 font-medium hover:text-white data-[selected=true]:text-white cursor-pointer relative"
              >
                Sign In
                <Tabs.Indicator className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-accent)]" />
              </Tabs.Tab>
              <Tabs.Tab 
                id="signup" 
                className="pb-2 text-zinc-400 font-medium hover:text-white data-[selected=true]:text-white cursor-pointer relative"
              >
                Sign Up
                <Tabs.Indicator className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-accent)]" />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>

          <Tabs.Panel id="signin" className="w-full flex justify-center mt-2">
            <SignIn 
              routing="hash"
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "bg-transparent shadow-none border-none p-0 w-full",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                  socialButtonsBlockButton: "bg-white/5 border border-white/10 text-white hover:bg-white/10 text-sm font-medium",
                  formButtonPrimary: "bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-white font-medium",
                  formFieldLabel: "text-zinc-300 font-medium",
                  formFieldInput: "bg-white/5 border border-white/10 text-white focus:border-[var(--color-accent)]",
                  footer: "hidden",
                }
              }}
            />
          </Tabs.Panel>
          <Tabs.Panel id="signup" className="w-full flex justify-center mt-2">
            <SignUp 
              routing="hash"
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "bg-transparent shadow-none border-none p-0 w-full",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                  socialButtonsBlockButton: "bg-white/5 border border-white/10 text-white hover:bg-white/10 text-sm font-medium",
                  formButtonPrimary: "bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-white font-medium",
                  formFieldLabel: "text-zinc-300 font-medium",
                  formFieldInput: "bg-white/5 border border-white/10 text-white focus:border-[var(--color-accent)]",
                  footer: "hidden",
                }
              }}
            />
          </Tabs.Panel>
        </Tabs>
      </div>
    </div>
  );
}
