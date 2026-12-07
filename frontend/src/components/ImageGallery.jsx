import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';

// Large main image with a thumbnail strip; hovering or clicking a thumbnail switches the main image.
export default function ImageGallery({ images, alt }) {
  const list = images && images.length ? images : ['/uploads/products/placeholder.png'];
  const [active, setActive] = useState(0);

  useEffect(() => setActive(0), [images]);

  return (
    <Box display="flex" gap={1.5} flexDirection={{ xs: 'column-reverse', sm: 'row' }}>
      {list.length > 1 && (
        <Box display="flex" flexDirection={{ xs: 'row', sm: 'column' }} gap={1} sx={{ overflow: 'auto', maxHeight: { sm: 400 } }}>
          {list.map((src, i) => (
            <Box
              key={src}
              component="img"
              src={src}
              alt={`${alt} ${i + 1}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              sx={{
                width: 64,
                height: 64,
                flexShrink: 0,
                objectFit: 'cover',
                cursor: 'pointer',
                borderRadius: 2,
                border: '2px solid',
                borderColor: i === active ? 'primary.main' : 'divider',
              }}
            />
          ))}
        </Box>
      )}
      <Box
        component="img"
        src={list[active]}
        alt={alt}
        sx={{ flex: 1, minWidth: 0, width: '100%', objectFit: 'contain', maxHeight: 400, border: '1px solid #f0f0f0', p: 2 }}
      />
    </Box>
  );
}
