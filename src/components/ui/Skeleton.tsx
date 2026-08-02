import { cn } from '../../utils/cn';

interface SkeletonProps {
  className?: string;
  rounded?: boolean;
}

export function Skeleton({ className, rounded = false }: SkeletonProps) {
  return (
    <div
      className={cn(
        'bg-line-soft animate-pulse',
        rounded ? 'rounded-full' : 'rounded-xl',
        className
      )}
    />
  );
}

export function WordCardSkeleton() {
  return (
    <div className="card flex flex-col gap-6 min-h-[60vh]">
      <div className="flex items-center gap-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-16" rounded />
      </div>
      <div className="flex-1 flex flex-col gap-4">
        <Skeleton className="h-14 w-3/4" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-14 flex-1 rounded-2xl" />
        <Skeleton className="h-14 flex-1 rounded-2xl" />
      </div>
    </div>
  );
}
