#!/bin/bash

# 프로덕션 환경으로 Docker Compose 실행
#
# -f docker-compose.yml       → 기본 설정 (.env.development 사용)
# -f docker-compose.production.yml  → 프로덕션 전용 설정 (포트, env 파일 오버라이드)
# "$@"                        → 스크립트에 전달된 모든 인자 (up -d, down, logs 등)
#
# 사용 예시:
#   ./start-production.sh up -d        # 시작
#   ./start-production.sh down         # 중지
#   ./start-production.sh logs -f      # 로그 보기
#   ./start-production.sh ps           # 상태 확인

docker-compose -f docker-compose.yml -f docker-compose.production.yml "$@"
