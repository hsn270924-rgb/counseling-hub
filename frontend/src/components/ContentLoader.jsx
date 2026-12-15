
export const ContentLoader = () => {
    return (
      <div className="flex min-h-[calc(100vh-64px)] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
  
          <p className="text-sm text-gray-500">
            Loading, please wait...
          </p>
        </div>
      </div>
    );
  };
  