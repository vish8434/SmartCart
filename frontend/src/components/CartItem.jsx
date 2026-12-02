import React from 'react';
import { Box, Avatar, Typography, IconButton, TextField, Paper } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';

export default function CartItem({ item, onUpdateQuantity, onRemove }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, mb: 1.5 }}>
      <Avatar
        variant="rounded"
        src={item.image}
        alt={item.name}
        sx={{ width: 64, height: 64 }}
      />
      <Box flexGrow={1}>
        <Typography fontWeight={600}>{item.name}</Typography>
        <Typography variant="body2" color="text.secondary">
          ₹{Number(item.price).toFixed(2)} each
        </Typography>
      </Box>
      <TextField
        type="number"
        size="small"
        value={item.quantity}
        inputProps={{ min: 1, max: item.stock, style: { width: 60, textAlign: 'center' } }}
        onChange={(e) => {
          const qty = Number(e.target.value);
          if (qty > 0) onUpdateQuantity(item.product_id, qty);
        }}
      />
      <Typography fontWeight={700} minWidth={90} textAlign="right">
        ₹{Number(item.subtotal).toFixed(2)}
      </Typography>
      <IconButton color="error" onClick={() => onRemove(item.product_id)}>
        <DeleteIcon />
      </IconButton>
    </Paper>
  );
}
