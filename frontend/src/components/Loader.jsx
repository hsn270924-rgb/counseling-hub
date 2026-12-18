
export const PageLoader = () => {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-cream">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-sage-100 border-t-sage" />
  
          <p className="text-sm font-medium text-ink-muted">
            Loading, please wait...
          </p>
        </div>
      </div>
    );
  };
  