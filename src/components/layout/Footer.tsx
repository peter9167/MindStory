import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="bg-gray-800 text-white">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-8">
          {/* 모바일: 로고와 설명만 */}
          <div className="md:col-span-1">
            <div className="flex items-center space-x-3 mb-3 md:mb-4">
              <div className="relative w-7 h-7 md:w-8 md:h-8">
                <Image
                  src="/logo.jpeg"
                  alt="MindStory Logo"
                  width={32}
                  height={32}
                  className="rounded-lg object-cover"
                />
              </div>
              <span className="text-lg md:text-xl font-bold text-white">
                MindStory
              </span>
            </div>
            <p className="text-sm md:text-base text-gray-400 leading-relaxed">
              AI와 함께하는 개인맞춤형 교육으로 더 나은 미래를 만들어갑니다.
            </p>
          </div>

          {/* 데스크탑에만 보이는 링크들 */}
          <div className="hidden md:block">
            <h4 className="font-semibold mb-4 text-white">프로그램</h4>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/time-management" className="hover:text-white transition-colors">시간관리</a></li>
            </ul>
          </div>

          <div className="hidden md:block">
            <h4 className="font-semibold mb-4 text-white">지원</h4>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/help" className="hover:text-white transition-colors">도움말</a></li>
              <li><a href="/contact" className="hover:text-white transition-colors">문의</a></li>
              <li><a href="/faq" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div className="hidden md:block">
            <h4 className="font-semibold mb-4 text-white">회사</h4>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/about" className="hover:text-white transition-colors">회사소개</a></li>
              <li><a href="/privacy" className="hover:text-white transition-colors">개인정보처리방침</a></li>
              <li><a href="/terms" className="hover:text-white transition-colors">이용약관</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-700 mt-6 md:mt-8 pt-6 md:pt-8 text-center">
          <p className="text-xs md:text-sm text-gray-400">&copy; 2024 MindStory. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}