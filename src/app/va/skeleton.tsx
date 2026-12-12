import Hero from "./hero.tsx";
import { DogStage } from "./talking-dog.tsx";

const Bone = ({ className }: { className: string }) => <span className={`bone block ${className}`} />;

// Shown while the jobs load. Same boxes and sizes as the real page, so it swaps in without jumping.
export default function GardenSkeleton() {
  return (
    <div className="garden relative min-h-screen overflow-x-clip" aria-busy="true">
      <p className="sr-only" role="status">
        Loading your jobs
      </p>
      <div inert>
        <Hero
          action={<Bone className="m-1 h-11 w-[86px]" />}
          dog={<DogStage>Wait lang love, kinukuha ko pa yung jobs mo...</DogStage>}
          search={
            <div className="px mx-auto mt-10 flex max-w-xl items-center gap-2 p-2 pl-4">
              <Bone className="my-1 h-11 flex-1" />
              <Bone className="my-1 h-11 w-[93px]" />
            </div>
          }
          counter={<Bone className="mx-auto h-[22px] w-48" />}
        />

        <section className="bg-[var(--hot)] pb-16 pt-6">
          <p className="px-5 text-center font-display text-[15px] font-semibold tracking-[0.2em] text-white/90">MY PICKS FOR YOU TODAY</p>
          <div className="mx-auto mt-6 max-w-3xl px-5">
            <div className="px p-5">
              <Bone className="h-7 w-56" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2 border-b-2 border-dashed border-[var(--separator)] py-4 last:border-0">
                  <Bone className="h-5 w-4/5" />
                  <Bone className="h-4 w-2/5" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-5 pb-20 pt-10">
          <Bone className="mt-3 h-14 w-full" />
          <div className="mt-4 flex gap-3 overflow-hidden">
            {[92, 84, 104, 140].map((w) => (
              <span key={w} className="bone block h-11 shrink-0" style={{ width: w }} />
            ))}
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 min-[700px]:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="px p-5">
                <Bone className="h-6 w-24" />
                <Bone className="mt-3 h-6 w-11/12" />
                <Bone className="mt-2 h-6 w-3/5" />
                <Bone className="mt-5 h-8 w-32" />
                <div className="mt-6 flex gap-4">
                  <Bone className="h-12 flex-1" />
                  <Bone className="h-12 flex-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
