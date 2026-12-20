import React, { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Button,
  Badge,
  Box,
  Menu,
  MenuItem,
  InputBase,
  Paper,
  Typography,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Avatar,
} from '@mui/material';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import SearchIcon from '@mui/icons-material/Search';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { productService } from '../services/productService';

const navButtonSx = { color: '#334155', textTransform: 'none', fontSize: 15, fontWeight: 500, '&:hover': { color: '#0d9488' } };

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef(null);

  // Debounced lookup so a request isn't sent on every keystroke.
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      productService
        .getProducts({ search: term, limit: 6 })
        .then((res) => {
          if (!cancelled) {
            setSuggestions(res.products || []);
            setActiveIndex(-1);
          }
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    navigate('/login');
  };

  const openProduct = (product) => {
    setShowSuggestions(false);
    setQuery('');
    navigate(`/products/${product.id}`);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      openProduct(suggestions[activeIndex]);
      return;
    }
    setShowSuggestions(false);
    navigate(query.trim() ? `/products?search=${encodeURIComponent(query.trim())}` : '/products');
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  return (
    <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#ffffff', color: '#334155', borderBottom: '1px solid #ccfbf1' }}>
      <Toolbar sx={{ gap: 3, py: 1.5, maxWidth: 1400, width: '100%', mx: 'auto' }}>
        <Box
          component={RouterLink}
          to="/"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            color: '#0f172a',
            textDecoration: 'none',
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
          }}
        >
          <Box sx={{ display: 'flex', p: 0.8, borderRadius: '12px', background: 'linear-gradient(135deg,#14b8a6,#0f766e)' }}>
            <ShoppingBagIcon sx={{ color: '#fff' }} />
          </Box>
          Smart<span style={{ color: '#0d9488' }}>Cart</span>
        </Box>

        <Box ref={searchRef} sx={{ flexGrow: 1, maxWidth: 700, position: 'relative' }}>
        <Paper
          component="form"
          onSubmit={handleSearch}
          elevation={0}
          sx={{
            display: 'flex',
            alignItems: 'center',
            px: 2.5,
            py: 0.8,
            bgcolor: '#f0fdfa',
            border: '1px solid #99f6e4',
            borderRadius: 999,
            '&:focus-within': { borderColor: '#0d9488' },
          }}
        >
          <SearchIcon sx={{ mr: 1, color: '#94a3b8' }} />
          <InputBase
            fullWidth
            placeholder="Search products..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
            sx={{ color: '#0f172a' }}
          />
        </Paper>
        {showSuggestions && query.trim().length >= 2 && (
          <Paper
            elevation={4}
            sx={{ position: 'absolute', top: '100%', left: 0, right: 0, mt: 1, borderRadius: 3, overflow: 'hidden', zIndex: 1300 }}
          >
            {suggestions.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
                No products found for "{query.trim()}"
              </Typography>
            ) : (
              <List disablePadding>
                {suggestions.map((p, i) => (
                  <ListItemButton key={p.id} selected={i === activeIndex} onClick={() => openProduct(p)}>
                    <ListItemAvatar>
                      <Avatar variant="rounded" src={p.image} alt={p.name} />
                    </ListItemAvatar>
                    <ListItemText primary={p.name} secondary={p.category_name || undefined} />
                    <Typography fontWeight={700} sx={{ color: '#0d9488' }}>
                      ₹{Number(p.price).toFixed(2)}
                    </Typography>
                  </ListItemButton>
                ))}
                <ListItemButton
                  onClick={() => {
                    setShowSuggestions(false);
                    navigate(`/products?search=${encodeURIComponent(query.trim())}`);
                  }}
                  sx={{ justifyContent: 'center', color: '#0d9488', fontWeight: 600 }}
                >
                  See all results
                </ListItemButton>
              </List>
            )}
          </Paper>
        )}
        </Box>

        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1, ml: 'auto' }}>
          {user ? (
            <>
              <Button
                sx={navButtonSx}
                startIcon={<AccountCircleOutlinedIcon />}
                endIcon={<KeyboardArrowDownIcon />}
                onClick={(e) => setAnchorEl(e.currentTarget)}
              >
                {user.name?.split(' ')[0]}
              </Button>
              <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
                <MenuItem component={RouterLink} to="/profile" onClick={() => setAnchorEl(null)}>
                  Profile
                </MenuItem>
                {user.role === 'delivery' && (
                  <MenuItem component={RouterLink} to="/delivery" onClick={() => setAnchorEl(null)}>
                    My Deliveries
                  </MenuItem>
                )}
                <MenuItem component={RouterLink} to="/profile/addresses" onClick={() => setAnchorEl(null)}>
                  Manage Addresses
                </MenuItem>
                <MenuItem component={RouterLink} to="/profile/password" onClick={() => setAnchorEl(null)}>
                  Change Password
                </MenuItem>
                <MenuItem component={RouterLink} to="/orders" onClick={() => setAnchorEl(null)}>
                  My Orders
                </MenuItem>
                {user.role === 'admin' && (
                  <MenuItem component={RouterLink} to="/admin/dashboard" onClick={() => setAnchorEl(null)}>
                    Admin Panel
                  </MenuItem>
                )}
                <MenuItem onClick={handleLogout}>Logout</MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button sx={navButtonSx} component={RouterLink} to="/login" startIcon={<AccountCircleOutlinedIcon />}>
                Login
              </Button>
              <Button sx={navButtonSx} component={RouterLink} to="/register">
                Register
              </Button>
            </>
          )}
          <Button sx={navButtonSx} component={RouterLink} to="/products">
            Products
          </Button>
          {user && (
            <Button
              sx={navButtonSx}
              component={RouterLink}
              to="/cart"
              startIcon={
                <Badge badgeContent={cart.length} color="error">
                  <ShoppingCartOutlinedIcon />
                </Badge>
              }
            >
              Cart
            </Button>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
