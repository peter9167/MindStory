import React from 'react';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isAI = message.role === 'assistant';

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`flex gap-2 ${isAI ? 'justify-start' : 'justify-end'}`}>
      {isAI && (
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
      )}

      <div className={`flex flex-col ${isAI ? 'items-start' : 'items-end'} max-w-[75%]`}>
        <div
          className={`rounded-md px-3 py-2 ${
            isAI
              ? 'bg-white border border-gray-300'
              : 'bg-primary-600 text-white'
          }`}
        >
          {isAI ? (
            <div className="text-sm prose prose-sm max-w-none">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                  strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                  em: ({ children }) => <em className="italic">{children}</em>,
                  ul: ({ children }) => <ul className="list-disc ml-4 mb-2">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal ml-4 mb-2">{children}</ol>,
                  li: ({ children }) => <li className="mb-1">{children}</li>,
                  h1: ({ children }) => <h1 className="text-lg font-bold mb-3 text-primary-700 border-b-2 border-primary-600 pb-1">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-base font-bold mb-2">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
                  code: ({ children }) => (
                    <code className="bg-gray-100 px-1 py-0.5 rounded-md text-xs">{children}</code>
                  ),
                  pre: ({ children }) => (
                    <pre className="bg-gray-100 p-2 rounded-md text-xs overflow-x-auto mb-2">
                      {children}
                    </pre>
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
          )}
        </div>
        <span className="text-xs text-gray-500 mt-1">{formatTime(message.timestamp)}</span>
      </div>

      {!isAI && <div className="flex-shrink-0 w-8" />}
    </div>
  );
}
