export interface PaymentCheckoutRequest {
  clubId: string;
  planId: string;
  amountPaise: number;
  upiReference?: string;
}

export interface PaymentCheckoutResult {
  mode: 'upi_manual' | 'gateway_future';
  status: 'pending_verification' | 'paid';
  reference: string;
  instructions: string;
}

export interface PaymentGatewayAdapter {
  readonly providerName: string;
  readonly isLiveGatewayEnabled: boolean;
  initiatePayment(req: PaymentCheckoutRequest): Promise<PaymentCheckoutResult>;
}

/**
 * Zero-cost manual UPI verification adapter used initially.
 * Live automated payment gateways remain disabled until explicitly approved.
 */
export class ManualUpiGatewayAdapter implements PaymentGatewayAdapter {
  readonly providerName = 'Manual UPI Verification (Zero-Cost)';
  readonly isLiveGatewayEnabled = false;

  async initiatePayment(req: PaymentCheckoutRequest): Promise<PaymentCheckoutResult> {
    if (!req.upiReference || req.upiReference.trim().length < 6) {
      throw new Error('Enter a valid 6+ character UPI UTR/reference number for manual verification.');
    }
    return {
      mode: 'upi_manual',
      status: 'pending_verification',
      reference: req.upiReference.trim(),
      instructions: 'Submitted for Super Admin manual UPI verification. Club data remains preserved.',
    };
  }
}

export const activePaymentGateway: PaymentGatewayAdapter = new ManualUpiGatewayAdapter();
