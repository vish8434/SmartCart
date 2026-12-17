import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { Box, Grid, Typography, Button, Chip, Divider, Paper, Breadcrumbs, Link } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import { getDiscount } from '../../utils/pricing';
import RatingBadge from '../../components/RatingBadge';
import ImageGallery from '../../components/ImageGallery';
import ReviewSection from '../../components/ReviewSection';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import ProductCard from '../../components/ProductCard';
import { productService } from '../../services/productService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    productService
      .getProductById(id)
      .then((res) => {
        setProduct(res.product);
        setRecommendations(res.recommendations);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const refreshProduct = () => productService.getProductById(id).then((res) => setProduct(res.product));

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addToCart(product.id, 1);
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  const handleBuyNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addToCart(product.id, 1);
      navigate('/checkout', { state: { buyNowProductId: product.id } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to proceed');
    }
  };

  if (loading) return <Loader />;
  if (!product) return <Typography>Product not found.</Typography>;

  const discount = getDiscount(product);

  return (
    <Box>
      <Paper elevation={0} sx={{ p: { xs: 2, md: 3 } }}>
        <Grid container spacing={4}>
          <Grid item xs={12} md={5}>
            <ImageGallery images={product.images} alt={product.name} />
            <Box display="flex" gap={1.5} mt={2}>
              <Button
                fullWidth
                variant="outlined"
                size="large"
                startIcon={<AddShoppingCartIcon />}
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                sx={{ fontWeight: 700 }}
              >
                Add to Cart
              </Button>
              <Button
                fullWidth
                variant="contained"
                disableElevation
                size="large"
                startIcon={<FlashOnIcon />}
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
                sx={{ bgcolor: '#0d9488', '&:hover': { bgcolor: '#0f766e' }, fontWeight: 700 }}
              >
                Buy Now
              </Button>
            </Box>
          </Grid>
          <Grid item xs={12} md={7}>
            <Breadcrumbs separator="›" sx={{ fontSize: 12 }}>
              <Link component={RouterLink} to="/" underline="hover" color="text.secondary" variant="caption">
                Home
              </Link>
              {product.category_id ? (
                <Link
                  component={RouterLink}
                  to={`/products?category=${product.category_id}`}
                  underline="hover"
                  color="text.secondary"
                  variant="caption"
                >
                  {product.category_name || 'Uncategorized'}
                </Link>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  {product.category_name || 'Uncategorized'}
                </Typography>
              )}
            </Breadcrumbs>
            <Typography variant="h5" fontWeight={500} mt={0.5}>
              {product.name}
            </Typography>
            <Box display="flex" alignItems="center" gap={1.5} my={1} minHeight={28}>
              {product.rating_count > 0 ? (
                <>
                  <RatingBadge rating={product.rating} size={14} />
                  <Typography color="text.secondary" fontWeight={500}>
                    {product.rating_count.toLocaleString('en-IN')} Rating{product.rating_count === 1 ? '' : 's'}
                  </Typography>
                </>
              ) : (
                <Typography color="text.secondary">No ratings yet</Typography>
              )}
            </Box>
            {discount > 0 && (
              <Typography variant="body2" sx={{ color: '#0d9488' }} fontWeight={600}>
                Special price
              </Typography>
            )}
            <Box display="flex" alignItems="baseline" gap={1.5}>
              <Typography variant="h4" fontWeight={600}>
                ₹{Number(product.price).toLocaleString('en-IN')}
              </Typography>
              {discount > 0 && (
                <>
                  <Typography color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                    ₹{Number(product.mrp).toLocaleString('en-IN')}
                  </Typography>
                  <Typography fontWeight={600} sx={{ color: '#0d9488' }}>
                    {discount}% off
                  </Typography>
                </>
              )}
            </Box>
            <Typography variant="caption" color="text.secondary">
              Inclusive GST: {product.gst_percent}% | SKU: {product.sku}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Chip
              label={product.stock > 0 ? `${product.stock} units in stock` : 'Out of Stock'}
              color={product.stock > 0 ? 'success' : 'error'}
              size="small"
              sx={{ mb: 2 }}
            />
            <Typography variant="subtitle1" fontWeight={700}>
              Description
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {product.description}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      <ReviewSection productId={product.id} onChanged={refreshProduct} />

      {recommendations.length > 0 && (
        <Paper elevation={0} sx={{ mt: 2, p: 2 }}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Customers also bought
          </Typography>
          <Grid container spacing={2}>
            {recommendations.map((rec) => (
              <Grid item xs={12} sm={6} md={3} key={rec.id}>
                <ProductCard product={rec} />
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}
    </Box>
  );
}
