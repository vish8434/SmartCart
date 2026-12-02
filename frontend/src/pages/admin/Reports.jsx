import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, Table, TableHead, TableBody, TableRow, TableCell } from '@mui/material';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import Loader from '../../components/Loader';
import { adminService } from '../../services/adminService';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Reports() {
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

  const pieData = {
    labels: charts.topProducts.map((p) => p.name),
    datasets: [
      {
        data: charts.topProducts.map((p) => p.total_sold),
        backgroundColor: ['#1565C0', '#5E92F3', '#607D8B', '#90A4AE', '#003C8F'],
      },
    ],
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>
        Reports & Analytics
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Top Selling Products (Share)
            </Typography>
            <Pie data={pieData} />
          </Paper>
        </Grid>
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Monthly Revenue Breakdown
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Month</TableCell>
                  <TableCell align="right">Revenue (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {charts.monthlyRevenue.map((m) => (
                  <TableRow key={m.month}>
                    <TableCell>{m.month}</TableCell>
                    <TableCell align="right">{Number(m.revenue).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Overall Summary
            </Typography>
            <Typography>Total Users: {stats.totalUsers}</Typography>
            <Typography>Total Products: {stats.totalProducts}</Typography>
            <Typography>Total Orders: {stats.totalOrders}</Typography>
            <Typography>Total Sales: ₹{Number(stats.totalSales).toFixed(2)}</Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
