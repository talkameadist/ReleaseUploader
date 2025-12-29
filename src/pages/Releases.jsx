import React from 'react';
import { useQuery } from "@tanstack/react-query";
import { mockApi } from "@/api/mockApi";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Disc, Music2, Plus, Calendar } from "lucide-react";
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Releases() {
  const navigate = useNavigate();
  const { data: releases, isLoading } = useQuery({
    queryKey: ['releases'],
    queryFn: () => mockApi.entities.Release.list({
      sort: { created_date: -1 }
    }),
  });

  const handleReleaseClick = (release) => {
    navigate(createPageUrl('NewRelease'), { state: release });
  };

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

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">ההפצות שלי</h1>
          <p className="text-neutral-500 mt-1">נהל וצפה בדיסקוגרפיה שלך.</p>
        </div>
        <Link to={createPageUrl('ReleaseTypeSelection')}>
          <Button className="bg-neutral-900 hover:bg-neutral-800 text-white">
            <Plus className="w-4 h-4 ml-2" /> הפצה חדשה
          </Button>
        </Link>
      </div>

      {releases?.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-neutral-300">
          <Disc className="w-16 h-16 mx-auto text-neutral-200 mb-4" />
          <h3 className="text-xl font-medium text-neutral-900">אין עדיין הפצות</h3>
          <p className="text-neutral-500 mt-2 mb-6">התחל את המסע שלך ביצירת ההפצה הראשונה.</p>
          <Link to={createPageUrl('ReleaseTypeSelection')}>
            <Button>צור הפצה</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {releases?.map((release) => (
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
                        <Badge variant="outline" className={release.status === 'submitted' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}>
                          {release.status}
                        </Badge>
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
          ))}
        </div>
      )}
    </div>
  );
}
