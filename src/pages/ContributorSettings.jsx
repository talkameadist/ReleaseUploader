import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Search, AlertCircle } from "lucide-react";
import {
  getContributorCache,
  removeContributor,
  clearContributorCache,
  getContributorCount
} from '@/utils/contributorCache';

export default function ContributorSettings() {
  const [contributors, setContributors] = useState(getContributorCache());
  const [searchQuery, setSearchQuery] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Filter contributors based on search
  const filteredContributors = contributors.filter(name =>
    name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (name) => {
    removeContributor(name);
    setContributors(getContributorCache());
  };

  const handleClearAll = () => {
    clearContributorCache();
    setContributors([]);
    setShowClearConfirm(false);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">ניהול משתתפים</h1>
          <p className="text-neutral-500 mt-1">
            נהל את רשימת המשתתפים השמורים שלך
          </p>
        </div>
        <Badge variant="secondary" className="text-lg px-4 py-2">
          {getContributorCount()} משתתפים
        </Badge>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-5 h-5" />
          <Input
            type="text"
            placeholder="חפש משתתף..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>
      </Card>

      {/* Contributors Grid */}
      {filteredContributors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredContributors.map(name => (
            <Card key={name} className="p-4 flex items-center justify-between group hover:shadow-md transition-shadow">
              <span className="text-neutral-900 font-medium truncate flex-1 ml-3">
                {name}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleDelete(name)}
                className="text-neutral-400 hover:text-red-500 hover:bg-red-50 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                title="מחק משתתף"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <AlertCircle className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
          <p className="text-neutral-500 text-lg">
            {searchQuery
              ? 'לא נמצאו משתתפים תואמים'
              : 'אין משתתפים שמורים עדיין'}
          </p>
          {!searchQuery && (
            <p className="text-neutral-400 text-sm mt-2">
              משתתפים יתווספו אוטומטית כשתשמור גרסה חדשה
            </p>
          )}
        </Card>
      )}

      {/* Clear All Button */}
      {contributors.length > 0 && (
        <div className="pt-6 border-t border-neutral-200">
          {!showClearConfirm ? (
            <Button
              variant="outline"
              onClick={() => setShowClearConfirm(true)}
              className="text-red-600 border-red-300 hover:bg-red-50 hover:border-red-400"
            >
              <Trash2 className="w-4 h-4 ml-2" />
              מחק את כל המשתתפים
            </Button>
          ) : (
            <Card className="p-4 bg-red-50 border-red-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-red-900">
                      האם אתה בטוח שברצונך למחוק את כל המשתתפים?
                    </p>
                    <p className="text-sm text-red-700 mt-1">
                      פעולה זו לא ניתנת לביטול
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowClearConfirm(false)}
                  >
                    ביטול
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleClearAll}
                  >
                    מחק הכל
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
