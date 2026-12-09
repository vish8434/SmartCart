import React from 'react';
import { Box, Typography, Button, Table, TableHead, TableBody, TableRow, TableCell, Paper } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// Downloads the given rows as a CSV file (Excel-friendly, with BOM so ₹ and accents survive).
export function downloadCsv(filename, columns, rows) {
  const lines = [columns.map((c) => csvCell(c.label)).join(',')];
  rows.forEach((r) => lines.push(columns.map((c) => csvCell(r[c.key])).join(',')));
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// A titled report table with an Export CSV button. columns: [{ key, label, align?, format? }]
export default function ReportTable({ title, subtitle, columns, rows, filename, children }) {
  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} mb={2}>
        <Box>
          <Typography variant="h6" fontWeight={700}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <Button
          size="small"
          startIcon={<DownloadIcon />}
          disabled={!rows.length}
          onClick={() => downloadCsv(filename, columns, rows)}
        >
          CSV
        </Button>
      </Box>
      {children}
      {rows.length === 0 ? (
        <Typography color="text.secondary">No data yet.</Typography>
      ) : (
        <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {columns.map((c) => (
                  <TableCell key={c.key} align={c.align || 'left'} sx={{ fontWeight: 700 }}>
                    {c.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i} hover>
                  {columns.map((c) => (
                    <TableCell key={c.key} align={c.align || 'left'}>
                      {c.format ? c.format(r[c.key], r) : r[c.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </Paper>
  );
}
