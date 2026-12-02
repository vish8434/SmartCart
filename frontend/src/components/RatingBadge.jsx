import React from 'react';
import { Box } from '@mui/material';
import StarIcon from '@mui/icons-material/Star';

// Amber pill showing the average rating, e.g. "4.1 ★". Renders nothing until a product has reviews.
export default function RatingBadge({ rating, size = 12 }) {
  if (!rating) return null;
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.3,
        bgcolor: '#d97706',
        color: '#fff',
        px: 1,
        borderRadius: 999,
        fontSize: size,
        fontWeight: 700,
      }}
    >
      {Number(rating).toFixed(1)}
      <StarIcon sx={{ fontSize: size }} />
    </Box>
  );
}
