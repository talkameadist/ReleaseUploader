import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { mockApi } from "@/api/mockApi";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Disc, Music2, Plus, Calendar, Trash2 } from "lucide-react";
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Releases() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: releases, isLoading } = useQuery({
    queryKey: ['releases'],
    queryFn: () => mockApi.entities.Release.list({
      sort: { created_date: -1 }
    }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => mockApi.entities.Release.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['releases']);
      setConfirmDelete(null);
    },
  });

  const handleReleaseClick = (release) => {
    navigate(createPageUrl('NewRelease'), { state: release });
  };

  const handleDeleteClick = (e, release) => {
    e.stopPropagation();
    setConfirmDelete(release);
  };

  const confirmDeleteRelease = () => {
    if (confirmDelete) {
      deleteMutation.mutate(confirmDelete.id);
    }
  };

  const cancelDelete = () => {
    setConfirmDelete(null);
  };

  // Filter releases by status
  const draftReleases = releases?.filter(r => r.status === 'draft') || [];
  const releasedReleases = releases?.filter(r => r.status === 'submitted') || [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const renderReleaseCard = (release, isDraft = false) => (
    <Card
      key={release.id}
      className="group hover:shadow-lg transition-all duration-300 border-neutral-200 overflow-hidden cursor-pointer"
      onClick={() => handleReleaseClick(release)}
    >
      <CardContent className="p-0">
        <div className="flex flex-col md:flex-row">
          {/* Cover Art */}
          <div className="w-full md:w-48 h-48 bg-neutral-100 flex items-center justify-center text-neutral-300 group-hover:bg-neutral-200 transition-colors overflow-hidden">
            {release.cover_art_url ? (
              <img src={release.cover_art_url} alt={release.title} className="w-full h-full object-cover" />
            ) : (
              <Music2 className="w-12 h-12" />
            )}
          </div>

          <div className="flex-1 p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <Badge variant="secondary" className="mb-2 uppercase tracking-wider text-[10px] font-bold">
                    {release.release_type}
                  </Badge>
                  <h3 className="text-2xl font-bold text-neutral-900 group-hover:text-blue-600 transition-colors">
                    {release.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {isDraft && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={(e) => handleDeleteClick(e, release)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                  <Badge variant="outline" className={release.status === 'submitted' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}>
                    {release.status}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-neutral-500 mt-4">
                <span className="flex items-center gap-1">
                  <Disc className="w-4 h-4" /> {release.tracks?.length || 0} רצועות
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" /> {format(new Date(release.created_date), 'MMM d, yyyy')}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-neutral-100">
              <p className="text-sm text-neutral-500 line-clamp-1">
                <span className="font-medium">רצועות: </span>
                {release.tracks?.map(t => t.title).join(", ") || "No tracks"}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">ההפצות שלי</h1>
        <p className="text-neutral-500 mt-1">נהל וצפה בדיסקוגרפיה שלך.</p>
      </div>

      {/* ADD NEW SECTION */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border-2 border-blue-200 p-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-right flex-1">
            <h2 className="text-2xl font-bold text-neutral-900 mb-2">צור הפצה חדשה</h2>
            <p className="text-neutral-600">התחל להעלות את המוזיקה שלך לפלטפורמות הסטרימינג</p>
          </div>
          <Link to={createPageUrl('ReleaseTypeSelection')}>
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg">
              <Plus className="w-5 h-5 ml-2" /> הפצה חדשה
            </Button>
          </Link>
        </div>
      </div>

      {/* DRAFTS SECTION */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b-2 border-yellow-200">
          <h2 className="text-2xl font-bold text-neutral-900">טיוטות</h2>
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
            {draftReleases.length}
          </Badge>
        </div>

        {draftReleases.length === 0 ? (
          <div className="text-center py-12 bg-yellow-50/50 rounded-xl border border-dashed border-yellow-200">
            <p className="text-neutral-500">אין טיוטות</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {draftReleases.map(release => renderReleaseCard(release, true))}
          </div>
        )}
      </div>

      {/* RELEASED SECTION */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b-2 border-green-200">
          <h2 className="text-2xl font-bold text-neutral-900">פורסמו</h2>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
            {releasedReleases.length}
          </Badge>
        </div>

        {releasedReleases.length === 0 ? (
          <div className="text-center py-12 bg-green-50/50 rounded-xl border border-dashed border-green-200">
            <p className="text-neutral-500">אין הפצות שפורסמו</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {releasedReleases.map(renderReleaseCard)}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={cancelDelete}>
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-2xl font-bold text-neutral-900 mb-2">מחק טיוטה?</h3>
              <p className="text-neutral-600 mb-2">
                האם אתה בטוח שברצונך למחוק את
              </p>
              <p className="font-semibold text-neutral-900 mb-6">"{confirmDelete.title}"?</p>
              <p className="text-sm text-neutral-500 mb-6">פעולה זו לא ניתנת לביטול.</p>

              <div className="flex gap-3 justify-center">
                <Button
                  variant="outline"
                  onClick={cancelDelete}
                  className="min-w-[120px]"
                >
                  ביטול
                </Button>
                <Button
                  className="bg-red-600 hover:bg-red-700 text-white min-w-[120px]"
                  onClick={confirmDeleteRelease}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? 'מוחק...' : 'מחק'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
