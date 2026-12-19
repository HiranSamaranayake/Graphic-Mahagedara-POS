import React, { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Table, type Column } from '../components/ui/Table';
import { AddDailyWorkModal } from '../components/forms/AddDailyWorkModal';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import type { DailyPostCountRecord } from '../types';
import {
  fetchDailyPostCountsFromDb,
  deleteDailyPostCountFromDb,
} from '../services/postCountService';
import { formatDate } from '../utils/formatters';
import {
  Layers,
  Video,
  Plus,
  Calendar,
  Edit3,
  Trash2,
  RefreshCw,
  CheckCircle2,
  User,
} from 'lucide-react';

export const DailyPostCount: React.FC = () => {
  const { role, profile } = useAuth();
  const { addToast } = useApp();

  const isUnauthorized = role === 'Staff' && profile?.staffCategory !== 'Graphic Designer';

  const [postCounts, setPostCounts] = useState<DailyPostCountRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingRecord, setEditingRecord] = useState<DailyPostCountRecord | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDailyPostCountsFromDb();
      setPostCounts(data);
    } catch (err) {
      console.error('Failed to load daily post & video counts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isUnauthorized) {
      loadRecords();
    }
  }, [isUnauthorized, loadRecords]);

  if (isUnauthorized) {
    return <Navigate to="/dashboard" replace />;
  }

  const openAddModal = () => {
    setEditingRecord(null);
    setIsModalOpen(true);
  };

  const openEditModal = (record: DailyPostCountRecord) => {
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) {
      return;
    }

    try {
      await deleteDailyPostCountFromDb(id);
      addToast({
        type: 'info',
        title: 'Record Deleted',
        message: 'Daily post & video count record deleted successfully.',
      });
      await loadRecords();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Failed to delete record.',
      });
    }
  };

  const columns: Column<DailyPostCountRecord>[] = [
    {
      header: 'Date',
      accessor: (row) => (
        <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
          <Calendar className="w-4 h-4 text-teal-600" />
          <span>{formatDate(row.postDate)}</span>
        </div>
      ),
    },
    {
      header: 'Staff Member',
      accessor: (row) => (
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <User className="w-3.5 h-3.5 text-teal-600" />
          <span>{row.staffName || 'Graphic Designer'}</span>
        </div>
      ),
    },
    {
      header: 'Posts',
      accessor: (row) => (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 font-extrabold text-xs">
          <Layers className="w-3 h-3" />
          {row.postCount} Posts
        </span>
      ),
    },
    {
      header: 'Videos',
      accessor: (row) => (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 font-extrabold text-xs">
          <Video className="w-3 h-3" />
          {row.videoCount} Videos
        </span>
      ),
    },
    {
      header: 'Notes / Details',
      accessor: (row) => (
        <span className="text-xs text-slate-500 truncate max-w-xs block">
          {row.notes || '—'}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => openEditModal(row)}
            className="p-1.5 rounded-lg text-slate-600 hover:text-teal-600 hover:bg-teal-50 transition-colors cursor-pointer"
            title="Edit Record"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            title="Delete Record"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  // Totals calculations
  const totalPostsLogged = postCounts.reduce((sum, r) => sum + r.postCount, 0);
  const totalVideosLogged = postCounts.reduce((sum, r) => sum + r.videoCount, 0);
  const avgPosts = postCounts.length > 0 ? (totalPostsLogged / postCounts.length).toFixed(1) : '0';
  const avgVideos = postCounts.length > 0 ? (totalVideosLogged / postCounts.length).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Posts & Videos"
        subtitle={
          role === 'Admin'
            ? 'Track & manage graphic designers daily artwork posts and video creation history'
            : 'Log your daily completed posts and videos and track your productivity'
        }
        action={
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              onClick={loadRecords}
              isLoading={loading}
              icon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              onClick={openAddModal}
              icon={<Plus className="w-4 h-4" />}
            >
              Log Posts &amp; Videos
            </Button>
          </div>
        }
      />

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Total Posts Recorded</p>
            <p className="text-2xl font-black text-teal-600 mt-1">{totalPostsLogged}</p>
          </div>
          <div className="p-3 bg-teal-50 rounded-xl text-teal-600">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Total Videos Recorded</p>
            <p className="text-2xl font-black text-indigo-600 mt-1">{totalVideosLogged}</p>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
            <Video className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Entries Logged</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{postCounts.length}</p>
          </div>
          <div className="p-3 bg-slate-100 rounded-xl text-slate-600">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Average / Entry</p>
            <p className="text-sm font-black text-cyan-700 mt-1.5">
              {avgPosts} Posts · {avgVideos} Videos
            </p>
          </div>
          <div className="p-3 bg-cyan-50 rounded-xl text-cyan-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Table */}
      <Table
        columns={columns}
        data={postCounts}
        keyExtractor={(row) => row.id}
        emptyMessage="No daily posts or videos recorded yet. Click 'Log Posts & Videos' to add your first record."
      />

      {/* Add / Edit Modal */}
      <AddDailyWorkModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingRecord={editingRecord}
        onSaved={loadRecords}
      />
    </div>
  );
};
