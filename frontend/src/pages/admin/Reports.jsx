import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, Tabs, Tab, Chip, Button } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import Loader from '../../components/Loader';
import ReportTable from '../../components/ReportTable';
import { adminService } from '../../services/adminService';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, LineElement, PointElement, Tooltip, Legend, Filler);

const PALETTE = ['#0d9488', '#14b8a6', '#5eead4', '#f59e0b', '#fb923c', '#6366f1', '#ec4899', '#64748b', '#84cc16', '#0ea5e9', '#a855f7'];
const STATUS_COLORS = { pending: '#f59e0b', paid: '#0ea5e9', shipped: '#6366f1', completed: '#0d9488', cancelled: '#ef4444' };

const rupee = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const num = (v) => Number(v).toLocaleString('en-IN');
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const chartOpts = { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } };

function ChartCard({ title, children }) {
  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Typography variant="h6" fontWeight={700} mb={2}>
        {title}
      </Typography>
      {children}
    </Paper>
  );
}

const Empty = () => <Typography color="text.secondary">No data yet.</Typography>;

function SalesTab({ sales }) {
  const { monthlySales, dailySales, salesByCategory, bestSellers, salesByState } = sales;
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <ChartCard title="Monthly Revenue">
          {monthlySales.length ? (
            <Bar
              options={chartOpts}
              data={{ labels: monthlySales.map((m) => m.month), datasets: [{ data: monthlySales.map((m) => m.revenue), backgroundColor: '#0d9488', borderRadius: 6 }] }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={6}>
        <ChartCard title="Daily Revenue (last 30 days)">
          {dailySales.length ? (
            <Line
              options={chartOpts}
              data={{ labels: dailySales.map((d) => d.day), datasets: [{ data: dailySales.map((d) => d.revenue), borderColor: '#0d9488', backgroundColor: 'rgba(13,148,136,0.15)', fill: true, tension: 0.3 }] }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={5}>
        <ChartCard title="Revenue Share by Category">
          {salesByCategory.length ? (
            <Doughnut
              data={{ labels: salesByCategory.map((c) => c.category), datasets: [{ data: salesByCategory.map((c) => c.revenue), backgroundColor: PALETTE }] }}
              options={{ plugins: { legend: { position: 'bottom' } } }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={7}>
        <ReportTable
          title="Sales by Category"
          filename="sales-by-category"
          rows={salesByCategory}
          columns={[
            { key: 'category', label: 'Category' },
            { key: 'units', label: 'Units Sold', align: 'right', format: num },
            { key: 'revenue', label: 'Revenue', align: 'right', format: rupee },
          ]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Best Selling Products"
          subtitle="Top 10 by units sold"
          filename="best-sellers"
          rows={bestSellers}
          columns={[
            { key: 'product', label: 'Product' },
            { key: 'units', label: 'Units', align: 'right', format: num },
            { key: 'revenue', label: 'Revenue', align: 'right', format: rupee },
          ]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Sales by State"
          subtitle="Based on the shipping address of each order"
          filename="sales-by-state"
          rows={salesByState}
          columns={[
            { key: 'state', label: 'State' },
            { key: 'orders', label: 'Orders', align: 'right', format: num },
            { key: 'revenue', label: 'Revenue', align: 'right', format: rupee },
          ]}
        />
      </Grid>
      <Grid item xs={12}>
        <ReportTable
          title="Monthly Revenue & GST"
          filename="monthly-revenue"
          rows={monthlySales}
          columns={[
            { key: 'month', label: 'Month' },
            { key: 'orders', label: 'Orders', align: 'right', format: num },
            { key: 'gst', label: 'GST Collected', align: 'right', format: rupee },
            { key: 'revenue', label: 'Revenue (incl. GST)', align: 'right', format: rupee },
          ]}
        />
      </Grid>
    </Grid>
  );
}

function OrdersTab({ orders }) {
  const { orderStatus, paymentMethods, cancellations } = orders;
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={5}>
        <ChartCard title="Orders by Status">
          {orderStatus.length ? (
            <Doughnut
              data={{ labels: orderStatus.map((s) => cap(s.status)), datasets: [{ data: orderStatus.map((s) => s.orders), backgroundColor: orderStatus.map((s) => STATUS_COLORS[s.status] || '#94a3b8') }] }}
              options={{ plugins: { legend: { position: 'bottom' } } }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={7}>
        <ReportTable
          title="Order Status Summary"
          filename="order-status"
          rows={orderStatus}
          columns={[
            { key: 'status', label: 'Status', format: (v) => <Chip size="small" label={cap(v)} sx={{ bgcolor: STATUS_COLORS[v], color: '#fff' }} /> },
            { key: 'orders', label: 'Orders', align: 'right', format: num },
            { key: 'amount', label: 'Order Value', align: 'right', format: rupee },
          ]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Payment Methods"
          subtitle="Collected amount counts successful payments only"
          filename="payment-methods"
          rows={paymentMethods}
          columns={[
            { key: 'method', label: 'Method', format: cap },
            { key: 'payments', label: 'Payments', align: 'right', format: num },
            { key: 'amount', label: 'Collected', align: 'right', format: rupee },
            { key: 'refunded', label: 'Refunded', align: 'right', format: rupee },
          ]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Cancelled Orders"
          filename="cancelled-orders"
          rows={cancellations}
          columns={[
            { key: 'order', label: 'Order' },
            { key: 'customer', label: 'Customer' },
            { key: 'amount', label: 'Amount', align: 'right', format: rupee },
            { key: 'reason', label: 'Reason' },
            { key: 'date', label: 'Date' },
          ]}
        />
      </Grid>
    </Grid>
  );
}

function InventoryTab({ inventory }) {
  const { lowStockLimit, lowStock, neverSold, inventoryByCategory } = inventory;
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <ChartCard title="Stock Value by Category">
          {inventoryByCategory.length ? (
            <Bar
              options={{ ...chartOpts, indexAxis: 'y', scales: { x: { beginAtZero: true } } }}
              data={{ labels: inventoryByCategory.map((c) => c.category), datasets: [{ data: inventoryByCategory.map((c) => c.value), backgroundColor: '#14b8a6', borderRadius: 6 }] }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Inventory by Category"
          filename="inventory-by-category"
          rows={inventoryByCategory}
          columns={[
            { key: 'category', label: 'Category' },
            { key: 'products', label: 'Products', align: 'right', format: num },
            { key: 'units', label: 'Units in Stock', align: 'right', format: num },
            { key: 'value', label: 'Stock Value', align: 'right', format: rupee },
          ]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Low Stock Alert"
          subtitle={`Products with ${lowStockLimit} units or fewer`}
          filename="low-stock"
          rows={lowStock}
          columns={[
            { key: 'product', label: 'Product' },
            { key: 'sku', label: 'SKU' },
            { key: 'category', label: 'Category' },
            { key: 'stock', label: 'Stock', align: 'right', format: (v) => <b style={{ color: v <= 5 ? '#dc2626' : '#d97706' }}>{v}</b> },
          ]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Products Never Sold"
          subtitle="No active order has included these yet"
          filename="never-sold"
          rows={neverSold}
          columns={[
            { key: 'product', label: 'Product' },
            { key: 'category', label: 'Category' },
            { key: 'stock', label: 'Stock', align: 'right', format: num },
            { key: 'price', label: 'Price', align: 'right', format: rupee },
          ]}
        />
      </Grid>
    </Grid>
  );
}

function ProfitTab({ profit }) {
  const { monthlyProfit, profitByCategory, topProfitProducts, lowMargin, highMargin, missingCost } = profit;
  const sold = [
    { key: 'units', label: 'Units', align: 'right', format: num },
    { key: 'sales', label: 'Sales', align: 'right', format: rupee },
    { key: 'cost', label: 'Cost', align: 'right', format: rupee },
    { key: 'profit', label: 'Profit', align: 'right', format: (v) => <b style={{ color: v >= 0 ? '#0f766e' : '#dc2626' }}>{rupee(v)}</b> },
    { key: 'margin', label: 'Margin', align: 'right', format: (v) => `${v}%` },
  ];
  const priceCols = [
    { key: 'product', label: 'Product' },
    { key: 'category', label: 'Category' },
    { key: 'price', label: 'Price', align: 'right', format: rupee },
    { key: 'cost', label: 'Cost', align: 'right', format: rupee },
    { key: 'unitProfit', label: 'Profit/unit', align: 'right', format: rupee },
    { key: 'margin', label: 'Margin', align: 'right', format: (v) => `${v}%` },
  ];
  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Gross profit = selling price (excluding GST) minus the purchase cost recorded when the order was placed. GST is
            collected for the government, so it is never counted as profit. Cancelled orders are excluded.
          </Typography>
          <Typography variant="body2" mt={1}>
            Profit still sitting in unsold stock: <b>{rupee(profit.potentialStockProfit)}</b>
          </Typography>
        </Paper>
      </Grid>
      <Grid item xs={12} md={6}>
        <ChartCard title="Monthly Profit">
          {monthlyProfit.length ? (
            <Bar
              options={chartOpts}
              data={{
                labels: monthlyProfit.map((m) => m.month),
                datasets: [
                  { label: 'Cost', data: monthlyProfit.map((m) => m.cost), backgroundColor: '#cbd5e1', borderRadius: 6 },
                  { label: 'Profit', data: monthlyProfit.map((m) => m.profit), backgroundColor: '#0d9488', borderRadius: 6 },
                ],
              }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={6}>
        <ChartCard title="Profit by Category">
          {profitByCategory.length ? (
            <Doughnut
              data={{ labels: profitByCategory.map((c) => c.category), datasets: [{ data: profitByCategory.map((c) => Math.max(c.profit, 0)), backgroundColor: PALETTE }] }}
              options={{ plugins: { legend: { position: 'bottom' } } }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Profit by Category"
          filename="profit-by-category"
          rows={profitByCategory}
          columns={[{ key: 'category', label: 'Category' }, ...sold]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Most Profitable Products"
          subtitle="Top 10 by total profit earned"
          filename="top-profit-products"
          rows={topProfitProducts}
          columns={[{ key: 'product', label: 'Product' }, ...sold]}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Highest Margin Products"
          subtitle="Best price-list margin, regardless of sales"
          filename="high-margin"
          rows={highMargin}
          columns={priceCols}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Lowest Margin Products"
          subtitle="Consider raising the price or negotiating the cost"
          filename="low-margin"
          rows={lowMargin}
          columns={priceCols}
        />
      </Grid>
      {missingCost.length > 0 && (
        <Grid item xs={12}>
          <ReportTable
            title="Products Without Cost Price"
            subtitle="These are left out of profit figures until a cost is set in Manage Products"
            filename="missing-cost"
            rows={missingCost}
            columns={[
              { key: 'product', label: 'Product' },
              { key: 'sku', label: 'SKU' },
              { key: 'category', label: 'Category' },
              { key: 'price', label: 'Price', align: 'right', format: rupee },
            ]}
          />
        </Grid>
      )}
    </Grid>
  );
}

function CustomersTab({ customers }) {
  const { topCustomers } = customers;
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <ChartCard title="Top Customers by Spend">
          {topCustomers.length ? (
            <Bar
              options={{ ...chartOpts, indexAxis: 'y', scales: { x: { beginAtZero: true } } }}
              data={{ labels: topCustomers.map((c) => c.customer), datasets: [{ data: topCustomers.map((c) => c.spent), backgroundColor: '#6366f1', borderRadius: 6 }] }}
            />
          ) : <Empty />}
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={6}>
        <ReportTable
          title="Top Customers"
          filename="top-customers"
          rows={topCustomers}
          columns={[
            { key: 'customer', label: 'Customer' },
            { key: 'email', label: 'Email' },
            { key: 'orders', label: 'Orders', align: 'right', format: num },
            { key: 'spent', label: 'Total Spent', align: 'right', format: rupee },
          ]}
        />
      </Grid>
    </Grid>
  );
}

function ReviewsTab({ reviews }) {
  const { ratingDistribution, topRated, lowestRated } = reviews;
  const cols = [
    { key: 'product', label: 'Product' },
    { key: 'rating', label: 'Avg Rating', align: 'right', format: (v) => `${v.toFixed(1)} ★` },
    { key: 'reviews', label: 'Reviews', align: 'right', format: num },
  ];
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={5}>
        <ChartCard title="Rating Distribution">
          <Bar
            options={chartOpts}
            data={{ labels: ratingDistribution.map((r) => `${r.star} ★`), datasets: [{ data: ratingDistribution.map((r) => r.count), backgroundColor: ['#0d9488', '#14b8a6', '#f59e0b', '#fb923c', '#ef4444'], borderRadius: 6 }] }}
          />
        </ChartCard>
      </Grid>
      <Grid item xs={12} md={7}>
        <ReportTable title="Top Rated Products" filename="top-rated" rows={topRated} columns={cols} />
      </Grid>
      <Grid item xs={12}>
        <ReportTable title="Lowest Rated Products" subtitle="Worth a closer look" filename="lowest-rated" rows={lowestRated} columns={cols} />
      </Grid>
    </Grid>
  );
}

export default function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  const load = () => {
    setLoading(true);
    adminService
      .getReports()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading && !data) return <Loader />;
  if (!data) return null;

  const { overview } = data;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={1}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Reports & Analytics
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Revenue figures exclude cancelled orders · Updated {new Date(data.generatedAt).toLocaleString('en-IN')}
          </Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} onClick={load} disabled={loading}>
          Refresh
        </Button>
      </Box>

      <Grid container spacing={2} mb={3}>
        {[
          ['Total Revenue', rupee(overview.totalRevenue)],
          ['Gross Profit', `${rupee(overview.grossProfit)} (${overview.profitMargin}%)`],
          ['Orders', `${num(overview.activeOrders)} active / ${num(overview.totalOrders)}`],
          ['Avg Order Value', rupee(overview.avgOrderValue)],
          ['Cancellation Rate', `${overview.cancellationRate}%`],
          ['GST Collected', rupee(overview.totalGst)],
          ['Avg Rating', `${overview.avgRating} ★ (${num(overview.reviews)})`],
        ].map(([label, value]) => (
          <Grid item xs={6} md={4} lg={2} key={label}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="h6" fontWeight={700} noWrap>
                {value}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="Sales" />
          <Tab label="Profit" />
          <Tab label="Orders & Payments" />
          <Tab label="Inventory" />
          <Tab label="Customers" />
          <Tab label="Reviews" />
        </Tabs>
      </Paper>

      {tab === 0 && <SalesTab sales={data.sales} />}
      {tab === 1 && <ProfitTab profit={data.profit} />}
      {tab === 2 && <OrdersTab orders={data.orders} />}
      {tab === 3 && <InventoryTab inventory={data.inventory} />}
      {tab === 4 && <CustomersTab customers={data.customers} />}
      {tab === 5 && <ReviewsTab reviews={data.reviews} />}
    </Box>
  );
}
