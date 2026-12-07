export function FillupoWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={className} role="img" aria-label="fillupo">
      <span className="relative inline-block leading-none" aria-hidden="true">
        &#305;<span className="absolute left-1/2 top-[-0.06em] h-[0.3em] w-[0.3em] -translate-x-1/2 rounded-full bg-[#f58220]" />
      </span>llupo
    </span>
  );
}
