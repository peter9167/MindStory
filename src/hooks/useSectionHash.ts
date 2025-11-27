'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface UseSectionHashOptions {
  validSections: readonly string[];
  onHashChange?: (section: string | null) => void;
}

interface UseSectionHashReturn {
  currentHash: string | null;
  setHash: (section: string | null) => void;
  replaceHash: (section: string | null) => void;
}

export function useSectionHash({ validSections, onHashChange }: UseSectionHashOptions): UseSectionHashReturn {
  const [currentHash, setCurrentHash] = useState<string | null>(null);

  // useRef로 콜백과 validSections를 저장하여 무한 루프 방지
  const onHashChangeRef = useRef(onHashChange);
  const validSectionsRef = useRef(validSections);

  // 최신 값으로 ref 업데이트
  useEffect(() => {
    onHashChangeRef.current = onHashChange;
    validSectionsRef.current = validSections;
  });

  // 초기 hash 읽기 (클라이언트에서만, 마운트 시 1회만 실행)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hash = window.location.hash.slice(1); // # 제거
    if (hash && validSectionsRef.current.includes(hash)) {
      setCurrentHash(hash);
    }
  }, []); // 빈 dependency - 마운트 시 1회만 실행

  // popstate 이벤트 리스너 (뒤로가기/앞으로가기)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      const hash = window.location.hash.slice(1);
      const validHash = validSectionsRef.current.includes(hash) ? hash : null;
      setCurrentHash(validHash);
      onHashChangeRef.current?.(validHash);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []); // 빈 dependency - 마운트 시 1회만 실행

  // hash 설정 (새 히스토리 엔트리 추가)
  const setHash = useCallback((section: string | null) => {
    if (typeof window === 'undefined') return;

    // 중복 방지: 현재 hash와 같으면 무시
    const currentUrlHash = window.location.hash.slice(1);
    if (currentUrlHash === (section || '')) return;

    const newUrl = section
      ? `${window.location.pathname}${window.location.search}#${section}`
      : `${window.location.pathname}${window.location.search}`;

    window.history.pushState(null, '', newUrl);
    setCurrentHash(section);
  }, []);

  // hash 교체 (히스토리 엔트리 추가 안 함)
  const replaceHash = useCallback((section: string | null) => {
    if (typeof window === 'undefined') return;

    const newUrl = section
      ? `${window.location.pathname}${window.location.search}#${section}`
      : `${window.location.pathname}${window.location.search}`;

    window.history.replaceState(null, '', newUrl);
    setCurrentHash(section);
  }, []);

  return { currentHash, setHash, replaceHash };
}
