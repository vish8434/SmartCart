import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography, Radio, Button, Chip, Alert } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { toast } from 'react-toastify';
import Loader from './Loader';
import AddressFormDialog from './AddressFormDialog';
import { addressService } from '../services/addressService';
import { formatAddress } from '../utils/address';
import { useAuth } from '../hooks/useAuth';

// Flipkart-style "Delivery Address" step: pick a saved address or add / edit / remove one.
export default function AddressPicker({ selectedId, onSelect }) {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, address: null });

  const load = async (preferId) => {
    const res = await addressService.getAddresses();
    setAddresses(res.addresses);
    const keep = res.addresses.find((a) => a.id === (preferId ?? selectedId));
    const fallback = res.addresses.find((a) => a.is_default) || res.addresses[0];
    onSelect((keep || fallback)?.id ?? null);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (address) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await addressService.deleteAddress(address.id);
      toast.info('Address deleted');
      await load(selectedId === address.id ? null : selectedId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete address');
    }
  };

  if (loading) return <Loader height="10vh" />;

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" fontWeight={700} mb={2}>
        Delivery Address
      </Typography>

      {addresses.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Add a delivery address to place your order.
        </Alert>
      )}

      {addresses.map((a) => {
        const selected = a.id === selectedId;
        return (
          <Box
            key={a.id}
            onClick={() => onSelect(a.id)}
            sx={{
              display: 'flex',
              gap: 1,
              p: 2,
              mb: 1.5,
              cursor: 'pointer',
              borderRadius: 3,
              border: '1px solid',
              borderColor: selected ? 'primary.main' : 'divider',
              bgcolor: selected ? 'rgba(13,148,136,0.06)' : 'transparent',
            }}
          >
            <Radio checked={selected} sx={{ alignSelf: 'flex-start', p: 0.5 }} />
            <Box flex={1}>
              <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <Typography fontWeight={700}>{a.full_name}</Typography>
                <Chip label={a.type} size="small" />
                {a.is_default && <Chip label="Default" size="small" color="primary" variant="outlined" />}
                <Typography fontWeight={600}>{a.phone}</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {formatAddress(a)}
              </Typography>
              {selected && (
                <Box mt={1}>
                  <Button size="small" onClick={(e) => { e.stopPropagation(); setDialog({ open: true, address: a }); }}>
                    Edit
                  </Button>
                  <Button size="small" color="error" onClick={(e) => { e.stopPropagation(); handleDelete(a); }}>
                    Delete
                  </Button>
                </Box>
              )}
            </Box>
          </Box>
        );
      })}

      <Button startIcon={<AddIcon />} onClick={() => setDialog({ open: true, address: null })}>
        Add a new address
      </Button>

      <AddressFormDialog
        open={dialog.open}
        address={dialog.address}
        defaultName={user?.name}
        onClose={() => setDialog({ open: false, address: null })}
        onSaved={(saved) => {
          setDialog({ open: false, address: null });
          load(saved.id);
        }}
      />
    </Paper>
  );
}
