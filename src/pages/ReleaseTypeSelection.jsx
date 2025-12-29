import React from 'react';
import { Link } from 'react-router-dom';
import { Disc, Layers } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { Card } from "@/components/ui/card";

export default function ReleaseTypeSelection() {
  return (
    <div className="max-w-4xl mx-auto py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold text-neutral-900 mb-4">
          סוג ההפצה
        </h1>
        <p className="text-lg text-neutral-500">
          בחר את סוג ההפצה שברצונך ליצור היום
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Link to={`${createPageUrl('ReleaseUpload')}?type=single`}>
          <Card className="p-8 h-full hover:shadow-xl transition-all duration-300 border-2 hover:border-neutral-900 cursor-pointer group">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-neutral-100 flex items-center justify-center group-hover:bg-neutral-900 transition-colors">
                <Disc className="w-10 h-10 text-neutral-900 group-hover:text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold mb-2">סינגל (Standalone)</h3>
                <p className="text-neutral-500">
                  שיר אחד העומד בפני עצמו. דורש קובץ אודיו אחד ועטיפה אחת.
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link to={`${createPageUrl('ReleaseUpload')}?type=multi`}>
          <Card className="p-8 h-full hover:shadow-xl transition-all duration-300 border-2 hover:border-neutral-900 cursor-pointer group">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-neutral-100 flex items-center justify-center group-hover:bg-neutral-900 transition-colors">
                <Layers className="w-10 h-10 text-neutral-900 group-hover:text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold mb-2">אלבום / EP</h3>
                <p className="text-neutral-500">
                  אוסף שירים. ניתן לסמן שירים בודדים מתוכו כסינגלים נפרדים.
                </p>
              </div>
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
}
