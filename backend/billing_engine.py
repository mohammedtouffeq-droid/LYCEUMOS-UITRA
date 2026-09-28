"""Multi-currency pricing and jurisdiction-aware tax quoting.

Live FX rates and tax invoices should be supplied by a regulated billing/tax
provider in production. This module provides an auditable quote engine using
configured reference rates and tax rules, with provider hand-off metadata.
"""
from __future__ import annotations
import json, os
from decimal import Decimal, ROUND_HALF_UP

BASE_PRICES_INR={"premium_monthly":Decimal("500"),"premium_yearly":Decimal("5500")}
DEFAULT_RATES={"INR":Decimal("1"),"USD":Decimal("0.012"),"EUR":Decimal("0.011"),"GBP":Decimal("0.0095"),"AED":Decimal("0.044"),"AUD":Decimal("0.018"),"CAD":Decimal("0.016"),"JPY":Decimal("1.75")}
TAX_RULES={
    "IN": ("GST", Decimal("0.18")),
    "GB": ("VAT", Decimal("0.20")),
    "DE": ("VAT", Decimal("0.19")),
    "FR": ("VAT", Decimal("0.20")),
    "AE": ("VAT", Decimal("0.05")),
    "AU": ("GST", Decimal("0.10")),
    "CA": ("GST/PST", Decimal("0.05")),
}

def rates():
    raw=os.getenv("LYCEUM_FX_RATES_JSON", "")
    if raw:
        try:return {k:Decimal(str(v)) for k,v in json.loads(raw).items()}
        except Exception:pass
    return DEFAULT_RATES.copy()

def quote(plan,currency,country=""):
    if plan not in BASE_PRICES_INR: raise ValueError("Unknown plan.")
    currency=currency.upper(); country=country.upper()
    fx=rates().get(currency)
    if fx is None: raise ValueError("Unsupported currency.")
    base=(BASE_PRICES_INR[plan]*fx).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    tax_name,tax_rate=TAX_RULES.get(country,("TAX",Decimal("0")))
    tax=(base*tax_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return {"plan":plan,"currency":currency,"country":country,"subtotal":str(base),"tax_name":tax_name,"tax_rate":str(tax_rate),"tax":str(tax),"total":str(base+tax),"fx_source":"configured_reference_rates","checkout_provider":"stripe-or-razorpay"}
