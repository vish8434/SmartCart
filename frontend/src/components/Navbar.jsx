import React, { useState } from 'react';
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
} from '@mui/material';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import SearchIcon from '@mui/icons-material/Search';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';

const navButtonSx = { color: '#334155', textTransform: 'none', fontSize: 15, fontWeight: 500, '&:hover': { color: '#0d9488' } };

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [query, setQuery] = useState('');

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/products?search=${encodeURIComponent(query.trim())}` : '/products');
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

        <Paper
          component="form"
          onSubmit={handleSearch}
          elevation={0}
          sx={{
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            px: 2.5,
            py: 0.8,
            bgcolor: '#f0fdfa',
            border: '1px solid #99f6e4',
            borderRadius: 999,
            maxWidth: 700,
            '&:focus-within': { borderColor: '#0d9488' },
          }}
        >
          <SearchIcon sx={{ mr: 1, color: '#94a3b8' }} />
          <InputBase
            fullWidth
            placeholder="Search products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ color: '#0f172a' }}
          />
        </Paper>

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
