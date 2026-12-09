import React from 'react';
import { Stepper, Step, StepLabel, StepContent, Typography, Box } from '@mui/material';

const STEPS = [
  { key: 'pending', label: 'Order placed', hint: 'We have received your order' },
  { key: 'paid', label: 'Payment received', hint: 'Waiting for payment' },
  { key: 'shipped', label: 'Shipped', hint: 'Waiting to be handed to the courier' },
  { key: 'completed', label: 'Delivered', hint: 'On its way to you' },
];

const fmt = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

// Vertical progress timeline built from the order's status history (placed → paid → shipped → delivered).
export default function OrderTimeline({ order }) {
  const history = order.status_history || [];
  const at = (status) => history.find((h) => h.status === status)?.at || (status === 'pending' ? order.created_at : null);
  const reached = STEPS.filter((s) => at(s.key));
  const activeStep = reached.length; // index of the first step that hasn't happened yet

  // A cancelled order simply stops where it was; the cancellation itself is shown separately above.
  const steps = order.status === 'cancelled' ? reached : STEPS;

  return (
    <Box my={2}>
      <Typography variant="subtitle2" fontWeight={700} mb={1}>
        Order progress
      </Typography>
      <Stepper activeStep={order.status === 'cancelled' ? steps.length : activeStep} orientation="vertical">
        {steps.map((s) => {
          const when = at(s.key);
          const detail =
            s.key === 'shipped' && order.courier_name ? `${order.courier_name} · Tracking no. ${order.tracking_number}` : null;
          return (
            <Step key={s.key} completed={Boolean(when)}>
              <StepLabel
                optional={
                  <Typography variant="caption" color="text.secondary">
                    {when ? fmt(when) : s.hint}
                  </Typography>
                }
              >
                {s.label}
              </StepLabel>
              {detail && (
                <StepContent TransitionProps={{ in: true }} sx={{ borderLeftColor: 'divider' }}>
                  <Typography variant="body2" color="text.secondary">
                    {detail}
                  </Typography>
                </StepContent>
              )}
            </Step>
          );
        })}
      </Stepper>
    </Box>
  );
}
