import { useState } from 'react';
import { Play } from 'lucide-react';

/**
 * A lightweight YouTube player. Shows the thumbnail with a play button and only
 * loads the YouTube iframe once the visitor clicks — so the page stays fast and
 * nothing shifts on load (the 16:9 box is reserved up front). Uses the
 * privacy-friendly youtube-nocookie host.
 */
export default function VideoEmbed({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="relative aspect-video">
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${title}`}
            className="group focus-ring absolute inset-0 h-full w-full"
          >
            <img
              src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
              }}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/30" />
            <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full bg-action text-white shadow-lg transition-transform group-hover:scale-105">
              <Play className="ml-0.5 h-7 w-7 fill-current" strokeWidth={1.5} aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
