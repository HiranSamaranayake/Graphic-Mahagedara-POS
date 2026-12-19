import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import {
  addDailyPostCountToDb,
  updateDailyPostCountInDb,
} from '../../services/postCountService';
import { getLocalDateString } from '../../utils/formatters';
import type { DailyPostCountRecord } from '../../types';
import { Calendar, Layers, Video, AlertCircle } from 'lucide-react';

export interface AddDailyWorkModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingRecord?: DailyPostCountRecord | null;
  onSaved?: () => void | Promise<void>;
}

export const AddDailyWorkModal: React.FC<AddDailyWorkModalProps> = ({
  isOpen,
  onClose,
  editingRecord = null,
  onSaved,
}) => {
  const { role } = useAuth();
  const { staffList, addToast } = useApp();

  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [postDate, setPostDate] = useState<string>(getLocalDateString());
  const [postCount, setPostCount] = useState<string>('0');
  const [videoCount, setVideoCount] = useState<string>('0');
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingRecord) {
      setSelectedStaffId(editingRecord.staffId);
      setPostDate(editingRecord.postDate);
      setPostCount(String(editingRecord.postCount));
      setVideoCount(String(editingRecord.videoCount));
      setNotes(editingRecord.notes || '');
    } else {
      setSelectedStaffId('');
      setPostDate(getLocalDateString());
      setPostCount('0');
      setVideoCount('0');
      setNotes('');
    }
    setErrorMsg(null);
  }, [editingRecord, isOpen]);

  const staffOptions = [
    { value: '', label: '-- Select Designer (Default: Current User) --' },
    ...staffList
      .filter((s) => !s.staffCategory || s.staffCategory === 'Graphic Designer')
      .map((s) => ({ value: s.id, label: `${s.name} (${s.role})` })),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedPosts = postCount.trim() === '' ? 0 : Number(postCount);
    const parsedVideos = videoCount.trim() === '' ? 0 : Number(videoCount);

    if (!Number.isInteger(parsedPosts) || parsedPosts < 0) {
      setErrorMsg('Please enter a valid post count (whole number, 0 or higher).');
      return;
    }

    if (!Number.isInteger(parsedVideos) || parsedVideos < 0) {
      setErrorMsg('Please enter a valid video count (whole number, 0 or higher).');
      return;
    }

    if (!postDate) {
      setErrorMsg('Please select a valid date.');
      return;
    }

    if (parsedPosts === 0 && parsedVideos === 0) {
      setErrorMsg('Please enter at least 1 post or 1 video.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingRecord) {
        await updateDailyPostCountInDb(editingRecord.id, {
          postDate,
          postCount: parsedPosts,
          videoCount: parsedVideos,
          notes,
        });
        addToast({
          type: 'success',
          title: 'Record Updated',
          message: `Updated to ${parsedPosts} posts & ${parsedVideos} videos for ${postDate}`,
        });
      } else {
        await addDailyPostCountToDb({
          staffId: selectedStaffId || undefined,
          postDate,
          postCount: parsedPosts,
          videoCount: parsedVideos,
          notes,
        });
        addToast({
          type: 'success',
          title: 'Daily Work Logged',
          message: `Recorded ${parsedPosts} posts & ${parsedVideos} videos for ${postDate}`,
        });
      }

      onClose();
      if (onSaved) {
        await onSaved();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save daily post & video count.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingRecord ? 'Edit Daily Posts & Videos' : 'Log Daily Posts & Videos'}
      subtitle={
        editingRecord
          ? 'Update your completed posts and videos for this date'
          : 'Enter the number of posts and videos you completed'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {role === 'Admin' && !editingRecord && (
          <Select
            label="Assign to Graphic Designer (Admin Only)"
            options={staffOptions}
            value={selectedStaffId}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedStaffId(e.target.value)}
          />
        )}

        <Input
          label="Date"
          type="date"
          value={postDate}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPostDate(e.target.value)}
          icon={<Calendar className="w-4 h-4 text-teal-600" />}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Posts Created"
            type="number"
            min="0"
            step="1"
            placeholder="e.g. 10"
            value={postCount}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPostCount(e.target.value)}
            icon={<Layers className="w-4 h-4 text-teal-600" />}
          />

          <Input
            label="Videos Created"
            type="number"
            min="0"
            step="1"
            placeholder="e.g. 3"
            value={videoCount}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setVideoCount(e.target.value)}
            icon={<Video className="w-4 h-4 text-indigo-600" />}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
            Notes / Description (Optional)
          </label>
          <textarea
            rows={3}
            placeholder="e.g. Facebook promo banners, TikTok reels, client revisions..."
            value={notes}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400/40 focus:border-teal-500"
          />
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {editingRecord ? 'Save Changes' : 'Save Daily Log'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
