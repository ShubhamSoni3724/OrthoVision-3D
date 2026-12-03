import { Info } from 'lucide-react';

/**
 * Displays the core scope boundary required by OrthoVision 3D:
 * user-confirmed parameters drive deterministic geometry, whereas
 * original paper/photo interpretation is guided manually by the user.
 */
export function AccuracyNotice() {
  return (
    <aside
      aria-label="Geometric accuracy notice"
      className="flex items-start gap-3 rounded-xl border border-sky-500/30 bg-sky-950/40 p-3.5 text-xs leading-relaxed text-sky-100"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
      <div>
        <p className="font-semibold text-sky-200">How OrthoVision 3D guarantees accuracy</p>
        <p className="mt-1 text-sky-200/85">
          Once you select a shape family and confirm its dimensions, the 3D solid and 2D
          orthographic projections are computed deterministically. When working from a photo or
          sketch, you verify the shape type and dimensions—arbitrary hand-drawn sketches are not
          auto-interpreted blindly.
        </p>
      </div>
    </aside>
  );
}
