'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Send } from 'lucide-react';
import ChatMessage, { type Message } from './ChatMessage';
import { type SectionKey, generateInitialMessage, getSectionTitle } from '@/lib/chatbot-sections';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import Image from 'next/image';

interface ChatbotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentSection: SectionKey | null;
}

const STORAGE_KEY = 'chatbot_messages';

export default function ChatbotDialog({ open, onOpenChange, currentSection }: ChatbotDialogProps) {
  // sessionStorage에서 메시지 불러오기 (통합된 단일 배열)
  const loadMessagesFromStorage = (): Message[] => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      // timestamp를 Date 객체로 복원
      return parsed.map((msg: { id: string; role: 'user' | 'assistant'; content: string; timestamp: string }) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
    } catch {
      return [];
    }
  };

  // 모든 섹션에서 공유하는 단일 메시지 배열
  const [messages, setMessages] = useState<Message[]>(loadMessagesFromStorage);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isComposing, setIsComposing] = useState(false); // 한글 입력 중 여부
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // messages가 변경될 때마다 sessionStorage에 저장
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  // 메시지 추가 시 스크롤
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 처음 챗봇을 열었을 때만 환영 메시지 표시
  useEffect(() => {
    if (open && messages.length === 0) {
      const welcomeMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: '안녕하세요! 저는 AI Teacher입니다. 📚\n\n학습과 관련된 질문을 자유롭게 해주세요!\n\n💡 **팁**: `/도움말`을 입력하면 현재 섹션의 활동 가이드를 볼 수 있습니다.',
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    }
  }, [open, messages.length]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userInput = input.trim();

    // /도움말 명령어 처리 (API 호출 없이 로컬에서 처리)
    if (userInput.startsWith('/도움말')) {
      const userMessage: Message = {
        id: uuidv4(),
        role: 'user',
        content: '/도움말',
        timestamp: new Date(),
      };

      const helpMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: currentSection
          ? generateInitialMessage(currentSection)
          : '안녕하세요! AI Teacher입니다. 📚\n\n학습과 관련된 질문을 자유롭게 해주세요!',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage, helpMessage]);
      setInput('');
      return; // API 호출 없이 종료
    }

    // 일반 메시지 처리
    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: userInput,
      timestamp: new Date(),
    };

    // 새로운 메시지를 포함한 배열 생성
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chatbot/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: updatedMessages.slice(-10), // 최근 10개만 전송 (토큰 절약)
          userMessage: userMessage.content,
          currentSection,
        }),
      });

      if (!response.ok) {
        throw new Error('응답을 받을 수 없습니다.');
      }

      const data = await response.json();

      const aiMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Chatbot error:', error);
      toast.error('응답을 받는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = () => {
    setIsComposing(false);
  };

  return (
    <>
      <style jsx global>{`
        [data-slot="dialog-overlay"] {
          background-color: transparent !important;
          pointer-events: none;
        }
        [data-slot="dialog-content"] {
          pointer-events: auto;
        }
      `}</style>
      <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
        <DialogContent className="!fixed !bottom-24 !right-6 !top-auto !left-auto !translate-x-0 !translate-y-0 w-[340px] sm:w-[380px] max-h-[85vh] p-0 flex flex-col rounded-md overflow-hidden">
        {/* 헤더 */}
        <DialogHeader className="px-4 py-4 border-b border-gray-300">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'hsl(42deg 76.92% 94.9%)' }}
            >
              <Image
                src="/teacher.png"
                alt="AI Teacher"
                width={36}
                height={36}
                className="rounded-full"
              />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-gray-900">
                AI Teacher
              </DialogTitle>
              <p className="text-xs text-gray-600 mt-0.5">
                {currentSection ? getSectionTitle(currentSection) : '시간관리'}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* 메시지 영역 */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50 min-h-0">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isLoading && (
            <div className="flex gap-2 justify-start">
              <div
                className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden flex items-center justify-center"
                style={{ backgroundColor: 'hsl(42deg 76.92% 94.9%)' }}
              >
                <Image
                  src="/teacher.png"
                  alt="AI Teacher"
                  width={24}
                  height={24}
                  className="object-cover"
                />
              </div>
              <div className="bg-white border border-gray-300 rounded-md px-3 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 입력 영역 */}
        <div className="px-4 py-3 border-t border-gray-300 bg-white">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onCompositionStart={handleCompositionStart}
              onCompositionEnd={handleCompositionEnd}
              placeholder="메시지를 입력하세요 (/도움말 입력 시 섹션 가이드 표시)"
              disabled={isLoading}
              className="flex-1 border-gray-300 focus-visible:ring-0 focus:border-gray-300 rounded-md text-sm"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              size="icon"
              className="flex-shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
