
export const ContentLoader = () => {
    return (
      <div className="flex min-h-[calc(100vh-64px)] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-sage-100 border-t-sage" />
  
          <p className="text-sm text-ink-muted">
            Loading, please wait...
          </p>
        </div>
      </div>
    );
  };
  