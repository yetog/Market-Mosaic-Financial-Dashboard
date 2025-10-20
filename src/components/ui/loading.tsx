import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2, TrendingUp, BarChart3, DollarSign } from 'lucide-react';

// Loading Spinner Component
interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  };

  return (
    <Loader2
      className={cn(
        'animate-spin text-muted-foreground',
        sizeClasses[size],
        className
      )}
    />
  );
};

// Skeleton Loading Component
interface SkeletonProps {
  className?: string;
  variant?: 'default' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'default',
  width,
  height
}) => {
  const baseClasses = 'animate-pulse bg-muted';

  const variantClasses = {
    default: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-none'
  };

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      className={cn(
        baseClasses,
        variantClasses[variant],
        className
      )}
      style={style}
    />
  );
};

// Card Loading Skeleton
export const CardSkeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('border rounded-lg p-6 space-y-4', className)}>
    <div className="flex items-center space-x-4">
      <Skeleton variant="circular" width={40} height={40} />
      <div className="space-y-2 flex-1">
        <Skeleton height={16} width="60%" />
        <Skeleton height={12} width="40%" />
      </div>
    </div>
    <div className="space-y-2">
      <Skeleton height={12} width="100%" />
      <Skeleton height={12} width="80%" />
      <Skeleton height={12} width="60%" />
    </div>
  </div>
);

// Table Loading Skeleton
interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 4,
  className
}) => (
  <div className={cn('space-y-3', className)}>
    {/* Header */}
    <div className="flex space-x-4 border-b pb-2">
      {Array.from({ length: columns }).map((_, index) => (
        <Skeleton key={index} height={16} className="flex-1" />
      ))}
    </div>

    {/* Rows */}
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <div key={rowIndex} className="flex space-x-4 py-2">
        {Array.from({ length: columns }).map((_, colIndex) => (
          <Skeleton key={colIndex} height={14} className="flex-1" />
        ))}
      </div>
    ))}
  </div>
);

// Chart Loading Skeleton
export const ChartSkeleton: React.FC<{ className?: string; height?: number }> = ({
  className,
  height = 200
}) => (
  <div className={cn('space-y-4', className)}>
    <div className="flex justify-between items-center">
      <Skeleton height={20} width="30%" />
      <Skeleton height={16} width="20%" />
    </div>
    <Skeleton height={height} className="w-full rounded-lg" />
    <div className="flex justify-center space-x-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex items-center space-x-2">
          <Skeleton variant="circular" width={12} height={12} />
          <Skeleton height={12} width={40} />
        </div>
      ))}
    </div>
  </div>
);

// Page Loading Component
interface PageLoadingProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  className?: string;
}

export const PageLoading: React.FC<PageLoadingProps> = ({
  title = 'Loading',
  subtitle = 'Please wait while we fetch your data...',
  icon,
  className
}) => (
  <div className={cn(
    'flex flex-col items-center justify-center min-h-[400px] space-y-4',
    className
  )}>
    <div className="flex items-center justify-center space-x-3">
      {icon || <TrendingUp className="h-8 w-8 text-primary animate-pulse" />}
      <LoadingSpinner size="lg" />
    </div>
    <div className="text-center space-y-2">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm">{subtitle}</p>
    </div>
  </div>
);

// Financial Data Loading with Context
export const FinancialPageLoading: React.FC<{
  type?: 'stocks' | 'portfolio' | 'markets' | 'analysis';
  className?: string;
}> = ({ type = 'stocks', className }) => {
  const configs = {
    stocks: {
      icon: <BarChart3 className="h-8 w-8 text-green-500 animate-pulse" />,
      title: 'Loading Stock Data',
      subtitle: 'Fetching real-time market information...'
    },
    portfolio: {
      icon: <TrendingUp className="h-8 w-8 text-blue-500 animate-pulse" />,
      title: 'Loading Portfolio',
      subtitle: 'Calculating your portfolio performance...'
    },
    markets: {
      icon: <BarChart3 className="h-8 w-8 text-purple-500 animate-pulse" />,
      title: 'Loading Market Data',
      subtitle: 'Fetching global market indices...'
    },
    analysis: {
      icon: <DollarSign className="h-8 w-8 text-orange-500 animate-pulse" />,
      title: 'Running Analysis',
      subtitle: 'Processing financial data and generating insights...'
    }
  };

  const config = configs[type];

  return <PageLoading {...config} className={className} />;
};

// Button Loading State
interface LoadingButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  children: React.ReactNode;
  loadingText?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export const LoadingButton: React.FC<LoadingButtonProps> = ({
  loading = false,
  children,
  loadingText,
  disabled,
  className,
  variant = 'default',
  size = 'default',
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background';

  const variantClasses = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    outline: 'border border-input hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'underline-offset-4 hover:underline text-primary'
  };

  const sizeClasses = {
    default: 'h-10 py-2 px-4',
    sm: 'h-9 px-3 rounded-md',
    lg: 'h-11 px-8 rounded-md',
    icon: 'h-10 w-10'
  };

  return (
    <button
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={loading || disabled}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" className="mr-2" />}
      {loading ? (loadingText || 'Loading...') : children}
    </button>
  );
};

// Loading Overlay
interface LoadingOverlayProps {
  loading: boolean;
  children: React.ReactNode;
  className?: string;
  backdrop?: boolean;
  text?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  loading,
  children,
  className,
  backdrop = true,
  text = 'Loading...'
}) => (
  <div className={cn('relative', className)}>
    {children}
    {loading && (
      <div className={cn(
        'absolute inset-0 flex items-center justify-center z-10',
        backdrop && 'bg-background/50 backdrop-blur-sm'
      )}>
        <div className="flex flex-col items-center space-y-2">
          <LoadingSpinner size="lg" />
          <p className="text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
    )}
  </div>
);

// Progress Loading Bar
interface ProgressLoadingProps {
  progress?: number;
  text?: string;
  className?: string;
  animated?: boolean;
}

export const ProgressLoading: React.FC<ProgressLoadingProps> = ({
  progress,
  text,
  className,
  animated = true
}) => (
  <div className={cn('space-y-2', className)}>
    {text && (
      <div className="flex justify-between text-sm">
        <span>{text}</span>
        {progress !== undefined && <span>{Math.round(progress)}%</span>}
      </div>
    )}
    <div className="w-full bg-muted rounded-full h-2">
      <div
        className={cn(
          'bg-primary h-2 rounded-full transition-all duration-300',
          animated && progress === undefined && 'animate-pulse'
        )}
        style={{
          width: progress !== undefined ? `${progress}%` : '60%'
        }}
      />
    </div>
  </div>
);

// Dots Loading Animation
export const DotsLoading: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('flex space-x-1', className)}>
    {[0, 1, 2].map((index) => (
      <div
        key={index}
        className="w-2 h-2 bg-current rounded-full animate-pulse"
        style={{
          animationDelay: `${index * 0.2}s`,
          animationDuration: '1.4s'
        }}
      />
    ))}
  </div>
);