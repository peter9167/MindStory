import { NextRequest, NextResponse } from 'next/server';

// 공통 배치 작업 타입
export interface BatchOperations<TCreateData, TUpdateData> {
  create?: TCreateData[];
  update?: Array<{
    id: string;
    data: Partial<TUpdateData>;
  }>;
  delete?: string[];
}

// 배치 요청 타입
export interface BatchRequest<TCreateData, TUpdateData> {
  sessionId?: string;
  operations: BatchOperations<TCreateData, TUpdateData>;
}

// 배치 에러 타입
export interface BatchOperationError {
  operation: 'create' | 'update' | 'delete';
  id?: string;
  index?: number;
  error: string;
}

// 배치 결과 타입
export interface BatchResults<TModel> {
  created: TModel[];
  updated: TModel[];
  deleted: string[];
  errors: BatchOperationError[];
}

// 배치 응답 타입
export interface BatchResponse<TModel> {
  success: boolean;
  results: BatchResults<TModel>;
}

// 검증 결과 타입
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

// 트랜잭션 타입 (Prisma 호환)
export interface Transaction {
  [model: string]: {
    create: (args: any) => Promise<any>;
    update: (args: any) => Promise<any>;
    deleteMany: (args: any) => Promise<{ count: number }>;
  };
}

// 배치 설정 인터페이스
export interface BatchConfig<TModel, TCreateData, TUpdateData> {
  // 모델 이름 (로깅 및 디버깅용)
  modelName: string;

  // CRUD 작업 정의
  operations: {
    create: (tx: Transaction, data: TCreateData, userId: string, sessionId?: string) => Promise<TModel>;
    update: (tx: Transaction, id: string, data: Partial<TUpdateData>, userId: string) => Promise<TModel>;
    delete: (tx: Transaction, ids: string[], userId: string) => Promise<{ count: number }>;
  };

  // 검증 함수들 (선택적)
  validators?: {
    create?: (data: TCreateData, index: number) => ValidationResult;
    update?: (data: Partial<TUpdateData>, id: string) => ValidationResult;
  };

  // 데이터 변환 함수들 (선택적)
  transformers?: {
    create?: (rawData: any) => TCreateData;
    update?: (rawData: any) => Partial<TUpdateData>;
  };

  // 추가 옵션들
  options?: {
    // 삭제 작업 시 벌크 삭제 사용 여부
    useBulkDelete?: boolean;
    // 에러 발생 시 전체 트랜잭션 롤백 여부
    rollbackOnError?: boolean;
    // 디버그 로깅 활성화
    enableDebugLogging?: boolean;
  };
}

// 배치 핸들러 팩토리 함수 타입
export type BatchHandlerFactory = <TModel, TCreateData, TUpdateData>(
  config: BatchConfig<TModel, TCreateData, TUpdateData>
) => (request: NextRequest) => Promise<NextResponse<BatchResponse<TModel>>>;

// 사용자 인증 결과 타입
export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    [key: string]: any;
  };
}

// 인증 함수 타입
export type AuthFunction = (request: NextRequest) => Promise<AuthResult>;