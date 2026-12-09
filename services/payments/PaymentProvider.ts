export interface PaymentOrderRequest {
  orderId: string;
  amountPaise: number;
  currency: string;
  idempotencyKey: string;
}

export interface ProviderOrder {
  providerOrderId: string;
  amountPaise: number;
  currency: string;
}

export interface ProviderPayment {
  providerPaymentId: string;
  providerOrderId: string;
  amountPaise: number;
  currency: string;
  captured: boolean;
}

export interface PaymentProvider {
  createOrder(input: PaymentOrderRequest): Promise<ProviderOrder>;
  findOrderByReceipt(receipt: string): Promise<ProviderOrder | null>;
  fetchPayment(providerPaymentId: string): Promise<ProviderPayment>;
  verifyCallback(payload: unknown, signature: string): boolean;
  verifyWebhook(rawBody: Uint8Array, signature: string): boolean;
}
