import React from 'react';
import { ArrowLeft, Compass, Home } from 'lucide-react';

interface NotFoundPageProps {
  path: string;
  academyName: string;
  isAuthenticated: boolean;
  onGoHome: () => void;
  onGoWorkspace: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  path,
  academyName,
  isAuthenticated,
  onGoHome,
  onGoWorkspace,
}) => {
  return (
    <div className="surface-ivory grid min-h-screen place-items-center px-5 py-10">
      <div className="card-3d w-full max-w-md rounded-3xl p-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#fff6dc] text-[#9a6b00]">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[2px] text-[#9a6b00]">
          404 · Page Not Found
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#0b1b3d]">
          We couldn&apos;t find this page
        </h1>
        <p className="mt-2 text-sm text-[#5b6b8f]">
          The route <span className="font-mono text-xs text-[#0b1b3d]">{path}</span> does not exist on {academyName}.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {isAuthenticated && (
            <button
              type="button"
              onClick={onGoWorkspace}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b1b3d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16306a]"
            >
              <ArrowLeft className="h-4 w-4 text-[#d4a437]" />
              Academy Hub
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e4e8f0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0b1b3d] hover:border-[#d4a437]"
          >
            <Home className="h-4 w-4 text-[#d4a437]" />
            Public Home
          </button>
        </div>
      </div>
    </div>
  );
};
