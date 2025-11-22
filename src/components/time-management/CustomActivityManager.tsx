'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface CustomActivity {
  name: string;
  isFixed: boolean;
  isNetStudy: boolean;
  usageCount: number;
}

interface CustomActivityManagerProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string;
  activities: CustomActivity[];
  onRefresh: () => void;
}

export function CustomActivityManager({
  isOpen,
  onClose,
  sessionId,
  activities,
  onRefresh,
}: CustomActivityManagerProps) {
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<CustomActivity | null>(null);
  const [newName, setNewName] = useState('');

  // 타입을 한글로 변환
  const getTypeName = (activity: CustomActivity) => {
    if (activity.isNetStudy) return '순공';
    if (activity.isFixed) return '고정';
    return '가용';
  };

  // 타입에 따른 배경색
  const getTypeBadgeClass = (activity: CustomActivity) => {
    if (activity.isNetStudy) return 'bg-purple-100 text-purple-700';
    if (activity.isFixed) return 'bg-secondary-100 text-secondary-700';
    return 'bg-primary-100 text-primary-700';
  };

  // 이름 변경 다이얼로그 열기
  const handleOpenRename = (activity: CustomActivity) => {
    setSelectedActivity(activity);
    setNewName(activity.name);
    setRenameDialogOpen(true);
  };

  // 삭제 다이얼로그 열기
  const handleOpenDelete = (activity: CustomActivity) => {
    setSelectedActivity(activity);
    setDeleteDialogOpen(true);
  };

  // 이름 변경 실행
  const handleRename = async () => {
    if (!selectedActivity || !newName.trim()) {
      toast.error('활동 이름을 입력해주세요.');
      return;
    }

    if (newName.trim() === selectedActivity.name) {
      toast.error('동일한 이름입니다.');
      return;
    }

    try {
      const response = await fetch('/api/time-management/custom-activities/rename', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          oldName: selectedActivity.name,
          newName: newName.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '이름 변경에 실패했습니다.');
      }

      const result = await response.json();
      const totalUpdated = (result.timeSlotsUpdated || 0) + (result.selfObservationRecordsUpdated || 0);

      toast.success(
        `'${selectedActivity.name}'이(가) '${newName.trim()}'(으)로 변경되었습니다. ` +
        `(총 ${totalUpdated}개 레코드 업데이트)`
      );
      setRenameDialogOpen(false);
      setSelectedActivity(null);
      setNewName('');
      onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '이름 변경 중 오류가 발생했습니다.');
    }
  };

  // 삭제 실행
  const handleDelete = async () => {
    if (!selectedActivity) return;

    try {
      const response = await fetch(
        `/api/time-management/custom-activities?sessionId=${sessionId}&activity=${encodeURIComponent(selectedActivity.name)}`,
        { method: 'DELETE' }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '삭제에 실패했습니다.');
      }

      const result = await response.json();
      const totalDeleted = (result.timeSlotsDeleted || 0) + (result.selfObservationRecordsDeleted || 0);

      toast.success(
        `'${selectedActivity.name}' 활동의 모든 타임슬롯이 삭제되었습니다. ` +
        `(총 ${totalDeleted}개 레코드 삭제)`
      );
      setDeleteDialogOpen(false);
      setSelectedActivity(null);
      onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '삭제 중 오류가 발생했습니다.');
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>커스텀 활동 관리</DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto">
            {activities.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                등록된 커스텀 활동이 없습니다.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-[#3d7a5e]">
                      <th className="py-3.5 px-4 text-white text-center border-r border-gray-300">활동명</th>
                      <th className="py-3.5 px-4 text-white text-center border-r border-gray-300 w-20">타입</th>
                      <th className="py-3.5 px-4 text-white text-center border-r border-gray-300 w-24">사용 횟수</th>
                      <th className="py-3.5 px-4 text-white text-center w-28">작업</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map((activity, index) => (
                      <tr
                        key={activity.name}
                        className={`border-b border-gray-300 hover:bg-primary-50/30 ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                      >
                        <td className="py-4 px-4 text-center text-gray-800">{activity.name}</td>
                        <td className="py-4 px-4 text-center w-20">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${getTypeBadgeClass(activity)}`}>
                            {getTypeName(activity)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center text-gray-800 w-24">{activity.usageCount}개</td>
                        <td className="py-3 px-2 w-28">
                          <div className="flex flex-col items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenRename(activity)}
                              className="h-7 px-3 text-sm w-full"
                            >
                              변경
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleOpenDelete(activity)}
                              className="h-7 px-3 text-sm bg-secondary-600 hover:bg-secondary-700 w-full"
                            >
                              삭제
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose} className="h-8 text-sm w-full">
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 이름 변경 다이얼로그 */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>활동 이름 변경</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>현재 이름</Label>
              <Input value={selectedActivity?.name || ''} disabled className="bg-gray-50" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-name">새 이름 <span className="text-red-500">*</span></Label>
              <Input
                id="new-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="새 활동 이름 입력"
                className="border-gray-700 focus-visible:ring-0"
              />
            </div>

            <span className="block bg-gray-50 border border-gray-300 rounded-md p-3">
              <span className="block text-sm text-gray-700">
                이 활동 이름을 사용하는 모든 타임슬롯 ({selectedActivity?.usageCount || 0}개)이 함께 변경됩니다.
              </span>
            </span>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={handleRename}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              변경
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 삭제 확인 다이얼로그 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#fef2f2] border-[#fecaca]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              &apos;{selectedActivity?.name}&apos; 활동의 모든 타임슬롯 삭제
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-700 space-y-4">
              <span className="block text-gray-800">
                <span className="font-semibold text-secondary-600">&apos;{selectedActivity?.name}&apos;</span> 활동의 타임슬롯 <span className="font-semibold text-secondary-600">{selectedActivity?.usageCount}개</span>가 모두 삭제됩니다.
              </span>

              <span className="block text-sm font-semibold text-secondary-600">
                ⚠️ 이 작업은 되돌릴 수 없습니다.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              모두 삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
