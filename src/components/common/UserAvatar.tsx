import React, { useState } from 'react';

interface UserAvatarProps {
  name: string;
  avatar?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatar,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const getInitials = (fullName: string) => {
    if (!fullName) return 'U';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-7 h-7 text-xs',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm font-bold',
    xl: 'w-14 h-14 text-base font-black',
  };

  const initials = getInitials(name);

  // Background gradient based on user name hash
  const colors = [
    'from-amber-500 to-amber-700 text-slate-950',
    'from-amber-400 to-yellow-600 text-slate-950',
    'from-orange-500 to-amber-600 text-white',
    'from-yellow-500 to-amber-600 text-slate-950',
    'from-amber-600 to-amber-800 text-white',
  ];
  const charCode = (name || 'A').charCodeAt(0) + (name || 'A').charCodeAt((name?.length || 1) - 1);
  const colorScheme = colors[charCode % colors.length];

  if (!avatar || imgError) {
    return (
      <div
        className={`rounded-xl bg-gradient-to-tr ${colorScheme} flex items-center justify-center font-black select-none shrink-0 shadow-xs border border-amber-400/40 ${sizeClasses[size]} ${className}`}
        title={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <div className={`relative rounded-xl overflow-hidden shrink-0 border border-amber-500/40 bg-slate-800 ${sizeClasses[size]} ${className}`}>
      <img
        src={avatar}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};
