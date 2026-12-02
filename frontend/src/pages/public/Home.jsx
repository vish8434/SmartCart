import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Grid, Chip, Dialog, DialogTitle, DialogContent } from '@mui/material';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import BoltIcon from '@mui/icons-material/Bolt';
import ReceiptIcon from '@mui/icons-material/Receipt';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { toast } from 'react-toastify';
import ProductCard from '../../components/ProductCard';
import QRScanner from '../../components/QRScanner';
import Loader from '../../components/Loader';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';

const features = [
  { icon: <QrCodeScannerIcon />, title: 'Scan & add', text: 'Point at a QR code and the item is in your cart.' },
  { icon: <ReceiptIcon />, title: 'Instant invoice', text: 'Pay and download your bill in seconds.' },
  { icon: <AutoAwesomeIcon />, title: 'Smart picks', text: 'Recommendations based on what you shop.' },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    productService
      .getProducts({ limit: 8, sortBy: 'created_at', sortOrder: 'desc' })
      .then((res) => setProducts(res.products))
      .finally(() => setLoading(false));
    categoryService.getCategories().then((res) => setCategories(res.categories)).catch(() => {});
  }, []);

  const handleScanSuccess = async (payload) => {
    if (!payload.sku) {
      toast.error('Unrecognized QR code');
      return;
    }
    try {
      const res = await productService.getProductBySKU(payload.sku);
      if (!user) {
        setScannerOpen(false);
        navigate(`/products/${res.product.id}`);
        return;
      }
      await addToCart(res.product.id, 1);
      toast.success(`${res.product.name} added to cart via QR scan`);
      setScannerOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Product not found');
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 4,
          alignItems: 'center',
          p: { xs: 3, md: 6 },
          mb: 4,
          borderRadius: 6,
          color: '#0f172a',
          background: 'radial-gradient(circle at 85% 20%, #99f6e4 0%, transparent 50%), linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)',
        }}
      >
        <Box flex={1.2}>
          <Chip icon={<BoltIcon />} label="Scan-first shopping" sx={{ bgcolor: 'rgba(13,148,136,0.12)', color: '#0f766e', mb: 2 }} />
          <Typography variant="h3" fontWeight={800} sx={{ letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Shop at the speed of a scan.
          </Typography>
          <Typography variant="h6" fontWeight={400} sx={{ color: '#475569', mt: 2, mb: 3 }}>
            Scan product QR codes, build your cart in real time and check out with an instant digital invoice.
          </Typography>
          <Box display="flex" gap={1.5} flexWrap="wrap">
            <Button
              variant="contained"
              size="large"
              startIcon={<QrCodeScannerIcon />}
              onClick={() => setScannerOpen(true)}
              sx={{ bgcolor: '#0d9488', color: '#fff', '&:hover': { bgcolor: '#0f766e' } }}
            >
              Scan Product QR
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<StorefrontIcon />}
              onClick={() => navigate('/products')}
              sx={{ color: '#0f766e', borderColor: '#0d9488' }}
            >
              Browse Products
            </Button>
            {user && (
              <Button
                size="large"
                startIcon={<ReceiptLongIcon />}
                onClick={() => navigate('/orders')}
                sx={{ color: '#475569' }}
              >
                My Orders
              </Button>
            )}
          </Box>
        </Box>
        <Box flex={1} display="flex" flexDirection="column" gap={1.5} width="100%">
          {features.map((f) => (
            <Box
              key={f.title}
              sx={{
                display: 'flex',
                gap: 2,
                alignItems: 'center',
                p: 2,
                borderRadius: 4,
                bgcolor: '#fff',
                border: '1px solid #99f6e4',
              }}
            >
              <Box sx={{ display: 'flex', p: 1.2, borderRadius: 3, bgcolor: 'rgba(13,148,136,0.12)', color: '#0d9488' }}>
                {f.icon}
              </Box>
              <Box>
                <Typography fontWeight={700}>{f.title}</Typography>
                <Typography variant="body2" sx={{ color: '#475569' }}>
                  {f.text}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      {categories.length > 0 && (
        <Box mb={4}>
          <Typography variant="h5" mb={1.5}>
            Shop by category
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap">
            {categories.map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                clickable
                onClick={() => navigate(`/products?category=${c.id}`)}
                sx={{
                  bgcolor: '#fff',
                  border: '1px solid #e2e8f0',
                  fontWeight: 600,
                  px: 1,
                  py: 2.2,
                  fontSize: 14,
                  '&:hover': { bgcolor: '#ccfbf1', borderColor: '#0d9488' },
                }}
              />
            ))}
          </Box>
        </Box>
      )}

      <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={2}>
        <Typography variant="h5">Just in</Typography>
        <Button onClick={() => navigate('/products')}>View all →</Button>
      </Box>

      {loading ? (
        <Loader height="30vh" />
      ) : (
        <Grid container spacing={3}>
          {products.map((product) => (
            <Grid item xs={12} sm={6} md={3} key={product.id}>
              <ProductCard product={product} />
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={scannerOpen} onClose={() => setScannerOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Scan Product QR Code</DialogTitle>
        <DialogContent>
          <QRScanner onScanSuccess={handleScanSuccess} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}
