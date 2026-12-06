import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Chip, Alert } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { toast } from 'react-toastify';
import Loader from './Loader';
import AddressFormDialog from './AddressFormDialog';
import { addressService } from '../services/addressService';
import { formatAddress } from '../utils/address';
import { useAuth } from '../hooks/useAuth';

// "Manage Addresses" list: add, edit, delete and set default.
export default function AddressManager() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, address: null });

  const load = () => addressService.getAddresses().then((res) => setAddresses(res.addresses));

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleDelete = async (a) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await addressService.deleteAddress(a.id);
      toast.info('Address deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete address');
    }
  };

  const makeDefault = async (a) => {
    try {
      await addressService.updateAddress(a.id, { ...a, is_default: true });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update address');
    }
  };

  if (loading) return <Loader height="20vh" />;

  return (
    <Box>
      <Typography variant="h6" fontWeight={700} mb={2}>
        Manage Addresses
      </Typography>
      <Button
        fullWidth
        startIcon={<AddIcon />}
        onClick={() => setDialog({ open: true, address: null })}
        sx={{ justifyContent: 'flex-start', border: '1px solid', borderColor: 'divider', borderRadius: 2, py: 1.5, mb: 2 }}
      >
        ADD A NEW ADDRESS
      </Button>
      {addresses.length === 0 && <Alert severity="info">You have no saved addresses.</Alert>}
      {addresses.map((a) => (
        <Box key={a.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, mb: 1.5 }}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Chip label={a.type.toUpperCase()} size="small" />
            {a.is_default && <Chip label="DEFAULT" size="small" color="primary" variant="outlined" />}
          </Box>
          <Typography fontWeight={700} mt={1}>
            {a.full_name} <span style={{ marginLeft: 12 }}>{a.phone}</span>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {formatAddress(a)}
          </Typography>
          <Box mt={1}>
            <Button size="small" onClick={() => setDialog({ open: true, address: a })}>Edit</Button>
            <Button size="small" color="error" onClick={() => handleDelete(a)}>Delete</Button>
            {!a.is_default && <Button size="small" onClick={() => makeDefault(a)}>Set as default</Button>}
          </Box>
        </Box>
      ))}
      <AddressFormDialog
        open={dialog.open}
        address={dialog.address}
        defaultName={user?.name}
        onClose={() => setDialog({ open: false, address: null })}
        onSaved={() => {
          setDialog({ open: false, address: null });
          load();
        }}
      />
    </Box>
  );
}
