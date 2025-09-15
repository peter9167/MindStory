import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface TimeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTimeSelect: (time: string) => void;
  title?: string;
}

export default function TimeSelectionModal({
  isOpen,
  onClose,
  onTimeSelect,
  title = '시간 선택'
}: TimeSelectionModalProps) {
  const [selectedHour, setSelectedHour] = useState('09');
  const [selectedMinute, setSelectedMinute] = useState('00');

  const hours = Array.from({ length: 24 }, (_, i) => 
    i.toString().padStart(2, '0')
  );
  
  const minutes = Array.from({ length: 6 }, (_, i) =>
    (i * 10).toString().padStart(2, '0')
  );

  const handleConfirm = () => {
    const time = `${selectedHour}:${selectedMinute}`;
    onTimeSelect(time);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-blue-600" />
            <span>{title}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-center space-x-4">
            {/* 시간 선택 */}
            <div className="text-center">
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                시
              </label>
              <select
                value={selectedHour}
                onChange={(e) => setSelectedHour(e.target.value)}
                className="w-20 h-32 border rounded-lg px-2 py-1 text-center text-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                size={5}
              >
                {hours.map(hour => (
                  <option key={hour} value={hour}>
                    {hour}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-center pt-8">
              <span className="text-2xl font-bold">:</span>
            </div>

            {/* 분 선택 */}
            <div className="text-center">
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                분
              </label>
              <select
                value={selectedMinute}
                onChange={(e) => setSelectedMinute(e.target.value)}
                className="w-20 h-32 border rounded-lg px-2 py-1 text-center text-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                size={5}
              >
                {minutes.map(minute => (
                  <option key={minute} value={minute}>
                    {minute}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 선택된 시간 표시 */}
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">선택된 시간</p>
            <p className="text-2xl font-bold text-blue-600">
              {selectedHour}:{selectedMinute}
            </p>
          </div>

          {/* 액션 버튼 */}
          <div className="flex justify-end space-x-2">
            <Button onClick={onClose} variant="outline">
              취소
            </Button>
            <Button onClick={handleConfirm} className="bg-blue-600 hover:bg-blue-700">
              확인
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}