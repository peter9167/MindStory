export default function Footer() {
  return (
    <footer className="bg-gray-800 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">M</span>
              </div>
              <span className="text-xl font-bold text-white">
                MindStory
              </span>
            </div>
            <p className="text-gray-400 leading-relaxed">
              AI와 함께하는 개인맞춤형 교육으로
              더 나은 미래를 만들어갑니다.
            </p>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4 text-white">프로그램</h4>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/onboarding" className="hover:text-white transition-colors">플랫폼 안내</a></li>
              <li><a href="/self-improvement" className="hover:text-white transition-colors">자기역량강화</a></li>
              <li><a href="/ai-learning" className="hover:text-white transition-colors">AI학습캠프</a></li>
              <li><a href="/ai-clinic" className="hover:text-white transition-colors">AI클리닉</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4 text-white">지원</h4>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/help" className="hover:text-white transition-colors">도움말</a></li>
              <li><a href="/contact" className="hover:text-white transition-colors">문의</a></li>
              <li><a href="/faq" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4 text-white">회사</h4>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/about" className="hover:text-white transition-colors">회사소개</a></li>
              <li><a href="/privacy" className="hover:text-white transition-colors">개인정보처리방침</a></li>
              <li><a href="/terms" className="hover:text-white transition-colors">이용약관</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; 2024 MindStory. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}