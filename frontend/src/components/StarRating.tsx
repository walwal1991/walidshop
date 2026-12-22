'use client';

import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  count?: number;
  size?: number;
}

export function StarRating({ rating, count, size = 14 }: StarRatingProps) {
  const rounded = Math.round(rating);
  return (
    <span className="rating-row" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      <span className="stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            fill={star <= rounded ? '#f59e0b' : 'none'}
            color={star <= rounded ? '#f59e0b' : '#d1d5db'}
            strokeWidth={2}
          />
        ))}
      </span>
      <span style={{ fontWeight: 600, color: '#374151' }}>{rating.toFixed(1)}</span>
      {count !== undefined && <span>({count})</span>}
    </span>
  );
}
