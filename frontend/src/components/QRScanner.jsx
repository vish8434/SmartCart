import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Box, Button, Alert, Typography } from '@mui/material';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';

const SCANNER_ELEMENT_ID = 'smart-cart-qr-reader';

/**
 * Webcam based QR scanner. Decodes the product payload and reports the
 * parsed { productId, sku } object back to the parent via onScanSuccess.
 */
export default function QRScanner({ onScanSuccess }) {
  const scannerRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      // Unmount cleanup: stopping the camera stream is fire-and-forget
      void stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopScanner = async () => {
    if (scannerRef.current && isScanning) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (err) {
        // Scanner may already be stopped (e.g. camera permission revoked); safe to ignore
      }
    }
    setIsScanning(false);
  };

  const startScanner = async () => {
    setError('');
    try {
      scannerRef.current = new Html5Qrcode(SCANNER_ELEMENT_ID);
      await scannerRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 250 },
        (decodedText) => {
          try {
            const payload = JSON.parse(decodedText);
            onScanSuccess(payload);
          } catch (e) {
            // Not our JSON payload format (e.g. a plain-text QR code); pass raw text through
            onScanSuccess({ raw: decodedText });
          }
        },
        () => {
          // Per-frame "no QR code found" callback from html5-qrcode; expected on most frames
        }
      );
      setIsScanning(true);
    } catch (err) {
      // err is intentionally not surfaced to the user; a generic permission hint is clearer
      setError('Unable to access camera. Please grant camera permission and try again.');
    }
  };

  return (
    <Box textAlign="center">
      <div id={SCANNER_ELEMENT_ID} style={{ width: '100%', maxWidth: 400, margin: '0 auto' }} />
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <Box mt={2}>
        {!isScanning ? (
          <Button variant="contained" startIcon={<QrCodeScannerIcon />} onClick={startScanner}>
            Start Scanning
          </Button>
        ) : (
          <Button variant="outlined" color="error" onClick={stopScanner}>
            Stop Scanning
          </Button>
        )}
      </Box>
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>
        Point your camera at a product's QR code
      </Typography>
    </Box>
  );
}
