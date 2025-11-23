'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import ChatbotDialog from './ChatbotDialog';
import { type SectionKey } from '@/lib/chatbot-sections';

interface ChatbotButtonProps {
  currentSection: SectionKey | null;
}

export default function ChatbotButton({ currentSection }: ChatbotButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <style jsx>{`
        @keyframes glow {
          0%, 100% {
            box-shadow: 0 0 3px rgba(22, 163, 74, 0.3);
          }
          50% {
            box-shadow: 0 0 8px rgba(22, 163, 74, 0.5);
          }
        }
        .chatbot-button {
          animation: glow 3s ease-in-out infinite;
        }
      `}</style>

      {/* 플로팅 버튼 */}
      <button
        onClick={() => setOpen(true)}
        className="chatbot-button fixed bottom-6 right-6 w-16 h-16 rounded-full shadow-lg transition-all hover:scale-110 z-50 flex items-center justify-center overflow-hidden border-4 border-primary-600"
        style={{ backgroundColor: 'hsl(42deg 76.92% 94.9%)' }}
        aria-label="AI Teacher 챗봇 열기"
      >
        <Image
          src="/teacher.png"
          alt="AI Teacher"
          width={48}
          height={48}
          className="rounded-full object-cover"
        />
      </button>

      {/* 챗봇 다이얼로그 */}
      <ChatbotDialog
        open={open}
        onOpenChange={setOpen}
        currentSection={currentSection}
      />
    </>
  );
}
