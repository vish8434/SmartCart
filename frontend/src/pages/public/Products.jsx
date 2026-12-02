import React, { useEffect, useState } from 'react';
import {
  Box,
  Grid,
  TextField,
  Paper,
  Divider,
  RadioGroup,
  FormControlLabel,
  Radio,
  Typography,
  Pagination,
  InputAdornment,
} from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';
import ProductCard from '../../components/ProductCard';
import Loader from '../../components/Loader';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    sortBy: 'name',
    sortOrder: 'asc',
  });

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    setFilters((prev) => ({
      ...prev,
      search: searchParams.get('search') || '',
      category: searchParams.get('category') || '',
    }));
  }, [searchParams]);

  useEffect(() => {
    categoryService.getCategories().then((res) => setCategories(res.categories));
  }, []);

  useEffect(() => {
    setLoading(true);
    productService
      .getProducts({ ...filters, page: pagination.page, limit: 8 })
      .then((res) => {
        setProducts(res.products);
        setPagination((prev) => ({ ...prev, totalPages: res.pagination.totalPages }));
      })
      .finally(() => setLoading(false));
  }, [filters, pagination.page]);

  const handleFilterChange = (field) => (e) => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };

  return (
    <Box display="flex" gap={2} alignItems="flex-start">
      <Paper
        elevation={0}
        sx={{ display: { xs: 'none', md: 'block' }, width: 260, flexShrink: 0, p: 2, position: 'sticky', top: 90 }}
      >
        <Typography variant="h6" fontWeight={700} mb={1}>
          Filters
        </Typography>
        <Divider sx={{ mb: 1.5 }} />
        <Typography variant="overline" fontWeight={700}>
          Categories
        </Typography>
        <RadioGroup value={filters.category} onChange={handleFilterChange('category')}>
          <FormControlLabel value="" control={<Radio size="small" />} label="All Categories" />
          {categories.map((c) => (
            <FormControlLabel key={c.id} value={String(c.id)} control={<Radio size="small" />} label={c.name} />
          ))}
        </RadioGroup>
        <Divider sx={{ my: 1.5 }} />
        <Typography variant="overline" fontWeight={700}>
          Search
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="Search products..."
          value={filters.search}
          onChange={handleFilterChange('search')}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
        />
      </Paper>

      <Paper elevation={0} sx={{ flex: 1, minWidth: 0, p: 2 }}>
        <Typography variant="h6" fontWeight={700}>
          {filters.search ? `Showing results for "${filters.search}"` : 'All Products'}
        </Typography>
        <Box display="flex" alignItems="center" gap={2} my={1.5} flexWrap="wrap">
          <Typography fontWeight={700}>Sort By</Typography>
          {[
            ['name', 'asc', 'Name'],
            ['price', 'asc', 'Price -- Low to High'],
            ['price', 'desc', 'Price -- High to Low'],
            ['rating', 'desc', 'Top Rated'],
          ].map(([sortBy, sortOrder, label]) => {
            const active = filters.sortBy === sortBy && filters.sortOrder === sortOrder;
            return (
              <Typography
                key={label}
                onClick={() => {
                  setPagination((prev) => ({ ...prev, page: 1 }));
                  setFilters((prev) => ({ ...prev, sortBy, sortOrder }));
                }}
                sx={{
                  cursor: 'pointer',
                  pb: 0.5,
                  fontWeight: active ? 700 : 400,
                  color: active ? '#0d9488' : 'text.primary',
                  borderBottom: active ? '2px solid #0d9488' : '2px solid transparent',
                }}
              >
                {label}
              </Typography>
            );
          })}
        </Box>
        <Divider sx={{ mb: 2 }} />

      {loading ? (
        <Loader height="30vh" />
      ) : products.length === 0 ? (
        <Typography color="text.secondary">No products found.</Typography>
      ) : (
        <>
          <Grid container spacing={2}>
            {products.map((product) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
                <ProductCard product={product} />
              </Grid>
            ))}
          </Grid>
          <Box display="flex" justifyContent="center" mt={4}>
            <Pagination
              count={pagination.totalPages}
              page={pagination.page}
              onChange={(e, page) => setPagination((prev) => ({ ...prev, page }))}
              color="primary"
            />
          </Box>
        </>
      )}
      </Paper>
    </Box>
  );
}
