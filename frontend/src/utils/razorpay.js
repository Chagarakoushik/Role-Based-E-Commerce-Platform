import api from '../api/client';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const initiateRazorpayCheckout = async ({
  user,
  shippingAddress,
  onVerifiedSuccess,
  onError,
}) => {
  try {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      throw new Error('Failed to load Razorpay Checkout SDK. Check your connection.');
    }

    const { data } = await api.post('/orders/create-razorpay-order');
    const { order, keyId, totalAmount } = data;

    const options = {
      key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      name: 'RoleCart Marketplace',
      description: 'Test Mode Order Payment',
      order_id: order.id,
      prefill: {
        name: shippingAddress.fullName || user?.name || '',
        email: user?.email || '',
        contact: shippingAddress.phone || '',
      },
      theme: {
        color: '#4f46e5',
      },
      handler: async (response) => {
        try {
          const verifyRes = await api.post('/orders/verify-payment', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            shippingAddress,
          });
          onVerifiedSuccess?.(verifyRes.data.order);
        } catch (err) {
          onError?.(
            err.response?.data?.message || 'Payment verification failed on server.'
          );
        }
      },
      modal: {
        ondismiss: () => {
          onError?.('Payment cancelled.');
        },
      },
    };

    const razorpayInstance = new window.Razorpay(options);
    razorpayInstance.on('payment.failed', (failure) => {
      const reason = failure.error?.description || 'Razorpay payment failed.';
      api
        .post('/transactions/failed', {
          razorpay_order_id: failure.error?.metadata?.order_id || order.id,
          razorpay_payment_id: failure.error?.metadata?.payment_id || '',
          amount: totalAmount,
          reason,
        })
        .catch(() => {});
      onError?.(reason);
    });
    razorpayInstance.open();
  } catch (err) {
    onError?.(err.response?.data?.message || err.message || 'Could not initiate payment.');
  }
};
