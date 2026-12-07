'use client'

import { useState } from 'react'
import Script from 'next/script'

interface FlutterwavePaymentResponse {
  status?: string
  transaction_id?: number | string
  tx_ref?: string
}

interface FlutterwaveCheckoutConfig {
  public_key: string
  tx_ref: string
  amount: number
  currency: string
  payment_options: string
  customer: {
    email: string
    phone_number?: string
    name?: string
  }
  customizations?: {
    title?: string
    description?: string
    logo?: string
  }
  callback?: (response: FlutterwavePaymentResponse) => void
  onclose?: (incomplete?: boolean) => void
}

interface FlutterwaveModalInstance {
  close: () => void
}

declare global {
  interface Window {
    FlutterwaveCheckout?: (config: FlutterwaveCheckoutConfig) => FlutterwaveModalInstance
  }
}

interface FlutterwaveSupportModalProps {
  isOpen: boolean
  onClose: () => void
  defaultCurrency?: 'NGN' | 'USD'
}

const PRESET_AMOUNTS: Record<'NGN' | 'USD', number[]> = {
  NGN: [2000, 5000, 10000, 25000],
  USD: [10, 25, 50, 100],
}

export default function FlutterwaveSupportModal({
  isOpen,
  onClose,
  defaultCurrency = 'NGN',
}: FlutterwaveSupportModalProps) {
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const [currency, setCurrency] = useState<'NGN' | 'USD'>(defaultCurrency)
  const [amount, setAmount] = useState<string>('5000')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleCurrencyChange = (nextCurrency: 'NGN' | 'USD') => {
    setCurrency(nextCurrency)
    setAmount(String(PRESET_AMOUNTS[nextCurrency][1]))
    setErrorMessage(null)
  }

  const handleOpenFlutterwavePopup = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setStatusMessage(null)

    const numericAmount = Number(amount)
    if (!email.trim()) {
      setErrorMessage('Please enter an email address so Flutterwave can send your receipt.')
      return
    }
    if (!numericAmount || numericAmount <= 0) {
      setErrorMessage('Please enter a valid amount greater than 0.')
      return
    }

    const publicKey = process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY
    if (!publicKey) {
      setErrorMessage('Missing NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY in .env.local.')
      return
    }

    if (!window.FlutterwaveCheckout) {
      setErrorMessage('Flutterwave checkout is still loading. Please try again in a moment.')
      return
    }

    const txRef = `ldip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    const modal = window.FlutterwaveCheckout({
      public_key: publicKey,
      tx_ref: txRef,
      amount: numericAmount,
      currency,
      payment_options: 'card, banktransfer, ussd, mobilemoney',
      customer: {
        email: email.trim(),
        phone_number: phone.trim() || undefined,
        name: name.trim() || 'Ministry Partner',
      },
      customizations: {
        title: 'LAST DAYS INVENTION PUBLICATION',
        description: 'Ministry Partnership & Support',
      },
      callback: (payment) => {
        if (payment.status === 'successful' || payment.status === 'completed') {
          setStatusMessage(
            `Thank you! Your payment to LAST DAYS INVENTION PUBLICATION was received (Ref: ${
              payment.tx_ref || txRef
            }).`
          )
        } else {
          setErrorMessage('Payment was not completed. Please try again.')
        }
        modal.close()
      },
      onclose: () => {
        // Closed by user
      },
    })
  }

  return (
    <>
      <Script
        src="https://checkout.flutterwave.com/v3.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
      />

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071930]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="flutterwave-support-title"
        >
          <div className="relative w-full max-w-lg bg-white text-[#111827] border border-[#CBD5E1] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-[#0284C7] font-extrabold">
                  LAST DAYS INVENTION PUBLICATION
                </span>
                <h2
                  id="flutterwave-support-title"
                  className="text-2xl font-serif font-bold text-[#0B2545] mt-1"
                >
                  Support the Ministry
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-[#64748B] hover:text-[#0B2545] text-2xl leading-none font-bold px-2 py-1 rounded-lg transition cursor-pointer"
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            {statusMessage && (
              <div className="bg-sky-50 border border-[#0284C7]/40 text-[#0B2545] text-sm rounded-2xl p-4 font-medium">
                {statusMessage}
              </div>
            )}

            {errorMessage && (
              <div className="bg-red-50 border border-red-300 text-red-800 text-sm rounded-2xl p-4 font-medium">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleOpenFlutterwavePopup} className="space-y-4">
              <div className="flex gap-2">
                {(['NGN', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyChange(curr)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition cursor-pointer ${
                      currency === curr
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:border-[#0284C7]'
                    }`}
                  >
                    {curr === 'NGN' ? 'Naira (NGN)' : 'US Dollar (USD)'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {PRESET_AMOUNTS[currency].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      Number(amount) === preset
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-[#F8FAFC] text-[#0B2545] border-[#CBD5E1] hover:border-[#0284C7]'
                    }`}
                  >
                    {currency === 'NGN' ? `₦${preset.toLocaleString()}` : `$${preset}`}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] mb-1.5">
                  Amount ({currency})
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-4 py-2.5 text-sm text-[#0B2545] font-semibold focus:outline-none focus:border-[#0284C7]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] mb-1.5">
                    Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-4 py-2.5 text-sm text-[#0B2545] focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] mb-1.5">
                    Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="080..."
                    className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-4 py-2.5 text-sm text-[#0B2545] focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-4 py-2.5 text-sm text-[#0B2545] focus:outline-none focus:border-[#0284C7]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-bold uppercase tracking-widest transition shadow-md cursor-pointer"
              >
                {scriptLoaded ? 'Proceed to Payment →' : 'Open Payment Pop-Up →'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}