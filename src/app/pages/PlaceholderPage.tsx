import React from 'react';
import { Construction } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Link } from 'react-router';

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="max-w-[1440px] mx-auto px-6 py-16 animate-in fade-in duration-500 flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-24 h-24 bg-purple-50 rounded-full flex items-center justify-center mb-6">
        <Construction className="w-12 h-12 text-[#6900FD]" />
      </div>
      <h1 className="text-3xl font-bold text-slate-900 mb-4">{title}</h1>
      <p className="text-slate-500 max-w-md mb-8 text-lg">
        We're working hard to bring you the full {title.toLowerCase()} experience. Stay tuned for updates!
      </p>
      <Link to="/">
        <Button className="bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-full px-8 py-6 shadow-lg shadow-purple-500/20 text-base font-medium">
          Return to Dashboard
        </Button>
      </Link>
    </main>
  );
}