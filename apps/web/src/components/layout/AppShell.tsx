"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { BottomNavigation } from "./BottomNavigation";
import { Footer } from "./Footer";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { FeedbackModal } from "@/components/modals/FeedbackModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const isChatRoom = pathname?.startsWith("/chat/");

  if (isAdmin) {
    return (
      <>
        {children}
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-7xl px-3 pb-16 pt-3 sm:px-6 sm:pt-6 lg:px-8 text-slate-900 dark:text-slate-100">
        {children}
      </main>
      {!isChatRoom && <Footer />}
      <BottomNavigation />
      <FeedbackModal />
      <ToastContainer />
    </>
  );
}
