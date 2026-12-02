import React, { useEffect, useState } from 'react';
import { Grid, Typography, Paper, Box } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';
import { adminService } from '../../services/adminService';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (!data) return null;

  const { stats, charts } = data;

  const monthlyRevenueData = {
    labels: charts.monthlyRevenue.map((m) => m.month),
    datasets: [
      {
        label: 'Monthly Revenue (₹)',
        data: charts.monthlyRevenue.map((m) => m.revenue),
        backgroundColor: '#1565C0',
      },
    ],
  };

  const dailyRevenueData = {
    labels: charts.dailyRevenue.map((d) => d.day),
    datasets: [
      {
        label: 'Daily Revenue (₹)',
        data: charts.dailyRevenue.map((d) => d.revenue),
        borderColor: '#607D8B',
        backgroundColor: 'rgba(96, 125, 139, 0.2)',
        tension: 0.3,
      },
    ],
  };

  const topProductsData = {
    labels: charts.topProducts.map((p) => p.name),
    datasets: [
      {
        label: 'Units Sold',
        data: charts.topProducts.map((p) => p.total_sold),
        backgroundColor: '#5E92F3',
      },
    ],
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>
        Admin Dashboard
      </Typography>

      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Users" value={stats.totalUsers} icon={<PeopleIcon />} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Products" value={stats.totalProducts} icon={<Inventory2Icon />} color="secondary.main" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Orders" value={stats.totalOrders} icon={<ReceiptLongIcon />} color="#5E92F3" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Sales" value={`₹${Number(stats.totalSales).toFixed(2)}`} icon={<CurrencyRupeeIcon />} color="success.main" />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Monthly Revenue
            </Typography>
            <Bar data={monthlyRevenueData} />
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Daily Revenue (Last 30 Days)
            </Typography>
            <Line data={dailyRevenueData} />
          </Paper>
        </Grid>
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Top Selling Products
            </Typography>
            <Bar data={topProductsData} />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
