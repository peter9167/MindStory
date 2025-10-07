"use client";

import * as React from "react";
import { TimePickerDemo } from "@/components/ui/time-picker-demo";

export default function TestTimePickerPage() {
  const [date, setDate] = React.useState<Date | undefined>(new Date());

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-8 rounded-lg border p-8 shadow-lg">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Time Picker Test</h1>
          <p className="text-sm text-muted-foreground">
            시간을 선택하여 TimePickerDemo 컴포넌트를 테스트하세요
          </p>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <label className="mb-3 block text-sm font-medium">
              시간 선택
            </label>
            <TimePickerDemo date={date} setDate={setDate} />
          </div>

          <div className="rounded-lg bg-muted p-4">
            <h2 className="mb-2 text-sm font-semibold">선택된 시간:</h2>
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-medium">전체:</span>{" "}
                {date ? date.toLocaleString("ko-KR") : "선택되지 않음"}
              </p>
              <p>
                <span className="font-medium">시간만:</span>{" "}
                {date ? date.toLocaleTimeString("ko-KR") : "선택되지 않음"}
              </p>
              <p>
                <span className="font-medium">ISO:</span>{" "}
                {date ? date.toISOString() : "선택되지 않음"}
              </p>
            </div>
          </div>

          <button
            onClick={() => setDate(new Date())}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            현재 시간으로 리셋
          </button>
        </div>
      </div>
    </div>
  );
}
