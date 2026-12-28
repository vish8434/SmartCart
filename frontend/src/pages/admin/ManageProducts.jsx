import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
  Avatar,
  Tooltip,
  InputAdornment,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import AddBoxIcon from '@mui/icons-material/AddBox';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CloseIcon from '@mui/icons-material/Close';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import { productService } from '../../services/productService';
import { adminService } from '../../services/adminService';
import { categoryService } from '../../services/categoryService';
import { getDiscount } from '../../utils/pricing';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  mrp: '',
  cost_price: '',
  gst_percent: 5,
  stock: '',
  category_id: '',
  sku: '',
  newImages: [],
  keptImages: [],
};

const MAX_IMAGES = 8;

// Small preview tile with a remove button, used for both existing and newly picked images.
function Thumb({ src, onRemove }) {
  return (
    <Box sx={{ position: 'relative', width: 72, height: 72 }}>
      <Box component="img" src={src} alt="" sx={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 2, border: '1px solid #e2e8f0' }} />
      <IconButton
        size="small"
        onClick={onRemove}
        aria-label="Remove image"
        sx={{ position: 'absolute', top: -8, right: -8, bgcolor: '#fff', border: '1px solid #e2e8f0', p: 0.2 }}
      >
        <CloseIcon sx={{ fontSize: 14 }} />
      </IconButton>
    </Box>
  );
}

export default function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [qrDialog, setQrDialog] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);
  const [search, setSearch] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [stockNote, setStockNote] = useState('');
  const [stockSaving, setStockSaving] = useState(false);

  const openStockDialog = (product) => {
    setStockTarget(product);
    setStockQty('');
    setStockNote('');
  };

  const handleAddStock = async () => {
    setStockSaving(true);
    try {
      const res = await productService.addStock(stockTarget.id, Number(stockQty), stockNote);
      toast.success(res.message);
      setStockTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add stock');
    } finally {
      setStockSaving(false);
    }
  };

  // The server returns at most 100 products per page, so fetch every page to search the full catalogue.
  const loadProducts = async () => {
    setLoading(true);
    try {
      const first = await adminService.getProducts({ limit: 100, page: 1 });
      let all = first.products;
      for (let page = 2; page <= (first.pagination?.totalPages || 1); page += 1) {
        const next = await adminService.getProducts({ limit: 100, page });
        all = all.concat(next.products);
      }
      setProducts(all);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    categoryService.getCategories().then((res) => setCategories(res.categories));
  }, []);

  const openCreateDialog = () => {
    setForm(emptyForm);
    setEditingId(null);
    setDialogOpen(true);
  };

  const openEditDialog = (product) => {
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      mrp: product.mrp || '',
      cost_price: product.cost_price ?? '',
      gst_percent: product.gst_percent,
      stock: product.stock,
      category_id: product.category_id || '',
      sku: product.sku,
      newImages: [],
      keptImages: product.images || (product.image ? [product.image] : []),
    });
    setEditingId(product.id);
    setDialogOpen(true);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files);
    setForm((f) => ({ ...f, newImages: [...f.newImages, ...picked].slice(0, MAX_IMAGES - f.keptImages.length) }));
    e.target.value = '';
  };
  const removeKept = (src) => setForm((f) => ({ ...f, keptImages: f.keptImages.filter((s) => s !== src) }));
  const removeNew = (i) => setForm((f) => ({ ...f, newImages: f.newImages.filter((_, idx) => idx !== i) }));

  const handleSubmit = async () => {
    const { newImages, keptImages, ...fields } = form;
    const formData = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== null && value !== '') formData.append(key, value);
    });
    newImages.forEach((file) => formData.append('images', file));
    if (editingId) formData.append('kept_images', JSON.stringify(keptImages));

    try {
      if (editingId) {
        await productService.updateProduct(editingId, formData);
        toast.success('Product updated');
      } else {
        await productService.createProduct(formData);
        toast.success('Product created with QR code');
      }
      setDialogOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await productService.deleteProduct(id);
      toast.success('Product deleted');
      loadProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const columns = [
    {
      field: 'image',
      headerName: '',
      width: 60,
      sortable: false,
      renderCell: (params) => <Avatar variant="rounded" src={params.value} />,
    },
    { field: 'name', headerName: 'Name', flex: 1 },
    { field: 'sku', headerName: 'SKU', width: 130 },
    { field: 'category_name', headerName: 'Category', width: 130 },
    { field: 'price', headerName: 'Price (₹)', width: 100, type: 'number' },
    {
      field: 'cost_price',
      headerName: 'Cost (₹)',
      width: 100,
      type: 'number',
      valueFormatter: (value) => value ?? '—',
    },
    {
      field: 'profit',
      headerName: 'Profit/unit',
      width: 130,
      type: 'number',
      valueGetter: (value, row) => (row.cost_price == null ? null : Number((row.price - row.cost_price).toFixed(2))),
      renderCell: (params) => {
        const { row } = params;
        if (row.cost_price == null) return <span style={{ color: '#94a3b8' }}>Set cost</span>;
        const margin = ((row.price - row.cost_price) / row.price) * 100;
        const loss = row.price < row.cost_price;
        return (
          <span style={{ color: loss ? '#dc2626' : '#0f766e', fontWeight: 600 }}>
            ₹{(row.price - row.cost_price).toFixed(2)} ({margin.toFixed(0)}%)
          </span>
        );
      },
    },
    {
      field: 'stock',
      headerName: 'Stock',
      width: 90,
      type: 'number',
      renderCell: (params) => (
        <span style={{ color: params.value <= 5 ? '#dc2626' : 'inherit', fontWeight: params.value <= 5 ? 700 : 400 }}>
          {params.value}
        </span>
      ),
    },
    {
      field: 'mrp',
      headerName: 'MRP',
      width: 90,
      type: 'number',
      valueFormatter: (value) => value ?? '—',
    },
    {
      field: 'discount',
      headerName: 'Discount',
      width: 100,
      sortable: false,
      valueGetter: (value, row) => (getDiscount(row) ? `${getDiscount(row)}% off` : '—'),
    },
    {
      field: 'rating',
      headerName: 'Rating',
      width: 130,
      type: 'number',
      valueGetter: (value, row) => row.rating || 0,
      renderCell: (params) =>
        params.row.rating_count ? `${params.row.rating.toFixed(1)} ★ (${params.row.rating_count})` : 'No reviews',
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 200,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Add stock">
            <IconButton size="small" color="success" onClick={() => openStockDialog(params.row)}>
              <AddBoxIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="View QR Code">
            <IconButton size="small" onClick={() => setQrDialog(params.row.qr_code)}>
              <QrCode2Icon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => openEditDialog(params.row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={() => handleDelete(params.row.id)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  if (loading && !products.length) return <Loader />;

  const term = search.trim().toLowerCase();
  const visible = term
    ? products.filter((p) => [p.name, p.sku, p.category_name].some((v) => (v || '').toLowerCase().includes(term)))
    : products;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight={700}>
          Manage Products
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateDialog}>
          Add Product
        </Button>
      </Box>

      <TextField
        size="small"
        fullWidth
        placeholder="Search by product name, SKU or category..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2, maxWidth: 480, bgcolor: 'background.paper' }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: search ? (
            <IconButton size="small" aria-label="Clear search" onClick={() => setSearch('')}>
              <CloseIcon fontSize="small" />
            </IconButton>
          ) : null,
        }}
      />
      <Typography variant="caption" color="text.secondary" display="block" mb={1}>
        Showing {visible.length} of {products.length} products
      </Typography>

      <Box sx={{ height: 560, bgcolor: 'background.paper' }}>
        <DataGrid
          rows={visible}
          columns={columns}
          loading={loading}
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        />
      </Box>

      <Dialog open={Boolean(stockTarget)} onClose={() => setStockTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Add stock: {stockTarget?.name}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Current stock: <b>{stockTarget?.stock}</b>
            {Number(stockQty) > 0 ? ` → New stock: ${Number(stockTarget?.stock) + Number(stockQty)}` : ''}
          </Typography>
          <TextField
            autoFocus
            label="Quantity to add"
            type="number"
            value={stockQty}
            onChange={(e) => setStockQty(e.target.value)}
            inputProps={{ min: 1, step: 1 }}
            onKeyDown={(e) => e.key === 'Enter' && Number(stockQty) > 0 && handleAddStock()}
          />
          <TextField
            label="Note (optional, e.g. supplier invoice)"
            value={stockNote}
            onChange={(e) => setStockNote(e.target.value)}
            inputProps={{ maxLength: 255 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStockTarget(null)} disabled={stockSaving}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disableElevation
            onClick={handleAddStock}
            disabled={!(Number(stockQty) >= 1 && Number.isInteger(Number(stockQty))) || stockSaving}
          >
            {stockSaving ? 'Adding...' : 'Add Stock'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Product' : 'Add Product'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          <TextField label="Name" name="name" value={form.name} onChange={handleChange} required />
          <TextField label="Description" name="description" value={form.description} onChange={handleChange} multiline rows={2} />
          <Box display="flex" gap={2}>
            <TextField label="Price (₹)" name="price" type="number" value={form.price} onChange={handleChange} required fullWidth />
            <TextField label="GST %" name="gst_percent" type="number" value={form.gst_percent} onChange={handleChange} fullWidth />
          </Box>
          <Box display="flex" gap={2}>
            <TextField
              label="Cost price (₹, what you paid)"
              name="cost_price"
              type="number"
              value={form.cost_price}
              onChange={handleChange}
              fullWidth
              helperText={
                form.cost_price !== '' && form.price !== ''
                  ? `Profit per unit: ₹${(Number(form.price) - Number(form.cost_price)).toFixed(2)}`
                  : 'Used for profit reports. Customers never see this.'
              }
            />
          </Box>
          <Box display="flex" gap={2}>
            <TextField label="MRP (original price, optional)" name="mrp" type="number" value={form.mrp} onChange={handleChange} fullWidth helperText="Set above the price to show a discount" />
          </Box>
          <Box display="flex" gap={2}>
            <TextField label="Stock" name="stock" type="number" value={form.stock} onChange={handleChange} required fullWidth />
            <TextField select label="Category" name="category_id" value={form.category_id} onChange={handleChange} fullWidth>
              <MenuItem value="">None</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField
            label="SKU"
            name="sku"
            value={form.sku}
            onChange={handleChange}
            required
            disabled={Boolean(editingId)}
          />
          <Typography variant="subtitle2">
            Product Images ({form.keptImages.length + form.newImages.length}/{MAX_IMAGES}) — the first image is the cover
          </Typography>
          <Box display="flex" gap={1.5} flexWrap="wrap">
            {form.keptImages.map((src) => (
              <Thumb key={src} src={src} onRemove={() => removeKept(src)} />
            ))}
            {form.newImages.map((file, i) => (
              <Thumb key={`${file.name}-${i}`} src={URL.createObjectURL(file)} onRemove={() => removeNew(i)} />
            ))}
          </Box>
          <Button
            variant="outlined"
            component="label"
            disabled={form.keptImages.length + form.newImages.length >= MAX_IMAGES}
          >
            Add Images
            <input type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>
            {editingId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(qrDialog)} onClose={() => setQrDialog(null)}>
        <DialogTitle>Product QR Code</DialogTitle>
        <DialogContent sx={{ textAlign: 'center', pb: 3 }}>
          {qrDialog && <img src={qrDialog} alt="Product QR" style={{ width: 250, height: 250 }} />}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
